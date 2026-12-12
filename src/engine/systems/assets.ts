import { cashFlow } from './ledger'
import { addRep, log } from './util'
import { clamp, type Rng } from '../rng'
import type { EquipmentItem, GameState, GearMeta, PropertyState } from '../types'
import { EQUIPMENT, EQUIPMENT_BY_ID, STUDIO_LEVELS } from '../content/economy'
import { DEFAULT_LISTING, DEPOSIT_WEEKS, DOWN_PAYMENT, LEASE_BREAK_WEEKS, LEASE_DISCOUNT, LEASE_WEEKS, MORTGAGE_RATE, MORTGAGE_YEARS, PROPERTY_BY_ID, SELL_COST, SUBLET_SHARE, type PropertyListing } from '../content/property'
import { PERK_BY_ID } from '../content/perks'
import { DIFFICULTY } from '../config'
import { bidReserved } from './bidding'

/**
 * 2.0 Phase 7: equipment condition and attributes, the property market, perks, and
 * reserved cash. See docs/FINANCIAL_ENGINE.md ("Assets, property and commitments").
 */

// ---------- equipment ----------

export type GearAttribute = 'audio' | 'video' | 'comfort' | 'reliability' | 'speed' | 'research' | 'viral' | 'remote' | 'livestream' | 'security'
export const GEAR_ATTRIBUTES: GearAttribute[] = ['audio', 'video', 'comfort', 'reliability', 'speed', 'research', 'viral', 'remote', 'livestream', 'security']
export const ATTRIBUTE_LABEL: Record<GearAttribute, string> = {
  audio: 'Audio quality', video: 'Video quality', comfort: 'Guest comfort', reliability: 'Technical reliability', speed: 'Production speed',
  research: 'Research efficiency', viral: 'Clip potential', remote: 'Remote guests', livestream: 'Livestreaming', security: 'Security & privacy',
}

/** What each kind of gear contributes to. */
export const KIND_ATTR: Record<EquipmentItem['kind'], Partial<Record<GearAttribute, number>>> = {
  microphone: { audio: 1 },
  interface: { audio: 0.6, reliability: 0.5 },
  acoustics: { audio: 0.5, comfort: 0.2 },
  camera: { video: 1, viral: 0.6 },
  lighting: { video: 0.5, viral: 0.3 },
  computer: { speed: 0.7, reliability: 0.5 },
  software: { speed: 0.8, research: 0.4 },
  furniture: { comfort: 1 },
  remote: { remote: 1 },
  broadcast: { livestream: 1, viral: 0.3 },
  facility: { comfort: 0.6, security: 0.8, speed: 0.3 },
}
/** What a kind of gear improves, in words (strongest first). */
export function itemAdds(kind: string): string {
  const w = KIND_ATTR[kind as EquipmentItem['kind']] ?? {}
  return Object.entries(w).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)).map(([k]) => ATTRIBUTE_LABEL[k as GearAttribute].toLowerCase()).join(', ')
}
const KIND_MAX: Record<string, number> = {}
for (const e of EQUIPMENT) KIND_MAX[e.kind] = Math.max(KIND_MAX[e.kind] ?? 1, e.quality)

/** Condition multiplier: worn gear performs a little worse. */
export const conditionFactor = (c: number) => 0.7 + 0.3 * clamp(c, 0, 100) / 100

function meta(state: GameState, id: string): GearMeta {
  return state.gear[id] ?? { bought: 0, condition: 85 }
}

/** Per-kind score: the best item counts fully, the second 20%, the rest nothing (no stacking). */
export function kindScores(state: GameState): Record<string, number> {
  const byKind: Record<string, number[]> = {}
  for (const id of state.equipment) {
    const e = EQUIPMENT_BY_ID[id]
    if (!e) continue
    ;(byKind[e.kind] ??= []).push((e.quality / KIND_MAX[e.kind]) * 100 * conditionFactor(meta(state, id).condition))
  }
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries(byKind)) {
    v.sort((a, b) => b - a)
    out[k] = Math.min(100, v[0] + (v[1] ?? 0) * 0.2)
  }
  return out
}

/** The studio's attributes, 0..100, from gear, property and perks. */
export function studioAttributes(state: GameState): Record<GearAttribute, number> {
  const ks = kindScores(state)
  const a = Object.fromEntries(GEAR_ATTRIBUTES.map((k) => [k, 0])) as Record<GearAttribute, number>
  const weight = Object.fromEntries(GEAR_ATTRIBUTES.map((k) => [k, 0])) as Record<GearAttribute, number>
  for (const [kind, w] of Object.entries(KIND_ATTR)) for (const [attr, f] of Object.entries(w)) {
    a[attr as GearAttribute] += (ks[kind] ?? 0) * f
    weight[attr as GearAttribute] += f
  }
  for (const k of GEAR_ATTRIBUTES) a[k] = weight[k] ? a[k] / weight[k] : 0
  const p = listing(state)
  a.comfort = a.comfort * 0.5 + p.comfort * 0.5 + (state.perks.includes('catering') ? 15 : 0) + (state.perks.includes('vip') ? 25 : 0)
  a.audio = a.audio * 0.8 + p.sound * 0.2
  a.security = Math.max(a.security, p.privacy * 0.8) + (state.perks.includes('security') ? 20 : 0)
  for (const k of GEAR_ATTRIBUTES) a[k] = Math.round(clamp(a[k], 0, 100))
  return a
}

export const LEASE_FACTOR = 1 / 40 // weekly lease = 2.5% of the price
export const USED_PRICE = 0.6
export const USED_CONDITION = 55

export function leasePayment(e: EquipmentItem): number {
  return Math.max(5, Math.round(e.cost * LEASE_FACTOR))
}

/** What an owned item would sell for now: age, condition and used status all count. */
export function resaleValue(state: GameState, id: string): number {
  const e = EQUIPMENT_BY_ID[id]
  const m = meta(state, id)
  if (!e || m.lease) return 0
  const years = Math.max(0, state.week - m.bought) / 52
  return Math.round(e.cost * 0.6 * (0.4 + 0.6 * m.condition / 100) * Math.max(0.3, 1 - years * 0.15) * (m.used ? 0.8 : 1))
}

export function repairCost(state: GameState, id: string): number {
  const e = EQUIPMENT_BY_ID[id]
  const m = meta(state, id)
  if (!e || m.condition >= 95) return 0
  return Math.max(10, Math.round(e.cost * 0.004 * (100 - m.condition)))
}

// ---------- property ----------

export function listing(state: GameState): PropertyListing {
  return PROPERTY_BY_ID[state.property?.id] ?? PROPERTY_BY_ID[DEFAULT_LISTING[state.studioLevel] ?? 'bedroom']
}

export function leaseRent(p: PropertyListing): number {
  return Math.round(p.rent * LEASE_DISCOUNT)
}

export function mortgageWeekly(principal: number): number {
  const r = MORTGAGE_RATE / 52
  const n = MORTGAGE_YEARS * 52
  return Math.round((principal * r) / (1 - Math.pow(1 + r, -n)))
}

export type Tenure = PropertyState['tenure']

/** Up-front cash needed to move into a listing on given terms (excluding what the old place gives back). */
export function moveCost(state: GameState, p: PropertyListing, tenure: Tenure): number {
  const fit = state.property.fitted.includes(p.id) ? 0 : p.fitOut
  if (tenure === 'home') return fit
  if (tenure === 'rent') return fit + p.rent * DEPOSIT_WEEKS
  if (tenure === 'lease') return fit + leaseRent(p) * DEPOSIT_WEEKS
  return fit + Math.round(p.price * DOWN_PAYMENT)
}

/** Cash released (or owed, if negative) by leaving the current property. */
export function leaveValue(state: GameState): number {
  const ps = state.property
  const p = listing(state)
  let v = ps.deposit
  if (ps.tenure === 'lease' && (ps.leaseEnd ?? 0) > state.week) v -= leaseRent(p) * LEASE_BREAK_WEEKS
  if (ps.tenure === 'own') v += Math.round((ps.value ?? p.price) * (1 - SELL_COST)) - (ps.mortgage?.balance ?? 0)
  return v
}

export function tenuresFor(p: PropertyListing): Tenure[] {
  if (p.rent === 0) return ['home']
  return p.price > 0 ? ['rent', 'lease', 'own'] : ['rent', 'lease']
}

export function moveProperty(state: GameState, id: string, tenure: Tenure): string | null {
  const p = PROPERTY_BY_ID[id]
  if (!p) return 'Unknown property.'
  if (!tenuresFor(p).includes(tenure)) return 'That arrangement is not offered for this property.'
  if (state.property.id === id && state.property.tenure === tenure) return 'You are already there on those terms.'
  if (state.audience.totalListeners < p.minListeners) return `Needs ${p.minListeners.toLocaleString()} listeners to justify.`
  const cost = moveCost(state, p, tenure)
  const back = state.property.id === id ? 0 : leaveValue(state)
  if (availableCash(state) + Math.max(0, back) < cost + Math.max(0, -back)) return 'Not enough available cash (money already promised elsewhere is held back).'
  // leave the old place
  if (state.property.id !== id || state.property.tenure !== tenure) {
    if (back) cashFlow(state, back > 0 ? 'propertyReleased' : 'leaseBreak', back)
  }
  const fit = state.property.fitted.includes(p.id) ? 0 : p.fitOut
  if (fit) cashFlow(state, 'studioFitOut', -fit)
  const next: PropertyState = { id, tenure, since: state.week, deposit: 0, fitted: [...new Set([...state.property.fitted, id])] }
  if (tenure === 'rent' || tenure === 'lease') {
    next.deposit = (tenure === 'rent' ? p.rent : leaseRent(p)) * DEPOSIT_WEEKS
    cashFlow(state, 'propertyDeposit', -next.deposit)
    if (tenure === 'lease') next.leaseEnd = state.week + LEASE_WEEKS
  }
  if (tenure === 'own') {
    const down = Math.round(p.price * DOWN_PAYMENT)
    cashFlow(state, 'propertyPurchase', -down)
    const principal = p.price - down
    next.mortgage = { balance: principal, weekly: mortgageWeekly(principal) }
    next.value = p.price
  }
  state.property = next
  const before = state.studioLevel
  state.studioLevel = p.level
  recomputeProductionHook(state)
  if (p.level > before) addRep(state, 'podcastIndustry', 2)
  log(state, p.level > before ? 'milestone' : 'money', `Moved into ${p.name} (${tenureLabel(tenure)}).`)
  return null
}

export const tenureLabel = (t: Tenure) => (t === 'home' ? 'at home' : t === 'rent' ? 'rented month to month' : t === 'lease' ? `${LEASE_WEEKS}-week lease` : 'owned')

export function toggleSublet(state: GameState): string | null {
  const ps = state.property
  if (ps.tenure === 'home' || ps.tenure === 'rent') return 'You can only sublet a leased or owned studio.'
  if (listing(state).capacity < 2) return 'You need at least two rooms to sublet one.'
  ps.sublet = !ps.sublet
  log(state, 'money', ps.sublet ? 'You now rent spare studio time to other podcasters.' : 'You stopped subletting.')
  return null
}

/** Weekly running costs of where you record. */
export function propertyCosts(state: GameState): Record<string, number> {
  const ps = state.property
  const p = listing(state)
  const out: Record<string, number> = {}
  if (p.utilities) out.utilities = p.utilities
  if (ps.tenure === 'rent') out.rent = p.rent
  if (ps.tenure === 'lease') out.rent = leaseRent(p)
  if (ps.tenure === 'own') {
    out.maintenance = p.maintenance
    if (ps.mortgage && ps.mortgage.balance > 0) out.mortgage = Math.min(ps.mortgage.weekly, Math.round(ps.mortgage.balance * (1 + MORTGAGE_RATE / 52)))
  }
  return out
}

export function subletIncome(state: GameState): number {
  const ps = state.property
  if (!ps.sublet || ps.tenure === 'home' || ps.tenure === 'rent') return 0
  return Math.round(listing(state).rent * SUBLET_SHARE)
}

// ---------- perks ----------

export function togglePerk(state: GameState, id: string): string | null {
  const p = PERK_BY_ID[id]
  if (!p) return 'Unknown service.'
  if (state.perks.includes(id)) {
    state.perks = state.perks.filter((x) => x !== id)
    log(state, 'money', `Cancelled ${p.name}.`)
    return null
  }
  if (state.audience.totalListeners < p.minListeners) return `Available from ${p.minListeners.toLocaleString()} listeners.`
  if (availableCash(state) < p.weekly * 4) return 'Keep at least four weeks of the fee available before signing up.'
  state.perks.push(id)
  log(state, 'money', `Signed up for ${p.name} ($${p.weekly}/week).`)
  return null
}

export function perkCosts(state: GameState): number {
  return state.perks.reduce((s, id) => s + (PERK_BY_ID[id]?.weekly ?? 0), 0)
}

// ---------- reserved cash and commitments ----------

export interface Commitment { label: string; amount: number; when: string; reserved: boolean }

/** Money already promised: guest fees for booked recordings and this week's unpaid recordings. */
export function reservedCash(state: GameState): number {
  return state.bookings.filter((b) => b.status === 'scheduled').reduce((s, b) => s + b.feePaid, 0) + ((state.flags.weekGuestFees as number) ?? 0) + bidReserved(state)
}

/** Cash you can spend without breaking a promise. */
export function availableCash(state: GameState): number {
  return state.finance.cash - reservedCash(state)
}

/** Everything due in the next four weeks, for the finance dashboard. */
export function commitments(state: GameState): Commitment[] {
  const out: Commitment[] = []
  for (const b of state.bookings) if (b.status === 'scheduled' && b.feePaid > 0) out.push({ label: `Guest fee (${state.guests.find((g) => g.id === b.guestId)?.name ?? 'guest'})`, amount: b.feePaid, when: `week ${b.week % 52 + 1}`, reserved: true })
  for (const w of state.bids ?? []) if (w.status === 'open' && w.player && w.player.fee > 0) out.push({ label: `Offer on the table (${state.guests.find((g) => g.id === w.guestId)?.name ?? 'guest'})`, amount: w.player.fee, when: 'until they decide', reserved: true })
  const wk = (state.flags.weekGuestFees as number) ?? 0
  if (wk) out.push({ label: 'Guest fees for this week’s recordings', amount: wk, when: 'this week', reserved: true })
  const diff = DIFFICULTY[state.config.difficulty]
  for (const [k, v] of Object.entries(propertyCosts(state))) out.push({ label: k === 'rent' ? 'Studio rent' : k === 'mortgage' ? 'Mortgage' : k === 'maintenance' ? 'Property maintenance' : 'Utilities', amount: Math.round(v * diff.costs) * 4, when: 'next 4 weeks', reserved: false })
  const leases = Object.values(state.gear).reduce((s, m) => s + (m.lease ?? 0), 0)
  if (leases) out.push({ label: 'Equipment leases', amount: leases * 4, when: 'next 4 weeks', reserved: false })
  const perks = perkCosts(state)
  if (perks) out.push({ label: 'Services and perks', amount: perks * 4, when: 'next 4 weeks', reserved: false })
  const wages = state.business.staff.reduce((s, e) => s + e.salary, 0)
  if (wages) out.push({ label: 'Staff wages', amount: wages * 4, when: 'next 4 weeks', reserved: false })
  if (state.finance.debt > 0) out.push({ label: 'Loan interest', amount: Math.round((state.finance.debt * state.finance.loanRate) / 52) * 4, when: 'next 4 weeks', reserved: false })
  out.push({ label: 'Living costs', amount: state.finance.livingCost * 4, when: 'next 4 weeks', reserved: false })
  return out
}

// ---------- weekly ----------

/**
 * Weekly asset costs, wear and failures. Adds to the week's income/expense maps
 * (weeklyFinance applies them). Uses the rng only for failures and property values.
 */
export function weeklyAssets(state: GameState, rng: Rng, income: Record<string, number>, expenses: Record<string, number>): void {
  const diff = DIFFICULTY[state.config.difficulty]
  for (const [k, v] of Object.entries(propertyCosts(state))) {
    const key = k === 'mortgage' ? 'mortgage' : k === 'maintenance' ? 'maintenance' : k
    expenses[key] = (expenses[key] ?? 0) + Math.round(v * (k === 'mortgage' ? 1 : diff.costs))
  }
  const ps = state.property
  if (ps.tenure === 'own' && ps.mortgage && ps.mortgage.balance > 0) {
    const paid = Math.min(ps.mortgage.weekly, Math.round(ps.mortgage.balance * (1 + MORTGAGE_RATE / 52)))
    ps.mortgage.balance = Math.max(0, Math.round(ps.mortgage.balance * (1 + MORTGAGE_RATE / 52)) - paid)
  }
  if (ps.tenure === 'own' && ps.value) ps.value = Math.round(ps.value * (1 + (rng.normal() * 0.004 + 0.0006)))
  if (ps.tenure === 'lease' && ps.leaseEnd !== undefined && state.week >= ps.leaseEnd) {
    ps.leaseEnd = state.week + LEASE_WEEKS
    log(state, 'money', `Your lease on ${listing(state).name} renewed for another year.`)
  }
  const sub = subletIncome(state)
  if (sub) income.sublet = (income.sublet ?? 0) + sub
  const perks = perkCosts(state)
  if (perks) expenses.services = (expenses.services ?? 0) + Math.round(perks * diff.costs)
  if (state.perks.includes('conference')) addRep(state, 'podcastIndustry', 0.3)
  // gear: leases, wear, failures
  for (const id of state.equipment) {
    const e = EQUIPMENT_BY_ID[id]
    if (!e) continue
    const m = (state.gear[id] ??= { bought: state.week, condition: 85 })
    if (m.lease) expenses.leases = (expenses.leases ?? 0) + m.lease
    if (e.cost <= 0) continue
    m.condition = clamp(m.condition - (m.used ? 0.3 : 0.15), 0, 100)
    if (rng.chance((1 - e.reliability) * 0.02 * (1.5 - m.condition / 100))) {
      const insured = state.perks.includes('insurance') || !!m.lease
      const repair = insured ? 50 : Math.round(e.cost * 0.25)
      expenses.repairs = (expenses.repairs ?? 0) + repair
      m.condition = Math.max(m.condition, 75)
      log(state, 'bad', `Your ${e.name} broke. Repairs cost $${repair.toLocaleString()}${insured ? ' (covered, you paid the excess)' : ''}.`)
    }
  }
}

// set by finance.ts to avoid an import cycle
let recomputeProductionHook: (s: GameState) => void = () => {}
export function setRecomputeHook(f: (s: GameState) => void): void { recomputeProductionHook = f }

/** Highest-level default listing a bot or older code path would move to next. */
export function nextStudioListing(state: GameState): PropertyListing | undefined {
  const id = DEFAULT_LISTING[state.studioLevel + 1]
  return id ? PROPERTY_BY_ID[id] : undefined
}

export { STUDIO_LEVELS }
