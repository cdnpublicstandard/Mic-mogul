import { create } from 'zustand'
import type { GameState } from '../engine/types'
import { apply, type Action } from '../engine/engine'
import { newGame, type NewGameInput } from '../engine/systems/newGame'
import { coachDefaultHidden } from '../ui/coach'
import { play, type Sfx } from '../ui/sfx'
import { deserialize, listSlots, loadSlot, saveSlot, deleteSlot, serialize, type SlotInfo } from '../engine/save'

export type Screen =
  | 'dashboard' | 'planner' | 'guests' | 'studio' | 'interview' | 'publish' | 'episodes' | 'audience' | 'reputation'
  | 'competitors' | 'news' | 'finance' | 'sponsors' | 'equipment' | 'company' | 'personal' | 'crisis' | 'objective' | 'achievements'
  | 'history' | 'saves' | 'settings' | 'help' | 'social'

export interface Toast { id: number; text: string; kind: 'info' | 'good' | 'bad' }

interface Store {
  game: GameState | null
  /** The game as it stood when the current week began (career moments compare against it). */
  weekStart: GameState | null
  screen: Screen
  menu: 'main' | 'new' | 'load' | 'quick' | null
  toasts: Toast[]
  theme: 'dark' | 'light'
  selectedGuestId: string | null
  /** Guided tour: screens visited this career, and whether the tour is hidden. */
  coachVisited: Screen[]
  coachHidden: boolean
  setCoachHidden: (hidden: boolean) => void
  start: (input: NewGameInput) => void
  dispatch: (a: Action) => { ok: boolean; message: string | null; data?: unknown }
  go: (s: Screen) => void
  setMenu: (m: Store['menu']) => void
  toast: (text: string, kind?: Toast['kind']) => void
  dismiss: (id: number) => void
  setTheme: (t: 'dark' | 'light') => void
  selectGuest: (id: string | null) => void
  save: (slot: string, label: string) => void
  load: (slot: string) => string | null
  remove: (slot: string) => void
  slots: () => SlotInfo[]
  exportSave: () => string
  importSave: (text: string) => string | null
  quit: () => void
  /** Open a game that came from somewhere other than a local slot (e.g. a cloud save). */
  loadState: (g: GameState) => void
}

const AUTOSAVE = 'autosave'
/** Called after every local save, so the account layer can copy it to the cloud. */
export const persistHooks: { saved: ((state: GameState, label: string, manual: boolean, slot: string) => void) | null } = { saved: null }
const persisted = (state: GameState, label: string, manual: boolean, slot: string) => { try { persistHooks.saved?.(state, label, manual, slot) } catch { /* cloud copy is best effort */ } }
let toastId = 0
/** Actions after which the career is checkpointed locally (meaningful decisions, not every tap). */
const CHECKPOINT: ReadonlySet<Action['type']> = new Set<Action['type']>(['advanceWeek', 'publish', 'acceptCounter', 'quickInvite', 'acceptPitch', 'holdRecording', 'acceptSponsor', 'buyEquipment', 'upgradeStudio', 'moveProperty'])
/** Why a write failed, in words a player can act on. */
export function storageError(e: unknown): string {
  const name = e instanceof DOMException ? e.name : ''
  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || /quota/i.test(String(e))) return 'Browser storage is full, so this save did not happen. Your previous save is still there. Export your career (Saves) or delete old slots to make room.'
  return 'This browser blocked saving, so progress is not being kept. Export your career from Saves to keep it.'
}
/** In-memory fallback when the browser blocks storage (private modes, sandboxed frames). */
class MemoryStorage implements Storage {
  private m = new Map<string, string>()
  get length() { return this.m.size }
  clear() { this.m.clear() }
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null }
  key(i: number) { return [...this.m.keys()][i] ?? null }
  removeItem(k: string) { this.m.delete(k) }
  setItem(k: string, v: string) { this.m.set(k, String(v)) }
}
let resolvedStorage: Storage | null | undefined
export let storageIsPersistent = true
export const gameStorage = (): Storage | null => storage()
const storage = (): Storage | null => {
  if (resolvedStorage !== undefined) return resolvedStorage
  try {
    const ls = typeof localStorage !== 'undefined' ? localStorage : null
    if (ls) { ls.setItem('mic-mogul/probe', '1'); ls.removeItem('mic-mogul/probe') }
    resolvedStorage = ls
  } catch {
    resolvedStorage = typeof window !== 'undefined' ? new MemoryStorage() : null
    storageIsPersistent = false
  }
  return resolvedStorage
}

/** Which sound (if any) an action deserves. Cosmetic only. */
function soundFor(a: Action, before: GameState, after: GameState): Sfx | null {
  if (after.achievements.length > before.achievements.length) return 'achievement'
  switch (a.type) {
    case 'startInterview': case 'startSolo': return 'onAir'
    case 'turn': {
      const t = after.activeInterview?.turns[after.activeInterview.turns.length - 1]
      if (!t || (before.activeInterview?.turns.length ?? 0) === after.activeInterview!.turns.length) return null
      return t.revelation ? 'reveal' : t.clip ? 'clip' : null
    }
    case 'publish': return after.episodes.length > before.episodes.length ? 'publish' : null
    case 'buyEquipment': case 'upgradeStudio': case 'moveProperty': case 'acceptSponsor': return 'cash'
    case 'advanceWeek': return after.audience.totalListeners >= before.audience.totalListeners ? 'weekUp' : 'weekDown'
    default: return null
  }
}

const coachKey = (id: string) => `mic-mogul/coach/${id}`
function readCoach(g: GameState): { coachVisited: Screen[]; coachHidden: boolean } {
  try {
    const raw = storage()?.getItem(coachKey(g.id))
    if (raw) { const c = JSON.parse(raw); return { coachVisited: Array.isArray(c.visited) ? c.visited : [], coachHidden: !!c.hidden } }
  } catch { /* fall through */ }
  return { coachVisited: [], coachHidden: coachDefaultHidden(g) }
}
function writeCoach(g: GameState | null, visited: Screen[], hidden: boolean) {
  if (!g) return
  try { storage()?.setItem(coachKey(g.id), JSON.stringify({ visited, hidden })) } catch { /* not critical */ }
}

export const useGame = create<Store>((set, get) => ({
  game: null,
  weekStart: null,
  screen: 'dashboard',
  menu: 'main',
  toasts: [],
  theme: (storage()?.getItem('mic-mogul/theme') as 'dark' | 'light') || 'dark',
  selectedGuestId: null,
  coachVisited: [],
  coachHidden: false,
  setCoachHidden: (coachHidden) => { set({ coachHidden }); writeCoach(get().game, get().coachVisited, coachHidden) },
  start: (input) => {
    let g = newGame(input)
    if (g.config.playStyle === 'quick') g = apply(g, { type: 'autopilot' }).state
    set({ game: g, weekStart: g, menu: null, screen: 'help', coachVisited: [], coachHidden: false })
    const s = storage()
    try { if (s) saveSlot(s, AUTOSAVE, g, 'Autosave') } catch (e) { get().toast(storageError(e), 'bad') }
    if (!storageIsPersistent) get().toast('This browser is not keeping saves (private mode?). Export your career from Saves to keep it.', 'info')
    persisted(g, 'Autosave', true, AUTOSAVE)
  },
  dispatch: (a) => {
    const g = get().game
    if (!g) return { ok: false, message: 'No game loaded.' }
    try {
      const r = apply(g, a)
      set({ game: r.state, weekStart: r.state.week !== g.week ? r.state : get().weekStart ?? g })
      if (r.ok) { const fx = soundFor(a, g, r.state); if (fx) play(fx) }
      if (r.ok && CHECKPOINT.has(a.type)) {
        const s = storage()
        // setItem is all-or-nothing: if it fails, the previous autosave is left intact
        try { if (s) saveSlot(s, AUTOSAVE, r.state, 'Autosave') } catch (e) { get().toast(`Autosave failed. ${storageError(e)}`, 'bad') }
        persisted(r.state, 'Autosave', r.state.status !== 'active', AUTOSAVE)
      }
      return { ok: r.ok, message: r.message, data: r.data }
    } catch (e) {
      console.error(e)
      const msg = e instanceof Error ? e.message : String(e)
      get().toast(`Something went wrong: ${msg}`, 'bad')
      return { ok: false, message: msg }
    }
  },
  go: (screen) => {
    const { coachVisited, coachHidden, game } = get()
    if (coachVisited.includes(screen)) { set({ screen }); return }
    const visited = [...coachVisited, screen]
    set({ screen, coachVisited: visited })
    writeCoach(game, visited, coachHidden)
  },
  setMenu: (menu) => set({ menu }),
  toast: (text, kind = 'info') => {
    const id = ++toastId
    set({ toasts: [...get().toasts, { id, text, kind }].slice(-4) })
    setTimeout(() => get().dismiss(id), 5000)
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setTheme: (theme) => {
    storage()?.setItem('mic-mogul/theme', theme)
    document.documentElement.classList.toggle('light', theme === 'light')
    set({ theme })
  },
  selectGuest: (id) => set({ selectedGuestId: id }),
  save: (slot, label) => {
    const g = get().game
    const s = storage()
    if (!g || !s) return
    try { saveSlot(s, slot, g, label) } catch (e) { get().toast(storageError(e), 'bad'); return }
    get().toast(storageIsPersistent ? `Saved “${label}”.` : `Saved “${label}” for this visit only: this browser is not keeping saves.`, storageIsPersistent ? 'good' : 'info')
    persisted(g, label, true, slot)
  },
  load: (slot) => {
    const s = storage()
    if (!s) return 'Storage unavailable.'
    try {
      const g = loadSlot(s, slot)
      set({ game: g, weekStart: g, menu: null, screen: 'dashboard', ...readCoach(g) })
      return null
    } catch (e) {
      return e instanceof Error ? e.message : String(e)
    }
  },
  remove: (slot) => { const s = storage(); if (s) deleteSlot(s, slot) },
  slots: () => { const s = storage(); return s ? listSlots(s) : [] },
  exportSave: () => { const g = get().game; return g ? serialize(g, 'Export') : '' },
  importSave: (text) => {
    try {
      const g = deserialize(text)
      set({ game: g, weekStart: g, menu: null, screen: 'dashboard', ...readCoach(g) })
      return null
    } catch (e) {
      return e instanceof Error ? e.message : String(e)
    }
  },
  quit: () => {
    const g = get().game
    if (g) {
      const s = storage()
      try { if (s && g.status === 'active') saveSlot(s, AUTOSAVE, g, 'Autosave') } catch (e) { get().toast(`Could not save on the way out. ${storageError(e)}`, 'bad') }
      persisted(g, 'Autosave', true, AUTOSAVE)
    }
    set({ game: null, weekStart: null, menu: 'main' }) },
  loadState: (g) => set({ game: g, weekStart: g, menu: null, screen: 'dashboard', ...readCoach(g) }),
}))
