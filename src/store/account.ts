import { create } from 'zustand'
import { TestBackend, type AccountBackend, type AccountUser, type AuthResult, type CloudSaveInfo } from '../account/backend'
import { cloudAutosaveSlot, newAchievements, packSave, saveMeta, shouldPushAutosave, unpackSave } from '../account/sync'
import { deserialize, listSlots, readSlotText, serialize } from '../engine/save'
import type { GameState } from '../engine/types'
import { gameStorage, persistHooks, useGame } from './game'

export type AccountMode = 'off' | 'supabase' | 'test'

/** Which account service this build uses. */
export function accountMode(): AccountMode {
  const env = import.meta.env
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY) return 'supabase'
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('accounts') === 'test') return 'test'
  return 'off'
}

const importedKey = (uid: string) => `mic-mogul/account/${uid}/local-imported`

interface AccountStore {
  mode: AccountMode
  status: 'loading' | 'signedOut' | 'signedIn' | 'off'
  user: AccountUser | null
  cloudSaves: CloudSaveInfo[]
  achievementIds: string[]
  /** Local saves on this device not yet offered for upload to this account. */
  localToImport: number
  busy: boolean
  lastSync: string | null
  syncError: string | null
  init: () => Promise<void>
  signUp: (email: string, password: string) => Promise<AuthResult>
  signIn: (email: string, password: string) => Promise<AuthResult>
  signInWithGoogle: () => Promise<AuthResult>
  resetPassword: (email: string) => Promise<AuthResult>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  uploadLocal: () => Promise<number>
  skipLocal: () => void
  openCloud: (slot: string) => Promise<string | null>
  deleteCloud: (slot: string) => Promise<void>
  push: (state: GameState, label: string, slot: string) => Promise<void>
  deleteAccount: () => Promise<AuthResult>
}

let backend: AccountBackend | null = null
let lastAutoPush = 0
let unsub: (() => void) | null = null

async function makeBackend(mode: AccountMode): Promise<AccountBackend | null> {
  if (mode === 'test') return new TestBackend(gameStorage() ?? localStorage)
  if (mode === 'supabase') {
    const { SupabaseBackend } = await import('../account/supabase')
    return new SupabaseBackend(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string)
  }
  return null
}

function localCount(uid: string): number {
  const s = gameStorage()
  if (!s || s.getItem(importedKey(uid))) return 0
  return listSlots(s).length
}

export const useAccount = create<AccountStore>((set, get) => {
  const onUser = async (user: AccountUser | null) => {
    if (!user) { set({ user: null, status: 'signedOut', cloudSaves: [], achievementIds: [], localToImport: 0 }); return }
    set({ user, status: 'signedIn', localToImport: localCount(user.id) })
    await get().refresh()
  }
  const guard = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    set({ busy: true })
    try { const r = await fn(); set({ syncError: null }); return r } catch (e) { set({ syncError: e instanceof Error ? e.message : String(e) }); return fallback } finally { set({ busy: false }) }
  }
  return {
    mode: accountMode(),
    status: 'loading',
    user: null,
    cloudSaves: [],
    achievementIds: [],
    localToImport: 0,
    busy: false,
    lastSync: null,
    syncError: null,
    init: async () => {
      const mode = get().mode
      if (mode === 'off') { set({ status: 'off' }); return }
      if (!backend) backend = await makeBackend(mode)
      if (!backend) { set({ status: 'off' }); return }
      unsub?.()
      unsub = backend.onChange((u) => { if (u?.id !== get().user?.id || !u) void onUser(u) })
      persistHooks.saved = (state, label, manual, slot) => {
        if (get().status !== 'signedIn') return
        const now = Date.now()
        if (!manual && !shouldPushAutosave(lastAutoPush, now)) return
        if (slot === 'autosave') lastAutoPush = now
        void get().push(state, label, slot)
      }
      await onUser(await backend.currentUser())
    },
    signUp: (e, p) => backend ? backend.signUp(e, p) : Promise.resolve({ ok: false, message: 'Accounts are not set up.' }),
    signIn: (e, p) => backend ? backend.signIn(e, p) : Promise.resolve({ ok: false, message: 'Accounts are not set up.' }),
    signInWithGoogle: () => backend ? backend.signInWithGoogle() : Promise.resolve({ ok: false, message: 'Accounts are not set up.' }),
    resetPassword: (e) => backend ? backend.resetPassword(e) : Promise.resolve({ ok: false, message: 'Accounts are not set up.' }),
    signOut: async () => {
      const g = useGame.getState().game
      if (g && get().status === 'signedIn') await get().push(g, 'Autosave', 'autosave')
      useGame.getState().quit()
      await backend?.signOut()
      await onUser(null)
    },
    refresh: async () => {
      if (!backend || get().status !== 'signedIn') return
      await guard(async () => {
        const [cloudSaves, ach] = await Promise.all([backend!.listSaves(), backend!.listAchievements()])
        set({ cloudSaves, achievementIds: ach.map((a) => a.id), lastSync: new Date().toISOString() })
      }, undefined)
    },
    uploadLocal: async () => {
      const s = gameStorage(); const u = get().user
      if (!backend || !s || !u) return 0
      const n = await guard(async () => {
        let count = 0
        for (const info of listSlots(s)) {
          const text = readSlotText(s, info.slot)
          if (!text) continue
          const state = deserialize(text)
          await backend!.putSave(info.slot === 'autosave' ? cloudAutosaveSlot(state.id) : info.slot, await packSave(text), saveMeta(state, info.label))
          await backend!.addAchievements(newAchievements(state, get().achievementIds))
          count++
        }
        return count
      }, -1)
      if (n >= 0) { s.setItem(importedKey(u.id), new Date().toISOString()); set({ localToImport: 0 }); await get().refresh() }
      return n
    },
    skipLocal: () => { const s = gameStorage(); const u = get().user; if (s && u) s.setItem(importedKey(u.id), 'skipped'); set({ localToImport: 0 }) },
    openCloud: async (slot) => {
      if (!backend) return 'Accounts are not set up.'
      try {
        const stored = await backend.getSave(slot)
        if (!stored) return 'That cloud save is empty.'
        useGame.getState().loadState(deserialize(await unpackSave(stored)))
        return null
      } catch (e) { return e instanceof Error ? e.message : String(e) }
    },
    deleteCloud: async (slot) => { if (backend) await guard(() => backend!.deleteSave(slot), undefined); await get().refresh() },
    push: async (state, label, slot) => {
      if (!backend || get().status !== 'signedIn') return
      await guard(async () => {
        await backend!.putSave(slot === 'autosave' ? cloudAutosaveSlot(state.id) : slot, await packSave(serialize(state, label)), saveMeta(state, label))
        const fresh = newAchievements(state, get().achievementIds)
        if (fresh.length) await backend!.addAchievements(fresh)
      }, undefined)
      await get().refresh()
    },
    deleteAccount: async () => {
      if (!backend?.deleteAccount) return { ok: false, message: 'Account deletion is not available.' }
      const r = await backend.deleteAccount()
      if (r.ok) { useGame.getState().quit(); await onUser(null) }
      return r
    },
  }
})
