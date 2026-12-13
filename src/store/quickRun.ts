import { create } from 'zustand'
import { decodeChallenge, quickApply, newQuickRun, restoreRun, summary, unlockState, type Challenge, type QRAction, type QuickRunInput, type QuickRunState } from '../engine/quickRun'
import { gameStorage, storageError, storageIsPersistent } from './game'
import { play } from '../ui/sfx'
import type { Unlock } from '../engine/content/quickRunExtras'

const CURRENT = 'mic-mogul/quickrun/current'
const STATS = 'mic-mogul/quickrun/stats'

export interface QRStats { runs: number; landed: number; bestWeek: number | null; daily: Record<string, { grade: string; title: string; row: string; score?: number }>; streak?: number; lastDaily?: string | null; stars?: number; bestScore?: number; bestDaily?: number }
const EMPTY: QRStats = { runs: 0, landed: 0, bestWeek: null, daily: {}, streak: 0, lastDaily: null, stars: 0, bestScore: 0, bestDaily: 0 }

/** 'ok': saved; 'memory': this browser isn't keeping data; 'failed': the last write failed (message says why). */
export type SaveStatus = { kind: 'ok' | 'memory' | 'failed'; message?: string }

function readRaw(key: string): unknown {
  try { const raw = gameStorage()?.getItem(key); return raw ? JSON.parse(raw) : null } catch { return undefined }
}
function write(key: string, v: unknown): SaveStatus {
  try {
    const s = gameStorage()
    if (!s) return { kind: 'memory' }
    if (v == null) s.removeItem(key); else s.setItem(key, JSON.stringify(v))
    return { kind: storageIsPersistent ? 'ok' : 'memory' }
  } catch (e) { return { kind: 'failed', message: storageError(e) } }
}
function readStats(): QRStats {
  const raw = readRaw(STATS)
  if (!raw || typeof raw !== 'object') return { ...EMPTY }
  const o = raw as Partial<QRStats>
  const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : 0)
  return {
    runs: n(o.runs), landed: n(o.landed), bestWeek: typeof o.bestWeek === 'number' ? o.bestWeek : null,
    daily: o.daily && typeof o.daily === 'object' ? o.daily : {}, streak: n(o.streak), lastDaily: typeof o.lastDaily === 'string' ? o.lastDaily : null,
    stars: n(o.stars), bestScore: n(o.bestScore), bestDaily: n(o.bestDaily),
  }
}

/** Today's date in UTC, YYYY-MM-DD: one daily challenge worldwide, changing at 00:00 UTC. */
export function today(): string { return new Date().toISOString().slice(0, 10) }
const dayBefore = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)

/** A challenge from a shared link (#qr=...), read once at start-up. */
export function challengeFromLocation(): Challenge | null {
  if (typeof location === 'undefined') return null
  const m = /[#&]qr=([0-9a-z.]+)/i.exec(location.hash)
  return m ? decodeChallenge(m[1]!) : null
}

interface QRStore {
  run: QuickRunState | null
  stats: QRStats
  error: string | null
  save: SaveStatus
  /** A saved run that could not be resumed, and why. */
  notice: string | null
  /** A challenge someone shared with you, waiting on the setup screen. */
  invite: Challenge | null
  /** What the run that just ended earned: stars, unlocks, and whether it beat your best. */
  reward: { stars: number; unlocked: Unlock[]; newBest: boolean; newDailyBest: boolean } | null
  setInvite: (c: Challenge | null) => void
  start: (input: QuickRunInput) => void
  act: (a: QRAction) => void
  abandon: () => void
  savedRun: () => QuickRunState | null
  dismissNotice: () => void
}

export const useQuickRun = create<QRStore>((set, get) => ({
  run: null,
  stats: readStats(),
  error: null,
  save: { kind: storageIsPersistent ? 'ok' : 'memory' },
  notice: null,
  invite: null,
  reward: null,
  setInvite: (invite) => set({ invite }),
  start: (input) => { const run = newQuickRun(input); set({ run, error: null, invite: null, reward: null, save: write(CURRENT, run) }); play('onAir') },
  act: (a) => {
    const prev = get().run
    if (!prev) return
    const { state, error } = quickApply(prev, a)
    if (error) { set({ error }); play('bad'); return }
    const last = state.interview?.turns[state.interview.turns.length - 1] ?? state.episodes[state.episodes.length - 1]?.turns.at(-1)
    if (a.type === 'ask' && last) play(last.story && last.mood === 'good' ? 'reveal' : last.clip ? 'clip' : last.mood === 'bad' ? 'weekDown' : last.mood === 'good' ? 'laugh' : 'tap')
    if (a.type === 'bombshell') play(last?.bombshell === 'rode-good' ? 'clip' : last?.bombshell === 'rode-bad' ? 'weekDown' : 'tap')
    if (a.type === 'callLegend' || a.type === 'pick') play('onAir')
    if (a.type === 'next' && state.phase === 'pick') play('weekUp')
    if (a.type === 'pick' && state.phase === 'event') play('gasp')
    if (a.type === 'event') play(state.interview?.eventNote?.good ? 'clip' : 'weekDown')
    if (a.type === 'buy') play('studioUp')
    if (a.type === 'guestSpot') play(state.recap?.spot?.good ? 'laugh' : 'tap')
    let reward = get().reward
    let stats = get().stats
    if (state.phase === 'over' && prev.phase !== 'over') {
      const m = summary(state)
      const won = !!state.result?.landed
      const before = unlockState(stats.stars ?? 0).owned.length
      const stars = (stats.stars ?? 0) + m.stars
      const newBest = m.score > (stats.bestScore ?? 0)
      const newDailyBest = !!state.daily && m.score > (stats.bestDaily ?? 0)
      reward = { stars: m.stars, unlocked: unlockState(stars).owned.slice(before), newBest, newDailyBest }
      stats = { ...stats, runs: stats.runs + 1, landed: stats.landed + (won ? 1 : 0), bestWeek: won ? Math.min(stats.bestWeek ?? 99, state.result!.week!) : stats.bestWeek, stars, bestScore: Math.max(stats.bestScore ?? 0, m.score), bestDaily: state.daily ? Math.max(stats.bestDaily ?? 0, m.score) : stats.bestDaily }
      if (state.daily && !stats.daily[state.daily]) {
        // a streak counts days you played the daily; missing a day just starts a new one (no penalty)
        const streak = stats.lastDaily === dayBefore(state.daily) ? (stats.streak ?? 0) + 1 : 1
        stats = { ...stats, daily: { ...stats.daily, [state.daily]: { grade: m.grade, title: m.title, row: m.row, score: m.score } }, streak, lastDaily: state.daily }
      }
      write(STATS, stats)
      play(won ? 'achievement' : 'weekDown')
    }
    const save = write(CURRENT, state.phase === 'over' ? null : state)
    set({ run: state, stats, error: null, save, reward })
  },
  abandon: () => { write(CURRENT, null); set({ run: null, error: null }) },
  savedRun: () => {
    const raw = readRaw(CURRENT)
    if (raw == null) return null
    const r = restoreRun(raw)
    if (!r.run) {
      // don't keep offering a run that can't be resumed; say why once
      write(CURRENT, null)
      const notice = `Your saved Quick Run couldn’t be resumed: ${r.error}`
      queueMicrotask(() => set({ notice }))
      return null
    }
    return r.run.phase === 'over' ? null : r.run
  },
  dismissNotice: () => set({ notice: null }),
}))

/** Resume a saved run (from the menu). */
export function resumeQuickRun(): boolean {
  const r = useQuickRun.getState().savedRun()
  if (r) useQuickRun.setState({ run: r, error: null })
  return !!r
}
