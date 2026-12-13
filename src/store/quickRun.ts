import { create } from 'zustand'
import { QR_VERSION, quickApply, newQuickRun, summary, type QRAction, type QuickRunInput, type QuickRunState } from '../engine/quickRun'
import { gameStorage } from './game'
import { play } from '../ui/sfx'

const CURRENT = 'mic-mogul/quickrun/current'
const STATS = 'mic-mogul/quickrun/stats'

export interface QRStats { runs: number; landed: number; bestWeek: number | null; daily: Record<string, { grade: string; title: string; row: string }> }
const EMPTY: QRStats = { runs: 0, landed: 0, bestWeek: null, daily: {} }

function read<T>(key: string): T | null {
  try { const raw = gameStorage()?.getItem(key); return raw ? (JSON.parse(raw) as T) : null } catch { return null }
}
function write(key: string, v: unknown) { try { if (v == null) gameStorage()?.removeItem(key); else gameStorage()?.setItem(key, JSON.stringify(v)) } catch { /* storage full or blocked */ } }

/** Today's date in the player's own time zone, YYYY-MM-DD. */
export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

interface QRStore {
  run: QuickRunState | null
  stats: QRStats
  error: string | null
  start: (input: QuickRunInput) => void
  act: (a: QRAction) => void
  abandon: () => void
  savedRun: () => QuickRunState | null
}

export const useQuickRun = create<QRStore>((set, get) => ({
  run: null,
  stats: { ...EMPTY, ...(read<QRStats>(STATS) ?? {}) },
  error: null,
  start: (input) => { const run = newQuickRun(input); write(CURRENT, run); set({ run, error: null }); play('onAir') },
  act: (a) => {
    const prev = get().run
    if (!prev) return
    const { state, error } = quickApply(prev, a)
    if (error) { set({ error }); play('bad'); return }
    const last = state.interview?.turns[state.interview.turns.length - 1] ?? state.episodes[state.episodes.length - 1]?.turns.at(-1)
    if (a.type === 'ask' && last) play(last.clip ? 'clip' : last.mood === 'bad' ? 'weekDown' : last.mood === 'good' ? 'reveal' : 'tap')
    if (a.type === 'callLegend') play('onAir')
    let stats = get().stats
    if (state.phase === 'over' && prev.phase !== 'over') {
      const m = summary(state)
      const won = !!state.result?.landed
      stats = { ...stats, runs: stats.runs + 1, landed: stats.landed + (won ? 1 : 0), bestWeek: won ? Math.min(stats.bestWeek ?? 99, state.result!.week!) : stats.bestWeek }
      if (state.daily && !stats.daily[state.daily]) stats = { ...stats, daily: { ...stats.daily, [state.daily]: { grade: m.grade, title: m.title, row: m.row } } }
      write(STATS, stats)
      play(won ? 'achievement' : 'weekDown')
    }
    write(CURRENT, state.phase === 'over' ? null : state)
    set({ run: state, stats, error: null })
  },
  abandon: () => { write(CURRENT, null); set({ run: null, error: null }) },
  savedRun: () => { const r = read<QuickRunState>(CURRENT); return r && r.v === QR_VERSION && r.phase !== 'over' ? r : null },
}))

/** Resume a saved run (from the menu). */
export function resumeQuickRun(): boolean {
  const r = useQuickRun.getState().savedRun()
  if (r) useQuickRun.setState({ run: r, error: null })
  return !!r
}
