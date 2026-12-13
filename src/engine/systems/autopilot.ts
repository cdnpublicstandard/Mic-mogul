/**
 * Quick mode's "team": sensible, deterministic defaults for the management work an
 * In-depth player does by hand (weekly plan, training, crises, sponsors, gear, debt...).
 * It never books, records, publishes or approaches the Legend: those stay with the player.
 * Batch-simulation bots never call this, so balance numbers are unaffected.
 */
import { pitchWorthTaking } from './market'
import type { GameState, Guest, Skill, TimeAllocation } from '../types'
import type { InvitationInput } from './booking'
import type { PublishOptions } from './episodes'
import type { CrisisResponseId } from './crisis'
import { applyMut } from '../engine'
import { Rng, clamp, hashSeed } from '../rng'
import { BACKGROUND_BY_ID } from '../content/backgrounds'
import { EQUIPMENT, SPONSOR_BY_ID } from '../content/economy'
import { defaultTimePlan } from './newGame'
import { validatePlan } from './personal'
import { lastLedgerTotals, upgradeStudioCost } from './finance'
import { availableCash, nextStudioListing, repairCost } from './assets'
import { bookingFactors, suggestedGuests } from './booking'
import { settlementCost } from './press'
import { recordingCapacity } from './episodes'
import { MERCH_LEVELS, maxStaff } from './business'
import { conductInterview } from '../sim/bot'
import { socialChores } from '../sim/socialBot'
import { businessChores } from '../sim/ventureBot'
import { newsTarget } from './newsroom'
import { targetFor } from '../content/careerTargets'
import { careerStage } from './stages'
import { compliantOptions, mustHold } from './contracts'
import { episodesThisWeek } from './episodes'
import { upcomingBookings } from './booking'
import type { Delegation } from '../types'

/** Recommended packaging used by Quick mode's one-tap publish. */
export const QUICK_PUBLISH: PublishOptions = { title: '', editLevel: 'tight', headlineStyle: 'curious', clips: 2, cutControversy: false }

/** A plan that keeps energy healthy: two episodes a week once the show is your job, one with a day job. */
export function quickPlan(state: GameState): TimeAllocation {
  const dj = state.player.hasDayJob ? Math.max(10, BACKGROUND_BY_ID[state.player.backgroundId]?.dayJobHours ?? 10) : 0
  const tired = state.player.energy < 35 || state.player.burnout > 50 || state.player.stress > 70
  const tries = tired || state.player.hasDayJob ? [1] : [2, 1]
  for (const eps of tries) {
    const p = defaultTimePlan(dj, state.config.weeklyHours, eps)
    if (tired) {
      const spare = state.config.weeklyHours - Object.values(p).reduce((s, v) => s + v, 0)
      p.rest += Math.max(0, spare)
    }
    if (!validatePlan(state, p)) return p
  }
  return defaultTimePlan(dj, state.config.weeklyHours, 1)
}

/** Default invitation: topics you both like, their usual fee if you can comfortably pay it. */
export function quickInviteInput(state: GameState, guest: Guest): InvitationInput {
  const shared = guest.interests.filter((t) => state.player.interests.includes(t))
  const themes = [...shared, ...guest.interests.filter((t) => !shared.includes(t))].slice(0, 2)
  const fee = guest.appearanceCost && state.finance.cash - guest.appearanceCost >= 1_000 ? guest.appearanceCost : 0
  // first week (1–8 ahead) with a free recording slot, so guests don't pile up and cancel
  const perWeek = Math.max(1, recordingCapacity(state))
  let weeksOut = 8
  for (let w = 1; w <= 8; w++) if (state.bookings.filter((b) => b.status === 'scheduled' && b.week === state.week + w).length < perWeek) { weeksOut = w; break }
  return { guestId: guest.id, themes, fee, weeksOut }
}

/** Rough odds from the factors a player can already see (hidden preferences and luck still apply). */
export function inviteOdds(state: GameState, guest: Guest): 'likely' | 'maybe' | 'longShot' {
  const input = quickInviteInput(state, guest)
  const visible = bookingFactors(state, guest, input).filter((f) => f.visible).reduce((s, f) => s + f.impact, 0)
  return visible >= 16 ? 'likely' : visible >= 4 ? 'maybe' : 'longShot'
}

/** Guests worth inviting now: reachable, not recently asked, the Legend's circle and friends first. */
export function recommendedGuests(state: GameState, n = 6): Guest[] {
  return suggestedGuests(state, 14)
    .filter((g) => { const r = state.relationships[g.id]; return r?.lastInviteWeek == null || state.week - r.lastInviteWeek >= 8 })
    .sort((a, b) => Number(b.isLegendCircle) - Number(a.isLegendCircle) || (state.relationships[b.id]?.trust ?? 0) - (state.relationships[a.id]?.trust ?? 0))
    .slice(0, n)
}

const TRAIN: Skill[] = ['interviewing', 'research', 'charisma', 'humour', 'listening', 'networking', 'marketing']

/** Runs the weekly management chores. Returns short notes on what was done. */
export function runAutopilot(state: GameState): string[] {
  const notes: string[] = []
  if (state.status !== 'active') return notes
  const did = (r: { ok: boolean }, text: string) => { if (r.ok) notes.push(text) }
  const r4 = lastLedgerTotals(state, 4)

  // day job: quit once the show pays the bills, take one back if broke
  if (state.player.hasDayJob && state.week > 8 && (r4.profit > state.finance.livingCost * 2 || state.finance.cash > 40_000)) did(applyMut(state, { type: 'quitDayJob' }), 'Quit the day job: the show pays the bills now')
  if (!state.player.hasDayJob && state.finance.cash < 500 && r4.profit < 0) did(applyMut(state, { type: 'findDayJob' }), 'Took a day job to stay afloat')

  const plan = quickPlan(state)
  if (JSON.stringify(plan) !== JSON.stringify(state.timePlan)) applyMut(state, { type: 'setPlan', plan })
  const tgt = targetFor(state)
  const weakest = tgt && state.player.skills[tgt.skill] < tgt.skillMin + 3 ? tgt.skill : [...TRAIN].sort((a, b) => state.player.skills[a] - state.player.skills[b])[0]
  if (state.flags.trainingFocus !== weakest) applyMut(state, { type: 'setTrainingFocus', skill: weakest })
  if (!state.flags.membershipsEnabled && state.audience.totalListeners > 2_000) did(applyMut(state, { type: 'toggleMemberships' }), 'Opened paid memberships')

  // crises: correct, investigate, then answer according to what the facts show
  for (const c of state.crises.filter((x) => x.status === 'active')) {
    const seq: CrisisResponseId[] = c.kind === 'episode' ? ['correction', 'investigate'] : ['investigate']
    if (c.truthKnown) seq.push(c.truth === 'verified' ? 'apologize' : c.truth === 'disputed' ? 'dispute' : 'evidence')
    for (const resp of seq) if (!c.responses.includes(resp) && state.finance.cash > 600) did(applyMut(state, { type: 'crisisResponse', crisisId: c.id, response: resp }), `Handled “${c.title}”`)
  }
  for (const l of state.lawsuits) if (l.status === 'active' && l.againstPlayer && l.merit > 0.5 && state.finance.cash > settlementCost(l) * 1.5) did(applyMut(state, { type: 'settleLawsuit', id: l.id }), 'Settled a lawsuit')
  if (state.flags.pendingTip) did(applyMut(state, { type: 'tip', choice: state.finance.cash > 1_000 ? 'investigate' : 'pass' }), state.finance.cash > 1_000 ? 'Checked out a news tip' : 'Passed on a news tip')

  // the booking market: fill gaps with pitches, make peace with rivals who call you out
  for (const p of [...(state.market?.pitches ?? [])]) if (pitchWorthTaking(state, p)) did(applyMut(state, { type: 'acceptPitch', pitchId: p.id }), `Said yes to ${state.guests.find((g) => g.id === p.guestId)?.name ?? 'a guest'}'s pitch`)
  if (state.market?.feud) did(applyMut(state, { type: 'feudResponse', response: 'truce' }), 'Offered a truce to a rival show')
  // the newsroom: keep an eye on the biggest story in your field
  const story = newsTarget(state, state.player.interests)
  if (story && !story.followed) did(applyMut(state, { type: 'followStory', storyId: story.id, follow: true }), `Started following “${story.title}”`)

  // sponsors: take the ones that don't cost much listener trust
  for (const o of [...state.sponsorOffers]) {
    const s = SPONSOR_BY_ID[o.sponsorId]
    if (!s) continue
    if (s.trustCost <= 4 && state.sponsors.length < 4) did(applyMut(state, { type: 'acceptSponsor', sponsorId: o.sponsorId }), `Signed sponsor ${s.name}`)
    else applyMut(state, { type: 'declineSponsor', sponsorId: o.sponsorId })
  }

  // team and merch once the show clearly pays for them
  const b = state.business
  const profitWk = r4.profit / 4
  if (b.staff.length < maxStaff(state) && profitWk > 1_500 && state.finance.cash > 20_000) {
    const order = ['producer', 'editor', 'booker', 'researcher', 'social', 'sales', 'publicist']
    const want = order.find((role) => !b.staff.some((e) => e.role === role))
    const c = b.candidates.filter((x) => x.role === want).sort((x, y) => y.skill - x.skill)[0]
    if (c) did(applyMut(state, { type: 'hire', candidateId: c.id }), `Hired a ${c.role}`)
  }
  for (const e of [...b.staff]) if (e.morale < 35 && profitWk > e.salary) did(applyMut(state, { type: 'raise', employeeId: e.id }), 'Gave a raise to keep the team happy')
  if (profitWk < -2_000 && b.staff.length) did(applyMut(state, { type: 'fire', employeeId: b.staff[b.staff.length - 1].id }), 'Let a staff member go to cut costs')
  const nm = b.merchLevel + 1
  if (nm < MERCH_LEVELS.length && state.audience.totalListeners >= nm * 10_000 && state.finance.cash > MERCH_LEVELS[nm].cost * 3) did(applyMut(state, { type: 'upgradeMerch' }), 'Expanded the merch line')
  if (b.networkOffer) applyMut(state, { type: 'declineNetwork' })

  // gear and studio
  for (const k of new Set(EQUIPMENT.map((e) => e.kind))) {
    const best = Math.max(0, ...state.equipment.map((id) => EQUIPMENT.find((e) => e.id === id)).filter((e) => e && e.kind === k).map((e) => e!.quality))
    const next = EQUIPMENT.filter((e) => e.kind === k && e.quality > best && e.minStudio <= state.studioLevel).sort((a, c) => a.cost - c.cost)[0]
    if (next && next.cost < state.finance.cash * 0.2 && state.finance.debt === 0) did(applyMut(state, { type: 'buyEquipment', id: next.id }), `Bought ${next.name}`)
  }
  const ns = nextStudioListing(state)
  if (ns && state.finance.cash > upgradeStudioCost(state) * 3 && state.audience.totalListeners >= ns.minListeners && r4.profit > ns.rent * 8) did(applyMut(state, { type: 'upgradeStudio' }), 'Moved into a bigger studio')
  // bidding wars: answer what the guest's team asks for, if it is affordable
  for (const w of state.bids) {
    if (w.status !== 'open' || !w.player || !w.request) continue
    const gw = state.guests.find((x) => x.id === w.guestId)
    if (!gw) continue
    if (w.request === 'fee') {
      const fee = Math.round(Math.max(w.player.fee * 1.3, gw.appearanceCost))
      if (fee - w.player.fee < availableCash(state) * 0.25) did(applyMut(state, { type: 'improveBid', bidId: w.id, fee }), `Raised the offer for ${gw.name}`)
    } else did(applyMut(state, { type: 'improveBid', bidId: w.id, travel: true }), `Offered to travel to ${gw.name}`)
  }
  if (state.poach) {
    const e = state.business.staff.find((x) => x.id === state.poach!.employeeId)
    applyMut(state, { type: 'poachResponse', match: !!e && r4.profit / 4 > (state.poach.salary - e.salary) * 6 })
  }
  socialChores(state, 'balanced', notes)
  businessChores(state, 'cautious', notes)
  for (const id of state.equipment) if ((state.gear[id]?.condition ?? 100) < 50 && repairCost(state, id) < state.finance.cash * 0.1) did(applyMut(state, { type: 'repairGear', id }), 'Serviced worn gear')
  if (state.finance.debt > 0 && state.finance.cash > 5_000) did(applyMut(state, { type: 'repay', amount: state.finance.cash - 3_000 }), 'Paid down debt')
  state.finance.marketingBudget = clamp(Math.round((Math.max(0, r4.profit) / 4) * 0.15), 0, 50_000)
  return notes
}

/** Let the autopilot host the rest of the open recording (Quick mode). Deterministic per booking. */
export function autoHost(state: GameState): void {
  const s = state.activeInterview
  if (!s || s.ended || s.isLegend) return // the Legend interview is always yours to host
  const rng = new Rng(hashSeed(`${state.seed}:${state.week}:${s.bookingId ?? 'solo'}:autohost`))
  conductInterview(state, 'balanced', rng)
}

/** 2.0 Phase 10: which chores can be handed to staff at the current career stage (In-depth mode). */
export const DELEGATION_STAGE: Record<keyof Delegation, number> = { social: 1, sponsors: 1, staff: 1, routineEpisodes: 1 }
export const NO_DELEGATION: Delegation = { routineEpisodes: false, social: false, sponsors: false, staff: false }

export function delegationAllowed(state: GameState, key: keyof Delegation): boolean {
  return careerStage(state) >= DELEGATION_STAGE[key]
}

/**
 * In-depth mode: the team runs only the chores the player handed over in Settings.
 * Routine episodes = one ordinary guest booking (never the Legend, never a panel/debate)
 * when nothing has been recorded this week.
 */
export function runDelegation(state: GameState): string[] {
  const notes: string[] = []
  const d = state.config.delegation
  if (!d || state.status !== 'active' || state.config.playStyle === 'quick') return notes
  const did = (r: { ok: boolean }, text: string) => { if (r.ok) notes.push(text) }
  if (d.sponsors && delegationAllowed(state, 'sponsors')) {
    for (const o of [...state.sponsorOffers]) {
      const s = SPONSOR_BY_ID[o.sponsorId]
      if (!s) continue
      if (s.trustCost <= 4 && state.sponsors.length < 4) did(applyMut(state, { type: 'acceptSponsor', sponsorId: o.sponsorId }), `Your team signed ${s.name}`)
      else applyMut(state, { type: 'declineSponsor', sponsorId: o.sponsorId })
    }
  }
  if (d.social && delegationAllowed(state, 'social')) socialChores(state, 'balanced', notes)
  if (d.staff && delegationAllowed(state, 'staff')) {
    const profitWk = lastLedgerTotals(state, 4).profit / 4
    for (const e of [...state.business.staff]) if (e.morale < 35 && profitWk > e.salary) did(applyMut(state, { type: 'raise', employeeId: e.id }), 'Your producer gave a raise to keep the team happy')
    if (state.poach) {
      const e = state.business.staff.find((x) => x.id === state.poach!.employeeId)
      applyMut(state, { type: 'poachResponse', match: !!e && profitWk > (state.poach.salary - e.salary) * 6 })
    }
  }
  if (d.routineEpisodes && delegationAllowed(state, 'routineEpisodes') && !state.activeInterview && episodesThisWeek(state) === 0) {
    const due = upcomingBookings(state).find((b) => b.week <= state.week && !b.coGuestIds?.length && !b.isLegend)
    if (due && applyMut(state, { type: 'startInterview', bookingId: due.id }).ok && state.activeInterview) {
      autoHost(state)
      const name = state.guests.find((g) => g.id === due.guestId)?.name ?? 'a guest'
      if (mustHold(state, state.activeInterview) && applyMut(state, { type: 'holdRecording' }).ok) notes.push(`Your producer recorded ${name} (held until the embargo ends)`)
      else did(applyMut(state, { type: 'publish', options: compliantOptions(state.activeInterview, { title: '', editLevel: 'light', headlineStyle: 'curious', clips: 2, cutControversy: false }) }), `Your producer recorded and published ${name}`)
    }
  }
  return notes
}
