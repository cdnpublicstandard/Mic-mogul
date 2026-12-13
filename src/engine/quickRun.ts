/**
 * Quick Run: a 5–10 minute, self-contained mode. Twelve weeks, one guest pick and three interview
 * questions a week, then a shot at the Legend once the show is big enough. Pure and deterministic:
 * every roll is seeded from (seed, week, question, choice), and the guest schedule is drawn up front,
 * so a daily challenge gives everyone the same weeks. It does not touch GameState or Career saves.
 */
import { Rng, clamp, hashSeed } from './rng'
import { FIRST, LAST } from './content/guests'
import { LEGEND_PERSON, REAL_PEOPLE, REAL_VOICE, type RealPerson } from './content/realPeople'
import { LEGEND } from './licensing'
import { SAFE, VOICE } from './content/guestVoice'
import { THEME_BY_ID } from './content/themes'
import {
  BOMBSHELLS, FICTION_LEGEND_DEFLECT, FICTION_LEGEND_LINES, FICTION_RIVALS, FICTION_TITLES, FICTION_TOPICS, HOST_BY_ID, MOVE_QUESTIONS, NEWS_FLASHES, QR_MOVES,
  SHOW_ADJ, SHOW_NOUN, gradeFor, type HostStyle, type QRMove,
} from './content/quickRun'

export const QR_VERSION = 1
export const QR_WEEKS = 12
export const QR_QUESTIONS = 3
export const QR_FINAL_QUESTIONS = 5
export const QR_START_LISTENERS = 1_000
export const QR_LEGEND_AT = 500_000
/** Points needed in the final interview (good 3, ok 1, bad -1, clip +2). */
export const QR_FINAL_PASS = 9
export const QR_RETRY_WEEKS = 2

export type Mood = 'good' | 'ok' | 'bad'

export interface QRGuest {
  id: string
  name: string
  title: string
  category: string
  fame: number
  real: boolean
  legend?: boolean
  topics: string[]
  /** 0..1 style knobs: what lands with them. */
  warm: number
  tough: number
  play: number
  ideas: number
  digging: number
  /** Fictional only: chance-weight of a live bombshell. Always 0 for real people. */
  drama: number
}

export interface QRTurn { move: QRMove; question: string; mood: Mood; reply: string; points: number; clip: boolean; bombshell?: 'checked' | 'rode-good' | 'rode-bad' }

export interface QREpisode {
  week: number
  guest: Pick<QRGuest, 'id' | 'name' | 'real' | 'fame' | 'title'>
  final: boolean
  turns: QRTurn[]
  points: number
  gained: number
  clip: boolean
  result: 'hit' | 'ok' | 'miss'
}

export interface QRInterview {
  guest: QRGuest
  final: boolean
  q: number
  total: number
  turns: QRTurn[]
  options: QRMove[]
  questions: Record<string, string>
  readMove: QRMove | null
  bombshell: string | null
}

export interface QuickRunState {
  v: number
  seed: number
  daily: string | null
  real: boolean
  host: HostStyle['id']
  showName: string
  week: number
  listeners: number
  phase: 'pick' | 'interview' | 'recap' | 'over'
  /** All offers, drawn up front: schedule[week-1] = three guests (small, medium, big). */
  schedule: QRGuest[][]
  interview: QRInterview | null
  episodes: QREpisode[]
  recap: { gained: number; news: string | null; newsEffect: number; legendCall: boolean } | null
  legendUnlocked: boolean
  legendAttempts: number
  nextLegendWeek: number
  result: { landed: boolean; week: number | null; grade: 'S' | 'A' | 'B' | 'C' | 'D' } | null
}

export type QRAction =
  | { type: 'pick'; index: number }
  | { type: 'ask'; move: QRMove }
  | { type: 'bombshell'; choice: 'check' | 'ride' }
  | { type: 'next' }
  | { type: 'callLegend' }
  | { type: 'endSeason' }

const r = (seed: number, ...k: (string | number)[]) => new Rng(hashSeed(`${seed}:${k.join(':')}`))

/** Listeners a guest can bring on a perfect episode. */
export const fanbase = (fame: number) => Math.round(120 * Math.pow(1.085, fame))
/** Listeners you need before a guest will say yes. */
export const requiredListeners = (fame: number) => (fame < 45 ? 0 : Math.round(fanbase(fame) * 0.08 / 100) * 100)

const DEEP = new Set(['consciousness', 'meaning-of-life', 'ai', 'space', 'physics', 'books', 'ethics', 'faith-modern', 'psychology', 'longevity'])
const DETAIL_CATS = new Set(['tech', 'journalist', 'scientist', 'investor', 'entrepreneur'])

function fromReal(p: RealPerson, legend = false): QRGuest {
  const h = new Rng(hashSeed(`qr-real:${p.key}`))
  const deep = p.interests.filter((i) => DEEP.has(i)).length
  return {
    id: `real:${p.key}`, name: p.name, title: p.title, category: p.category, fame: p.fame, real: true, legend,
    topics: [...p.interests],
    warm: p.warmth, tough: p.debate, play: p.humour,
    ideas: clamp(0.35 + deep * 0.22 + h.range(-0.1, 0.1), 0, 1),
    digging: clamp((DETAIL_CATS.has(p.category) ? 0.7 : 0.25 + (1 - p.humour) * 0.4) + h.range(-0.1, 0.1), 0, 1),
    drama: 0,
  }
}

function fictional(rng: Rng, fame: number, i: number): QRGuest {
  const category = rng.pick(Object.keys(FICTION_TITLES))
  const name = `${rng.pick(FIRST)} ${rng.pick(LAST)}`
  return {
    id: `fic:${i}:${name.toLowerCase().replace(/[^a-z]+/g, '-')}`, name, title: rng.pick(FICTION_TITLES[category]!), category, fame, real: false,
    topics: [...FICTION_TOPICS[category]!],
    warm: rng.range(0.15, 0.95), tough: rng.range(0.1, 0.95), play: rng.range(0.1, 0.95), ideas: rng.range(0.1, 0.9), digging: rng.range(0.1, 0.9),
    drama: rng.chance(0.45) ? rng.range(0.4, 1) : 0,
  }
}

export function legendGuest(real: boolean): QRGuest {
  if (real) return fromReal(LEGEND_PERSON, true)
  return { id: 'legend', name: LEGEND.fictionalName, title: LEGEND.fictionalTitle, category: 'podcaster', fame: 99, real: false, legend: true, topics: ['martial-arts', 'standup', 'consciousness', 'hunting-outdoors'], warm: 0.75, tough: 0.6, play: 0.85, ideas: 0.75, digging: 0.4, drama: 0 }
}

/** Three offers a week: a safe small booking, a mid-size one, and a big name that may need more listeners. */
function buildSchedule(seed: number, real: boolean): QRGuest[][] {
  const rng = r(seed, 'schedule')
  const used = new Set<string>()
  const reals = real ? rng.shuffle([...REAL_PEOPLE]) : []
  let n = 0
  const take = (lo: number, hi: number): QRGuest => {
    // about 60% of offers are real people when the pool is on
    if (real && rng.chance(0.6)) {
      const p = reals.find((x) => !used.has(x.key) && x.fame >= lo && x.fame <= hi)
      if (p) { used.add(p.key); return fromReal(p) }
    }
    return fictional(rng, rng.int(lo, hi), n++)
  }
  const out: QRGuest[][] = []
  for (let w = 1; w <= QR_WEEKS + 2; w++) {
    const s = Math.min(1, (w - 1) / 9)
    out.push([take(20 + s * 18 | 0, 40 + s * 12 | 0), take(45 + s * 12 | 0, 62 + s * 10 | 0), take(66 + s * 10 | 0, 82 + s * 8 | 0)])
  }
  return out
}

export interface QuickRunInput { seed: number; real: boolean; host: HostStyle['id']; daily?: string | null }

export function newQuickRun(input: QuickRunInput): QuickRunState {
  const rng = r(input.seed, 'name')
  return {
    v: QR_VERSION, seed: input.seed >>> 0, daily: input.daily ?? null, real: input.real, host: HOST_BY_ID.has(input.host) ? input.host : 'heart',
    showName: `The ${rng.pick(SHOW_ADJ)} ${rng.pick(SHOW_NOUN)}`,
    week: 1, listeners: QR_START_LISTENERS, phase: 'pick',
    schedule: buildSchedule(input.seed >>> 0, input.real),
    interview: null, episodes: [], recap: null,
    legendUnlocked: false, legendAttempts: 0, nextLegendWeek: 1, result: null,
  }
}

/** Daily seed: the same for everyone on a calendar date (YYYY-MM-DD). */
export const dailySeed = (date: string) => hashSeed(`mic-mogul-daily:${date}`)

export const offers = (s: QuickRunState) => s.schedule[s.week - 1] ?? []
export const canBook = (s: QuickRunState, g: QRGuest) => s.listeners >= requiredListeners(g.fame)
export const host = (s: QuickRunState) => HOST_BY_ID.get(s.host)!

function topicName(g: QRGuest, rng: Rng) { return (THEME_BY_ID[rng.pick(g.topics)]?.name ?? 'the work').toLowerCase() }

/** How well a move suits this guest at this point of the interview (about -1..1). Pure. */
export function moveScore(s: QuickRunState, iv: QRInterview, move: QRMove): number {
  const g = iv.guest
  const drift = r(s.seed, 'drift', s.week, s.legendAttempts, iv.q, move).range(-0.3, 0.3)
  const used = iv.turns.filter((t) => t.move === move).length
  const hard = iv.final ? 0.3 : (g.fame / 100) * 0.25
  return g[move] * 1.2 - 0.52 + drift + (host(s).bonus[move] ?? 0) - used * 0.35 - hard
}

function setupQuestion(s: QuickRunState, iv: QRInterview) {
  const rng = r(s.seed, 'opts', s.week, s.legendAttempts, iv.q)
  iv.options = rng.shuffle([...QR_MOVES]).slice(0, 3)
  const first = iv.guest.name.split(' ')[0]!
  iv.questions = {}
  for (const m of iv.options) iv.questions[m] = rng.pick(MOVE_QUESTIONS[m]).replace(/\{t\}/g, topicName(iv.guest, rng)).replace(/\{first\}/g, first)
  const ranked = [...iv.options].sort((a, b) => moveScore(s, iv, b) - moveScore(s, iv, a))
  iv.readMove = rng.chance(host(s).readAccuracy) ? ranked[0]! : ranked[1]!
}

function startInterview(s: QuickRunState, guest: QRGuest, final: boolean) {
  const iv: QRInterview = { guest, final, q: 0, total: final ? QR_FINAL_QUESTIONS : QR_QUESTIONS, turns: [], options: [], questions: {}, readMove: null, bombshell: null }
  setupQuestion(s, iv)
  s.interview = iv
  s.phase = 'interview'
}

function reply(g: QRGuest, move: QRMove, mood: Mood, rng: Rng): string {
  const t = topicName(g, rng)
  const fill = (x: string) => x.replace(/\{t\}/g, t)
  if (g.real) {
    const p = g.legend ? LEGEND_PERSON : REAL_PEOPLE.find((x) => `real:${x.key}` === g.id)
    if (!p) return fill(rng.pick(SAFE[mood]))
    // contested pushes get an in-character deflection; nothing is put in their mouth
    if (move === 'tough' && mood === 'bad') return fill(rng.pick(p.deflect))
    const group = move === 'digging' ? 'facts' : move
    const base = fill(rng.pick(REAL_VOICE[group][mood]))
    if (mood === 'bad') return base
    const sig = fill(rng.pick(p.lines))
    return mood === 'good' ? (rng.chance(0.5) ? sig : `${base} ${sig}`) : base
  }
  if (g.legend) return mood === 'bad' ? rng.pick(FICTION_LEGEND_DEFLECT) : fill(rng.pick(FICTION_LEGEND_LINES))
  const key = move === 'digging' ? 'facts' : move
  return fill(rng.pick(VOICE[key][mood]))
}

const POINTS: Record<Mood, number> = { good: 3, ok: 1, bad: -1 }

function ask(s: QuickRunState, move: QRMove): string | null {
  const iv = s.interview
  if (!iv || iv.bombshell) return 'Not now.'
  if (!iv.options.includes(move)) return 'That question isn’t on the card.'
  const sc = moveScore(s, iv, move)
  const rng = r(s.seed, 'ask', s.week, s.legendAttempts, iv.q, move)
  const pGood = clamp(0.42 + 0.5 * sc, 0.06, 0.92)
  const pBad = clamp(0.22 - 0.45 * sc, 0.04, 0.75)
  const roll = rng.next()
  const mood: Mood = roll < pGood ? 'good' : roll > 1 - pBad ? 'bad' : 'ok'
  const clip = mood === 'good' && rng.chance(0.14 + iv.guest.play * 0.1 + host(s).clipBonus)
  const turn: QRTurn = { move, question: iv.questions[move]!, mood, reply: reply(iv.guest, move, mood, rng), points: POINTS[mood] + (clip ? 2 : 0), clip }
  iv.turns.push(turn)
  iv.q++
  // fictional guests only: a live bombshell, once, on the middle question
  if (!iv.guest.real && !iv.final && iv.q === 2 && iv.guest.drama > 0 && rng.chance(iv.guest.drama * 0.55)) {
    iv.bombshell = rng.pick(BOMBSHELLS).replace('{name}', iv.guest.name.split(' ')[0]!).replace('{rival}', rng.pick(FICTION_RIVALS))
    return null
  }
  if (iv.q >= iv.total) finishInterview(s)
  else setupQuestion(s, iv)
  return null
}

function bombshell(s: QuickRunState, choice: 'check' | 'ride'): string | null {
  const iv = s.interview
  if (!iv?.bombshell) return 'No bombshell.'
  const last = iv.turns[iv.turns.length - 1]!
  if (choice === 'check') { last.bombshell = 'checked'; last.points += 1 }
  else {
    const good = r(s.seed, 'bomb', s.week).chance(0.5 + (s.host === 'firebrand' ? 0.15 : 0))
    last.bombshell = good ? 'rode-good' : 'rode-bad'
    last.points += good ? 4 : -3
    if (good) last.clip = true
  }
  iv.bombshell = null
  if (iv.q >= iv.total) finishInterview(s)
  else setupQuestion(s, iv)
  return null
}

function finishInterview(s: QuickRunState) {
  const iv = s.interview!
  const points = iv.turns.reduce((a, t) => a + t.points, 0)
  const clip = iv.turns.some((t) => t.clip)
  const g = iv.guest
  if (iv.final) {
    s.legendAttempts++
    const landed = points >= QR_FINAL_PASS
    s.episodes.push({ week: s.week, guest: pick(g), final: true, turns: iv.turns, points, gained: 0, clip, result: landed ? 'hit' : 'miss' })
    s.interview = null
    if (landed) { s.phase = 'over'; s.result = { landed: true, week: s.week, grade: gradeFor(s.week) }; return }
    s.nextLegendWeek = s.week + QR_RETRY_WEEKS
    s.recap = { gained: 0, news: `${g.name} says “maybe another time”. You can try again in ${QR_RETRY_WEEKS} weeks.`, newsEffect: 0, legendCall: false }
    s.phase = 'recap'
    return
  }
  const q = points / (QR_QUESTIONS * 3)
  let gained = 0
  if (points <= 0) gained = -Math.round(s.listeners * 0.07)
  else gained = Math.round(fanbase(g.fame) * q * 0.9 + s.listeners * 0.3 * q + (clip ? fanbase(g.fame) * 0.5 + s.listeners * 0.15 : 0))
  s.listeners = Math.max(100, s.listeners + gained)
  const flash = r(s.seed, 'news', s.week)
  let news: string | null = null, newsEffect = 0
  if (flash.chance(0.4)) {
    const n = flash.pick(NEWS_FLASHES)
    newsEffect = Math.round(s.listeners * n.effect)
    s.listeners += newsEffect
    news = n.text
  }
  s.episodes.push({ week: s.week, guest: pick(g), final: false, turns: iv.turns, points, gained, clip, result: points >= 5 ? 'hit' : points >= 2 ? 'ok' : 'miss' })
  s.interview = null
  if (!s.legendUnlocked && s.listeners >= QR_LEGEND_AT) s.legendUnlocked = true
  s.recap = { gained, news, newsEffect, legendCall: legendReady(s, s.week + 1) }
  s.phase = 'recap'
}

const pick = (g: QRGuest) => ({ id: g.id, name: g.name, real: g.real, fame: g.fame, title: g.title })

/** The Legend's producer is on the line (shown during the pick phase of that week). */
export const legendReady = (s: QuickRunState, week = s.week) => s.legendUnlocked && week >= s.nextLegendWeek && week <= QR_WEEKS

function endSeason(s: QuickRunState) {
  s.phase = 'over'
  s.interview = null
  s.result = { landed: false, week: null, grade: gradeFor(null) }
}

export function quickApply(prev: QuickRunState, a: QRAction): { state: QuickRunState; error: string | null } {
  const s: QuickRunState = structuredClone(prev)
  let error: string | null = null
  if (s.phase === 'over') return { state: prev, error: 'The run is over.' }
  switch (a.type) {
    case 'pick': {
      if (s.phase !== 'pick') { error = 'Not now.'; break }
      const g = offers(s)[a.index]
      if (!g) { error = 'No such guest.'; break }
      if (!canBook(s, g)) { error = `${g.name} needs ${requiredListeners(g.fame).toLocaleString('en-US')} listeners first.`; break }
      startInterview(s, g, false)
      break
    }
    case 'callLegend':
      if (s.phase !== 'pick' || !legendReady(s)) { error = 'The Legend isn’t taking your call yet.'; break }
      startInterview(s, legendGuest(s.real), true)
      break
    case 'ask': error = s.phase === 'interview' ? ask(s, a.move) : 'Not now.'; break
    case 'bombshell': error = s.phase === 'interview' ? bombshell(s, a.choice) : 'Not now.'; break
    case 'next':
      if (s.phase !== 'recap') { error = 'Not now.'; break }
      s.recap = null
      if (s.week >= QR_WEEKS) { endSeason(s); break }
      s.week++
      s.phase = 'pick'
      break
    case 'endSeason': endSeason(s); break
  }
  return error ? { state: prev, error } : { state: s, error: null }
}

// ------------------------------------------------------------------ results and sharing

export interface QRSummary { title: string; record: string; row: string; best: string | null; listeners: number; grade: string }

export function summary(s: QuickRunState): QRSummary {
  const legendName = legendGuest(s.real).name
  const regular = s.episodes.filter((e) => !e.final)
  const wins = regular.filter((e) => e.result !== 'miss').length
  const row = s.episodes.map((e) => (e.final ? (e.result === 'hit' ? '⭐' : '❌') : e.clip && e.result === 'hit' ? '🔥' : e.result === 'hit' ? '🟩' : e.result === 'ok' ? '🟨' : '🟥')).join('')
  const best = [...regular].sort((a, b) => b.gained - a.gained)[0]
  const bestText = best ? `${best.guest.name}${best.clip ? '’s clip went viral' : ' episode'} (week ${best.week}, +${compact(best.gained)})` : null
  const title = s.result?.landed ? `Landed ${legendName} in week ${s.result.week}!` : `Didn’t land ${legendName} this season`
  return { title, record: `${wins}-${regular.length - wins}`, row, best: bestText, listeners: s.listeners, grade: s.result?.grade ?? gradeFor(null) }
}

export function compact(n: number): string {
  const a = Math.abs(n)
  const v = a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(a >= 1e4 ? 0 : 1)}K` : `${Math.round(a)}`
  return (n < 0 ? '-' : '') + v.replace('.0', '')
}

/** Plain text for sharing. Names the result, never quotes anyone. */
export function shareText(s: QuickRunState, url: string): string {
  const m = summary(s)
  return [
    `🎙️ Mic Mogul Quick Run${s.daily ? ` · Daily ${s.daily}` : ''}`,
    `${m.title} Grade ${m.grade}`,
    `Record ${m.record} · ${compact(m.listeners)} listeners`,
    m.row,
    ...(m.best ? [`Best moment: ${m.best}`] : []),
    'A game. Simulated interviews, not real ones.',
    url,
  ].join('\n')
}
