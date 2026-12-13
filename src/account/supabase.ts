import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { cloudSlotName, checkCredentials, type AccountBackend, type AccountUser, type AuthResult, type CloudSaveInfo, type AchievementRecord } from './backend'

function toUser(u: User | null | undefined): AccountUser | null {
  if (!u) return null
  const meta = (u.user_metadata ?? {}) as Record<string, unknown>
  const name = typeof meta.full_name === 'string' ? meta.full_name : typeof meta.name === 'string' ? meta.name : null
  return { id: u.id, email: u.email ?? null, name, provider: String(u.app_metadata?.provider ?? 'email') }
}

function friendly(message: string): string {
  if (/invalid login/i.test(message)) return 'Wrong email or password.'
  if (/already registered/i.test(message)) return 'An account with that email already exists. Sign in instead.'
  if (/email not confirmed/i.test(message)) return 'Confirm your email first: open the link we sent you.'
  if (/rate limit/i.test(message)) return 'Too many attempts. Wait a minute and try again.'
  return message
}

/** The real account service. Only the public (publishable) key is ever in the browser. */
export class SupabaseBackend implements AccountBackend {
  readonly kind = 'supabase' as const
  private sb: SupabaseClient
  constructor(url: string, publishableKey: string) {
    this.sb = createClient(url, publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } })
  }
  private redirect() { return typeof location !== 'undefined' ? location.origin + location.pathname : undefined }
  private async uid(): Promise<string> {
    const { data } = await this.sb.auth.getSession()
    const id = data.session?.user.id
    if (!id) throw new Error('Sign in first.')
    return id
  }

  async currentUser() { const { data } = await this.sb.auth.getSession(); return toUser(data.session?.user) }
  onChange(cb: (u: AccountUser | null) => void) {
    const { data } = this.sb.auth.onAuthStateChange((_e, session) => cb(toUser(session?.user)))
    return () => data.subscription.unsubscribe()
  }
  async signUp(email: string, password: string): Promise<AuthResult> {
    const bad = checkCredentials(email, password)
    if (bad) return { ok: false, message: bad }
    const { data, error } = await this.sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: this.redirect() } })
    if (error) return { ok: false, message: friendly(error.message) }
    if (!data.session) return { ok: true, message: 'Check your email and open the link to finish creating your account.' }
    return { ok: true }
  }
  async signIn(email: string, password: string): Promise<AuthResult> {
    const { error } = await this.sb.auth.signInWithPassword({ email: email.trim(), password })
    return error ? { ok: false, message: friendly(error.message) } : { ok: true }
  }
  async signInWithGoogle(): Promise<AuthResult> {
    const { error } = await this.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: this.redirect() } })
    return error ? { ok: false, message: friendly(error.message) } : { ok: true }
  }
  async resetPassword(email: string): Promise<AuthResult> {
    const { error } = await this.sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: this.redirect() })
    return error ? { ok: false, message: friendly(error.message) } : { ok: true, message: 'If that account exists, a reset link is on its way.' }
  }
  async signOut() { await this.sb.auth.signOut() }

  async listSaves(): Promise<CloudSaveInfo[]> {
    const { data, error } = await this.sb.from('cloud_saves').select('slot,label,podcast_name,week,status,updated_at').order('updated_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map((r) => ({ slot: r.slot, label: r.label, podcastName: r.podcast_name ?? '', week: r.week ?? 0, status: r.status ?? '', updatedAt: r.updated_at }))
  }
  async putSave(slot: string, text: string, meta: Omit<CloudSaveInfo, 'slot' | 'updatedAt'> & { saveVersion: number }) {
    const user_id = await this.uid()
    const { error } = await this.sb.from('cloud_saves').upsert({ user_id, slot: cloudSlotName(slot), label: meta.label.slice(0, 80), podcast_name: meta.podcastName.slice(0, 120), week: meta.week, status: meta.status, save_version: meta.saveVersion, data: text, updated_at: new Date().toISOString() })
    if (error) throw new Error(error.message)
  }
  async getSave(slot: string) {
    const { data, error } = await this.sb.from('cloud_saves').select('data').eq('slot', cloudSlotName(slot)).maybeSingle()
    if (error) throw new Error(error.message)
    return data?.data ?? null
  }
  async deleteSave(slot: string) {
    const { error } = await this.sb.from('cloud_saves').delete().eq('slot', cloudSlotName(slot))
    if (error) throw new Error(error.message)
  }
  async listAchievements(): Promise<AchievementRecord[]> {
    const { data, error } = await this.sb.from('player_achievements').select('achievement_id,career,week')
    if (error) throw new Error(error.message)
    return (data ?? []).map((r) => ({ id: r.achievement_id, career: r.career ?? '', week: r.week ?? 0 }))
  }
  async addAchievements(items: AchievementRecord[]) {
    if (!items.length) return
    const user_id = await this.uid()
    const { error } = await this.sb.from('player_achievements').upsert(items.map((a) => ({ user_id, achievement_id: a.id, career: a.career.slice(0, 120), week: a.week })), { onConflict: 'user_id,achievement_id', ignoreDuplicates: true })
    if (error) throw new Error(error.message)
  }
  async deleteAccount(): Promise<AuthResult> {
    const { error } = await this.sb.rpc('delete_my_account')
    if (error) return { ok: false, message: friendly(error.message) }
    await this.sb.auth.signOut()
    return { ok: true }
  }
}
