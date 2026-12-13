import { describe, expect, it } from 'vitest'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { SAFE, READ_BEST, SOLO_READ_BEST, type Approach } from './content/guestVoice'
import { approachScores } from './systems/interview'
import type { GameState } from './types'

const fresh = (seed = 41): GameState => { const b = randomPlayerInput(seed); return newGame({ seed, difficulty: 'normal', player: b.player, podcast: b.podcast }) }
function begin(g: GameState, guestId: string) {
  g.bookings.push({ id: 'bv', guestId, week: g.week, feePaid: 0, agreedThemes: g.guests.find((x) => x.id === guestId)!.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false })
  const r = applyMut(g, { type: 'startInterview', bookingId: 'bv' })
  expect(r.ok, r.message ?? '').toBe(true)
}
const cats = ['friendly', 'political', 'humorous', 'challenging', 'technical', 'emotional', 'investigative'] as const
function play(g: GameState, n = 7) {
  for (let i = 0; i < n && !g.activeInterview!.ended; i++) applyMut(g, { type: 'turn', action: { kind: 'question', category: cats[i % cats.length], text: 'q' } })
  return g.activeInterview!
}
const fictional = (g: GameState) => g.guests.find((x) => x.fame < 30 && !x.isReal && x.id !== 'legend' && x.persona)!

describe('guest replies and reads (text only)', () => {
  it('gives every guest turn a spoken reply and every unfinished turn a read', () => {
    const g = fresh()
    begin(g, fictional(g).id)
    const s = play(g)
    expect(s.turns.every((t) => t.reply && t.reply.length > 3)).toBe(true)
    expect(new Set(s.turns.map((t) => t.reply)).size).toBeGreaterThan(s.turns.length / 2)
    const open = s.ended ? s.turns.slice(0, -1) : s.turns
    expect(open.every((t) => t.read)).toBe(true)
  })

  it('reads point at the approach the live numbers favour', () => {
    const g = fresh()
    const guest = fictional(g)
    begin(g, guest.id)
    play(g, 3)
    const s = g.activeInterview!
    const sc = approachScores(g, s, guest)
    const top = (Object.keys(sc) as Approach[]).filter((a) => a !== 'listen').sort((a, b) => sc[b] - sc[a]).slice(0, 2)
    const read = s.turns[s.turns.length - 1].read!
    expect(top.some((a) => read.includes(READ_BEST[a]))).toBe(true)
  })

  it('is the same for the same seed and moves', () => {
    const a = fresh(7); const b = fresh(7)
    begin(a, fictional(a).id); begin(b, fictional(b).id)
    expect(play(a).turns.map((t) => [t.reply, t.read])).toEqual(play(b).turns.map((t) => [t.reply, t.read]))
  })

  it('never puts opinions in a protected guest’s mouth', () => {
    const g = fresh()
    const guest = fictional(g)
    guest.isReal = true
    begin(g, guest.id)
    const safe = new Set(Object.values(SAFE).flat())
    for (const t of play(g).turns) expect(safe.has(t.reply!)).toBe(true)
  })

  it('solo episodes get your own line and a live-chat read', () => {
    const g = fresh()
    const r = applyMut(g, { type: 'startSolo', themes: [g.player.interests[0]] })
    expect(r.ok).toBe(true)
    const s = play(g, 2)
    expect(s.turns.every((t) => t.reply)).toBe(true)
    expect(Object.values(SOLO_READ_BEST)).toContain(s.turns[0].read)
  })
})

import { REAL_BY_KEY, REAL_PEOPLE } from './content/realPeople'
const freshReal = (seed = 41): GameState => { const b = randomPlayerInput(seed); return newGame({ seed, difficulty: 'normal', player: b.player, podcast: b.podcast, realPeople: true }) }

describe('real people mode', () => {
  it('is off by default and mixes real people into the fictional cast when on', () => {
    expect(fresh().guests.some((g) => g.isReal || g.realKey)).toBe(false)
    const g = freshReal()
    const real = g.guests.filter((x) => x.realKey && x.id !== 'legend')
    expect(real.length).toBe(REAL_PEOPLE.length)
    expect(g.guests.filter((x) => !x.isReal).length).toBeGreaterThan(300)
    for (const r of real) { expect(r.isReal).toBe(true); expect(r.persona).toBeUndefined(); expect(Object.values(r.politics).every((v) => v === 0)).toBe(true) }
    expect(g.guests.find((x) => x.id === 'legend')!.name).toBe('Joe Rogan')
    expect(new Set(real.map((r) => r.fame >= 80 ? 'top' : r.fame >= 55 ? 'mid' : 'rising')).size).toBe(3)
  })

  it('real guests speak in their own style and deflect politics', () => {
    const g = freshReal(9)
    const guest = g.guests.find((x) => x.realKey && x.id !== 'legend')!
    const p = REAL_BY_KEY.get(guest.realKey!)!
    begin(g, guest.id)
    for (let i = 0; i < 4 && !g.activeInterview!.ended; i++) applyMut(g, { type: 'turn', action: { kind: 'question', category: 'political', text: 'q' } })
    const s = g.activeInterview!
    const deflect = new Set(p.deflect.map((x) => x.replace(/\{t\}/g, '')))
    for (const t of s.turns) expect([...deflect].some((d) => t.reply === d || t.reply!.startsWith(d.split('{')[0]))).toBe(true)
    expect(s.turns.every((t) => !t.claim && !t.quote)).toBe(true)
  })
})

import { CAREER_TARGETS, REAL_TARGETS, careerDisplay, targetFor } from './content/careerTargets'
describe('real ultimate interviews', () => {
  it('uses the ten real people in real mode, fictional characters otherwise, with no duplicates', () => {
    for (const t of CAREER_TARGETS) {
      const b = randomPlayerInput(5)
      const real = newGame({ seed: 5, difficulty: t.level, careerTargetId: t.id, player: b.player, podcast: b.podcast, realPeople: true } as never)
      const fict = newGame({ seed: 5, difficulty: t.level, careerTargetId: t.id, player: b.player, podcast: b.podcast } as never)
      const want = REAL_TARGETS[t.id].name
      expect(careerDisplay(real).name).toBe(want)
      expect(targetFor(real)!.name).toBe(want)
      expect(real.guests.find((g) => g.id === 'legend')!.name).toBe(want)
      expect(real.guests.filter((g) => g.name === want).length).toBe(1)
      expect(fict.guests.some((g) => g.name === want)).toBe(false)
      expect(targetFor(fict)!.name).toBe(t.name)
      expect(real.guests.find((g) => g.id === 'legend')!.realKey).toBe(REAL_TARGETS[t.id].realKey)
      expect(REAL_BY_KEY.has(REAL_TARGETS[t.id].realKey)).toBe(true)
    }
  })
})
