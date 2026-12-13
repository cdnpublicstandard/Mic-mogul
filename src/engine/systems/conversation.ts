import { clamp, hashSeed, Rng } from '../rng'
import type { GameState, Guest, GuestClaim, InterviewSession, InterviewTurn } from '../types'
import { addRep, addTrait, guestById, isProtected, log, rel } from './util'
import { openCrisis } from './crisis'

/**
 * Conversation layer (2.0). Guests make claims (some true, some exaggerated, some false),
 * drop unexpected threads worth chasing, and remember earlier appearances. The host decides
 * what to test, what to let pass and what to pursue. Truth is hidden; research, prep packs
 * and earlier statements give clues. Deterministic. See docs/INTERVIEW_ENGINE.md.
 */

export interface Mods { sat: number; eng: number; cred: number; ent: number; info: number; viral: number; contro: number; trust: number }

const HOOKS = [
  'mentions, almost in passing, a phone call that changed everything',
  'starts to say something about why they really left their last job, then stops',
  'laughs about a mistake that nearly ended their career',
  'hints at a falling-out nobody has written about',
  'brings up a person who shaped them and goes quiet for a second',
  'drops a detail about how the deal actually got done',
]

export function claimById(g: Guest | undefined, id: string | null | undefined): GuestClaim | undefined {
  return id ? g?.persona?.claims.find((c) => c.id === id) : undefined
}

/** Contradictions are on file when you researched them or packed opposition research. */
export function contradictionKnown(state: GameState, s: InterviewSession, c: GuestClaim): boolean {
  if (!c.contradiction) return false
  const packs = s.prepPacks ?? []
  return packs.includes('opposition') || (state.researchBank[s.guestId] ?? 0) >= 40 || s.prep >= 70
}

/** A visible clue about a claim. Never states the truth outright. */
export function claimHint(state: GameState, s: InterviewSession, c: GuestClaim): string {
  if (contradictionKnown(state, s, c)) return `You have something on file: ${c.contradiction}`
  if ((s.prepPacks ?? []).includes('facts') && c.truth !== 'true') {
    const r = new Rng(hashSeed(`hint:${state.seed}:${c.id}`))
    if (r.chance(0.65)) return 'This does not match your fact sheet.'
  }
  if (s.prep >= 55 && c.truth === 'true') return 'From your research, this sounds about right.'
  return 'You cannot tell yet whether this holds up.'
}

/** Personality shapes how each kind of question lands. Applied to a turn's raw profile. */
export function personaMods(g: Guest | undefined, cat: InterviewTurn['category'], p: Mods): void {
  const ps = g?.persona
  if (!ps) return
  switch (cat) {
    case 'humorous': p.sat *= 0.5 + ps.humour; p.ent *= 0.6 + ps.humour * 0.8; break
    case 'challenging': case 'adversarial':
      if (p.sat < 0) p.sat *= 0.6 + ps.ego * 0.8
      if (p.trust < 0) p.trust *= 0.6 + ps.ego * 0.8
      break
    case 'friendly': case 'endorse': p.sat *= 0.7 + ps.ego * 0.6; break
    case 'technical': case 'philosophical': p.info *= 0.7 + ps.intelligence * 0.6; break
    case 'emotional': case 'personal': p.eng *= 0.6 + ps.emotionalIntelligence * 0.8; if (p.sat < 0) p.sat *= 1.3 - ps.emotionalIntelligence * 0.6; break
    case 'controversial': p.sat += (ps.controversyTolerance - 0.5) * 8; p.viral *= ps.mediaStrategy === 'provocative' ? 1.3 : 1; break
    case 'plug': case 'promote': if (ps.mediaStrategy === 'promotional') { p.sat += 3; p.trust += 2 } break
  }
}

/** Testing the open claim: challenge it directly, ask for evidence, or confront with a contradiction. */
export function testClaim(state: GameState, s: InterviewSession, g: Guest, mode: 'challenge' | 'evidence' | 'contradiction'): { mods: Mods; text: string; result: 'held' | 'walkedBack' | 'exposed' | 'unfair' } | null {
  const c = claimById(g, s.openClaim)
  if (!c) return null
  const ps = g.persona!
  const first = g.name.split(' ')[0]
  const m: Mods = { sat: 0, eng: 0, cred: 0, ent: 0, info: 0, viral: 0, contro: 0, trust: 0 }
  const skill = state.player.skills
  let result: 'held' | 'walkedBack' | 'exposed' | 'unfair'
  let text: string
  if (mode === 'contradiction' && contradictionKnown(state, s, c)) {
    if (c.truth === 'true') { result = 'held'; m.info = 6; m.cred = 3; m.eng = 5; m.sat = -2; text = `${first} smiles. “I said that, and then I changed my mind when the evidence changed. Here’s why.” A thoughtful exchange.` }
    else { result = 'exposed'; m.info = 8; m.cred = 7 + skill.factChecking / 20; m.eng = 9; m.viral = 10; m.ent = 3; m.sat = -10 * (0.6 + ps.ego); m.trust = -10 * (0.6 + ps.ego); text = `You read out the earlier statement. ${first} has no good answer. The room goes very quiet. This clip will travel.` }
  } else if (mode === 'evidence') {
    if (c.truth === 'true') { result = 'held'; m.info = 7; m.cred = 5; m.eng = 3; m.sat = 2; m.trust = 1; text = `${first} walks you through the evidence, clearly and convincingly. The claim holds up.` }
    else if (c.truth === 'exaggerated') { result = 'walkedBack'; m.info = 6; m.cred = 5; m.eng = 4; m.sat = -3; m.trust = -2; text = `${first} hesitates, then softens it: “Okay, maybe not quite that much.” A fair correction on the record.` }
    else { result = 'exposed'; m.info = 4; m.cred = 6; m.eng = 7; m.viral = 6; m.sat = -8 * (0.6 + ps.ego); m.trust = -6; text = `${first} cannot point to anything solid and starts to bluster. Listeners will notice.` }
  } else {
    // a blunt challenge with nothing on file: fair if they are wrong, unfair if they are right
    if (c.truth === 'true') { result = 'unfair'; m.cred = -3; m.sat = -9 * (0.6 + ps.ego); m.trust = -8; m.eng = 6; m.ent = 3; m.viral = 5; m.contro = 6; text = `${first} pushes back hard, with facts on their side. You come off as having picked a fight you could not win.` }
    else if (c.truth === 'exaggerated') { result = 'walkedBack'; m.cred = 3; m.info = 3; m.eng = 5; m.sat = -5; m.trust = -4; m.viral = 3; text = `${first} bristles, then concedes the point is “a little overstated.”` }
    else { result = 'exposed'; m.cred = 4 + skill.debating / 30; m.eng = 7; m.viral = 7; m.contro = 4; m.sat = -9 * (0.6 + ps.ego); m.trust = -8; text = `${first} has no answer to the challenge. A tense, memorable moment.` }
  }
  ;(s.tested ??= []).push({ id: c.id, result })
  if (result === 'exposed' || result === 'walkedBack') c.exposedWeek = state.week
  s.openClaim = null
  return { mods: m, text, result }
}

/** After a normal turn: maybe the guest makes a claim or opens a thread worth chasing. */
export function afterTurn(s: InterviewSession, g: Guest | undefined, turn: InterviewTurn, fr: Rng, addressed: boolean): void {
  if (!g || !g.persona || isProtected(g)) return
  // an open claim that was not addressed now stands on the record
  if (s.openClaim && !addressed) {
    const c = claimById(g, s.openClaim)
    if (c && c.truth !== 'true') (s.unaddressed ??= []).push(c.id)
    s.openClaim = null
  }
  if (s.thread && s.thread.round < s.round) s.thread = null
  const made = new Set(s.claimsMade ?? [])
  const next = g.persona.claims.find((c) => !made.has(c.id) && c.exposedWeek === undefined && (c.themeId === s.currentTheme || s.themes.includes(c.themeId)))
  const chance = 0.32 + (g.persona.mediaStrategy === 'provocative' ? 0.15 : 0) + (g.persona.mediaStrategy === 'promotional' ? 0.08 : 0) + (g.persona.ego - 0.5) * 0.2
  const first = g.name.split(' ')[0]
  if (next && !turn.revelation && s.round < s.maxRounds && fr.chance(chance)) {
    ;(s.claimsMade ??= []).push(next.id)
    s.openClaim = next.id
    turn.claim = next.id
    turn.answer += ` Along the way, ${first} ${next.text}.`
    return
  }
  if (turn.mood === 'good' && !turn.revelation && s.round < s.maxRounds && fr.chance(0.22 + g.persona.humour * 0.1 + g.persona.emotionalIntelligence * 0.1)) {
    s.thread = { text: `${first} ${fr.pick(HOOKS)}.`, round: s.round }
    turn.answer += ` ${s.thread.text}`
    turn.thread = true
  }
}

/** Bonus for pursuing a fresh thread with a follow-up. */
export function pursueThread(s: InterviewSession, g: Guest | undefined): Mods | null {
  if (!s.thread || !g?.persona) return null
  s.thread = null
  s.threadsPursued = (s.threadsPursued ?? 0) + 1
  return { sat: 3, eng: 7, cred: 1, ent: 4, info: 6, viral: 5, contro: 0, trust: 3 }
}

/** Opening line that remembers a previous appearance. */
export function openerFor(state: GameState, g: Guest): string | undefined {
  if (g.timesOnPlayerShow === 0 || isProtected(g)) return undefined
  const prev = [...state.episodes].reverse().find((e) => e.guestId === g.id)
  if (!prev) return undefined
  const first = g.name.split(' ')[0]
  const exposed = g.persona?.claims.some((c) => c.exposedWeek !== undefined)
  const r = rel(state, g.id)
  if (exposed) return `${first} sits down a little warily. “Last time you fact-checked me on air. Go easy.”`
  if (r.trust > 30) return `${first} grins. “Good to be back. Last time was one of my favourite conversations.”`
  if (r.trust < -10) return `${first} is polite but cool. Last time did not go well.`
  return `${first} remembers the last conversation, “${prev.title}”.`
}

/** Publishing consequences of what was said and tested on air. */
/** Cost of a pre-release fact-check (2.0 Phase 9). */
export function factCheckCost(state: GameState): number {
  const own = state.ventures?.some((v) => v.id === 'research') ? 0.6 : 1
  return Math.round(Math.min(2_500, 150 + state.audience.totalListeners * 0.002) * own)
}

export function conversationAftermath(state: GameState, s: InterviewSession, rng: Rng, factCheck = false): { misinformation: number; factChecks: number; editorNotes: number } {
  const g = s.guestId ? guestById(state, s.guestId) : undefined
  let misinformation = 0
  if (s.openClaim) {
    const c = claimById(g, s.openClaim)
    if (c && c.truth !== 'true') (s.unaddressed ??= []).push(c.id)
    s.openClaim = null
  }
  let editorNotes = 0
  for (const id of s.unaddressed ?? []) {
    const c = claimById(g, id)
    if (!c) continue
    // checked before release: the claim goes out with an editor's note instead of a free pass
    if (factCheck) { editorNotes++; addTrait(state, 'accuracy', 0.4); addRep(state, 'journalists', 0.4); continue }
    if (c.truth === 'false') { misinformation++; addTrait(state, 'accuracy', -2); addRep(state, 'journalists', -1.5) }
    else addTrait(state, 'accuracy', -0.6)
  }
  let factChecks = 0
  for (const t of s.tested ?? []) {
    if (t.result === 'exposed' || t.result === 'walkedBack') { factChecks++; addTrait(state, 'accuracy', 1.2); addRep(state, 'journalists', 1) }
    if (t.result === 'unfair') addTrait(state, 'fairness', -1.5)
  }
  if (g && factChecks && g.persona) {
    const ego = g.persona.ego
    rel(state, g.id).respect += 4 - ego * 8 // humble guests respect being tested; proud ones resent it
  }
  // false claims aired to a big audience can become a story about you
  const L = state.audience.totalListeners
  if (misinformation && L > 20_000 && rng.chance(Math.min(0.45, misinformation * 0.12 + L / 4_000_000))) {
    openCrisis(state, `Your show aired a false claim by ${g?.name ?? 'a guest'}`, 'Fact-checkers say you let a false claim go unchallenged. (Fictional.)', 25 + misinformation * 10, 'verified', null)
    log(state, 'bad', 'Critics say you gave a false claim a free pass.')
  }
  if (g && editorNotes && g.persona) rel(state, g.id).respect -= g.persona.ego * 4 // proud guests dislike being annotated
  if (editorNotes) log(state, 'info', `Your fact-check flagged ${editorNotes === 1 ? 'a doubtful claim' : `${editorNotes} doubtful claims`}. The episode carries an editor’s note.`)
  if (factChecks) log(state, 'good', `You tested ${factChecks === 1 ? 'a claim' : `${factChecks} claims`} on air that did not hold up. Listeners trust you more for it.`)
  else if (misinformation) log(state, 'bad', `${g?.name ?? 'Your guest'} made a claim on air that you let pass. It does not hold up.`)
  state.flags.factChecks = ((state.flags.factChecks as number) ?? 0) + factChecks
  return { misinformation, factChecks, editorNotes }
}

export const clampTrust = (v: number) => clamp(v, 0, 100)
