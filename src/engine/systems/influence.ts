import { clamp, hashSeed, Rng } from '../rng'
import type { Campaign, CampaignKind, GameState } from '../types'
import { BLOC_BY_ID, BLOCS, type BlocId } from '../content/blocs'
import { THEME_BY_ID } from '../content/themes'
import { FICTIONAL_COMPANIES } from '../content/storylines'
import { addRep, addTrait, guestById, log, newId, themeName } from './util'
import { cashFlow } from './ledger'
import { emptyBlocs, guestBloc } from './blocs'
import { chronicle } from './livingWorld'

/**
 * Influence campaigns (2.0 Phase 4). Influence builds up from your reach and reputation and can be
 * spent on campaigns that change the simulated world: backing an election candidate, pushing a
 * cause up the agenda, a charity fundraiser, promoting a (fictional) product, or investigating a
 * fictional company. Every campaign meets resistance from the groups it annoys and has
 * diminishing returns: repeating the same kind of push, or pushing something already at its
 * peak, does less. No campaign is required to win, and none favours a political side.
 * See docs/INFLUENCE_ENGINE.md.
 */

export const CAMPAIGN_INFO: Record<CampaignKind, { icon: string; name: string; weeks: number; cost: number; blurb: string }> = {
  candidate: { icon: '🗳️', name: 'Back a candidate', weeks: 6, cost: 6, blurb: 'Use your platform to support a candidate in the (fictional) election. Their rivals’ supporters will not forget it.' },
  cause: { icon: '📢', name: 'Champion a cause', weeks: 6, cost: 4, blurb: 'Push a topic up the national agenda. Works best on topics that are not already everywhere.' },
  charity: { icon: '💝', name: 'Charity fundraiser', weeks: 4, cost: 3, blurb: 'Raise money for a (fictional) charity from your listeners. Goodwill all round, if you do not overdo it.' },
  product: { icon: '🛍️', name: 'Promote a product', weeks: 4, cost: 3, blurb: 'Lend your name to a (fictional) product for a cut of sales. Pays well; costs you independence and trust.' },
  investigation: { icon: '🔍', name: 'Investigate a company', weeks: 8, cost: 5, blurb: 'Spend weeks digging into a fictional company. You may uncover wrongdoing, or find nothing.' },
}
export const PRODUCTS = ['a meal-kit service', 'a sleep app', 'a standing desk', 'a budgeting app', 'a language course', 'a coffee brand']
export const CHARITIES = ['a literacy charity', 'a food bank network', 'a children’s hospital fund', 'a veterans’ support group', 'a mental-health helpline', 'a clean-water project']

export const MAX_CAMPAIGNS = 2
const camps = (state: GameState): Campaign[] => (state.campaigns ??= [])

/** Weekly influence income (0..10), from the influence score. Capped bank. */
export function weeklyInfluenceIncome(state: GameState): number {
  return Math.round(state.influence / 10 * 10) / 10
}
export const INFLUENCE_CAP = 100

/** Same-kind campaigns in the last year make each new one weaker. */
export function repetitionFactor(state: GameState, kind: CampaignKind): number {
  const n = camps(state).filter((c) => c.kind === kind && state.week - c.startWeek < 52).length
  return 1 / (1 + n * 0.5)
}

export function campaignTargets(state: GameState, kind: CampaignKind): { id: string; label: string }[] {
  switch (kind) {
    case 'candidate': {
      const el = state.world.election
      if (el.stage !== 'campaign' && el.stage !== 'final' && el.stage !== 'primaries') return []
      return el.candidates.map((c) => ({ id: c.guestId, label: c.name }))
    }
    case 'cause': return Object.keys(state.themes).map((id) => ({ id, label: THEME_BY_ID[id]?.name ?? id })).sort((a, b) => a.label.localeCompare(b.label))
    case 'charity': return CHARITIES.map((x) => ({ id: x, label: x }))
    case 'product': return PRODUCTS.map((x) => ({ id: x, label: x }))
    case 'investigation': {
      const live = state.world.storylines.filter((s) => !s.done && s.company).map((s) => s.company!)
      return Array.from(new Set([...live, ...FICTIONAL_COMPANIES.slice(0, 6)])).map((x) => ({ id: x, label: x }))
    }
  }
}

export function canStart(state: GameState, kind: CampaignKind, target: string): string | null {
  if (camps(state).filter((c) => c.status === 'active').length >= MAX_CAMPAIGNS) return `You can run at most ${MAX_CAMPAIGNS} campaigns at once.`
  if (camps(state).some((c) => c.status === 'active' && c.kind === kind && c.target === target)) return 'That campaign is already running.'
  if (state.audience.totalListeners < 5_000) return 'You need at least 5,000 listeners before a campaign makes a dent.'
  const info = CAMPAIGN_INFO[kind]
  if ((state.influenceBank ?? 0) < info.cost * 2) return `You need at least ${info.cost * 2} influence banked to start this.`
  if (!campaignTargets(state, kind).some((t) => t.id === target)) return kind === 'candidate' ? 'There is no election campaign running right now.' : 'Choose a target.'
  return null
}

export function startCampaign(state: GameState, kind: CampaignKind, target: string): string | null {
  const why = canStart(state, kind, target)
  if (why) return why
  const t = campaignTargets(state, kind).find((x) => x.id === target)!
  camps(state).push({ id: newId(state, 'cp'), kind, target, label: t.label, startWeek: state.week, weeks: CAMPAIGN_INFO[kind].weeks, progress: 0, status: 'active', amount: 0 })
  log(state, 'info', `${CAMPAIGN_INFO[kind].icon} Campaign started: ${CAMPAIGN_INFO[kind].name.toLowerCase()} (${t.label}).`)
  return null
}

export function stopCampaign(state: GameState, id: string): string | null {
  const c = camps(state).find((x) => x.id === id && x.status === 'active')
  if (!c) return 'Campaign not found.'
  c.status = 'stopped'
  c.result = 'Stopped early.'
  return null
}

/** Campaign strength this week: reach and influence, minus resistance, with diminishing returns. */
export function campaignPower(state: GameState, c: Campaign): number {
  const reach = clamp(Math.log10(state.audience.totalListeners + 10) / 6.5, 0, 1)
  const inf = state.influence / 100
  return (0.3 + reach * 0.7) * (0.4 + inf * 0.6) * repetitionFactorAt(state, c)
}
function repetitionFactorAt(state: GameState, c: Campaign): number {
  const n = camps(state).filter((x) => x.kind === c.kind && x.id !== c.id && x.startWeek < c.startWeek && c.startWeek - x.startWeek < 52).length
  return 1 / (1 + n * 0.5)
}

/** Groups that push back against a candidate campaign: the other side, mirrored. */
function opposingBlocs(state: GameState, guestId: string): BlocId[] {
  const g = guestById(state, guestId)
  const side = g ? guestBloc(g) : null
  if (!side) return []
  const mirror = BLOC_BY_ID[side].mirror
  return mirror ? [mirror] : []
}

function step(state: GameState, c: Campaign): void {
  const blocs = (state.blocs ??= emptyBlocs())
  const power = campaignPower(state, c)
  const L = state.audience.totalListeners
  switch (c.kind) {
    case 'candidate': {
      const el = state.world.election
      const cand = el.candidates.find((x) => x.guestId === c.target)
      if (!cand || el.stage === 'aftermath' || el.stage === 'quiet') { c.status = 'done'; c.result = 'The race is over.'; return }
      const opp = opposingBlocs(state, c.target)
      const resist = opp.reduce((s, id) => s + BLOC_BY_ID[id].share, 0) * 1.5
      const gain = power * 1.6 * (1 - resist) * (1 - cand.support / 80)
      cand.support = clamp(cand.support + gain, 1, 90)
      cand.coverage += 1
      for (const id of opp) blocs[id] = clamp(blocs[id] - 3, -100, 100)
      const side = guestById(state, c.target)
      const own = side ? guestBloc(side) : null
      if (own) blocs[own] = clamp(blocs[own] + 2, -100, 100)
      blocs.centrist = clamp(blocs.centrist - 1.5, -100, 100)
      blocs.independent = clamp(blocs.independent - 1, -100, 100)
      addTrait(state, 'independence', -0.4)
      break
    }
    case 'cause': {
      const ts = state.themes[c.target]
      if (!ts) { c.status = 'done'; return }
      const gain = power * 4 * (1 - ts.popularity / 100)
      ts.popularity = clamp(ts.popularity + gain, 0, 100)
      const sens = THEME_BY_ID[c.target]?.politicalSensitivity ?? 0.3
      blocs.apolitical = clamp(blocs.apolitical - sens * 1.5, -100, 100)
      addRep(state, 'political', 0.3)
      break
    }
    case 'charity': {
      const raised = Math.round(L * 0.012 * power * (0.5 + state.reputation.listeners / 100))
      c.amount = (c.amount ?? 0) + raised
      addRep(state, 'generalPublic', 0.6 * power)
      for (const b of BLOCS) blocs[b.id] = clamp(blocs[b.id] + 0.6 * power, -100, 100)
      break
    }
    case 'product': {
      const earned = Math.round(L * 0.03 * power)
      c.amount = (c.amount ?? 0) + earned
      cashFlow(state, 'sponsorship', earned)
      addTrait(state, 'independence', -0.8)
      addTrait(state, 'honesty', -0.3)
      blocs.independent = clamp(blocs.independent - 2, -100, 100)
      break
    }
    case 'investigation': {
      const research = state.player.skills.research + state.player.skills.factChecking
      c.progress = clamp(c.progress + (8 + research / 12) * (0.6 + power * 0.4), 0, 100)
      return
    }
  }
  c.progress = clamp(c.progress + 100 / c.weeks, 0, 100)
}

function finish(state: GameState, c: Campaign): void {
  c.status = 'done'
  const blocs = (state.blocs ??= emptyBlocs())
  switch (c.kind) {
    case 'candidate': c.result = 'Your campaign ran its course. The result is up to the voters.'; break
    case 'cause': c.result = `${themeName(c.target)} is higher on the agenda.`; chronicle(state, `You championed ${themeName(c.target).toLowerCase()}`, 'influence'); break
    case 'charity': {
      c.result = `Raised $${(c.amount ?? 0).toLocaleString()} for ${c.label} (fictional).`
      log(state, 'milestone', `Your listeners raised $${(c.amount ?? 0).toLocaleString()} for ${c.label}.`)
      chronicle(state, `Your fundraiser for ${c.label} raised $${(c.amount ?? 0).toLocaleString()}`, 'influence')
      break
    }
    case 'product': c.result = `Earned $${(c.amount ?? 0).toLocaleString()} promoting ${c.label}.`; break
    case 'investigation': {
      const r = new Rng(hashSeed(`investigate:${state.seed}:${c.target}:${c.startWeek}`))
      if (r.chance(0.55)) {
        c.result = `You uncovered (fictional) wrongdoing at ${c.target}. It is a big story.`
        addRep(state, 'journalists', 6); addTrait(state, 'accuracy', 3)
        blocs.independent = clamp(blocs.independent + 10, -100, 100)
        state.flags.scoopWeek = state.week
        log(state, 'milestone', `Investigation: ${c.result}`)
        chronicle(state, `Your investigation exposed ${c.target}`, 'influence')
      } else {
        c.result = `You found nothing solid on ${c.target}. You said so on air, which listeners respected.`
        addRep(state, 'journalists', 1); addTrait(state, 'honesty', 1)
        log(state, 'info', `Investigation: ${c.result}`)
      }
      break
    }
  }
}

/** Weekly: bank influence, run active campaigns. */
export function weeklyInfluence(state: GameState): void {
  state.influenceBank = clamp((state.influenceBank ?? 0) + weeklyInfluenceIncome(state), 0, INFLUENCE_CAP)
  for (const c of camps(state)) {
    if (c.status !== 'active') continue
    const cost = CAMPAIGN_INFO[c.kind].cost
    if ((state.influenceBank ?? 0) < cost) { c.status = 'stopped'; c.result = 'Ran out of influence.'; log(state, 'info', `${CAMPAIGN_INFO[c.kind].name} (${c.label}) stalled: not enough influence.`); continue }
    state.influenceBank! -= cost
    step(state, c)
    if (c.status === 'active' && c.progress >= 100) finish(state, c)
  }
  if (state.campaigns && state.campaigns.length > 30) state.campaigns.splice(0, state.campaigns.length - 30)
}
