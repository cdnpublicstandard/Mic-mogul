import type { BookingFactor, DecisionGroup, Guest } from '../types'
import { isProtected } from './util'

/**
 * 2.0 Phase 6: each guest weighs the same booking factors differently.
 * Weights come only from a fictional guest's persona (goal, negotiation style, ego, appetite for
 * controversy), so they are deterministic and need no extra save data. Protected people (real,
 * licensed, the Legend) get neutral weights: no invented preferences.
 * See docs/GUEST_SYSTEM.md ("How guests decide").
 */
export type DecisionWeights = Record<DecisionGroup, number>

export const DECISION_GROUPS: DecisionGroup[] = ['money', 'reach', 'prestige', 'relationship', 'topic', 'values', 'safety', 'timing']

export const GROUP_LABEL: Record<DecisionGroup, string> = {
  money: 'Money', reach: 'Your audience size', prestige: 'Your reputation', relationship: 'Relationships', topic: 'The topics',
  values: 'Fit with their values', safety: 'Avoiding risk', timing: 'Their schedule',
}

export const GROUP_ICON: Record<DecisionGroup, string> = {
  money: '💵', reach: '🎧', prestige: '⭐', relationship: '🤝', topic: '🗂️', values: '🧭', safety: '🛡️', timing: '🗓️',
}

const NEUTRAL: DecisionWeights = { money: 1, reach: 1, prestige: 1, relationship: 1, topic: 1, values: 1, safety: 1, timing: 1 }

const GOAL: Record<NonNullable<Guest['persona']>['goal'], Partial<DecisionWeights>> = {
  fame: { reach: 1.4, money: 0.85, prestige: 0.95 },
  money: { money: 1.6, topic: 0.8, values: 0.85 },
  influence: { reach: 1.2, values: 1.2, prestige: 1.1 },
  legacy: { prestige: 1.4, relationship: 1.15, money: 0.7, reach: 0.9 },
  cause: { topic: 1.4, values: 1.3, money: 0.6 },
  comeback: { reach: 1.25, safety: 0.75, prestige: 0.85 },
}

const NEGOTIATION: Record<NonNullable<Guest['persona']>['negotiation'], Partial<DecisionWeights>> = {
  easygoing: { safety: 0.9, timing: 0.9 },
  tough: { money: 1.15, prestige: 1.1 },
  feeAware: { money: 1.25 },
  relationship: { relationship: 1.3, money: 0.9 },
}

export function decisionWeights(g: Guest): DecisionWeights {
  if (isProtected(g) || !g.persona) return { ...NEUTRAL }
  const w = { ...NEUTRAL }
  for (const part of [GOAL[g.persona.goal], NEGOTIATION[g.persona.negotiation]]) for (const [k, v] of Object.entries(part)) w[k as DecisionGroup] *= v
  if (g.persona.ego > 0.7) w.prestige *= 1.15
  w.safety *= 1.3 - g.persona.controversyTolerance * 0.6
  for (const k of DECISION_GROUPS) w[k] = Math.round(Math.min(1.8, Math.max(0.5, w[k])) * 100) / 100
  return w
}

/** Scale each factor by the guest's weight for its group. Ungrouped factors are unchanged. */
export function weighFactors(f: BookingFactor[], w: DecisionWeights): BookingFactor[] {
  return f.map((x) => (x.group && w[x.group] !== 1 ? { ...x, impact: Math.round(x.impact * w[x.group]) } : x))
}

/** What a guest cares about most and least, for the profile screen. */
export function priorities(g: Guest): { most: DecisionGroup[]; least: DecisionGroup[] } {
  const w = decisionWeights(g)
  const sorted = [...DECISION_GROUPS].sort((a, b) => w[b] - w[a] || DECISION_GROUPS.indexOf(a) - DECISION_GROUPS.indexOf(b))
  return { most: sorted.filter((k) => w[k] >= 1.15).slice(0, 3), least: sorted.reverse().filter((k) => w[k] <= 0.85).slice(0, 2) }
}
