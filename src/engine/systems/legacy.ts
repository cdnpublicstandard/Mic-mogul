/**
 * Phase 8: the Legend arc before the interview, and the post-victory sandbox.
 *
 * Arc: (1) the Legend notices your show, (2) an invitation to appear as a guest on the
 * Legend's own show (helps, never wins), (3) the booking, (4) the interview. Victory rules
 * are unchanged: only a completed, successful, published interview on YOUR show wins.
 *
 * After victory the player may keep playing. The win is permanent; later setbacks end the
 * career as a retired winner, never as a loss. Legacy goals give long-term targets.
 */
import { Rng, clamp } from '../rng'
import type { GameState, PendingDecision } from '../types'
import { accessThreshold, legendAccess } from './endgame'
import { targetEpisodes, targetFor } from '../content/careerTargets'
import { audienceShock } from './audience'
import { companyValuation } from './finance'
import { viewpointDiversity } from './social'
import { addRep, credibility, guestById, log, newId, playerRank, rel } from './util'

export function emptyArc(): GameState['endgame']['arc'] {
  return { noticedWeek: null, guestSpotWeek: null, guestSpotResult: null }
}

const GUEST_SPOT_ID = 'endgame:guestspot'
const skillWord = (k: string) => k.replace(/([A-Z])/g, ' $1').toLowerCase()

/** Weekly, before victory: the Legend notices you, then invites you on as a guest. */
export function weeklyArc(state: GameState, rng: Rng): void {
  const arc = state.endgame.arc
  if (state.postVictory) return
  const legend = guestById(state, state.endgame.legendGuestId)
  if (!legend) return
  const acc = legendAccess(state)
  const target = targetFor(state)
  // v3: the chosen career's own story, told in three fictional beats as you work in their field
  if (target) {
    const done = targetEpisodes(state, target)
    const steps = [1, Math.ceil(target.episodes / 2), target.episodes]
    for (let i = 0; i < 3; i++) {
      const key = `story-${i}`
      if (state.flags[key] || done < steps[i]) continue
      state.flags[key] = state.week
      rel(state, legend.id).trust += 3
      state.news.push({ id: newId(state, 'n'), week: state.week, headline: target.story[i], body: 'A step on your road to the interview. (Fictional.)', kind: 'player' })
      log(state, 'milestone', target.story[i])
      break
    }
  }
  if (arc.noticedWeek === null) {
    const noticeAt = target ? Math.max(2_000, Math.round(target.listeners * 0.4)) : 100_000
    if (state.audience.totalListeners >= noticeAt && acc.score >= accessThreshold(state) - 14) {
      arc.noticedWeek = state.week
      rel(state, legend.id).trust += 5
      const headline = target ? `${legend.name} notices your show` : `${legend.name} mentions your show on air`
      state.news.push({ id: newId(state, 'n'), week: state.week, headline, body: 'A passing mention, but people noticed. (Fictional.)', kind: 'player' })
      log(state, 'milestone', `${headline}. You’re on their radar.`)
    }
    return
  }
  if (arc.guestSpotResult === null && !state.decisions.some((d) => d.templateId === GUEST_SPOT_ID)
    && state.week >= arc.noticedWeek + 8 && state.fame >= 40 && rng.chance(0.15)) {
    const d: PendingDecision = {
      id: newId(state, 'd'),
      templateId: GUEST_SPOT_ID,
      title: target && target.id !== 'broadcast' ? target.event : `An invitation to appear on ${state.competitors.find((c) => c.isLegendShow)?.name ?? 'the Legend’s show'}`,
      body: target && target.id !== 'broadcast'
        ? `A chance to be seen in ${legend.name}’s world. It won’t count as your interview, but it builds rapport. Your ${skillWord(target.skill)} and charisma decide how it goes. (Fictional.)`
        : `${legend.name}’s team asks you to come on as a guest. It won’t count as your interview, but it’s a chance to build rapport. Your charisma, humour and storytelling decide how it goes. (Fictional.)`,
      week: state.week,
      expiresWeek: state.week + 3,
      options: [
        { id: 'accept', label: target && target.id !== 'broadcast' ? 'Accept the invitation' : 'Accept and go on the show', hint: 'Takes a few days of energy; can go well or badly' },
        { id: 'decline', label: 'Politely decline for now', hint: 'No harm done; the invitation won’t come again' },
      ],
    }
    state.decisions.push(d)
  }
}

export function isArcDecision(templateId: string): boolean {
  return templateId === GUEST_SPOT_ID
}

export function resolveArcDecision(state: GameState, optionId: string, rng: Rng): string {
  const arc = state.endgame.arc
  const id = state.endgame.legendGuestId
  arc.guestSpotWeek = state.week
  if (optionId !== 'accept') {
    arc.guestSpotResult = 'declined'
    return 'They understand. Maybe your own show is the better stage anyway.'
  }
  const sk = state.player.skills
  const t = targetFor(state)
  const perf = (t && t.id !== 'broadcast' ? (sk[t.skill] * 2 + sk.charisma) / 3 : (sk.charisma + sk.humour + sk.storytelling) / 3) + (state.player.energy - 50) / 5 + rng.normal() * 12
  state.player.energy = clamp(state.player.energy - 15, 0, 100)
  if (perf >= 55) {
    arc.guestSpotResult = 'great'
    rel(state, id).trust += 15
    state.fame = clamp(state.fame + 4, 0, 100)
    addRep(state, 'podcastIndustry', 3)
    audienceShock(state, 0.08, 0)
    log(state, 'milestone', t && t.id !== 'broadcast' ? `Your appearance at ${t.venue} went really well. People in ${guestById(state, id)?.name ?? 'their'}’s world noticed.` : 'Your guest spot on the Legend’s show went really well. Their audience found you.')
    return 'It went really well. Lots of new listeners, and real rapport.'
  }
  if (perf >= 35) {
    arc.guestSpotResult = 'fine'
    rel(state, id).trust += 6
    state.fame = clamp(state.fame + 1.5, 0, 100)
    audienceShock(state, 0.03, 0)
    return 'A solid appearance. Nothing viral, but they liked you.'
  }
  arc.guestSpotResult = 'rough'
  rel(state, id).trust -= 4
  return 'You were nervous and it showed. Not a disaster, but not a great look.'
}

// ---------------------------------------------------------------- post-victory sandbox

export interface LegacyGoal { id: string; name: string; description: string; check: (s: GameState) => boolean }

export const LEGACY_GOALS: LegacyGoal[] = [
  { id: 'number-one', name: 'Number one', description: 'Reach #1 in the overall rankings.', check: (s) => playerRank(s) === 1 },
  { id: 'two-million', name: 'Two million', description: 'Reach 2,000,000 listeners.', check: (s) => s.audience.totalListeners >= 2_000_000 },
  { id: 'return-visit', name: 'Return visit', description: 'Complete a second successful interview with the Legend.', check: () => false /* set by recordRematch */ },
  { id: 'empire', name: 'Media empire', description: 'Own a network with at least 3 signed shows.', check: (s) => s.business.network.kind === 'owner' && s.business.network.signedShows.length >= 3 },
  { id: 'fifty-million', name: 'Fifty million', description: 'Reach a company valuation of $50,000,000.', check: (s) => companyValuation(s) >= 50_000_000 },
  { id: 'trusted-voice', name: 'Trusted voice', description: 'Credibility 85+ with viewpoint diversity 60+.', check: (s) => credibility(s) >= 85 && viewpointDiversity(s) >= 60 },
  { id: 'centurion', name: 'Three hundred', description: 'Publish 300 episodes.', check: (s) => s.episodes.length >= 300 },
  { id: 'clean-record', name: 'Clean record', description: 'Two years after victory with no new crisis.', check: (s) => !!s.postVictory && s.week - s.postVictory.victoryWeek >= 104 && !s.crises.some((c) => c.week > s.postVictory!.victoryWeek) },
]

export function canContinueAfterVictory(state: GameState): boolean {
  return state.status === 'won' && !state.postVictory
}

export function continueAfterVictory(state: GameState): string | null {
  if (!canContinueAfterVictory(state)) return 'Only available right after a victory.'
  state.postVictory = { victoryWeek: state.week, legacy: {}, retiredWeek: null }
  state.status = 'active'
  state.config.careerLimitYears = null
  state.endgame.bookingId = null
  state.endgame.cooldownUntil = state.week + 26
  log(state, 'milestone', 'You kept going. The win is yours forever; now build a legacy.')
  return null
}

export function retire(state: GameState, reason?: string): string | null {
  if (!state.postVictory || state.status !== 'active') return 'You can retire only after a victory.'
  state.postVictory.retiredWeek = state.week
  state.status = 'won'
  state.outcome = reason ?? `You retired a legend, ${Object.keys(state.postVictory.legacy).length} legacy goals complete.`
  log(state, 'milestone', state.outcome)
  return null
}

export function recordRematch(state: GameState): void {
  if (!state.postVictory || state.postVictory.legacy['return-visit'] !== undefined) return
  state.postVictory.legacy['return-visit'] = state.week
  log(state, 'milestone', 'Legacy goal: Return visit. The Legend came back, and it was even better.')
}

export function weeklyLegacy(state: GameState): void {
  const pv = state.postVictory
  if (!pv || state.status !== 'active') return
  for (const g of LEGACY_GOALS) {
    if (pv.legacy[g.id] !== undefined || !g.check(state)) continue
    pv.legacy[g.id] = state.week
    log(state, 'milestone', `Legacy goal: ${g.name}. ${g.description}`)
  }
}

/** 0..1000 summary used on the victory screen. Pure. */
export function legacyScore(state: GameState): { total: number; parts: { label: string; value: number }[] } {
  const peak = state.audience.peakListeners
  const parts = [
    { label: 'Peak audience', value: Math.round(clamp(Math.log10(peak + 1) * 40 - 120, 0, 200)) },
    { label: 'Credibility', value: Math.round(credibility(state) * 1.5) },
    { label: 'Final rank', value: Math.round(clamp(150 - Math.log10(Math.max(1, playerRank(state))) * 50, 0, 150)) },
    { label: 'Achievements', value: Math.min(150, state.achievements.length * 5) },
    { label: 'Legacy goals', value: Object.keys(state.postVictory?.legacy ?? {}).length * 25 },
    { label: 'Speed', value: state.status === 'won' || state.postVictory ? Math.round(clamp(150 - ((state.postVictory?.victoryWeek ?? state.week) / 52) * 10, 0, 150)) : 0 },
  ]
  return { total: Math.min(1000, parts.reduce((s, p) => s + p.value, 0)), parts }
}
