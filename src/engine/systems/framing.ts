import { clamp } from '../rng'
import type { Framing, GameState, Guest, InterviewTurn, PoliticalVector, StanceTally } from '../types'
import { POLITICAL_AXES } from '../types'
import { THEME_BY_ID } from '../content/themes'
import { addTrait, politicalDistance, zeroVec } from './util'

/**
 * Interview framing (2.0). The public reads your politics from what you actually do with a
 * guest, not from who the guest is. Hosting someone is not endorsing them:
 *  - neutral: you let them speak and ask open questions; little political signal.
 *  - challenge: you push back; you are read as standing apart from their position.
 *  - endorse: you agree on air; you are read as sharing their position.
 *  - investigate: you test claims with evidence; credibility, almost no partisan signal.
 *  - promote: you actively sell their cause or project; strongest signal, costs independence.
 * Symmetric by construction: the same rules apply to every position on every axis.
 */

export const FRAMING_LABEL: Record<Framing, string> = {
  neutral: 'Neutral interview', challenge: 'Challenged the guest', endorse: 'Endorsed the guest', investigate: 'Investigated the claims', promote: 'Promoted the guest',
}
export const FRAMING_HINT: Record<Framing, string> = {
  neutral: 'You let them make their case. People who disagree with the guest mostly will not hold it against you.',
  challenge: 'You pushed back. Fans of the guest may be annoyed; their critics will like you more.',
  endorse: 'You agreed with them on air. You will be seen as sharing their views.',
  investigate: 'You tested their claims. Good for credibility with everyone, light political signal.',
  promote: 'You actively sold their position or project. Strong signal, and you look less independent.',
}

export function emptyStance(): StanceTally {
  return { challenge: 0, endorse: 0, investigate: 0, promote: 0, neutral: 0, hostOpinion: 0 }
}

/** What a single move says about the host's stance toward the guest. */
export function stanceOfTurn(cat: InterviewTurn['category'] | 'endorse' | 'promote' | 'plug', g: Guest | undefined, hostOutlook: PoliticalVector): Partial<StanceTally> {
  switch (cat) {
    case 'challenging': return { challenge: 1 }
    case 'adversarial': return { challenge: 1.4 }
    case 'investigative': return { investigate: 1 }
    case 'evidence': return { investigate: 1.2 }
    case 'endorse': return { endorse: 1.3 }
    case 'promote': return { promote: 1.5 }
    case 'plug': return { promote: 0.6 }
    case 'political': {
      // the host puts their own view on the table: agreement or disagreement depends on the gap
      const d = g ? politicalDistance(g.politics, hostOutlook) : 0.5
      return d < 0.35 ? { endorse: 0.6, hostOpinion: 1 } : { challenge: 0.6, hostOpinion: 1 }
    }
    case 'controversial': return { neutral: 0.5, hostOpinion: 0.3 }
    default: return { neutral: 1 }
  }
}

export function addStance(t: StanceTally, d: Partial<StanceTally>): void {
  for (const k of Object.keys(d) as (keyof StanceTally)[]) t[k] += d[k] ?? 0
}

export function framingOf(t: StanceTally | undefined): Framing {
  if (!t) return 'neutral'
  const total = t.challenge + t.endorse + t.investigate + t.promote + t.neutral
  if (total <= 0) return 'neutral'
  const share = (x: number) => x / total
  if (share(t.promote) >= 0.18) return 'promote'
  const top = (['challenge', 'endorse', 'investigate'] as const).map((k) => ({ k, v: share(t[k]) })).sort((a, b) => b.v - a.v)[0]
  if (top.v >= 0.25) return top.k
  return 'neutral'
}

/**
 * The political signal an episode sends. Guest position is weighted by what you did with it;
 * the host's own outlook only shows when you voice opinions; topics add a small base signal.
 */
export function framedSlant(guest: Guest | undefined, hostOutlook: PoliticalVector, themes: string[], t: StanceTally | undefined): PoliticalVector {
  const v = zeroVec()
  const total = t ? Math.max(1, t.challenge + t.endorse + t.investigate + t.promote + t.neutral) : 1
  const sh = (x: number) => (t ? x / total : 0)
  // weight on the guest's own position: neutral hosting carries a little association
  const guestW = guest ? 0.14 + sh(t?.endorse ?? 0) * 0.75 + sh(t?.promote ?? 0) * 1.0 - sh(t?.challenge ?? 0) * 0.45 - sh(t?.investigate ?? 0) * 0.1 : 0
  const opinionW = guest ? clamp((t?.hostOpinion ?? 0) / total, 0, 1) * 0.5 : 0.5
  for (const a of POLITICAL_AXES) {
    let x = guest ? guest.politics[a] * guestW + hostOutlook[a] * opinionW : hostOutlook[a] * 0.5
    for (const th of themes) x += (THEME_BY_ID[th]?.slant[a] ?? 0) * 0.25
    v[a] = clamp(x, -1, 1)
  }
  // partisanship and openness follow the manner, not the side
  if (guest && t) {
    v.partisanship = clamp(v.partisanship + sh(t.endorse + t.promote) * 0.6 - sh(t.investigate + t.neutral) * 0.25, -1, 1)
    v.openness = clamp(v.openness + sh(t.neutral + t.investigate) * 0.3 - sh(t.promote) * 0.3, -1, 1)
    v.evidence = clamp(v.evidence + sh(t.investigate) * 0.5, -1, 1)
  }
  return v
}

/** Reputation consequences of how you framed a guest. */
export function applyFramingConsequences(state: GameState, framing: Framing, guest: Guest | undefined, guestSatisfaction: number): void {
  if (!guest) return
  const contested = guest.controversy > 55 || Math.abs(guest.politics.partisanship) > 0.5
  switch (framing) {
    case 'challenge':
      addTrait(state, 'independence', 1.2)
      addTrait(state, 'fairness', guestSatisfaction >= 45 ? 0.6 : -0.8)
      break
    case 'endorse':
      addTrait(state, 'independence', contested ? -1.6 : -0.6)
      break
    case 'promote':
      addTrait(state, 'independence', -2.2)
      addTrait(state, 'honesty', contested ? -0.8 : -0.2)
      break
    case 'investigate':
      addTrait(state, 'accuracy', 1)
      addTrait(state, 'independence', 0.8)
      break
    case 'neutral':
      addTrait(state, 'fairness', 0.3)
      break
  }
}
