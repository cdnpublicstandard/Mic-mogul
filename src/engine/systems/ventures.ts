import { VENTURES, VENTURE_BY_ID, VENTURE_LEVELS, type VentureDef } from '../content/ventures'
import { clamp, type Rng } from '../rng'
import type { GameState, Venture, VentureId } from '../types'
import { availableCash } from './assets'
import { audienceShock } from './audience'
import { careerStage, STAGES } from './stages'
import { addRep, log, newId } from './util'

/** 2.0 Phase 10: business ventures (docs/BUSINESS_EMPIRE.md). */

export const DOC_CYCLE = 16

export function ventureOf(state: GameState, id: VentureId): Venture | undefined {
  return state.ventures.find((v) => v.id === id)
}

function scale(v: Venture): number {
  return VENTURE_LEVELS[Math.min(v.level, 3) - 1].scale
}

/** Effect strength 0..~2.8: level scale × how healthy the venture is. */
export function ventureStrength(state: GameState, id: VentureId): number {
  const v = ventureOf(state, id)
  return v ? scale(v) * (v.health / 100) : 0
}

export function canStartVenture(state: GameState, id: VentureId): string | null {
  const d = VENTURE_BY_ID[id]
  if (!d) return 'Unknown venture.'
  if (ventureOf(state, id)) return 'You already run this.'
  if (careerStage(state) < d.stage) return `Unlocks at the ${STAGES[d.stage].name.toLowerCase()} stage.`
  if (availableCash(state) < d.buyIn) return `Needs $${d.buyIn.toLocaleString('en-US')} available.`
  return null
}

export function startVenture(state: GameState, id: VentureId): string | null {
  const err = canStartVenture(state, id)
  if (err) return err
  const d = VENTURE_BY_ID[id]
  state.finance.cash -= d.buyIn
  state.finance.totalSpent += d.buyIn
  state.ventures.push({ id, level: 1, since: state.week, health: 60, lastProfit: 0, totalProfit: 0, invested: d.buyIn })
  log(state, 'money', `${d.icon} Launched: ${d.name} ($${d.buyIn.toLocaleString('en-US')}).`)
  return null
}

export function upgradeCost(v: Venture): number | null {
  const next = VENTURE_LEVELS[v.level]
  if (!next || !('upgrade' in next)) return null
  return Math.round(VENTURE_BY_ID[v.id].buyIn * next.upgrade)
}

export function upgradeVenture(state: GameState, id: VentureId): string | null {
  const v = ventureOf(state, id)
  if (!v) return 'You don’t run this.'
  const cost = upgradeCost(v)
  if (cost === null) return 'Already at the top level.'
  if (v.health < 50) return 'Fix how it is run first (health 50+).'
  if (availableCash(state) < cost) return `Needs $${cost.toLocaleString('en-US')} available.`
  state.finance.cash -= cost
  state.finance.totalSpent += cost
  v.level++
  v.invested += cost
  v.health = clamp(v.health - 10, 0, 100) // growing pains
  log(state, 'money', `${VENTURE_BY_ID[id].icon} ${VENTURE_BY_ID[id].name} expanded to level ${v.level}.`)
  return null
}

/** What a buyer would pay: recent profit and what was put in, scaled by health. */
export function ventureValue(v: Venture): number {
  const fromProfit = Math.max(0, v.lastProfit) * 52 * 1.5
  return Math.round((fromProfit + v.invested * 0.35) * (0.4 + v.health / 167))
}

export function sellVenture(state: GameState, id: VentureId): string | null {
  const v = ventureOf(state, id)
  if (!v) return 'You don’t run this.'
  const value = ventureValue(v)
  state.finance.cash += value
  state.finance.totalEarned += value
  state.ventures = state.ventures.filter((x) => x !== v)
  log(state, 'money', `${VENTURE_BY_ID[id].icon} Sold ${VENTURE_BY_ID[id].name} for $${value.toLocaleString('en-US')}.`)
  return null
}

export function ventureHoursNeeded(state: GameState): number {
  return state.ventures.reduce((s, v) => s + VENTURE_BY_ID[v.id].hours * v.level, 0)
}

/** Ledger lines for this week (called from weeklyFinance before totals). */
export const VENTURE_FULL_REACH = 500_000

export function venturesLedger(state: GameState, income: Record<string, number>, expenses: Record<string, number>): void {
  if (!state.ventures.length) return
  // 2.0 Phase 13: past half a million listeners each extra listener is worth less to a side business
  const raw = state.audience.totalListeners
  const L = raw <= VENTURE_FULL_REACH ? raw : VENTURE_FULL_REACH + (raw - VENTURE_FULL_REACH) * 0.35
  const bm = state.player.skills.businessManagement
  let rev = 0
  let cost = 0
  for (const v of state.ventures) {
    const d = VENTURE_BY_ID[v.id]
    const sc = scale(v)
    const r = Math.round((d.revPer1k * (L / 1000) + d.revFlat) * sc * (0.3 + 0.9 * v.health / 100) * (0.8 + bm / 250))
    const c = Math.round(d.weeklyCost * sc)
    let lump = 0
    if (v.id === 'documentary' && (state.week - v.since) > 0 && (state.week - v.since) % DOC_CYCLE === 0) lump = Math.round(Number(state.flags.docLump ?? 0))
    v.lastProfit = r + lump - c
    v.totalProfit += v.lastProfit
    rev += r + lump
    cost += c
  }
  if (rev) income.ventures = rev
  if (cost) expenses.ventures = cost
  if (ventureOf(state, 'adsales') && income.advertising) income.advertising = Math.round(income.advertising * (1 + 0.08 * ventureStrength(state, 'adsales') / 1))
  state.flags.docLump = 0
}

/** Weekly health drift, shocks and each venture's effect on the rest of the game. Runs before finance. */
export function weeklyVentures(state: GameState, rng: Rng): void {
  if (!state.ventures.length) return
  const need = ventureHoursNeeded(state)
  const manager = state.business.staff.filter((e) => e.role === 'producer').reduce((s, e) => s + e.skill / 25, 0)
  const avail = state.timePlan.business + manager
  const ratio = need > 0 ? Math.min(1.3, avail / need) : 1.3
  const bm = state.player.skills.businessManagement
  for (const v of state.ventures) {
    const d = VENTURE_BY_ID[v.id]
    v.health = clamp(v.health + (ratio - 0.8) * 5 + (bm - 40) / 40 - 0.5 + rng.normal() * 1.5, 0, 100)
    if (d.risk && rng.chance(d.risk)) {
      const hit = rng.int(10, 25)
      v.health = clamp(v.health - hit, 0, 100)
      log(state, 'bad', `${d.icon} ${d.name} has a bad stretch (${rng.pick(SHOCKS)}).`)
    }
    if (v.health < 15 && rng.chance(0.1)) {
      log(state, 'bad', `${d.icon} ${d.name} is failing. Sell it, put more business hours in, or hire a producer.`)
    }
    effect(state, v, d, rng)
  }
}

const SHOCKS = ['a key client walked', 'a project ran over budget', 'two staff left at once', 'a supplier let you down', 'a launch flopped']

function effect(state: GameState, v: Venture, d: VentureDef, rng: Rng): void {
  const k = scale(v) * (v.health / 100)
  switch (v.id) {
    case 'research':
      for (const b of state.bookings.filter((x) => x.status === 'scheduled' && x.week - state.week <= 4)) state.researchBank[b.guestId] = clamp((state.researchBank[b.guestId] ?? 0) + 5 * k, 0, 100)
      break
    case 'video':
      if (state.audience.totalListeners > 0) audienceShock(state, 0.0012 * k)
      break
    case 'international':
      if (state.audience.totalListeners > 0) audienceShock(state, 0.0015 * k)
      break
    case 'events':
      for (const seg of state.audience.segments) seg.loyal = Math.min(seg.listeners, seg.loyal * (1 + 0.0015 * k))
      state.fame = clamp(state.fame + 0.03 * k, 0, 100)
      break
    case 'publishing':
      if (state.week % 4 === 0) { addRep(state, 'journalists', 0.4 * k); addRep(state, 'academic', 0.3 * k) }
      break
    case 'documentary': {
      const age = state.week - v.since
      if (age > 0 && age % DOC_CYCLE === 0) {
        const recent = state.episodes.slice(-12)
        const q = recent.length ? recent.reduce((s, e) => s + e.metrics.quality, 0) / recent.length : 40
        const hit = rng.chance(clamp(0.2 + v.health / 300 + (q - 50) / 200, 0.05, 0.75))
        if (hit) {
          state.flags.docLump = Math.round((90_000 + state.audience.totalListeners * 0.08) * scale(v))
          state.fame = clamp(state.fame + 2, 0, 100)
          addRep(state, 'generalPublic', 2)
          state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${state.podcast.name}’s new documentary is a hit`, body: 'Critics and audiences agree. (Fictional.)', kind: 'player' })
          log(state, 'good', `${d.icon} Your documentary is a hit.`)
        } else {
          state.flags.docLump = Math.round(15_000 * scale(v))
          log(state, 'info', `${d.icon} Your documentary came out to a quiet reception.`)
        }
      }
      break
    }
    default: break
  }
}

export function fullVentureList(): VentureDef[] { return VENTURES }
