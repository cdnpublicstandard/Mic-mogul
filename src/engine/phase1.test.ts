import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { startInterview } from './systems/interview'
import { applyEpisode } from './systems/audience'
import { readTopic } from './systems/topics'
import { framedSlant, framingOf, emptyStance } from './systems/framing'
import { compliantOptions, mustHold, noTerms, publishBreaches, underExclusive } from './systems/contracts'
import { guestById } from './systems/util'
import { migrate } from './save'
import { STORY_TEMPLATES } from './content/storylines'
import type { Episode, GameState, Guest, GuestTerms } from './types'
import { runCareer } from './sim/bot'

function fresh(seed = 41): GameState {
  const base = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
  s.player.energy = 100
  s.timePlan.recording = 15
  return s
}
function guest(s: GameState, f: (g: Guest) => boolean = () => true): Guest {
  return s.guests.find((g) => g.id !== 'legend' && !g.isReal && g.interests.length > 1 && f(g))!
}
function book(s: GameState, g: Guest, terms: Partial<GuestTerms> = {}, id = 'bk') {
  s.bookings.push({ id, guestId: g.id, week: s.week, feePaid: 0, agreedThemes: g.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false, terms: { ...noTerms(), ...terms } })
}
function ep(s: GameState, themes: string[]): Episode {
  return {
    id: 'x', number: 1, week: s.week, title: 't', guestId: null, themes, editLevel: 'light', headlineStyle: 'descriptive', clips: 0, downloads: 0, newListeners: 0, lostListeners: 0, revenue: 0,
    slant: { ...s.publicPolitics }, isLegend: false, summary: '',
    metrics: { guestSatisfaction: 60, engagement: 60, credibility: 60, entertainment: 60, information: 60, viral: 30, controversy: 10, quality: 60 },
  }
}
function seedAudience(s: GameState) {
  for (const seg of s.audience.segments) { seg.listeners = seg.population * 0.002; seg.loyal = seg.listeners * 0.4 }
}

describe('2.0 trending topics', () => {
  it('a breaking story and an oversaturated one produce materially different results', () => {
    const a = fresh(), b = fresh()
    seedAudience(a); seedAudience(b)
    const t = a.podcast.categoryId === 'technology' ? 'ai' : 'ai'
    a.themes[t] = { popularity: 78, saturation: 12, momentum: 4 }
    b.themes[t] = { popularity: 78, saturation: 90, momentum: 0 }
    expect(readTopic(a, t).phase).toBe('breaking')
    expect(readTopic(b, t).phase).toBe('saturated')
    const ra = applyEpisode(a, ep(a, [t]), new Rng(5))
    const rb = applyEpisode(b, ep(b, [t]), new Rng(5))
    expect(ra.gained).toBeGreaterThan(rb.gained * 1.4)
  })

  it('cold topics reach fewer people than steady ones', () => {
    const a = fresh(), b = fresh()
    seedAudience(a); seedAudience(b)
    a.themes.books = { popularity: 15, saturation: 20, momentum: 0 }
    b.themes.books = { popularity: 45, saturation: 20, momentum: 0 }
    expect(applyEpisode(b, ep(b, ['books']), new Rng(2)).gained).toBeGreaterThan(applyEpisode(a, ep(a, ['books']), new Rng(2)).gained)
  })

  it('a guest whose field is in the news is harder and pricier to book', async () => {
    const { bookingFactors, expectedFee } = await import('./systems/booking')
    const s = fresh()
    const g = guest(s, (x) => x.appearanceCost > 0)
    for (const id of g.interests) s.themes[id] = { popularity: 20, saturation: 20, momentum: 0 }
    const quiet = bookingFactors(s, g, { guestId: g.id, themes: [], fee: 0 }).reduce((a, f) => a + f.impact, 0)
    const quietFee = expectedFee(s, g)
    for (const id of g.interests) s.themes[id] = { popularity: 92, saturation: 30, momentum: 0 }
    const hot = bookingFactors(s, g, { guestId: g.id, themes: [], fee: 0 }).reduce((a, f) => a + f.impact, 0)
    expect(hot).toBeLessThan(quiet)
    expect(expectedFee(s, g)).toBeGreaterThan(quietFee)
  })
})

describe('2.0 interview framing', () => {
  it('challenging and endorsing the same guest send opposite political signals', () => {
    const s = fresh()
    const g = { ...guest(s), politics: { ...guest(s).politics, economic: 0.8, social: 0.7 } }
    const endorse = { ...emptyStance(), endorse: 5, neutral: 2 }
    const challenge = { ...emptyStance(), challenge: 5, neutral: 2 }
    const neutral = { ...emptyStance(), neutral: 7 }
    const outlook = { ...s.player.outlook, economic: 0, social: 0 }
    const e = framedSlant(g, outlook, [], endorse)
    const c = framedSlant(g, outlook, [], challenge)
    const n = framedSlant(g, outlook, [], neutral)
    expect(e.economic).toBeGreaterThan(0.4)
    expect(c.economic).toBeLessThan(0)
    expect(Math.abs(n.economic)).toBeLessThan(0.2)
    expect(framingOf(endorse)).toBe('endorse')
    expect(framingOf(challenge)).toBe('challenge')
    expect(framingOf(neutral)).toBe('neutral')
    expect(framingOf({ ...emptyStance(), investigate: 4, neutral: 3 })).toBe('investigate')
    expect(framingOf({ ...emptyStance(), promote: 2, neutral: 6 })).toBe('promote')
  })

  it('is symmetric: a mirrored guest produces a mirrored signal', () => {
    const s = fresh()
    const base = guest(s)
    const right = { ...base, politics: { ...base.politics, economic: 0.7, social: 0.6, cultural: 0.5 } }
    const left = { ...base, politics: { ...base.politics, economic: -0.7, social: -0.6, cultural: -0.5 } }
    const outlook = { ...s.player.outlook }
    for (const k of Object.keys(outlook) as (keyof typeof outlook)[]) outlook[k] = 0
    for (const st of [{ ...emptyStance(), endorse: 4 }, { ...emptyStance(), challenge: 4 }, { ...emptyStance(), promote: 3, neutral: 3 }]) {
      const r = framedSlant(right, outlook, [], st), l = framedSlant(left, outlook, [], st)
      expect(r.economic).toBeCloseTo(-l.economic, 6)
      expect(r.social).toBeCloseTo(-l.social, 6)
    }
  })

  it('a published endorsement moves public identity toward the guest; a challenge moves it away', () => {
    const run = (kind: 'endorse' | 'challenge') => {
      const s = fresh(77)
      const g = guest(s)
      g.politics.economic = 0.9
      book(s, g)
      startInterview(s, 'bk')
      for (let i = 0; i < 4; i++) applyMut(s, { type: 'turn', action: kind === 'endorse' ? { kind: 'endorse' } : { kind: 'question', category: 'challenging', text: 'Critics say you are wrong.' } })
      applyMut(s, { type: 'turn', action: { kind: 'end' } })
      const r = applyMut(s, { type: 'publish', options: { title: '', editLevel: 'light', headlineStyle: 'descriptive', clips: 0, cutControversy: false } })
      expect(r.ok).toBe(true)
      return s
    }
    const e = run('endorse'), c = run('challenge')
    expect(e.episodes[0].framing).toBe('endorse')
    expect(c.episodes[0].framing).toBe('challenge')
    expect(e.publicPolitics.economic).toBeGreaterThan(c.publicPolitics.economic + 0.1)
    expect(e.traits.independence).toBeLessThan(c.traits.independence)
  })
})

describe('2.0 guest contracts', () => {
  it('raising an off-limits topic is a breach with consequences', () => {
    const s = fresh()
    const g = guest(s)
    const banned = g.interests[1]
    book(s, g, { bannedThemes: [banned] })
    startInterview(s, 'bk')
    const trust0 = s.relationships[g.id]?.trust ?? 0
    applyMut(s, { type: 'turn', action: { kind: 'changeTopic', themeId: banned } })
    expect(s.activeInterview!.breaches!.some((b) => b.kind === 'topic')).toBe(true)
    expect(s.relationships[g.id].trust).toBeLessThan(trust0 - 10)
    expect(s.bookings[0].breaches?.length).toBe(1)
  })

  it('the agreed length is enforced; overtime needs goodwill or it is a breach', () => {
    const s = fresh()
    const g = guest(s)
    book(s, g, { maxRounds: 4 })
    startInterview(s, 'bk')
    expect(s.activeInterview!.maxRounds).toBe(4)
    for (let i = 0; i < 3; i++) applyMut(s, { type: 'turn', action: { kind: 'question', category: 'adversarial', text: 'Why should anyone believe you?' } })
    if (!s.activeInterview!.ended) {
      applyMut(s, { type: 'turn', action: { kind: 'overtime' } })
      expect(s.activeInterview!.maxRounds).toBe(6)
      expect(s.activeInterview!.breaches!.some((b) => b.kind === 'length')).toBe(true)
    }
  })

  it('edit rights, plugs and publication dates are checked at publish', () => {
    const s = fresh()
    const g = guest(s)
    book(s, g, { editRights: 'noCuts', plug: 'their new book', embargoUntil: s.week + 2 })
    startInterview(s, 'bk')
    applyMut(s, { type: 'turn', action: { kind: 'end' } })
    const opts = { editLevel: 'tight' as const, cutControversy: true, headlineStyle: 'curious' as const }
    const kinds = publishBreaches(s, s.activeInterview!, opts).map((b) => b.kind).sort()
    expect(kinds).toEqual(['date', 'edit', 'plug'])
    expect(compliantOptions(s.activeInterview, opts).editLevel).toBe('light')
    expect(compliantOptions(s.activeInterview, opts).cutControversy).toBe(false)
    expect(mustHold(s, s.activeInterview)).toBe(true)
    // advancing the week holds an embargoed recording instead of shelving it
    applyMut(s, { type: 'advanceWeek' })
    expect(s.held).toHaveLength(1)
    expect(s.activeInterview).toBeNull()
  })

  it('a held recording can be released later and published', () => {
    const s = fresh()
    const g = guest(s)
    book(s, g, { embargoUntil: s.week + 1 })
    startInterview(s, 'bk')
    applyMut(s, { type: 'turn', action: { kind: 'plug' } })
    applyMut(s, { type: 'turn', action: { kind: 'end' } })
    expect(applyMut(s, { type: 'holdRecording' }).ok).toBe(true)
    applyMut(s, { type: 'advanceWeek' })
    expect(applyMut(s, { type: 'resumeHeld', bookingId: 'bk' }).ok).toBe(true)
    const r = applyMut(s, { type: 'publish', options: { title: '', editLevel: 'light', headlineStyle: 'descriptive', clips: 0, cutControversy: false } })
    expect(r.ok).toBe(true)
    expect(s.episodes[0].breaches).toBe(0)
  })

  it('publishing in breach hurts the relationship more than publishing in line', () => {
    const run = (breachIt: boolean) => {
      const s = fresh()
      const g = guest(s)
      book(s, g, { editRights: 'noCuts' })
      startInterview(s, 'bk')
      applyMut(s, { type: 'turn', action: { kind: 'end' } })
      applyMut(s, { type: 'publish', options: { title: '', editLevel: breachIt ? 'tight' : 'light', headlineStyle: 'descriptive', clips: 0, cutControversy: breachIt } })
      return { trust: s.relationships[g.id].trust, rel: s.traits.reliability }
    }
    const ok = run(false), bad = run(true)
    expect(bad.trust).toBeLessThan(ok.trust - 10)
    expect(bad.rel).toBeLessThan(ok.rel)
  })

  it('an exclusive keeps the guest off rival shows', () => {
    const s = fresh()
    const g = guest(s)
    book(s, g, { exclusiveUntil: s.week + 5 })
    expect(underExclusive(s, g.id)).toBe(true)
    s.week += 6
    expect(underExclusive(s, g.id)).toBe(false)
  })

  it('accepted invitations come with negotiated terms', () => {
    const s = fresh(9)
    let terms = 0
    for (const g of s.guests.filter((x) => x.fame < 30 && x.id !== 'legend').slice(0, 30)) {
      s.audience.totalListeners = 50_000
      const r = applyMut(s, { type: 'invite', input: { guestId: g.id, themes: g.interests.slice(0, 1), fee: g.appearanceCost } })
      if ((r.data as { outcome: string }).outcome === 'accepted') terms++
    }
    expect(terms).toBeGreaterThan(0)
    expect(s.bookings.every((b) => !!b.terms)).toBe(true)
  })
})

describe('2.0 living world', () => {
  it('runs an economy cycle, elections and connected storylines on its own', () => {
    const { state } = runCareer(1234, 'idle', 'normal', 330)
    const w = state.world
    expect(w.election.history.length).toBeGreaterThanOrEqual(1)
    expect(w.chronicle.length).toBeGreaterThan(3)
    expect(w.chronicle.some((c) => c.tag.startsWith('story:'))).toBe(true)
    expect(Number.isFinite(w.economy.index)).toBe(true)
  })

  it('player coverage changes how a storyline ends', async () => {
    const lw = await import('./systems/livingWorld')
    const t = STORY_TEMPLATES.find((x) => x.id === 'cold-case')!
    const end = (coverage: number) => {
      const s = fresh(5)
      lw.weeklyLivingWorld(s, new Rng(1)) // warm up
      s.world.storylines = [{ id: 's1', templateId: t.id, title: t.title, stage: 1, startedWeek: 0, nextWeek: s.week, themes: t.themes, guestIds: [], playerCoverage: coverage, done: false }]
      for (let i = 0; i < 3; i++) { lw.weeklyLivingWorld(s, new Rng(i)); s.week++ }
      return s.world.storylines.find((x) => x.id === 's1')!.stage
    }
    expect(end(3)).toBe(2)
    expect(end(0)).toBe(3)
  })

  it('election candidates are drawn from both sides of the economic axis', () => {
    const { state } = runCareer(99, 'balanced', 'normal', 140)
    const h = state.world.election
    const cands = h.candidates.length ? h.candidates : []
    if (cands.length >= 2) {
      expect(cands.some((c) => c.politics.economic < 0)).toBe(true)
      expect(cands.some((c) => c.politics.economic > 0)).toBe(true)
    }
    expect(h.history.length + (cands.length ? 1 : 0)).toBeGreaterThan(0)
  })

  it('old saves migrate to the living world', () => {
    const s = fresh() as unknown as Record<string, unknown>
    const old: Record<string, unknown> = { ...s, saveVersion: 9 }
    delete old.world; delete old.held
    const m = migrate(old)
    expect(m.world.election.week).toBeGreaterThan(0)
    expect(m.held).toEqual([])
  })

  it('stays deterministic', () => {
    const a = runCareer(321, 'balanced', 'normal', 200).state
    const b = runCareer(321, 'balanced', 'normal', 200).state
    expect(JSON.stringify(a.world)).toBe(JSON.stringify(b.world))
    expect(a.audience.totalListeners).toBe(b.audience.totalListeners)
    expect(guestById(a, a.guests[3].id)!.fame).toBe(guestById(b, b.guests[3].id)!.fame)
  })
})
