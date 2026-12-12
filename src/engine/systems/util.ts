import { Rng, clamp } from '../rng'
import type { GameState, LogEntry, PoliticalVector, Relationship, ReputationGroup, ReputationTrait } from '../types'
import { POLITICAL_AXES, REPUTATION_TRAITS } from '../types'
import { CATEGORY_BY_ID } from '../content/categories'
import { THEME_BY_ID } from '../content/themes'

/**
 * Protected people: licensed real people and the Legend (who may be shown under a real name).
 * The game never generates feuds, endorsements, criticism, scandals or invented personal
 * stories for them.
 */
export function isProtected(g: { id: string; isReal: boolean }): boolean {
  return g.isReal || g.id === 'legend'
}

export function rngOf(state: GameState): Rng {
  return new Rng(state.rngState)
}
export function saveRng(state: GameState, rng: Rng): void {
  state.rngState = rng.state
}

let idCounter = 0
export function newId(state: GameState, prefix: string): string {
  idCounter = (idCounter + 1) % 1_000_000
  const n = (state.flags.idSeq as number | undefined) ?? 0
  state.flags.idSeq = n + 1
  return `${prefix}${state.week}-${n}`
}

export function log(state: GameState, kind: LogEntry['kind'], text: string): void {
  state.log.push({ week: state.week, kind, text })
  if (state.log.length > 600) state.log.splice(0, state.log.length - 600)
}

export function zeroVec(): PoliticalVector {
  const v = {} as PoliticalVector
  for (const a of POLITICAL_AXES) v[a] = 0
  return v
}

export const KEY_AXES = ['economic', 'social', 'cultural', 'institutionalTrust', 'establishment', 'civilLiberties', 'populism'] as const

/** Mean absolute difference over key ideological axes, 0..2. */
export function politicalDistance(a: PoliticalVector, b: PoliticalVector): number {
  let s = 0
  for (const k of KEY_AXES) s += Math.abs(a[k] - b[k])
  return s / KEY_AXES.length
}

export function addRep(state: GameState, group: ReputationGroup, delta: number): void {
  state.reputation[group] = clamp(state.reputation[group] + delta, 0, 100)
}
export function addTrait(state: GameState, trait: ReputationTrait, delta: number): void {
  state.traits[trait] = clamp(state.traits[trait] + delta, 0, 100)
}

export function credibility(state: GameState): number {
  const t = state.traits
  const r = state.reputation
  const v = t.honesty * 0.18 + t.accuracy * 0.18 + t.fairness * 0.12 + t.transparency * 0.1 + t.independence * 0.1 + t.interviewQuality * 0.12 + r.journalists * 0.1 + r.academic * 0.1
  return clamp(Math.round(v), 0, 100)
}

export function overallReputation(state: GameState): number {
  const r = state.reputation
  return Math.round((r.generalPublic + r.listeners + r.guests + r.podcastIndustry + r.journalists + r.sponsors) / 6)
}

export function traitAverage(state: GameState): number {
  return REPUTATION_TRAITS.reduce((s, k) => s + state.traits[k], 0) / REPUTATION_TRAITS.length
}

export function rel(state: GameState, id: string): Relationship {
  let r = state.relationships[id]
  if (!r) {
    r = { targetId: id, trust: 0, respect: 0, friendship: 0, memories: [], lastContactWeek: null, invitationsSent: 0, lastInviteWeek: null, referralsGiven: 0 }
    state.relationships[id] = r
  }
  return r
}

export function remember(state: GameState, id: string, text: string, trust: number, respect = 0, friendship = 0): void {
  const r = rel(state, id)
  r.trust = clamp(r.trust + trust, -100, 100)
  r.respect = clamp(r.respect + respect, -100, 100)
  r.friendship = clamp(r.friendship + friendship, -100, 100)
  r.memories.push({ week: state.week, text, delta: trust })
  if (r.memories.length > 12) r.memories.shift()
  r.lastContactWeek = state.week
}

export function guestById(state: GameState, id: string) {
  return state.guests.find((g) => g.id === id)
}

/**
 * Global simulated rank. The ~100 tracked competitors are the notable shows; below the
 * smallest of them the rank is estimated from a long-tail power law (simulated, not real data).
 */
export function playerRank(state: GameState): number {
  const L = state.audience.totalListeners
  let rank = 1
  let minTracked = Infinity
  for (const c of state.competitors) {
    if (c.status !== 'active') continue
    if (c.listeners > L) rank++
    if (c.listeners < minTracked) minTracked = c.listeners
  }
  if (L < minTracked && Number.isFinite(minTracked)) {
    const tail = Math.round(rank * Math.pow(minTracked / Math.max(L, 1), 2.2))
    return Math.min(3_000_000, Math.max(rank, tail))
  }
  return rank
}

export function categoryRank(state: GameState): number {
  const L = state.audience.totalListeners
  let rank = 1
  for (const c of state.competitors) if (c.status === 'active' && c.categoryId === state.podcast.categoryId && c.listeners > L) rank++
  return rank
}

export function fameFromListeners(listeners: number): number {
  return clamp(14 * Math.log10(1 + listeners / 100), 0, 100)
}

export function careerYear(state: GameState): number {
  return Math.floor(state.week / 52) + 1
}

export function dateLabel(state: GameState): string {
  const year = state.startYear + Math.floor(state.week / 52)
  const wk = (state.week % 52) + 1
  return `Week ${wk}, ${year}`
}

export function categoryName(id: string): string {
  return CATEGORY_BY_ID[id]?.name ?? id
}
export function themeName(id: string): string {
  return THEME_BY_ID[id]?.name ?? id
}

export function cancellationRisk(state: GameState): number {
  const crisisLoad = state.crises.filter((c) => c.status === 'active').reduce((s, c) => s + c.severity, 0)
  const recentControversy = state.episodes.slice(-6).reduce((s, e) => s + e.metrics.controversy, 0) / Math.max(1, Math.min(6, state.episodes.length))
  const v = crisisLoad * 0.6 + recentControversy * 0.35 + state.fame * 0.15 - credibility(state) * 0.2
  return clamp(Math.round(v), 0, 100)
}

export function guestNetworkStrength(state: GameState): number {
  let s = 0
  for (const r of Object.values(state.relationships)) if (r.trust > 20) s += 1 + r.trust / 50
  return Math.round(s)
}

export function recentAvg<T>(arr: T[], n: number, f: (t: T) => number, fallback = 0): number {
  const slice = arr.slice(-n)
  if (slice.length === 0) return fallback
  return slice.reduce((s, x) => s + f(x), 0) / slice.length
}
