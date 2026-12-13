import { clamp, hashSeed, Rng } from '../rng'
import type { Booking, BreachKind, GameState, Guest, GuestTerms, InterviewSession } from '../types'
import type { PublishOptions } from './episodes'
import { fileLawsuit } from './press'
import { addRep, addTrait, guestById, log, remember, themeName } from './util'
import { guestHeat } from './topics'

/**
 * Guest contracts (2.0). Every accepted booking carries negotiated terms. They are enforced
 * the same way in Quick and In-depth play: the team follows them automatically in Quick
 * mode, and an In-depth player can knowingly break them and face the consequences.
 * See docs/GUEST_SYSTEM.md ("Contracts").
 */

/** What the player can offer to make a yes more likely. */
export interface InviteSweeteners {
  /** Let them approve the edit (no sensational packaging). */
  editApproval?: boolean
  /** Record wherever suits them; you pay travel. */
  travel?: boolean
  /** Ask for an exclusive: they will not appear elsewhere until you publish. */
  exclusive?: boolean
}

export function noTerms(): GuestTerms {
  return { bannedThemes: [], maxRounds: null, editRights: 'none', embargoUntil: null, publishBy: null, exclusiveUntil: null, location: 'studio', plug: null }
}

const PLUGS: Record<string, string> = {
  author: 'their new book', actor: 'their new film', musician: 'their new album', comedian: 'their comedy special', entrepreneur: 'their company’s launch',
  billionaire: 'their foundation', tech: 'their new product', athlete: 'their documentary', influencer: 'their new brand', politician: 'their campaign',
  formerLeader: 'their memoir', scientist: 'their new study', medical: 'their health book', investor: 'their new fund', podcaster: 'their own show',
  journalist: 'their investigation', historian: 'their new book', economist: 'their new report', activist: 'their campaign', academic: 'their new book',
  executive: 'their company’s rebrand', religious: 'their retreat', emerging: 'their first big project',
}

export function travelCost(g: Guest): number {
  return Math.round(250 + g.fame * 25)
}

/** The terms a guest's team asks for. Deterministic per guest, booking week and career. */
export function proposeTerms(state: GameState, g: Guest, themes: string[], week: number, sweet: InviteSweeteners = {}): GuestTerms {
  const rng = new Rng(hashSeed(`terms:${state.seed}:${g.id}:${state.week}`))
  const t = noTerms()
  const ego = g.persona?.ego ?? g.fame / 100
  // topics they refuse, unless you both agreed to discuss them
  const refuse = g.sensitiveTopics.filter((x) => !themes.includes(x))
  if (refuse.length && (g.fame > 35 || g.riskTolerance < 0.45)) t.bannedThemes = refuse.slice(0, 2)
  // busy, famous guests limit their time
  if (g.fame >= 60 || ego > 0.75) t.maxRounds = g.fame >= 80 ? 5 : 6
  // edit rights
  if (sweet.editApproval) t.editRights = 'approval'
  else if (g.controversy > 60 || (g.persona?.mediaStrategy === 'guarded')) t.editRights = 'noCuts'
  else if (g.prefersFriendly > 0.7 && g.fame > 40) t.editRights = 'approval'
  // a current project to promote, with a launch date
  const promoting = (g.promoUntil ?? -1) >= week || (g.fame > 40 && rng.chance(0.25 + guestHeat(state, g.interests) * 0.1))
  if (promoting) {
    t.plug = PLUGS[g.category] ?? 'their latest project'
    if (rng.chance(0.45)) t.embargoUntil = week + rng.int(1, 2)
  }
  if (rng.chance(0.25) || t.plug) t.publishBy = Math.max(week + 3, (t.embargoUntil ?? 0) + 2)
  // location
  if (sweet.travel) t.location = 'theirs'
  else if (g.fame >= 72 && rng.chance(0.6)) t.location = 'remote'
  if (sweet.exclusive) t.exclusiveUntil = Math.max(week + 2, t.publishBy ?? week + 3)
  return t
}

/** Score effect of the sweeteners on an invitation, with a label for the breakdown. */
export function sweetenerFactors(state: GameState, g: Guest, sweet: InviteSweeteners): { label: string; impact: number }[] {
  const out: { label: string; impact: number }[] = []
  if (sweet.editApproval) out.push({ label: 'You offered edit approval', impact: 4 + Math.round(g.prefersFriendly * 6 + (g.persona?.ego ?? 0.5) * 4) })
  if (sweet.travel) out.push({ label: 'You offered to come to them', impact: 3 + Math.round(g.fame / 14) })
  if (sweet.exclusive) out.push({ label: 'You asked for an exclusive', impact: -4 - Math.round(g.fame / 12) })
  void state
  return out
}

export function termsSummary(t: GuestTerms | undefined, nowWeek: number): string[] {
  if (!t) return []
  const out: string[] = []
  if (t.bannedThemes.length) out.push(`Off-limits: ${t.bannedThemes.map(themeName).join(', ')}`)
  if (t.maxRounds) out.push(`Length: ${t.maxRounds} questions (about ${t.maxRounds * 8} minutes)`)
  if (t.editRights === 'noCuts') out.push('No cuts: publish lightly edited or raw, nothing removed')
  if (t.editRights === 'approval') out.push('Edit approval: no sensational headline')
  if (t.plug) out.push(`Mention ${t.plug}`)
  if (t.embargoUntil !== null && t.embargoUntil > nowWeek) out.push(`Do not publish before ${weeksFrom(t.embargoUntil, nowWeek)}`)
  if (t.publishBy !== null) out.push(`Publish by ${weeksFrom(t.publishBy, nowWeek)}`)
  if (t.exclusiveUntil !== null) out.push(`Exclusive: they skip other shows until ${weeksFrom(t.exclusiveUntil, nowWeek)}`)
  if (t.location === 'remote') out.push('Recorded remotely')
  if (t.location === 'theirs') out.push('Recorded at their place (you pay travel)')
  return out
}

function weeksFrom(w: number, now: number): string {
  const d = w - now
  return d < 0 ? `${-d} weeks ago` : d === 0 ? 'this week' : d === 1 ? 'next week' : `in ${d} weeks`
}

/** Applied by startInterview. */
export function applyTermsAtStart(state: GameState, s: InterviewSession, b: Booking, g: Guest): void {
  const t = b.terms
  if (!t) return
  s.terms = t
  s.breaches = []
  if (t.maxRounds) s.maxRounds = Math.min(s.maxRounds, t.maxRounds)
  if (t.location === 'remote') { s.trust = clamp(s.trust - 4, 0, 100) }
  if (t.location === 'theirs') {
    s.trust = clamp(s.trust + 6, 0, 100)
    state.flags.weekGuestFees = ((state.flags.weekGuestFees as number) ?? 0) + travelCost(g)
    state.player.energy = clamp(state.player.energy - 5, 0, 100)
  }
  // the topic you start on must be allowed
  if (t.bannedThemes.includes(s.currentTheme)) {
    const ok = s.themes.find((x) => !t.bannedThemes.includes(x)) ?? g.interests.find((x) => !t.bannedThemes.includes(x))
    if (ok) s.currentTheme = ok
  }
}

/** Remote recordings sound worse. */
export function locationQualityPenalty(s: InterviewSession): number {
  return s.terms?.location === 'remote' ? 5 : 0
}

/** Publishing checks: returns the breaches this publish would cause. */
export function publishBreaches(state: GameState, s: InterviewSession, opts: Pick<PublishOptions, 'editLevel' | 'cutControversy' | 'headlineStyle'>): { kind: BreachKind; text: string }[] {
  const t = s.terms
  if (!t) return []
  const out: { kind: BreachKind; text: string }[] = []
  if (t.editRights === 'noCuts' && (opts.editLevel === 'tight' || opts.cutControversy)) out.push({ kind: 'edit', text: 'They were promised no cuts.' })
  if (t.editRights === 'approval' && opts.headlineStyle === 'sensational') out.push({ kind: 'edit', text: 'They have edit approval and would never sign off a sensational headline.' })
  if (t.embargoUntil !== null && state.week < t.embargoUntil) out.push({ kind: 'date', text: 'Publishing before the agreed date.' })
  if (t.publishBy !== null && state.week > t.publishBy) out.push({ kind: 'date', text: 'Publishing after the agreed deadline.' })
  if (t.plug && !s.plugged) out.push({ kind: 'plug', text: `You never mentioned ${t.plug}.` })
  return out
}

/** Bring publish options into line with the terms (used by Quick mode and bots). */
export function compliantOptions<T extends Pick<PublishOptions, 'editLevel' | 'cutControversy' | 'headlineStyle'>>(s: InterviewSession | null, opts: T): T {
  const t = s?.terms
  if (!t) return opts
  const o = { ...opts }
  if (t.editRights === 'noCuts') { if (o.editLevel === 'tight') o.editLevel = 'light'; o.cutControversy = false }
  if (t.editRights === 'approval' && o.headlineStyle === 'sensational') o.headlineStyle = 'curious'
  return o
}

/** Must this recording wait (embargo)? */
export function mustHold(state: GameState, s: InterviewSession | null): boolean {
  return !!s?.terms && s.terms.embargoUntil !== null && state.week < s.terms.embargoUntil
}

const SEVERITY: Record<BreachKind, number> = { topic: 1, length: 0.45, edit: 1, date: 0.7, plug: 0.6 }

/** Consequences of breaking a term: the guest, their agent and their friends remember. */
export function breach(state: GameState, guestId: string, kind: BreachKind, text: string, rng: Rng, bookingId?: string): void {
  const g = guestById(state, guestId)
  if (!g) return
  const sev = SEVERITY[kind] * (0.6 + g.fame / 100)
  remember(state, g.id, `You broke your agreement: ${text}`, -18 * sev, -8 * sev, -6 * sev)
  addRep(state, 'guests', -2.5 * sev)
  addRep(state, 'podcastIndustry', -1 * sev)
  addTrait(state, 'reliability', -2.5 * sev)
  addTrait(state, 'commercialReliability', -1 * sev)
  if (g.agentId) remember(state, g.agentId, `Broke terms with ${g.name}.`, -12 * sev)
  for (const cid of g.connections.slice(0, 4)) remember(state, cid, `Heard you broke your word to ${g.name}.`, -3 * sev)
  state.flags.contractBreaches = ((state.flags.contractBreaches as number) ?? 0) + 1
  const b = bookingId ? state.bookings.find((x) => x.id === bookingId) : undefined
  if (b) (b.breaches ??= []).push({ kind, week: state.week, text })
  log(state, 'bad', `Contract breach with ${g.name}: ${text}`)
  // serious breaches with well-known guests can end up in court
  if ((kind === 'edit' || kind === 'date' || kind === 'topic') && g.fame >= 45 && rng.chance(0.12 + g.fame / 400)) {
    fileLawsuit(state, { title: `${g.name} sues for breach of the interview agreement`, againstPlayer: true, claim: 3_000 + g.fame * 180, merit: 0.65, weeks: 8 })
  }
}

/** Weekly: held recordings past their deadline, and rivals honouring exclusives. */
export function weeklyContracts(state: GameState, rng: Rng): void {
  for (const s of state.held ?? []) {
    if (s.terms?.publishBy !== null && s.terms?.publishBy !== undefined && state.week > s.terms.publishBy && !(s.breaches ?? []).some((x) => x.kind === 'date')) {
      ;(s.breaches ??= []).push({ kind: 'date', week: state.week, text: 'Missed the publication deadline.' })
      breach(state, s.guestId, 'date', 'missed the agreed publication deadline.', rng, s.bookingId)
    }
  }
  // stale held recordings are shelved after 8 weeks
  const keep: InterviewSession[] = []
  for (const s of state.held ?? []) {
    const age = state.week - (state.bookings.find((b) => b.id === s.bookingId)?.recordedWeek ?? state.week)
    if (age > 8) {
      remember(state, s.guestId, 'You never released their interview.', -10, -5)
      log(state, 'bad', 'A held recording went stale and was shelved.')
    } else keep.push(s)
  }
  state.held = keep
}

/** True if the guest has promised a rival-free window to the player. */
export function underExclusive(state: GameState, guestId: string): boolean {
  return state.bookings.some((b) => b.guestId === guestId && b.terms?.exclusiveUntil != null && b.terms.exclusiveUntil >= state.week && b.status !== 'cancelled')
}
