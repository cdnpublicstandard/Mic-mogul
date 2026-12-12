import { clamp, hashSeed, Rng } from '../rng'
import type { Guest, GuestClaim, GuestPersona } from '../types'
import { THEME_BY_ID } from './themes'

/**
 * Guest personalities (2.0). Deterministic per career seed and guest. Only fictional guests get
 * a persona: licensed real people and the Legend never receive invented traits, claims or history.
 */

const CAREER: Record<string, string> = {
  politician: 'elected official', formerLeader: 'elder statesperson', entrepreneur: 'founder', billionaire: 'industrialist', executive: 'executive',
  economist: 'economist', investor: 'investor', actor: 'actor', musician: 'musician', comedian: 'comedian', athlete: 'athlete', scientist: 'scientist',
  author: 'author', academic: 'academic', journalist: 'journalist', influencer: 'creator', podcaster: 'podcaster', historian: 'historian',
  activist: 'campaigner', religious: 'faith leader', medical: 'doctor', tech: 'technologist', emerging: 'rising talent',
}

/** Claim templates; {t} is the theme name. All fictional. */
const CLAIMS = [
  'says their work on {t} has already helped thousands of people',
  'insists nobody took {t} seriously until they spoke up',
  'claims the numbers on {t} have doubled in five years',
  'says they predicted the current {t} story years before anyone else',
  'claims they turned down a fortune to stay independent on {t}',
  'says most experts on {t} are quietly wrong and know it',
  'claims a single change in {t} could fix most of the problem',
  'says their critics on {t} have never read their actual work',
  'insists their approach to {t} has never failed',
  'says the official story on {t} leaves out the most important part',
]
const CONTRADICTIONS = [
  'In an interview four years ago they said almost the opposite.',
  'An old article quotes them making a much smaller claim.',
  'Their own book gives a different number.',
  'A former colleague says the timeline does not add up.',
  'A recording from an earlier event has them dismissing the idea.',
]

export function personaRng(seed: number, guestId: string): Rng {
  return new Rng(hashSeed(`persona:${seed}:${guestId}`))
}

export function makePersona(g: Guest, seed: number): GuestPersona {
  const r = personaRng(seed, g.id)
  const u = (m: number, sd = 0.18) => clamp(m + r.normal() * sd, 0, 1)
  const honesty = u(0.68 - g.controversy / 400, 0.2)
  const ego = u(0.35 + g.fame / 220, 0.18)
  const strategies: GuestPersona['mediaStrategy'][] = ['open', 'guarded', 'provocative', 'promotional']
  const mediaStrategy = g.controversy > 55 && r.chance(0.5) ? 'provocative' : g.appearanceCost > 0 && r.chance(0.5) ? 'promotional' : r.pick(strategies)
  const negotiation = r.pick(['easygoing', 'tough', 'feeAware', 'relationship'] as const)
  const goal = g.category === 'activist' || g.category === 'religious' ? 'cause' : g.category === 'emerging' ? 'fame' : r.pick(['fame', 'influence', 'money', 'legacy', 'cause', 'comeback'] as const)
  const claims: GuestClaim[] = []
  const themes = g.interests.slice(0, 3)
  const used = new Set<number>()
  for (let i = 0; i < Math.min(3, themes.length); i++) {
    let k = r.int(0, CLAIMS.length - 1)
    while (used.has(k)) k = (k + 1) % CLAIMS.length
    used.add(k)
    const roll = r.next()
    const truth: GuestClaim['truth'] = roll < honesty * 0.85 ? 'true' : roll < honesty * 0.85 + (1 - honesty) * 0.6 ? 'exaggerated' : 'false'
    const tn = (THEME_BY_ID[themes[i]]?.name ?? 'their field').toLowerCase()
    claims.push({
      id: `${g.id}-c${i}`,
      themeId: themes[i],
      text: CLAIMS[k].replace('{t}', tn),
      truth,
      contradiction: truth !== 'true' && r.chance(0.7) ? r.pick(CONTRADICTIONS) : truth === 'true' && r.chance(0.12) ? r.pick(CONTRADICTIONS) : null,
    })
  }
  return {
    intelligence: u(0.45 + g.expertise / 250),
    humour: u(g.category === 'comedian' ? 0.8 : 0.45),
    ambition: u(0.5 + (g.category === 'emerging' || g.category === 'entrepreneur' ? 0.2 : 0)),
    honesty,
    credibility: u(g.professionalReputation / 100, 0.1),
    emotionalIntelligence: u(0.5),
    ego,
    controversyTolerance: clamp(g.riskTolerance * 0.7 + u(0.3, 0.15), 0, 1),
    mediaStrategy,
    negotiation,
    goal,
    career: CAREER[g.category] ?? 'public figure',
    history: [],
    firstOnPlayerShow: null,
    claims,
    status: 'active',
  }
}

/** Fill personas for every fictional guest that lacks one. */
export function addPersonas(guests: Guest[], seed: number): void {
  for (const g of guests) if (!g.persona && !g.isReal && g.id !== 'legend') g.persona = makePersona(g, seed)
}

export const GOAL_LABEL: Record<GuestPersona['goal'], string> = {
  fame: 'wants to be better known', influence: 'wants to shape the debate', money: 'is focused on business', legacy: 'thinks about their legacy', cause: 'is driven by a cause', comeback: 'is rebuilding their reputation',
}
export const STRATEGY_LABEL: Record<GuestPersona['mediaStrategy'], string> = {
  open: 'Open and candid with the press', guarded: 'Guarded; protects their image', provocative: 'Says provocative things on purpose', promotional: 'Always selling something',
}
export const NEGOTIATION_LABEL: Record<GuestPersona['negotiation'], string> = {
  easygoing: 'Easy to book', tough: 'Drives a hard bargain', feeAware: 'Cares about the fee', relationship: 'Books with people they trust',
}

/** Short trait words a player can learn about a guest (shown once you know them a little). */
export function personaTraits(p: GuestPersona): string[] {
  const out: string[] = []
  if (p.humour > 0.7) out.push('funny')
  if (p.humour < 0.25) out.push('humourless')
  if (p.ego > 0.72) out.push('big ego')
  if (p.ego < 0.25) out.push('humble')
  if (p.intelligence > 0.75) out.push('brilliant')
  if (p.emotionalIntelligence > 0.72) out.push('warm')
  if (p.emotionalIntelligence < 0.25) out.push('prickly')
  if (p.ambition > 0.75) out.push('ambitious')
  if (p.controversyTolerance > 0.75) out.push('thick-skinned')
  if (p.controversyTolerance < 0.25) out.push('thin-skinned')
  return out
}
