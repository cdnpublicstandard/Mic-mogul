import { clamp } from '../rng'
import type { GameState, TopicPhase } from '../types'
import { THEME_BY_ID } from '../content/themes'

/**
 * Topic heat (2.0). Popularity is how much the public cares right now; saturation is how
 * many shows are already covering it. A breaking story (popular, rising, not yet covered)
 * is worth far more than an oversaturated one. See docs/WORLD_EVENTS.md.
 */
export interface TopicRead {
  phase: TopicPhase
  popularity: number
  saturation: number
  momentum: number
  /** Multiplies how interested listeners are in an episode on this topic. */
  appeal: number
  /** Multiplies how far an episode on this topic travels (new listeners, virality). */
  reach: number
  /** 0..1: how crowded the topic is with rival shows. */
  crowding: number
}

export const PHASE_LABEL: Record<TopicPhase, string> = {
  breaking: 'Breaking', hot: 'Hot', steady: 'Steady', saturated: 'Oversaturated', cold: 'Cold',
}
export const PHASE_HINT: Record<TopicPhase, string> = {
  breaking: 'Rising fast and few shows have it yet. Big reach if you move now.',
  hot: 'Lots of interest. Good reach, but rivals are piling in.',
  steady: 'Normal interest.',
  saturated: 'Everyone is covering it. Listeners are tired of it.',
  cold: 'Few people care about this right now.',
}

export function topicPhase(popularity: number, saturation: number, momentum: number): TopicPhase {
  if (popularity >= 55 && saturation >= 62) return 'saturated'
  if (popularity >= 50 && momentum >= 0.8 && saturation < 45) return 'breaking'
  if (popularity >= 58) return 'hot'
  if (popularity < 25) return 'cold'
  if (saturation >= 75) return 'saturated'
  return 'steady'
}

export function readTopic(state: GameState, themeId: string): TopicRead {
  const ts = state.themes[themeId]
  const base = THEME_BY_ID[themeId]
  const popularity = ts?.popularity ?? base?.basePopularity ?? 40
  const saturation = ts?.saturation ?? 30
  const momentum = ts?.momentum ?? 0
  const phase = topicPhase(popularity, saturation, momentum)
  const evergreen = base?.evergreen ?? 0.5
  // evergreen topics swing less in both directions
  const swing = 1 - evergreen * 0.4
  const pop = (popularity - 45) / 100 // -0.45..0.55
  const sat = saturation / 100
  let appeal = 1 + pop * 0.9 * swing - Math.max(0, sat - 0.35) * 0.75 * swing
  let reach = 1 + pop * 1.1 * swing - Math.max(0, sat - 0.4) * 0.9 * swing
  if (phase === 'breaking') { appeal += 0.12; reach += 0.45 }
  if (phase === 'saturated') { appeal -= 0.08; reach -= 0.1 }
  appeal = clamp(appeal, 0.45, 1.6)
  reach = clamp(reach, 0.4, 2.1)
  return { phase, popularity, saturation, momentum, appeal, reach, crowding: clamp(sat, 0, 1) }
}

/** Average heat over an episode's themes (an episode with no themes is neutral). */
export function episodeHeat(state: GameState, themes: string[]): { appeal: number; reach: number; phase: TopicPhase; crowding: number } {
  if (!themes.length) return { appeal: 1, reach: 1, phase: 'steady', crowding: 0.3 }
  const reads = themes.map((t) => readTopic(state, t))
  const avg = (f: (r: TopicRead) => number) => reads.reduce((s, r) => s + f(r), 0) / reads.length
  // the lead topic sets the episode's phase
  return { appeal: avg((r) => r.appeal), reach: avg((r) => r.reach), phase: reads[0].phase, crowding: avg((r) => r.crowding) }
}

/** The hottest topics right now, best first. */
export function trendingTopics(state: GameState, n = 6): { id: string; read: TopicRead }[] {
  return Object.keys(state.themes)
    .map((id) => ({ id, read: readTopic(state, id) }))
    .sort((a, b) => b.read.reach - a.read.reach)
    .slice(0, n)
}

/** Weekly update: momentum tracks recent change in popularity. */
export function updateMomentum(state: GameState, before: Record<string, number>): void {
  for (const [id, ts] of Object.entries(state.themes)) {
    const prev = before[id] ?? ts.popularity
    ts.momentum = clamp((ts.momentum ?? 0) * 0.7 + (ts.popularity - prev) * 0.6, -10, 10)
  }
}

/** Snapshot of popularity before a week's changes. */
export function popularitySnapshot(state: GameState): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [id, ts] of Object.entries(state.themes)) out[id] = ts.popularity
  return out
}

/** Guests whose specialities are in the news are in demand: busier, pricier, more selective. */
export function guestHeat(state: GameState, interests: string[]): number {
  if (!interests.length) return 0
  let best = 0
  for (const t of interests) {
    const r = readTopic(state, t)
    best = Math.max(best, (r.popularity - 50) / 50 + (r.phase === 'breaking' ? 0.3 : 0))
  }
  return clamp(best, -1, 1)
}
