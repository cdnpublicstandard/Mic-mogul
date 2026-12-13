import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { audienceQuestionAvailable, startInterview, takeTurn } from './systems/interview'
import { conversationAftermath } from './systems/conversation'
import { noTerms } from './systems/contracts'
import { emptySocial, onEpisodeSocial, promoteBooking, replyOptions, replyToPost, REPLIES_PER_WEEK, socialBookingFactor, weeklySocialMedia } from './systems/socialMedia'
import { isProtected } from './systems/util'
import { migrate } from './save'
import { runCareer } from './sim/bot'
import type { Episode, FeedPost, GameState, Guest } from './types'

function fresh(seed = 91): GameState {
  const base = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
  s.player.energy = 100
  s.finance.cash = 50_000
  for (const seg of s.audience.segments) seg.listeners = Math.min(seg.population, 2_000)
  s.audience.totalListeners = s.audience.segments.reduce((a, x) => a + x.listeners, 0)
  return s
}
const ordinary = (s: GameState, f: (g: Guest) => boolean = () => true) => s.guests.find((g) => !isProtected(g) && !g.isLegendCircle && g.id !== s.endgame.legendGuestId && !!g.persona && g.persona.claims.length > 0 && f(g))!
function book(s: GameState, g: Guest, id = 'b9') {
  s.bookings.push({ id, guestId: g.id, week: s.week, feePaid: 0, agreedThemes: g.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false, terms: noTerms() })
}
function post(s: GameState, p: Partial<FeedPost>): FeedPost {
  const x: FeedPost = { id: `p${s.social.feed.length}x`, week: s.week, kind: 'fan', author: 'Dana Quill', handle: '@danaquill', text: 'hi', tone: 'positive', reach: 50, expires: s.week + 2, ...p }
  s.social.feed.unshift(x)
  return x
}

describe('2.0 Phase 9: listener questions', () => {
  it('can be asked once per recording, only with an audience, and lift engagement', () => {
    const s = fresh()
    const g = ordinary(s)
    book(s, g)
    const sess = startInterview(s, 'b9')
    if (typeof sess === 'string') throw new Error(sess)
    expect(audienceQuestionAvailable(s, sess)).toBe(true)
    const t = takeTurn(s, { kind: 'audienceQuestion' }, new Rng(3))!
    expect(t.category).toBe('audience')
    expect(t.question).toMatch(/listener question/i)
    expect(t.deltas.engagement ?? 0).toBeGreaterThan(0)
    expect(takeTurn(s, { kind: 'audienceQuestion' }, new Rng(4))).toBeNull()
    const s2 = fresh(); for (const seg of s2.audience.segments) seg.listeners = 0
    s2.audience.totalListeners = 0
    book(s2, ordinary(s2))
    const sess2 = startInterview(s2, 'b9') as Exclude<ReturnType<typeof startInterview>, string>
    expect(audienceQuestionAvailable(s2, sess2)).toBe(false)
  })
})

describe('2.0 Phase 9: no single move dominates an interview', () => {
  const quality = (pol: (i: number) => Parameters<typeof takeTurn>[1]) => {
    let total = 0
    for (let seed = 1; seed <= 12; seed++) {
      const s = fresh(seed)
      for (const k of Object.keys(s.player.skills)) (s.player.skills as Record<string, number>)[k] = 50
      const g = ordinary(s, (x) => x.fame < 60)
      book(s, g)
      startInterview(s, 'b9')
      const rng = new Rng(seed)
      for (let i = 0; i < 12 && !s.activeInterview!.ended; i++) takeTurn(s, pol(i), rng)
      total += s.activeInterview!.metrics.quality
    }
    return total / 12
  }
  it('spamming one category, or alternating two soft moves, scores below a varied interview', () => {
    const mix = ['friendly', 'personal', 'humorous', 'investigative', 'philosophical', 'emotional', 'evidence'] as const
    const varied = quality((i) => (i % 3 === 2 ? { kind: 'followup' } : { kind: 'question', category: mix[i % mix.length], text: 'q' }))
    for (const c of ['friendly', 'humorous', 'challenging', 'controversial'] as const) expect(quality(() => ({ kind: 'question', category: c, text: 'q' }))).toBeLessThan(varied)
    expect(quality(() => ({ kind: 'letTalk' }))).toBeLessThan(varied)
    expect(quality((i) => (i % 2 ? { kind: 'letTalk' } : { kind: 'question', category: 'friendly', text: 'q' }))).toBeLessThan(varied - 5)
  })
})

describe('2.0 Phase 9: fact-check before release', () => {
  it('turns an unchallenged false claim into an editor’s note instead of misinformation', () => {
    const s = fresh()
    const g = ordinary(s)
    book(s, g)
    const sess = startInterview(s, 'b9') as Exclude<ReturnType<typeof startInterview>, string>
    const c = g.persona!.claims[0]
    c.truth = 'false'
    sess.openClaim = c.id; sess.claimsMade = [c.id]
    takeTurn(s, { kind: 'question', category: 'friendly', text: 'Nice.' }, new Rng(1))
    const acc = s.traits.accuracy
    const r = conversationAftermath(s, sess, new Rng(2), true)
    expect(r.misinformation).toBe(0)
    expect(r.editorNotes).toBe(1)
    expect(s.traits.accuracy).toBeGreaterThan(acc)
  })
  it('costs money and is refused without enough uncommitted cash', () => {
    const s = fresh()
    const g = ordinary(s)
    book(s, g)
    startInterview(s, 'b9')
    applyMut(s, { type: 'turn', action: { kind: 'end' } })
    s.finance.cash = 10
    const r = applyMut(s, { type: 'publish', options: { title: '', editLevel: 'light', headlineStyle: 'curious', clips: 0, cutControversy: false, factCheck: true } })
    expect(r.ok).toBe(false)
    expect(s.activeInterview).not.toBeNull()
    s.finance.cash = 50_000
    const r2 = applyMut(s, { type: 'publish', options: { title: '', editLevel: 'light', headlineStyle: 'curious', clips: 0, cutControversy: false, factCheck: true } })
    expect(r2.ok).toBe(true)
    expect(s.finance.cash).toBeLessThan(50_000)
  })
})

describe('2.0 Phase 9: social media', () => {
  it('never posts as a real person, the Legend or the Legend’s circle', () => {
    for (const seed of [5, 17]) {
      const { state } = runCareer(seed, 'sensational', 'normal', 160)
      const protectedNames = new Set(state.guests.filter((g) => isProtected(g) || g.isLegendCircle || g.id === state.endgame.legendGuestId).map((g) => g.name))
      const legendShow = state.competitors.filter((c) => c.isLegendShow).map((c) => c.name)
      expect(state.social.feed.length).toBeGreaterThan(0)
      for (const p of state.social.feed) {
        expect(protectedNames.has(p.author)).toBe(false)
        expect(legendShow.includes(p.author)).toBe(false)
        if (p.guestId) { const g = state.guests.find((x) => x.id === p.guestId)!; expect(isProtected(g) || g.isLegendCircle).toBe(false) }
      }
    }
  })
  it('a protected guest’s episode produces no post from them', () => {
    const s = fresh()
    const legend = s.guests.find((g) => g.id === s.endgame.legendGuestId)!
    const ep = { id: 'e1', number: 1, week: s.week, title: 't', guestId: legend.id, themes: legend.interests.slice(0, 1), metrics: { guestSatisfaction: 90, engagement: 80, credibility: 70, entertainment: 80, information: 70, viral: 80, controversy: 10, quality: 85 }, headlineStyle: 'curious', editLevel: 'light', clips: 0 } as unknown as Episode
    s.episodes.push(ep)
    onEpisodeSocial(s, ep)
    expect(s.social.feed.some((p) => p.kind === 'guest')).toBe(false)
  })
  it('engaging a troll buys attention at the cost of goodwill; ignoring costs nothing', () => {
    const a = fresh(), b = fresh()
    const pa = post(a, { kind: 'troll', tone: 'negative' }), pb = post(b, { kind: 'troll', tone: 'negative' })
    replyToPost(a, pa.id, 'engage'); replyToPost(b, pb.id, 'ignore')
    expect(a.social.sentiment).toBeLessThan(b.social.sentiment)
    expect(a.social.followers).toBeGreaterThan(b.social.followers)
    expect(a.traits.professionalism).toBeLessThan(b.traits.professionalism)
  })
  it('owning a fair criticism helps; apologizing for an unfair one does not', () => {
    const a = fresh(), b = fresh()
    const pa = post(a, { kind: 'critic', valid: true, tone: 'negative' }), pb = post(b, { kind: 'critic', valid: false, tone: 'negative' })
    replyToPost(a, pa.id, 'apologize'); replyToPost(b, pb.id, 'apologize')
    expect(a.social.sentiment).toBeGreaterThan(0)
    expect(b.social.sentiment).toBeLessThan(0)
  })
  it('limits replies per week and refuses a second reply to the same post', () => {
    const s = fresh()
    const p = post(s, {})
    expect(replyToPost(s, p.id, 'thank')).toBeNull()
    expect(replyToPost(s, p.id, 'thank')).toMatch(/already/)
    for (let i = 1; i < REPLIES_PER_WEEK; i++) expect(replyToPost(s, post(s, {}).id, 'thank')).toBeNull()
    expect(replyToPost(s, post(s, {}).id, 'thank')).toMatch(/enough time online/)
    expect(replyOptions({ kind: 'dm' } as FeedPost)).toEqual(['accept', 'decline'])
  })
  it('a promoted guest who cancels disappoints people', () => {
    const s = fresh()
    const g = ordinary(s)
    book(s, g, 'bp')
    s.bookings[s.bookings.length - 1].week = s.week + 2
    expect(promoteBooking(s, 'bp')).toBeNull()
    expect(promoteBooking(s, 'bp')).toMatch(/Already/)
    s.bookings[s.bookings.length - 1].status = 'cancelled'
    const before = s.social.sentiment
    weeklySocialMedia(s)
    expect(s.social.feed.some((p) => /isn’t happening/.test(p.text))).toBe(true)
    expect(s.social.sentiment).toBeLessThan(before + 1)
  })
  it('a poll closes with the audience’s pick and rewards covering it', () => {
    const s = fresh()
    const opts = Object.keys(s.themes).slice(0, 3)
    expect(applyMut(s, { type: 'startPoll', options: opts }).ok).toBe(true)
    expect(applyMut(s, { type: 'startPoll', options: opts }).ok).toBe(false)
    weeklySocialMedia(s)
    expect(opts).toContain(s.social.poll!.result)
    expect(s.social.pollTheme?.id).toBe(s.social.poll!.result)
  })
  it('buzz and backlash reach ordinary guests, never the Legend', () => {
    const s = fresh()
    const g = ordinary(s)
    s.social.sentiment = 50; s.social.followers = 5_000
    expect(socialBookingFactor(s, g)?.impact).toBeGreaterThan(0)
    s.social.sentiment = -50
    expect(socialBookingFactor(s, g)?.impact).toBeLessThan(0)
    expect(socialBookingFactor(s, s.guests.find((x) => x.id === s.endgame.legendGuestId)!)).toBeNull()
  })
  it('a correction needs something to correct, and then raises accuracy', () => {
    const s = fresh()
    expect(applyMut(s, { type: 'socialStatement', kind: 'correction' }).ok).toBe(false)
    s.episodes.push({ id: 'em', number: 1, week: s.week, misinformation: 1, metrics: {}, themes: [] } as unknown as Episode)
    const acc = s.traits.accuracy
    expect(applyMut(s, { type: 'socialStatement', kind: 'correction' }).ok).toBe(true)
    expect(s.traits.accuracy).toBeGreaterThan(acc)
    expect(applyMut(s, { type: 'socialStatement', kind: 'correction' }).ok).toBe(false)
  })
})

describe('2.0 Phase 9: saves and determinism', () => {
  it('v16 saves migrate with an empty feed and followers in line with the audience', () => {
    const s = fresh() as unknown as Record<string, unknown>
    const old: Record<string, unknown> = { ...s, saveVersion: 16 }
    delete old.social
    const m = migrate(old)
    expect(m.social.feed).toEqual([])
    expect(m.social.followers).toBe(Math.round(m.audience.totalListeners * 0.3))
    expect(JSON.stringify(emptySocial(0))).toBe(JSON.stringify(fresh().social))
  })
  it('stays deterministic', () => {
    const a = runCareer(919, 'grinder', 'normal', 200).state
    const b = runCareer(919, 'grinder', 'normal', 200).state
    expect(JSON.stringify(a.social)).toBe(JSON.stringify(b.social))
  })
})
