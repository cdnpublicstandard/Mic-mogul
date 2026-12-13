import { clamp, type Rng } from '../rng'
import type { GameState, InterviewSession, LegendMoment, LegendRoad, PendingDecision } from '../types'
import { careerDisplay, targetEpisodes, targetFor } from '../content/careerTargets'
import { accessThreshold, FINAL_RETRY_WAIT, legendAccess } from './endgame'
import { careerStage, STAGES } from './stages'
import { addRep, credibility, guestById, log, newId, rel } from './util'
import { LEGEND_PACKS } from './prep'

/**
 * 2.0 Phase 11: the road to the final interview (spec §27), twelve steps. Most steps are read
 * from what the player has already done; three add new play:
 *  7. Competing for the slot: a pitch against a rival show that also wants the interview.
 *  10. The interview itself: a unique event with named segments, an opening that reflects your
 *      career, and one moment where the conversation turns to you, chosen from your own history.
 *  12. Consequences: what changed, written down and applied.
 * Victory rules are unchanged: only a completed, successful, published interview on your show wins.
 * All dialogue around the Legend is narrated, never presented as a quotation.
 */

export function emptyRoad(): LegendRoad {
  return { pitchWeek: null, pitch: null, rivalId: null, epilogue: [] }
}

const road = (state: GameState): LegendRoad => (state.endgame.road ??= emptyRoad())

export interface RoadStep { n: number; title: string; done: boolean; detail: string }

export function legendRoad(state: GameState): RoadStep[] {
  const e = state.endgame
  const t = targetFor(state)
  const who = careerDisplay(state).name
  const acc = legendAccess(state)
  const cred = credibility(state)
  const credNeed = t?.credibility ?? 60
  const circle = state.guests.filter((g) => g.isLegendCircle && (state.relationships[g.id]?.trust ?? 0) > 35).length
  const refNeed = Math.max(1, t?.referrals ?? 1)
  const booking = state.bookings.find((b) => b.isLegend && b.status === 'scheduled')
  const packs = booking?.prepPacks?.length ?? 0
  const legendEps = state.episodes.filter((x) => x.isLegend)
  const r = road(state)
  const won = state.status === 'won' || e.completed
  const steps: Omit<RoadStep, 'n'>[] = [
    { title: 'Become noticed', done: e.arc.noticedWeek !== null, detail: e.arc.noticedWeek !== null ? `${who} noticed your show in week ${e.arc.noticedWeek + 1}.` : `Grow your audience until ${who} hears about you.` },
    { title: 'Build influence', done: careerStage(state) >= 3 || state.fame >= 50, detail: `Stage: ${STAGES[careerStage(state)].name}; fame ${Math.round(state.fame)}. A major broadcaster (100,000 listeners) or fame 50 counts.` },
    { title: 'Establish credibility', done: cred >= credNeed, detail: `Credibility ${Math.round(cred)} of ${credNeed}.` + (t ? ` ${targetEpisodes(state, t)} of ${t.episodes} strong episodes in their field.` : '') },
    { title: 'Develop industry relationships', done: circle >= 2 || (t !== null && t !== undefined && state.endgame.referralsFromCircle.length >= refNeed), detail: `${circle} people close to ${who} trust you (2 needed).` },
    { title: 'Secure referrals', done: e.referralsFromCircle.length >= refNeed, detail: `${e.referralsFromCircle.length} of ${refNeed} referral${refNeed > 1 ? 's' : ''} from their circle.` },
    { title: 'Negotiate access', done: acc.eligible, detail: acc.eligible ? 'Their team will take your request seriously.' : `Access score ${acc.score} of ${accessThreshold(state)}; see what is missing below.` },
    { title: 'Compete for the slot', done: r.pitch === 'won' || !!booking || won, detail: r.pitch === 'won' ? `You out-pitched ${rivalName(state, r)}.` : r.pitch === 'lost' ? `${rivalName(state, r)} won the last pitch. You can still ask, but it is harder.` : 'Another big show wants this interview too. A pitch meeting will come once you are eligible.' },
    { title: 'Secure the interview', done: !!booking || legendEps.length > 0 || won, detail: booking ? `Booked for week ${booking.week + 1}.` : `${e.attempts} request${e.attempts === 1 ? '' : 's'} so far.` },
    { title: 'Prepare extensively', done: packs >= 3 || won, detail: booking ? `${packs} of ${LEGEND_PACKS} preparation sessions done (3 recommended).` : 'Once booked, you can prepare up to four ways.' },
    { title: 'Conduct the interview', done: legendEps.some((x) => x.metrics.quality > 0) || won, detail: 'Ten segments, one moment that turns to you, and no second take.' },
    { title: 'Publish the episode', done: won, detail: won ? 'Published. The world is listening.' : e.failedInterviews ? `${e.failedInterviews} attempt${e.failedInterviews > 1 ? 's' : ''} that didn’t land.` : 'Only a completed, successful, published interview wins.' },
    { title: 'Live with the consequences', done: won && r.epilogue.length > 0, detail: r.epilogue.length ? r.epilogue[0] : 'What it changes for your career.' },
  ]
  return steps.map((s, i) => ({ n: i + 1, ...s }))
}

function rivalName(state: GameState, r: LegendRoad): string {
  return state.competitors.find((c) => c.id === r.rivalId)?.name ?? 'A rival show'
}

// ---------- step 7: the pitch ----------

const PITCH_ID = 'endgame:pitch'

export function weeklyRoad(state: GameState, rng: Rng): void {
  if (state.postVictory || state.status !== 'active') return
  const r = road(state)
  if (state.decisions.some((d) => d.templateId === PITCH_ID)) return
  if (state.bookings.some((b) => b.isLegend && b.status === 'scheduled')) return
  if (r.pitch === 'won' || (r.pitchWeek !== null && state.week - r.pitchWeek < 26)) return
  if (state.week < state.endgame.cooldownUntil || !legendAccess(state).eligible || !rng.chance(0.3)) return
  const rival = state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow).sort((a, b) => b.listeners - a.listeners)[0]
  if (!rival) return
  r.rivalId = rival.id
  r.pitchWeek = state.week
  const who = careerDisplay(state).name
  const d: PendingDecision = {
    id: newId(state, 'd'),
    templateId: PITCH_ID,
    title: `🎯 ${rival.name} wants ${who} too`,
    body: `${who}’s team is choosing between you and ${rival.name} (${Math.round(rival.listeners).toLocaleString('en-US')} listeners). You get one meeting to make your case. Lead with what you are actually strongest at. (Fictional.)`,
    week: state.week,
    expiresWeek: state.week + 2,
    options: [
      { id: 'reach', label: 'Lead with your audience', hint: 'Counts your reach' },
      { id: 'craft', label: 'Lead with your best interviews', hint: 'Counts your recent interview quality' },
      { id: 'ties', label: 'Lead with who vouches for you', hint: 'Counts your relationships with their circle' },
      { id: 'pass', label: 'Skip the meeting', hint: 'They decide without you; usually the rival gets the edge' },
    ],
  }
  state.decisions.push(d)
}

export function isPitchDecision(templateId: string): boolean { return templateId === PITCH_ID }

export function resolvePitch(state: GameState, optionId: string, rng: Rng): string {
  const r = road(state)
  const rival = state.competitors.find((c) => c.id === r.rivalId)
  const acc = legendAccess(state)
  const key = optionId === 'reach' ? 'reach' : optionId === 'craft' ? 'interviewing' : optionId === 'ties' ? 'circle' : null
  const rivalStrength = clamp(Math.log10((rival?.listeners ?? 1e5) + 1) * 12 - 8, 35, 80)
  const mine = key ? (acc.components.find((c) => c.key === key)?.value ?? 0) : 0
  const won = key !== null && mine + rng.normal() * 8 >= rivalStrength
  r.pitch = won ? 'won' : 'lost'
  const who = careerDisplay(state).name
  if (won) {
    rel(state, state.endgame.legendGuestId).trust += 4
    addRep(state, 'podcastIndustry', 2)
    log(state, 'milestone', `You won the pitch for ${who} over ${rival?.name ?? 'a rival'}.`)
    return 'They chose you. Your next request starts from a stronger place.'
  }
  log(state, 'bad', `${who}’s team leaned towards ${rival?.name ?? 'a rival show'} for now.`)
  return key ? `Not this time: ${rival?.name ?? 'the rival'} made a stronger case on that front.` : 'Without you in the room, the rival got the edge.'
}

/** Effect of the pitch on a booking request (added to its score). */
export function pitchBonus(state: GameState): number {
  const p = state.endgame.road?.pitch
  return p === 'won' ? 8 : p === 'lost' ? -5 : 0
}

// ---------- step 10: the interview as a unique event ----------

export const LEGEND_SEGMENTS = ['Cold open', 'Their story', 'Their story', 'Their field', 'Their field', 'The turn', 'The hard part', 'The hard part', 'What it all means', 'Closing']

export function legendSegment(s: InterviewSession): string {
  return LEGEND_SEGMENTS[Math.min(s.round, LEGEND_SEGMENTS.length - 1)] ?? 'Overtime'
}

/** How your history shapes the room when the recording starts. */
export function legendStartBonus(state: GameState): { trust: number; satisfaction: number; notes: string[] } {
  const e = state.endgame
  const notes: string[] = []
  let trust = 0
  let sat = 0
  const refs = Math.min(3, e.referralsFromCircle.length)
  if (refs) { trust += refs * 3; notes.push(`${refs} of their circle vouched for you.`) }
  if (e.arc.guestSpotResult === 'great') { trust += 6; notes.push('They remember your great guest appearance.') }
  else if (e.arc.guestSpotResult === 'fine') { trust += 2; notes.push('They remember your solid guest appearance.') }
  else if (e.arc.guestSpotResult === 'rough') { trust -= 4; notes.push('Your rough guest appearance is still on their mind.') }
  if (e.road?.pitch === 'won') { trust += 3; notes.push('You won the pitch meeting.') }
  if (e.failedInterviews) { sat -= Math.min(6, e.failedInterviews * 2); notes.push('Last time didn’t land, and both of you know it.') }
  const crisesOwned = state.crises.filter((c) => c.status === 'resolved' && c.responses.includes('apologize')).length
  if (crisesOwned) { trust += 2; notes.push('You are known for owning your mistakes.') }
  return { trust, satisfaction: sat, notes }
}

/** The narrated opening: your career so far, in two sentences. No quotation of the Legend. */
export function legendOpener(state: GameState): string {
  const who = careerDisplay(state).name
  const firstWeek = state.episodes[0]?.week ?? state.week
  const years = Math.max(1, Math.round((state.week - firstWeek) / 52))
  const best = [...state.episodes].filter((x) => x.guestId && !x.isLegend).sort((a, b) => b.metrics.quality - a.metrics.quality)[0]
  const ref = state.endgame.referralsFromCircle[0] ? guestById(state, state.endgame.referralsFromCircle[0]) : undefined
  const parts = [`${years} year${years > 1 ? 's' : ''} and ${state.episodes.length} episodes after you started ${state.podcast.name}, you sit down across from ${who}.`]
  if (best) parts.push(`Your best interview, “${best.title}”, is the reason a lot of people are listening.`)
  if (ref) parts.push(`${ref.name}, who vouched for you, sent a message this morning: good luck.`)
  return parts.join(' ')
}

/** The one moment where the conversation turns to you, picked from your own history. */
export function legendMomentFor(state: GameState): LegendMoment {
  const who = careerDisplay(state).name
  const round = 5
  const wrong = state.crises.find((c) => c.truth === 'verified')
  if (wrong) return { round, kind: 'mistake', question: `${who} brings up the time you got something wrong: “${wrong.title}”. What did you learn?` }
  const walked = Object.values(state.relationships).find((r) => r.memories.some((m) => m.text.startsWith('Walked out')))
  const wg = walked ? guestById(state, walked.targetId) : undefined
  if (wg) return { round, kind: 'walkout', question: `${who} asks about the time ${wg.name} walked out on you. What happened?` }
  const lean = Math.max(0, ...Object.values(state.publicPolitics).map(Math.abs))
  if (lean > 0.4) return { round, kind: 'lean', question: `${who} says some people think your show only speaks to one side. Is that fair?` }
  if (state.sponsors.length >= 3) return { round, kind: 'money', question: `${who} asks whether your sponsors ever shape what goes on air.` }
  return { round, kind: 'origin', question: `${who} turns it around and asks why you started a podcast in the first place.` }
}

export type LegendAnswer = 'honest' | 'humour' | 'deflect'
export const LEGEND_ANSWERS: { id: LegendAnswer; label: string; hint: string }[] = [
  { id: 'honest', label: 'Answer honestly', hint: 'Fair-minded hosts are believed; it lands best when your record backs it up' },
  { id: 'humour', label: 'Make them laugh, then answer', hint: 'Great if you are genuinely funny; risky on a serious subject' },
  { id: 'deflect', label: 'Steer back to them', hint: 'Safe-looking, but they notice' },
]

export function momentPending(s: InterviewSession): boolean {
  return !!s.moment && !s.moment.answered && s.round >= s.moment.round
}

/** Applies the answer; returns the narrated result. */
export function answerMoment(state: GameState, s: InterviewSession, answer: LegendAnswer): string | null {
  const m = s.moment
  if (!m || m.answered || s.round < m.round) return null
  m.answered = answer
  const fair = state.traits.fairness
  const humour = state.player.skills.humour
  const serious = m.kind === 'mistake' || m.kind === 'walkout'
  const d = { sat: 0, trust: 0, cred: 0, eng: 0, ent: 0 }
  let text = ''
  if (answer === 'honest') {
    d.sat = 3 + fair / 25; d.trust = 6; d.cred = 4; d.eng = 2
    if (m.kind === 'mistake' && state.crises.some((c) => c.truth === 'verified' && c.responses.includes('apologize'))) { d.sat += 3; text = 'You owned it then, and you own it now. It shows.' }
    else text = fair >= 55 ? 'It rings true, because your record backs it up.' : 'It is honest, if a little rehearsed.'
  } else if (answer === 'humour') {
    d.sat = (humour - 45) / 4 - (serious ? 4 : 0); d.trust = humour >= 55 ? 3 : -2; d.eng = 5; d.ent = 6
    text = humour >= 60 ? 'The room cracks up, and then you give a real answer.' : 'The joke falls a little flat.'
  } else {
    d.sat = -5; d.trust = -6; d.cred = -3
    text = 'You steer it back to them. They let it go, but they noticed.'
  }
  const M = s.metrics
  M.guestSatisfaction = clamp(M.guestSatisfaction + d.sat, 0, 100)
  M.credibility = clamp(M.credibility + d.cred, 0, 100)
  M.engagement = clamp(M.engagement + d.eng, 0, 100)
  M.entertainment = clamp(M.entertainment + d.ent, 0, 100)
  s.trust = clamp(s.trust + d.trust, 0, 100)
  s.turns.push({ question: m.question, category: 'moment', answer: `(${LEGEND_ANSWERS.find((a) => a.id === answer)!.label}.) ${text}`, deltas: { guestSatisfaction: d.sat, credibility: d.cred, engagement: d.eng, entertainment: d.ent }, mood: d.sat >= 3 ? 'good' : d.sat <= -3 ? 'bad' : 'ok' })
  return text
}

// ---------- step 12: consequences ----------

/** Called once the final episode is evaluated: records and applies what changed. */
export function legendConsequences(state: GameState, won: boolean, listenersBefore: number): void {
  const r = road(state)
  const who = careerDisplay(state).name
  const lines: string[] = []
  if (won) {
    const gained = Math.max(0, state.audience.totalListeners - listenersBefore)
    lines.push(`The ${who} episode brought ${gained.toLocaleString('en-US')} new listeners in its first week.`)
    addRep(state, 'podcastIndustry', 8)
    addRep(state, 'sponsors', 5)
    lines.push('The industry now treats you as a peer: industry and sponsor reputation rose.')
    for (const g of state.guests.filter((x) => x.isLegendCircle)) rel(state, g.id).trust += 8
    lines.push(`People close to ${who} trust you more.`)
    const rival = state.competitors.find((c) => c.id === r.rivalId) ?? state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow).sort((a, b) => b.listeners - a.listeners)[0]
    if (rival) { rival.listeners = Math.round(rival.listeners * 0.97); lines.push(`${rival.name} lost a few listeners to you.`) }
    if (state.sponsors.length) lines.push('Your sponsors want to renew at better rates.')
  } else {
    lines.push(`It didn’t land. ${who}’s team will wait at least ${FINAL_RETRY_WAIT} weeks before talking again.`)
    lines.push('Industry reputation dipped, but a comeback is possible: rebuild, then ask again.')
  }
  r.epilogue = lines
  state.news.push({ id: newId(state, 'n'), week: state.week, headline: won ? `${state.podcast.name} lands ${who}` : `${state.podcast.name}’s big interview falls flat`, body: lines[0] + ' (Fictional.)', kind: 'player' })
}
