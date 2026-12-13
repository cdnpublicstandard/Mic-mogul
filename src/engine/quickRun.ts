/**
 * Quick Run: a 5–10 minute, self-contained mode. Twelve weeks, one guest a week, three questions an
 * episode, then a shot at the Legend once the show is big enough. Pure and deterministic: every roll
 * is seeded from (seed, week, question, choice), and the base guest schedule is drawn up front, so a
 * daily challenge gives everyone the same weeks. It does not touch GameState or Career saves.
 *
 * v2 (game v2.3.0): interviews have a shape. Each guest has a personality and something they hold
 * back; good answers build rapport, a good answer can be followed up, a flop can be recovered, and a
 * warmed-up guest drops a hook you can ask about. Small guests matter: they refer bigger names, come
 * back later, and their fans stay loyal (casual listeners drift away each week, loyal ones don't).
 * The Legend's final interview looks at your season: clips, loyal fans and who vouches for you.
 */
import { Rng, clamp, hashSeed } from './rng'
import { FIRST, LAST } from './content/guests'
import { LEGEND_PERSON, REAL_BY_KEY, REAL_PEOPLE, REAL_VOICE, type RealPerson } from './content/realPeople'
import { LEGEND } from './licensing'
import { SAFE, VOICE } from './content/guestVoice'
import { THEME_BY_ID } from './content/themes'
import {
  BOMBSHELLS, FICTION_LEGEND_DEFLECT, FICTION_LEGEND_LINES, FICTION_RIVALS, FICTION_TITLES, FICTION_TOPICS, HOST_BY_ID, HOST_STYLES, MOVE_QUESTIONS, NEWS_FLASHES, QR_MOVES,
  SHOW_ADJ, SHOW_NOUN, gradeFor, type HostStyle, type QRMove,
} from './content/quickRun'
import {
  ARCS, ARC_BY_ID, CUES, FOLLOW_ASK, FOLLOW_REPLY, LEGEND_CALLBACK_ASK, LEGEND_CALLBACK_REPLY, PASSION, QUIRKS, QUIRK_BY_ID, REAL_OPENERS, RECOVER_ASK, RECOVER_REPLY,
  REFERRAL_OPENERS, RETURN_OPENERS, STORY_CUE, STUDIO_LEVELS, WARN, studioLevel,
} from './content/quickRunStories'
import { BOLD_ASK, BOLD_GOOD, BOLD_WALKOUT, BOLD_WRAP, GUEST_SHOWS, QR_EVENTS, QR_EVENT_BY_ID, QR_GEAR_BY_ID, UNLOCKS, type QREventEffect, type QRGear, type Unlock } from './content/quickRunExtras'
import { CAREER_TARGETS, REAL_TARGETS, TARGET_BY_ID, type CareerTargetId } from './content/careerTargets'

export const QR_VERSION = 3
/** Rules version, part of every challenge link: a link made under other rules is refused, not misplayed. */
export const QR_RULES = 3
export const QR_WEEKS = 12
export const QR_QUESTIONS = 3
export const QR_FINAL_QUESTIONS = 5
export const QR_START_LISTENERS = 1_000
export const QR_LEGEND_AT = 500_000
/** Points needed in the final interview (good 3, ok 1, bad -1, clip +2, story +2, plus your head start). */
export const QR_FINAL_PASS = 12
export const QR_START_CASH = 300
/** Weeks between guest spots on other shows. */
export const QR_SPOT_GAP = 3
export const QR_RETRY_WEEKS = 2
/** How much harder the Legend is to impress than a normal guest. */
export const QR_FINAL_HARD = 0.5
/** Rapport needed before a guest drops the hook of their story. */
export const QR_HOOK_AT = 3
/** Share of casual (not loyal) listeners who drift away each week. */
export const QR_CHURN = 0.05
/** Loyal fans who bring a friend each week. */
export const QR_WORD_OF_MOUTH = 0.05

export type Mood = 'good' | 'ok' | 'bad'
/** The five basic moves plus the situational ones: follow up, recover, ask about the story, and (final only) bring up your best episode. */
export type QROption = QRMove | 'follow' | 'recover' | 'story' | 'callback' | 'bold'
export type Tier = 0 | 1 | 2 | 3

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
  /** 0 small, 1 medium, 2 big, 3 bonus (a referral or a returning guest). */
  tier?: Tier
  /** Fictional only: personality (content/quickRunStories QUIRKS). */
  quirk?: string
  /** Fictional: an ARCS id. Real people and the real Legend: 'passion' (a topic from their public work). */
  arc?: string
  /** Bonus guests: who sent them, or that they are back by popular demand. */
  referredBy?: string
  returning?: boolean
  /** What you talked about last time (returning guests). */
  lastTopic?: string
}

export interface QRTurn {
  move: QROption
  question: string
  mood: Mood
  reply: string
  points: number
  clip: boolean
  bombshell?: 'checked' | 'rode-good' | 'rode-bad'
  /** The answer dropped a hook (there is a story to ask about). */
  hook?: boolean
  /** This turn told the story. */
  story?: boolean
  /** Rapport after this turn. */
  rapport?: number
  /** A bold question that missed: the interview ended here. */
  walkout?: boolean
  /** Views on the clip, when this answer went viral. */
  views?: number
}

export interface QREpisode {
  week: number
  guest: Pick<QRGuest, 'id' | 'name' | 'real' | 'fame' | 'title'> & { tier?: Tier; category?: string }
  final: boolean
  turns: QRTurn[]
  points: number
  gained: number
  clip: boolean
  result: 'hit' | 'ok' | 'miss'
  /** The guest told you their story on air. */
  story?: boolean
  topic?: string
  /** You were a guest on another show this week (no interview of your own). */
  spot?: boolean
  /** Views on the episode's best clip. */
  views?: number
  walkout?: boolean
}

export interface QRInterview {
  guest: QRGuest
  final: boolean
  q: number
  total: number
  turns: QRTurn[]
  options: QROption[]
  questions: Record<string, string>
  /** What the room cue points at (usually, not always, the best basic move). Kept for bots and tests. */
  readMove: QRMove | null
  /** What you notice: plain observations, not instructions. */
  cues: string[]
  bombshell: string | null
  /** Opening line when the red light comes on. */
  opener: string
  /** One topic per episode, so the conversation hangs together. */
  topic: string
  rapport: number
  hookDropped: boolean
  storyTold: boolean
  /** Final only: points you start with from your season (shown before the first question). */
  headStart: number
  headStartWhy: string[]
  /** Which question offers the bold gamble (-1: none this episode). */
  boldAt?: number
  boldUsed?: boolean
  /** From this week's surprise event. */
  eventPts?: number
  clipBoost?: number
  eventNote?: { icon: string; text: string; good: boolean } | null
}

export interface QRRecap {
  gained: number
  news: string | null
  newsEffect: number
  legendCall: boolean
  /** Casual listeners who drifted away this week (loyal fans stay). */
  churn?: number
  loyalGained?: number
  wordOfMouth?: number
  /** The studio moved up a level: its new name. */
  studioUp?: string | null
  /** A guest sent you a bigger name for next week. */
  referral?: string | null
  /** Someone wants to come back next week. */
  returning?: string | null
  /** Earnings this week. */
  cash?: number
  /** You were the guest this week: on which show, and how it went. */
  spot?: { show: string; good: boolean } | null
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
  /** Listeners who never drift away; built mostly by smaller, friendlier guests. */
  loyal: number
  phase: 'pick' | 'event' | 'interview' | 'recap' | 'over'
  /** A surprise waiting for your one-tap answer (phase 'event'): which one, and the guest you picked. */
  event?: { id: string; index: number } | null
  /** Who the final interview is with (one of the ten career targets; 'broadcast' is the Legend). */
  target?: CareerTargetId
  /** The show's earnings, spent on gear. */
  cash?: number
  gear?: QRGear['id'][]
  /** Times you were a guest on someone else's show, and the last week you did it. */
  spots?: number
  lastSpot?: number
  /** Base offers, drawn up front: schedule[week-1] = three guests (small, medium, big). */
  schedule: QRGuest[][]
  /** A fourth offer this week: a referral or a returning favourite. It never needs listeners. */
  bonus: QRGuest | null
  /** Guests who had a hit episode with you (they can come back, and they vouch for you). */
  alumni: QRGuest[]
  interview: QRInterview | null
  episodes: QREpisode[]
  recap: QRRecap | null
  legendUnlocked: boolean
  legendAttempts: number
  nextLegendWeek: number
  result: { landed: boolean; week: number | null; grade: 'S' | 'A' | 'B' | 'C' | 'D' } | null
}

export type QRAction =
  | { type: 'pick'; index: number }
  | { type: 'ask'; move: QROption }
  | { type: 'bombshell'; choice: 'check' | 'ride' }
  | { type: 'next' }
  | { type: 'callLegend' }
  | { type: 'endSeason' }
  | { type: 'event'; choice: 0 | 1 }
  | { type: 'guestSpot' }
  | { type: 'buy'; id: QRGear['id'] }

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
    drama: 0, arc: 'passion',
  }
}

function fictional(rng: Rng, fame: number, i: number): QRGuest {
  const category = rng.pick(Object.keys(FICTION_TITLES))
  const name = `${rng.pick(FIRST)} ${rng.pick(LAST)}`
  const g: QRGuest = {
    id: `fic:${i}:${name.toLowerCase().replace(/[^a-z]+/g, '-')}`, name, title: rng.pick(FICTION_TITLES[category]!), category, fame, real: false,
    topics: [...FICTION_TOPICS[category]!],
    warm: rng.range(0.15, 0.95), tough: rng.range(0.1, 0.95), play: rng.range(0.1, 0.95), ideas: rng.range(0.1, 0.9), digging: rng.range(0.1, 0.9),
    drama: rng.chance(0.45) ? rng.range(0.4, 1) : 0,
  }
  // personality and a held-back story; the quirk nudges what they love and hate
  const q = rng.pick(QUIRKS)
  g.quirk = q.id
  g.arc = rng.pick(ARCS).id
  g[q.loves] = clamp(g[q.loves] + 0.25, 0, 1)
  g[q.hates] = clamp(g[q.hates] - 0.3, 0, 1)
  return g
}

export const QR_TARGETS = CAREER_TARGETS.map((t) => t.id)
/** The final interview's guest: the Legend by default, or any of the ten career targets. */
export function legendGuest(real: boolean, target: CareerTargetId = 'broadcast'): QRGuest {
  if (target !== 'broadcast' && TARGET_BY_ID.has(target)) {
    const t = TARGET_BY_ID.get(target)!
    if (real) { const p = REAL_BY_KEY.get(REAL_TARGETS[target].realKey); if (p) return { ...fromReal(p, true), fame: 99 } }
    const k = t.temperament
    return {
      id: `target:${t.id}`, name: t.name, title: t.title, category: t.circle[0] ?? 'podcaster', fame: 99, real: false, legend: true,
      topics: t.themes.filter((x) => THEME_BY_ID[x]).length ? t.themes.filter((x) => THEME_BY_ID[x]) : ['meaning-of-life'],
      warm: k.prefersFriendly, tough: k.debateAppetite, play: clamp(k.charisma / 100, 0, 1), ideas: clamp(k.expertise / 110, 0, 1), digging: clamp(k.expertise / 130, 0, 1), drama: 0, arc: 'passion',
    }
  }
  if (real) return fromReal(LEGEND_PERSON, true)
  return { id: 'legend', name: LEGEND.fictionalName, title: LEGEND.fictionalTitle, category: 'podcaster', fame: 99, real: false, legend: true, topics: ['martial-arts', 'standup', 'consciousness', 'hunting-outdoors'], warm: 0.75, tough: 0.6, play: 0.85, ideas: 0.75, digging: 0.4, drama: 0, arc: 'passion' }
}

const TIER_RANGE = (w: number): [number, number][] => {
  const s = Math.min(1, (w - 1) / 9)
  return [[20 + s * 18 | 0, 40 + s * 12 | 0], [45 + s * 12 | 0, 62 + s * 10 | 0], [66 + s * 10 | 0, 82 + s * 8 | 0]]
}

/** Three offers a week: a safe small booking, a mid-size one, and a big name that may need more listeners. */
function buildSchedule(seed: number, real: boolean): QRGuest[][] {
  const rng = r(seed, 'schedule')
  // the ten possible final guests never turn up as ordinary bookings, so every pick sees the same weekly guests
  const used = new Set<string>(Object.values(REAL_TARGETS).map((t) => t.realKey))
  const reals = real ? rng.shuffle([...REAL_PEOPLE]) : []
  let n = 0
  const take = (lo: number, hi: number, tier: Tier): QRGuest => {
    // about 60% of offers are real people when the pool is on
    if (real && rng.chance(0.6)) {
      const p = reals.find((x) => !used.has(x.key) && x.fame >= lo && x.fame <= hi)
      if (p) { used.add(p.key); return { ...fromReal(p), tier } }
    }
    return { ...fictional(rng, rng.int(lo, hi), n++), tier }
  }
  const out: QRGuest[][] = []
  for (let w = 1; w <= QR_WEEKS + 2; w++) {
    const t = TIER_RANGE(w)
    out.push([take(t[0]![0], t[0]![1], 0), take(t[1]![0], t[1]![1], 1), take(t[2]![0], t[2]![1], 2)])
  }
  return out
}

export interface QuickRunInput { seed: number; real: boolean; host: HostStyle['id']; daily?: string | null; target?: CareerTargetId }

export function newQuickRun(input: QuickRunInput): QuickRunState {
  const rng = r(input.seed, 'name')
  const daily = input.daily ?? null
  return {
    v: QR_VERSION, seed: input.seed >>> 0, daily, real: input.real,
    // the daily challenge has one host style for everyone, so scores compare
    host: daily ? dailyHost(daily) : HOST_BY_ID.has(input.host) ? input.host : 'heart',
    showName: `The ${rng.pick(SHOW_ADJ)} ${rng.pick(SHOW_NOUN)}`,
    week: 1, listeners: QR_START_LISTENERS, loyal: 0, phase: 'pick',
    schedule: buildSchedule(input.seed >>> 0, input.real),
    bonus: null, alumni: [],
    interview: null, episodes: [], recap: null,
    legendUnlocked: false, legendAttempts: 0, nextLegendWeek: 1, result: null, event: null,
    // you choose your final guest, on the daily too (the weekly guests are the same whoever you pick)
    target: input.target && TARGET_BY_ID.has(input.target) ? input.target : daily ? dailyTarget(daily) : 'broadcast',
    cash: QR_START_CASH, gear: [], spots: 0, lastSpot: -9,
  }
}

/** The one week of the run with a surprise event (weeks 3–9). Same for everyone on the same challenge. */
export const eventWeek = (seed: number) => r(seed, 'event-week').int(3, 9)

// ------------------------------------------------------------------ daily challenge and challenge links

/** Daily seed: the same for everyone on a UTC calendar date (YYYY-MM-DD). */
export const dailySeed = (date: string) => hashSeed(`mic-mogul-daily:${date}`)
/** The daily challenge's host style: one per day, the same for everyone. */
/** The daily's final guest rotates through the ten targets. */
export const dailyTarget = (date: string): CareerTargetId => QR_TARGETS[hashSeed(`mic-mogul-daily-target:${date}`) % QR_TARGETS.length]!
export const dailyHost = (date: string): HostStyle['id'] => HOST_STYLES[hashSeed(`mic-mogul-daily-host:${date}`) % HOST_STYLES.length]!.id

export interface Challenge { daily: string | null; seed: number; real: boolean; host: HostStyle['id']; target?: CareerTargetId }
const HOST_CODE: Record<HostStyle['id'], string> = { comic: 'c', heart: 'h', nerd: 'n', firebrand: 'f' }
const CODE_HOST = Object.fromEntries(Object.entries(HOST_CODE).map(([k, v]) => [v, k])) as Record<string, HostStyle['id']>

/** A short, URL-safe code for a challenge: rules version, daily date or seed, guest pool, host. */
export function encodeChallenge(c: Challenge): string {
  const pool = c.real ? 'm' : 'f'
  return c.daily ? `${QR_RULES}.d.${c.daily.replace(/-/g, '')}.${pool}.${Math.max(0, QR_TARGETS.indexOf(c.target ?? dailyTarget(c.daily)))}` : `${QR_RULES}.r.${(c.seed >>> 0).toString(36)}.${pool}.${HOST_CODE[c.host]}.${Math.max(0, QR_TARGETS.indexOf(c.target ?? 'broadcast'))}`
}
/** Parses a challenge code. Returns null for anything malformed or made under other rules. */
export function decodeChallenge(code: string): Challenge | null {
  if (typeof code !== 'string' || code.length > 40) return null
  const p = code.trim().split('.')
  if (p[0] !== String(QR_RULES)) return null
  if (p[1] === 'd' && (p.length === 4 || (p.length === 5 && /^\d$/.test(p[4]!) && QR_TARGETS[+p[4]!])) && /^\d{8}$/.test(p[2]!) && (p[3] === 'm' || p[3] === 'f')) {
    const d = `${p[2]!.slice(0, 4)}-${p[2]!.slice(4, 6)}-${p[2]!.slice(6)}`
    const t = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8))
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== d) return null
    return { daily: d, seed: dailySeed(d), real: p[3] === 'm', host: dailyHost(d), target: p.length === 5 ? QR_TARGETS[+p[4]!]! : dailyTarget(d) }
  }
  if (p[1] === 'r' && (p.length === 5 || (p.length === 6 && /^\d$/.test(p[5]!) && QR_TARGETS[+p[5]!])) && /^[0-9a-z]{1,7}$/.test(p[2]!) && (p[3] === 'm' || p[3] === 'f') && CODE_HOST[p[4]!]) {
    const seed = parseInt(p[2]!, 36)
    if (!Number.isFinite(seed) || seed > 0xffffffff) return null
    return { daily: null, seed, real: p[3] === 'm', host: CODE_HOST[p[4]!]!, target: p.length === 6 ? QR_TARGETS[+p[5]!]! : 'broadcast' }
  }
  return null
}
export const challengeOf = (s: QuickRunState): Challenge => ({ daily: s.daily, seed: s.seed, real: s.real, host: s.host, target: s.target ?? 'broadcast' })
export const challengeUrl = (base: string, s: QuickRunState | Challenge) => `${base.replace(/#.*$/, '')}#qr=${encodeChallenge('schedule' in s ? challengeOf(s) : s)}`

// ------------------------------------------------------------------ offers

export const offers = (s: QuickRunState): QRGuest[] => [...(s.schedule[s.week - 1] ?? []), ...(s.bonus ? [s.bonus] : [])]
/** Bonus guests (referrals, returning favourites) don't need listeners: someone vouched for you. */
export const canBook = (s: QuickRunState, g: QRGuest) => g.tier === 3 || s.listeners >= requiredListeners(g.fame)
export const host = (s: QuickRunState) => HOST_BY_ID.get(s.host)!
export const studio = (s: Pick<QuickRunState, 'listeners'>) => { const lv = studioLevel(s.listeners); return { level: lv, name: STUDIO_LEVELS[lv - 1]!.name } }

const topicLabel = (id: string) => (THEME_BY_ID[id]?.name ?? 'the work').toLowerCase()
const first = (g: QRGuest) => g.name.split(' ')[0]!
const BASIC = new Set<QROption>(QR_MOVES)
const isBasic = (m: QROption): m is QRMove => BASIC.has(m)

/** The move this guest likes least (their red line). */
export function redLine(g: QRGuest): QRMove {
  return [...QR_MOVES].sort((a, b) => g[a] - g[b])[0]!
}

/** How well a basic move suits this guest at this point of the interview (about -1..1). Pure. */
export function moveScore(s: QuickRunState, iv: QRInterview, move: QRMove): number {
  const g = iv.guest
  const drift = r(s.seed, 'drift', s.week, s.legendAttempts, iv.q, move).range(-0.3, 0.3)
  const used = iv.turns.filter((t) => t.move === move).length
  const hard = iv.final ? QR_FINAL_HARD : (g.fame / 100) * 0.25
  const line = move === redLine(g) ? 0.2 : 0
  return g[move] * 1.2 - 0.52 + drift + (host(s).bonus[move] ?? 0) - used * 0.35 - hard - line + iv.rapport * 0.03
}

/** The situational moves' scores. */
function specialScore(s: QuickRunState, iv: QRInterview, m: QROption): number {
  const g = iv.guest
  const hard = iv.final ? QR_FINAL_HARD : (g.fame / 100) * 0.25
  const last = iv.turns[iv.turns.length - 1]
  switch (m) {
    case 'follow': {
      const prev = last && isBasic(last.move) ? last.move : 'warm'
      return g[prev] * 1.2 - 0.52 + (host(s).bonus[prev] ?? 0) + 0.15 - hard + iv.rapport * 0.03
    }
    case 'story': return 0.4 + iv.rapport * 0.06 - hard * 0.5 + (s.host === 'heart' ? 0.1 : 0)
    case 'callback': { const best = bestEpisode(s); return best ? 0.3 + (best.clip ? 0.2 : 0) + (best.story ? 0.1 : 0) - hard * 0.5 : -1 }
    default: return 0
  }
}

export function bestEpisode(s: QuickRunState): QREpisode | null {
  const regular = s.episodes.filter((e) => !e.final && e.result === 'hit')
  return regular.sort((a, b) => b.points - a.points || b.gained - a.gained)[0] ?? null
}

function fill(text: string, iv: QRInterview, extra: Record<string, string> = {}): string {
  return text.replace(/\{t\}/g, iv.topic).replace(/\{first\}/g, first(iv.guest)).replace(/\{(\w+)\}/g, (m, k: string) => extra[k] ?? m)
}

/** Sets up the next question: three basic moves, maybe one situational move, and what you notice. */
function setupQuestion(s: QuickRunState, iv: QRInterview) {
  const rng = r(s.seed, 'opts', s.week, s.legendAttempts, iv.q)
  const base = rng.shuffle([...QR_MOVES]).slice(0, 3)
  iv.options = [...base]
  iv.questions = {}
  for (const m of base) iv.questions[m] = fill(rng.pick(MOVE_QUESTIONS[m]), iv)
  const last = iv.turns[iv.turns.length - 1]
  // one situational card at most, in this order of priority
  let special: QROption | null = null
  if (iv.final && iv.q === 0 && bestEpisode(s)) special = 'callback'
  else if (iv.hookDropped && !iv.storyTold) special = 'story'
  else if (last?.mood === 'good' && !last.story) special = 'follow'
  else if (last?.mood === 'bad') special = 'recover'
  if (special) {
    iv.options.push(special)
    const best = bestEpisode(s)
    const arc = iv.guest.arc && iv.guest.arc !== 'passion' ? ARC_BY_ID.get(iv.guest.arc) : null
    iv.questions[special] = special === 'follow' ? fill(rng.pick(FOLLOW_ASK), iv)
      : special === 'recover' ? fill(rng.pick(RECOVER_ASK), iv)
        : special === 'story' ? fill(arc ? arc.ask : rng.pick(PASSION.ask), iv)
          : fill(rng.pick(LEGEND_CALLBACK_ASK), iv, { best: best?.guest.name ?? 'my best guest' })
  }
  // what you notice: usually points at the best basic move, sometimes the runner-up; host style sets how clear
  const ranked = [...base].sort((a, b) => moveScore(s, iv, b) - moveScore(s, iv, a))
  const clear = rng.chance(host(s).readAccuracy)
  iv.readMove = clear ? ranked[0]! : ranked[1]!
  iv.cues = [rng.pick(CUES[iv.readMove])]
  const line = redLine(iv.guest)
  if (base.includes(line) && line !== iv.readMove && rng.chance(0.45)) iv.cues.push(WARN[line])
  else if (special === 'story') iv.cues.push(STORY_CUE)
  // the bold gamble, at most once an episode, never in the Legend's final
  if (!iv.final && !iv.boldUsed && iv.q === iv.boldAt && iv.q < iv.total) {
    iv.options.push('bold')
    iv.questions.bold = fill(r(s.seed, 'bold-q', s.week, iv.q).pick(BOLD_ASK), iv)
  }
}

function opener(g: QRGuest, iv: QRInterview, rng: Rng): string {
  if (g.returning) return fill(rng.pick(RETURN_OPENERS).replace(/\{t\}/g, g.lastTopic ?? iv.topic), iv)
  if (g.referredBy) return fill(rng.pick(REFERRAL_OPENERS), iv, { ref: g.referredBy })
  if (g.legend && !g.real) return fill(rng.pick(FICTION_LEGEND_LINES), iv)
  if (g.real || !g.quirk) return rng.pick(REAL_OPENERS)
  return rng.pick(QUIRK_BY_ID.get(g.quirk)!.intro)
}

function startInterview(s: QuickRunState, guest: QRGuest, final: boolean) {
  const rng = r(s.seed, 'open', s.week, s.legendAttempts, guest.id)
  const iv: QRInterview = {
    guest, final, q: 0, total: final ? QR_FINAL_QUESTIONS : QR_QUESTIONS, turns: [], options: [], questions: {}, readMove: null, cues: [], bombshell: null,
    opener: '', topic: topicLabel(rng.pick(guest.topics)), rapport: guest.returning ? 2 : guest.referredBy ? 1 : 0, hookDropped: false, storyTold: false, headStart: 0, headStartWhy: [],
  }
  iv.opener = opener(guest, iv, rng)
  const b = r(s.seed, 'bold', s.week, s.legendAttempts)
  iv.boldAt = !final && b.chance(0.7) ? b.int(1, 2) : -1
  iv.boldUsed = false
  if (has(s, 'headphones')) iv.rapport += 1
  if (final) {
    const why: string[] = []
    if (s.episodes.some((e) => !e.final && e.clip)) why.push('You’ve had a clip go viral')
    if (s.listeners > 0 && s.loyal / s.listeners >= 0.25) why.push('Your fans are loyal')
    if (s.alumni.length >= 4) why.push(`${s.alumni.length} past guests vouch for you`)
    if ((s.spots ?? 0) >= 2) why.push(`You’ve been a guest on ${s.spots} shows`)
    iv.headStart = why.length
    iv.headStartWhy = why
  }
  setupQuestion(s, iv)
  s.interview = iv
  s.phase = 'interview'
}

function basicReply(g: QRGuest, iv: QRInterview, move: QRMove, mood: Mood, rng: Rng): string {
  if (g.real) {
    const p = REAL_BY_KEY.get(g.id.replace(/^real:/, ''))
    if (!p) return fill(rng.pick(SAFE[mood]), iv)
    // contested pushes get an in-character deflection; nothing is put in their mouth
    if (move === 'tough' && mood === 'bad') return fill(rng.pick(p.deflect), iv)
    const group = move === 'digging' ? 'facts' : move
    const base = fill(rng.pick(REAL_VOICE[group][mood]), iv)
    if (mood === 'bad') return base
    const sig = fill(rng.pick(p.lines), iv)
    return mood === 'good' ? (rng.chance(0.5) ? sig : `${base} ${sig}`) : base
  }
  if (g.legend) return mood === 'bad' ? rng.pick(FICTION_LEGEND_DEFLECT) : fill(rng.pick(FICTION_LEGEND_LINES), iv)
  const key = move === 'digging' ? 'facts' : move
  const text = fill(rng.pick(VOICE[key][mood]), iv)
  const q = g.quirk ? QUIRK_BY_ID.get(g.quirk) : null
  return q && mood !== 'bad' && rng.chance(0.45) ? `${text} ${rng.pick(q.tag)}` : text
}

function reply(s: QuickRunState, iv: QRInterview, move: QROption, mood: Mood, rng: Rng): string {
  const g = iv.guest
  const last = iv.turns[iv.turns.length - 1]
  switch (move) {
    case 'recover': return rng.pick(RECOVER_REPLY)
    case 'follow': {
      const prev = last && isBasic(last.move) ? last.move : 'warm'
      const lead = rng.pick(FOLLOW_REPLY[mood])
      return mood === 'bad' ? lead : `${lead} ${basicReply(g, iv, prev, mood, rng)}`
    }
    case 'story': {
      const arc = g.arc && g.arc !== 'passion' && !g.real ? ARC_BY_ID.get(g.arc) : null
      if (arc) return arc[mood]
      if (g.real) {
        const p = REAL_BY_KEY.get(g.id.replace(/^real:/, ''))
        const base = fill(rng.pick(PASSION[mood]), iv)
        return mood === 'good' && p ? `${base} ${fill(rng.pick(p.lines), iv)}` : base
      }
      return fill(rng.pick(PASSION[mood]), iv)
    }
    case 'callback': return fill(rng.pick(LEGEND_CALLBACK_REPLY[mood]), iv, { best: bestEpisode(s)?.guest.name ?? 'that' })
    case 'bold': return basicReply(g, iv, 'warm', mood, rng)
    default: return basicReply(g, iv, move, mood, rng)
  }
}

const POINTS: Record<Mood, number> = { good: 3, ok: 1, bad: -1 }
const RAPPORT: Record<Mood, number> = { good: 2, ok: 1, bad: -1 }

function ask(s: QuickRunState, move: QROption): string | null {
  const iv = s.interview
  if (!iv || iv.bombshell) return 'Not now.'
  if (!iv.options.includes(move)) return 'That question isn’t on the card.'
  if (move === 'bold') return askBold(s, iv)
  const rng = r(s.seed, 'ask', s.week, s.legendAttempts, iv.q, move)
  let mood: Mood
  if (move === 'recover') mood = 'ok'
  else {
    const sc = isBasic(move) ? moveScore(s, iv, move) : specialScore(s, iv, move)
    const pGood = clamp(0.42 + 0.5 * sc, 0.06, 0.92)
    const pBad = clamp(0.22 - 0.45 * sc - (has(s, 'soundproof') ? 0.05 : 0), 0.03, 0.75)
    const roll = rng.next()
    mood = roll < pGood ? 'good' : roll > 1 - pBad ? 'bad' : 'ok'
  }
  const story = move === 'story'
  const clipChance = 0.14 + iv.guest.play * 0.1 + host(s).clipBonus + (story ? 0.25 : 0) + (move === 'follow' ? 0.06 : 0) + (iv.clipBoost ?? 0) + (has(s, 'camera') ? 0.06 : 0)
  const clip = mood === 'good' && rng.chance(clipChance)
  let text = reply(s, iv, move, mood, rng)
  iv.rapport = move === 'recover' ? Math.max(iv.rapport, 0) + 1 : Math.max(-2, iv.rapport + RAPPORT[mood] + (story && mood !== 'bad' ? 1 : 0))
  // a warmed-up guest lets something slip: now there's a story to ask about
  let hook = false
  if (!iv.hookDropped && !story && mood !== 'bad' && iv.rapport >= QR_HOOK_AT && iv.guest.arc && iv.q + 1 < iv.total) {
    const arc = iv.guest.arc !== 'passion' && !iv.guest.real ? ARC_BY_ID.get(iv.guest.arc) : null
    text = `${text} ${arc ? arc.hook : fill(rng.pick(PASSION.hook), iv)}`
    iv.hookDropped = hook = true
  }
  if (story) iv.storyTold = true
  const points = POINTS[mood] + (clip ? 2 : 0) + (story && mood === 'good' ? 2 : 0)
  const turn: QRTurn = { move, question: iv.questions[move]!, mood, reply: text, points, clip, rapport: iv.rapport, ...(hook ? { hook } : {}), ...(story ? { story } : {}), ...(clip ? { views: clipViews(s, iv) } : {}) }
  iv.turns.push(turn)
  iv.q++
  // fictional guests only: a live bombshell, once, on the middle question
  if (!iv.guest.real && !iv.final && iv.q === 2 && iv.guest.drama > 0 && rng.chance(iv.guest.drama * 0.55)) {
    iv.bombshell = rng.pick(BOMBSHELLS).replace('{name}', first(iv.guest)).replace('{rival}', rng.pick(FICTION_RIVALS))
    return null
  }
  if (iv.q >= iv.total) finishInterview(s)
  else setupQuestion(s, iv)
  return null
}

/** How many people watched a clip: grows with the guest's fame and your audience. */
function clipViews(s: QuickRunState, iv: QRInterview): number {
  const base = fanbase(iv.guest.fame) * 9 + s.listeners * 4
  const v = base * (0.6 + r(s.seed, 'views', s.week, s.legendAttempts, iv.q).next() * 1.1)
  return Math.round(v / 100) * 100
}

/** The bold question: it lands (big points, a guaranteed clip) or the interview ends on the spot. */
function askBold(s: QuickRunState, iv: QRInterview): string | null {
  const rng = r(s.seed, 'bold-roll', s.week, iv.q)
  const pGood = clamp(0.42 + clamp(iv.rapport, 0, 5) * 0.05 + (s.host === 'firebrand' ? 0.08 : s.host === 'comic' ? 0.04 : 0), 0.25, 0.7)
  const good = rng.chance(pGood)
  iv.boldUsed = true
  const protectedGuest = iv.guest.real || !!iv.guest.legend
  const question = iv.questions.bold!
  if (good) {
    iv.rapport = Math.max(-2, iv.rapport + 2)
    const turn: QRTurn = { move: 'bold', question, mood: 'good', reply: `${rng.pick(BOLD_GOOD)} ${basicReply(iv.guest, iv, 'warm', 'good', rng)}`, points: 5, clip: true, rapport: iv.rapport }
    iv.q++
    turn.views = clipViews(s, iv)
    iv.turns.push(turn)
  } else {
    iv.rapport = Math.max(-2, iv.rapport - 2)
    iv.turns.push({ move: 'bold', question, mood: 'bad', reply: rng.pick(protectedGuest ? BOLD_WRAP : BOLD_WALKOUT), points: -2, clip: false, rapport: iv.rapport, walkout: true })
    iv.q = iv.total
  }
  if (iv.q >= iv.total) finishInterview(s)
  else setupQuestion(s, iv)
  return null
}

function bombshell(s: QuickRunState, choice: 'check' | 'ride'): string | null {
  const iv = s.interview
  if (!iv?.bombshell) return 'No bombshell.'
  const last = iv.turns[iv.turns.length - 1]!
  if (choice === 'check') { last.bombshell = 'checked'; last.points += 1; iv.rapport += 1 }
  else {
    // trust helps: a guest who likes you backs it up
    const good = r(s.seed, 'bomb', s.week).chance(0.45 + (s.host === 'firebrand' ? 0.15 : 0) + clamp(iv.rapport, 0, 4) * 0.04)
    last.bombshell = good ? 'rode-good' : 'rode-bad'
    last.points += good ? 4 : -3
    if (good) { last.clip = true; last.views = clipViews(s, iv) }
  }
  iv.bombshell = null
  if (iv.q >= iv.total) finishInterview(s)
  else setupQuestion(s, iv)
  return null
}

/** Share of an episode's new listeners who become loyal, by guest tier. Small guests build a community. */
const LOYAL_SHARE: Record<Tier, number> = { 0: 0.5, 1: 0.28, 2: 0.1, 3: 0.3 }
/** Chance that a hit episode gets you a referral to a bigger name, by tier. */
const REFERRAL_CHANCE: Record<Tier, number> = { 0: 0.75, 1: 0.5, 2: 0.15, 3: 0.35 }

function finishInterview(s: QuickRunState) {
  const iv = s.interview!
  const turnPts = iv.turns.reduce((a, t) => a + t.points, 0) + (iv.eventPts ?? 0)
  const points = turnPts + iv.headStart
  const clip = iv.turns.some((t) => t.clip)
  const story = iv.turns.some((t) => t.story && t.mood !== 'bad')
  const views = Math.max(0, ...iv.turns.map((t) => t.views ?? 0)) || undefined
  const walkout = iv.turns.some((t) => t.walkout) || undefined
  const g = iv.guest
  const tier: Tier = g.tier ?? 1
  if (iv.final) {
    s.legendAttempts++
    const landed = points >= QR_FINAL_PASS
    s.episodes.push({ week: s.week, guest: pick(g), final: true, turns: iv.turns, points, gained: 0, clip, result: landed ? 'hit' : 'miss', story, topic: iv.topic, views })
    s.interview = null
    if (landed) { s.phase = 'over'; s.result = { landed: true, week: s.week, grade: gradeFor(s.week) }; return }
    s.nextLegendWeek = s.week + QR_RETRY_WEEKS
    s.recap = { gained: 0, news: `${g.name} says “maybe another time”. You scored ${points} of the ${QR_FINAL_PASS} needed. Try again in ${QR_RETRY_WEEKS} weeks.`, newsEffect: 0, legendCall: false }
    s.phase = 'recap'
    return
  }
  const studioBefore = studioLevel(s.listeners)
  // casual listeners drift; loyal fans stay and bring friends
  const churn = Math.round((s.listeners - s.loyal) * QR_CHURN)
  const wordOfMouth = Math.round(s.loyal * QR_WORD_OF_MOUTH)
  s.listeners = Math.max(100, s.listeners - churn + wordOfMouth)
  const q = turnPts / (QR_QUESTIONS * 3)
  let gained = 0
  if (turnPts <= 0) gained = -Math.round((s.listeners - s.loyal) * (tier === 2 ? 0.1 : 0.06))
  else gained = Math.round((fanbase(g.fame) * q * 0.9 + s.listeners * 0.3 * q + (clip ? fanbase(g.fame) * 0.5 + s.listeners * 0.15 : 0) + (story ? fanbase(g.fame) * 0.15 : 0)) * (has(s, 'mic') ? 1.1 : 1))
  s.listeners = Math.max(100, s.listeners + gained)
  const loyalGained = gained > 0 ? Math.round(gained * LOYAL_SHARE[tier]) : 0
  s.loyal = Math.min(s.listeners, s.loyal + loyalGained)
  const flash = r(s.seed, 'news', s.week)
  let news: string | null = null, newsEffect = 0
  if (flash.chance(0.4)) {
    const n = flash.pick(NEWS_FLASHES)
    newsEffect = Math.round(s.listeners * n.effect)
    s.listeners += newsEffect
    news = n.text
  }
  s.loyal = Math.min(s.loyal, s.listeners)
  const result: QREpisode['result'] = turnPts >= 5 ? 'hit' : turnPts >= 2 ? 'ok' : 'miss'
  s.episodes.push({ week: s.week, guest: pick(g), final: false, turns: iv.turns, points, gained, clip, result, story, topic: iv.topic, ...(views ? { views } : {}), ...(walkout ? { walkout } : {}) })
  s.interview = null
  if (!s.legendUnlocked && s.listeners >= QR_LEGEND_AT) s.legendUnlocked = true
  // what next week brings: a referral to a bigger name, or a favourite coming back
  s.bonus = null
  let referral: string | null = null, returning: string | null = null
  const roll = r(s.seed, 'bonus', s.week)
  if (result === 'hit' && !g.legend && s.alumni.every((a) => a.id !== g.id)) s.alumni.push({ ...g, lastTopic: iv.topic, referredBy: undefined, returning: undefined })
  if (s.week < QR_WEEKS) {
    if (result === 'hit' && roll.chance(REFERRAL_CHANCE[tier])) {
      const t = TIER_RANGE(s.week + 1)[2]!
      const fame = clamp(Math.max(t[0], g.fame + 10), t[0], Math.min(95, t[1] + 4))
      const ref = referralGuest(s, fame, roll)
      if (ref) { s.bonus = { ...ref, tier: 3, referredBy: g.name }; referral = ref.name }
    }
    if (!s.bonus && s.week >= 3 && roll.chance(0.3)) {
      const back = s.alumni.filter((a) => a.id !== g.id && !s.episodes.slice(-3).some((e) => e.guest.id === a.id))
      if (back.length) {
        const a = roll.pick(back)
        s.bonus = { ...a, fame: Math.min(95, a.fame + 8), tier: 3, returning: true }
        returning = a.name
      }
    }
  }
  const studioAfter = studioLevel(s.listeners)
  const cash = earnings(s, result)
  s.cash = (s.cash ?? 0) + cash
  s.recap = {
    gained, news, newsEffect, legendCall: legendReady(s, s.week + 1), churn, loyalGained, wordOfMouth, cash,
    studioUp: studioAfter > studioBefore ? STUDIO_LEVELS[studioAfter - 1]!.name : null, referral, returning,
  }
  s.phase = 'recap'
}

/** A guest someone vouched for: from the same pool as the season, not already on the schedule. */
function referralGuest(s: QuickRunState, fame: number, rng: Rng): QRGuest | null {
  const seen = new Set([...s.schedule.flat().map((g) => g.id), ...s.episodes.map((e) => e.guest.id), ...Object.values(REAL_TARGETS).map((t) => `real:${t.realKey}`)])
  if (s.real && rng.chance(0.6)) {
    const p = REAL_PEOPLE.filter((x) => !seen.has(`real:${x.key}`) && Math.abs(x.fame - fame) <= 10)
    if (p.length) return fromReal(rng.pick(p))
  }
  const g = fictional(rng, Math.round(fame), 900 + s.week)
  return seen.has(g.id) ? null : g
}

const pick = (g: QRGuest): QREpisode['guest'] => ({ id: g.id, name: g.name, real: g.real, fame: g.fame, title: g.title, tier: g.tier, category: g.category })

/** The Legend's producer is on the line (shown during the pick phase of that week). */
export const legendReady = (s: QuickRunState, week = s.week) => s.legendUnlocked && week >= s.nextLegendWeek && week <= QR_WEEKS

export const has = (s: Pick<QuickRunState, 'gear'>, id: QRGear['id']) => !!s.gear?.includes(id)

/** What an episode earns: ads grow with the audience, and a hit brings a bonus. */
function earnings(s: QuickRunState, result: QREpisode['result']): number {
  return Math.round((80 + s.listeners * 0.04 + (result === 'hit' ? 150 : result === 'ok' ? 50 : 0)) / 10) * 10
}

/** Can you go on someone else's show this week? Not in the last week, and not too often. */
export const canGuestSpot = (s: QuickRunState) => s.phase === 'pick' && s.week < QR_WEEKS && s.week - (s.lastSpot ?? -9) >= QR_SPOT_GAP
/** The show inviting you this week. */
export const spotShow = (s: Pick<QuickRunState, 'seed' | 'week'>) => r(s.seed, 'spot-show', s.week).pick(GUEST_SHOWS)
/** Roughly how many listeners a guest spot brings (for the card). */
export const spotEstimate = (s: QuickRunState) => Math.round(s.listeners * 0.16 + 1_200)

/** You are the guest this week: their audience hears you, and you skip hosting your own episode. */
function guestSpot(s: QuickRunState): string | null {
  if (!canGuestSpot(s)) return 'You can’t be a guest again so soon.'
  const rng = r(s.seed, 'spot', s.week)
  const show = spotShow(s)
  const good = rng.chance(0.6 + Math.min(0.2, s.episodes.filter((e) => e.result === 'hit').length * 0.03))
  const studioBefore = studioLevel(s.listeners)
  const churn = Math.round((s.listeners - s.loyal) * QR_CHURN)
  const wordOfMouth = Math.round(s.loyal * QR_WORD_OF_MOUTH)
  s.listeners = Math.max(100, s.listeners - churn + wordOfMouth)
  const gained = Math.round(spotEstimate(s) * (good ? 1.25 : 0.55))
  s.listeners += gained
  const loyalGained = Math.round(gained * 0.2)
  s.loyal = Math.min(s.listeners, s.loyal + loyalGained)
  s.spots = (s.spots ?? 0) + 1
  s.lastSpot = s.week
  const cash = 250
  s.cash = (s.cash ?? 0) + cash
  s.episodes.push({ week: s.week, guest: { id: `spot:${s.week}`, name: show, real: false, fame: 0, title: 'You were the guest' }, final: false, turns: [], points: good ? 3 : 1, gained, clip: false, result: good ? 'hit' : 'ok', spot: true })
  if (!s.legendUnlocked && s.listeners >= QR_LEGEND_AT) s.legendUnlocked = true
  s.bonus = null
  const studioAfter = studioLevel(s.listeners)
  s.recap = { gained, news: null, newsEffect: 0, legendCall: legendReady(s, s.week + 1), churn, loyalGained, wordOfMouth, cash, spot: { show, good }, studioUp: studioAfter > studioBefore ? STUDIO_LEVELS[studioAfter - 1]!.name : null, referral: null, returning: null }
  s.phase = 'recap'
  return null
}

/** One tap on the surprise: roll the odds, apply the effect, and start the interview. */
function resolveEvent(s: QuickRunState, choice: 0 | 1): string | null {
  const ev = s.event ? QR_EVENT_BY_ID.get(s.event.id) : null
  const picked = s.event ? offers(s)[s.event.index] : null
  if (!ev || !picked) { s.event = null; s.phase = 'pick'; return null }
  const c = ev.choices[choice === 1 ? 1 : 0]
  const rng = r(s.seed, 'event-roll', s.week, choice)
  const ok = c.odds >= 1 || rng.chance(c.odds)
  const fx: QREventEffect = ok ? c.win : (c.lose ?? {})
  let guest = picked
  if (fx.swap === 'friend') {
    const f = fictional(rng, clamp(picked.fame - 5, 20, 90), 950 + s.week)
    guest = { ...f, tier: picked.tier ?? 1 }
  }
  s.event = null
  startInterview(s, guest, false)
  const iv = s.interview!
  iv.eventPts = fx.pts ?? 0
  iv.rapport = Math.max(-2, iv.rapport + (fx.trust ?? 0))
  iv.clipBoost = fx.clipBoost ?? 0
  if (fx.questions) iv.total = Math.max(2, iv.total + fx.questions)
  iv.eventNote = { icon: ev.icon, text: ok ? c.good : (c.bad ?? c.good), good: ok }
  return null
}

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
      if (s.week === eventWeek(s.seed)) {
        // once a run: a surprise before the red light. Embarrassing ones are for fictional guests only.
        const pool = QR_EVENTS.filter((e) => !e.fictionalOnly || (!g.real && !g.legend))
        s.event = { id: r(s.seed, 'event', s.week).pick(pool).id, index: a.index }
        s.phase = 'event'
        break
      }
      startInterview(s, g, false)
      break
    }
    case 'event': error = s.phase === 'event' ? resolveEvent(s, a.choice) : 'Not now.'; break
    case 'guestSpot': error = s.phase === 'pick' ? guestSpot(s) : 'Not now.'; break
    case 'buy': {
      const item = QR_GEAR_BY_ID.get(a.id)
      if (s.phase !== 'pick' || !item) { error = 'Not now.'; break }
      if (has(s, a.id)) { error = 'You already have that.'; break }
      if ((s.cash ?? 0) < item.price) { error = `You need $${item.price.toLocaleString('en-US')}.`; break }
      s.cash = (s.cash ?? 0) - item.price
      s.gear = [...(s.gear ?? []), a.id]
      break
    }
    case 'callLegend':
      if (s.phase !== 'pick' || !legendReady(s)) { error = 'The Legend isn’t taking your call yet.'; break }
      startInterview(s, legendGuest(s.real, s.target), true)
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
    default: error = 'Unknown action.'
  }
  return error ? { state: prev, error } : { state: s, error: null }
}

// ------------------------------------------------------------------ saved runs: validation and upgrade

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x)
function guestOk(g: unknown): boolean {
  return isObj(g) && typeof g.id === 'string' && typeof g.name === 'string' && num(g.fame) && Array.isArray(g.topics) && g.topics.length > 0
    && ['warm', 'tough', 'play', 'ideas', 'digging'].every((k) => num(g[k]))
}

/**
 * Checks a saved run and upgrades older ones. Returns the run, or a reason it can't be resumed.
 * Never throws: a damaged save becomes a message, not a crash.
 */
export function restoreRun(raw: unknown): { run: QuickRunState | null; error: string | null } {
  try {
    if (!isObj(raw)) return { run: null, error: 'Saved run is not readable.' }
    if (!num(raw.v) || (raw.v as number) > QR_VERSION) return { run: null, error: 'Saved run is from a newer version of the game.' }
    if (!num(raw.seed) || !num(raw.week) || !num(raw.listeners) || (raw.listeners as number) < 0) return { run: null, error: 'Saved run is damaged (numbers).' }
    if ((raw.week as number) < 1 || (raw.week as number) > QR_WEEKS || !Number.isInteger(raw.week)) return { run: null, error: 'Saved run is damaged (week).' }
    if (!['pick', 'event', 'interview', 'recap', 'over'].includes(raw.phase as string)) return { run: null, error: 'Saved run is damaged (phase).' }
    if (!HOST_BY_ID.has(raw.host as HostStyle['id'])) return { run: null, error: 'Saved run is damaged (host).' }
    if (!Array.isArray(raw.schedule) || raw.schedule.length < QR_WEEKS || !raw.schedule.every((w) => Array.isArray(w) && w.length === 3 && w.every(guestOk))) return { run: null, error: 'Saved run is damaged (guests).' }
    if (!Array.isArray(raw.episodes)) return { run: null, error: 'Saved run is damaged (episodes).' }
    const s = structuredClone(raw) as unknown as QuickRunState
    if (s.v < 2) {
      // v1 -> v2: loyal fans, bonus offers and alumni start empty; an open interview gains the new fields
      s.loyal = 0
      s.bonus = null
      s.alumni = []
      s.schedule.forEach((w) => w.forEach((g, i) => { g.tier ??= i as Tier }))
      if (s.interview) {
        const iv = s.interview as Partial<QRInterview> & QRInterview
        iv.cues ??= iv.readMove ? [rPickCue(s, iv.readMove)] : []
        iv.opener ??= ''
        iv.topic ??= topicLabel(iv.guest.topics[0]!)
        iv.rapport ??= 0
        iv.hookDropped ??= false
        iv.storyTold ??= false
        iv.headStart ??= 0
        iv.headStartWhy ??= []
      }
      s.v = 2
    }
    if (s.v < 3) {
      // v2 -> v3: no surprise pending; an open interview has no bold question or event effects; no gear yet; the Legend is the final guest
      s.event = null
      s.target = 'broadcast'
      s.cash = QR_START_CASH
      s.gear = []
      s.spots = 0
      s.lastSpot = -9
      if (s.interview) { s.interview.boldAt = -1; s.interview.boldUsed = true }
      s.v = 3
    }
    if (s.phase === 'event' && (!isObj(s.event) || !QR_EVENT_BY_ID.has(s.event.id) || !offers(s)[s.event.index])) return { run: null, error: 'Saved run is damaged (event).' }
    if (!TARGET_BY_ID.has(s.target ?? '')) s.target = 'broadcast'
    if (!num(s.cash) || s.cash! < 0) s.cash = 0
    if (!Array.isArray(s.gear)) s.gear = []
    s.gear = s.gear!.filter((g) => QR_GEAR_BY_ID.has(g))
    if (!num(s.spots)) s.spots = 0
    if (!num(s.lastSpot)) s.lastSpot = -9
    if (!num(s.loyal) || s.loyal < 0) s.loyal = 0
    s.loyal = Math.min(s.loyal, s.listeners)
    if (s.phase === 'interview' && (!isObj(s.interview) || !guestOk(s.interview.guest) || !Array.isArray(s.interview.options) || !s.interview.options.length)) return { run: null, error: 'Saved run is damaged (interview).' }
    if (s.phase === 'recap' && !isObj(s.recap)) return { run: null, error: 'Saved run is damaged (recap).' }
    if (s.bonus != null && !guestOk(s.bonus)) s.bonus = null
    if (!Array.isArray(s.alumni)) s.alumni = []
    return { run: s, error: null }
  } catch {
    return { run: null, error: 'Saved run could not be read.' }
  }
}
const rPickCue = (s: QuickRunState, m: QRMove) => r(s.seed, 'cue-upgrade', s.week).pick(CUES[m])

// ------------------------------------------------------------------ results and sharing

export interface QRSummary { title: string; record: string; row: string; best: string | null; listeners: number; loyal: number; grade: string; stories: number; studio: string; score: number; stars: number; topClip: { guest: string; views: number } | null }

export function summary(s: QuickRunState): QRSummary {
  const legendName = legendGuest(s.real, s.target).name
  const regular = s.episodes.filter((e) => !e.final)
  const wins = regular.filter((e) => e.result !== 'miss').length
  const row = s.episodes.map((e) => (e.spot ? '🎤' : e.final ? (e.result === 'hit' ? '⭐' : '❌') : e.clip && e.result === 'hit' ? '🔥' : e.result === 'hit' ? '🟩' : e.result === 'ok' ? '🟨' : '🟥')).join('')
  const best = [...regular].sort((a, b) => b.gained - a.gained)[0]
  const bestText = best ? `${best.guest.name}${best.clip ? '’s clip went viral' : best.story ? ' told their story' : ' episode'} (week ${best.week}, ${signed(best.gained)})` : null
  const title = s.result?.landed ? `Landed ${legendName} in week ${s.result.week}!` : `Didn’t land ${legendName} this season`
  return {
    title, record: `${wins}-${regular.length - wins}`, row, best: bestText, listeners: s.listeners, loyal: s.loyal ?? 0, grade: s.result?.grade ?? gradeFor(null),
    stories: regular.filter((e) => e.story).length, studio: studio(s).name, score: runScore(s), stars: runStars(s), topClip: topClip(s),
  }
}

/** The episode with the most-watched clip. */
export function topClip(s: QuickRunState): { guest: string; views: number } | null {
  const e = [...s.episodes].filter((x) => x.views).sort((a, b) => (b.views ?? 0) - (a.views ?? 0))[0]
  return e ? { guest: e.guest.name, views: e.views! } : null
}

/** One number to beat tomorrow: interview points, plus a big bonus for landing the Legend early. */
export function runScore(s: QuickRunState): number {
  const pts = s.episodes.filter((e) => !e.final).reduce((a, e) => a + Math.max(0, e.points), 0)
  const audience = Math.round(Math.log10(Math.max(1000, s.listeners)) * 10) - 30
  const landed = s.result?.landed ? 40 + (QR_WEEKS - (s.result.week ?? QR_WEEKS)) * 5 : 0
  return pts + audience + landed
}

/** Stars a finished run earns toward unlocks: something every run, more for hits, stories, clips and the Legend. */
export function runStars(s: QuickRunState): number {
  const reg = s.episodes.filter((e) => !e.final)
  return 1 + reg.filter((e) => e.result === 'hit').length + reg.filter((e) => e.story).length + reg.filter((e) => e.clip).length + (s.result?.landed ? 5 : 0)
}

/** Unlocks owned at a star total, the newest of each kind (what's equipped), and the next one to earn. */
export function unlockState(stars: number): { owned: Unlock[]; mic: Unlock | null; look: Unlock | null; title: Unlock; next: Unlock | null } {
  const owned = UNLOCKS.filter((u) => stars >= u.at)
  const newest = (k: Unlock['kind']) => [...owned].reverse().find((u) => u.kind === k) ?? null
  return { owned, mic: newest('mic'), look: newest('look'), title: newest('title')!, next: UNLOCKS.find((u) => stars < u.at) ?? null }
}

export function compact(n: number): string {
  const a = Math.abs(n)
  const v = a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(a >= 1e4 ? 0 : 1)}K` : `${Math.round(a)}`
  return (n < 0 ? '-' : '') + v.replace('.0', '')
}
/** A signed number for display: +1.2K, −300 (true minus sign), never "+-". */
export function signed(n: number): string {
  if (!Number.isFinite(n)) return '0'
  return n < 0 ? `−${compact(-n)}` : `+${compact(n)}`
}

/** Plain text for sharing. Names the result, never quotes anyone. The link replays the same challenge. */
export function shareText(s: QuickRunState, base: string): string {
  const m = summary(s)
  const pool = s.real ? '' : ' · Fictional cast'
  return [
    `🎙️ Mic Mogul Quick Run${s.daily ? ` · Daily ${s.daily}${pool}` : pool}`,
    `${m.title} Grade ${m.grade}`,
    `Score ${m.score} · Record ${m.record} · ${compact(m.listeners)} listeners`,
    ...(m.topClip ? [`🔥 Top clip: ${compact(m.topClip.views)} views`] : []),
    m.row,
    ...(m.best ? [`Best moment: ${m.best}`] : []),
    s.daily ? 'Can you beat it? Same guests, same host style:' : 'Play the same season:',
    challengeUrl(base, s),
    'A game. Simulated interviews, not real ones.',
  ].join('\n')
}
