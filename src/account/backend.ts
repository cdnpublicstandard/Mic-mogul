/**
 * Player accounts: sign-in, cloud saves and achievements.
 *
 * The game talks to an `AccountBackend`. Two exist:
 * - `supabase` (src/account/supabase.ts): the real service, used when the build sets
 *   VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Sign-in is then required to play.
 * - `test`: an in-browser stand-in for development and the browser tests only
 *   (enabled with `?accounts=test` in a build without Supabase settings; ignored when Supabase is configured). It never leaves the browser.
 * Without either, accounts are off and the game plays and saves locally as before.
 *
 * Nothing here touches the game engine: saves are the same JSON files the local slots use.
 */

export interface AccountUser { id: string; email: string | null; name: string | null; provider: string }

export interface CloudSaveInfo { slot: string; label: string; podcastName: string; week: number; status: string; updatedAt: string }

export interface AchievementRecord { id: string; career: string; week: number }

export type AuthResult = { ok: true; message?: string } | { ok: false; message: string }

export interface AccountBackend {
  readonly kind: 'supabase' | 'test'
  /** Current user, or null when signed out. */
  currentUser(): Promise<AccountUser | null>
  onChange(cb: (u: AccountUser | null) => void): () => void
  signUp(email: string, password: string): Promise<AuthResult>
  signIn(email: string, password: string): Promise<AuthResult>
  signInWithGoogle(): Promise<AuthResult>
  resetPassword(email: string): Promise<AuthResult>
  signOut(): Promise<void>
  listSaves(): Promise<CloudSaveInfo[]>
  putSave(slot: string, text: string, meta: Omit<CloudSaveInfo, 'slot' | 'updatedAt'> & { saveVersion: number }): Promise<void>
  getSave(slot: string): Promise<string | null>
  deleteSave(slot: string): Promise<void>
  listAchievements(): Promise<AchievementRecord[]>
  /** Records achievements; ones already recorded keep their first unlock. */
  addAchievements(items: AchievementRecord[]): Promise<void>
  /** Deletes the account and everything stored with it. */
  deleteAccount?(): Promise<AuthResult>
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MIN_PASSWORD = 8

export function checkCredentials(email: string, password: string): string | null {
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email address.'
  if (password.length < MIN_PASSWORD) return `Passwords need at least ${MIN_PASSWORD} characters.`
  return null
}

/** Slot names allowed in the cloud (matches the database check). */
export function cloudSlotName(slot: string): string {
  const s = slot.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 64)
  return s || 'save'
}

// ---------------------------------------------------------------------------
// Test backend: everything lives in the given Storage (localStorage in the browser).

interface TestDb {
  users: { id: string; email: string; password: string }[]
  session: string | null
  saves: Record<string, Record<string, CloudSaveInfo & { data: string }>>
  achievements: Record<string, AchievementRecord[]>
}

const TEST_KEY = 'mic-mogul/test-accounts'

export class TestBackend implements AccountBackend {
  readonly kind = 'test' as const
  private listeners = new Set<(u: AccountUser | null) => void>()
  private storage: Storage
  private now: () => string
  constructor(storage: Storage, now: () => string = () => new Date().toISOString()) { this.storage = storage; this.now = now }

  private db(): TestDb {
    try { return JSON.parse(this.storage.getItem(TEST_KEY) ?? '') as TestDb } catch { return { users: [], session: null, saves: {}, achievements: {} } }
  }
  private write(db: TestDb) { this.storage.setItem(TEST_KEY, JSON.stringify(db)) }
  private user(db: TestDb): AccountUser | null {
    const u = db.users.find((x) => x.id === db.session)
    return u ? { id: u.id, email: u.email, name: u.email.split('@')[0], provider: u.password === '' ? 'google' : 'email' } : null
  }
  private emit() { const u = this.user(this.db()); for (const l of this.listeners) l(u) }
  private uid(): string {
    const id = this.db().session
    if (!id) throw new Error('Sign in first.')
    return id
  }

  async currentUser() { return this.user(this.db()) }
  onChange(cb: (u: AccountUser | null) => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb) } }

  async signUp(email: string, password: string): Promise<AuthResult> {
    const bad = checkCredentials(email, password)
    if (bad) return { ok: false, message: bad }
    const db = this.db()
    const e = email.trim().toLowerCase()
    if (db.users.some((u) => u.email === e)) return { ok: false, message: 'An account with that email already exists. Sign in instead.' }
    const id = `test-${db.users.length + 1}`
    db.users.push({ id, email: e, password })
    db.session = id
    this.write(db); this.emit()
    return { ok: true }
  }
  async signIn(email: string, password: string): Promise<AuthResult> {
    const db = this.db()
    const u = db.users.find((x) => x.email === email.trim().toLowerCase() && x.password === password && password !== '')
    if (!u) return { ok: false, message: 'Wrong email or password.' }
    db.session = u.id
    this.write(db); this.emit()
    return { ok: true }
  }
  async signInWithGoogle(): Promise<AuthResult> {
    const db = this.db()
    let u = db.users.find((x) => x.email === 'google.player@example.com')
    if (!u) { u = { id: `test-${db.users.length + 1}`, email: 'google.player@example.com', password: '' }; db.users.push(u) }
    db.session = u.id
    this.write(db); this.emit()
    return { ok: true }
  }
  async resetPassword(email: string): Promise<AuthResult> {
    if (!EMAIL_RE.test(email.trim())) return { ok: false, message: 'Enter a valid email address.' }
    return { ok: true, message: 'If that account exists, a reset link is on its way.' }
  }
  async signOut() { const db = this.db(); db.session = null; this.write(db); this.emit() }

  async listSaves() {
    const s = this.db().saves[this.uid()] ?? {}
    return Object.values(s).map(({ data: _d, ...info }) => info).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }
  async putSave(slot: string, text: string, meta: Omit<CloudSaveInfo, 'slot' | 'updatedAt'> & { saveVersion: number }) {
    const db = this.db(); const id = this.uid()
    const mine = (db.saves[id] ??= {})
    const name = cloudSlotName(slot)
    if (!mine[name] && Object.keys(mine).length >= 25) throw new Error('Cloud save limit reached (25 slots).')
    mine[name] = { slot: name, label: meta.label, podcastName: meta.podcastName, week: meta.week, status: meta.status, updatedAt: this.now(), data: text }
    this.write(db)
  }
  async getSave(slot: string) { return this.db().saves[this.uid()]?.[cloudSlotName(slot)]?.data ?? null }
  async deleteSave(slot: string) { const db = this.db(); delete db.saves[this.uid()]?.[cloudSlotName(slot)]; this.write(db) }
  async listAchievements() { return [...(this.db().achievements[this.uid()] ?? [])] }
  async addAchievements(items: AchievementRecord[]) {
    const db = this.db(); const id = this.uid()
    const mine = (db.achievements[id] ??= [])
    for (const a of items) if (!mine.some((m) => m.id === a.id)) mine.push(a)
    this.write(db)
  }
  async deleteAccount(): Promise<AuthResult> {
    const db = this.db(); const id = this.uid()
    db.users = db.users.filter((u) => u.id !== id); delete db.saves[id]; delete db.achievements[id]; db.session = null
    this.write(db); this.emit()
    return { ok: true }
  }
}
