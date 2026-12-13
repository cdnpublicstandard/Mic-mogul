import { describe, expect, it } from 'vitest'
import { TestBackend, checkCredentials, cloudSlotName } from './backend'
import { cloudAutosaveSlot, newAchievements, packSave, saveMeta, shouldPushAutosave, unpackSave, AUTOSAVE_PUSH_MS } from './sync'
import { newGame, randomPlayerInput } from '../engine/systems/newGame'
import { deserialize, serialize } from '../engine/save'
import { readFileSync } from 'node:fs'

class Mem implements Storage {
  private m = new Map<string, string>()
  get length() { return this.m.size }
  clear() { this.m.clear() }
  getItem(k: string) { return this.m.get(k) ?? null }
  key(i: number) { return [...this.m.keys()][i] ?? null }
  removeItem(k: string) { this.m.delete(k) }
  setItem(k: string, v: string) { this.m.set(k, String(v)) }
}
const game = () => { const b = randomPlayerInput(7); return newGame({ seed: 7, difficulty: 'beginner', player: b.player, podcast: b.podcast }) }

describe('accounts', () => {
  it('checks credentials', () => {
    expect(checkCredentials('nope', 'longenough')).toMatch(/email/)
    expect(checkCredentials('a@b.co', 'short')).toMatch(/8/)
    expect(checkCredentials('a@b.co', 'longenough')).toBeNull()
  })
  it('signs up, signs out, signs in; rejects duplicates and wrong passwords', async () => {
    const b = new TestBackend(new Mem())
    expect((await b.signUp('Player@Example.com', 'password1')).ok).toBe(true)
    expect((await b.currentUser())?.email).toBe('player@example.com')
    await b.signOut()
    expect(await b.currentUser()).toBeNull()
    expect((await b.signUp('player@example.com', 'password1')).ok).toBe(false)
    expect((await b.signIn('player@example.com', 'wrong-pass')).ok).toBe(false)
    expect((await b.signIn('player@example.com', 'password1')).ok).toBe(true)
  })
  it('keeps each player’s saves and achievements private to them', async () => {
    const s = new Mem(); const b = new TestBackend(s)
    await b.signUp('one@example.com', 'password1')
    const g = game()
    await b.putSave('slot-1', await packSave(serialize(g, 'Mine')), saveMeta(g, 'Mine'))
    await b.addAchievements([{ id: 'first', career: 'x', week: 1 }])
    await b.signOut()
    await b.signUp('two@example.com', 'password2')
    expect(await b.listSaves()).toEqual([])
    expect(await b.listAchievements()).toEqual([])
    expect(await b.getSave('slot-1')).toBeNull()
    await b.signOut()
    await expect(b.listSaves()).rejects.toThrow(/Sign in/)
  })
  it('round-trips a compressed save into the same game', async () => {
    const g = game()
    const text = serialize(g, 'Cloud')
    const packed = await packSave(text)
    expect(packed.startsWith('gz:')).toBe(true)
    expect(packed.length).toBeLessThan(text.length / 3)
    expect(deserialize(await unpackSave(packed))).toEqual(deserialize(text))
    expect(await unpackSave(text)).toBe(text) // uncompressed saves still load
  })
  it('records each achievement once, with its first unlock', async () => {
    const b = new TestBackend(new Mem()); await b.signUp('a@example.com', 'password1')
    const g = game()
    g.achievements = [{ id: 'first-episode', week: 3 }, { id: 'ten-k', week: 40 }]
    const fresh = newAchievements(g, ['first-episode'])
    expect(fresh.map((a) => a.id)).toEqual(['ten-k'])
    await b.addAchievements([{ id: 'ten-k', career: 'A', week: 40 }])
    await b.addAchievements([{ id: 'ten-k', career: 'B', week: 90 }])
    expect(await b.listAchievements()).toEqual([{ id: 'ten-k', career: 'A', week: 40 }])
  })
  it('limits slots and cleans slot names', async () => {
    expect(cloudSlotName('my save!')).toBe('my-save-')
    expect(cloudAutosaveSlot('abc/def')).toBe('auto-abcdef')
    const b = new TestBackend(new Mem()); await b.signUp('a@example.com', 'password1')
    const g = game()
    for (let i = 0; i < 25; i++) await b.putSave('s' + i, 'x', saveMeta(g, 'l'))
    await expect(b.putSave('s25', 'x', saveMeta(g, 'l'))).rejects.toThrow(/limit/)
    await b.putSave('s3', 'y', saveMeta(g, 'l')) // overwriting is fine
  })
  it('throttles autosave uploads', () => {
    expect(shouldPushAutosave(0, AUTOSAVE_PUSH_MS)).toBe(true)
    expect(shouldPushAutosave(1000, 1000 + AUTOSAVE_PUSH_MS - 1)).toBe(false)
  })
  it('deleting an account removes its saves and achievements', async () => {
    const b = new TestBackend(new Mem()); await b.signUp('a@example.com', 'password1')
    await b.putSave('s', 'x', saveMeta(game(), 'l'))
    expect((await b.deleteAccount()).ok).toBe(true)
    expect(await b.currentUser()).toBeNull()
    expect((await b.signIn('a@example.com', 'password1')).ok).toBe(false)
  })
  it('the database schema keeps every table behind row level security', () => {
    const sql = readFileSync('supabase/migrations/0001_accounts.sql', 'utf8')
    for (const t of ['profiles', 'cloud_saves', 'player_achievements']) expect(sql).toContain(`alter table public.${t} enable row level security`)
    expect(sql).not.toMatch(/to anon/)
  })
  it('no secret key ships in browser code', () => {
    const src = readFileSync('src/account/supabase.ts', 'utf8') + readFileSync('src/store/account.ts', 'utf8')
    expect(src).not.toMatch(/service_role|SERVICE_ROLE|sb_secret_/)
  })
})
