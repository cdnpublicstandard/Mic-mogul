import { clamp } from '../rng'
import type { AudienceSegment, BookingFactor, Episode, GameState, Guest, PoliticalVector } from '../types'
import { POLITICAL_AXES } from '../types'
import { BLOCS, BLOC_BY_ID, type BlocId } from '../content/blocs'

/**
 * Audience blocs (2.0 Phase 4). Each bloc keeps a standing with your show (−100..100) built from
 * what you publish: the political signal of the episode, how you treated guests from each side,
 * balance, independence, fact-checking and how much politics you do. Standing shapes how much
 * each audience segment enjoys your show, how guests from that side respond to invitations, and
 * how hard influence campaigns are. Symmetric by construction: partisan blocs are mirror images,
 * and the other three judge behaviour, never direction. See docs/POLITICAL_ENGINE.md.
 */

export type BlocStanding = Record<BlocId, number>
export function emptyBlocs(): BlocStanding {
  return Object.fromEntries(BLOCS.map((b) => [b.id, 0])) as BlocStanding
}

const dot = (a: PoliticalVector, b: PoliticalVector) => POLITICAL_AXES.reduce((s, k) => s + a[k] * b[k], 0)
const norm2 = (a: PoliticalVector) => dot(a, a)
/** Lean of a vector toward a partisan bloc's centre, roughly −1..1. */
export function leanToward(v: PoliticalVector, id: BlocId): number {
  const c = BLOC_BY_ID[id].centre
  const n = norm2(c)
  return n ? clamp(dot(v, c) / n, -1.5, 1.5) : 0
}
/** How political a signal is: 0 (none) to about 1. */
export function politicalIntensity(v: PoliticalVector): number {
  return clamp(Math.sqrt(POLITICAL_AXES.filter((k) => k !== 'openness' && k !== 'evidence' && k !== 'engagement').reduce((s, k) => s + v[k] * v[k], 0)) / 1.2, 0, 1)
}
const PARTISAN: BlocId[] = ['progressive', 'conservative', 'libertarian', 'populist']

export interface BlocReading { id: BlocId; delta: number; why: string }

/** How each bloc reads one episode. Pure: returns deltas, does not change state. */
export function readEpisode(ep: Episode, g: Guest | undefined, extra: { factChecks?: number; misinformation?: number } = {}): BlocReading[] {
  const out: BlocReading[] = []
  const framing = ep.framing ?? 'neutral'
  const intensity = politicalIntensity(ep.slant)
  for (const id of PARTISAN) {
    const b = BLOC_BY_ID[id]
    const lean = leanToward(ep.slant, id)
    let d = lean * 9 * b.political
    let why = lean > 0.15 ? 'the episode leaned their way' : lean < -0.15 ? 'the episode leaned the other way' : ''
    if (g) {
      const side = leanToward(g.politics, id)
      if (side > 0.3) {
        if (framing === 'endorse' || framing === 'promote') { d += framing === 'promote' ? 4 : 3; why = 'you championed one of their own' }
        if (framing === 'challenge') { d -= 3; why = 'you went after one of their own' }
      } else if (side < -0.3) {
        if (framing === 'endorse' || framing === 'promote') { d -= framing === 'promote' ? 5 : 4; why = 'you championed the other side' }
        if (framing === 'challenge') { d += 3; why = 'you challenged the other side' }
      }
    }
    out.push({ id, delta: d, why })
  }
  // centrists reward balance and fair questioning
  {
    let d = (0.3 - intensity) * 8
    if (framing === 'neutral' || framing === 'investigate') d += 1.5
    if (framing === 'promote') d -= 3
    out.push({ id: 'centrist', delta: d, why: d >= 0 ? 'it felt balanced' : 'it felt one-sided' })
  }
  // independents reward tough questions for the powerful and checking facts
  {
    let d = -0.5
    if (g && g.fame >= 50 && (framing === 'challenge' || framing === 'investigate')) d += 4
    if (framing === 'promote') d -= 3
    d += (extra.factChecks ?? 0) * 2.5 - (extra.misinformation ?? 0) * 4
    if (ep.headlineStyle === 'sensational') d -= 1
    out.push({ id: 'independent', delta: d, why: d >= 0 ? 'you held people to account' : 'it felt like spin' })
  }
  // people who are not into politics want good entertainment, not campaigns
  {
    const d = (0.25 - intensity) * 7 + (ep.metrics.entertainment - 50) / 12
    out.push({ id: 'apolitical', delta: d, why: d >= 0 ? 'it was fun to listen to' : 'too much politics' })
  }
  return out
}

/** Apply an episode's bloc reactions. Standing builds slowly and saturates. */
export function applyEpisodeToBlocs(state: GameState, ep: Episode, g: Guest | undefined, extra: { factChecks?: number; misinformation?: number } = {}): BlocReading[] {
  const blocs = (state.blocs ??= emptyBlocs())
  const r = readEpisode(ep, g, extra)
  for (const x of r) {
    const cur = blocs[x.id]
    // harder to move a bloc further in the direction it already leans
    const damp = Math.sign(x.delta) === Math.sign(cur) ? 1 - Math.abs(cur) / 130 : 1
    blocs[x.id] = clamp(cur + x.delta * 0.6 * damp, -100, 100)
  }
  return r
}

/** Weekly: memories fade toward neutral. */
export function weeklyBlocs(state: GameState): void {
  const blocs = (state.blocs ??= emptyBlocs())
  for (const b of BLOCS) blocs[b.id] = Math.round(blocs[b.id] * 0.985 * 100) / 100
}

/** Bloc mix of an audience segment (weights sum to 1). Partisan blocs by distance; the rest by how political the segment is. */
export function segmentBlocWeights(seg: AudienceSegment): Record<BlocId, number> {
  const w = {} as Record<BlocId, number>
  let total = 0
  const engaged = Math.abs(seg.politics.engagement)
  for (const b of BLOCS) {
    let x: number
    if (PARTISAN.includes(b.id)) x = b.share * Math.exp(Math.max(0, leanToward(seg.politics, b.id)) * 3) * (0.5 + engaged)
    else if (b.id === 'apolitical') x = b.share * (1.5 - engaged)
    else x = b.share * (0.6 + seg.politics.openness * 0.4 + 0.4)
    w[b.id] = x
    total += x
  }
  for (const b of BLOCS) w[b.id] /= total
  return w
}

/** Appeal adjustment for a segment from the blocs it belongs to: about ±0.06. */
export function segmentBlocAppeal(state: GameState, seg: AudienceSegment): number {
  const blocs = state.blocs
  if (!blocs) return 0
  const w = segmentBlocWeights(seg)
  let s = 0
  for (const b of BLOCS) s += w[b.id] * blocs[b.id]
  return clamp(s / 100, -1, 1) * 0.06
}

/** Which partisan bloc a guest belongs to, if clearly any. */
export function guestBloc(g: Guest): BlocId | null {
  let best: BlocId | null = null
  let bestV = 0.45
  for (const id of PARTISAN) { const l = leanToward(g.politics, id); if (l > bestV) { bestV = l; best = id } }
  return best
}

export function blocBookingFactor(state: GameState, g: Guest): BookingFactor | null {
  const id = guestBloc(g)
  if (!id || !state.blocs) return null
  const s = state.blocs[id]
  if (s < -30) return { label: `${BLOC_BY_ID[id].name} distrust your show`, impact: Math.round(Math.max(-12, s * 0.2)), visible: true }
  if (s > 30) return { label: `${BLOC_BY_ID[id].name} like your show`, impact: Math.round(Math.min(6, s * 0.1)), visible: true }
  return null
}
