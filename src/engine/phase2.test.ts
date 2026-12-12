import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { startInterview, takeTurn } from './systems/interview'
import { conversationAftermath, contradictionKnown } from './systems/conversation'
import { earlySupport, recordAppearance, weeklyGuestLife } from './systems/guestLife'
import { inviteGuest } from './systems/booking'
import { noTerms } from './systems/contracts'
import { makePersona } from './content/personas'
import { migrate } from './save'
import type { GameState, Guest, GuestClaim } from './types'
import { runCareer } from './sim/bot'

function fresh(seed = 52): GameState {
  const base = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
  s.player.energy = 100
  return s
}
function guest(s: GameState, f: (g: Guest) => boolean = () => true): Guest {
  return s.guests.find((g) => g.id !== 'legend' && !g.isReal && !!g.persona && g.persona.claims.length > 0 && f(g))!
}
function startWith(s: GameState, g: Guest, claim?: Partial<GuestClaim>) {
  s.bookings.push({ id: 'bk', guestId: g.id, week: s.week, feePaid: 0, agreedThemes: g.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false, terms: noTerms() })
  const sess = startInterview(s, 'bk')
  if (typeof sess === 'string') throw new Error(sess)
  const c = g.persona!.claims[0]
  Object.assign(c, claim)
  sess.openClaim = c.id
  sess.claimsMade = [c.id]
  return { sess, c }
}

describe('2.0 guest personalities', () => {
  it('are deterministic per seed and guest', () => {
    const a = fresh(7), b = fresh(7)
    const ga = guest(a)
    expect(JSON.stringify(ga.persona)).toBe(JSON.stringify(b.guests.find((x) => x.id === ga.id)!.persona))
    expect(JSON.stringify(makePersona(ga, 7))).toBe(JSON.stringify(makePersona(ga, 7)))
  })
  it('are never given to the Legend or licensed real people', () => {
    const s = fresh()
    for (const g of s.guests) if (g.id === 'legend' || g.isReal) expect(g.persona).toBeUndefined()
    expect(s.guests.filter((g) => g.persona).length).toBeGreaterThan(50)
  })
  it('include a mix of true, exaggerated and false claims across guests', () => {
    const s = fresh()
    const truths = new Set(s.guests.flatMap((g) => g.persona?.claims.map((c) => c.truth) ?? []))
    expect(truths).toEqual(new Set(['true', 'exaggerated', 'false']))
  })
})

describe('2.0 conversational interviews', () => {
  it('asking for evidence exposes an exaggeration and raises accuracy on publish', () => {
    const s = fresh()
    const g = guest(s)
    const { sess } = startWith(s, g, { truth: 'exaggerated' })
    const t = takeTurn(s, { kind: 'evidence' }, new Rng(1))!
    expect(t.answer).toMatch(/overstated|softens|not quite/i)
    expect(sess.tested?.[0].result).toBe('walkedBack')
    const acc = s.traits.accuracy
    const r = conversationAftermath(s, sess, new Rng(2))
    expect(r.factChecks).toBe(1)
    expect(s.traits.accuracy).toBeGreaterThan(acc)
  })
  it('letting a false claim pass counts as misinformation and costs accuracy', () => {
    const s = fresh()
    const g = guest(s)
    const { sess } = startWith(s, g, { truth: 'false' })
    takeTurn(s, { kind: 'question', category: 'friendly', text: 'Nice.' }, new Rng(1))
    expect(sess.unaddressed).toContain(g.persona!.claims[0].id)
    const acc = s.traits.accuracy
    const r = conversationAftermath(s, sess, new Rng(2))
    expect(r.misinformation).toBe(1)
    expect(s.traits.accuracy).toBeLessThan(acc)
  })
  it('a blunt challenge to a true claim is unfair and costs fairness', () => {
    const s = fresh()
    const g = guest(s)
    const { sess } = startWith(s, g, { truth: 'true' })
    takeTurn(s, { kind: 'challengeClaim' }, new Rng(1))
    expect(sess.tested?.[0].result).toBe('unfair')
    const fair = s.traits.fairness
    conversationAftermath(s, sess, new Rng(2))
    expect(s.traits.fairness).toBeLessThan(fair)
  })
  it('confronting with the record needs research, and then exposes a false claim', () => {
    const s = fresh()
    const g = guest(s)
    const { sess, c } = startWith(s, g, { truth: 'false', contradiction: 'They said the opposite in an old interview.' })
    sess.prep = 10; s.researchBank[g.id] = 0
    expect(contradictionKnown(s, sess, c)).toBe(false)
    s.researchBank[g.id] = 50
    expect(contradictionKnown(s, sess, c)).toBe(true)
    const t = takeTurn(s, { kind: 'contradiction' }, new Rng(1))!
    expect(sess.tested?.[0].result).toBe('exposed')
    expect(t.deltas.viral ?? 0).toBeGreaterThan(3)
    expect(c.exposedWeek).toBe(s.week)
  })
  it('contradiction and challenge do nothing without a claim on the table', () => {
    const s = fresh()
    const g = guest(s)
    const { sess } = startWith(s, g)
    sess.openClaim = null
    expect(takeTurn(s, { kind: 'contradiction' }, new Rng(1))).toBeNull()
    expect(sess.round).toBe(0)
  })
  it('chasing a thread with a follow-up beats an ordinary follow-up', () => {
    const run = (thread: boolean) => {
      const s = fresh()
      const g = guest(s)
      const { sess } = startWith(s, g)
      sess.openClaim = null
      if (thread) sess.thread = { text: 'x', round: sess.round }
      const t = takeTurn(s, { kind: 'followup' }, new Rng(9))!
      return (t.deltas.information ?? 0) + (t.deltas.engagement ?? 0)
    }
    expect(run(true)).toBeGreaterThan(run(false) + 5)
  })
  it('a returning guest gets an opener that remembers the last visit', () => {
    const s = fresh()
    const g = guest(s)
    g.timesOnPlayerShow = 1
    s.episodes.push({ id: 'e', number: 1, week: 0, title: 'Old chat', guestId: g.id, themes: [], editLevel: 'light', headlineStyle: 'descriptive', clips: 0, downloads: 0, newListeners: 0, lostListeners: 0, revenue: 0, slant: { ...s.publicPolitics }, isLegend: false, summary: '', metrics: { guestSatisfaction: 60, engagement: 60, credibility: 60, entertainment: 60, information: 60, viral: 30, controversy: 10, quality: 60 } })
    const { sess } = startWith(s, g)
    expect(sess.opener).toBeTruthy()
  })
})

describe('2.0 guest lives', () => {
  it('life events happen over a year and are recorded in guest histories', () => {
    const s = fresh()
    const rng = new Rng(3)
    for (let w = 0; w < 52; w++) { s.week++; weeklyGuestLife(s, rng) }
    const events = s.guests.flatMap((g) => g.persona?.history ?? [])
    expect(events.length).toBeGreaterThan(15)
    for (const g of s.guests) if (g.id === 'legend' || g.isReal) expect(g.persona).toBeUndefined()
  })
  it('retired or away guests cannot be booked', () => {
    const s = fresh()
    const g = guest(s)
    g.persona!.status = 'retired'
    const r = inviteGuest(s, { guestId: g.id, themes: g.interests.slice(0, 1), fee: 0 }, new Rng(1))
    expect(r.outcome).toBe('declined')
    expect(r.message).toMatch(/retired/)
    g.persona!.status = 'active'; g.persona!.awayUntil = s.week + 5
    expect(inviteGuest(s, { guestId: g.id, themes: g.interests.slice(0, 1), fee: 0 }, new Rng(1)).message).toMatch(/away/)
  })
  it('guests you hosted early remember it once they are famous', () => {
    const s = fresh()
    const g = guest(s, (x) => x.fame < 40)
    recordAppearance(s, g)
    g.fame += 30
    expect(earlySupport(g)).toBe(30)
    weeklyGuestLife(s, new Rng(5))
    expect(s.flags[`grateful-${g.id}`]).toBe(true)
    const r = inviteGuest(s, { guestId: g.id, themes: g.interests.slice(0, 1), fee: 0 }, new Rng(1))
    expect(r.factors.some((f) => f.label.includes('before they were famous'))).toBe(true)
  })
})

describe('2.0 phase 2 saves and determinism', () => {
  it('migrates a version 10 save by giving guests personalities', () => {
    const s = fresh()
    const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown>
    old.saveVersion = 10
    for (const g of old.guests as Guest[]) delete g.persona
    const m = migrate(old) as GameState
    expect(m.guests.filter((g) => g.persona).length).toBe(s.guests.filter((g) => g.persona).length)
  })
  it('same seed and strategy give the same career', () => {
    const a = runCareer(77, 'balanced', 'normal', 120)
    const b = runCareer(77, 'balanced', 'normal', 120)
    expect(JSON.stringify(a.result)).toBe(JSON.stringify(b.result))
    expect(a.state.rngState).toBe(b.state.rngState)
  })
  it('a played week through apply stays deterministic with the new systems', () => {
    const a = fresh(9), b = fresh(9)
    b.createdAt = a.createdAt; b.id = a.id
    for (let i = 0; i < 10; i++) { applyMut(a, { type: 'advanceWeek' }); applyMut(b, { type: 'advanceWeek' }) }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})
