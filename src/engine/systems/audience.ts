import { reachMultiplier } from './business'
import { effectiveClips } from './prep'
import { clamp, type Rng } from '../rng'
import type { AudienceSegment, Episode, GameState } from '../types'
import { THEME_BY_ID } from '../content/themes'
import { PLATFORMS } from '../content/categories'
import { guestById, playerRank, politicalDistance } from './util'
import { episodeHeat } from './topics'
import { segmentBlocAppeal } from './blocs'

/**
 * Audience engine. See docs/AUDIENCE_ENGINE.md.
 * Each segment reacts to each episode independently (appeal 0..1), and growth is
 * logistic toward the segment's simulated population, so growth can never run away.
 */

export function segmentAppeal(state: GameState, seg: AudienceSegment, ep: Episode): { appeal: number; reasons: string[] } {
  const reasons: string[] = []
  const catAff = seg.categoryAffinity[state.podcast.categoryId] ?? 0.15
  const themeAff = ep.themes.length
    ? ep.themes.reduce((s, id) => s + (seg.categoryAffinity[THEME_BY_ID[id]?.categoryId ?? ''] ?? 0.15), 0) / ep.themes.length
    : catAff
  const heat = episodeHeat(state, ep.themes)
  const interest = clamp((catAff * 0.45 + themeAff * 0.55) * heat.appeal, 0, 1.2)
  const dist = politicalDistance(seg.politics, ep.slant) // 0..2
  const engaged = 0.4 + Math.abs(seg.politics.engagement) * 0.6
  const alignment = clamp(1 - dist * engaged, 0, 1)
  const m = ep.metrics
  const quality = m.quality / 100
  const value = (m.entertainment * 0.55 + m.information * 0.45) / 100
  const contro = (m.controversy / 100) * (0.45 - seg.controversySensitivity) // tolerant segments enjoy some edge
  const fatigue = seg.fatigue / 100
  const guest = ep.guestId ? guestById(state, ep.guestId) : undefined
  const guestPull = guest ? (guest.fame / 100) * 0.12 * (seg.categoryAffinity[guestCategoryToCat(guest.category)] ?? 0.3) : 0
  const headline = ep.headlineStyle === 'sensational' ? 0.04 - seg.controversySensitivity * 0.06 : ep.headlineStyle === 'curious' ? 0.02 : 0
  const blocs = segmentBlocAppeal(state, seg) // 2.0: what this segment's groups think of your show
  const appeal = clamp(interest * 0.32 + alignment * 0.18 + quality * 0.22 + value * 0.16 + contro * 0.35 + guestPull + headline + blocs - fatigue * 0.25 + 0.04, 0, 1)
  if (interest > 0.6) reasons.push('topic fit')
  if (alignment < 0.45) reasons.push('ideological mismatch')
  if (contro < -0.1) reasons.push('put off by controversy')
  if (contro > 0.05) reasons.push('enjoyed the edge')
  if (fatigue > 0.4) reasons.push('topic fatigue')
  if (heat.phase === 'breaking' || heat.phase === 'hot') reasons.push('timely topic')
  if (heat.phase === 'saturated') reasons.push('heard it everywhere already')
  if (blocs > 0.025) reasons.push('likes your show')
  if (blocs < -0.025) reasons.push('distrusts your show')
  return { appeal, reasons }
}

export function guestCategoryToCat(c: string): string {
  const map: Record<string, string> = {
    politician: 'politics', formerLeader: 'politics', entrepreneur: 'business', billionaire: 'business', executive: 'business', economist: 'economics',
    investor: 'investing', actor: 'entertainment', musician: 'entertainment', comedian: 'comedy', athlete: 'sports', scientist: 'science', author: 'arts',
    academic: 'education', journalist: 'news', influencer: 'selfdev', podcaster: 'culture', historian: 'history', activist: 'politics', religious: 'religion',
    medical: 'health', tech: 'technology', emerging: 'culture',
  }
  return map[c] ?? 'culture'
}

/** Applies a published episode to every segment. Returns net change. */
export function applyEpisode(state: GameState, ep: Episode, rng: Rng): { gained: number; lost: number } {
  const segs = state.audience.segments
  const total = state.audience.totalListeners
  const guest = ep.guestId ? guestById(state, ep.guestId) : undefined
  // Reach: people who hear about this episode (cold) and existing listeners' word of mouth (warm)
  const t = state.timePlan
  const marketingReach = t.marketing * (12 + state.player.skills.marketing * 0.8) + Math.sqrt(state.finance.marketingBudget) * 60
  const guestReach = guest ? guest.fame * guest.fame * 12 * (0.5 + guest.charisma / 200) : 0
  const platformReach = state.podcast.platforms.reduce((s, p) => {
    const plat = PLATFORMS.find((x) => x.id === p)
    const boost = state.flags.platformBoost === p && state.week < (state.flags.platformBoostUntil as number) ? 1.5 : 1
    return s + (plat?.reach ?? 0) * boost
  }, 0)
  const rank = playerRank(state)
  const chartReach = rank <= 100 ? Math.pow(101 - rank, 1.6) * 25 : 0
  const viral = ep.metrics.viral / 100
  const clipBoost = 1 + effectiveClips(ep.clips, ep.clipMoments ?? ep.clips) * 0.12 * (state.podcast.platforms.includes('shorts') ? 1.5 : 1)
  const heat = episodeHeat(state, ep.themes)
  // a crowded topic splits attention with every rival covering it
  const crowd = 1 - heat.crowding * 0.3
  const cold = (40 + marketingReach + guestReach + chartReach) * (0.6 + platformReach * 0.5) * clipBoost * reachMultiplier(state) * (1 + viral * viral * 6) * heat.reach * crowd * (state.week < ((state.flags.exclusiveDealUntil as number | undefined) ?? 0) ? 0.8 : 1)
  const warm = total * 0.05 * (0.5 + viral)
  let gained = 0
  let lost = 0
  const popWeight = segs.reduce((s, x) => s + x.population * ((x.categoryAffinity[state.podcast.categoryId] ?? 0.15) + 0.05), 0)
  for (const seg of segs) {
    const { appeal } = segmentAppeal(state, seg, ep)
    const share = (seg.population * ((seg.categoryAffinity[state.podcast.categoryId] ?? 0.15) + 0.05)) / popWeight
    const room = Math.max(0, 1 - seg.listeners / seg.population)
    const listenerShare = total > 0 ? seg.listeners / total : 0
    const newFromCold = cold * share * appeal * 0.09 * room
    const newFromWarm = warm * (listenerShare * 0.7 + share * 0.3) * appeal * 0.35 * room
    const noise = 1 + rng.normal() * 0.12
    const add = Math.max(0, (newFromCold + newFromWarm) * noise)
    // churn: unhappy segments leave; loyal listeners are stickier
    const casual = seg.listeners - seg.loyal
    const churnRate = clamp(0.006 + (appeal < 0.45 ? (0.45 - appeal) * 0.35 : 0) + seg.fatigue / 2000 - seg.trust / 4000, 0, 0.5)
    const leave = casual * churnRate + seg.loyal * churnRate * 0.25
    seg.listeners = clamp(seg.listeners + add - leave, 0, seg.population)
    seg.loyal = clamp(seg.loyal + (seg.listeners - seg.loyal) * 0.04 * appeal - seg.loyal * churnRate * 0.25, 0, seg.listeners)
    seg.trust = clamp(seg.trust + (appeal - 0.5) * 6 + (ep.metrics.credibility - 50) / 40, 0, 100)
    seg.sentiment = clamp(seg.sentiment * 0.7 + (appeal - 0.5) * 120, -100, 100)
    // fatigue from repeated themes
    for (const th of ep.themes) {
      if (seg.recentThemes.includes(th)) seg.fatigue = clamp(seg.fatigue + 7, 0, 100)
      seg.recentThemes.push(th)
    }
    if (seg.recentThemes.length > 8) seg.recentThemes.splice(0, seg.recentThemes.length - 8)
    gained += add
    lost += leave
  }
  recount(state)
  return { gained: Math.round(gained), lost: Math.round(lost) }
}

/** Weekly decay: no episode → listeners drift away; fatigue recovers. */
export function weeklyAudience(state: GameState, episodesThisWeek: number): void {
  for (const seg of state.audience.segments) {
    seg.fatigue = clamp(seg.fatigue - 3, 0, 100)
    if (episodesThisWeek === 0 && seg.listeners > 0) {
      const lossRate = 0.025 + (state.flags.suspended ? 0.03 : 0)
      seg.listeners = Math.max(0, seg.listeners - (seg.listeners - seg.loyal) * lossRate - seg.loyal * lossRate * 0.3)
      seg.loyal = Math.min(seg.loyal, seg.listeners)
    }
    if (seg.listeners < 0.5) {
      seg.listeners = 0
      seg.loyal = 0
    }
  }
  const prev = state.audience.totalListeners
  recount(state)
  state.audience.weeklyGrowth = prev > 0 ? (state.audience.totalListeners - prev) / prev : 0
  state.audience.retention = prev > 0 ? clamp(state.audience.totalListeners / prev, 0, 2) : 1
}

export function recount(state: GameState): void {
  let total = 0
  for (const s of state.audience.segments) total += s.listeners
  state.audience.totalListeners = Math.round(total)
  state.audience.peakListeners = Math.max(state.audience.peakListeners, state.audience.totalListeners)
}

/** Proportional loss across segments, weighted by sensitivity (used by crises). */
export function audienceShock(state: GameState, pct: number, sensitivityWeight = 1): void {
  for (const seg of state.audience.segments) {
    const w = pct >= 0 ? 1 : 0.4 + seg.controversySensitivity * sensitivityWeight
    const delta = seg.listeners * pct * w
    seg.listeners = clamp(seg.listeners + delta, 0, seg.population)
    seg.loyal = Math.min(seg.loyal, seg.listeners)
  }
  recount(state)
}

export function audienceSummary(state: GameState) {
  const segs = [...state.audience.segments].sort((a, b) => b.listeners - a.listeners)
  const total = state.audience.totalListeners
  const loyal = Math.round(segs.reduce((s, x) => s + x.loyal, 0))
  return { segs, total, loyal, casual: total - loyal }
}
