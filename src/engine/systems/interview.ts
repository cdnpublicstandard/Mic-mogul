import { answerMoment, legendMomentFor, legendOpener, legendStartBonus, momentPending, type LegendAnswer } from './legendRoad'

/** Multiplier on what each move earns in the final interview (the guest has heard it all). */
export const LEGEND_PRESSURE = 0.62
import { clamp, Rng } from '../rng'
import type { GameState, Guest, InterviewMetrics, InterviewSession, InterviewTurn, QuestionCategory } from '../types'
import { THEME_BY_ID } from '../content/themes'
import { guestById, politicalDistance, rel, themeName } from './util'
import { cohostTurnBonus } from './business'
import { NEUTRAL, PERSONA, Q_GROUP, QUOTES, REACTIONS, SLUMP, STREAK } from '../content/reactions'
import { hashSeed } from '../rng'
import { applyPrepAtStart, callbackAvailable, checkRevelation, isClipMoment, prepModifiers } from './prep'
import { addStance, emptyStance, stanceOfTurn } from './framing'
import { applyTermsAtStart, breach, locationQualityPenalty } from './contracts'
import { afterTurn, openerFor, personaMods, pursueThread, testClaim } from './conversation'
import { REAL_BY_KEY, REAL_VOICE, type RealPerson } from '../content/realPeople'
import { APPROACH_CATEGORIES, CURT_TAG, EGO_TAG, HUMOUR_TAG, READ_BEST, READ_WORST, SAFE, SOLO_READ_BEST, SOLO_VOICE, STRATEGY_TAG, VOICE, VOICE_KEY, type Approach } from '../content/guestVoice'

/**
 * Interview engine (deterministic + procedural dialogue). See docs/INTERVIEW_ENGINE.md.
 * Each turn's effect depends on question category × guest personality × host skills ×
 * preparation × in-interview trust × repetition. Optional AI dialogue may replace the
 * *text* only; numbers always come from this module.
 */

export type InterviewAction =
  | { kind: 'question'; category: QuestionCategory; text: string }
  | { kind: 'custom'; text: string }
  | { kind: 'followup' }
  | { kind: 'evidence' }
  | { kind: 'changeTopic'; themeId: string }
  | { kind: 'letTalk' }
  | { kind: 'interrupt' }
  | { kind: 'callback' }
  | { kind: 'end' }
  /** 2.0: agree with the guest on air. */
  | { kind: 'endorse' }
  /** 2.0: actively promote the guest's cause or project. */
  | { kind: 'promote' }
  /** 2.0: give the agreed mention of their project, without endorsing it. */
  | { kind: 'plug' }
  /** 2.0: keep going past the agreed length (needs the guest's goodwill, or it is a breach). */
  | { kind: 'overtime' }
  /** 2.0: bluntly challenge the claim the guest just made. */
  | { kind: 'challengeClaim' }
  /** 2.0: confront the guest with their own earlier statements (needs research). */
  | { kind: 'contradiction' }
  /** 2.0 Phase 9: put a (fictional) listener's question to the guest, once per recording. */
  | { kind: 'audienceQuestion' }
  /** 2.0 Phase 10 panels and debates: turn to another guest (free), let them argue, or step in and moderate. */
  | { kind: 'address'; index: number }
  | { kind: 'clash' }
  | { kind: 'moderate' }
  /** 2.0 Phase 11: answer when the final interview turns to you. */
  | { kind: 'legendAnswer'; answer: LegendAnswer }

export const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  friendly: 'Friendly', personal: 'Personal', investigative: 'Investigative', challenging: 'Challenging', humorous: 'Humorous',
  philosophical: 'Philosophical', technical: 'Technical', political: 'Political', controversial: 'Controversial', emotional: 'Emotional',
  adversarial: 'Adversarial', evidence: 'Evidence-based',
}

const Q_TEMPLATES: Record<QuestionCategory, string[]> = {
  friendly: ['What got you into {theme} in the first place?', 'What’s the most fun part of your work on {theme}?', 'Who inspired you early on?'],
  personal: ['What did you sacrifice to get where you are?', 'When did you nearly give up?', 'How has your family shaped how you think about {theme}?'],
  investigative: ['Walk me through what really happened behind the scenes with {theme}.', 'Who benefits most from the way {theme} works today?', 'What’s the part of the {theme} story nobody reports?'],
  challenging: ['Critics say you’re wrong about {theme}. What’s your best answer to them?', 'Isn’t that a convenient position for someone in your shoes?', 'What would change your mind about {theme}?'],
  humorous: ['What’s the dumbest thing you’ve ever heard about {theme}?', 'Be honest: what’s your most embarrassing on-air moment?', 'If {theme} were a person, would you get a beer with it?'],
  philosophical: ['What does {theme} tell us about human nature?', 'Is there a moral line in {theme} you wouldn’t cross?', 'What will people a century from now think about {theme}?'],
  technical: ['Explain the mechanics of {theme} like I’m a smart twelve-year-old.', 'What’s the single most misunderstood technical detail in {theme}?', 'Which number about {theme} should everyone know?'],
  political: ['Which policy on {theme} do you think is most wrong-headed?', 'Where do you split from your own side on {theme}?', 'Should government stay out of {theme}?'],
  controversial: ['Say the thing about {theme} you’re not supposed to say.', 'What’s your most unpopular opinion on {theme}?', 'Do you regret anything you’ve said publicly about {theme}?'],
  emotional: ['What moment in your life still stays with you?', 'What do you hope people say about you when you’re gone?', 'When was the last time {theme} made you cry?'],
  adversarial: ['Frankly, that sounds like spin. Why should anyone believe you?', 'You’ve been accused of hypocrisy on {theme}. Fair?', 'Aren’t you part of the problem with {theme}?'],
  evidence: ['What’s the strongest evidence for your view on {theme}?', 'Which study on {theme} do you rely on most, and what are its limits?', 'How would we test that claim about {theme}?'],
}

const ANSWERS: Record<'good' | 'ok' | 'bad', string[]> = {
  good: [
    '{guest} leans in. “Nobody asks me that. Okay, here’s the real story…” and launches into a vivid, surprising answer.',
    '{guest} laughs, then gets thoughtful, giving a candid, quotable answer that clearly lands with the audience.',
    '{guest} pauses. “That’s a great question.” The answer that follows is the best moment of the episode so far.',
    '{guest} lights up and tells a story you’ve never heard before, full of detail.',
  ],
  ok: [
    '{guest} gives a solid, familiar answer — the kind they have given before.',
    '{guest} answers carefully, hitting their usual talking points.',
    '{guest} nods along and offers a reasonable but unremarkable take.',
  ],
  bad: [
    '{guest} stiffens. “I’m not sure that’s fair,” they say, and the room cools noticeably.',
    '{guest} deflects and changes the subject. The energy dips.',
    '{guest} gives a clipped one-line answer and checks the time.',
    '{guest} looks irritated and pushes back sharply on the premise.',
  ],
}

export function startInterview(state: GameState, bookingId: string): InterviewSession | string {
  const b = state.bookings.find((x) => x.id === bookingId)
  if (!b || b.status !== 'scheduled') return 'Booking not found.'
  if (b.week > state.week) return 'This interview is scheduled for a later week.'
  const g = guestById(state, b.guestId)
  if (!g) return 'Guest not found.'
  const prep = clamp((state.researchBank[g.id] ?? 0) + state.player.skills.research * 0.3, 0, 100)
  const r = rel(state, g.id)
  const themes = b.agreedThemes.length ? b.agreedThemes : g.interests.slice(0, 2)
  const s: InterviewSession = {
    bookingId,
    guestId: g.id,
    themes,
    prep,
    round: 0,
    maxRounds: b.isLegend ? 10 : 7,
    trust: clamp(45 + r.trust * 0.3 + (state.player.skills.emotionalIntelligence - 30) * 0.2, 5, 95),
    momentum: 50,
    currentTheme: themes[0],
    lastCategory: null,
    categoryCounts: {},
    metrics: { guestSatisfaction: 55, engagement: 45, credibility: 45, entertainment: 40, information: 40, viral: 10, controversy: 5, quality: 45 },
    turns: [],
    ended: null,
    isLegend: b.isLegend,
    stance: emptyStance(),
  }
  if (b.coGuestIds?.length) {
    const ids = [g.id, ...b.coGuestIds.filter((id) => guestById(state, id))]
    s.panel = { guestIds: ids, addressing: 0, airtime: ids.map(() => 0), trusts: ids.map((id) => clamp(45 + rel(state, id).trust * 0.3, 5, 95)), sats: ids.map(() => 55), clashes: 0, moderations: 0, live: !!b.live }
    s.maxRounds = 8
    for (const id of b.coGuestIds) if (!s.themes.includes(guestById(state, id)!.interests[0])) s.themes.push(guestById(state, id)!.interests[0])
  }
  applyPrepAtStart(s, b)
  applyTermsAtStart(state, s, b, g)
  if (s.panel) { s.panel.trusts[0] = s.trust; s.panel.sats[0] = s.metrics.guestSatisfaction }
  s.opener = openerFor(state, g)
  if (b.isLegend) {
    const bonus = legendStartBonus(state)
    s.trust = clamp(s.trust + bonus.trust, 5, 95)
    s.metrics.guestSatisfaction = clamp(s.metrics.guestSatisfaction + bonus.satisfaction, 0, 100)
    s.startNotes = bonus.notes
    s.moment = legendMomentFor(state)
    s.opener = legendOpener(state)
  }
  state.activeInterview = s
  return s
}

/** Solo episode session (no guest): a shortened sequence of segments. */
export function startSolo(state: GameState, themes: string[]): InterviewSession {
  const s: InterviewSession = {
    bookingId: '',
    guestId: '',
    themes,
    prep: clamp(state.timePlan.research * 4 + state.player.skills.research * 0.4, 0, 100),
    round: 0,
    maxRounds: 4,
    trust: 60,
    momentum: 50,
    currentTheme: themes[0],
    lastCategory: null,
    categoryCounts: {},
    metrics: { guestSatisfaction: 0, engagement: 42, credibility: 45, entertainment: 38, information: 40, viral: 6, controversy: 3, quality: 40 },
    turns: [],
    ended: null,
    isLegend: false,
    stance: emptyStance(),
  }
  state.activeInterview = s
  return s
}

export function suggestedQuestions(state: GameState, session: InterviewSession, seed: number): { category: QuestionCategory; text: string }[] {
  const rng = new Rng(seed + session.round * 7919)
  const cats = Object.keys(Q_TEMPLATES) as QuestionCategory[]
  const picks = rng.shuffle([...cats]).slice(0, 5)
  const theme = (THEME_BY_ID[session.currentTheme]?.name ?? 'your work').toLowerCase()
  void state
  return picks.map((c) => ({ category: c, text: rng.pick(Q_TEMPLATES[c]).replace('{theme}', theme) }))
}

/** Classify free-text questions so custom questions still run through the deterministic engine. */
export function classifyQuestion(text: string): { category: QuestionCategory; quality: number } {
  const t = text.toLowerCase()
  const rules: [QuestionCategory, RegExp][] = [
    ['adversarial', /\b(liar|lying|hypocri|spin|fraud|shame|disgrace|why should anyone)\b/],
    ['evidence', /\b(evidence|study|studies|data|source|prove|proof|research shows|test)\b/],
    ['controversial', /\b(unpopular|controvers|not supposed to|taboo|cancel|offensive)\b/],
    ['political', /\b(policy|government|election|vote|party|left|right|conservative|progressive|liberal|politic)\b/],
    ['emotional', /\b(feel|cry|grief|loss|love|afraid|fear|regret|hurt)\b/],
    ['humorous', /\b(funny|joke|laugh|dumbest|weirdest|embarrass|ridiculous)\b/],
    ['philosophical', /\b(meaning|moral|ethic|nature|truth|purpose|why do we|consciousness)\b/],
    ['technical', /\b(how does|mechanism|explain|technical|detail|number|works)\b/],
    ['challenging', /\b(critics|wrong|disagree|but isn|convenient|change your mind|counter)\b/],
    ['investigative', /\b(behind the scenes|really happened|who benefits|cover|hidden|investigat)\b/],
    ['personal', /\b(childhood|family|sacrifice|grew up|personal|your life|give up)\b/],
  ]
  let category: QuestionCategory = 'friendly'
  for (const [c, re] of rules) if (re.test(t)) { category = c; break }
  // Quality heuristic: specific, open-ended questions score higher; bounded so text can't be exploited.
  const words = t.split(/\s+/).filter(Boolean).length
  const open = /^(what|how|why|walk|tell|describe|explain|when|where|which)/.test(t) ? 8 : 0
  const quality = clamp(40 + Math.min(words, 25) * 1.2 + open - (words > 45 ? (words - 45) : 0), 20, 80)
  return { category, quality }
}

interface Profile { sat: number; eng: number; cred: number; ent: number; info: number; viral: number; contro: number; trust: number }

function categoryEffect(state: GameState, s: InterviewSession, g: Guest | undefined, cat: InterviewTurn['category']): Profile {
  const sk = state.player.skills
  const p: Profile = { sat: 0, eng: 0, cred: 0, ent: 0, info: 0, viral: 0, contro: 0, trust: 0 }
  const prep = s.prep / 100
  const trust = s.trust / 100
  const debate = g?.debateAppetite ?? 0.5
  const friendly = g?.prefersFriendly ?? 0.5
  const expertise = (g?.expertise ?? 50) / 100
  const charisma = (g?.charisma ?? 50) / 100
  const theme = THEME_BY_ID[s.currentTheme]
  const sensitive = g?.sensitiveTopics.includes(s.currentTheme) ?? false
  const polDist = g ? politicalDistance(g.politics, state.player.outlook) : 0
  switch (cat) {
    case 'friendly': p.sat = 6 * friendly + 2; p.eng = 2; p.ent = 2; p.info = 1; p.trust = 6; p.cred = -0.5; break
    case 'personal': p.sat = trust > 0.5 ? 4 : -4; p.eng = trust > 0.5 ? 7 : 1; p.info = 3; p.ent = 3; p.trust = trust > 0.5 ? 3 : -5; p.viral = trust > 0.6 ? 3 : 0; break
    case 'investigative': p.info = 4 + prep * 8; p.cred = 2 + prep * 5; p.eng = 3 + prep * 3; p.sat = (debate - 0.5) * 6 - (1 - prep) * 4; p.trust = -2; p.viral = 2 + prep * 3; break
    case 'challenging': p.cred = 3 + sk.debating / 25; p.eng = 5; p.viral = 4; p.contro = 4; p.sat = (debate - 0.55) * 12; p.trust = debate > 0.6 ? 0 : -6; p.ent = 3; break
    case 'humorous': p.ent = 3 + sk.humour / 12 + charisma * 3; p.eng = 3 + sk.humour / 25; p.sat = 3 + charisma * 2; p.trust = 4; p.viral = sk.humour / 20; p.info = -1; break
    case 'philosophical': p.info = 3 + expertise * 4; p.eng = (g?.politics.openness ?? 0) > 0 ? 4 : 1; p.sat = 2 + (g?.politics.openness ?? 0) * 3; p.cred = 2; break
    case 'technical': p.info = 2 + expertise * 9 * (0.5 + prep / 2); p.eng = expertise > 0.65 ? 1 : -3; p.cred = 3; p.ent = -2; p.sat = expertise > 0.6 ? 4 : -2; break
    case 'political': p.contro = 6 + (theme?.politicalSensitivity ?? 0.5) * 6; p.eng = 5; p.viral = 4; p.sat = polDist < 0.4 ? 4 : (debate - 0.5) * 10; p.trust = polDist < 0.4 ? 2 : -3; break
    case 'controversial': p.contro = 12; p.viral = 9; p.eng = 6; p.ent = 4; p.sat = sensitive ? -18 : ((g?.riskTolerance ?? 0.5) - 0.55) * 18; p.trust = sensitive ? -15 : -4; p.cred = -2; break
    case 'emotional': p.eng = trust > 0.6 ? 9 : -2; p.sat = trust > 0.6 ? 5 : -6; p.viral = trust > 0.6 ? 6 : 0; p.trust = trust > 0.6 ? 4 : -6; p.ent = 2; break
    case 'adversarial': p.contro = 10; p.viral = 8; p.eng = 6; p.sat = -12 + debate * 10; p.trust = -12 + debate * 6; p.cred = sk.debating > 40 ? 2 : -3; p.ent = 4; break
    case 'evidence': p.cred = 4 + sk.factChecking / 15; p.info = 4 + expertise * 4; p.sat = expertise > 0.6 ? 3 : -5; p.trust = expertise > 0.6 ? 1 : -4; p.eng = 1; break
    case 'followup': {
      const last = s.turns[s.turns.length - 1]
      const good = last ? (last.deltas.engagement ?? 0) > 2 : false
      p.info = good ? 5 : 2; p.eng = good ? 5 : 1; p.sat = good ? 3 : 0; p.cred = 2; p.trust = 2; p.viral = good ? 3 : 0
      const m = sk.listening / 50
      p.info *= 0.6 + m; p.eng *= 0.6 + m
      break
    }
    case 'letTalk': p.info = 3 + expertise * 3; p.eng = charisma * 8 - 3; p.ent = charisma * 5 - 1; p.sat = 6; p.trust = 6; break
    case 'interrupt': p.sat = -6; p.trust = -6; p.eng = (g?.interviewAbility ?? 50) < 45 ? 4 : -2; p.ent = 2; p.contro = 1; break
    case 'changeTopic': p.eng = -1; p.sat = 1; p.info = 1; break
    case 'endorse': p.sat = 7; p.trust = 5; p.eng = 1; p.cred = -1.5; break
    case 'promote': p.sat = 9; p.trust = 4; p.eng = -1; p.cred = -3; p.info = 1; p.viral = (g?.fame ?? 0) / 50; break
    case 'plug': p.sat = 5; p.trust = 2; p.eng = -1.5; p.ent = -1; break
    // a real listener's question: fresh, a little unpredictable, and guests tend to enjoy it
    case 'clash': p.eng = 5; p.ent = 7; p.info = 1; p.sat = -3; p.trust = -4; p.viral = 5; p.cred = -1; p.contro = 6; break
    case 'moderate': p.eng = 1; p.info = 3; p.sat = 3; p.trust = 4; p.cred = 4; break
    case 'audience': p.eng = 4; p.ent = 2; p.info = 1 + expertise * 2; p.sat = 2; p.trust = 1; p.viral = 1; p.cred = 0.5; break
  }
  return p
}

export function takeTurn(state: GameState, action: InterviewAction, rng: Rng): InterviewTurn | null {
  const s = state.activeInterview
  if (!s || s.ended) return null
  const pnl = s.panel
  if (action.kind === 'address') {
    if (!pnl || action.index < 0 || action.index >= pnl.guestIds.length || action.index === pnl.addressing) return null
    pnl.addressing = action.index
    s.trust = pnl.trusts[action.index]
    return null
  }
  if ((action.kind === 'clash' || action.kind === 'moderate') && !pnl) return null
  if (action.kind === 'legendAnswer') { answerMoment(state, s, action.answer); return s.turns[s.turns.length - 1] ?? null }
  if (momentPending(s) && action.kind !== 'end') return null
  const g = s.guestId ? guestById(state, pnl ? pnl.guestIds[pnl.addressing] : s.guestId) : undefined
  if (pnl) { s.trust = pnl.trusts[pnl.addressing]; s.metrics.guestSatisfaction = pnl.sats[pnl.addressing] }
  if (action.kind === 'end') {
    s.ended = 'endedEarly'
    s.metrics.guestSatisfaction = clamp(s.metrics.guestSatisfaction - (g ? 10 : 0), 0, 100)
    finalizeMetrics(state, s)
    return null
  }
  if (action.kind === 'overtime') {
    if (s.overtimeUsed || !g || s.round < s.maxRounds - 1) return null
    s.overtimeUsed = true
    s.maxRounds += 2
    // a happy guest agrees to stay on; otherwise you are keeping them past the agreed time
    if (s.terms?.maxRounds && s.metrics.guestSatisfaction < 72) {
      ;(s.breaches ??= []).push({ kind: 'length', week: state.week, text: 'Kept them past the agreed length.' })
      breach(state, g.id, 'length', 'kept them past the agreed interview length.', rng, s.bookingId)
      s.trust = clamp(s.trust - 8, 0, 100)
      s.metrics.guestSatisfaction = clamp(s.metrics.guestSatisfaction - 8, 0, 100)
    }
    return null
  }
  let category: InterviewTurn['category']
  let question = ''
  let qualityBonus = 0
  if (action.kind === 'endorse') { category = 'endorse'; question = '“Honestly, I think you’re right about this.”' }
  else if (action.kind === 'promote') { category = 'promote'; question = '“Everyone listening should get behind this. Tell them how.”' }
  else if (action.kind === 'plug') { category = 'plug'; question = '“Before I forget, tell people about your new project.”'; s.plugged = true }
  else if (action.kind === 'question') { category = action.category; question = action.text }
  else if (action.kind === 'custom') {
    const c = classifyQuestion(action.text)
    category = c.category
    question = action.text.slice(0, 280)
    qualityBonus = (c.quality - 50) / 10
  } else if (action.kind === 'changeTopic') {
    category = 'changeTopic'
    if (g && s.terms?.bannedThemes.includes(action.themeId)) {
      ;(s.breaches ??= []).push({ kind: 'topic', week: state.week, text: `Raised ${themeName(action.themeId).toLowerCase()}, which was off-limits.` })
      breach(state, g.id, 'topic', `raised ${themeName(action.themeId).toLowerCase()}, which they had ruled out.`, rng, s.bookingId)
      s.trust = clamp(s.trust - 18, 0, 100)
      s.metrics.guestSatisfaction = clamp(s.metrics.guestSatisfaction - 15, 0, 100)
    }
    s.currentTheme = action.themeId
    if (!s.themes.includes(action.themeId)) s.themes.push(action.themeId)
    question = `Let’s switch gears and talk about ${themeName(action.themeId).toLowerCase()}.`
  } else if (action.kind === 'followup') { category = 'followup'; question = 'Hold on — go deeper on that.' }
  else if (action.kind === 'evidence') { category = 'evidence'; question = 'What’s the evidence behind that claim?' }
  else if (action.kind === 'callback') {
    if (!callbackAvailable(s)) return null
    s.callbackUsed = true
    category = 'followup'
    question = 'Earlier you said something that stuck with me. Can we go back to it?'
  }
  else if (action.kind === 'audienceQuestion') {
    if (!audienceQuestionAvailable(state, s)) return null
    s.audienceAsked = true
    category = 'audience'
    question = audienceQuestionText(state, s)
  }
  else if (action.kind === 'clash') { category = 'clash'; question = '(You let them go at each other.)' }
  else if (action.kind === 'moderate') { category = 'moderate'; question = '“Let’s slow down. Each of you, one point, then the other responds.”' }
  else if (action.kind === 'letTalk') { category = 'letTalk'; question = '(You sit back and let them run with it.)' }
  else { category = 'interrupt'; question = '(You cut in.) Sorry — let me stop you there.' }

  if (action.kind === 'promote') s.plugged = true
  addStance((s.stance ??= emptyStance()), stanceOfTurn(category, g, state.player.outlook))
  let p = categoryEffect(state, s, g, category)
  // 2.0 conversation layer: testing the claim on the table, or chasing a thread
  let claimText: string | null = null
  const testMode = action.kind === 'challengeClaim' ? 'challenge' : action.kind === 'contradiction' ? 'contradiction' : action.kind === 'evidence' && s.openClaim ? 'evidence' : null
  if ((action.kind === 'challengeClaim' || action.kind === 'contradiction') && !s.openClaim) return null
  if (testMode && g) {
    const t = testClaim(state, s, g, testMode)
    if (t) { p = t.mods; claimText = t.text }
  }
  if (action.kind === 'followup') {
    const th = pursueThread(s, g)
    if (th) for (const k of Object.keys(th) as (keyof Profile)[]) p[k] += th[k]
  }
  personaMods(g, category, p)
  const co = cohostTurnBonus(state)
  p.ent += co; p.eng += co * 0.6
  const pm = prepModifiers(s, category)
  p.sat += pm.satAdd; p.info *= pm.infoMult; p.cred += pm.credAdd; p.trust += pm.trustAdd
  if (action.kind === 'callback') { p.eng += 6; p.info += 3; p.sat += 3; p.trust += 3 }
  // repetition fatigue: same category three times running is stale
  const count = (s.categoryCounts[category] ?? 0) + 1
  s.categoryCounts[category] = count
  // 2.0 Phase 9: fatigue keeps growing with each reuse, so no single move (or pair of moves) dominates
  const reuse = count <= 2 ? 1 : count === 3 ? 0.78 : count === 4 ? 0.62 : 0.5
  const repeat = Math.min(reuse, s.lastCategory === category ? 0.55 : 1)
  // a conversation of nothing but soft moves turns into a puff piece: listeners drift
  const soft = s.turns.filter((t) => SOFT.has(t.category)).length + (SOFT.has(category) ? 1 : 0)
  if (s.turns.length >= 3 && soft / (s.turns.length + 1) > 0.6) { p.eng -= 2.5; p.info -= 1.5; p.cred -= 1 }
  // host skill multiplier with diminishing returns
  const skill = 0.65 + (state.player.skills.interviewing / 100) * 0.7
  // guest interest in current theme
  const themeFit = g ? (g.interests.includes(s.currentTheme) ? 1.2 : 0.85) : 1
  const noise = () => rng.normal() * (pnl?.live ? 2 : 1.6)
  if (pnl?.live) { p.eng *= 1.15; p.viral *= 1.2; p.ent *= 1.1 }
  // 2.0 Phase 13: the final guest has heard every question before, so good moves earn less there
  const k = repeat * skill * themeFit * (s.isLegend ? LEGEND_PRESSURE : 1)
  const d: Partial<InterviewMetrics> = {
    guestSatisfaction: g ? (p.sat >= 0 ? p.sat * k : p.sat / Math.max(0.6, skill)) + noise() : 0,
    engagement: p.eng * k + qualityBonus + noise(),
    credibility: p.cred * k + qualityBonus * 0.5 + noise() * 0.5,
    entertainment: p.ent * k + noise(),
    information: p.info * k + qualityBonus * 0.5 + noise(),
    viral: p.viral * k + Math.max(0, noise()),
    controversy: p.contro,
  }
  const m = s.metrics
  for (const key of Object.keys(d) as (keyof InterviewMetrics)[]) {
    const v = d[key] ?? 0
    d[key] = Math.round(v * 10) / 10
    m[key] = clamp(m[key] + v, 0, 100)
  }
  s.trust = clamp(s.trust + p.trust * (g ? 1 : 0) + noise(), 0, 100)
  if (pnl) panelAfterTurn(s, pnl, category)
  s.momentum = clamp(s.momentum + (d.engagement ?? 0) * 1.5, 0, 100)
  s.lastCategory = category
  s.round++
  const total = (d.guestSatisfaction ?? 0) + (d.engagement ?? 0) + (d.information ?? 0) + (d.entertainment ?? 0)
  const mood: 'good' | 'ok' | 'bad' = total > 9 ? 'good' : total < 0 ? 'bad' : 'ok'
  // The main rng draw is kept so simulation results do not depend on flavour text.
  const plain = g ? rng.pick(ANSWERS[mood]).replace('{guest}', g.name.split(' ')[0]) : soloLine(mood, rng)
  const fr = new Rng(hashSeed(`${state.seed}:${state.week}:${s.bookingId}:${s.round}:flavour`))
  const answer = g ? reactionText(g, category, mood, s.currentTheme, fr) : plain
  const turn: InterviewTurn = { question, category, answer, deltas: d, mood }
  const rev = checkRevelation(state, s, g, category)
  if (rev) { turn.answer = rev; turn.revelation = true }
  if (claimText) turn.answer = claimText
  afterTurn(s, g, turn, fr, testMode !== null)
  // What the guest actually says, and how they seem afterwards (text only, own seed stream).
  const vr = new Rng(hashSeed(`${state.seed}:${state.week}:${s.bookingId}:${s.round}:voice`))
  if (g) turn.speaker = g.name.split(' ')[0]
  turn.reply = g ? guestReply(g, category, mood, s.currentTheme, vr, !!turn.revelation) : soloReply(mood, s.currentTheme, vr)
  turn.clip = isClipMoment(turn)
  if (turn.clip && !turn.revelation && g && !isProtectedGuest(g)) turn.quote = fr.pick(QUOTES).replace(/\{t\}/g, themeName(s.currentTheme).toLowerCase())
  const recent = [...s.turns.slice(-2).map((t) => t.mood), mood]
  if (recent.length === 3 && recent.every((x) => x === 'good') && s.turns[s.turns.length - 3]?.mood !== 'good') turn.note = fr.pick(STREAK)
  else if (recent.length === 3 && recent.every((x) => x === 'bad') && s.turns[s.turns.length - 3]?.mood !== 'bad') turn.note = fr.pick(SLUMP)
  s.turns.push(turn)
  if (g && s.trust < 8 && (g.debateAppetite < 0.6 || s.metrics.guestSatisfaction < 15)) {
    s.ended = 'walkout'
    turn.answer += ` ${g.name.split(' ')[0]} takes off their headphones. “I think we’re done here.” They walk out.`
  } else if (s.round >= s.maxRounds) s.ended = 'completed'
  if (s.ended) finalizeMetrics(state, s)
  else if (!momentPending(s)) turn.read = readNextMove(state, s, g)
  return turn
}

/** The guest's spoken reply. Fictional guests speak in character; protected guests get gracious generic lines only. */
export function guestReply(g: Guest, category: InterviewTurn['category'], mood: 'good' | 'ok' | 'bad', theme: string, vr: Rng, revelation = false): string {
  const t = themeName(theme).toLowerCase()
  const real = g.realKey ? REAL_BY_KEY.get(g.realKey) : undefined
  if (real) return realReply(real, category, mood, t, vr)
  if (isProtectedGuest(g)) return vr.pick(SAFE[mood])
  if (revelation) return vr.pick(['Okay. I’ve never told anyone this on the record, so here goes.', 'You know what, I’m just going to say it. I’ve kept this quiet for years.'])
  let line = vr.pick(VOICE[VOICE_KEY[category] ?? 'flow'][mood]).replace(/\{t\}/g, t)
  const ps = g.persona
  if (ps) {
    const tags = STRATEGY_TAG[ps.mediaStrategy]?.[mood]
    if (tags && vr.chance(0.35)) line += ' ' + vr.pick(tags)
    else if (mood !== 'bad' && ps.humour > 0.7 && vr.chance(0.5)) line += ' ' + vr.pick(HUMOUR_TAG)
    else if (mood === 'good' && ps.ego > 0.72 && vr.chance(0.5)) line += ' ' + vr.pick(EGO_TAG)
    else if (mood === 'bad' && ps.emotionalIntelligence < 0.3 && vr.chance(0.6)) line += ' ' + vr.pick(CURT_TAG)
  }
  return line.charAt(0).toUpperCase() + line.slice(1)
}

/** A real person's reply: their public on-air style, no opinions on contested topics, no invented history. */
function realReply(p: RealPerson, category: InterviewTurn['category'], mood: 'good' | 'ok' | 'bad', t: string, vr: Rng): string {
  const fill = (x: string) => x.replace(/\{t\}/g, t)
  if (category === 'political' || category === 'controversial' || category === 'adversarial' || (category === 'investigative' && mood === 'bad')) return fill(vr.pick(p.deflect))
  const key = VOICE_KEY[category] ?? 'flow'
  const group = key === 'warm' || key === 'tough' || key === 'facts' || key === 'play' || key === 'ideas' ? key : key === 'digging' ? 'facts' : 'flow'
  const base = fill(vr.pick(REAL_VOICE[group][mood]))
  if (mood === 'bad') return base
  const sig = fill(vr.pick(p.lines))
  // good answers lean on their signature style; ok answers sometimes do
  if (mood === 'good') return vr.chance(0.5) ? sig : `${base} ${sig}`
  return vr.chance(0.5) ? `${base} ${sig}` : base
}

function soloReply(mood: 'good' | 'ok' | 'bad', theme: string, vr: Rng): string {
  return vr.pick(SOLO_VOICE[mood]).replace(/\{t\}/g, themeName(theme).toLowerCase())
}

/**
 * Reads the guest (or, on a solo episode, the live chat) after a turn: which kind of move would
 * land best next, and which to avoid. Computed from the same numbers the next turn will use, so
 * it is an honest signal. Pure: changes nothing. A low emotional-intelligence host gets less detail.
 */
export function readNextMove(state: GameState, s: InterviewSession, g: Guest | undefined): string {
  const scores = approachScores(state, s, g)
  // rank the kinds of question (tone); sitting back is mentioned only when it clearly pays
  const ranked = (Object.keys(scores) as Approach[]).filter((a) => a !== 'listen').sort((a, b) => scores[b] - scores[a])
  const last = s.turns[s.turns.length - 1]
  // right after a flop, steer to the next-best tone rather than repeating what just fell flat
  const lastAp = last ? (Object.keys(APPROACH_CATEGORIES) as Approach[]).find((a) => APPROACH_CATEGORIES[a].includes(last.category)) : undefined
  const best = last?.mood === 'bad' && ranked[0] === lastAp && ranked.length > 1 ? ranked[1] : ranked[0]
  const worst = ranked[ranked.length - 1]
  const dig = (scores.listen ?? -Infinity) > scores[best] && last?.mood === 'good'
  if (!g) return SOLO_READ_BEST[dig ? 'listen' : best]
  const first = g.name.split(' ')[0]
  const ei = state.player.skills.emotionalIntelligence
  const seen = s.trust < 25 ? `${first} is getting defensive.` : last?.mood === 'good' ? `${first} enjoyed that.` : last?.mood === 'bad' ? `That didn’t land with ${first}.` : `${first} is comfortable, not excited.`
  let out = seen + ' ' + READ_BEST[best]
  if (ei >= 25 && scores[worst] < 0) out += ' ' + READ_WORST[worst]
  if (dig) out += ' That last answer has more in it, too: a follow-up would pay.'
  return out
}

/** Expected value of the best move in each approach, from the live numbers (no randomness). */
export function approachScores(state: GameState, s: InterviewSession, g: Guest | undefined): Record<Approach, number> {
  const out = {} as Record<Approach, number>
  const skill = Math.max(0.6, 0.65 + (state.player.skills.interviewing / 100) * 0.7)
  for (const [ap, cats] of Object.entries(APPROACH_CATEGORIES) as [Approach, string[]][]) {
    let best = -Infinity
    for (const c of cats) {
      const cat = c as InterviewTurn['category']
      if (!g && cat === 'letTalk') continue
      const p = categoryEffect(state, s, g, cat)
      if (cat === 'followup' && s.thread && g?.persona) { p.eng += 7; p.info += 6; p.sat += 3; p.ent += 4 }
      personaMods(g, cat, p)
      const pm = prepModifiers(s, cat)
      p.sat += pm.satAdd; p.info *= pm.infoMult; p.cred += pm.credAdd
      const n = (s.categoryCounts[cat] ?? 0) + 1
      const reuse = n <= 2 ? 1 : n === 3 ? 0.78 : n === 4 ? 0.62 : 0.5
      const k = Math.min(reuse, s.lastCategory === cat ? 0.55 : 1)
      const sat = g ? (p.sat >= 0 ? p.sat * k : p.sat / skill) : 0
      // a run of soft moves turns into a puff piece (same rule as takeTurn)
      if (SOFT.has(cat) && s.turns.length >= 3 && (s.turns.filter((t) => SOFT.has(t.category)).length + 1) / (s.turns.length + 1) > 0.6) { p.eng -= 2.5; p.info -= 1.5; p.cred -= 1 }
      const v = sat + (p.eng + p.info + p.ent * 0.8 + p.cred * 0.5) * k + p.trust * 0.3 * (g ? 1 : 0)
      if (v > best) best = v
    }
    if (best > -Infinity) out[ap] = best
  }
  return out
}

const SOFT = new Set<string>(['friendly', 'letTalk', 'endorse', 'promote', 'plug'])

export const AUDIENCE_Q_MIN_LISTENERS = 200

export function audienceQuestionAvailable(state: GameState, s: InterviewSession): boolean {
  return !s.audienceAsked && !s.ended && state.audience.totalListeners >= AUDIENCE_Q_MIN_LISTENERS
}

const FAN_NAMES = ['Dana from Halifax', 'Marco, a long-time listener', 'Priya in Leeds', 'a nurse on night shift', 'Jules, a student', 'a trucker called Hal', 'Rosa from the Discord', 'Kai, who listens on the bus']
const FAN_QUESTIONS = [
  'What do you wish more people understood about {t}?',
  'What’s one thing about {t} you changed your mind on?',
  'How do you stay sane doing what you do?',
  'If you could give your younger self one piece of advice about {t}, what would it be?',
  'What’s the funniest thing that ever went wrong for you?',
  'What should a regular person actually do about {t}?',
]

/** A fictional listener's question (text only, from its own stream). */
export function audienceQuestionText(state: GameState, s: InterviewSession): string {
  const r = new Rng(hashSeed(`${state.seed}:${state.week}:${s.bookingId}:fanq`))
  const t = themeName(s.currentTheme).toLowerCase()
  return `A listener question from ${r.pick(FAN_NAMES)}: “${r.pick(FAN_QUESTIONS).replace('{t}', t)}”`
}

/** Marks the booking as recorded this week (publish-date terms count from here). */
export function markRecorded(state: GameState, s: InterviewSession): void {
  const b = state.bookings.find((x) => x.id === s.bookingId)
  if (b && b.recordedWeek === undefined) b.recordedWeek = state.week
}

const isProtectedGuest = (g: Guest) => g.isReal || g.id === 'legend'

/** Flavour text for a guest's answer. Text only: never changes numbers. */
function reactionText(g: Guest, category: InterviewTurn['category'], mood: 'good' | 'ok' | 'bad', theme: string, fr: Rng): string {
  if (isProtectedGuest(g)) return fr.pick(NEUTRAL[mood])
  const t = themeName(theme).toLowerCase()
  const fill = (x: string) => x.replace(/\{g\}/g, g.name.split(' ')[0]).replace(/\{t\}/g, t)
  let line = fill(fr.pick(REACTIONS[Q_GROUP[category] ?? 'flow'][mood]))
  const persona = PERSONA[g.category]
  if (mood === 'good' && persona && fr.next() < 0.4) line += ' ' + fill(fr.pick(persona))
  return line
}

function soloLine(mood: 'good' | 'ok' | 'bad', rng: Rng): string {
  const lines = {
    good: ['You hit your stride — this segment flows beautifully.', 'You land a great riff that you know will clip well.'],
    ok: ['A solid segment. Nothing special, nothing wrong.', 'You cover the topic competently.'],
    bad: ['You lose the thread and ramble for a while.', 'The segment falls flat; you’ll want to edit this.'],
  }
  return rng.pick(lines[mood])
}

/** Saves the addressed guest's mood and applies panel-wide effects of clashing or moderating. */
function panelAfterTurn(s: InterviewSession, pnl: NonNullable<InterviewSession['panel']>, category: InterviewTurn['category']): void {
  const i = pnl.addressing
  pnl.trusts[i] = s.trust
  pnl.sats[i] = s.metrics.guestSatisfaction
  if (category === 'clash') {
    pnl.clashes++
    for (let k = 0; k < pnl.airtime.length; k++) { pnl.airtime[k]++; if (k !== i) { pnl.trusts[k] = clamp(pnl.trusts[k] - 4, 0, 100); pnl.sats[k] = clamp(pnl.sats[k] - 2, 0, 100) } }
  } else if (category === 'moderate') {
    pnl.moderations++
    const low = pnl.airtime.indexOf(Math.min(...pnl.airtime))
    pnl.airtime[low]++
    for (let k = 0; k < pnl.trusts.length; k++) if (k !== i) { pnl.trusts[k] = clamp(pnl.trusts[k] + 2, 0, 100); pnl.sats[k] = clamp(pnl.sats[k] + 1.5, 0, 100) }
  } else pnl.airtime[i]++
  // the guest you keep ignoring gets restless
  const most = Math.max(...pnl.airtime)
  for (let k = 0; k < pnl.airtime.length; k++) if (most - pnl.airtime[k] >= 3) pnl.sats[k] = clamp(pnl.sats[k] - 2, 0, 100)
  s.metrics.guestSatisfaction = pnl.sats.reduce((a, b) => a + b, 0) / pnl.sats.length
}

/** 0..1: how evenly the host shared the floor. */
export function panelBalance(pnl: NonNullable<InterviewSession['panel']>): number {
  const max = Math.max(...pnl.airtime)
  return max > 0 ? Math.min(...pnl.airtime) / max : 1
}

export function finalizeMetrics(state: GameState, s: InterviewSession): void {
  const m = s.metrics
  if (s.panel && !s.panel.guestIds.length) delete s.panel
  if (s.panel) {
    const bal = panelBalance(s.panel)
    if (bal < 0.5) { m.credibility = clamp(m.credibility - 6, 0, 100); const low = s.panel.airtime.indexOf(Math.min(...s.panel.airtime)); s.panel.sats[low] = clamp(s.panel.sats[low] - 10, 0, 100) }
    else if (bal >= 0.8) m.credibility = clamp(m.credibility + 3, 0, 100)
    if (s.panel.clashes > 3 && s.panel.moderations === 0) { m.controversy = clamp(m.controversy + 8, 0, 100); m.credibility = clamp(m.credibility - 3, 0, 100) }
    m.guestSatisfaction = s.panel.sats.reduce((a, b) => a + b, 0) / s.panel.sats.length
  }
  const prod = state.productionQuality
  const completion = s.ended === 'completed' ? 1 : s.ended === 'walkout' ? 0.55 : 0.7
  const guestFactor = s.guestId ? m.guestSatisfaction * 0.15 : 8
  m.quality = clamp(Math.round((m.engagement * 0.25 + m.information * 0.2 + m.entertainment * 0.17 + m.credibility * 0.13 + guestFactor + prod * 0.1) * completion) - locationQualityPenalty(s), 0, 100)
  if (s.guestId) {
    const b = state.bookings.find((x) => x.id === s.bookingId)
    if (b && b.recordedWeek === undefined) b.recordedWeek = state.week
  }
}

export function interviewOutcomeText(s: InterviewSession): string {
  if (s.ended === 'walkout') return 'The guest walked out. The episode is usable but tense, and the relationship took a hit.'
  if (s.ended === 'endedEarly') return 'You ended the interview early.'
  const q = s.metrics.quality
  return q >= 75 ? 'An outstanding conversation.' : q >= 60 ? 'A strong episode.' : q >= 45 ? 'A decent episode.' : 'A weak episode.'
}
