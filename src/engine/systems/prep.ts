import { clamp, hashSeed, Rng } from '../rng'
import type { Booking, GameState, Guest, InterviewSession, InterviewTurn, QuestionCategory } from '../types'
import { guestById, isProtected, themeName } from './util'

/**
 * Phase 3 — advanced interviews: prep packs, hidden stories (revelations), callbacks,
 * clip moments and "reading the room". See docs/INTERVIEW_ENGINE.md.
 */

export type PrepFocus = 'background' | 'opposition' | 'facts' | 'rapport'

export const PREP_PACKS: Record<PrepFocus, { label: string; desc: string; energy: number; cost: number }> = {
  background: { label: 'Background dossier', desc: 'Their life story. Personal and emotional questions land at lower trust, and you may learn what story they have never told.', energy: 6, cost: 0 },
  opposition: { label: 'Opposition research', desc: 'Their critics’ best arguments. Challenging and adversarial questions hurt less and build more credibility.', energy: 7, cost: 0 },
  facts: { label: 'Fact sheet', desc: 'Numbers and sources. Evidence and technical questions give more information.', energy: 5, cost: 0 },
  rapport: { label: 'Pre-interview call', desc: 'A friendly call beforehand. Start the interview with a little more trust.', energy: 4, cost: 0 },
}
export const MAX_PACKS = 2
/** 2.0 Phase 11: the final interview allows more preparation (step 9 of the road). */
export const LEGEND_PACKS = 4

export function prepareBooking(state: GameState, bookingId: string, focus: PrepFocus): string | null {
  const b = state.bookings.find((x) => x.id === bookingId)
  if (!b || b.status !== 'scheduled') return 'Booking not found.'
  const packs = (b.prepPacks ??= [])
  if (packs.includes(focus)) return 'You already prepared that.'
  const max = b.isLegend ? LEGEND_PACKS : MAX_PACKS
  if (packs.length >= max) return `At most ${max} prep packs for this interview.`
  const p = PREP_PACKS[focus]
  if (state.player.energy < p.energy + 5) return 'Too tired to prepare properly this week.'
  state.player.energy = clamp(state.player.energy - p.energy, 0, 100)
  packs.push(focus)
  if (focus === 'background') {
    const story = hiddenStory(state, b.guestId)
    if (story) b.storyHint = `${story.hint} Ask a ${story.category} question about ${themeName(story.themeId).toLowerCase()} once they trust you.`
  }
  return null
}

export interface HiddenStory { themeId: string; category: QuestionCategory; minTrust: number; hint: string }

const STORY_CATS: QuestionCategory[] = ['personal', 'emotional', 'investigative', 'philosophical']
const HINTS = [
  'An old colleague says there is a story they have never told publicly.',
  'Their early career has a gap nobody has asked about.',
  'A friend hints at a turning point they keep private.',
  'There is a decision they made years ago that still shapes them.',
]

/** Deterministic per career and guest; most guests with interests have one. */
export function hiddenStory(state: GameState, guestId: string): HiddenStory | null {
  const g = guestById(state, guestId)
  if (!g || !g.interests.length || isProtected(g)) return null
  const rng = new Rng(hashSeed(`story:${state.seed}:${g.id}`))
  if (!rng.chance(0.8)) return null
  return {
    themeId: rng.pick(g.interests),
    category: rng.pick(STORY_CATS),
    minTrust: rng.int(55, 75),
    hint: rng.pick(HINTS),
  }
}

/** Applied by startInterview. */
export function applyPrepAtStart(s: InterviewSession, b: Booking): void {
  const packs = b.prepPacks ?? []
  s.prepPacks = [...packs]
  if (packs.includes('rapport')) s.trust = clamp(s.trust + 6, 0, 100)
  s.prep = clamp(s.prep + packs.length * 6, 0, 100)
}

/** Multipliers on a turn's raw profile from prep packs. */
export function prepModifiers(s: InterviewSession, cat: InterviewTurn['category']): { satAdd: number; infoMult: number; credAdd: number; trustAdd: number } {
  const packs = s.prepPacks ?? []
  const out = { satAdd: 0, infoMult: 1, credAdd: 0, trustAdd: 0 }
  if (packs.includes('background') && (cat === 'personal' || cat === 'emotional')) { out.satAdd += 3; out.trustAdd += 3 }
  if (packs.includes('opposition') && (cat === 'challenging' || cat === 'adversarial')) { out.satAdd += 4; out.credAdd += 3 }
  if (packs.includes('facts') && (cat === 'evidence' || cat === 'technical')) { out.infoMult = 1.4; out.credAdd += 1.5 }
  return out
}

/** Checks for a revelation on this turn; returns the bonus text if it happened. */
export function checkRevelation(state: GameState, s: InterviewSession, g: Guest | undefined, cat: InterviewTurn['category']): string | null {
  if (!g || s.revealed) return null
  const story = hiddenStory(state, g.id)
  if (!story || story.category !== cat || story.themeId !== s.currentTheme || s.trust < story.minTrust) return null
  s.revealed = true
  const m = s.metrics
  m.information = clamp(m.information + 8, 0, 100)
  m.engagement = clamp(m.engagement + 6, 0, 100)
  m.viral = clamp(m.viral + 9, 0, 100)
  m.guestSatisfaction = clamp(m.guestSatisfaction + 4, 0, 100)
  return `${g.name.split(' ')[0]} goes quiet, then tells a story they have never told on any show. This is the moment people will remember.`
}

/** A callback to an earlier strong answer; once per interview. */
export function callbackAvailable(s: InterviewSession): boolean {
  return !s.callbackUsed && s.round >= 3 && s.turns.some((t, i) => i < s.turns.length - 1 && isStrong(t))
}

export function isStrong(t: InterviewTurn): boolean {
  const d = t.deltas
  return (d.engagement ?? 0) + (d.information ?? 0) + (d.entertainment ?? 0) > 12 || !!t.revelation
}

export function isClipMoment(t: InterviewTurn): boolean {
  const d = t.deltas
  return !!t.revelation || (d.viral ?? 0) >= 5 || (d.engagement ?? 0) + (d.entertainment ?? 0) >= 12
}

/** Visible signal of guest mood, sharper with emotional intelligence. */
export function readTheRoom(state: GameState, s: InterviewSession): string {
  if (!s.guestId) return ''
  const ei = state.player.skills.emotionalIntelligence
  const t = s.trust
  if (ei < 25) return t < 25 ? 'They seem a bit tense.' : 'Hard to read them.'
  if (t < 20) return 'They are close to walking out. Ease off.'
  if (t < 40) return 'They are guarded. Personal questions will probably bounce off.'
  if (t < 65) return 'They are comfortable, but still careful.'
  return 'They trust you. This is the time for the deeper questions.'
}

/** Effective clips: cut from real moments count fully; padding clips count for little. */
export function effectiveClips(clips: number, moments: number): number {
  return Math.min(clips, moments) + Math.max(0, clips - moments) * 0.3
}
