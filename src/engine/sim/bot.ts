import { momentPending } from '../systems/legendRoad'
import { targetFor, type CareerTargetId } from '../content/careerTargets'
import { claimById, claimHint, contradictionKnown, factCheckCost } from '../systems/conversation'
import { pitchWorthTaking } from '../systems/market'
import { campaignTargets } from '../systems/influence'
import { cohostEligible, maxStaff, MERCH_LEVELS, TOUR_MIN_LISTENERS } from '../systems/business'
import type { CampaignKind, StaffRole } from '../types'
import { settlementCost } from '../systems/press'
import { callbackAvailable, hiddenStory } from '../systems/prep'
import { compliantOptions, mustHold } from '../systems/contracts'
/**
 * Automated players used for balancing and tests. Bots only use information a human
 * player can see (public profiles, meters, explanations); they never read hidden prefs.
 */
import { Rng, clamp } from '../rng'
import type { Difficulty, GameState, QuestionCategory, Skill } from '../types'
import { BACKGROUND_BY_ID, BACKGROUNDS } from '../content/backgrounds'
import { EQUIPMENT } from '../content/economy'
import { SPONSOR_BY_ID } from '../content/economy'
import { THEMES } from '../content/themes'
import { newsTarget, readyStory } from '../systems/newsroom'
import { applyMut } from '../engine'
import { socialChores, type SocialStyle } from './socialBot'
import { businessChores } from './ventureBot'
import { audienceQuestionAvailable } from '../systems/interview'
import { legacyTimePlan, newGame, randomPlayerInput } from '../systems/newGame'
import { suggestedGuests, upcomingBookings } from '../systems/booking'
import { suggestedQuestions } from '../systems/interview'
import { legendAccess } from '../systems/endgame'
import { lastLedgerTotals, upgradeStudioCost } from '../systems/finance'
import { availableCash, nextStudioListing, repairCost } from '../systems/assets'
import { PERK_BY_ID } from '../content/perks'

const BOT_PERKS: Partial<Record<string, string[]>> = { networker: ['agent', 'transport'], credible: ['research', 'legal'], sensational: ['social', 'pr'], grinder: ['catering'], balanced: ['analytics'] }
import { recordingCapacity, episodesThisWeek } from '../systems/episodes'
import { politicalDistance, playerRank } from '../systems/util'
import type { CrisisResponseId } from '../systems/crisis'

export type Strategy = 'balanced' | 'grinder' | 'sensational' | 'credible' | 'networker' | 'leftLean' | 'rightLean' | 'idle'
export const STRATEGIES: Strategy[] = ['balanced', 'grinder', 'sensational', 'credible', 'networker', 'leftLean', 'rightLean']

export interface CareerResult {
  seed: number
  strategy: Strategy
  background: string
  difficulty: Difficulty
  status: GameState['status']
  outcome: string | null
  weeks: number
  peakListeners: number
  finalListeners: number
  finalCash: number
  maxDebt: number
  bestRank: number
  episodes: number
  guestEpisodes: number
  avgQuality: number
  legendAttempts: number
  legendBooked: boolean
  burnouts: number
  crises: number
  crisesResolved: number
  firstEligibleWeek: number | null
  bankrupt: boolean
}

export function runCareer(seed: number, strategy: Strategy, difficulty: Difficulty = 'normal', maxWeeks = 1040, backgroundId?: string, careerTargetId?: CareerTargetId): { result: CareerResult; state: GameState } {
  const base = randomPlayerInput(seed)
  if (backgroundId) base.player.backgroundId = backgroundId
  if (strategy === 'leftLean') { base.player.outlook.economic = -0.6; base.player.outlook.social = -0.6 }
  if (strategy === 'rightLean') { base.player.outlook.economic = 0.6; base.player.outlook.social = 0.6 }
  const state = newGame({ seed, difficulty, player: base.player, podcast: base.podcast, careerTargetId })
  state.timePlan = legacyTimePlan(BACKGROUND_BY_ID[state.player.backgroundId]?.dayJobHours ?? 0)
  const rng = new Rng(seed ^ 0x777)
  let maxDebt = 0
  let bestRank = 9999
  let firstEligibleWeek: number | null = null
  while (state.status === 'active' && state.week < maxWeeks) {
    botWeek(state, strategy, rng)
    maxDebt = Math.max(maxDebt, state.finance.debt)
    bestRank = Math.min(bestRank, playerRank(state))
    if (firstEligibleWeek === null && legendAccess(state).eligible) firstEligibleWeek = state.week
  }
  const geps = state.episodes.filter((e) => e.guestId)
  return {
    state,
    result: {
      seed, strategy, background: state.player.backgroundId, difficulty, status: state.status, outcome: state.outcome, weeks: state.week,
      peakListeners: state.audience.peakListeners, finalListeners: state.audience.totalListeners, finalCash: Math.round(state.finance.cash), maxDebt,
      bestRank, episodes: state.episodes.length, guestEpisodes: geps.length,
      avgQuality: state.episodes.length ? Math.round(state.episodes.reduce((s, e) => s + e.metrics.quality, 0) / state.episodes.length) : 0,
      legendAttempts: state.endgame.attempts, legendBooked: state.bookings.some((b) => b.isLegend), burnouts: (state.flags.burnouts as number) ?? 0,
      crises: state.crises.length, crisesResolved: state.crises.filter((c) => c.status === 'resolved').length, firstEligibleWeek,
      bankrupt: (state.outcome ?? '').startsWith('Bankruptcy'),
    },
  }
}

function plan(state: GameState, strategy: Strategy) {
  const dj = state.player.hasDayJob ? Math.max(10, state.timePlan.dayJob) : 0
  const hours = state.config.weeklyHours
  const tired = state.player.stress > 60 || state.player.burnout > 50 || state.player.energy < 35
  const p = { dayJob: dj, recording: 10, research: 5, networking: 4, marketing: 4, business: 2, training: 3, family: 6, health: 5, rest: 10 }
  if (strategy === 'grinder' && !tired) { p.recording = 15; p.marketing = 7; p.rest = 5; p.family = 2; p.health = 2 }
  if (strategy === 'networker') { p.networking = 9; p.marketing = 3 }
  if (strategy === 'credible') { p.research = 9; p.training = 5 }
  if (strategy === 'sensational') { p.marketing = 8; p.research = 2 }
  if (tired) { p.rest += 6; p.health += 3; p.training = 0; p.business = 0 }
  // fit in the budget by trimming flexible work then recovery
  const order: (keyof typeof p)[] = ['business', 'training', 'networking', 'marketing', 'research', 'family', 'health', 'rest', 'recording']
  let total = Object.values(p).reduce((s, v) => s + v, 0)
  for (const k of order) {
    while (total > hours && p[k] > (k === 'recording' ? 5 : k === 'rest' ? 3 : 0)) { p[k]--; total-- }
  }
  return p
}

export function botWeek(state: GameState, strategy: Strategy, rng: Rng): void {
  if (strategy === 'idle') { applyMut(state, { type: 'advanceWeek' }); return }
  const r = lastLedgerTotals(state, 4)
  // quit day job once the show can carry living costs (or we have a buffer)
  if (state.player.hasDayJob && (r.profit > state.finance.livingCost * 4 * 0.5 || state.finance.cash > 40_000) && state.week > 8) applyMut(state, { type: 'quitDayJob' })
  if (!state.player.hasDayJob && state.finance.cash < 500 && r.profit < 0) applyMut(state, { type: 'findDayJob' })
  applyMut(state, { type: 'setPlan', plan: plan(state, strategy) })
  const weakest = (['interviewing', 'research', 'charisma', 'humour', 'listening', 'networking', 'marketing'] as Skill[]).sort((a, b) => state.player.skills[a] - state.player.skills[b])[0]
  const tgt = targetFor(state)
  applyMut(state, { type: 'setTrainingFocus', skill: tgt && state.player.skills[tgt.skill] < tgt.skillMin + 3 ? tgt.skill : weakest })
  if (!state.flags.membershipsEnabled && state.audience.totalListeners > 2_000) applyMut(state, { type: 'toggleMemberships' })

  for (const d of [...state.decisions]) applyMut(state, { type: 'resolveDecision', decisionId: d.id, optionId: rng.pick(d.options).id })
  for (const c of state.crises.filter((x) => x.status === 'active')) {
    const seq: CrisisResponseId[] = c.kind === 'episode' ? ['correction', 'investigate'] : ['investigate']
    if (c.truthKnown) seq.push(c.truth === 'verified' ? 'apologize' : c.truth === 'disputed' ? 'dispute' : c.truth === 'fabricated' && state.finance.cash > 8000 && strategy === 'credible' ? 'sue' : 'evidence')
    for (const resp of seq) if (!c.responses.includes(resp) && state.finance.cash > 600) applyMut(state, { type: 'crisisResponse', crisisId: c.id, response: resp })
  }
  for (const l of state.lawsuits) if (l.status === 'active' && l.againstPlayer && l.merit > 0.5 && state.finance.cash > settlementCost(l) * 1.5) applyMut(state, { type: 'settleLawsuit', id: l.id })
  if (state.flags.pendingTip) applyMut(state, { type: 'tip', choice: strategy === 'sensational' ? 'publish' : state.finance.cash > 1000 ? 'investigate' : 'pass' })
  for (const o of [...state.sponsorOffers]) {
    const s = SPONSOR_BY_ID[o.sponsorId]
    if (!s) continue
    if (strategy === 'credible' && s.trustCost > 2) applyMut(state, { type: 'declineSponsor', sponsorId: o.sponsorId })
    else if (s.trustCost <= 6 || strategy === 'sensational') applyMut(state, { type: 'acceptSponsor', sponsorId: o.sponsorId })
  }

  botBusiness(state, strategy, rng)

  // the booking market: take useful pitches, answer rivals
  for (const p of [...(state.market?.pitches ?? [])]) {
    const pg = state.guests.find((x) => x.id === p.guestId)
    if (!pg || (strategy === 'leftLean' && pg.politics.economic >= 0.2) || (strategy === 'rightLean' && pg.politics.economic <= -0.2)) continue
    if (pitchWorthTaking(state, p)) applyMut(state, { type: 'acceptPitch', pitchId: p.id })
  }
  if (state.market?.feud) applyMut(state, { type: 'feudResponse', response: strategy === 'sensational' ? 'fireBack' : strategy === 'networker' || strategy === 'credible' ? 'truce' : 'ignore' })
  // influence campaigns: each strategy has its own use for influence
  if ((state.campaigns ?? []).filter((c) => c.status === 'active').length === 0 && (state.influenceBank ?? 0) >= 20) {
    const el = state.world.election
    const pick = (kind: CampaignKind, target?: string) => { if (target) applyMut(state, { type: 'startCampaign', kind, target }) }
    if ((strategy === 'leftLean' || strategy === 'rightLean') && el.candidates.length) {
      const sign = strategy === 'leftLean' ? -1 : 1
      pick('candidate', [...el.candidates].sort((a, b) => sign * (b.politics.economic - a.politics.economic))[0]?.guestId)
    } else if (strategy === 'credible') pick('investigation', campaignTargets(state, 'investigation')[0]?.id)
    else if (strategy === 'networker') pick('charity', campaignTargets(state, 'charity')[state.week % 6]?.id)
    else if (strategy === 'grinder' || strategy === 'sensational') pick('product', campaignTargets(state, 'product')[state.week % 6]?.id)
    else if (strategy === 'balanced') pick('cause', state.player.interests[0])
  }
  // the newsroom: follow a story in your field (sensational bots chase whatever is hottest)
  const target = newsTarget(state, strategy === 'sensational' ? null : state.player.interests)
  if (target && !target.followed) applyMut(state, { type: 'followStory', storyId: target.id, follow: true })
  if (target && strategy === 'credible' && !target.commissioned && state.finance.cash > 8_000) applyMut(state, { type: 'commissionResearch', storyId: target.id })
  // invitations
  const upcoming = upcomingBookings(state)
  const careerTarget = targetFor(state)
  if (upcoming.length < 3) {
    let cands = suggestedGuests(state, 12)
    if (strategy === 'leftLean') cands = cands.filter((g) => g.politics.economic < 0.2)
    if (strategy === 'rightLean') cands = cands.filter((g) => g.politics.economic > -0.2)
    if (strategy === 'credible') cands.sort((a, b) => b.expertise - a.expertise)
    if (strategy === 'sensational') cands.sort((a, b) => b.controversy - a.controversy)
    if (strategy === 'networker' || strategy === 'balanced') cands.sort((a, b) => Number(b.isLegendCircle) - Number(a.isLegendCircle) || (state.relationships[b.id]?.trust ?? 0) - (state.relationships[a.id]?.trust ?? 0))
    let sent = 0
    for (const g of cands) {
      if (sent >= 3) break
      const rr = state.relationships[g.id]
      if (rr?.lastInviteWeek != null && state.week - rr.lastInviteWeek < 8) continue
      sent++
      const field = careerTarget ? g.interests.filter((t) => careerTarget.themes.includes(t)) : []
      const input = { guestId: g.id, themes: [...new Set([...field, ...g.interests])].slice(0, 2), fee: Math.min(g.appearanceCost, Math.max(0, state.finance.cash - 2_000)) }
      const res = applyMut(state, { type: 'invite', input })
      const br = res.data as { outcome: string; counterFee?: number } | undefined
      if (br?.outcome === 'counter' && (br.counterFee ?? 0) < state.finance.cash * 0.25) applyMut(state, { type: 'acceptCounter', input, result: res.data as never })
    }
  }

  // release held recordings once their embargo has passed
  for (const h of [...(state.held ?? [])]) {
    if (mustHold(state, h) || state.activeInterview) continue
    applyMut(state, { type: 'resumeHeld', bookingId: h.bookingId })
    applyMut(state, { type: 'publish', options: compliantOptions(state.activeInterview, { title: '', editLevel: 'light', headlineStyle: 'curious', clips: 2, cutControversy: false }) })
  }
  // record & publish up to capacity
  let guard = 0
  while (episodesThisWeek(state) < Math.min(recordingCapacity(state), 2) && state.player.energy > 15 && guard++ < 3) {
    const due = upcomingBookings(state).find((b) => b.week <= state.week)
    if (due) {
      if (strategy !== 'grinder') {
        const packs: Record<string, ['background' | 'opposition' | 'facts' | 'rapport', 'background' | 'opposition' | 'facts' | 'rapport']> = {
          credible: ['facts', 'opposition'], sensational: ['opposition', 'background'], networker: ['rapport', 'background'],
        }
        for (const f of packs[strategy] ?? ['background', 'rapport']) applyMut(state, { type: 'prepare', bookingId: due.id, focus: f })
      }
      const res = applyMut(state, { type: 'startInterview', bookingId: due.id })
      if (!res.ok) break
    } else {
      const themes = state.player.interests.length ? state.player.interests.slice(0, 2) : [rng.pick(THEMES).id]
      const ready = readyStory(state, strategy === 'credible')
      if (ready) { themes.splice(0, themes.length, ready.themeId) }
      else if (strategy === 'sensational') themes[0] = THEMES.filter((t) => t.controversy > 0.7).map((t) => t.id)[rng.int(0, 5)]
      const res = applyMut(state, { type: 'startSolo', themes })
      if (!res.ok) break
    }
    conductInterview(state, strategy, rng)
    if (mustHold(state, state.activeInterview) && applyMut(state, { type: 'holdRecording' }).ok) continue
    applyMut(state, { type: 'publish', options: compliantOptions(state.activeInterview, { title: '', editLevel: strategy === 'grinder' ? 'light' : 'tight', headlineStyle: strategy === 'sensational' ? 'sensational' : 'curious', clips: strategy === 'grinder' || strategy === 'sensational' ? 4 : 2, cutControversy: strategy === 'credible', factCheck: (strategy === 'credible' || strategy === 'balanced') && availableCash(state) > factCheckCost(state) * 8 }) })
  }

  // equipment & studio
  const kinds = new Set(EQUIPMENT.map((e) => e.kind))
  for (const k of kinds) {
    const owned = state.equipment.map((id) => EQUIPMENT.find((e) => e.id === id)).filter((e) => e && e.kind === k)
    const best = Math.max(0, ...owned.map((e) => e!.quality))
    const next = EQUIPMENT.filter((e) => e.kind === k && e.quality > best && e.minStudio <= state.studioLevel).sort((a, b) => a.cost - b.cost)[0]
    if (next && next.cost < state.finance.cash * 0.2 && state.finance.debt === 0) applyMut(state, { type: 'buyEquipment', id: next.id })
  }
  const ns = nextStudioListing(state)
  if (ns && state.finance.cash > upgradeStudioCost(state) * 3 && state.audience.totalListeners >= ns.minListeners && r.profit > ns.rent * 8) applyMut(state, { type: 'upgradeStudio' })
  for (const id of state.equipment) if ((state.gear[id]?.condition ?? 100) < 50 && repairCost(state, id) < state.finance.cash * 0.1) applyMut(state, { type: 'repairGear', id })
  // bidding wars: answer what the guest's team asks for, if it is affordable
  for (const w of state.bids) {
    if (w.status !== 'open' || !w.player || !w.request) continue
    const gw = state.guests.find((x) => x.id === w.guestId)
    if (!gw) continue
    if (w.request === 'fee') {
      const fee = Math.round(Math.max(w.player.fee * 1.3, gw.appearanceCost))
      if (fee - w.player.fee < availableCash(state) * 0.25) applyMut(state, { type: 'improveBid', bidId: w.id, fee })
    } else applyMut(state, { type: 'improveBid', bidId: w.id, travel: true })
  }
  if (state.poach) {
    const e = state.business.staff.find((x) => x.id === state.poach!.employeeId)
    applyMut(state, { type: 'poachResponse', match: !!e && r.profit / 4 > (state.poach.salary - e.salary) * 6 })
  }
  socialChores(state, SOCIAL_STYLE[strategy] ?? 'balanced')
  businessChores(state, strategy === 'grinder' || strategy === 'sensational' ? 'bold' : 'cautious')
  // services: each strategy signs up for what suits it once the profit can carry the fee, and drops them when money is tight
  const wanted = ['insurance', ...(BOT_PERKS[strategy] ?? [])]
  for (const id of wanted) {
    const p = PERK_BY_ID[id]
    if (!p) continue
    const on = state.perks.includes(id)
    if (!on && r.profit > p.weekly * 4 * 4 && state.finance.cash > p.weekly * 20) applyMut(state, { type: 'togglePerk', id })
    else if (on && r.profit < 0 && state.finance.cash < p.weekly * 8) applyMut(state, { type: 'togglePerk', id })
  }
  if (state.finance.debt > 0 && state.finance.cash > 5_000) applyMut(state, { type: 'repay', amount: state.finance.cash - 3_000 })
  state.finance.marketingBudget = clamp(Math.round(Math.max(0, r.profit) / 4 * (strategy === 'grinder' ? 0.3 : 0.15)), 0, 50_000)

  // the endgame
  if (legendAccess(state).eligible && !state.bookings.some((b) => b.isLegend && b.status === 'scheduled')) {
    const legend = state.guests.find((g) => g.id === state.endgame.legendGuestId)!
    const pref = targetFor(state)?.prefers ?? { location: 'theirStudio' as const, length: 'three' as const, editorial: 'noEdits' as const }
    applyMut(state, { type: 'legendRequest', terms: { location: pref.location, length: pref.length, topics: legend.interests.slice(0, 3), editorial: pref.editorial } })
  }
  applyMut(state, { type: 'advanceWeek' })
}

/** Heuristic interviewer that adapts to visible signals: the trust meter and per-turn reactions. */
const SOCIAL_STYLE: Record<string, SocialStyle> = { balanced: 'balanced', grinder: 'grinder', sensational: 'sensational', credible: 'credible', networker: 'networker', leftLean: 'balanced', rightLean: 'balanced', idle: 'quiet' }

export function conductInterview(state: GameState, strategy: Strategy, rng: Rng): void {
  let guard = 0
  while (state.activeInterview && !state.activeInterview.ended && guard++ < 20) {
    const s = state.activeInterview
    const g = state.guests.find((x) => x.id === s.guestId)
    const opts = suggestedQuestions(state, s, state.seed + state.week)
    const last = s.turns[s.turns.length - 1]
    const lastGood = last && (last.deltas.engagement ?? 0) + (last.deltas.guestSatisfaction ?? 0) > 6
    const lastBad = last && (last.deltas.guestSatisfaction ?? 0) < -3
    if (callbackAvailable(s) && s.round >= s.maxRounds - 2 && strategy !== 'idle') { applyMut(state, { type: 'turn', action: { kind: 'callback' } }); continue }
    // 2.0 Phase 11: the final interview turns to you once
    if (momentPending(s)) { applyMut(state, { type: 'turn', action: { kind: 'legendAnswer', answer: strategy === 'sensational' || strategy === 'grinder' ? 'humour' : strategy === 'idle' ? 'deflect' : 'honest' } }); continue }
    // 2.0 Phase 10 panels/debates: share the floor, let one clash happen, then calm it down
    if (s.panel && s.panel.guestIds.length > 1) {
      const pn = s.panel
      if (pn.clashes > pn.moderations && strategy !== 'sensational' && strategy !== 'idle') { applyMut(state, { type: 'turn', action: { kind: 'moderate' } }); continue }
      if (pn.clashes === 0 && s.round === 2 && strategy !== 'credible' && strategy !== 'idle') { applyMut(state, { type: 'turn', action: { kind: 'clash' } }); continue }
      const low = pn.airtime.indexOf(Math.min(...pn.airtime))
      if (low !== pn.addressing && strategy !== 'idle') applyMut(state, { type: 'turn', action: { kind: 'address', index: low } })
    }
    // honour the agreed mention of their project
    if (s.terms?.plug && !s.plugged && s.round >= 1) { applyMut(state, { type: 'turn', action: { kind: 'plug' } }); continue }
    // 2.0: a claim is on the table. Bots only use what the player can see (the hint).
    const claim = claimById(g, s.openClaim)
    if (claim && strategy !== 'idle') {
      const hint = claimHint(state, s, claim)
      if (contradictionKnown(state, s, claim)) { applyMut(state, { type: 'turn', action: { kind: 'contradiction' } }); continue }
      const doubtful = hint.startsWith('This does not match')
      const credibleOk = hint.startsWith('From your research')
      if (strategy === 'credible' && !credibleOk) { applyMut(state, { type: 'turn', action: { kind: 'evidence' } }); continue }
      if (strategy === 'sensational' && !credibleOk && s.trust > 30) { applyMut(state, { type: 'turn', action: { kind: 'challengeClaim' } }); continue }
      if ((strategy === 'balanced' || strategy === 'leftLean' || strategy === 'rightLean') && (doubtful || rng.chance(0.5)) && !credibleOk) { applyMut(state, { type: 'turn', action: { kind: 'evidence' } }); continue }
    }
    if (audienceQuestionAvailable(state, s) && s.round === 3 && strategy !== 'idle') { applyMut(state, { type: 'turn', action: { kind: 'audienceQuestion' } }); continue }
    if (s.thread && strategy !== 'idle' && strategy !== 'grinder') { applyMut(state, { type: 'turn', action: { kind: 'followup' } }); continue }
    // aim for the hidden story when the dossier revealed it and trust is high
    const b = state.bookings.find((x) => x.id === s.bookingId)
    const story = b?.storyHint ? hiddenStory(state, s.guestId) : null
    if (story && !s.revealed && s.trust >= story.minTrust && !s.terms?.bannedThemes.includes(story.themeId)) {
      if (s.currentTheme !== story.themeId) { applyMut(state, { type: 'turn', action: { kind: 'changeTopic', themeId: story.themeId } }); continue }
      applyMut(state, { type: 'turn', action: { kind: 'question', category: story.category, text: 'Tell me about that time.' } }); continue
    }
    if (lastGood && s.lastCategory !== 'followup' && rng.chance(0.6)) { applyMut(state, { type: 'turn', action: { kind: 'followup' } }); continue }
    const pref: Record<Strategy, QuestionCategory[]> = {
      balanced: ['friendly', 'personal', 'philosophical', 'humorous', 'investigative', 'emotional', 'evidence'],
      grinder: ['humorous', 'friendly', 'personal', 'controversial', 'emotional'],
      sensational: ['controversial', 'adversarial', 'political', 'challenging', 'humorous'],
      credible: ['evidence', 'investigative', 'technical', 'philosophical', 'challenging', 'personal'],
      networker: ['friendly', 'personal', 'humorous', 'emotional', 'philosophical'],
      leftLean: ['political', 'friendly', 'personal', 'philosophical', 'investigative'],
      rightLean: ['political', 'friendly', 'personal', 'philosophical', 'investigative'],
      idle: ['friendly'],
    }
    let choices = opts.filter((o) => pref[strategy].includes(o.category))
    const cautious = s.trust < 40 || lastBad
    if (cautious) choices = opts.filter((o) => ['friendly', 'humorous', 'personal'].includes(o.category))
    if (g && politicalDistance(g.politics, state.publicPolitics) > 0.6) choices = choices.filter((o) => o.category !== 'political')
    if (!choices.length) {
      if (cautious) { applyMut(state, { type: 'turn', action: { kind: 'letTalk' } }); continue }
      choices = opts
    }
    const q = choices[0]
    applyMut(state, { type: 'turn', action: { kind: 'question', category: q.category, text: q.text } })
  }
}

export function summarize(results: CareerResult[]) {
  const by = <K extends keyof CareerResult>(k: K) => {
    const groups: Record<string, CareerResult[]> = {}
    for (const r of results) (groups[String(r[k])] ??= []).push(r)
    return Object.fromEntries(Object.entries(groups).map(([key, rs]) => [key, stats(rs)]))
  }
  return { overall: stats(results), byStrategy: by('strategy'), byDifficulty: by('difficulty'), byBackground: by('background') }
}

function stats(rs: CareerResult[]) {
  const n = rs.length
  const pct = (f: (r: CareerResult) => boolean) => Math.round((rs.filter(f).length / n) * 1000) / 10
  const avg = (f: (r: CareerResult) => number) => Math.round(rs.reduce((s, r) => s + f(r), 0) / n)
  const median = (f: (r: CareerResult) => number) => { const a = rs.map(f).sort((x, y) => x - y); return a[Math.floor(a.length / 2)] }
  const won = rs.filter((r) => r.status === 'won')
  return {
    n,
    victoryPct: pct((r) => r.status === 'won'),
    lossPct: pct((r) => r.status === 'lost'),
    bankruptcyPct: pct((r) => r.bankrupt),
    deadlinePct: pct((r) => (r.outcome ?? '').startsWith('Career deadline')),
    avgWeeks: avg((r) => r.weeks),
    medianWinWeek: won.length ? (() => { const a = won.map((r) => r.weeks).sort((x, y) => x - y); return a[Math.floor(a.length / 2)] })() : null,
    medianPeakListeners: median((r) => r.peakListeners),
    avgQuality: avg((r) => r.avgQuality),
    legendBookedPct: pct((r) => r.legendBooked),
    avgBurnouts: Math.round((rs.reduce((s, r) => s + r.burnouts, 0) / n) * 10) / 10,
    crisisRecoveryPct: Math.round((rs.reduce((s, r) => s + r.crisesResolved, 0) / Math.max(1, rs.reduce((s, r) => s + r.crises, 0))) * 1000) / 10,
  }
}

export const ALL_BACKGROUNDS = BACKGROUNDS.map((b) => b.id)

const HIRE_ORDER: Record<string, StaffRole[]> = {
  credible: ['researcher', 'producer', 'editor', 'publicist', 'booker', 'sales', 'social'],
  networker: ['booker', 'producer', 'researcher', 'social', 'editor', 'publicist', 'sales'],
  sensational: ['social', 'editor', 'publicist', 'producer', 'sales', 'booker', 'researcher'],
  default: ['producer', 'editor', 'booker', 'researcher', 'social', 'sales', 'publicist'],
}

function botBusiness(state: GameState, strategy: Strategy, rng: Rng): void {
  if (strategy === 'idle') return
  const b = state.business
  const weekly = lastLedgerTotals(state, 4)
  const profit = (weekly.revenue - weekly.expenses) / 4
  // hire when the show clearly pays for it
  if (b.staff.length < maxStaff(state) && profit > 1500 && state.finance.cash > 20_000) {
    const order = HIRE_ORDER[strategy] ?? HIRE_ORDER.default
    const want = order.find((r) => !b.staff.some((e) => e.role === r))
    const c = b.candidates.filter((x) => x.role === want).sort((x, y) => y.skill - x.skill)[0]
    if (c) applyMut(state, { type: 'hire', candidateId: c.id })
  }
  for (const e of b.staff) if (e.morale < 35 && profit > e.salary) applyMut(state, { type: 'raise', employeeId: e.id })
  if (profit < -2000 && b.staff.length) applyMut(state, { type: 'fire', employeeId: b.staff[b.staff.length - 1].id })
  // merch
  const next = b.merchLevel + 1
  if (next < MERCH_LEVELS.length && state.audience.totalListeners >= next * 10_000 && state.finance.cash > MERCH_LEVELS[next].cost * 3) applyMut(state, { type: 'upgradeMerch' })
  // network
  if (b.networkOffer && (strategy === 'grinder' || strategy === 'balanced')) applyMut(state, { type: 'acceptNetwork' })
  else if (b.networkOffer) applyMut(state, { type: 'declineNetwork' })
  // co-host (networkers like company)
  if (strategy === 'networker' && !b.cohost && state.week % 13 === 0) {
    const cand = state.guests.filter((g) => !cohostEligible(state, g.id)).sort((x, y) => (state.relationships[y.id]?.trust ?? 0) - (state.relationships[x.id]?.trust ?? 0))[0]
    if (cand) applyMut(state, { type: 'inviteCohost', guestId: cand.id })
  }
  // cross-promotion with a similar-sized show
  if (state.week % 10 === 0 && state.audience.totalListeners > 5_000) {
    const L = state.audience.totalListeners
    const peer = state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow && c.listeners > L * 0.5 && c.listeners < L * 3)
    if (peer.length) applyMut(state, { type: 'crossPromo', competitorId: rng.pick(peer).id })
  }
  // tours
  if (!b.tour && state.audience.totalListeners >= TOUR_MIN_LISTENERS && state.finance.cash > 300_000 && rng.chance(0.03)) applyMut(state, { type: 'startTour', weeks: 4 })
}
