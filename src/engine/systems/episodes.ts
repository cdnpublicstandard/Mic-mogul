import { conversationAftermath, factCheckCost } from './conversation'
import { availableCash } from './assets'
import { cashFlow } from './ledger'
import { onEpisodeSocial, promotionBoost } from './socialMedia'
import { clashingDrop, noveltyMultiplier } from './market'
import { applyEpisodeToBlocs } from './blocs'
import { recordAppearance } from './guestLife'
import { staffSkill } from './business'
import { onPublishPress } from './press'
import { onEpisodePublished } from './social'
import { clamp, type Rng } from '../rng'
import type { Episode, GameState, InterviewTurn, PoliticalVector } from '../types'
import { POLITICAL_AXES } from '../types'
import { HOURS_PER_EPISODE } from '../config'
import { THEME_BY_ID } from '../content/themes'
import { applyEpisode } from './audience'
import { addRep, addTrait, guestById, log, newId, remember, themeName, zeroVec } from './util'
import { panelBalance } from './interview'
import { episodeHeat } from './topics'
import { boostForStory, finishCoverage } from './newsroom'
import { applyFramingConsequences, framedSlant, framingOf } from './framing'
import { breach, publishBreaches } from './contracts'

export interface PublishOptions {
  title: string
  editLevel: Episode['editLevel']
  headlineStyle: Episode['headlineStyle']
  clips: number
  cutControversy: boolean
  /** 2.0 Phase 9: pay for a fact-check before release (unchallenged claims get an editor's note). */
  factCheck?: boolean
}

export function episodesThisWeek(state: GameState): number {
  return state.episodes.filter((e) => e.week === state.week).length
}

export function recordingCapacity(state: GameState): number {
  return Math.floor(state.timePlan.recording / HOURS_PER_EPISODE)
}

export function canRecord(state: GameState): string | null {
  if (state.flags.suspended) return 'Publishing is suspended while you handle a crisis.'
  if (state.activeInterview && !state.activeInterview.ended) return 'Finish the current recording first.'
  const heldNow = (state.held ?? []).filter((h) => state.bookings.find((b) => b.id === h.bookingId)?.recordedWeek === state.week).length
  if (episodesThisWeek(state) + heldNow >= recordingCapacity(state)) return `No recording time left this week. Allocate at least ${HOURS_PER_EPISODE} recording hours per episode in the weekly planner.`
  if (state.player.energy < 10) return 'You are too exhausted to record. Rest this week.'
  return null
}

/** Pre-2.0 slant (guest identity only). Kept for reference in tests; publishing uses framedSlant. */
export function episodeSlant(state: GameState, guestId: string | null, themes: string[]): PoliticalVector {
  const v = zeroVec()
  const g = guestId ? guestById(state, guestId) : undefined
  for (const a of POLITICAL_AXES) {
    let x = g ? g.politics[a] * 0.6 : state.player.outlook[a] * 0.5
    for (const t of themes) x += (THEME_BY_ID[t]?.slant[a] ?? 0) * 0.5
    v[a] = clamp(x, -1, 1)
  }
  return v
}

export function publishDraft(state: GameState, opts: PublishOptions, rng: Rng): Episode | string {
  const s = state.activeInterview
  if (!s || !s.ended) return 'Nothing to publish.'
  const g = s.guestId ? guestById(state, s.guestId) : undefined
  const factCheck = !!opts.factCheck && !!g
  if (factCheck && availableCash(state) < factCheckCost(state)) return `A fact-check costs $${factCheckCost(state).toLocaleString()}; you don’t have that much uncommitted.`
  if (factCheck) { cashFlow(state, 'production', -factCheckCost(state)); state.player.energy = clamp(state.player.energy - 3, 0, 100) }
  // contract checks happen before anything is released
  const breaches = g ? publishBreaches(state, s, opts) : []
  for (const b of breaches) breach(state, g!.id, b.kind, b.text, rng, s.bookingId)
  const exclusive = !!s.terms?.exclusiveUntil
  const m = { ...s.metrics }
  if (exclusive) m.viral = clamp(m.viral + 8, 0, 100)
  // Editing: tight edits raise quality; cutting controversial moments trades virality for safety
  if (opts.editLevel === 'tight') { m.quality = clamp(m.quality + 6, 0, 100); m.engagement = clamp(m.engagement + 4, 0, 100) }
  if (opts.editLevel === 'raw') { m.quality = clamp(m.quality - 4, 0, 100); m.credibility = clamp(m.credibility + 2, 0, 100) }
  if (opts.cutControversy) { m.controversy = Math.round(m.controversy * 0.45); m.viral = Math.round(m.viral * 0.7); addTrait(state, 'transparency', -0.5) }
  if (opts.headlineStyle === 'sensational') { m.viral = clamp(m.viral + 10, 0, 100); m.credibility = clamp(m.credibility - 6, 0, 100) }
  if (opts.headlineStyle === 'curious') m.viral = clamp(m.viral + 4, 0, 100)
  // timing: a breaking story travels; a saturated one gets lost in the noise
  const heat = episodeHeat(state, s.themes)
  m.viral = clamp(m.viral + (heat.reach - 1) * 18, 0, 100)
  // the market: overexposed guests, a rival's big release on the same topic, a feud you fired back in
  const novelty = noveltyMultiplier(state, g?.id ?? null)
  if (novelty < 1) { m.viral = Math.round(m.viral * novelty); log(state, 'info', `${g!.name} has been on several shows this month; some listeners have heard it already.`) }
  const clash = clashingDrop(state, s.themes)
  if (clash) { m.viral = Math.round(m.viral * 0.8); m.engagement = clamp(m.engagement - 3, 0, 100); log(state, 'info', `${state.competitors.find((c) => c.id === clash.rivalId)?.name ?? 'A rival'} released a big episode on the same topic this week. You competed for attention.`) }
  // a scoop from your own investigation travels
  if (typeof state.flags.scoopWeek === 'number' && state.week - (state.flags.scoopWeek as number) <= 2) { m.viral = clamp(m.viral + 12, 0, 100); m.credibility = clamp(m.credibility + 5, 0, 100); delete state.flags.scoopWeek }
  // a news story you are covering: speed matters, accuracy matters more
  const coverage = boostForStory(state, s.themes, m)
  if (state.market?.feudBoostWeek === state.week) { m.viral = clamp(m.viral + 8, 0, 100); m.controversy = clamp(m.controversy + 5, 0, 100); delete state.market.feudBoostWeek }
  const promo = promotionBoost(state, s.bookingId)
  if (promo) m.viral = clamp(m.viral + promo, 0, 100)
  if (s.audienceAsked) { m.engagement = clamp(m.engagement + 1, 0, 100); for (const seg of state.audience.segments) seg.loyal = Math.min(seg.listeners, seg.loyal * 1.002) }
  if (state.perks?.includes('social')) m.viral = clamp(Math.round(m.viral * 1.1), 0, 100)
  const clips = clamp(Math.round(opts.clips), 0, 6)
  const editor = staffSkill(state, 'editor')
  if (clips > 0 && !editor) state.player.energy = clamp(state.player.energy - clips * 1.5, 0, 100)
  if (editor) m.quality = clamp(m.quality + editor / 25, 0, 100)
  const ep: Episode = {
    id: newId(state, 'e'),
    number: state.episodes.length + 1,
    week: state.week,
    title: opts.title.trim().slice(0, 120) || (g ? `${g.name} on ${themeName(s.themes[0])}` : themeName(s.themes[0])),
    guestId: g?.id ?? null,
    themes: [...s.themes],
    metrics: m,
    editLevel: opts.editLevel,
    headlineStyle: opts.headlineStyle,
    clips,
    downloads: 0,
    newListeners: 0,
    lostListeners: 0,
    revenue: 0,
    slant: framedSlant(g, state.player.outlook, s.themes, s.stance),
    framing: g ? framingOf(s.stance) : 'neutral',
    breaches: breaches.length + (s.breaches?.length ?? 0),
    isLegend: s.isLegend,
    summary: '',
    clipMoments: s.turns.filter((t) => t.clip).length,
    revelation: s.turns.some((t) => t.revelation),
    highlight: episodeHighlight(s.turns),
    topicPhase: heat.phase,
  }
  const before = state.audience.totalListeners
  const { gained, lost } = applyEpisode(state, ep, rng)
  ep.newListeners = gained
  ep.lostListeners = lost
  ep.downloads = Math.round(state.audience.totalListeners * 0.85)
  ep.summary = `${g ? `With ${g.name}. ` : 'Solo episode. '}Quality ${Math.round(m.quality)}, +${gained.toLocaleString()} / −${lost.toLocaleString()} listeners.`
  state.episodes.push(ep)
  if (coverage) { ep.storyId = coverage.story.id; ep.storyOutcome = finishCoverage(state, ep.id, coverage, rng) }

  // Public political identity emerges from what you publish (EMA)
  const w = Math.max(0.06, 1 / (state.politicsSamples + 3))
  for (const a of POLITICAL_AXES) state.publicPolitics[a] = clamp(state.publicPolitics[a] * (1 - w) + ep.slant[a] * w, -1, 1)
  state.politicsSamples++

  // Theme saturation & popularity (industry-wide)
  for (const t of ep.themes) {
    const ts = state.themes[t]
    if (ts) ts.saturation = clamp(ts.saturation + 1.5, 0, 100)
  }

  // Reputation & traits
  applyFramingConsequences(state, ep.framing ?? 'neutral', g, m.guestSatisfaction)
  const q = m.quality
  addTrait(state, 'interviewQuality', (q - 50) / 20)
  addTrait(state, 'entertainment', (m.entertainment - 50) / 25)
  addTrait(state, 'accuracy', (m.credibility - 50) / 30)
  addTrait(state, 'fairness', g ? (m.guestSatisfaction - 50) / 30 : 0)
  addTrait(state, 'reliability', 0.4)
  addRep(state, 'listeners', (q - 50) / 25)
  addRep(state, 'podcastIndustry', (q - 55) / 40)
  addRep(state, 'journalists', (m.credibility - 55) / 40)
  if (m.controversy > 40) {
    addRep(state, 'sponsors', -(m.controversy - 40) / 15)
    addRep(state, 'generalPublic', (m.viral - m.controversy) / 40)
  }
  if (opts.headlineStyle === 'sensational') addTrait(state, 'honesty', -0.6)
  state.fame = clamp(state.fame + m.viral / 120 + (g ? g.fame / 400 : 0), 0, 100)
  if (m.viral > 70 && rng.chance(m.viral / 200)) {
    log(state, 'milestone', `“${ep.title}” is going viral!`)
    state.flags.viralEpisodes = ((state.flags.viralEpisodes as number) ?? 0) + 1
  }

  if (!g) applyEpisodeToBlocs(state, ep, undefined)
  // Guest relationship & memory
  if (g) {
    const conv = conversationAftermath(state, s, rng, factCheck)
    if (conv.factChecks) ep.factChecks = conv.factChecks
    if (conv.misinformation) ep.misinformation = conv.misinformation
    if (conv.editorNotes) ep.editorNotes = conv.editorNotes
    applyEpisodeToBlocs(state, ep, g, conv)
    recordAppearance(state, g)
    g.timesOnPlayerShow++
    g.lastAppearanceWeek = state.week
    const sat = m.guestSatisfaction
    const delta = (sat - 50) / 2.5
    remember(state, g.id, s.ended === 'walkout' ? 'Walked out of your interview.' : sat >= 70 ? 'Loved being on your show.' : sat >= 45 ? 'Had a decent time on your show.' : 'Felt badly treated on your show.', delta, (m.quality - 50) / 3, delta / 2)
    addRep(state, 'guests', (sat - 50) / 18)
    // ripple through their network: friends hear about it
    for (const cid of g.connections.slice(0, 6)) {
      if (cid === state.endgame.legendGuestId && !g.isLegendCircle) continue
      remember(state, cid, `Heard from ${g.name} about your show.`, delta / 5)
    }
    if (g.isLegendCircle && sat >= 72 && !state.endgame.referralsFromCircle.includes(g.id) && rng.chance(0.35 + (sat - 72) / 60)) {
      state.endgame.referralsFromCircle.push(g.id)
      remember(state, state.endgame.legendGuestId, `${g.name} put in a good word for you.`, 12, 6)
      log(state, 'milestone', `${g.name} mentioned your show to someone very important.`)
    }
    const b = state.bookings.find((x) => x.id === s.bookingId)
    if (b) b.status = 'completed'
    // panel and debate guests remember how they were treated too
    if (s.panel) {
      ep.coGuestIds = s.panel.guestIds.slice(1)
      ep.live = s.panel.live
      s.panel.guestIds.forEach((id, k) => {
        if (k === 0) return
        const cg = guestById(state, id)
        if (!cg) return
        recordAppearance(state, cg)
        cg.timesOnPlayerShow++
        cg.lastAppearanceWeek = state.week
        const csat = s.panel!.sats[k]
        const d2 = (csat - 50) / 2.5
        remember(state, cg.id, csat >= 65 ? 'Felt the debate on your show was fair.' : csat >= 40 ? 'Sat on a panel on your show.' : 'Felt shut out on your panel.', d2, (m.quality - 50) / 3, d2 / 2)
      })
      if (panelBalance(s.panel) >= 0.8) addTrait(state, 'fairness', 1.5)
      else if (panelBalance(s.panel) < 0.5) addTrait(state, 'fairness', -2)
    }
  }
  if (s.audienceAsked) ep.audienceQuestion = true
  onEpisodePublished(state, ep, s.ended, rng)
  onEpisodeSocial(state, ep)
  onPublishPress(state, ep, rng)
  log(state, q >= 60 ? 'good' : 'info', `Published #${ep.number} “${ep.title}”. ${ep.summary}`)
  void before
  state.activeInterview = null
  return ep
}

export const MAX_HELD = 3

/** Hold a finished recording to publish in a later week (e.g. an embargo). */
export function holdRecording(state: GameState): string | null {
  const s = state.activeInterview
  if (!s || !s.ended) return 'Nothing to hold.'
  if (!s.guestId) return 'Solo episodes cannot be held; publish or discard.'
  if ((state.held ??= []).length >= MAX_HELD) return `You can hold at most ${MAX_HELD} recordings.`
  state.held.push(s)
  state.activeInterview = null
  log(state, 'info', 'Recording held for later release.')
  return null
}

/** Bring a held recording back so it can be published. */
export function resumeHeld(state: GameState, bookingId: string): string | null {
  if (state.activeInterview) return 'Finish the current recording first.'
  const i = (state.held ?? []).findIndex((x) => x.bookingId === bookingId)
  if (i < 0) return 'Held recording not found.'
  state.activeInterview = state.held[i]
  state.held.splice(i, 1)
  return null
}

export function discardRecording(state: GameState): void {
  const s = state.activeInterview
  if (!s) return
  if (s.guestId) {
    const g = guestById(state, s.guestId)
    remember(state, s.guestId, 'You shelved their interview.', -10, -5)
    const b = state.bookings.find((x) => x.id === s.bookingId)
    if (b) b.status = 'completed'
    if (g) log(state, 'bad', `You shelved the interview with ${g.name}. They are annoyed.`)
  }
  state.activeInterview = null
}

/** The moment people will remember: a revelation, else the best invented pull quote, else the best clip. */
export function episodeHighlight(turns: InterviewTurn[]): Episode['highlight'] {
  const rev = turns.find((t) => t.revelation)
  if (rev) return { kind: 'revelation', text: rev.answer }
  const score = (t: InterviewTurn) => (t.deltas.viral ?? 0) + (t.deltas.engagement ?? 0) + (t.deltas.entertainment ?? 0)
  const best = (xs: InterviewTurn[]) => xs.reduce<InterviewTurn | null>((b, t) => (!b || score(t) > score(b) ? t : b), null)
  const q = best(turns.filter((t) => t.quote))
  if (q) return { kind: 'quote', text: q.quote! }
  const c = best(turns.filter((t) => t.clip))
  return c ? { kind: 'clip', text: c.answer } : undefined
}
