import { clamp, type Rng } from '../rng'
import type { Competitor, GameState } from '../types'
import { DIFFICULTY } from '../config'
import { CATEGORIES } from '../content/categories'
import { generateCompetitors } from '../content/competitors'
import { isProtected, log, newId } from './util'
import { THEMES } from '../content/themes'
import { readTopic } from './topics'
import { offerStandIns, recordRivalAppearance } from './market'

/** Upper bound for a non-Legend competitor's simulated audience. */
export const COMPETITOR_CAP = 9_000_000

/**
 * Autonomous competitor simulation. See docs/COMPETITOR_AI.md.
 * Every active competitor acts weekly according to its strategy; fictional shows may
 * suffer fictional events. Real-world data (if ever enabled) is never mutated here.
 */
export function weeklyCompetitors(state: GameState, rng: Rng): void {
  const diff = DIFFICULTY[state.config.difficulty]
  const L = state.audience.totalListeners
  // 2.0: which categories have a hot story right now (rivals ride the wave)
  const catHeat: Record<string, number> = {}
  for (const t of THEMES) {
    const r = readTopic(state, t.id)
    const h = r.phase === 'breaking' ? 1 : r.phase === 'hot' ? 0.5 : 0
    if (h > (catHeat[t.categoryId] ?? 0)) catHeat[t.categoryId] = h
  }
  for (const c of state.competitors) {
    if (c.status !== 'active') {
      if (c.status === 'hiatus' && rng.chance(0.08)) { c.status = 'active'; news(state, `${c.name} returns from hiatus.`) }
      continue
    }
    if (c.isLegendShow) {
      c.listeners = Math.round(clamp(c.listeners * (1 + rng.normal() * 0.004), 9_000_000, 14_000_000))
      if (rng.chance(0.5)) bookGuest(state, c, rng, 70)
      continue
    }
    // trend mean-reverts; quality pulls trend up
    c.trend = clamp(c.trend * 0.85 + rng.normal() * 0.0025 + (c.quality - 60) / 40000 + (catHeat[c.categoryId] ?? 0) * 0.0006, -0.02, 0.02)
    // logistic growth toward a bounded share of the simulated market (no runaway shows)
    const cap = COMPETITOR_CAP * (0.4 + c.quality / 166)
    const growth = c.trend > 0 ? c.trend * diff.competitorGrowth * (1 - c.listeners / cap) : c.trend
    c.listeners = Math.round(clamp(c.listeners * (1 + growth), 50, cap))
    const weeklyRevenue = c.listeners * 0.02
    const weeklyCost = c.staff * 900 + 300
    c.cash = Math.round(c.cash + weeklyRevenue - weeklyCost)
    c.revenue = Math.round(weeklyRevenue)
    c.costs = weeklyCost
    c.lossWeeks = weeklyRevenue < weeklyCost ? (c.lossWeeks ?? 0) + 1 : 0
    switch (c.strategy) {
      case 'bigGuests': if (rng.chance(0.25)) bookGuest(state, c, rng, 50); break
      case 'quality': if (rng.chance(0.03) && c.cash > 20_000) { c.quality = clamp(c.quality + 2, 0, 99); c.cash -= 10_000 } break
      case 'controversy': if (rng.chance(0.02)) fictionalScandal(state, c, rng); else c.trend += rng.normal() * 0.003; break
      case 'volume': if (rng.chance(0.1)) bookGuest(state, c, rng, 20); break
      case 'network': if (rng.chance(0.01) && c.cash > 100_000) { c.staff++; c.cash -= 50_000; news(state, `${c.name} hires more staff and launches a spin-off show.`) } break
      case 'niche': break
    }
    if (rng.chance(0.004) && c.cash > 30_000) { c.staff++; news(state, `${c.name} hires a new producer.`) }
    // react to the player when the player is a close rival
    if (L > 1_000 && c.categoryId === state.podcast.categoryId && L > c.listeners * 0.7 && L < c.listeners * 1.5 && rng.chance(c.aggression * 0.03)) {
      c.trend += 0.004
      c.cash -= 5_000
      news(state, `${c.name} ramps up marketing after noticing ${state.podcast.name}'s growth.`, 'competitor')
    }
    // aggressive close rivals sometimes poach a guest you have booked for later
    if (L > 5_000 && c.listeners > L && c.listeners < L * 4 && rng.chance(c.aggression * 0.012)) {
      const target = state.bookings.find((b) => b.status === 'scheduled' && !b.isLegend && b.week > state.week + 1 && (state.guests.find((g) => g.id === b.guestId)?.fame ?? 0) > 40)
      if (target) {
        target.status = 'cancelled'
        const g = state.guests.find((x) => x.id === target.guestId)
        news(state, `${c.name} poached ${g?.name ?? 'your guest'} with a bigger offer. Your booking is off.`, 'competitor')
        c.rivalry = clamp((c.rivalry ?? 0) + 10, -100, 100)
        if (g && target.week <= state.week + 3) offerStandIns(state, target.week, g, rng)
        state.flags.guestsPoached = ((state.flags.guestsPoached as number) ?? 0) + 1
      }
    }
    if (c.cash < -50_000) {
      if (rng.chance(0.5)) { c.status = 'defunct'; news(state, `${c.name} shuts down after running out of money.`) }
      else { c.status = 'hiatus'; c.cash = 0; c.staff = Math.max(1, c.staff - 1); news(state, `${c.name} goes on hiatus to cut costs.`) }
    } else if (c.listeners < 3_000 && rng.chance(0.004)) { c.status = 'retired'; news(state, `${c.host} retires ${c.name}.`) }
    else if (rng.chance(0.0015)) {
      c.categoryId = rng.pick(CATEGORIES).id
      news(state, `${c.name} pivots to ${c.categoryId}.`)
    }
  }
  // copycats: a viral episode of yours sends rivals after the same topics
  const last = state.episodes[state.episodes.length - 1]
  if (last && last.week === state.week && last.metrics.viral > 60) {
    for (const t of last.themes) { const ts = state.themes[t]; if (ts) ts.saturation = clamp(ts.saturation + 4, 0, 100) }
    if (rng.chance(0.3)) news(state, `Rival shows rush out episodes on ${last.themes.length ? 'the topics you just went viral with' : 'your format'}.`)
  }
  // new shows launch to replace departed ones
  const active = state.competitors.filter((c) => c.status === 'active').length
  if (active < 95 && rng.chance(0.2)) {
    const fresh = generateCompetitors(rng.int(1, 1e9), 2)[1]
    fresh.id = newId(state, 'c')
    fresh.listeners = rng.int(500, 30_000)
    state.competitors.push(fresh)
    news(state, `New show launched: ${fresh.name}.`)
  }
}

function bookGuest(state: GameState, c: Competitor, rng: Rng, minFame: number): void {
  // one pass over bookings and exclusives (same rules as underExclusive / rivalExclusive, without rescanning per guest)
  const busy = new Set<string>()
  const exclusive = new Set<string>()
  for (const b of state.bookings) {
    if (b.status === 'scheduled') busy.add(b.guestId)
    if (b.terms?.exclusiveUntil != null && b.terms.exclusiveUntil >= state.week && b.status !== 'cancelled') exclusive.add(b.guestId)
  }
  const rivalHeld = new Map<string, string>()
  for (const x of state.market?.exclusives ?? []) if (x.until > state.week && !rivalHeld.has(x.guestId)) rivalHeld.set(x.guestId, x.rivalId)
  const pool = state.guests.filter((g) => g.fame >= minFame - 20 && !isProtected(g) && !busy.has(g.id) && !exclusive.has(g.id) && g.persona?.status !== 'retired' && (!rivalHeld.has(g.id) || rivalHeld.get(g.id) === c.id))
  if (!pool.length) return
  // guests on a promo push do the rounds
  const promo = pool.filter((g) => (g.promoUntil ?? -1) >= state.week)
  const g = promo.length && rng.chance(0.4) ? rng.pick(promo) : rng.pick(pool)
  g.lastAppearanceWeek = state.week
  recordRivalAppearance(state, c, g, rng)
  c.recentGuests.unshift(g.id)
  if (c.recentGuests.length > 6) c.recentGuests.pop()
  if (g.fame > 70 && rng.chance(0.3)) news(state, `${g.name} appears on ${c.name}.`, 'competitor')
}

function fictionalScandal(state: GameState, c: Competitor, rng: Rng): void {
  const kinds = ['an internal staff dispute', 'a sponsor walking out', 'a misleading clip controversy', 'a contract lawsuit', 'a co-host quitting on air']
  const k = rng.pick(kinds)
  c.listeners = Math.round(c.listeners * rng.range(0.8, 0.95))
  c.trend -= 0.004
  news(state, `${c.name} (fictional) hit by ${k}.`, 'competitor')
}

function news(state: GameState, headline: string, kind: 'competitor' | 'industry' = 'industry'): void {
  state.news.push({ id: newId(state, 'n'), week: state.week, headline, body: '', kind })
  if (state.news.length > 200) state.news.splice(0, state.news.length - 200)
  if (kind === 'competitor') log(state, 'info', headline)
}

export interface RankRow { id: string; name: string; host: string; listeners: number; categoryId: string; isPlayer: boolean; status: string; strategy: string }
export function rankings(state: GameState): RankRow[] {
  const rows: RankRow[] = state.competitors.filter((c) => c.status === 'active').map((c) => ({ id: c.id, name: c.name, host: c.host, listeners: c.listeners, categoryId: c.categoryId, isPlayer: false, status: c.status, strategy: c.strategy }))
  rows.push({ id: 'player', name: state.podcast.name, host: state.player.name, listeners: state.audience.totalListeners, categoryId: state.podcast.categoryId, isPlayer: true, status: 'active', strategy: '-' })
  return rows.sort((a, b) => b.listeners - a.listeners)
}
