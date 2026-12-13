import { applyMut } from '../engine'
import type { GameState, VentureId } from '../types'
import { VENTURE_BY_ID } from '../content/ventures'
import { availableCash } from '../systems/assets'
import { buyBackCost, lastLedgerTotals } from '../systems/finance'
import { careerStage } from '../systems/stages'
import { upgradeCost } from '../systems/ventures'

export type BusinessStyle = 'cautious' | 'bold' | 'none'

const ORDER: Record<Exclude<BusinessStyle, 'none'>, VentureId[]> = {
  cautious: ['research', 'publishing', 'adsales', 'events', 'international'],
  bold: ['video', 'events', 'adsales', 'documentary', 'international', 'publishing', 'research'],
}

/**
 * 2.0 Phase 10: business-empire chores for bots and the Quick-mode autopilot.
 * Uses only what the player can see (cash, last month's profit, venture health).
 */
export function businessChores(state: GameState, style: BusinessStyle, notes?: string[]): void {
  if (style === 'none' || state.status !== 'active') return
  const did = (r: { ok: boolean }, text: string) => { if (r.ok) notes?.push(text) }
  const profitWk = lastLedgerTotals(state, 4).profit / 4
  const cap = style === 'bold' ? 4 : 2
  const margin = style === 'bold' ? 2.5 : 4
  const lastStart = Math.max(-99, ...state.ventures.map((v) => v.since))
  // close what keeps losing money
  for (const v of [...state.ventures]) {
    const age = state.week - v.since
    if ((v.health < 25 && age > 12) || (age > 30 && v.lastProfit < 0 && v.totalProfit < -v.invested * 0.6)) did(applyMut(state, { type: 'sellVenture', id: v.id }), `Sold the ${VENTURE_BY_ID[v.id].name.toLowerCase()}`)
  }
  // grow what works
  for (const v of state.ventures) {
    const cost = upgradeCost(v)
    if (cost !== null && v.health >= 70 && v.lastProfit > 0 && availableCash(state) > cost * margin) did(applyMut(state, { type: 'upgradeVenture', id: v.id }), `Expanded the ${VENTURE_BY_ID[v.id].name.toLowerCase()}`)
  }
  // start one new venture at a time, only when the show clearly pays for it
  if (state.ventures.length < cap && state.week - lastStart >= 12) {
    const stage = careerStage(state)
    const id = ORDER[style].find((x) => !state.ventures.some((v) => v.id === x) && VENTURE_BY_ID[x].stage <= stage)
    const d = id && VENTURE_BY_ID[id]
    if (d && availableCash(state) > d.buyIn * margin && profitWk > d.weeklyCost * 1.5) did(applyMut(state, { type: 'startVenture', id: d.id }), `Launched a ${d.name.toLowerCase()}`)
  }
  // money: refinance once a year if it helps; raise money in a cash crunch; buy investors out when rich
  if (state.finance.debt > 1_000 && state.week % 13 === 0) did(applyMut(state, { type: 'refinance' }), 'Refinanced the debt at a better rate')
  const share = state.finance.investorShare ?? 0
  if (state.finance.cash < 2_000 && profitWk < 0 && share < (style === 'bold' ? 0.3 : 0.1)) did(applyMut(state, { type: 'raiseInvestment', pct: 0.1 }), 'Sold 10% to investors to steady the books')
  else if (share > 0 && state.week % 13 === 0 && state.finance.cash > buyBackCost(state) * 3) did(applyMut(state, { type: 'buyBackInvestors' }), 'Bought out the investors')
}
