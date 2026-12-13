import { clamp, type Rng } from '../rng'
import type { GameState, Skill, TimeActivity, TimeAllocation } from '../types'
import { SKILLS } from '../types'
import { upcomingBookings } from './booking'
import { recomputeProduction } from './finance'
import { addRep, log, remember } from './util'

/** Time budget, wellbeing and skill progression. See docs/GAME_RULES.md §Time. */

export const ACTIVITY_LABELS: Record<TimeActivity, string> = {
  dayJob: 'Day job', recording: 'Recording & production', research: 'Research', networking: 'Networking', marketing: 'Marketing',
  business: 'Business admin', training: 'Training', family: 'Family & relationships', health: 'Exercise & health', rest: 'Rest',
}
export const WORK_ACTIVITIES: TimeActivity[] = ['dayJob', 'recording', 'research', 'networking', 'marketing', 'business', 'training']

export function plannedHours(plan: TimeAllocation): number {
  return Object.values(plan).reduce((s, v) => s + v, 0)
}

export function validatePlan(state: GameState, plan: TimeAllocation): string | null {
  for (const [k, v] of Object.entries(plan)) if (v < 0 || !Number.isFinite(v)) return `Invalid hours for ${k}.`
  if (state.player.hasDayJob && plan.dayJob < 10) return 'Your day job needs at least 10 hours (or quit it).'
  if (!state.player.hasDayJob && plan.dayJob > 0) return 'You have no day job.'
  if (plannedHours(plan) > state.config.weeklyHours) return `You only have ${state.config.weeklyHours} waking hours to allocate.`
  return null
}

export function setPlan(state: GameState, plan: TimeAllocation): string | null {
  const err = validatePlan(state, plan)
  if (err) return err
  state.timePlan = { ...plan }
  return null
}

export function gainXp(state: GameState, skill: Skill, xp: number): void {
  const p = state.player
  p.skillXp[skill] += xp
  // diminishing returns: each point costs more XP the higher the skill
  let cost = 10 + p.skills[skill] * 0.6
  while (p.skillXp[skill] >= cost && p.skills[skill] < 100) {
    p.skillXp[skill] -= cost
    p.skills[skill] += 1
    cost = 10 + p.skills[skill] * 0.6
  }
}

/** Energy gained (or lost) in a week from the time plan alone, before publishing costs. */
export function weeklyEnergyChange(t: TimeAllocation): number {
  const work = WORK_ACTIVITIES.reduce((s, a) => s + t[a], 0)
  return t.rest * 1.2 + t.health * 0.6 - work * 0.55 + 12
}

export function weeklyPersonal(state: GameState, episodesThisWeek: number, rng: Rng): void {
  const p = state.player
  const t = state.timePlan
  const forced = (state.flags.forcedRestWeeks as number) ?? 0
  const work = WORK_ACTIVITIES.reduce((s, a) => s + t[a], 0)
  const recovery = t.rest * 1.1 + t.health * 1.4 + t.family * 0.6
  // stress & energy
  p.stress = clamp(p.stress + Math.max(0, work - 45) * 0.7 - recovery * 0.35 + (state.crises.some((c) => c.status === 'active') ? 4 : 0) + (state.finance.cash < 0 ? 5 : 0) + 3, 0, 100)
  p.energy = clamp(p.energy + weeklyEnergyChange(t), 0, 100)
  p.health = clamp(p.health + t.health * 0.5 - (p.stress > 70 ? 2.5 : 0) - (t.rest < 5 ? 2 : 0) + 0.3, 0, 100)
  p.relationshipStability = clamp(p.relationshipStability + t.family * 0.35 - 2 - (work > 60 ? 2 : 0), 0, 100)
  p.satisfaction = clamp(p.satisfaction + (episodesThisWeek > 0 ? 1 : -1) + (state.audience.weeklyGrowth > 0 ? 1 : -0.5) - p.stress / 50 + p.relationshipStability / 100, 0, 100)
  p.motivation = clamp(p.motivation + (state.audience.weeklyGrowth > 0.02 ? 2 : -0.5) + (p.satisfaction - 50) / 40, 0, 100)
  p.burnout = clamp(p.burnout + (p.stress > 65 ? (p.stress - 65) * 0.35 : -4) + (p.energy < 20 ? 3 : 0), 0, 100)
  if (forced > 0) {
    state.flags.forcedRestWeeks = forced - 1
    p.stress = clamp(p.stress - 15, 0, 100)
    p.energy = clamp(p.energy + 20, 0, 100)
  } else if (p.burnout >= 100) {
    state.flags.forcedRestWeeks = 2
    state.flags.burnouts = ((state.flags.burnouts as number) ?? 0) + 1
    p.burnout = 55
    p.health = clamp(p.health - 12, 0, 100)
    log(state, 'bad', 'BURNOUT. You can’t function. Two weeks of forced rest.')
  }

  // skills from activities
  const s = p.skills
  gainXp(state, 'research', t.research * 0.8)
  gainXp(state, 'factChecking', t.research * 0.4)
  gainXp(state, 'networking', t.networking * 0.9)
  gainXp(state, 'marketing', t.marketing * 0.8)
  gainXp(state, 'businessManagement', t.business * 0.8)
  gainXp(state, 'financialManagement', t.business * 0.5)
  gainXp(state, 'technicalProduction', t.recording * 0.25)
  gainXp(state, 'interviewing', episodesThisWeek * 3)
  gainXp(state, 'listening', episodesThisWeek * 2)
  gainXp(state, 'publicSpeaking', episodesThisWeek * 1.5)
  gainXp(state, 'storytelling', episodesThisWeek * 1)
  const focus = (state.flags.trainingFocus as Skill) ?? 'interviewing'
  if (SKILLS.includes(focus)) gainXp(state, focus, t.training * 2)
  // passive XP from crisis-handling
  if (p.skillXp.crisisManagement > 0) gainXp(state, 'crisisManagement', 0)
  recomputeProduction(state)

  // research → preparation for upcoming guests
  const upcoming = upcomingBookings(state).filter((b) => b.week - state.week <= 3)
  if (upcoming.length && t.research > 0) {
    const pts = t.research * (4 + s.research / 12)
    for (const b of upcoming) state.researchBank[b.guestId] = clamp((state.researchBank[b.guestId] ?? 0) + pts / upcoming.length, 0, 100)
  }

  // networking → relationships with people you haven't met, gatekeepers, industry rep
  if (t.networking > 0) {
    addRep(state, 'podcastIndustry', t.networking * 0.05)
    addRep(state, 'guests', t.networking * 0.03)
    const contacts = Math.floor(t.networking / 3)
    const L = state.audience.totalListeners
    const reachFame = Math.min(95, 15 + Math.log10(L + 10) * 12 + s.networking * 0.2)
    for (let i = 0; i < contacts; i++) {
      if (!rng.chance(0.4)) continue
      if (rng.chance(0.3)) {
        const agent = `agent${rng.int(0, 11)}`
        remember(state, agent, 'Met at an industry mixer.', 4 + s.networking / 20)
      } else {
        const pool = state.guests.filter((g) => g.fame <= reachFame && g.id !== 'legend')
        if (!pool.length) continue
        const g = rng.pick(pool)
        remember(state, g.id, 'Met while networking.', 3 + s.networking / 25, 1, 2)
      }
    }
  }
}

export function setTrainingFocus(state: GameState, skill: Skill): void {
  state.flags.trainingFocus = skill
}
