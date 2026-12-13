import { venturesLedger } from './ventures'
import { THEME_BY_ID } from '../content/themes'
import { cashFlow, ledgerRow } from './ledger'
import { businessLedger, networkValuation, staffSkill } from './business'
import { clamp, type Rng } from '../rng'
import type { GameState } from '../types'
import { CATEGORY_BY_ID } from '../content/categories'
import { ECONOMY, EQUIPMENT_BY_ID, SPONSOR_BY_ID, SPONSORS, STUDIO_LEVELS } from '../content/economy'
import { BACKGROUND_BY_ID } from '../content/backgrounds'
import { DIFFICULTY } from '../config'
import { addRep, addTrait, cancellationRisk, log, overallReputation } from './util'
import { availableCash, conditionFactor, leasePayment, moveCost, moveProperty, nextStudioListing, resaleValue, repairCost, setRecomputeHook, USED_CONDITION, USED_PRICE, weeklyAssets } from './assets'

/** Production quality: best item per equipment kind, capped by studio level, plus skill. */
export function recomputeProduction(state: GameState): void {
  const best: Record<string, number> = {}
  for (const id of state.equipment) {
    const e = EQUIPMENT_BY_ID[id]
    if (!e) continue
    // worn gear performs a little worse (normalised so that well-kept gear, ~85%, counts in full)
    const q = e.quality * Math.min(1, conditionFactor(state.gear?.[id]?.condition ?? 85) / conditionFactor(85))
    best[e.kind] = Math.max(best[e.kind] ?? 0, q)
  }
  const gear = Object.values(best).reduce((s, v) => s + v, 0) // max ~ 200
  const skill = state.player.skills.technicalProduction
  const cap = STUDIO_LEVELS[state.studioLevel - 1].qualityCap
  state.productionQuality = Math.round(clamp(10 + gear * 0.38 + skill * 0.2 + staffSkill(state, 'producer') / 6, 0, cap))
}

export function equipmentUpkeep(state: GameState): number {
  return state.equipment.reduce((s, id) => s + (EQUIPMENT_BY_ID[id]?.upkeep ?? 0), 0)
}

export type BuyMode = 'new' | 'used' | 'lease'

/** Up-front price for an item bought on given terms (a lease needs four weeks up front). */
export function equipmentPrice(id: string, mode: BuyMode = 'new'): number {
  const e = EQUIPMENT_BY_ID[id]
  if (!e) return 0
  if (mode === 'used') return Math.round(e.cost * USED_PRICE)
  if (mode === 'lease') return leasePayment(e) * 4
  return e.cost
}

export function buyEquipment(state: GameState, id: string, mode: BuyMode = 'new'): string | null {
  const e = EQUIPMENT_BY_ID[id]
  if (!e) return 'Unknown item.'
  if (state.equipment.includes(id)) return 'You already own this.'
  if (e.minStudio > state.studioLevel) return `Requires a ${STUDIO_LEVELS[e.minStudio - 1].name}.`
  if (mode !== 'new' && e.cost < 100) return 'Not offered used or on lease.'
  const price = equipmentPrice(id, mode)
  if (availableCash(state) < price) return state.finance.cash < price ? 'Not enough cash.' : 'Not enough available cash: some of it is already promised to booked guests.'
  cashFlow(state, mode === 'lease' ? 'leases' : 'equipmentPurchases', -price)
  state.equipment.push(id)
  state.gear[id] = { bought: state.week, condition: mode === 'used' ? USED_CONDITION : 100, ...(mode === 'used' ? { used: true } : {}), ...(mode === 'lease' ? { lease: leasePayment(e) } : {}) }
  recomputeProduction(state)
  const how = mode === 'lease' ? `Leased ${e.name} for $${leasePayment(e).toLocaleString()}/week` : `Bought ${mode === 'used' ? 'a used ' : ''}${e.name} for $${price.toLocaleString()}`
  log(state, 'money', `${how}. Production quality now ${state.productionQuality}.`)
  return null
}

export function sellEquipment(state: GameState, id: string): string | null {
  const e = EQUIPMENT_BY_ID[id]
  if (!e || !state.equipment.includes(id)) return 'You do not own this.'
  const leased = !!state.gear[id]?.lease
  const value = resaleValue(state, id)
  state.equipment = state.equipment.filter((x) => x !== id)
  delete state.gear[id]
  if (value) cashFlow(state, 'equipmentSales', value)
  recomputeProduction(state)
  log(state, 'money', leased ? `Returned the leased ${e.name}.` : `Sold ${e.name} for $${value.toLocaleString()}.`)
  return null
}

export function repairGear(state: GameState, id: string): string | null {
  const e = EQUIPMENT_BY_ID[id]
  const m = state.gear[id]
  if (!e || !m || !state.equipment.includes(id)) return 'You do not own this.'
  const cost = m.lease || state.perks.includes('insurance') ? Math.min(50, repairCost(state, id)) : repairCost(state, id)
  if (!cost) return 'It is already in good condition.'
  if (availableCash(state) < cost) return 'Not enough available cash.'
  cashFlow(state, 'repairs', -cost)
  m.condition = 100
  recomputeProduction(state)
  log(state, 'money', `Serviced the ${e.name} for $${cost.toLocaleString()}.`)
  return null
}

/** Older one-step upgrade (bots, autopilot, Quick mode): move to the next standard listing, renting it. */
export function upgradeStudio(state: GameState): string | null {
  const next = nextStudioListing(state)
  if (!next) return 'Already at the top studio level.'
  return moveProperty(state, next.id, next.rent === 0 ? 'home' : 'rent')
}

/** Up-front cash the one-step upgrade needs now. */
export function upgradeStudioCost(state: GameState): number {
  const next = nextStudioListing(state)
  return next ? moveCost(state, next, next.rent === 0 ? 'home' : 'rent') : 0
}

export function creditLimit(state: GameState): number {
  return Math.round(ECONOMY.baseCreditLimit + overallReputation(state) * ECONOMY.creditLimitPerReputation + state.audience.totalListeners * 0.5 + state.sponsors.reduce((s, c) => s + c.weeklyPay * 4, 0))
}

export function borrow(state: GameState, amount: number): string | null {
  const limit = creditLimit(state)
  const available = Math.max(0, limit - state.finance.debt)
  if (amount <= 0) return 'Enter an amount.'
  if (amount > available) return `Lenders will only extend $${available.toLocaleString()} more.`
  state.finance.debt += amount
  state.finance.cash += amount
  log(state, 'money', `Borrowed $${amount.toLocaleString()}.`)
  return null
}

export function repay(state: GameState, amount: number): string | null {
  const a = Math.min(amount, state.finance.debt, Math.max(0, state.finance.cash))
  if (a <= 0) return 'Nothing to repay (or no cash).'
  state.finance.debt -= a
  state.finance.cash -= a
  log(state, 'money', `Repaid $${a.toLocaleString()} of debt.`)
  return null
}

export function findDayJob(state: GameState): string | null {
  if (state.player.hasDayJob) return 'You already have a day job.'
  state.player.hasDayJob = true
  const bg = BACKGROUND_BY_ID[state.player.backgroundId]
  state.timePlan.dayJob = Math.max(20, bg?.dayJobHours || 30)
  log(state, 'info', 'You took a day job to steady your finances.')
  return null
}

export function quitDayJob(state: GameState): string | null {
  if (!state.player.hasDayJob) return 'You have no day job.'
  state.player.hasDayJob = false
  state.timePlan.dayJob = 0
  log(state, 'milestone', 'You quit your day job to podcast full-time.')
  return null
}

export function dayJobIncome(state: GameState): number {
  if (!state.player.hasDayJob) return 0
  const bg = BACKGROUND_BY_ID[state.player.backgroundId]
  const base = bg?.weeklyDayJobIncome || 700
  const hours = bg?.dayJobHours || 30
  return Math.round((base * state.timePlan.dayJob) / Math.max(1, hours))
}

// ------------------------------------------------------------- Sponsors
/** Highest weekly pay a sponsor would offer for the current audience and sponsor reputation. */
export function sponsorPayCap(state: GameState, s: { weeklyPay: number; minListeners: number }): number {
  const scale = Math.sqrt(Math.max(1, state.audience.totalListeners / Math.max(1, s.minListeners)))
  return s.weeklyPay * Math.min(scale, 8) * (0.8 + state.reputation.sponsors / 250) * 1.1
}

export function generateSponsorOffers(state: GameState, rng: Rng): void {
  state.sponsorOffers = state.sponsorOffers.filter((o) => o.expiresWeek >= state.week)
  if (state.sponsorOffers.length >= 4) return
  const L = state.audience.totalListeners
  const risk = cancellationRisk(state)
  const active = new Set(state.sponsors.map((s) => SPONSOR_BY_ID[s.sponsorId]?.exclusivityCategory))
  const eligible = SPONSORS.filter((s) => s.minListeners <= L && !state.sponsors.some((c) => c.sponsorId === s.id) && !state.sponsorOffers.some((o) => o.sponsorId === s.id) && !active.has(s.exclusivityCategory))
  if (eligible.length === 0) return
  // 2.0: sponsors follow the economy and the topics you have been covering
  const econ = state.world?.economy.index ?? 0
  const recent = state.episodes.slice(-4)
  const topical = recent.length ? recent.reduce((a, e) => a + (e.topicPhase === 'breaking' ? 1.25 : e.topicPhase === 'hot' ? 1.12 : e.topicPhase === 'saturated' ? 0.92 : e.topicPhase === 'cold' ? 0.9 : 1), 0) / recent.length : 1
  const hotCats = new Set(recent.filter((e) => e.topicPhase === 'breaking' || e.topicPhase === 'hot').flatMap((e) => e.themes.map((t) => THEME_BY_ID[t]?.categoryId ?? '')))
  const p = (0.15 + state.player.skills.businessManagement / 400 + state.timePlan.business * 0.02 + state.reputation.sponsors / 400) * (1 + econ * 0.35) * topical
  if (!rng.chance(p)) return
  const s = rng.weighted(eligible, (x) => (x.categories.length === 0 || x.categories.includes(state.podcast.categoryId) ? 3 : 1) * (x.categories.some((c) => hotCats.has(c)) ? 1.8 : 1) * (1 - x.brandSafety * risk / 100))
  // pay scales with audience beyond the minimum (sublinear)
  const scale = Math.sqrt(Math.max(1, L / Math.max(1, s.minListeners)))
  const weeklyPay = Math.round(s.weeklyPay * Math.min(scale, 8) * (0.8 + state.reputation.sponsors / 250) * (0.9 + rng.next() * 0.2) * (1 + econ * 0.15) * (0.85 + topical * 0.15))
  state.sponsorOffers.push({ sponsorId: s.id, expiresWeek: state.week + 3, weeklyPay })
  log(state, 'money', `Sponsorship offer from ${s.name}: $${weeklyPay.toLocaleString()}/week.`)
}

export function acceptSponsor(state: GameState, sponsorId: string): string | null {
  const offer = state.sponsorOffers.find((o) => o.sponsorId === sponsorId)
  const s = SPONSOR_BY_ID[sponsorId]
  if (!offer || !s) return 'Offer no longer available.'
  state.sponsorOffers = state.sponsorOffers.filter((o) => o !== offer)
  state.sponsors.push({ sponsorId, startWeek: state.week, endWeek: state.week + s.durationWeeks, weeklyPay: offer.weeklyPay, readsRequired: 1, readsDone: 0, strikes: 0 })
  if (s.trustCost > 0) {
    for (const seg of state.audience.segments) seg.trust = clamp(seg.trust - s.trustCost * (0.5 + seg.controversySensitivity), 0, 100)
    addTrait(state, 'independence', -s.trustCost * 0.4)
  }
  addRep(state, 'sponsors', 2)
  log(state, 'money', `Signed ${s.name} for ${s.durationWeeks} weeks at $${offer.weeklyPay.toLocaleString()}/week.${s.trustCost > 3 ? ' Some listeners are wary of this sponsor.' : ''}`)
  return null
}

export function declineSponsor(state: GameState, sponsorId: string): void {
  state.sponsorOffers = state.sponsorOffers.filter((o) => o.sponsorId !== sponsorId)
}

export function dropSponsor(state: GameState, sponsorId: string): void {
  const c = state.sponsors.find((x) => x.sponsorId === sponsorId)
  if (!c) return
  state.sponsors = state.sponsors.filter((x) => x !== c)
  addRep(state, 'sponsors', -4)
  addTrait(state, 'commercialReliability', -3)
  log(state, 'bad', `You ended the ${SPONSOR_BY_ID[sponsorId]?.name} deal early. Other sponsors noticed.`)
}

// ------------------------------------------------------------- Weekly ledger
export function weeklyFinance(state: GameState, episodesThisWeek: number, guestFees: number, rng: Rng): void {
  const f = state.finance
  const diff = DIFFICULTY[state.config.difficulty]
  const income: Record<string, number> = {}
  const expenses: Record<string, number> = {}
  const L = state.audience.totalListeners
  const cat = CATEGORY_BY_ID[state.podcast.categoryId]
  const adMult = (state.week < (state.flags.adRateUntil as number) ? (state.flags.adRateMult as number) : 1) * ((state.flags.adMarket as number | undefined) ?? 1)
  if (episodesThisWeek > 0 && L >= 300) {
    const downloads = L * ECONOMY.downloadsPerListenerPerEpisode * episodesThisWeek
    const qualityFactor = 0.6 + state.productionQuality / 250
    income.advertising = Math.round((downloads / 1000) * ECONOMY.adRevenuePerThousandDownloads * (cat?.adValue ?? 1) * adMult * qualityFactor)
  }
  // sponsors
  let sponsorIncome = 0
  for (const c of state.sponsors) {
    c.readsDone = episodesThisWeek
    if (episodesThisWeek >= c.readsRequired) sponsorIncome += c.weeklyPay
    else {
      c.strikes++
      if (c.strikes >= 3) log(state, 'bad', `${SPONSOR_BY_ID[c.sponsorId]?.name} is frustrated by missed ad reads.`)
    }
  }
  if (sponsorIncome) income.sponsorships = sponsorIncome
  // memberships: loyal fans paying a configurable $5/month
  const members = Math.round(state.audience.segments.reduce((s, seg) => s + seg.loyal * 0.004 * (seg.trust / 100) * (0.5 + seg.incomeLevel), 0))
  state.audience.payingMembers = members
  if (members > 0 && state.flags.membershipsEnabled) income.memberships = Math.round(members * 5 / 4.33)
  const dj = dayJobIncome(state)
  if (dj) income.dayJob = dj

  expenses.living = f.livingCost
  weeklyAssets(state, rng, income, expenses)
  const upkeep = equipmentUpkeep(state)
  if (upkeep) expenses.equipment = Math.round(upkeep * diff.costs)
  if (guestFees) expenses.guestFees = guestFees
  if (f.marketingBudget) expenses.marketing = f.marketingBudget
  if (f.debt > 0) expenses.interest = Math.round((f.debt * f.loanRate) / 52)
  const businessSavings = clamp(state.timePlan.business * 0.01 + state.player.skills.financialManagement / 1000, 0, 0.12)
  for (const k of Object.keys(expenses)) if (k !== 'interest' && k !== 'guestFees' && k !== 'mortgage') expenses[k] = Math.round(expenses[k] * (1 - businessSavings))
  businessLedger(state, income, expenses)
  venturesLedger(state, income, expenses)
  businessTaxes(state, income, expenses)
  const hold = cashUpkeep(f.cash)
  if (hold) expenses.wealthUpkeep = hold
  const totalIn = Object.values(income).reduce((s, v) => s + v, 0)
  const totalOut = Object.values(expenses).reduce((s, v) => s + v, 0)
  f.cash += totalIn - totalOut
  f.totalEarned += totalIn
  f.totalSpent += totalOut
  const row = ledgerRow(state)
  for (const [k, v] of Object.entries(income)) row.income[k] = (row.income[k] ?? 0) + v
  for (const [k, v] of Object.entries(expenses)) row.expenses[k] = (row.expenses[k] ?? 0) + v
  // sponsor expiry
  for (const c of [...state.sponsors]) {
    if (state.week >= c.endWeek) {
      state.sponsors = state.sponsors.filter((x) => x !== c)
      const s = SPONSOR_BY_ID[c.sponsorId]
      if (c.strikes < 2 && rng.chance(0.5 + state.reputation.sponsors / 200 - cancellationRisk(state) / 200)) {
        // renewals pay 10% more, but never beyond the best fresh offer for today's audience (no endless compounding)
        const cap = s ? sponsorPayCap(state, s) : c.weeklyPay
        state.sponsorOffers.push({ sponsorId: c.sponsorId, expiresWeek: state.week + 3, weeklyPay: Math.round(Math.min(c.weeklyPay * 1.1, Math.max(c.weeklyPay, cap))) })
        log(state, 'money', `${s?.name} wants to renew at a higher rate.`)
        addTrait(state, 'commercialReliability', 2)
      } else log(state, 'info', `${s?.name} contract ended.`)
    }
  }
  f.creditLimit = creditLimit(state)
  // insolvency: auto-borrow, then count insolvent weeks
  if (f.cash < 0) {
    const need = -f.cash
    const avail = Math.max(0, f.creditLimit - f.debt)
    const take = Math.min(need, avail)
    if (take > 0) {
      f.debt += take
      f.cash += take
      log(state, 'bad', `Overdraft: automatically borrowed $${Math.round(take).toLocaleString()}.`)
    }
  }
  if (f.cash < 0) f.weeksInsolvent++
  else f.weeksInsolvent = Math.max(0, f.weeksInsolvent - 1)
  const ps = state.property
  const equity = ps.tenure === 'own' ? (ps.value ?? 0) - (ps.mortgage?.balance ?? 0) : ps.deposit
  lifestyleCreep(state)
  f.personalWealth = Math.round(f.cash - f.debt + equity + state.equipment.reduce((s, id) => s + resaleValue(state, id), 0))
}

setRecomputeHook(recomputeProduction)

export function lastLedgerTotals(state: GameState, weeks = 4): { revenue: number; expenses: number; profit: number } {
  const rows = state.finance.weeklyLedger.slice(-weeks)
  let revenue = 0
  let expenses = 0
  for (const r of rows) {
    revenue += Object.entries(r.income).filter(([k]) => k !== 'dayJob').reduce((s, [, v]) => s + v, 0)
    expenses += Object.values(r.expenses).reduce((s, v) => s + v, 0)
  }
  return { revenue, expenses, profit: revenue - expenses }
}

export function companyValuation(state: GameState): number {
  const { revenue, expenses } = lastLedgerTotals(state, 13)
  const annualProfit = ((revenue - expenses) / 13) * 52
  const audienceValue = state.audience.totalListeners * 2.5
  return Math.max(0, Math.round(networkValuation(state) + audienceValue + Math.max(0, annualProfit) * 4 + state.equipment.reduce((s, id) => s + (EQUIPMENT_BY_ID[id]?.cost ?? 0) * 0.4, 0) - state.finance.debt))
}

// ---- 2.0 Phase 10: late-game money (spec §21, §23) ----

/** Weekly business tax brackets on the show's profit (day job and living costs excluded). Gameplay values. */
export const TAX_BRACKETS = [
  { upTo: 1_500, rate: 0 },
  { upTo: 10_000, rate: 0.2 },
  { upTo: 100_000, rate: 0.32 },
  { upTo: Infinity, rate: 0.42 },
]

/** Cash above this costs advisers, insurance and admin to hold (simulated, not real-world rates). */
export const CASH_UPKEEP_FROM = 1_000_000
export const CASH_UPKEEP_RATE = 0.0012 // per week, about 6% a year on the part above the threshold
export function cashUpkeep(cash: number): number {
  return Math.round(Math.max(0, cash - CASH_UPKEEP_FROM) * CASH_UPKEEP_RATE)
}

export function taxOn(profit: number): number {
  let tax = 0
  let prev = 0
  for (const b of TAX_BRACKETS) {
    if (profit <= prev) break
    tax += (Math.min(profit, b.upTo) - prev) * b.rate
    prev = b.upTo
  }
  return Math.round(tax)
}

function businessTaxes(state: GameState, income: Record<string, number>, expenses: Record<string, number>): void {
  const inc = Object.entries(income).filter(([k]) => k !== 'dayJob').reduce((s, [, v]) => s + v, 0)
  const out = Object.entries(expenses).filter(([k]) => k !== 'living').reduce((s, [, v]) => s + v, 0)
  const profit = inc - out
  if (profit <= 0) return
  const tax = taxOn(profit)
  if (tax) { expenses.tax = tax; state.finance.taxPaid = (state.finance.taxPaid ?? 0) + tax }
  const share = state.finance.investorShare ?? 0
  if (share > 0) expenses.investors = Math.round((profit - tax) * share)
}

/** Living costs drift up with wealth (and back down if it goes), so a fortune costs something to keep. */
function lifestyleCreep(state: GameState): void {
  const f = state.finance
  const base = (state.flags.baseLivingCost as number | undefined) ?? f.livingCost
  state.flags.baseLivingCost = base
  const target = base + Math.max(0, f.personalWealth) * 0.0005
  f.livingCost = Math.round(f.livingCost + (target - f.livingCost) * 0.05)
}

/** Outside investors: sell a slice of future profits for cash now. */
export function investorOffer(state: GameState, pct: number): number {
  return Math.round(companyValuation(state) * pct * 0.85)
}

export function raiseInvestment(state: GameState, pct: number): string | null {
  if (![0.1, 0.2].includes(pct)) return 'Investors take 10% or 20% at a time.'
  if (state.career && state.career.stage < 3) return 'Investors only talk to major broadcasters and up.'
  const cur = state.finance.investorShare ?? 0
  if (cur + pct > 0.49) return 'You would lose control of your company.'
  const cash = investorOffer(state, pct)
  if (cash < 10_000) return 'Your company isn’t worth enough yet.'
  state.finance.investorShare = Math.round((cur + pct) * 100) / 100
  state.finance.investorRaised = (state.finance.investorRaised ?? 0) + cash
  state.finance.cash += cash
  log(state, 'money', `Investors bought ${Math.round(pct * 100)}% of future profits for ${money(cash)}.`)
  return null
}

export function buyBackCost(state: GameState): number {
  return Math.round(companyValuation(state) * (state.finance.investorShare ?? 0) * 1.15)
}

export function buyBackInvestors(state: GameState): string | null {
  const share = state.finance.investorShare ?? 0
  if (share <= 0) return 'No outside investors.'
  const cost = buyBackCost(state)
  if (state.finance.cash < cost) return `Buying them out costs ${money(cost)}.`
  state.finance.cash -= cost
  state.finance.investorShare = 0
  log(state, 'money', `Bought out your investors for ${money(cost)}.`)
  return null
}

/** Refinance debt at a better rate once a year (fee 2%), if reputation with sponsors is decent. */
export function refinanceRate(state: GameState): number {
  return clamp(0.06 + (60 - state.reputation.sponsors) / 1000 - state.player.skills.financialManagement / 2000, 0.045, 0.14)
}

export function refinance(state: GameState): string | null {
  const f = state.finance
  if (f.debt < 1000) return 'No debt worth refinancing.'
  if (state.week - (f.lastRefinanceWeek ?? -999) < 52) return 'You can refinance once a year.'
  const rate = refinanceRate(state)
  if (rate >= f.loanRate - 0.005) return 'No better rate on offer right now.'
  const fee = Math.round(f.debt * 0.02)
  if (f.cash < fee) return `The fee is ${money(fee)}.`
  f.cash -= fee
  f.loanRate = rate
  f.lastRefinanceWeek = state.week
  log(state, 'money', `Refinanced your debt at ${(rate * 100).toFixed(1)}% (fee ${money(fee)}).`)
  return null
}

function money(n: number): string { return '$' + Math.round(n).toLocaleString('en-US') }
