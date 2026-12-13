import { cashFlow } from './ledger'
import { clamp, type Rng } from '../rng'
import type { Crisis, Episode, GameState, Lawsuit, PoliticalVector } from '../types'
import { SPONSOR_BY_ID } from '../content/economy'
import { addRep, addTrait, guestById, isProtected, log, newId, politicalDistance, zeroVec } from './util'
import { openCrisis } from './crisis'

/**
 * Phase 4 — scandals and press cycles: fictional outlets, crisis phases, episode-driven
 * controversies, sponsor ultimatums and lawsuits. Everything concerns the fictional player
 * character or fictional guests only. See docs/CRISIS_ENGINE.md.
 */

export interface Outlet { id: string; name: string; lean: PoliticalVector; reach: number; tabloid: number }

function lean(economic: number, social: number): PoliticalVector {
  return { ...zeroVec(), economic, social, cultural: social * 0.8, institutionalTrust: 0, establishment: 0, civilLiberties: 0, populism: 0 }
}

/** Mirrored pairs so no side gets friendlier coverage by design. */
export const OUTLETS: Outlet[] = [
  { id: 'ledger', name: 'The Daily Ledger', lean: lean(0, 0), reach: 1.0, tabloid: 0.1 },
  { id: 'signal', name: 'Morning Signal', lean: lean(-0.5, -0.5), reach: 0.8, tabloid: 0.2 },
  { id: 'standard', name: 'The Standard Post', lean: lean(0.5, 0.5), reach: 0.8, tabloid: 0.2 },
  { id: 'civic', name: 'Civic Wire', lean: lean(-0.3, -0.2), reach: 0.5, tabloid: 0.1 },
  { id: 'heritage', name: 'Heritage Report', lean: lean(0.3, 0.2), reach: 0.5, tabloid: 0.1 },
  { id: 'hourly', name: 'Gossip Hourly', lean: lean(0, 0), reach: 0.9, tabloid: 0.9 },
  { id: 'ear', name: 'Industry Ear', lean: lean(0, 0), reach: 0.3, tabloid: 0.2 },
  { id: 'wired', name: 'Wired Up', lean: lean(0, 0), reach: 0.4, tabloid: 0.3 },
]

export type CrisisPhase = 'breaking' | 'peak' | 'fading'

export function crisisPhase(c: Crisis): CrisisPhase {
  if (c.weeksActive <= 1) return 'breaking'
  if (c.weeksActive <= 4 && c.severity >= 25) return 'peak'
  return 'fading'
}

/** Responding while the story breaks works best; late responses count for less. */
export function timingMultiplier(c: Crisis): number {
  const p = crisisPhase(c)
  return p === 'breaking' ? 1.25 : p === 'peak' ? 1 : 0.7
}

// ---------------------------------------------------------------- episode-driven scandals

export function onPublishPress(state: GameState, ep: Episode, rng: Rng): void {
  if (state.crises.some((c) => c.status === 'active' && c.week === state.week)) return
  const g = ep.guestId ? guestById(state, ep.guestId) : undefined
  const m = ep.metrics
  const reach = state.audience.totalListeners
  if (reach < 2_000) return // nobody is watching yet
  if (g && !isProtected(g) && g.controversy >= 65 && m.controversy >= 50 && rng.chance(0.22)) {
    const c = openCrisis(state, `Backlash over hosting ${g.name}`, `Critics say your episode with ${g.name} gave a platform to their most inflammatory views. (Fictional.)`, clamp(20 + m.controversy / 3, 0, 70), 'disputed', null)
    c.kind = 'episode'; c.episodeId = ep.id
    return
  }
  if (m.credibility < 35 && m.information > 40 && rng.chance(0.2)) {
    const c = openCrisis(state, 'Listeners flag a factual error', `A claim in “${ep.title}” turned out to be wrong, and fact-checkers noticed.`, 25, 'verified', null)
    c.kind = 'episode'; c.episodeId = ep.id
    return
  }
  if (ep.clips >= 4 && m.controversy >= 45 && rng.chance(0.15)) {
    const c = openCrisis(state, 'A clip goes viral out of context', `A short clip from “${ep.title}” is circulating without the surrounding conversation.`, 30, 'misleading', null)
    c.kind = 'episode'; c.episodeId = ep.id
  }
}

// ---------------------------------------------------------------- weekly press cycle

export function weeklyPress(state: GameState, rng: Rng): void {
  for (const c of state.crises) {
    if (c.status !== 'active') continue
    const phase = crisisPhase(c)
    // Coverage: outlets far from your public identity pile on; close ones are gentler. Symmetric by distance.
    const count = phase === 'breaking' ? 2 : phase === 'peak' ? 1 : rng.chance(0.4) ? 1 : 0
    for (let i = 0; i < count; i++) {
      const o = rng.weighted(OUTLETS, (x) => x.reach * (0.5 + x.tabloid * (c.severity / 100)))
      const dist = state.politicsSamples >= 3 ? politicalDistance(o.lean, state.publicPolitics) : 0.3
      const hostile = dist > 0.45
      const delta = (hostile ? 1.5 : -0.8) * (0.5 + o.reach / 2) + o.tabloid * 1.2
      c.severity = clamp(c.severity + delta, 0, 100)
      const verb = phase === 'breaking' ? 'breaks' : phase === 'peak' ? 'digs into' : 'revisits'
      state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${o.name} ${verb} “${c.title}”`, body: hostile ? 'The coverage is unflattering.' : 'The coverage is fairly measured.', kind: 'player' })
      ;(c.coverage ??= []).push(o.id)
    }
    // Sponsor ultimatums
    if (c.severity > 40 && state.sponsors.length && !state.decisions.some((d) => d.templateId.startsWith('press:sponsor')) && rng.chance(0.25)) {
      const sc = rng.pick(state.sponsors)
      const sp = SPONSOR_BY_ID[sc.sponsorId]
      state.decisions.push({
        id: newId(state, 'd'), templateId: `press:sponsor:${sc.sponsorId}:${c.id}`, week: state.week, expiresWeek: state.week + 1,
        title: `${sp?.name ?? 'A sponsor'} wants assurances`,
        body: `${sp?.name ?? 'A sponsor'} is nervous about “${c.title}” and wants to know how you are handling it.`,
        options: [
          { id: 'reassure', label: 'Walk them through your response', hint: 'Works if you have responded well so far' },
          { id: 'release', label: 'Release them from the contract', hint: 'Lose the income, gain integrity' },
          { id: 'ignore', label: 'Don’t reply', hint: 'They will probably leave' },
        ],
      })
    }
  }
  weeklyLawsuits(state, rng)
}

export function resolvePressDecision(state: GameState, templateId: string, optionId: string, rng: Rng): string {
  const [, kind, sponsorId, crisisId] = templateId.split(':')
  if (kind !== 'sponsor') return 'Nothing happens.'
  const sc = state.sponsors.find((x) => x.sponsorId === sponsorId)
  if (!sc) return 'They already left.'
  const name = SPONSOR_BY_ID[sponsorId]?.name ?? 'The sponsor'
  const c = state.crises.find((x) => x.id === crisisId)
  if (optionId === 'release') {
    state.sponsors = state.sponsors.filter((x) => x !== sc)
    addTrait(state, 'independence', 1.5)
    addRep(state, 'sponsors', 1)
    return `You released ${name}. They appreciated the courtesy.`
  }
  if (optionId === 'reassure') {
    const handled = c ? c.responses.length > 0 && c.severity < 60 : true
    if (handled || rng.chance(0.35 + state.player.skills.negotiation / 200)) return `${name} is staying, for now.`
    state.sponsors = state.sponsors.filter((x) => x !== sc)
    addRep(state, 'sponsors', -2)
    return `${name} wasn't convinced and pulled out.`
  }
  if (rng.chance(0.7)) {
    state.sponsors = state.sponsors.filter((x) => x !== sc)
    addRep(state, 'sponsors', -3)
    return `${name} pulled out after hearing nothing from you.`
  }
  return `${name} stayed, but they're not happy.`
}

// ---------------------------------------------------------------- lawsuits

export const LEGAL_FEE_WEEKLY = 600

export function fileLawsuit(state: GameState, opts: { title: string; againstPlayer: boolean; claim: number; merit: number; weeks: number; crisisId?: string }): Lawsuit {
  // a legal retainer gets claims against you knocked down before they reach court
  const claim = opts.againstPlayer && state.perks?.includes('legal') ? opts.claim * 0.5 : opts.claim
  const l: Lawsuit = { id: newId(state, 'l'), title: opts.title, againstPlayer: opts.againstPlayer, claim: Math.round(claim), merit: clamp(opts.merit, 0.05, 0.95), weeksLeft: opts.weeks, startWeek: state.week, status: 'active', crisisId: opts.crisisId ?? null, feesPaid: 0 }
  state.lawsuits.push(l)
  log(state, opts.againstPlayer ? 'bad' : 'info', opts.againstPlayer ? `Lawsuit filed against you: ${l.title} (claim $${l.claim.toLocaleString()}).` : `You filed a lawsuit: ${l.title}.`)
  return l
}

/** Settlement price: a fraction of the claim scaled by how strong the case is. */
export function settlementCost(l: Lawsuit): number {
  return Math.round(l.claim * (l.againstPlayer ? 0.2 + l.merit * 0.4 : 0))
}

export function settleLawsuit(state: GameState, id: string): string | null {
  const l = state.lawsuits.find((x) => x.id === id)
  if (!l || l.status !== 'active') return 'No such active case.'
  if (l.againstPlayer) {
    const cost = settlementCost(l)
    if (state.finance.cash < cost) return 'Not enough cash to settle.'
    cashFlow(state, 'legalSettlements', -cost)
    l.status = 'settled'
    log(state, 'info', `Settled “${l.title}” for $${cost.toLocaleString()}.`)
  } else {
    l.status = 'dropped'
    log(state, 'info', `You dropped “${l.title}”.`)
  }
  return null
}

function weeklyLawsuits(state: GameState, rng: Rng): void {
  for (const l of state.lawsuits) {
    if (l.status !== 'active') continue
    const fee = state.perks?.includes('legal') ? LEGAL_FEE_WEEKLY / 2 : LEGAL_FEE_WEEKLY
    cashFlow(state, 'legalFees', -fee)
    l.feesPaid += fee
    state.player.stress = clamp(state.player.stress + 1, 0, 100)
    l.weeksLeft--
    if (l.weeksLeft > 0) continue
    const plaintiffWins = rng.chance(l.merit)
    if (l.againstPlayer) {
      if (plaintiffWins) {
        cashFlow(state, 'legalDamages', -l.claim)
        l.status = 'lost'
        addRep(state, 'journalists', -3)
        log(state, 'bad', `You lost “${l.title}” and owe $${l.claim.toLocaleString()}.`)
      } else {
        l.status = 'won'
        addRep(state, 'journalists', 1)
        log(state, 'good', `The court ruled in your favour in “${l.title}”.`)
      }
    } else {
      if (plaintiffWins) {
        cashFlow(state, 'legalAwards', l.claim)
        l.status = 'won'
        addTrait(state, 'honesty', 2)
        log(state, 'good', `You won “${l.title}” and were awarded $${l.claim.toLocaleString()}.`)
      } else {
        l.status = 'lost'
        log(state, 'bad', `You lost “${l.title}”.`)
      }
    }
  }
}

/** Crisis response: sue the source of a story. Strong only against fabricated stories. */
export function sueOverCrisis(state: GameState, c: Crisis): { repDelta: number; resolve: boolean; msg: string } {
  const merit = c.truth === 'fabricated' ? 0.8 : c.truth === 'misleading' ? 0.45 : c.truth === 'disputed' ? 0.25 : 0.08
  fileLawsuit(state, { title: `Defamation claim over “${c.title}”`, againstPlayer: false, claim: 20_000 + c.severity * 400, merit, weeks: 10, crisisId: c.id })
  state.fame = clamp(state.fame + 1, 0, 100) // suing draws attention
  if (c.truth === 'fabricated') return { repDelta: 4, resolve: true, msg: 'Your lawsuit forced the outlet to pull the story while the case proceeds.' }
  if (c.truth === 'verified') { c.severity = clamp(c.severity + 12, 0, 100); return { repDelta: -6, resolve: false, msg: 'Suing over a true story looks like bullying. The story got bigger.' } }
  c.severity = clamp(c.severity + 5, 0, 100)
  return { repDelta: -1, resolve: false, msg: 'The lawsuit drew more attention to the story.' }
}
