import { describe, expect, it } from 'vitest'
import { newGame, randomPlayerInput } from './systems/newGame'
import { bookingFactors, expectedFee, inviteGuest } from './systems/booking'
import { DECISION_GROUPS, decisionWeights, priorities, weighFactors } from './systems/guestDecision'
import { legendAccess } from './systems/endgame'
import { isProtected } from './systems/util'
import { checkResearch, researchCoverage, RESEARCH_FORMAT } from './research'
import { RESEARCH_PROFILES } from './content/researchDb'
import { DATA_SOURCE_RECORDS, LICENSE_RECORDS } from './licensing'
import { Rng } from './rng'
import type { GameState, Guest } from './types'

function game(seed = 61): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
}
const fictional = (s: GameState) => s.guests.filter((g) => !isProtected(g) && g.persona)

describe('2.0 Phase 6: how guests decide', () => {
  it('weights are deterministic, bounded and neutral for protected people', () => {
    const s = game()
    for (const g of s.guests) {
      const w = decisionWeights(g)
      expect(decisionWeights(g)).toEqual(w)
      for (const k of DECISION_GROUPS) { expect(w[k]).toBeGreaterThanOrEqual(0.5); expect(w[k]).toBeLessThanOrEqual(1.8) }
      if (isProtected(g) || !g.persona) for (const k of DECISION_GROUPS) expect(w[k]).toBe(1)
    }
    const legend = s.guests.find((g) => g.id === s.endgame.legendGuestId)!
    expect(priorities(legend)).toEqual({ most: [], least: [] })
  })

  it('different goals weigh the same offer differently', () => {
    const s = game()
    const base = fictional(s)[0]
    const money: Guest = { ...base, persona: { ...base.persona!, goal: 'money', negotiation: 'feeAware' } }
    const cause: Guest = { ...base, persona: { ...base.persona!, goal: 'cause', negotiation: 'relationship' } }
    expect(decisionWeights(money).money).toBeGreaterThan(decisionWeights(cause).money)
    expect(decisionWeights(cause).topic).toBeGreaterThan(decisionWeights(money).topic)
    const f = [{ label: 'fee', impact: 10, visible: true, group: 'money' as const }, { label: 'x', impact: 10, visible: true }]
    expect(weighFactors(f, decisionWeights(money))[0].impact).toBeGreaterThan(weighFactors(f, decisionWeights(cause))[0].impact)
    expect(weighFactors(f, decisionWeights(money))[1].impact).toBe(10) // ungrouped factors untouched
  })

  it('weights never depend on politics (mirrored guests weigh things the same)', () => {
    const g = fictional(game())[3]
    const mirror: Guest = { ...g, politics: { ...g.politics, economic: -g.politics.economic, social: -g.politics.social } }
    expect(decisionWeights(mirror)).toEqual(decisionWeights(g))
  })

  it('every main factor is tagged with what it is about', () => {
    const s = game()
    const g = fictional(s).find((x) => x.appearanceCost > 0) ?? fictional(s)[0]
    const f = bookingFactors(s, g, { guestId: g.id, themes: g.interests.slice(0, 1), fee: expectedFee(s, g) })
    const groups = new Set(f.map((x) => x.group).filter(Boolean))
    for (const k of ['reach', 'prestige', 'topic'] as const) expect(groups.has(k)).toBe(true)
  })

  it('money alone cannot buy a famous guest', () => {
    const s = game()
    const star = fictional(s).filter((g) => g.appearanceCost > 0).sort((a, b) => b.fame - a.fame)[0]
    const moneyLover: Guest = { ...star, persona: { ...star.persona!, goal: 'money', negotiation: 'feeAware' } }
    s.guests = s.guests.map((g) => (g.id === star.id ? moneyLover : g))
    const want = expectedFee(s, moneyLover)
    const fair = bookingFactors(s, moneyLover, { guestId: star.id, themes: [], fee: want }).reduce((a, x) => a + x.impact, 0)
    const lavish = bookingFactors(s, moneyLover, { guestId: star.id, themes: [], fee: want * 1000 }).reduce((a, x) => a + x.impact, 0)
    expect(lavish - fair).toBeLessThanOrEqual(Math.ceil(6 * 1.8) + 1)
    expect(lavish).toBeLessThan(8) // still a no for a brand-new show
    s.finance.cash = 1e9
    expect(inviteGuest(s, { guestId: star.id, themes: [], fee: want * 1000 }, new Rng(1)).outcome).not.toBe('accepted')
  })

  it('cash has no effect on access to the Legend, who cannot be invited with money', () => {
    const s = game()
    const a = legendAccess(s).score
    s.finance.cash = 1e12
    expect(legendAccess(s).score).toBe(a)
    expect(inviteGuest(s, { guestId: s.endgame.legendGuestId, themes: [], fee: 1e9 }, new Rng(2)).outcome).toBe('declined')
  })
})

const fact = (field: string, value: string, host: string) => ({ field, value, source: { url: `https://${host}/p`, publisher: host, retrievedAt: '2026-12-01', licence: 'CC BY-SA 4.0' } })
const file = (profiles: unknown[]) => ({ format: RESEARCH_FORMAT, version: 1, name: 't', profiles })

describe('2.0 Phase 6: research database', () => {
  it('ships empty rather than padded', () => {
    expect(RESEARCH_PROFILES).toHaveLength(0)
    expect(researchCoverage(RESEARCH_PROFILES)).toMatchObject({ profiles: 0, verified: 0, usable: 0 })
  })

  it('accepts only sourced, allowed facts from two independent sources', () => {
    const ok = { name: 'Example Person', category: 'author', facts: [fact('occupation', 'Novelist', 'a.example.org'), fact('notableWork', 'A Book', 'b.example.org')] }
    const r = checkResearch(file([ok]))
    expect(r.profiles).toHaveLength(1)
    expect(r.profiles[0].facts.every((f) => f.source.url.startsWith('https://'))).toBe(true)
    const oneSource = { ...ok, name: 'B', facts: [fact('occupation', 'x', 'a.example.org'), fact('field', 'y', 'a.example.org')] }
    const unsourced = { ...ok, name: 'C', facts: [{ field: 'occupation', value: 'x' }, fact('field', 'y', 'a.example.org')] }
    const http = { ...ok, name: 'D', facts: [{ ...fact('occupation', 'x', 'a.example.org'), source: { ...fact('o', 'x', 'a').source, url: 'http://a.example.org/' } }, fact('field', 'y', 'b.example.org')] }
    const res = checkResearch(file([oneSource, unsourced, http]))
    expect(res.profiles).toHaveLength(0)
    expect(res.rejected.map((x) => x.name)).toEqual(['B', 'C', 'D'])
  })

  it('refuses allegations, private life, beliefs and quotations whatever the source', () => {
    const facts = [fact('occupation', 'Actor', 'a.example.org'), fact('field', 'Film', 'b.example.org')]
    const r = checkResearch(file([
      { name: 'E', category: 'actor', facts, allegations: ['x'] },
      { name: 'F', category: 'actor', facts, politicalViews: 'x' },
      { name: 'G', category: 'actor', facts: [...facts, fact('health', 'x', 'c.example.org'), fact('knownFor', '“a quote”', 'c.example.org')] },
    ]))
    expect(r.rejected.map((x) => x.name)).toEqual(['E', 'F'])
    expect(r.profiles).toHaveLength(1)
    expect(r.profiles[0].facts).toHaveLength(2)
    expect(r.droppedFacts).toBe(2)
  })

  it('cleans untrusted text and rejects bad files', () => {
    expect(checkResearch('not json').error).toBeTruthy()
    expect(checkResearch({ format: 'other' }).error).toBeTruthy()
    const r = checkResearch(file([{ name: '<b>Name</b>‮', category: 'scientist', facts: [fact('field', '<script>x</script>Physics', 'a.example.org'), fact('occupation', 'Researcher', 'b.example.org')] }]))
    expect(r.profiles[0].name).toBe('Name')
    expect(r.profiles[0].facts[0].value).not.toMatch(/[<>]/)
  })

  it('a profile is usable as a guest only with the flag, an approved source and a granted license', () => {
    const p = checkResearch(file([{ name: 'Example Person', category: 'author', verifiedBy: 'Owner', verifiedOn: '2026-12-12', facts: [fact('occupation', 'Novelist', 'a.example.org'), fact('notableWork', 'A Book', 'b.example.org')] }])).profiles
    expect(researchCoverage(p).usable).toBe(0)
    const src = [...DATA_SOURCE_RECORDS, { id: 'research-db', name: 'r', license: 'x', terms: '', approvedBy: 'Owner', approvedOn: '2026-12-12', status: 'approved' as const }]
    expect(researchCoverage(p, { flag: true, sources: src, licenses: LICENSE_RECORDS }).usable).toBe(0)
    expect(researchCoverage(p, { flag: true, sources: src, licenses: [{ subject: 'Example Person', status: 'granted', scope: 's', reference: 'r' }] }).usable).toBe(1)
    expect(researchCoverage(p, { flag: false, sources: src, licenses: [{ subject: 'Example Person', status: 'granted', scope: 's', reference: 'r' }] }).usable).toBe(0)
  })
})
