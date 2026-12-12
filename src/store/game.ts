import { create } from 'zustand'
import type { GameState } from '../engine/types'
import { apply, type Action } from '../engine/engine'
import { newGame, type NewGameInput } from '../engine/systems/newGame'
import { deserialize, listSlots, loadSlot, saveSlot, deleteSlot, serialize, type SlotInfo } from '../engine/save'

export type Screen =
  | 'dashboard' | 'planner' | 'guests' | 'studio' | 'interview' | 'publish' | 'episodes' | 'audience' | 'reputation'
  | 'competitors' | 'news' | 'finance' | 'sponsors' | 'equipment' | 'company' | 'personal' | 'crisis' | 'objective' | 'achievements'
  | 'history' | 'saves' | 'settings' | 'help'

export interface Toast { id: number; text: string; kind: 'info' | 'good' | 'bad' }

interface Store {
  game: GameState | null
  screen: Screen
  menu: 'main' | 'new' | 'load' | null
  toasts: Toast[]
  theme: 'dark' | 'light'
  selectedGuestId: string | null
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
}

const AUTOSAVE = 'autosave'
let toastId = 0
const storage = (): Storage | null => (typeof localStorage !== 'undefined' ? localStorage : null)

export const useGame = create<Store>((set, get) => ({
  game: null,
  screen: 'dashboard',
  menu: 'main',
  toasts: [],
  theme: (storage()?.getItem('mic-mogul/theme') as 'dark' | 'light') || 'dark',
  selectedGuestId: null,
  start: (input) => {
    const g = newGame(input)
    set({ game: g, menu: null, screen: 'help' })
    const s = storage()
    if (s) saveSlot(s, AUTOSAVE, g, 'Autosave')
  },
  dispatch: (a) => {
    const g = get().game
    if (!g) return { ok: false, message: 'No game loaded.' }
    try {
      const r = apply(g, a)
      set({ game: r.state })
      if (a.type === 'advanceWeek' || a.type === 'publish') {
        const s = storage()
        try { if (s) saveSlot(s, AUTOSAVE, r.state, 'Autosave') } catch { get().toast('Autosave failed: browser storage is full.', 'bad') }
      }
      return { ok: r.ok, message: r.message, data: r.data }
    } catch (e) {
      console.error(e)
      const msg = e instanceof Error ? e.message : String(e)
      get().toast(`Something went wrong: ${msg}`, 'bad')
      return { ok: false, message: msg }
    }
  },
  go: (screen) => set({ screen }),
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
    saveSlot(s, slot, g, label)
    get().toast(`Saved “${label}”.`, 'good')
  },
  load: (slot) => {
    const s = storage()
    if (!s) return 'Storage unavailable.'
    try {
      const g = loadSlot(s, slot)
      set({ game: g, menu: null, screen: 'dashboard' })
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
      set({ game: g, menu: null, screen: 'dashboard' })
      return null
    } catch (e) {
      return e instanceof Error ? e.message : String(e)
    }
  },
  quit: () => set({ game: null, menu: 'main' }),
}))
