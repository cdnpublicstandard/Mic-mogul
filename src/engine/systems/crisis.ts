import { cashFlow } from './ledger'
import { clamp, type Rng } from '../rng'
import type { Crisis, GameState, HistoryTruth } from '../types'
import { DIFFICULTY } from '../config'
import { audienceShock } from './audience'
import { addRep, addTrait, log, newId } from './util'
import { sueOverCrisis, timingMultiplier } from './press'

/**
 * Personal history discovery + crisis management. See docs/PERSONAL_HISTORY.md and docs/CRISIS_ENGINE.md.
 * Outcomes depend on the (possibly unknown) truth of an allegation and on the response.
 * Applies only to the fictional player character.
 */

export const CRISIS_RESPONSES = [
  { id: 'investigate', label: 'Investigate privately', description: 'Spend time and $500 finding out what really happened. Reveals the truth.', cost: 500 },
  { id: 'apologize', label: 'Issue a sincere apology', description: 'Best when the allegation is true. Costly if it is not.', cost: 0 },
  { id: 'dispute', label: 'Publicly dispute it', description: 'Push back on the claims. Backfires if they are verified.', cost: 0 },
  { id: 'evidence', label: 'Publish supporting evidence', description: 'Strong if you have investigated and the claim is misleading or false.', cost: 0 },
  { id: 'lawyer', label: 'Hire legal counsel ($4,000)', description: 'Protects you against fabricated claims; looks defensive otherwise.', cost: 4000 },
  { id: 'correction', label: 'Issue an on-air correction', description: 'Best for an honest mistake in an episode. Does little for stories about your past.', cost: 0 },
  { id: 'sue', label: 'Sue for defamation ($3,000 retainer)', description: 'Strong against fabricated stories; backfires badly against true ones. Legal fees run weekly.', cost: 3000 },
  { id: 'suspend', label: 'Pause publishing for two weeks', description: 'Lets things cool down. Costs listeners.', cost: 0 },
  { id: 'ignore', label: 'Say nothing', description: 'Sometimes stories fade. Sometimes they grow.', cost: 0 },
] as const
export type CrisisResponseId = (typeof CRISIS_RESPONSES)[number]['id']

export function weeklyHistory(state: GameState, rng: Rng): void {
  for (const h of state.history) {
    if (h.discoveredWeek !== null || h.resolved) continue
    if (state.fame < h.discoveryFame) continue
    const p = 0.03 + (state.fame - h.discoveryFame) / 400
    if (!rng.chance(p)) continue
    h.hidden = false
    h.discoveredWeek = state.week
    if (h.valence === 'positive') {
      addRep(state, 'generalPublic', h.severity / 8)
      addRep(state, 'listeners', h.severity / 10)
      state.fame = clamp(state.fame + 1, 0, 100)
      log(state, 'good', `Good press: ${h.title.toLowerCase()} came to light via ${h.discoverySource?.toLowerCase()}.`)
    } else if (h.valence === 'neutral') {
      log(state, 'info', `People discovered your past: ${h.title.toLowerCase()}. Mostly amused.`)
    } else {
      openCrisis(state, h.title, `${h.description} Surfaced through ${h.discoverySource?.toLowerCase()}.`, h.severity, h.truth, h.id)
    }
  }
}

export function openCrisis(state: GameState, title: string, description: string, severity: number, truth: HistoryTruth, historyId: string | null): Crisis {
  // a PR firm on retainer softens the first blow
  if (state.perks?.includes('pr')) severity = Math.round(severity * 0.75)
  const c: Crisis = { id: newId(state, 'x'), title, description, week: state.week, severity, truth, truthKnown: false, investigated: false, sourceHistoryId: historyId, status: 'active', responses: [], weeksActive: 0, kind: historyId ? 'history' : 'world', coverage: [] }
  state.crises.push(c)
  // immediate shock scaled by severity and audience size
  audienceShock(state, -severity / 600)
  addRep(state, 'generalPublic', -severity / 12)
  addRep(state, 'sponsors', -severity / 10)
  log(state, 'bad', `CRISIS: ${title}. ${description}`)
  return c
}

export function respondToCrisis(state: GameState, crisisId: string, response: CrisisResponseId, rng: Rng): string {
  const c = state.crises.find((x) => x.id === crisisId)
  if (!c || c.status !== 'active') return 'This crisis is no longer active.'
  if (c.responses.includes(response)) return 'You already tried that.'
  const def = CRISIS_RESPONSES.find((r) => r.id === response)!
  if (def.cost > state.finance.cash) return 'Not enough cash.'
  cashFlow(state, 'crisisResponse', -def.cost)
  c.responses.push(response)
  const t = c.truth
  const skill = state.player.skills.crisisManagement / 100
  const sev = c.severity / 100
  const recovery = DIFFICULTY[state.config.difficulty].recovery
  let msg = ''
  let resolve = false
  let repDelta = 0
  const gainXp = () => { state.player.skillXp.crisisManagement += 6 }
  switch (response) {
    case 'investigate':
      c.investigated = true
      c.truthKnown = true
      msg = `Your investigation found the story is ${truthLabel(t)}.`
      break
    case 'apologize':
      if (t === 'verified') { repDelta = 6 * recovery + skill * 6; addTrait(state, 'honesty', 4); addTrait(state, 'transparency', 4); resolve = true; msg = 'Your apology was seen as genuine. Most people are ready to move on.' }
      else if (t === 'disputed') { repDelta = 2; resolve = rng.chance(0.6); msg = 'The apology calmed things, though some say you admitted too much.' }
      else { repDelta = -4; addTrait(state, 'honesty', -2); msg = 'Apologizing for something that wasn’t true made it look real. The story grew.'; c.severity = clamp(c.severity + 10, 0, 100) }
      break
    case 'dispute':
      if (t === 'verified') { repDelta = -8; addTrait(state, 'honesty', -6); c.severity = clamp(c.severity + 15, 0, 100); msg = 'Receipts came out proving the claims. Denying it made things much worse.' }
      else if (t === 'disputed') { repDelta = 1; resolve = rng.chance(0.4 + skill * 0.3); msg = 'Your side of the story found a fair hearing.' }
      else { repDelta = 4 * recovery; resolve = rng.chance(0.55 + skill * 0.3); msg = 'Your rebuttal convinced many people.' }
      break
    case 'evidence':
      if (!c.investigated) { repDelta = -1; msg = 'Without investigating first, your “evidence” was thin and easily picked apart.' }
      else if (t === 'misleading' || t === 'fabricated') { repDelta = 9 * recovery; addTrait(state, 'transparency', 5); addRep(state, 'journalists', 5); resolve = true; msg = 'The evidence clearly showed the story was false or misleading. Several outlets issued corrections.' }
      else if (t === 'disputed') { repDelta = 3; resolve = rng.chance(0.6); msg = 'The evidence muddied the claims enough for most people to move on.' }
      else { repDelta = -3; msg = 'The evidence you published actually supported the allegations.' }
      break
    case 'lawyer':
      if (t === 'fabricated') { repDelta = 6; resolve = true; msg = 'A cease-and-desist letter forced a retraction.' }
      else if (t === 'misleading') { repDelta = 2; resolve = rng.chance(0.5); msg = 'Lawyers secured a partial correction.' }
      else { repDelta = -3; addTrait(state, 'transparency', -3); msg = 'Lawyering up made you look like you had something to hide.' }
      break
    case 'correction':
      if (c.kind === 'episode' && (t === 'verified' || t === 'disputed')) { repDelta = 5 * recovery; addTrait(state, 'accuracy', 3); addTrait(state, 'honesty', 2); resolve = true; msg = 'A clear correction. Fact-checkers noted it approvingly.' }
      else if (c.kind === 'episode') { repDelta = 1; resolve = rng.chance(0.5); msg = 'You clarified the context. Some people moved on.' }
      else { repDelta = 0; msg = 'There was nothing in an episode to correct; it read as a dodge.' }
      break
    case 'sue': {
      const r = sueOverCrisis(state, c)
      repDelta = r.repDelta; resolve = r.resolve; msg = r.msg
      break
    }
    case 'suspend':
      state.flags.suspended = true
      state.flags.suspendUntil = state.week + 2
      c.severity = clamp(c.severity * 0.7, 0, 100)
      msg = 'You paused publishing. The story is cooling, but listeners drift away.'
      break
    case 'ignore':
      if (rng.chance(0.45 - sev * 0.3)) { resolve = true; msg = 'The story faded on its own.' }
      else { c.severity = clamp(c.severity + 8, 0, 100); repDelta = -2; msg = 'Silence was read as guilt. The story keeps spreading.' }
      break
  }
  gainXp()
  if (repDelta > 0) repDelta *= timingMultiplier(c)
  if (repDelta) { addRep(state, 'generalPublic', repDelta); addRep(state, 'listeners', repDelta * 0.6); addRep(state, 'journalists', repDelta * 0.5); addRep(state, 'sponsors', repDelta * 0.5) }
  if (resolve) {
    c.status = 'resolved'
    const h = state.history.find((x) => x.id === c.sourceHistoryId)
    if (h) { h.resolved = true; h.response = response }
    state.flags.comebacks = ((state.flags.comebacks as number) ?? 0) + 1
    log(state, 'good', `Crisis resolved: ${c.title}. ${msg}`)
  } else log(state, repDelta < 0 ? 'bad' : 'info', `${c.title}: ${msg}`)
  return msg
}

export function weeklyCrises(state: GameState, rng: Rng): void {
  if (state.flags.suspended && state.week >= (state.flags.suspendUntil as number)) state.flags.suspended = false
  for (const c of state.crises) {
    if (c.status !== 'active') continue
    c.weeksActive++
    // ongoing damage; sensitive segments leave more, some loyal segments defend
    audienceShock(state, -c.severity / 2500)
    addRep(state, 'sponsors', -c.severity / 60)
    // sponsors with high brand safety may walk
    for (const s of [...state.sponsors]) {
      if (rng.chance(c.severity / 600)) {
        state.sponsors = state.sponsors.filter((x) => x !== s)
        log(state, 'bad', 'A sponsor pulled out, citing the ongoing controversy.')
      }
    }
    // natural fade
    c.severity = clamp(c.severity - 2 - state.player.skills.crisisManagement / 40, 0, 100)
    if (c.severity <= 5 || c.weeksActive > 12) {
      c.status = 'resolved'
      log(state, 'info', `The ${c.title.toLowerCase()} story has faded from the news.`)
    } else if (c.severity > 85 && c.status === 'active') {
      c.status = 'escalated'
      addRep(state, 'platforms', -15)
      log(state, 'bad', `${c.title} escalated: a platform has restricted your show.`)
    }
  }
}

export function truthLabel(t: HistoryTruth): string {
  return t === 'verified' ? 'substantially true' : t === 'disputed' ? 'genuinely disputed' : t === 'misleading' ? 'misleading — true facts, false framing' : 'fabricated'
}

/** Proactively disclose a known negative history item before it surfaces. */
export function discloseHistory(state: GameState, historyId: string): string {
  const h = state.history.find((x) => x.id === historyId)
  if (!h || h.valence !== 'negative' || h.resolved || h.hidden || h.discoveredWeek !== null) return 'Nothing to disclose.'
  h.discoveredWeek = state.week
  h.resolved = true
  h.response = 'disclosed'
  addTrait(state, 'transparency', 5)
  addTrait(state, 'honesty', 3)
  audienceShock(state, -h.severity / 2000)
  addRep(state, 'generalPublic', -h.severity / 40)
  log(state, 'info', `You got ahead of it: disclosed your ${h.title.toLowerCase()} on air. A minor dip, but it can’t be used against you now.`)
  return 'Disclosed.'
}
