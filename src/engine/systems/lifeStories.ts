import type { Rng } from '../rng'
import { clamp } from '../rng'
import type { GameState, LifeState, PendingDecision, ReputationGroup, Skill } from '../types'
import { audienceShock } from './audience'
import { gainXp } from './personal'
import { addRep, newId } from './util'

/**
 * 2.0 Phase 10: the player's personal life as storylines that unfold over weeks (spec §22).
 * Everything here is about the fictional player character. Choices are remembered and change
 * which stories can happen later (e.g. skipping a friend's wedding changes whether they help you).
 */

interface Effect {
  cash?: number; stress?: number; energy?: number; health?: number; rel?: number; sat?: number; mot?: number
  rep?: [ReputationGroup, number][]; xp?: [Skill, number][]; rest?: number; fame?: number; audience?: number
  outcome?: string; next?: [stage: number, delayWeeks: number]; flag?: [string, number]
}
interface Option { id: string; label: string; hint: string; effect: Effect; needCash?: number }
interface Stage { title: string; body: string; options: Option[] }
interface Arc {
  id: string
  /** may this arc start now? */
  when: (s: GameState) => boolean
  weight: number
  stages: Stage[]
}

const did = (s: GameState, id: string, outcome?: string) => s.life.done.some((d) => d.id === id && (!outcome || d.outcome === outcome))
const lastDone = (s: GameState, id: string) => s.life.done.filter((d) => d.id === id).reduce((m, d) => Math.max(m, d.week), -999)

export const LIFE_ARCS: Arc[] = [
  {
    id: 'strain', weight: 6,
    when: (s) => s.player.relationshipStability < 35 && s.week - lastDone(s, 'strain') > 40,
    stages: [
      { title: 'Things are tense at home', body: 'Your partner says they barely see you any more. The show always comes first.', options: [
        { id: 'talk', label: 'Take the weekend off and talk', hint: 'Lose a little momentum, mend things', effect: { energy: 8, rel: 14, stress: -6, mot: -2, outcome: 'talked' } },
        { id: 'later', label: 'Promise to talk after this busy stretch', hint: 'It may come back harder', effect: { rel: -5, stress: 4, next: [1, 4] } },
      ] },
      { title: 'An ultimatum', body: '“Either something changes, or I’m done.” This time it is serious.', options: [
        { id: 'step', label: 'Step back from the show for a month', hint: 'Family time; the show slows down', effect: { rel: 28, sat: 6, mot: -6, rest: 1, audience: -0.02, outcome: 'stepped-back' } },
        { id: 'push', label: 'Push on: this is your big chance', hint: 'You might lose them', effect: { rel: -25, stress: 12, sat: -10, outcome: 'apart' } },
      ] },
    ],
  },
  {
    id: 'reconcile', weight: 5,
    when: (s) => did(s, 'strain', 'apart') && !did(s, 'reconcile') && s.week - lastDone(s, 'strain') >= 10 && s.timePlan.family >= 6,
    stages: [
      { title: 'A chance to make amends', body: 'Months later, your ex reaches out. They heard the show. They wonder how you are.', options: [
        { id: 'reach', label: 'Meet up and apologise', hint: 'Old wounds can heal', effect: { rel: 30, sat: 12, stress: -10, outcome: 'reconciled' } },
        { id: 'not-yet', label: 'Not yet', hint: 'Nothing changes', effect: { sat: -2, outcome: 'not-yet' } },
      ] },
    ],
  },
  {
    id: 'health', weight: 6,
    when: (s) => s.player.health < 40 && s.week - lastDone(s, 'health') > 26,
    stages: [
      { title: 'Your doctor is worried', body: 'Blood pressure, sleep, stress: the numbers are bad. “Slow down, or your body will do it for you.”', options: [
        { id: 'listen', label: 'Take a week off and follow the plan ($800)', hint: 'Health and stress improve', needCash: 800, effect: { cash: -800, rest: 1, health: 15, stress: -12, outcome: 'listened' } },
        { id: 'ignore', label: 'You feel fine. Keep going', hint: 'Risky', effect: { stress: 3, next: [1, 6] } },
      ] },
      { title: 'You collapse at the studio', body: 'The paramedics say it is exhaustion. You are told to stay home.', options: [
        { id: 'recover', label: 'Rest properly this time', hint: 'Three weeks off', effect: { rest: 3, health: 10, stress: -20, sat: -6, audience: -0.03, outcome: 'collapsed' } },
      ] },
    ],
  },
  {
    id: 'classes', weight: 3,
    when: (s) => s.week > 20 && s.finance.cash > 3_000 && s.week - lastDone(s, 'classes') > 52,
    stages: [
      { title: 'Night classes', body: 'A local college runs an evening course that could sharpen your craft. Eight weeks, two evenings a week.', options: [
        { id: 'business', label: 'Business course ($2,000)', hint: 'Business and money skills in 8 weeks', needCash: 2_000, effect: { cash: -2_000, stress: 3, flag: ['classSkill', 1], next: [1, 8] } },
        { id: 'journalism', label: 'Journalism course ($2,000)', hint: 'Research and fact-checking in 8 weeks', needCash: 2_000, effect: { cash: -2_000, stress: 3, flag: ['classSkill', 2], next: [1, 8] } },
        { id: 'skip', label: 'No time for school', hint: 'Nothing changes', effect: { outcome: 'skipped' } },
      ] },
      { title: 'Graduation', body: 'You finished the course. It was harder than it looked.', options: [
        { id: 'done', label: 'Celebrate', hint: 'Skills improve', effect: { sat: 6, outcome: 'graduated' } },
      ] },
    ],
  },
  {
    id: 'wedding', weight: 3,
    when: (s) => s.week > 10 && !did(s, 'wedding'),
    stages: [
      { title: 'Your best friend is getting married', body: 'It is the same weekend as a big recording slot. They want you there.', options: [
        { id: 'go', label: 'Go to the wedding ($600)', hint: 'A lost weekend, a grateful friend', needCash: 600, effect: { cash: -600, energy: -5, sat: 10, rel: 6, outcome: 'went' } },
        { id: 'skip', label: 'Send a gift and record', hint: 'They will remember', effect: { sat: -6, outcome: 'skipped' } },
      ] },
    ],
  },
  {
    id: 'friend-launch', weight: 3,
    when: (s) => s.week > 30 && did(s, 'wedding') && !did(s, 'friend-launch'),
    stages: [
      { title: 'Your friend is launching a company', body: 'The friend whose wedding it was is launching a business and asks for a mention and some advice.', options: [
        { id: 'help', label: 'Help them out', hint: 'Costs energy; friends repay favours', effect: { energy: -10, sat: 5, next: [1, 10] } },
        { id: 'busy', label: 'Too busy right now', hint: 'Nothing changes', effect: { outcome: 'busy' } },
      ] },
      { title: 'Your friend returns the favour', body: 'The company took off. Your friend introduces you to people you could never have reached.', options: [
        { id: 'thanks', label: 'Accept the introductions', hint: 'Industry contacts', effect: { rep: [['podcastIndustry', 4], ['guests', 3]], xp: [['networking', 60]], outcome: 'repaid' } },
      ] },
    ],
  },
  {
    id: 'family-emergency', weight: 2,
    when: (s) => s.week > 15 && s.week - lastDone(s, 'family-emergency') > 80,
    stages: [
      { title: 'Family emergency', body: 'A parent is in hospital. Nobody else can be there this week.', options: [
        { id: 'go', label: 'Go home for two weeks ($1,500)', hint: 'The show pauses', effect: { cash: -1_500, rest: 2, rel: 15, sat: 4, stress: 6, outcome: 'went' } },
        { id: 'stay', label: 'Stay and keep the show going', hint: 'You may regret it', effect: { rel: -15, stress: 12, sat: -8, next: [1, 6] } },
      ] },
      { title: 'Regret', body: 'Your parent recovered, but the family has not forgotten that you stayed away.', options: [
        { id: 'apologise', label: 'Visit and apologise', hint: 'Some of it heals', effect: { rel: 8, sat: 2, energy: -6, outcome: 'apologised' } },
        { id: 'move-on', label: 'Move on', hint: 'It lingers', effect: { sat: -5, outcome: 'stayed' } },
      ] },
    ],
  },
  {
    id: 'reinvent', weight: 5,
    when: (s) => {
      const peak = Math.max(0, ...s.stats.map((x) => x.listeners))
      return s.week > 52 && peak > 2_000 && s.audience.totalListeners < peak * 0.6 && s.week - lastDone(s, 'reinvent') > 52
    },
    stages: [
      { title: 'Time to reinvent?', body: 'The show has lost a lot of its audience since its peak. A friend suggests a fresh start: new format, new energy.', options: [
        { id: 'reinvent', label: 'Relaunch the show', hint: 'Short dip, then a comeback push', effect: { mot: 18, sat: 6, audience: -0.03, flag: ['comebackUntil', 16], outcome: 'relaunched' } },
        { id: 'stay', label: 'Stay the course', hint: 'Nothing changes', effect: { outcome: 'stayed' } },
      ] },
    ],
  },
  {
    id: 'mentor', weight: 2,
    when: (s) => s.week > 40 && s.player.skills.interviewing < 55 && !did(s, 'mentor'),
    stages: [
      { title: 'A veteran broadcaster offers to mentor you', body: 'A retired radio host (fictional) liked your show and offers weekly calls.', options: [
        { id: 'yes', label: 'Gratefully accept', hint: 'Interviewing and listening improve', effect: { xp: [['interviewing', 80], ['listening', 60]], energy: -4, sat: 4, outcome: 'mentored' } },
        { id: 'no', label: 'Politely decline', hint: 'Nothing changes', effect: { outcome: 'declined' } },
      ] },
    ],
  },
]

const BY_ID: Record<string, Arc> = Object.fromEntries(LIFE_ARCS.map((a) => [a.id, a]))

/** "waiting for the player's answer" (JSON-safe, unlike Infinity) */
export const WAITING = 1e9

export function emptyLife(): LifeState { return { active: [], done: [] } }

function decisionFor(state: GameState, arc: Arc, stage: number): PendingDecision {
  const st = arc.stages[stage]
  return {
    id: newId(state, 'd'), templateId: `life:${arc.id}:${stage}`, title: `🏠 ${st.title}`, body: st.body, week: state.week, expiresWeek: state.week + 2,
    options: st.options.map((o) => ({ id: o.id, label: o.label, hint: o.hint })),
  }
}

export function weeklyLife(state: GameState, rng: Rng): void {
  const life = state.life
  // comeback push after a relaunch
  const cb = (state.flags.comebackUntil as number | undefined) ?? 0
  if (cb > state.week && state.audience.totalListeners > 0) audienceShock(state, 0.006)
  for (const a of life.active) {
    if (a.nextWeek > state.week) continue
    if (state.decisions.some((d) => d.templateId.startsWith(`life:${a.id}:`))) continue
    const arc = BY_ID[a.id]
    if (!arc) continue
    state.decisions.push(decisionFor(state, arc, a.stage))
    a.nextWeek = WAITING
  }
  if (life.active.length >= 2 || !rng.chance(0.05)) return
  const eligible = LIFE_ARCS.filter((a) => !life.active.some((x) => x.id === a.id) && a.when(state))
  if (!eligible.length) return
  const arc = rng.weighted(eligible, (a) => a.weight)
  life.active.push({ id: arc.id, stage: 0, nextWeek: WAITING, choices: [] })
  state.decisions.push(decisionFor(state, arc, 0))
}

export function isLifeDecision(templateId: string): boolean { return templateId.startsWith('life:') }

export function resolveLifeDecision(state: GameState, templateId: string, optionId: string): string {
  const [, arcId, stageStr] = templateId.split(':')
  const arc = BY_ID[arcId]
  const stage = Number(stageStr)
  const opt = arc?.stages[stage]?.options.find((o) => o.id === optionId)
  const active = state.life.active.find((a) => a.id === arcId)
  if (!arc || !opt || !active) return 'That moment has passed.'
  const chosen = opt.needCash && state.finance.cash < opt.needCash ? arc.stages[stage].options[arc.stages[stage].options.length - 1] : opt
  active.choices.push(chosen.id)
  const text = applyLifeEffect(state, chosen.effect)
  if (chosen.effect.next) {
    active.stage = chosen.effect.next[0]
    active.nextWeek = state.week + chosen.effect.next[1]
  } else {
    state.life.active = state.life.active.filter((a) => a !== active)
    state.life.done.push({ id: arcId, week: state.week, outcome: chosen.effect.outcome ?? chosen.id })
    if (state.life.done.length > 60) state.life.done.shift()
  }
  // graduation pays out the chosen course
  if (arcId === 'classes' && stage === 1) {
    const which = state.flags.classSkill
    if (which === 1) { gainXp(state, 'businessManagement', 120); gainXp(state, 'financialManagement', 90) }
    if (which === 2) { gainXp(state, 'research', 110); gainXp(state, 'factChecking', 110) }
  }
  return (chosen !== opt ? 'You couldn’t afford it. ' : '') + chosen.label + '. ' + text
}

function applyLifeEffect(state: GameState, e: Effect): string {
  const p = state.player
  const parts: string[] = []
  if (e.cash) { state.finance.cash += e.cash; if (e.cash < 0) state.finance.totalSpent -= e.cash }
  if (e.stress) p.stress = clamp(p.stress + e.stress, 0, 100)
  if (e.energy) p.energy = clamp(p.energy + e.energy, 0, 100)
  if (e.health) p.health = clamp(p.health + e.health, 0, 100)
  if (e.rel) { p.relationshipStability = clamp(p.relationshipStability + e.rel, 0, 100); parts.push(e.rel > 0 ? 'Home life improves.' : 'Home life suffers.') }
  if (e.sat) p.satisfaction = clamp(p.satisfaction + e.sat, 0, 100)
  if (e.mot) p.motivation = clamp(p.motivation + e.mot, 0, 100)
  for (const [g, d] of e.rep ?? []) addRep(state, g, d)
  for (const [sk, n] of e.xp ?? []) gainXp(state, sk, n)
  if (e.rest) { state.flags.forcedRestWeeks = Math.max((state.flags.forcedRestWeeks as number) ?? 0, e.rest); parts.push(`${e.rest} week${e.rest > 1 ? 's' : ''} away from the show.`) }
  if (e.fame) state.fame = clamp(state.fame + e.fame, 0, 100)
  if (e.audience && state.audience.totalListeners > 0) audienceShock(state, e.audience)
  if (e.flag) state.flags[e.flag[0]] = e.flag[0] === 'comebackUntil' ? state.week + e.flag[1] : e.flag[1]
  if (e.flag?.[0] === 'comebackUntil') parts.push('A comeback push for the next few months.')
  return parts.join(' ')
}
