import { clamp, hashSeed, Rng } from '../rng'
import type { Episode, GameState, Guest, GuestTie, PendingDecision, PoliticalAxis } from '../types'
import { audienceShock } from './audience'
import { addRep, addTrait, guestById, isProtected, log, newId, politicalDistance, remember } from './util'

/**
 * Phase 2 — guest-to-guest relationships (feuds and alliances), public endorsements
 * and criticism, viewpoint diversity, and hot-button stance decisions.
 * All characters are fictional. See docs/RELATIONSHIP_ENGINE.md and docs/POLITICAL_ENGINE.md.
 */

export const TIE_WINDOW = 12 // weeks an appearance keeps influencing allies/rivals

export function tieKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`
}

/** Deterministic from the career seed; uses its own RNG stream so the main stream is untouched. */
export function generateTies(guests: Guest[], seed: number): GuestTie[] {
  const rng = new Rng(hashSeed(`ties:${seed}`))
  const byId = new Map(guests.map((g) => [g.id, g]))
  const ties = new Map<string, GuestTie>()
  // Alliances: existing connections with compatible politics
  for (const g of guests) {
    if (isProtected(g)) continue
    for (const cid of g.connections) {
      const c = byId.get(cid)
      if (!c || isProtected(c)) continue
      const k = tieKey(g.id, c.id)
      if (ties.has(k)) continue
      if (politicalDistance(g.politics, c.politics) < 0.55 && rng.chance(0.45)) {
        ties.set(k, { a: k.split('|')[0], b: k.split('|')[1], kind: 'alliance', strength: rng.int(30, 80), since: 0, public: rng.chance(0.5), cause: 'Longtime friends and collaborators' })
      }
    }
  }
  // Feuds: same field, far apart politically or both combative
  const byCat = new Map<string, Guest[]>()
  for (const g of guests) if (!isProtected(g)) byCat.set(g.category, [...(byCat.get(g.category) ?? []), g])
  const causes = ['A public falling-out over a book review', 'Competing claims to the same idea', 'A heated panel that went viral', 'Years of sniping in interviews', 'A business deal that went sour', 'Opposite sides of a public debate']
  for (const list of byCat.values()) {
    const n = Math.max(1, Math.round(list.length / 6))
    for (let i = 0; i < n * 3 && i < 200; i++) {
      const a = rng.pick(list)
      const b = rng.pick(list)
      if (a === b) continue
      const k = tieKey(a.id, b.id)
      if (ties.has(k)) continue
      const combative = (a.debateAppetite + b.debateAppetite) / 2
      const dist = politicalDistance(a.politics, b.politics)
      if (dist > 0.7 || combative > 0.6 || rng.chance(0.15)) {
        ties.set(k, { a: k.split('|')[0], b: k.split('|')[1], kind: 'feud', strength: rng.int(35, 90), since: 0, public: rng.chance(0.7), cause: rng.pick(causes) })
        if ([...ties.values()].filter((t) => t.kind === 'feud').length > guests.length * 0.3) break
      }
    }
  }
  return [...ties.values()]
}

export function tiesOf(state: GameState, guestId: string): { other: Guest; tie: GuestTie }[] {
  const out: { other: Guest; tie: GuestTie }[] = []
  for (const t of state.ties) {
    const otherId = t.a === guestId ? t.b : t.b === guestId ? t.a : null
    if (!otherId) continue
    const other = guestById(state, otherId)
    if (other) out.push({ other, tie: t })
  }
  return out
}

function tieBetween(state: GameState, a: string, b: string): GuestTie | undefined {
  // same result as comparing tieKey(t.a, t.b) === tieKey(a, b), without building strings
  return state.ties.find((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a))
}

/** Booking factors caused by who you've hosted recently. Hidden ties stay hidden from the player. */
export function tieBookingFactors(state: GameState, g: Guest): { label: string; impact: number; visible: boolean }[] {
  const out: { label: string; impact: number; visible: boolean }[] = []
  // episodes are in publish order, so scan back only through the window
  const recent: Episode[] = []
  for (let i = state.episodes.length - 1; i >= 0; i--) {
    const e = state.episodes[i]
    if (state.week - e.week > TIE_WINDOW) break
    if (e.guestId && e.guestId !== g.id) recent.push(e)
  }
  recent.reverse()
  for (const ep of recent) {
    const t = tieBetween(state, g.id, ep.guestId!)
    if (!t) continue
    const other = guestById(state, ep.guestId!)!
    if (t.kind === 'feud') {
      if (g.debateAppetite > 0.7) out.push({ label: `Wants a chance to answer ${other.name}`, impact: Math.round(4 + t.strength * 0.08), visible: t.public })
      else out.push({ label: t.public ? `You recently hosted their rival ${other.name}` : 'Something about your recent guests bothered them', impact: -Math.round(6 + t.strength * 0.2), visible: t.public })
    } else {
      const sat = ep.metrics.guestSatisfaction
      if (sat >= 65) out.push({ label: `${other.name} spoke well of you`, impact: Math.round(4 + t.strength * 0.12), visible: true })
      else if (sat < 40) out.push({ label: `${other.name} warned them about you`, impact: -Math.round(5 + t.strength * 0.18), visible: t.public })
    }
  }
  const pending = state.flags[`rebuttal-${g.id}`] as number | undefined
  if (pending !== undefined && state.week <= pending) out.push({ label: 'You offered them a right of reply', impact: 22, visible: true })
  return out
}

// ---------------------------------------------------------------- publish hooks

export function onEpisodePublished(state: GameState, ep: Episode, endedHow: string | null, rng: Rng): void {
  // Viewpoint diversity tracked for every published episode
  updateDiversity(state)
  whiplashCheck(state, ep)
  if (!ep.guestId) return
  const g = guestById(state, ep.guestId)
  if (!g || isProtected(g)) return
  const sat = ep.metrics.guestSatisfaction
  const allies = tiesOf(state, g.id).filter((x) => x.tie.kind === 'alliance')
  const rivals = tiesOf(state, g.id).filter((x) => x.tie.kind === 'feud')

  // Public endorsement or criticism
  if (sat >= 78 && rng.chance(0.25 + g.influence / 250)) {
    const boost = g.fame / 60
    state.fame = clamp(state.fame + boost, 0, 100)
    addRep(state, 'guests', 1.2)
    audienceShock(state, 0.004 + g.fame / 15000)
    for (const a of allies) remember(state, a.other.id, `${g.name} recommended your show.`, 4, 2, 0)
    state.endorsements.push({ guestId: g.id, week: state.week, kind: 'praise' })
    state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${g.name} praises their conversation on “${state.podcast.name}”`, body: 'Their followers are checking out the show.', kind: 'player' })
    log(state, 'good', `${g.name} publicly recommended your show.`)
  } else if (endedHow === 'walkout' || sat < 35) {
    addRep(state, 'guests', -1.8)
    addTrait(state, 'fairness', -1)
    for (const a of allies) remember(state, a.other.id, `${g.name} told them about a bad experience on your show.`, -6, -2, -2)
    state.endorsements.push({ guestId: g.id, week: state.week, kind: 'criticism' })
    state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${g.name} criticises their appearance on “${state.podcast.name}”`, body: 'Other guests are taking note.', kind: 'player' })
    log(state, 'bad', `${g.name} is publicly criticising your show.`)
  }
  if (state.endorsements.length > 200) state.endorsements.splice(0, state.endorsements.length - 200)

  // Bridge-building: hosting both sides of a feud fairly
  for (const r of rivals) {
    const theirs = state.episodes.find((e) => e.guestId === r.other.id && state.week - e.week <= TIE_WINDOW && e !== ep)
    if (theirs && theirs.metrics.guestSatisfaction >= 60 && sat >= 60) {
      addTrait(state, 'fairness', 1.5)
      addRep(state, 'journalists', 1)
      state.flags.bridgesBuilt = ((state.flags.bridgesBuilt as number) ?? 0) + 1
      if (rng.chance(0.3)) {
        r.tie.strength = clamp(r.tie.strength - 20, 0, 100)
        log(state, 'good', `Hosting both ${g.name} and ${r.other.name} fairly is cooling their feud.`)
      }
    }
  }
  state.ties = state.ties.filter((t) => t.kind === 'alliance' || t.strength > 10)

  // A public rival may demand a right of reply
  if (ep.metrics.controversy > 35 && state.decisions.length < 3) {
    const r = rivals.find((x) => x.tie.public && x.other.debateAppetite > 0.45)
    if (r && rng.chance(0.5)) pushRebuttalDecision(state, g, r.other)
  }
}

function pushRebuttalDecision(state: GameState, guest: Guest, rival: Guest): void {
  const d: PendingDecision = {
    id: newId(state, 'd'),
    templateId: `social:rebuttal:${rival.id}`,
    title: `${rival.name} wants a right of reply`,
    body: `${rival.name} says your episode with ${guest.name} misrepresented them and is asking for time on your show. (Fictional.)`,
    week: state.week,
    expiresWeek: state.week + 2,
    options: [
      { id: 'offer', label: 'Offer them a full episode', hint: 'Fairer, and they will be easy to book for a while' },
      { id: 'mock', label: 'Mock the request on air', hint: 'Viral, but feeds the feud and looks unfair' },
      { id: 'ignore', label: 'Ignore it', hint: 'Small hit with them' },
    ],
  }
  state.decisions.push(d)
}

// ---------------------------------------------------------------- weekly

export function weeklySocial(state: GameState, rng: Rng): void {
  // ties drift: alliances slowly fade without reinforcement, feuds cool
  for (const t of state.ties) if (rng.chance(0.02)) t.strength = clamp(t.strength - 1, 0, 100)
  // emergent feud in the wider world (fictional)
  if (rng.chance(0.06)) {
    const a = rng.pick(state.guests)
    const b = rng.pick(state.guests)
    if (a !== b && !isProtected(a) && !isProtected(b) && !tieBetween(state, a.id, b.id) && a.fame > 25 && b.fame > 25) {
      const k = tieKey(a.id, b.id)
      state.ties.push({ a: k.split('|')[0], b: k.split('|')[1], kind: 'feud', strength: rng.int(40, 80), since: state.week, public: true, cause: 'A new public spat' })
      state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${a.name} and ${b.name} trade barbs online`, body: 'Booking either of them just got more complicated. (Fictional.)', kind: 'industry' })
    }
  }
  // hot-button stance moment (symmetric options)
  const last = (state.flags.lastStanceWeek as number) ?? -999
  if (state.audience.totalListeners >= 5_000 && state.week - last >= 26 && state.decisions.length < 2 && rng.chance(0.12)) {
    state.flags.lastStanceWeek = state.week
    const issue = rng.pick(STANCE_ISSUES)
    state.decisions.push({
      id: newId(state, 'd'),
      templateId: `social:stance:${issue.id}`,
      title: `Everyone is talking about ${issue.topic}`,
      body: `Listeners are asking where you stand on ${issue.topic}. (Fictional debate.)`,
      week: state.week,
      expiresWeek: state.week + 2,
      options: [
        { id: 'sideA', label: issue.sideA, hint: 'Energises listeners who agree, alienates those who don’t' },
        { id: 'sideB', label: issue.sideB, hint: 'Energises listeners who agree, alienates those who don’t' },
        { id: 'nuance', label: 'Lay out both sides', hint: 'Fairness up, less buzz' },
        { id: 'silent', label: 'Stay out of it', hint: 'Nothing happens' },
      ],
    })
  }
}

export const STANCE_ISSUES: { id: string; topic: string; axis: PoliticalAxis; sideA: string; sideB: string }[] = [
  { id: 'tax', topic: 'the new tax proposal', axis: 'economic', sideA: 'Back higher taxes on the wealthy', sideB: 'Back lower taxes and less spending' },
  { id: 'school', topic: 'the school curriculum fight', axis: 'social', sideA: 'Side with the reformers', sideB: 'Side with the traditionalists' },
  { id: 'speech', topic: 'the platform moderation row', axis: 'civilLiberties', sideA: 'Call for stronger moderation', sideB: 'Call for fewer speech limits' },
  { id: 'trade', topic: 'the trade deal', axis: 'internationalism', sideA: 'Back open trade', sideB: 'Back protecting local industry' },
  { id: 'experts', topic: 'the expert panel’s report', axis: 'institutionalTrust', sideA: 'Defend the experts', sideB: 'Question the experts' },
]

export function resolveSocialDecision(state: GameState, templateId: string, optionId: string, rng: Rng): string {
  const [, kind, ref] = templateId.split(':')
  if (kind === 'rebuttal') {
    const rival = guestById(state, ref)
    if (!rival) return 'They moved on.'
    if (optionId === 'offer') {
      remember(state, rival.id, 'You offered a right of reply.', 15, 8, 2)
      addTrait(state, 'fairness', 1.5)
      state.flags[`rebuttal-${rival.id}`] = state.week + 8
      return `${rival.name} accepts your offer in principle. Invite them in the next 8 weeks.`
    }
    if (optionId === 'mock') {
      remember(state, rival.id, 'You mocked them on air.', -25, -15, -10)
      addTrait(state, 'fairness', -2)
      state.fame = clamp(state.fame + 1.5, 0, 100)
      for (const a of tiesOf(state, rival.id).filter((x) => x.tie.kind === 'alliance')) remember(state, a.other.id, `You mocked their friend ${rival.name}.`, -6)
      return 'The clip spreads, and so does the feud.'
    }
    remember(state, rival.id, 'You ignored their request.', -5)
    return `${rival.name} grumbles but moves on.`
  }
  if (kind === 'stance') {
    const issue = STANCE_ISSUES.find((i) => i.id === ref)
    if (!issue) return 'The moment passes.'
    if (optionId === 'sideA' || optionId === 'sideB') {
      const sign = optionId === 'sideA' ? -1 : 1
      // symmetric: each side has the mirrored effect on the matching axis
      state.publicPolitics[issue.axis] = clamp(state.publicPolitics[issue.axis] + sign * 0.08, -1, 1)
      state.publicPolitics.partisanship = clamp(state.publicPolitics.partisanship + 0.04, -1, 1)
      state.publicPolitics.engagement = clamp(state.publicPolitics.engagement + 0.05, -1, 1)
      for (const seg of state.audience.segments) {
        const agree = sign * seg.politics[issue.axis]
        const d = agree > 0.15 ? 0.03 : agree < -0.15 ? -0.04 : 0
        seg.listeners = clamp(seg.listeners * (1 + d), 0, seg.population)
        seg.loyal = Math.min(seg.loyal, seg.listeners)
        seg.trust = clamp(seg.trust + d * 100, 0, 100)
      }
      state.fame = clamp(state.fame + 0.8, 0, 100)
      addTrait(state, 'independence', -0.5)
      return 'Your take gets shared widely, for better and worse.'
    }
    if (optionId === 'nuance') {
      addTrait(state, 'fairness', 1.2)
      addRep(state, 'journalists', 0.8)
      state.publicPolitics.openness = clamp(state.publicPolitics.openness + 0.04, -1, 1)
      if (rng.chance(0.3)) state.fame = clamp(state.fame + 0.3, 0, 100)
      return 'A thoughtful take. Fewer shares, more respect.'
    }
    return 'You stay out of it.'
  }
  return 'Nothing happens.'
}

// ---------------------------------------------------------------- viewpoint diversity

/** 0..100: spread of political lean among the last 20 guests (any direction counts equally). */
export function viewpointDiversity(state: GameState): number {
  const eps = state.episodes.filter((e) => e.guestId).slice(-20)
  if (eps.length < 4) return 50
  const leans = eps.map((e) => {
    const g = guestById(state, e.guestId!)
    return g ? (g.politics.economic + g.politics.social + g.politics.cultural) / 3 : 0
  })
  const mean = leans.reduce((s, x) => s + x, 0) / leans.length
  const sd = Math.sqrt(leans.reduce((s, x) => s + (x - mean) ** 2, 0) / leans.length)
  return Math.round(clamp(sd * 220, 0, 100))
}

function updateDiversity(state: GameState): void {
  const d = viewpointDiversity(state)
  state.flags.viewpointDiversity = d
  // a show that hosts varied views earns slow credit with journalists and the politically engaged
  if (state.episodes.filter((e) => e.guestId).length >= 8) {
    if (d >= 60) { addRep(state, 'political', 0.3); addRep(state, 'journalists', 0.2) }
    if (d < 20) addTrait(state, 'independence', -0.2)
  }
}

/** Sudden political swings alienate long-time listeners regardless of direction. */
function whiplashCheck(state: GameState, ep: Episode): void {
  if (state.politicsSamples < 12) return
  const dist = politicalDistance(ep.slant, state.publicPolitics)
  if (dist > 0.55) {
    audienceShock(state, -Math.min(0.03, (dist - 0.55) * 0.08), 0.5)
    for (const seg of state.audience.segments) seg.trust = clamp(seg.trust - 1.5, 0, 100)
    state.flags.whiplash = ((state.flags.whiplash as number) ?? 0) + 1
    log(state, 'bad', 'Some longtime listeners were thrown by this episode’s sharp change in tone.')
  }
}

export function feudCountFor(state: GameState, guestId: string): number {
  return tiesOf(state, guestId).filter((x) => x.tie.kind === 'feud').length
}

