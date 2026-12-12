import { clamp, type Rng } from '../rng'
import type { Competitor, GameState } from '../types'
import { STUDIO_LEVELS } from '../content/economy'
import { addRep, log, newId } from './util'
import { intelLevel } from './bidding'

/**
 * 2.0 Phase 8: rival shows as businesses (sponsors, studios, money trouble, takeovers) and
 * rivals trying to hire your staff. Everything is fictional and simulated.
 * See docs/COMPETITOR_AI.md ("Rival businesses and intelligence").
 */

function news(state: GameState, headline: string): void {
  state.news.push({ id: newId(state, 'n'), week: state.week, headline, body: '', kind: 'competitor' })
  if (state.news.length > 200) state.news.splice(0, state.news.length - 200)
}

const studioFor = (listeners: number) => STUDIO_LEVELS.filter((s) => listeners >= s.minListeners * 0.6).length

export function weeklyRivalBusiness(state: GameState, rng: Rng): void {
  const active = state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow)
  for (const c of active) {
    c.sponsors = clamp(Math.floor(c.listeners / 25_000), 0, 12)
    c.studioLevel = Math.max(c.studioLevel ?? 1, studioFor(c.listeners))
    const lw = c.lossWeeks ?? 0
    if (lw === 8) news(state, `${c.name} is struggling financially.`)
    if (lw === 0 && (c.revenue ?? 0) > 0 && (c.costs ?? 0) > 0 && c.cash < 0 && rng.chance(0.1)) {
      // a rescue: a cheaper format and a small investor
      c.staff = Math.max(1, c.staff - 1)
      c.cash += 20_000
      news(state, `${c.name} cuts back and finds an investor.`)
    }
  }
  // takeovers: a well-funded network buys a struggling show
  const buyers = active.filter((c) => (c.strategy === 'network' || c.strategy === 'bigGuests') && c.cash > 400_000)
  const targets = active.filter((c) => (c.lossWeeks ?? 0) >= 8 && !c.hostGuestId)
  if (buyers.length && targets.length && rng.chance(0.08)) {
    const buyer = rng.pick(buyers)
    const fits = targets.filter((t) => t.listeners < buyer.listeners * 0.6 && t.id !== buyer.id)
    if (fits.length) acquire(state, buyer, rng.pick(fits))
  }
  weeklyPoaching(state, rng)
}

function acquire(state: GameState, buyer: Competitor, target: Competitor): void {
  const price = Math.round(target.listeners * 2 + 10_000)
  buyer.cash -= price
  buyer.listeners = Math.round(buyer.listeners + target.listeners * 0.4)
  buyer.staff += Math.max(0, Math.floor(target.staff / 2))
  target.status = 'defunct'
  news(state, `${buyer.name} buys ${target.name} for about $${Math.round(price / 1000)}k and folds it into its network.`)
}

// ---------------------------------------------------------------- poaching your staff

export function weeklyPoaching(state: GameState, rng: Rng): void {
  const p = state.poach
  if (p) {
    if (state.week - p.week >= 1) {
      const e = state.business.staff.find((x) => x.id === p.employeeId)
      const c = state.competitors.find((x) => x.id === p.rivalId)
      if (e) {
        state.business.staff = state.business.staff.filter((x) => x !== e)
        if (c) c.staff++
        addRep(state, 'employees', -1)
        log(state, 'bad', `${e.name} left to join ${c?.name ?? 'a rival show'}.`)
      }
      state.poach = null
    }
    return
  }
  const staff = state.business.staff.filter((e) => e.skill >= 45)
  if (!staff.length) return
  const rich = state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow && c.cash > 80_000 && c.listeners > state.audience.totalListeners * 0.5)
  if (!rich.length) return
  const c = rng.pick(rich)
  if (!rng.chance(0.012 + c.aggression * 0.02)) return
  const e = rng.pick(staff)
  // happy, well-paid people are harder to tempt
  if (rng.chance(e.morale / 140)) return
  const salary = Math.round(e.salary * rng.range(1.25, 1.6))
  state.poach = { rivalId: c.id, employeeId: e.id, salary, week: state.week }
  log(state, 'bad', `${c.name} offered your ${e.role} ${e.name} $${salary.toLocaleString()}/week. Match it or let them go (decide this week).`)
}

export function respondToPoach(state: GameState, match: boolean): string | null {
  const p = state.poach
  if (!p) return 'Nobody is being poached.'
  const e = state.business.staff.find((x) => x.id === p.employeeId)
  const c = state.competitors.find((x) => x.id === p.rivalId)
  state.poach = null
  if (!e) return null
  if (match) {
    e.salary = p.salary
    e.morale = clamp(e.morale + 12, 0, 100)
    addRep(state, 'employees', 1)
    log(state, 'good', `You matched ${c?.name ?? 'the rival'}'s offer. ${e.name} stays.`)
  } else {
    state.business.staff = state.business.staff.filter((x) => x !== e)
    if (c) c.staff++
    log(state, 'info', `${e.name} leaves for ${c?.name ?? 'a rival show'} with your blessing.`)
  }
  return null
}

// ---------------------------------------------------------------- intelligence

export interface RivalIntel {
  id: string
  name: string
  host: string
  listeners: string
  trend: 'growing' | 'steady' | 'shrinking'
  revenue: string
  cash: string
  staff: string
  studio: string
  sponsors: string
  strategy: string
  lean: string
  rivalry: number
  recentGuests: string[]
  struggling: boolean
}

const STRATEGY_LABEL: Record<Competitor['strategy'], string> = {
  bigGuests: 'Chases big-name guests', quality: 'Invests in quality', controversy: 'Courts controversy', niche: 'Serves a niche', volume: 'Publishes a lot', network: 'Builds a network',
}

function blur(v: number, level: number, money = false): string {
  const f = (n: number) => (money ? '$' : '') + (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `${Math.round(n / 1e3)}k` : `${Math.round(n)}`)
  if (level >= 3) return f(v)
  if (level === 2) return `${f(v * 0.9)}–${f(v * 1.1)}`
  if (level === 1) return `${f(v * 0.7)}–${f(v * 1.3)}`
  return 'unknown'
}

/** What your contacts can tell you about a rival. Precision rises with your intel level. */
export function rivalIntel(state: GameState, c: Competitor): RivalIntel {
  const lvl = intelLevel(state)
  const lean = (c.politics.economic + c.politics.social) / 2
  return {
    id: c.id,
    name: c.name,
    host: c.host,
    listeners: blur(c.listeners, Math.max(1, lvl)), // audience size is roughly public
    trend: c.trend > 0.003 ? 'growing' : c.trend < -0.003 ? 'shrinking' : 'steady',
    revenue: blur((c.revenue ?? c.listeners * 0.02) * 52, lvl, true) + (lvl ? '/yr' : ''),
    cash: lvl >= 2 ? blur(Math.max(0, c.cash), lvl - 1, true) : 'unknown',
    staff: lvl >= 1 ? `${c.staff}` : 'unknown',
    studio: lvl >= 1 ? STUDIO_LEVELS[(c.studioLevel ?? studioFor(c.listeners)) - 1]?.name ?? '—' : 'unknown',
    sponsors: lvl >= 2 ? `${c.sponsors ?? 0}` : 'unknown',
    strategy: STRATEGY_LABEL[c.strategy],
    // described by distance from centre only, never by side
    lean: Math.abs(lean) > 0.45 ? 'Strongly partisan' : Math.abs(lean) > 0.2 ? 'Leans one way' : 'Mostly centrist',
    rivalry: Math.round(c.rivalry ?? 0),
    recentGuests: c.recentGuests.slice(0, 3).map((id) => state.guests.find((g) => g.id === id)?.name ?? '').filter(Boolean),
    struggling: lvl >= 1 && (c.lossWeeks ?? 0) >= 8,
  }
}

/** The rivals worth watching: same category and closest in size, plus your bitterest rivals. */
export function watchList(state: GameState, n = 6): Competitor[] {
  const L = Math.max(1, state.audience.totalListeners)
  const act = state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow)
  const score = (c: Competitor) => Math.abs(Math.log10(Math.max(1, c.listeners) / L)) - (c.categoryId === state.podcast.categoryId ? 0.5 : 0) - Math.max(0, c.rivalry ?? 0) / 100
  return [...act].sort((a, b) => score(a) - score(b)).slice(0, n)
}
