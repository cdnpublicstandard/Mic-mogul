import { weeklyRoad } from './systems/legendRoad'
import { buyBackInvestors, raiseInvestment, recomputeProduction, refinance } from './systems/finance'
import { sellVenture, startVenture, upgradeVenture, weeklyVentures } from './systems/ventures'
import { weeklyStages } from './systems/stages'
import { weeklyLife } from './systems/lifeStories'
import { weeklyEvents, addCoGuest } from './systems/industryEvents'
import { acceptNetwork, fire, foundNetwork, giveRaise, hire, inviteCohost, leaveNetwork, partWithCohost, proposeCrossPromo, signShow, startTour, upgradeMerch, weeklyBusiness } from './systems/business'
import { settleLawsuit, weeklyPress } from './systems/press'
import { prepareBooking, type PrepFocus } from './systems/prep'
import { weeklySocial } from './systems/social'
/**
 * Public engine API. The UI never mutates GameState directly: it calls `apply(state, action)`
 * which clones, runs the deterministic systems, and returns { state, message }.
 * Batch simulations call the mutable `*Mut` functions directly for speed.
 */
import type { CampaignKind, Delegation, GameState, Skill, SocialReply, TimeAllocation, VentureId, WorldMode } from './types'
import { HOURS_PER_EPISODE } from './config'
import { audienceSummary, weeklyAudience } from './systems/audience'
import { acceptCounter, inviteGuest, weeklyBids, weeklyBookings, type InvitationInput } from './systems/booking'
import { weeklyCompetitors } from './systems/competitors'
import { discloseHistory, respondToCrisis, weeklyCrises, weeklyHistory, type CrisisResponseId } from './systems/crisis'
import { checkAchievements } from './systems/achievements'
import { continueAfterVictory, retire, weeklyArc, weeklyLegacy } from './systems/legacy'
import { evaluateLegendEpisode, requestLegendBooking, weeklyEndgame, type LegendTerms } from './systems/endgame'
import { discardRecording, episodesThisWeek, holdRecording, publishDraft, resumeHeld, canRecord, type PublishOptions } from './systems/episodes'
import { mustHold, weeklyContracts } from './systems/contracts'
import { weeklyGuestLife } from './systems/guestLife'
import { weeklyBlocs } from './systems/blocs'
import { startCampaign, stopCampaign, weeklyInfluence } from './systems/influence'
import { EMERGENCY_COST, EMERGENCY_ENERGY, assignResearcher, canEmergency, commissionResearch, followStory, importStories, issueCorrection, loadSnapshot, setFocus, storyById, weeklyNewsroom } from './systems/newsroom'
import { acceptPitch, declinePitch, respondToFeud, weeklyMarket, type FeudResponse } from './systems/market'
import { acceptSponsor, borrow, buyEquipment, declineSponsor, dropSponsor, findDayJob, generateSponsorOffers, quitDayJob, repairGear, repay, sellEquipment, upgradeStudio, weeklyFinance } from './systems/finance'
import { availableCash, moveProperty, toggleSublet, togglePerk } from './systems/assets'
import { improveBid, withdrawBid } from './systems/bidding'
import { respondToPoach, weeklyRivalBusiness } from './systems/rivalry'
import { promoteBooking, releaseClip, replyToPost, socialStatement, startPoll, weeklySocialMedia } from './systems/socialMedia'
import { startInterview, startSolo, takeTurn, type InterviewAction } from './systems/interview'
import { setPlan, setTrainingFocus, weeklyPersonal } from './systems/personal'
import { resolveDecision, resolveTip, weeklyDecisions, weeklyWorld } from './systems/world'
import { careerYear, credibility, fameFromListeners, guestById, log, overallReputation, playerRank, rngOf, saveRng } from './systems/util'
import { clamp } from './rng'
import { cashFlow } from './systems/ledger'
import { autoHost, quickInviteInput, runAutopilot, runDelegation } from './systems/autopilot'
import { ECONOMY } from './content/economy'
import { POLITICAL_AXES, type BookingResult } from './types'

export type Action =
  | { type: 'setPlan'; plan: TimeAllocation }
  | { type: 'setTrainingFocus'; skill: Skill }
  | { type: 'setMarketingBudget'; amount: number }
  | { type: 'invite'; input: InvitationInput }
  | { type: 'acceptCounter'; input: InvitationInput; result: BookingResult }
  | { type: 'startInterview'; bookingId: string }
  | { type: 'startSolo'; themes: string[] }
  | { type: 'turn'; action: InterviewAction }
  | { type: 'prepare'; bookingId: string; focus: PrepFocus }
  | { type: 'settleLawsuit'; id: string }
  | { type: 'hire'; candidateId: string }
  | { type: 'fire'; employeeId: string }
  | { type: 'raise'; employeeId: string }
  | { type: 'inviteCohost'; guestId: string }
  | { type: 'partCohost' }
  | { type: 'crossPromo'; competitorId: string }
  | { type: 'acceptNetwork' }
  | { type: 'declineNetwork' }
  | { type: 'leaveNetwork' }
  | { type: 'foundNetwork'; name: string }
  | { type: 'signShow'; competitorId: string }
  | { type: 'upgradeMerch' }
  | { type: 'startTour'; weeks: 4 | 8 }
  | { type: 'publish'; options: PublishOptions }
  | { type: 'discardRecording' }
  /** 2.0: keep a finished recording to publish later (embargoes). */
  | { type: 'holdRecording' }
  | { type: 'acceptPitch'; pitchId: string }
  | { type: 'declinePitch'; pitchId: string }
  | { type: 'feudResponse'; response: FeudResponse }
  | { type: 'startCampaign'; kind: CampaignKind; target: string }
  | { type: 'stopCampaign'; id: string }
  /** 2.0 Phase 5: the newsroom */
  | { type: 'followStory'; storyId: string; follow: boolean }
  | { type: 'commissionResearch'; storyId: string }
  | { type: 'assignResearcher'; storyId: string; staffId: string | null }
  | { type: 'focusStory'; storyId: string | null }
  | { type: 'emergencyEpisode'; storyId: string }
  | { type: 'issueCorrection'; storyId: string }
  /** real headlines from a permitted source adapter (data only; validated in the engine) */
  | { type: 'importStories'; sourceId: string; at: string; items: unknown[] }
  | { type: 'loadSnapshot'; snapshot: unknown }
  | { type: 'setWorldMode'; mode: WorldMode }
  | { type: 'resumeHeld'; bookingId: string }
  | { type: 'buyEquipment'; id: string; mode?: 'new' | 'used' | 'lease' }
  | { type: 'sellEquipment'; id: string }
  | { type: 'repairGear'; id: string }
  | { type: 'upgradeStudio' }
  | { type: 'moveProperty'; id: string; tenure: 'home' | 'rent' | 'lease' | 'own' }
  | { type: 'toggleSublet' }
  | { type: 'togglePerk'; id: string }
  | { type: 'improveBid'; bidId: string; fee?: number; travel?: boolean; editApproval?: boolean }
  | { type: 'withdrawBid'; bidId: string }
  | { type: 'poachResponse'; match: boolean }
  /** 2.0 Phase 9: social media */
  | { type: 'socialReply'; postId: string; reply: SocialReply }
  | { type: 'releaseClip'; episodeId: string }
  | { type: 'promoteBooking'; bookingId: string }
  | { type: 'startPoll'; options: string[] }
  | { type: 'socialStatement'; kind: 'correction' | 'address' }
  /** 2.0 Phase 10: business empire, money, automation */
  | { type: 'startVenture'; id: VentureId }
  | { type: 'upgradeVenture'; id: VentureId }
  | { type: 'sellVenture'; id: VentureId }
  | { type: 'raiseInvestment'; pct: number }
  | { type: 'buyBackInvestors' }
  | { type: 'refinance' }
  | { type: 'setDelegation'; delegation: Delegation }
  | { type: 'ackStage' }
  | { type: 'addCoGuest'; bookingId: string; guestId: string }
  | { type: 'borrow'; amount: number }
  | { type: 'repay'; amount: number }
  | { type: 'acceptSponsor'; sponsorId: string }
  | { type: 'declineSponsor'; sponsorId: string }
  | { type: 'dropSponsor'; sponsorId: string }
  | { type: 'findDayJob' }
  | { type: 'quitDayJob' }
  | { type: 'resolveDecision'; decisionId: string; optionId: string }
  | { type: 'crisisResponse'; crisisId: string; response: CrisisResponseId }
  | { type: 'disclose'; historyId: string }
  | { type: 'tip'; choice: 'investigate' | 'publish' | 'pass' }
  | { type: 'legendRequest'; terms: LegendTerms }
  | { type: 'continueAfterVictory' }
  | { type: 'retire' }
  | { type: 'changeFormat'; categoryId?: string; format?: GameState['podcast']['format']; interviewStyle?: GameState['podcast']['interviewStyle'] }
  | { type: 'toggleMemberships' }
  | { type: 'togglePlatform'; platform: string }
  | { type: 'advanceWeek' }
  | { type: 'setPlayStyle'; playStyle: GameState['config']['playStyle'] }
  /** Quick mode: the team handles this week's management chores. */
  | { type: 'autopilot' }
  | { type: 'delegate' }
  /** Quick mode: let the autopilot host the rest of the open recording. */
  | { type: 'autoHost' }
  /** Quick mode: invite with default topics and fee; accept a counter-offer you can afford. */
  | { type: 'quickInvite'; guestId: string }

export interface ApplyResult {
  state: GameState
  message: string | null
  ok: boolean
  data?: unknown
}

export function apply(prev: GameState, action: Action): ApplyResult {
  const state = structuredClone(prev)
  const r = applyMut(state, action)
  return { state, ...r }
}

/** Mutating variant. Returns a message (error or info) and ok flag. */
export function applyMut(state: GameState, action: Action): { message: string | null; ok: boolean; data?: unknown } {
  if (action.type === 'continueAfterVictory') { const m = continueAfterVictory(state); return { message: m ?? 'Back to work.', ok: !m } }
  if (state.status !== 'active' && action.type !== 'publish') return { message: 'This career has ended.', ok: false }
  // composite actions run other actions (each with its own rng load/save), so they sit outside the switch
  if (action.type === 'autopilot') { const notes = runAutopilot(state); return { message: notes.length ? notes.join(' · ') : null, ok: true, data: notes } }
  if (action.type === 'delegate') { const notes = runDelegation(state); return { message: notes.length ? notes.join(' · ') : null, ok: true, data: notes } }
  if (action.type === 'autoHost') {
    if (!state.activeInterview || state.activeInterview.ended) return { message: 'No live recording to host.', ok: false }
    if (state.activeInterview.isLegend) return { message: 'This is the big one: you host it yourself.', ok: false }
    autoHost(state)
    return { message: null, ok: true }
  }
  const rng = rngOf(state)
  let message: string | null = null
  let ok = true
  let data: unknown
  const err = (m: string | null) => { if (m) { message = m; ok = false } }
  switch (action.type) {
    case 'setPlan': err(setPlan(state, action.plan)); break
    case 'setTrainingFocus': setTrainingFocus(state, action.skill); break
    case 'setMarketingBudget': state.finance.marketingBudget = clamp(Math.round(action.amount), 0, 1_000_000); break
    case 'invite': {
      if (state.flags.forcedRestWeeks) { err('You are on forced rest this week.'); break }
      const res = inviteGuest(state, action.input, rng)
      data = res
      message = res.message
      ok = res.outcome === 'accepted' || res.outcome === 'counter' || res.outcome === 'contested'
      break
    }
    case 'acceptCounter': {
      const g = guestById(state, action.input.guestId)
      const fee = state.pendingCounters?.find((c) => c.guestId === action.input.guestId && c.week === state.week)?.fee ?? 0
      if (fee > state.finance.cash) { err('You cannot afford that fee.'); break }
      err(acceptCounter(state, action.input))
      if (ok && g) message = `Booked ${g.name}.`
      break
    }
    case 'startInterview': {
      const c = canRecord(state)
      if (c) { err(c); break }
      const s = startInterview(state, action.bookingId)
      if (typeof s === 'string') err(s)
      else {
        const b = state.bookings.find((x) => x.id === action.bookingId)
        if (b && b.feePaid > 0) state.flags.weekGuestFees = ((state.flags.weekGuestFees as number) ?? 0) + b.feePaid
      }
      break
    }
    case 'startSolo': {
      const c = canRecord(state)
      if (c) { err(c); break }
      if (!action.themes.length) { err('Pick at least one theme.'); break }
      startSolo(state, action.themes.slice(0, 3))
      break
    }
    case 'hire': err(hire(state, action.candidateId)); break
    case 'fire': err(fire(state, action.employeeId)); break
    case 'raise': err(giveRaise(state, action.employeeId)); break
    case 'inviteCohost': message = inviteCohost(state, action.guestId, rng); break
    case 'partCohost': err(partWithCohost(state)); break
    case 'crossPromo': message = proposeCrossPromo(state, action.competitorId, rng); break
    case 'acceptNetwork': err(acceptNetwork(state)); break
    case 'declineNetwork': state.business.networkOffer = null; break
    case 'leaveNetwork': err(leaveNetwork(state)); break
    case 'foundNetwork': err(foundNetwork(state, action.name)); break
    case 'signShow': message = signShow(state, action.competitorId, rng); break
    case 'upgradeMerch': err(upgradeMerch(state)); break
    case 'startTour': err(startTour(state, action.weeks)); break
    case 'settleLawsuit': err(settleLawsuit(state, action.id)); break
    case 'prepare': err(prepareBooking(state, action.bookingId, action.focus)); break
    case 'turn': {
      const t = takeTurn(state, action.action, rng)
      data = t
      break
    }
    case 'publish': {
      const s = state.activeInterview
      const ended = s?.ended ?? null
      const ep = publishDraft(state, action.options, rng)
      if (typeof ep === 'string') err(ep)
      else {
        data = ep
        state.player.energy = clamp(state.player.energy - 8, 0, 100)
        if (ep.isLegend) evaluateLegendEpisode(state, ep, ended)
        checkAchievements(state)
      }
      break
    }
    case 'discardRecording': discardRecording(state); break
    case 'holdRecording': err(holdRecording(state)); break
    case 'acceptPitch': err(acceptPitch(state, action.pitchId)); break
    case 'declinePitch': declinePitch(state, action.pitchId); break
    case 'feudResponse': err(respondToFeud(state, action.response)); break
    case 'startCampaign': err(startCampaign(state, action.kind, action.target)); break
    case 'stopCampaign': err(stopCampaign(state, action.id)); break
    case 'followStory': err(followStory(state, action.storyId, action.follow)); break
    case 'commissionResearch': err(commissionResearch(state, action.storyId)); break
    case 'assignResearcher': err(assignResearcher(state, action.storyId, action.staffId)); break
    case 'focusStory': err(setFocus(state, action.storyId)); break
    case 'issueCorrection': err(issueCorrection(state, action.storyId)); break
    case 'emergencyEpisode': {
      const st = storyById(state, action.storyId)
      if (!st) { err('Story not found.'); break }
      const why = canEmergency(state, st)
      if (why) { err(why); break }
      cashFlow(state, 'production', -EMERGENCY_COST)
      state.player.energy = clamp(state.player.energy - EMERGENCY_ENERGY, 0, 100)
      state.flags.emergencyWeek = state.week
      setFocus(state, st.id)
      startSolo(state, [st.themeId])
      break
    }
    case 'importStories': { const r = importStories(state, action.items, action.sourceId, action.at); message = `${r.added} new stor${r.added === 1 ? 'y' : 'ies'} from ${action.sourceId}.`; data = r; break }
    case 'loadSnapshot': err(loadSnapshot(state, action.snapshot)); break
    case 'setWorldMode': {
      if (!['simulated', 'live', 'historical'].includes(action.mode)) { err('Unknown world mode.'); break }
      state.config.worldMode = action.mode
      break
    }
    case 'resumeHeld': err(resumeHeld(state, action.bookingId)); break
    case 'buyEquipment': err(buyEquipment(state, action.id, action.mode ?? 'new')); break
    case 'repairGear': err(repairGear(state, action.id)); break
    case 'moveProperty': err(moveProperty(state, action.id, action.tenure)); break
    case 'toggleSublet': err(toggleSublet(state)); break
    case 'togglePerk': err(togglePerk(state, action.id)); break
    case 'improveBid': { err(improveBid(state, action.bidId, { fee: action.fee, travel: action.travel, editApproval: action.editApproval }, availableCash(state))); break }
    case 'withdrawBid': err(withdrawBid(state, action.bidId)); break
    case 'poachResponse': err(respondToPoach(state, action.match)); break
    case 'socialReply': err(replyToPost(state, action.postId, action.reply)); break
    case 'releaseClip': err(releaseClip(state, action.episodeId)); break
    case 'promoteBooking': err(promoteBooking(state, action.bookingId)); break
    case 'startPoll': err(startPoll(state, action.options)); break
    case 'socialStatement': err(socialStatement(state, action.kind)); break
    case 'startVenture': err(startVenture(state, action.id)); break
    case 'upgradeVenture': err(upgradeVenture(state, action.id)); break
    case 'sellVenture': err(sellVenture(state, action.id)); break
    case 'raiseInvestment': err(raiseInvestment(state, action.pct)); break
    case 'buyBackInvestors': err(buyBackInvestors(state)); break
    case 'refinance': err(refinance(state)); break
    case 'setDelegation': state.config.delegation = { ...action.delegation }; break
    case 'ackStage': state.career.celebrate = null; break
    case 'addCoGuest': err(addCoGuest(state, action.bookingId, action.guestId)); break
    case 'sellEquipment': err(sellEquipment(state, action.id)); break
    case 'upgradeStudio': err(upgradeStudio(state)); break
    case 'borrow': err(borrow(state, action.amount)); if (ok) state.flags.hadDebt = true; break
    case 'repay': err(repay(state, action.amount)); break
    case 'acceptSponsor': err(acceptSponsor(state, action.sponsorId)); break
    case 'declineSponsor': declineSponsor(state, action.sponsorId); break
    case 'dropSponsor': dropSponsor(state, action.sponsorId); break
    case 'findDayJob': err(findDayJob(state)); break
    case 'quitDayJob': err(quitDayJob(state)); break
    case 'resolveDecision': message = resolveDecision(state, action.decisionId, action.optionId, rng); break
    case 'crisisResponse': message = respondToCrisis(state, action.crisisId, action.response, rng); break
    case 'disclose': message = discloseHistory(state, action.historyId); break
    case 'tip': message = resolveTip(state, action.choice, rng); break
    case 'legendRequest': {
      const res = requestLegendBooking(state, action.terms, rng)
      message = res.message
      ok = res.ok
      break
    }
    case 'retire': err(retire(state)); break
    case 'changeFormat': {
      const p = state.podcast
      const changed = (action.categoryId && action.categoryId !== p.categoryId) || (action.format && action.format !== p.format)
      if (action.categoryId) p.categoryId = action.categoryId
      if (action.format) p.format = action.format
      if (action.interviewStyle) p.interviewStyle = action.interviewStyle
      if (changed) {
        // existing listeners partly leave; new category audiences open up
        for (const seg of state.audience.segments) { seg.listeners *= 0.85; seg.loyal *= 0.92 }
        p.formatChangedWeek = state.week
        log(state, 'info', 'You changed the show’s direction. Some listeners left; new audiences may follow.')
      }
      break
    }
    case 'toggleMemberships': state.flags.membershipsEnabled = !state.flags.membershipsEnabled; break
    case 'togglePlatform': {
      const p = state.podcast.platforms
      state.podcast.platforms = p.includes(action.platform) ? p.filter((x) => x !== action.platform) : [...p, action.platform]
      break
    }
    case 'advanceWeek': {
      // an unfinished recording blocks the week: report it as a failure, and change nothing
      if (state.activeInterview && !state.activeInterview.ended) { err('Finish or end the current recording before advancing.'); break }
      message = advanceWeekMut(state, rng)
      state.pendingCounters = []
      break
    }
    case 'setPlayStyle': state.config.playStyle = action.playStyle === 'quick' ? 'quick' : 'indepth'; break
    case 'quickInvite': {
      if (state.flags.forcedRestWeeks) { err('You are on forced rest this week.'); break }
      const g = guestById(state, action.guestId)
      if (!g) { err('Unknown guest.'); break }
      const input = quickInviteInput(state, g)
      const res = inviteGuest(state, input, rng)
      data = res
      message = res.message
      ok = res.outcome === 'accepted'
      if (res.outcome === 'counter' && (res.counterFee ?? 0) <= Math.max(0, state.finance.cash - 1_000)) {
        const e = acceptCounter(state, input, res)
        if (!e) { ok = true; message = `${g.name} is in!` + (res.counterFee ? ` (fee $${res.counterFee.toLocaleString()})` : ' (on their favourite topics)'); data = { ...res, outcome: 'accepted' } }
      }
      break
    }
  }
  saveRng(state, rng)
  return { message, ok, data }
}

/** The weekly simulation tick. Order matters and is documented in SIMULATION_ENGINE.md. */
function advanceWeekMut(state: GameState, rng: ReturnType<typeof rngOf>): string {
  if (state.activeInterview && !state.activeInterview.ended) return 'Finish or end the current recording before advancing.'
  // unpublished recordings are shelved, unless an embargo means they must wait
  if (state.activeInterview?.ended) { if (!(mustHold(state, state.activeInterview) && !holdRecording(state))) discardRecording(state) }
  if (state.player.hasDayJob) state.flags.hadDayJob = true
  const eps = episodesThisWeek(state)
  const fees = (state.flags.weekGuestFees as number) ?? 0
  weeklyAudience(state, eps)
  weeklyVentures(state, rng)
  weeklyFinance(state, eps, fees, rng)
  weeklyPersonal(state, eps, rng)
  weeklyBusiness(state, rng)
  recomputeProduction(state)
  weeklyBookings(state, rng)
  weeklyContracts(state, rng)
  weeklyEndgame(state, rng)
  weeklyArc(state, rng)
  weeklyRoad(state, rng)
  weeklyCompetitors(state, rng)
  weeklyWorld(state, rng)
  weeklyGuestLife(state, rng)
  weeklyMarket(state, rng)
  weeklyBids(state, rng)
  weeklyRivalBusiness(state, rng)
  weeklyBlocs(state)
  weeklyInfluence(state)
  weeklyHistory(state, rng)
  weeklyCrises(state, rng)
  weeklyPress(state, rng)
  weeklySocial(state, rng)
  weeklySocialMedia(state)
  weeklyLife(state, rng)
  weeklyEvents(state, rng)
  weeklyDecisions(state, rng)
  generateSponsorOffers(state, rng)
  // fame and influence drift toward targets implied by reach and credibility
  const fameTarget = fameFromListeners(state.audience.totalListeners)
  state.fame = clamp(state.fame + (fameTarget - state.fame) * 0.08, 0, 100)
  state.influence = clamp(Math.round(state.fame * 0.5 + credibility(state) * 0.3 + overallReputation(state) * 0.2) * Math.min(1, state.audience.totalListeners / 50_000 + 0.2), 0, 100)
  // weekly reputation regression (slow) toward trait-implied values
  state.reputation.potentialListeners = clamp(state.reputation.potentialListeners + (state.reputation.generalPublic - state.reputation.potentialListeners) * 0.05, 0, 100)
  state.reputation.employees = clamp(state.reputation.employees + (50 - state.reputation.employees) * 0.02, 0, 100)
  state.traits.professionalism = clamp(state.traits.professionalism + (eps > 0 ? 0.2 : -0.3), 0, 100)
  // sanity safeguards
  for (const a of POLITICAL_AXES) state.publicPolitics[a] = clamp(state.publicPolitics[a], -1, 1)
  if (!Number.isFinite(state.finance.cash)) state.finance.cash = 0
  delete state.flags[`invites-${state.week}`]
  state.flags.weekGuestFees = 0
  const ledger = state.finance.weeklyLedger[state.finance.weeklyLedger.length - 1]
  state.stats.push({
    week: state.week,
    listeners: state.audience.totalListeners,
    cash: Math.round(state.finance.cash),
    rank: playerRank(state),
    credibility: credibility(state),
    fame: Math.round(state.fame),
    revenue: ledger ? Object.values(ledger.income).reduce((s, v) => s + v, 0) : 0,
    expenses: ledger ? Object.values(ledger.expenses).reduce((s, v) => s + v, 0) : 0,
  })
  if (state.stats.length > 1100) state.stats.shift()
  state.week++
  weeklyNewsroom(state, rng)
  weeklyStages(state)
  checkAchievements(state)
  weeklyLegacy(state)
  checkFailure(state)
  return `Advanced to week ${state.week + 1}.`
}

export function checkFailure(state: GameState): void {
  if (state.status !== 'active') return
  const f = state.finance
  if (f.weeksInsolvent >= ECONOMY.bankruptcyWeeksInsolvent) return fail(state, 'Bankruptcy: you could not pay your bills for ten weeks and creditors forced the show to close.')
  if (state.player.health <= 0) return fail(state, 'Forced retirement: your health collapsed under the strain.')
  if (state.config.careerLimitYears && careerYear(state) > state.config.careerLimitYears) return fail(state, `Career deadline: ${state.config.careerLimitYears} years passed without the interview.`)
  const avgRep = overallReputation(state)
  if (avgRep < 6 && state.week > 26) return fail(state, 'Loss of professional viability: no guest, sponsor or platform will work with you anymore.')
  if (state.crises.some((c) => c.status === 'escalated') && state.reputation.platforms <= 0) return fail(state, 'Permanent de-platforming: no distributor will carry your show.')
}

function fail(state: GameState, reason: string): void {
  if (state.postVictory) { retire(state, `After your victory, the career ended: ${reason}`); return }
  state.status = 'lost'
  state.outcome = reason
  log(state, 'bad', `CAREER OVER. ${reason}`)
}

export { HOURS_PER_EPISODE, audienceSummary }
