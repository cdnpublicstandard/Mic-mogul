import { cashFlow } from './ledger'
import { clamp, type Rng } from '../rng'
import type { BusinessState, Employee, GameState, StaffRole } from '../types'
import { FIRST, LAST } from '../content/guests'
import { audienceShock } from './audience'
import { addRep, guestById, isProtected, log, newId, politicalDistance, remember } from './util'

/**
 * Phase 5 — the business side: staff, co-host, cross-promotion, networks, merch and tours.
 * All money moves through the weekly ledger (`businessLedger`) so totals stay exact.
 * See docs/PARTNERSHIP_SYSTEM.md and docs/FINANCIAL_ENGINE.md.
 */

export const STAFF_ROLES: Record<StaffRole, { label: string; desc: string; baseSalary: number }> = {
  producer: { label: 'Producer', desc: 'Raises production quality.', baseSalary: 900 },
  editor: { label: 'Editor', desc: 'Better edits; cutting clips no longer costs you energy.', baseSalary: 700 },
  booker: { label: 'Booker', desc: 'Better odds when inviting guests.', baseSalary: 800 },
  researcher: { label: 'Researcher', desc: 'Builds research on upcoming guests every week.', baseSalary: 650 },
  social: { label: 'Social media manager', desc: 'More people hear about each episode.', baseSalary: 700 },
  sales: { label: 'Ad sales manager', desc: 'Higher advertising rates.', baseSalary: 850 },
  publicist: { label: 'Publicist', desc: 'Crises cool faster; journalists like you more.', baseSalary: 950 },
}

export function emptyBusiness(): BusinessState {
  return { staff: [], candidates: [], cohost: null, partnerships: [], network: { kind: 'none', name: '', contractUntil: 0, guarantee: 0, signedShows: [] }, networkOffer: null, merchLevel: 0, tour: null }
}

export function maxStaff(state: GameState): number {
  return Math.max(1, state.studioLevel * 2 - 1)
}

export function staffSkill(state: GameState, role: StaffRole): number {
  const e = state.business.staff.find((s) => s.role === role)
  return e ? e.skill * (0.6 + e.morale / 250) : 0
}

// ---------------------------------------------------------------- hiring

function refreshCandidates(state: GameState, rng: Rng): void {
  const roles = Object.keys(STAFF_ROLES) as StaffRole[]
  const draw = (role: StaffRole) => {
    const skill = rng.int(25, 60) + Math.min(30, Math.round(Math.log10(state.audience.totalListeners + 10) * 4))
    return { id: newId(state, 'c'), name: `${rng.pick(FIRST)} ${rng.pick(LAST)}`, role, skill: clamp(skill, 20, 95), salary: Math.round(STAFF_ROLES[role].baseSalary * (0.6 + skill / 80)), expiresWeek: state.week + 4 }
  }
  state.business.candidates = rng.shuffle([...roles]).slice(0, 4).map(draw)
}

export function hire(state: GameState, candidateId: string): string | null {
  const c = state.business.candidates.find((x) => x.id === candidateId)
  if (!c) return 'That candidate is no longer available.'
  if (state.business.staff.length >= maxStaff(state)) return `Your studio only has room for ${maxStaff(state)} staff. Upgrade it first.`
  if (state.business.staff.some((s) => s.role === c.role)) return `You already have a ${STAFF_ROLES[c.role].label.toLowerCase()}.`
  if (state.finance.cash < c.salary * 4) return 'Keep at least four weeks of their salary in the bank before hiring.'
  const e: Employee = { id: c.id, name: c.name, role: c.role, skill: c.skill, salary: c.salary, morale: 70, hiredWeek: state.week }
  state.business.staff.push(e)
  state.business.candidates = state.business.candidates.filter((x) => x !== c)
  log(state, 'info', `Hired ${e.name} as your ${STAFF_ROLES[e.role].label.toLowerCase()}.`)
  return null
}

export function fire(state: GameState, employeeId: string): string | null {
  const e = state.business.staff.find((x) => x.id === employeeId)
  if (!e) return 'No such employee.'
  const severance = e.salary * 2
  cashFlow(state, 'severance', -severance)
  state.business.staff = state.business.staff.filter((x) => x !== e)
  addRep(state, 'employees', -3)
  for (const s of state.business.staff) s.morale = clamp(s.morale - 5, 0, 100)
  log(state, 'info', `Let ${e.name} go ($${severance.toLocaleString()} severance).`)
  return null
}

export function giveRaise(state: GameState, employeeId: string): string | null {
  const e = state.business.staff.find((x) => x.id === employeeId)
  if (!e) return 'No such employee.'
  e.salary = Math.round(e.salary * 1.1)
  e.morale = clamp(e.morale + 15, 0, 100)
  return null
}

// ---------------------------------------------------------------- co-host

export function cohostEligible(state: GameState, guestId: string): string | null {
  const g = guestById(state, guestId)
  if (!g || g.id === state.endgame.legendGuestId || isProtected(g)) return 'Not available.'
  if (state.business.cohost) return 'You already have a co-host.'
  if (g.timesOnPlayerShow < 1) return 'They need to have been on your show first.'
  if ((state.relationships[g.id]?.trust ?? 0) < 40) return 'You need a stronger relationship first (trust 40+).'
  return null
}

export function inviteCohost(state: GameState, guestId: string, rng: Rng): string {
  const why = cohostEligible(state, guestId)
  if (why) return why
  const g = guestById(state, guestId)!
  const trust = state.relationships[g.id]?.trust ?? 0
  const sizeOk = Math.log10(state.audience.totalListeners + 10) * 14 >= g.fame * 0.7
  if (!sizeOk || !rng.chance(0.35 + trust / 200)) { remember(state, g.id, 'Turned down your co-host offer.', -2); return `${g.name} is flattered but says no for now.` }
  const chemistry = clamp(70 - politicalDistance(g.politics, state.player.outlook) * 30 + (g.charisma - 50) / 3 + rng.int(-10, 10), 20, 95)
  state.business.cohost = { guestId: g.id, chemistry, share: 0.15, sinceWeek: state.week }
  log(state, 'milestone', `${g.name} joins “${state.podcast.name}” as co-host.`)
  return `${g.name} said yes! They take 15% of the show's income.`
}

export function partWithCohost(state: GameState): string | null {
  const c = state.business.cohost
  if (!c) return 'You have no co-host.'
  const g = guestById(state, c.guestId)
  remember(state, c.guestId, 'You ended your co-hosting partnership.', c.chemistry > 50 ? -15 : -5)
  state.business.cohost = null
  audienceShock(state, -0.02)
  log(state, 'info', `${g?.name ?? 'Your co-host'} has left the show.`)
  return null
}

/** Applied to every interview turn's entertainment and engagement. */
export function cohostTurnBonus(state: GameState): number {
  const c = state.business.cohost
  return c ? (c.chemistry - 40) / 25 : 0
}

// ---------------------------------------------------------------- cross-promotion

export function proposeCrossPromo(state: GameState, competitorId: string, rng: Rng): string {
  const c = state.competitors.find((x) => x.id === competitorId)
  if (!c || c.status !== 'active' || c.isLegendShow) return 'Not available.'
  if (state.business.partnerships.some((p) => p.competitorId === c.id && p.untilWeek > state.week)) return 'You already have a deal with them.'
  if (state.business.partnerships.filter((p) => p.untilWeek > state.week).length >= 3) return 'You can run at most three cross-promotions at once.'
  const L = Math.max(1, state.audience.totalListeners)
  const ratio = c.listeners / L
  if (ratio > 4) return `${c.name} is much bigger and isn't interested.`
  const p = clamp(0.75 - c.aggression * 0.4 - Math.abs(Math.log10(ratio)) * 0.2 + (c.categoryId === state.podcast.categoryId ? 0.1 : 0) - Math.max(0, c.rivalry ?? 0) / 150, 0.05, 0.9)
  if (!rng.chance(p)) return `${c.name} passed on a cross-promotion.`
  state.business.partnerships.push({ competitorId: c.id, untilWeek: state.week + 8 })
  c.rivalry = clamp((c.rivalry ?? 0) - 25, -100, 100) // working together builds goodwill
  return `Deal: you and ${c.name} will promote each other for 8 weeks.`
}

// ---------------------------------------------------------------- networks

const NETWORKS = ['Northline Audio', 'Harbor Media', 'Parallax Networks', 'Bright Static']

export function acceptNetwork(state: GameState): string | null {
  const o = state.business.networkOffer
  if (!o || o.expiresWeek < state.week) return 'No offer on the table.'
  if (state.business.network.kind !== 'none') return 'You are already in a network.'
  state.business.network = { kind: 'member', name: o.name, contractUntil: state.week + 52, guarantee: o.guarantee, signedShows: [] }
  state.business.networkOffer = null
  log(state, 'milestone', `“${state.podcast.name}” joins ${o.name}.`)
  return null
}

export function leaveNetwork(state: GameState): string | null {
  const n = state.business.network
  if (n.kind !== 'member') return 'You are not in a network.'
  if (state.week < n.contractUntil) {
    const fee = n.guarantee * 8
    cashFlow(state, 'networkExitFee', -fee)
    log(state, 'money', `Left ${n.name} early: $${fee.toLocaleString()} exit fee.`)
  }
  state.business.network = { kind: 'none', name: '', contractUntil: 0, guarantee: 0, signedShows: [] }
  return null
}

export const FOUND_NETWORK = { cost: 150_000, listeners: 300_000 }

export function foundNetwork(state: GameState, name: string): string | null {
  if (state.business.network.kind === 'member') return 'Leave your current network first.'
  if (state.business.network.kind === 'owner') return 'You already own a network.'
  if (state.audience.totalListeners < FOUND_NETWORK.listeners) return `You need ${FOUND_NETWORK.listeners.toLocaleString()} listeners to launch a network.`
  if (state.finance.cash < FOUND_NETWORK.cost) return `Launching a network costs $${FOUND_NETWORK.cost.toLocaleString()}.`
  cashFlow(state, 'networkLaunch', -FOUND_NETWORK.cost)
  state.business.network = { kind: 'owner', name: name.trim().slice(0, 40) || `${state.podcast.name} Network`, contractUntil: 0, guarantee: 0, signedShows: [] }
  state.fame = clamp(state.fame + 3, 0, 100)
  log(state, 'milestone', `You launched ${state.business.network.name}.`)
  return null
}

export function signingCost(listeners: number): number {
  return Math.round(5_000 + listeners * 0.6)
}

export function signShow(state: GameState, competitorId: string, rng: Rng): string {
  const n = state.business.network
  if (n.kind !== 'owner') return 'You need your own network first.'
  const c = state.competitors.find((x) => x.id === competitorId)
  if (!c || c.status !== 'active' || c.isLegendShow) return 'Not available.'
  if (n.signedShows.includes(c.id)) return 'Already signed.'
  if (c.listeners > state.audience.totalListeners * 0.6) return `${c.name} is too big to sign.`
  const cost = signingCost(c.listeners)
  if (state.finance.cash < cost) return `Signing them costs $${cost.toLocaleString()}.`
  if (!rng.chance(clamp(0.6 - c.aggression * 0.4 + state.reputation.podcastIndustry / 250, 0.1, 0.9))) return `${c.name} decided to stay independent.`
  cashFlow(state, 'signingFees', -cost)
  n.signedShows.push(c.id)
  log(state, 'money', `${c.name} signs with ${n.name}.`)
  return `${c.name} signed for $${cost.toLocaleString()}.`
}

// ---------------------------------------------------------------- merch & tours

export const MERCH_LEVELS = [
  { cost: 0, rate: 0, label: 'No store' },
  { cost: 5_000, rate: 0.0015, label: 'Print-on-demand store' },
  { cost: 25_000, rate: 0.003, label: 'Branded store' },
  { cost: 100_000, rate: 0.0045, label: 'Full merch line' },
]

export function upgradeMerch(state: GameState): string | null {
  const next = state.business.merchLevel + 1
  if (next >= MERCH_LEVELS.length) return 'Your merch line is maxed out.'
  if (state.audience.totalListeners < next * 10_000) return `You need ${(next * 10_000).toLocaleString()} listeners first.`
  const cost = MERCH_LEVELS[next].cost
  if (state.finance.cash < cost) return `That costs $${cost.toLocaleString()}.`
  cashFlow(state, 'merchSetup', -cost)
  state.business.merchLevel = next
  log(state, 'money', `Launched: ${MERCH_LEVELS[next].label}.`)
  return null
}

export const TOUR_MIN_LISTENERS = 100_000

export function startTour(state: GameState, weeks: 4 | 8): string | null {
  if (state.business.tour) return 'You are already on tour.'
  if (state.audience.totalListeners < TOUR_MIN_LISTENERS) return `Tours need ${TOUR_MIN_LISTENERS.toLocaleString()} listeners.`
  const upfront = weeks * 12_000
  if (state.finance.cash < upfront) return `Booking venues costs $${upfront.toLocaleString()} up front.`
  cashFlow(state, 'tourBooking', -upfront)
  state.business.tour = { weeksLeft: weeks, weeks, upfront }
  log(state, 'milestone', `A ${weeks}-week live tour is booked.`)
  return null
}

// ---------------------------------------------------------------- weekly

export function weeklyBusiness(state: GameState, rng: Rng): void {
  const b = state.business
  if (state.week % 4 === 0 || b.candidates.every((c) => c.expiresWeek < state.week)) refreshCandidates(state, rng)
  // staff morale & quits
  const eps = state.episodes.filter((e) => e.week === state.week - 1).length
  for (const e of [...b.staff]) {
    let d = (65 - e.morale) * 0.05
    if (eps > 3) d -= 2
    if (state.crises.some((c) => c.status === 'active')) d -= 1
    if (state.finance.cash < 0) d -= 3
    e.morale = clamp(e.morale + d + rng.normal(), 0, 100)
    e.skill = clamp(e.skill + 0.05, 0, 100)
    if (e.morale < 25 && rng.chance(0.12)) {
      b.staff = b.staff.filter((x) => x !== e)
      addRep(state, 'employees', -4)
      log(state, 'bad', `${e.name} quit.`)
    }
  }
  if (b.staff.length) addRep(state, 'employees', (b.staff.reduce((s, e) => s + e.morale, 0) / b.staff.length - 55) / 200)
  // researcher builds prep for upcoming guests
  const res = staffSkill(state, 'researcher')
  if (res) for (const bk of state.bookings.filter((x) => x.status === 'scheduled')) state.researchBank[bk.guestId] = clamp((state.researchBank[bk.guestId] ?? 0) + res / 10, 0, 100)
  // co-host chemistry drift
  if (b.cohost) {
    const g = guestById(state, b.cohost.guestId)
    b.cohost.chemistry = clamp(b.cohost.chemistry + rng.normal() * 1.5 + (g ? (0.4 - politicalDistance(g.politics, state.publicPolitics)) : 0), 0, 100)
    if (b.cohost.chemistry < 20 && rng.chance(0.2)) {
      log(state, 'bad', `${g?.name ?? 'Your co-host'} quits after weeks of on-air friction.`)
      state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${g?.name ?? 'Co-host'} leaves “${state.podcast.name}”`, body: 'Listeners noticed the tension.', kind: 'player' })
      if (g) remember(state, g.id, 'Left your show on bad terms.', -20)
      b.cohost = null
      audienceShock(state, -0.04)
    }
  }
  // cross-promotion: listeners flow in from partners
  for (const p of b.partnerships) {
    if (p.untilWeek <= state.week) continue
    const c = state.competitors.find((x) => x.id === p.competitorId)
    if (!c || state.audience.totalListeners <= 0) continue
    const flow = (c.listeners * 0.0008 * (c.categoryId === state.podcast.categoryId ? 1.5 : 1)) / state.audience.totalListeners
    audienceShock(state, Math.min(0.008, flow))
  }
  b.partnerships = b.partnerships.filter((p) => p.untilWeek > state.week - 26)
  // network offers
  if (b.network.kind === 'none' && !b.networkOffer && state.audience.totalListeners >= 50_000 && rng.chance(0.04)) {
    b.networkOffer = { name: rng.pick(NETWORKS), guarantee: Math.round(state.audience.totalListeners * 0.015), expiresWeek: state.week + 4 }
    log(state, 'money', `${b.networkOffer.name} wants to sign your show.`)
  }
  if (b.networkOffer && b.networkOffer.expiresWeek < state.week) b.networkOffer = null
  // tour
  if (b.tour) {
    state.player.energy = clamp(state.player.energy - 8, 0, 100)
    state.player.stress = clamp(state.player.stress + 3, 0, 100)
    state.fame = clamp(state.fame + 0.5, 0, 100)
    for (const seg of state.audience.segments) seg.trust = clamp(seg.trust + 0.5, 0, 100)
  }
  // publicist cools crises
  const pub = staffSkill(state, 'publicist')
  if (pub) {
    for (const c of state.crises) if (c.status === 'active') c.severity = clamp(c.severity - pub / 40, 0, 100)
    addRep(state, 'journalists', pub / 400)
  }
}

/** Adds this week's business lines to the ledger (called inside weeklyFinance before totals). */
export function businessLedger(state: GameState, income: Record<string, number>, expenses: Record<string, number>): void {
  const b = state.business
  const salaries = b.staff.reduce((s, e) => s + e.salary, 0)
  if (salaries) expenses.salaries = salaries
  const sales = staffSkill(state, 'sales')
  if (sales && income.advertising) income.advertising = Math.round(income.advertising * (1 + sales / 400))
  // merch
  if (b.merchLevel > 0) {
    const loyal = state.audience.segments.reduce((s, seg) => s + seg.loyal * (seg.trust / 100), 0)
    const gross = loyal * MERCH_LEVELS[b.merchLevel].rate * 25
    income.merch = Math.round(gross)
    expenses.merchCosts = Math.round(gross * 0.45)
  }
  // tour
  if (b.tour) {
    const loyal = state.audience.segments.reduce((s, seg) => s + seg.loyal, 0)
    income.liveShows = Math.round(Math.min(loyal * 0.004, 12_000) * 35)
    expenses.touring = 6_000
    b.tour.weeksLeft--
    if (b.tour.weeksLeft <= 0) { log(state, 'milestone', 'Your live tour wrapped.'); state.flags.toursCompleted = ((state.flags.toursCompleted as number) ?? 0) + 1; b.tour = null }
  }
  // network
  const n = b.network
  if (n.kind === 'member') {
    const shareable = (income.advertising ?? 0) + (income.sponsorships ?? 0)
    if (shareable) expenses.networkShare = Math.round(shareable * 0.3)
    income.networkGuarantee = n.guarantee
  } else if (n.kind === 'owner' && n.signedShows.length) {
    const rev = n.signedShows.reduce((s, id) => s + (state.competitors.find((c) => c.id === id && c.status === 'active')?.listeners ?? 0) * 0.004, 0)
    if (rev) income.networkShows = Math.round(rev)
    expenses.networkOps = 2_000 + n.signedShows.length * 300
  }
  // co-host share
  if (b.cohost) {
    const total = Object.entries(income).filter(([k]) => k !== 'dayJob').reduce((s, [, v]) => s + v, 0)
    if (total > 0) expenses.cohostShare = Math.round(total * b.cohost.share)
  }
}

/** Extra cold reach multiplier from staff and networks (used by the audience engine). */
export function reachMultiplier(state: GameState): number {
  let m = 1 + staffSkill(state, 'social') / 600
  if (state.business.network.kind === 'member') m *= 1.1
  if (state.business.network.kind === 'owner') m *= 1 + Math.min(0.3, state.business.network.signedShows.length * 0.04)
  return m
}

export function networkValuation(state: GameState): number {
  const n = state.business.network
  if (n.kind !== 'owner') return 0
  return n.signedShows.reduce((s, id) => s + (state.competitors.find((c) => c.id === id)?.listeners ?? 0) * 1.5, 0)
}

