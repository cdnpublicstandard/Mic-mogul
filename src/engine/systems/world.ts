import { isPitchDecision, resolvePitch } from './legendRoad'
import { isLifeDecision, resolveLifeDecision } from './lifeStories'
import { isEventDecision, resolveEventDecision } from './industryEvents'
import { isArcDecision, resolveArcDecision } from './legacy'
import { cashFlow } from './ledger'
import { fileLawsuit, resolvePressDecision } from './press'
import { resolveSocialDecision } from './social'
import { clamp, type Rng } from '../rng'
import type { GameState, PendingDecision } from '../types'
import { DECISIONS, WORLD_EVENTS, type Effect } from '../content/events'
import { THEMES } from '../content/themes'
import { audienceShock } from './audience'
import { addRep, addTrait, log, newId } from './util'
import { weeklyLivingWorld } from './livingWorld'
import { popularitySnapshot, updateMomentum } from './topics'

/** World-event engine. All events are simulated/fictional. See docs/WORLD_EVENTS.md. */
export function weeklyWorld(state: GameState, rng: Rng): void {
  const before = popularitySnapshot(state)
  // theme popularity drifts toward base and decays saturation
  for (const t of THEMES) {
    const ts = state.themes[t.id]
    if (!ts) continue
    ts.popularity = clamp(ts.popularity + (t.basePopularity - ts.popularity) * 0.05 + rng.normal() * 1.2, 2, 100)
    ts.saturation = clamp(ts.saturation - 0.6, 0, 100)
  }
  // 2.0: economy, election and connected storylines (the ad market now follows the economy)
  weeklyLivingWorld(state, rng)
  if (rng.chance(0.12)) {
    const eligible = WORLD_EVENTS.filter((e) => state.week - (state.usedEventIds[e.id] ?? -999) > 40 && (e.minWeek ?? 0) <= state.week)
    if (eligible.length) {
      const e = rng.pick(eligible)
      state.usedEventIds[e.id] = state.week
      for (const id of e.boostThemes) if (state.themes[id]) state.themes[id].popularity = clamp(state.themes[id].popularity + e.boost, 0, 100)
      if (e.adRateMult) { state.flags.adRateMult = e.adRateMult; state.flags.adRateUntil = state.week + (e.durationWeeks ?? 12) }
      if (e.platformShift) { state.flags.platformBoost = e.platformShift; state.flags.platformBoostUntil = state.week + (e.durationWeeks ?? 12) }
      state.news.push({ id: newId(state, 'n'), week: state.week, headline: e.headline, body: e.body, kind: 'world', themeId: e.boostThemes[0] })
      log(state, 'info', `NEWS (simulated): ${e.headline}.`)
    }
  }
  // occasional fictional news tip
  if (state.audience.totalListeners > 2_000 && rng.chance(0.04)) {
    const theme = rng.pick(THEMES)
    const verified = rng.chance(0.55)
    state.flags.pendingTip = JSON.stringify({ themeId: theme.id, verified, week: state.week })
    state.news.push({ id: newId(state, 'n'), week: state.week, headline: `Tip: a source claims to have a scoop about ${theme.name.toLowerCase()}`, body: 'You can investigate, publish now, or pass. (Fictional.)', kind: 'tip', themeId: theme.id })
  }
  updateMomentum(state, before)
}

export function resolveTip(state: GameState, choice: 'investigate' | 'publish' | 'pass', rng: Rng): string {
  const raw = state.flags.pendingTip as string | undefined
  if (!raw) return 'No tip pending.'
  const tip = JSON.parse(raw) as { themeId: string; verified: boolean; week: number }
  state.flags.pendingTip = ''
  if (choice === 'pass') return 'You passed on the tip.'
  if (choice === 'investigate') {
    if (state.finance.cash < 300) { state.flags.pendingTip = raw; return 'Investigating costs $300.' }
    cashFlow(state, 'investigations', -300)
    if (tip.verified) {
      addTrait(state, 'accuracy', 4)
      addRep(state, 'journalists', 6)
      state.fame = clamp(state.fame + 2, 0, 100)
      audienceShock(state, 0.03)
      state.flags.exclusives = ((state.flags.exclusives as number) ?? 0) + 1
      log(state, 'good', 'Your verified scoop was picked up by other outlets. Credibility up.')
      return 'Verified and published: a genuine exclusive.'
    }
    addTrait(state, 'accuracy', 2)
    log(state, 'info', 'Your investigation showed the tip was false. You spiked it. Good call.')
    return 'The tip was false. You spiked it.'
  }
  // publish without verifying
  if (tip.verified && rng.chance(0.85)) {
    audienceShock(state, 0.04)
    state.fame = clamp(state.fame + 2, 0, 100)
    addTrait(state, 'accuracy', -1)
    log(state, 'good', 'You rushed the scoop out and it held up. Lucky.')
    return 'It held up.'
  }
  addTrait(state, 'accuracy', -12)
  addTrait(state, 'honesty', -4)
  addRep(state, 'journalists', -12)
  addRep(state, 'generalPublic', -6)
  audienceShock(state, -0.04)
  log(state, 'bad', 'The scoop you rushed out was false. You face a correction and a lawsuit.')
  fileLawsuit(state, { title: 'Defamation suit over your false scoop', againstPlayer: true, claim: 8_000 + Math.min(60_000, state.audience.totalListeners * 0.05), merit: 0.75, weeks: 8 })
  return 'It was false. You issued a correction, and the subject is suing.'
}

export function weeklyDecisions(state: GameState, rng: Rng): void {
  // expire old decisions with their last (most passive) option
  for (const d of [...state.decisions]) if (d.expiresWeek < state.week) resolveDecision(state, d.id, d.options[d.options.length - 1].id, rng)
  if (state.decisions.length >= 2 || !rng.chance(0.3)) return
  const L = state.audience.totalListeners
  const eligible = DECISIONS.filter((d) => (d.minWeek ?? 0) <= state.week && (d.minListeners ?? 0) <= L && (!d.requiresDayJob || state.player.hasDayJob) && state.week - (state.usedEventIds[d.id] ?? -999) > 30)
  if (!eligible.length) return
  const t = rng.weighted(eligible, (d) => d.weight)
  state.usedEventIds[t.id] = state.week
  const pd: PendingDecision = { id: newId(state, 'd'), templateId: t.id, title: t.title, body: t.body, week: state.week, expiresWeek: state.week + 2, options: t.options.map((o) => ({ id: o.id, label: o.label, hint: o.hint })) }
  state.decisions.push(pd)
}

export function resolveDecision(state: GameState, decisionId: string, optionId: string, rng: Rng): string {
  const d = state.decisions.find((x) => x.id === decisionId)
  if (!d) return 'Decision not found.'
  if (d.templateId.startsWith('press:')) {
    state.decisions = state.decisions.filter((x) => x !== d)
    const text = resolvePressDecision(state, d.templateId, optionId, rng)
    log(state, 'info', `${d.title}: ${text}`)
    return text
  }
  if (isLifeDecision(d.templateId) || isEventDecision(d.templateId)) {
    state.decisions = state.decisions.filter((x) => x !== d)
    const text = isLifeDecision(d.templateId) ? resolveLifeDecision(state, d.templateId, optionId) : resolveEventDecision(state, d.templateId, optionId)
    log(state, 'info', `${d.title.replace(/^\S+ /, '')}: ${text}`)
    return text
  }
  if (isPitchDecision(d.templateId)) {
    state.decisions = state.decisions.filter((x) => x !== d)
    const text = resolvePitch(state, optionId, rng)
    log(state, 'info', `${d.title.replace(/^\S+ /, '')}: ${text}`)
    return text
  }
  if (isArcDecision(d.templateId)) {
    state.decisions = state.decisions.filter((x) => x !== d)
    const text = resolveArcDecision(state, optionId, rng)
    log(state, 'info', `${d.title}: ${text}`)
    return text
  }
  if (d.templateId.startsWith('social:')) {
    state.decisions = state.decisions.filter((x) => x !== d)
    const text = resolveSocialDecision(state, d.templateId, optionId, rng)
    log(state, 'info', `${d.title}: ${text}`)
    return text
  }
  const t = DECISIONS.find((x) => x.id === d.templateId)
  const opt = t?.options.find((o) => o.id === optionId)
  state.decisions = state.decisions.filter((x) => x !== d)
  if (!opt) return 'Invalid option.'
  let text = applyEffect(state, opt.effect)
  if (opt.risk && rng.chance(opt.risk.p)) text += ' ' + applyEffect(state, opt.risk.fail)
  log(state, 'info', `${d.title}: ${text}`)
  return text
}

export function applyEffect(state: GameState, e: Effect): string {
  const p = state.player
  if (e.cash) cashFlow(state, 'events', e.cash)
  if (e.debt) state.finance.debt += e.debt
  if (e.stress) p.stress = clamp(p.stress + e.stress, 0, 100)
  if (e.energy) p.energy = clamp(p.energy + e.energy, 0, 100)
  if (e.health) p.health = clamp(p.health + e.health, 0, 100)
  if (e.satisfaction) p.satisfaction = clamp(p.satisfaction + e.satisfaction, 0, 100)
  if (e.relStability) p.relationshipStability = clamp(p.relationshipStability + e.relStability, 0, 100)
  if (e.motivation) p.motivation = clamp(p.motivation + e.motivation, 0, 100)
  if (e.rep) for (const [k, v] of Object.entries(e.rep)) addRep(state, k as never, v ?? 0)
  if (e.trait) for (const [k, v] of Object.entries(e.trait)) addTrait(state, k as never, v ?? 0)
  if (e.listenersPct) audienceShock(state, e.listenersPct, 0)
  if (e.fame) state.fame = clamp(state.fame + e.fame, 0, 100)
  if (e.skill) for (const [k, v] of Object.entries(e.skill)) p.skills[k as keyof typeof p.skills] = clamp(p.skills[k as keyof typeof p.skills] + (v ?? 0), 0, 100)
  if (e.quitDayJob && p.hasDayJob) { p.hasDayJob = false; state.timePlan.dayJob = 0 }
  return e.text
}
