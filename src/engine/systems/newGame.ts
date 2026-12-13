import { LEGEND } from '../licensing'
import { addRealPeople } from '../content/realPeople'
import { emptyRoad } from './legendRoad'
import { configureTarget, REAL_TARGETS, STARTING_CASH, TARGET_BY_ID, type CareerTargetId } from '../content/careerTargets'
import { emptyCareer } from './stages'
import { emptyLife } from './lifeStories'
import { emptySocial } from './socialMedia'
import { emptyArc } from './legacy'
import { initWorld } from './livingWorld'
import { type ContentPack, addPackGuests } from '../content/packs'
import { emptyBusiness } from './business'
import { generateTies } from './social'
import { Rng, clamp } from '../rng'
import type { Difficulty, GameConfig, GameState, PersonalHistoryEvent, Player, Podcast, SkillSet, TimeAllocation } from '../types'
import { REPUTATION_GROUPS, REPUTATION_TRAITS, SAVE_VERSION, SKILLS } from '../types'
import { BACKGROUND_BY_ID, BACKGROUNDS } from '../content/backgrounds'
import { generateGuests } from '../content/guests'
import { addPersonas } from '../content/personas'
import { emptyMarket } from './market'
import { emptyBlocs } from './blocs'
import { generateCompetitors } from '../content/competitors'
import { SEGMENT_TEMPLATES, vec } from '../content/segments'
import { THEMES } from '../content/themes'
import { HISTORY_TEMPLATES } from '../content/events'
import { ECONOMY, STARTER_EQUIPMENT } from '../content/economy'
import { STARTING_CAPITAL } from '../content/perks'
import { remember, log, zeroVec } from './util'
import { recomputeProduction } from './finance'
import { DIFFICULTY, HOURS_PER_EPISODE } from '../config'
import { emptyNewsroom, makeSimulatedStory } from './newsroom'
import { hashSeed } from '../rng'
import { WORK_ACTIVITIES } from './personal'

export { DIFFICULTY }

export interface NewGameInput {
  seed: number
  difficulty: Difficulty
  /** v3: the chosen ultimate interview (must match the level). Absent for old careers and the classic bots. */
  careerTargetId?: CareerTargetId
  mode?: GameConfig['mode']
  playStyle?: GameConfig['playStyle']
  careerLimitYears?: number | null
  player: Omit<Player, 'skills' | 'skillXp' | 'energy' | 'stress' | 'burnout' | 'health' | 'satisfaction' | 'relationshipStability' | 'motivation' | 'hasDayJob'>
  podcast: Omit<Podcast, 'launchedWeek' | 'formatChangedWeek'>
  sandbox?: { startingCash?: number }
  /** Validated content packs (see content/packs.ts checkPack). */
  contentPacks?: ContentPack[]
  /** Mix real, living public figures (simulated from their public persona) into the fictional cast. */
  realPeople?: boolean
}

export function baseSkills(): SkillSet {
  const s = {} as SkillSet
  for (const k of SKILLS) s[k] = 10
  return s
}

/** The pre-Phase 11 starting plan. Batch-simulation bots still start from it so results stay comparable. */
export function legacyTimePlan(dayJobHours: number): TimeAllocation {
  return { dayJob: dayJobHours, recording: 6, research: 4, networking: 3, marketing: 3, business: 1, training: 2, family: 6, health: 4, rest: 8 }
}

/**
 * A starting week a human can actually sustain: fits the weekly hour budget and leaves energy
 * rising by about 11 a week before publishing (one episode costs 8). Side work is dropped first,
 * then family time, and only then are day-job hours cut (never below 10).
 */
export function defaultTimePlan(dayJobHours: number, weeklyHours = 70, episodes = 1): TimeAllocation {
  // aim for energy to rise ~3/week after the 8 energy each published episode costs
  const target = 3 + 8 * episodes
  const p: TimeAllocation = { dayJob: dayJobHours, recording: HOURS_PER_EPISODE * episodes + 1, research: 3, networking: 2, marketing: 2, business: 1, training: 1, family: 4, health: 3, rest: 8 }
  const restNeeded = () => {
    const work = WORK_ACTIVITIES.reduce((s, a) => s + p[a], 0)
    return Math.max(8, Math.ceil((target - 12 - p.health * 0.6 + work * 0.55) / 1.2))
  }
  const total = () => Object.values(p).reduce((s, v) => s + v, 0)
  const trims: (keyof TimeAllocation)[] = ['training', 'business', 'marketing', 'networking', 'research', 'family', 'family', 'health']
  p.rest = restNeeded()
  for (const k of trims) { if (total() <= weeklyHours) break; while (total() > weeklyHours && p[k] > (k === 'family' ? 2 : k === 'health' ? 2 : 0)) { p[k]--; p.rest = restNeeded() } }
  while (total() > weeklyHours && p.dayJob > 10) { p.dayJob--; p.rest = restNeeded() }
  while (total() > weeklyHours && p.rest > 8) p.rest--
  return p
}

export function newGame(input: NewGameInput): GameState {
  const rng = new Rng(input.seed)
  const diff = DIFFICULTY[input.difficulty]
  const bg = BACKGROUND_BY_ID[input.player.backgroundId] ?? BACKGROUNDS[0]
  const skills = baseSkills()
  for (const [k, v] of Object.entries(bg.skillBonuses)) skills[k as keyof SkillSet] = clamp(skills[k as keyof SkillSet] + (v ?? 0), 0, 100)
  // personality nudges
  const p = input.player.personality
  skills.charisma = clamp(skills.charisma + Math.round(p.extraversion * 8), 0, 100)
  skills.listening = clamp(skills.listening + Math.round(p.agreeableness * 6), 0, 100)
  skills.research = clamp(skills.research + Math.round(p.conscientiousness * 6), 0, 100)
  const style = input.player.communicationStyle
  if (style === 'comedic') skills.humour += 6
  if (style === 'analytical') skills.criticalThinking += 6
  if (style === 'provocative') skills.debating += 6
  if (style === 'warm') skills.emotionalIntelligence += 6
  if (style === 'calm') skills.listening += 6

  const player: Player = {
    ...input.player,
    skills,
    skillXp: baseSkills(),
    energy: 80, stress: 20, burnout: 0, health: 85, satisfaction: 60, relationshipStability: 65, motivation: 75,
    hasDayJob: bg.dayJobHours > 0,
  }
  for (const k of SKILLS) player.skillXp[k] = 0

  const reputation = {} as GameState['reputation']
  for (const g of REPUTATION_GROUPS) reputation[g] = 30
  for (const [k, v] of Object.entries(bg.reputationBonuses)) reputation[k as keyof typeof reputation] = clamp(30 + (v ?? 0), 0, 100)
  reputation.listeners = 50
  reputation.employees = 50
  const traits = {} as GameState['traits']
  for (const t of REPUTATION_TRAITS) traits[t] = 50

  const target = input.careerTargetId ? TARGET_BY_ID.get(input.careerTargetId) : undefined
  if (input.careerTargetId && (!target || target.level !== input.difficulty)) throw new Error('Choose one of the five targets for this career level.')
  const config: GameConfig = {
    difficulty: input.difficulty,
    ...(target ? { careerTargetId: target.id } : {}),
    mode: input.mode ?? 'career',
    playStyle: input.playStyle ?? 'indepth',
    careerLimitYears: input.careerLimitYears === undefined ? 20 : input.careerLimitYears,
    realPersonContent: input.realPeople === true,
    weeklyHours: diff.hours,
    startingCashMultiplier: diff.cash,
  }
  const cash = input.sandbox?.startingCash ?? (target ? scaledCapital(STARTING_CASH[target.level], bg.startingCash) : startingCapital(input.difficulty, bg.startingCash))

  const themes: GameState['themes'] = {}
  for (const t of THEMES) themes[t.id] = { popularity: clamp(t.basePopularity + rng.normal() * 8, 5, 95), saturation: rng.range(10, 40) }

  const state: GameState = {
    saveVersion: SAVE_VERSION,
    id: `career-${input.seed}-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    seed: input.seed,
    rngState: 0,
    config,
    week: 0,
    startYear: 2027,
    player,
    podcast: { ...input.podcast, launchedWeek: 0, formatChangedWeek: 0 },
    audience: {
      segments: SEGMENT_TEMPLATES.map((t) => ({
        id: t.id, name: t.name, population: t.population, listeners: 0, loyal: 0, trust: 50, fatigue: 0, sentiment: 0,
        ageBand: t.ageBand, region: t.region, categoryAffinity: t.affinity, politics: vec(t.politics), controversySensitivity: t.sensitivity,
        incomeLevel: t.income, platformPref: t.platform, recentThemes: [],
      })),
      totalListeners: 0, peakListeners: 0, weeklyGrowth: 0, retention: 1, completion: 0.6, payingMembers: 0,
    },
    reputation,
    traits,
    fame: bg.id === 'athlete' ? 8 : bg.id === 'politician' ? 10 : bg.id === 'heir' ? 6 : 0,
    influence: 0,
    publicPolitics: zeroVec(),
    politicsSamples: 0,
    guests: generateGuests(input.seed),
    relationships: {},
    ties: [],
    lawsuits: [],
    business: emptyBusiness(),
    contentPacks: [],
    postVictory: null,
    endorsements: [],
    bookings: [],
    episodes: [],
    activeInterview: null,
    draft: null,
    competitors: generateCompetitors(input.seed),
    themes,
    history: [],
    crises: [],
    decisions: [],
    news: [],
    log: [],
    achievements: [],
    finance: {
      cash, debt: 0, loanRate: ECONOMY.loanAnnualRate, creditLimit: ECONOMY.baseCreditLimit, weeklyLedger: [], totalEarned: 0, totalSpent: 0,
      weeksInsolvent: 0, marketingBudget: 0, livingCost: Math.round(ECONOMY.baseLivingCostWeekly * diff.costs), personalWealth: cash,
    },
    sponsors: [],
    sponsorOffers: [],
    equipment: [...STARTER_EQUIPMENT],
    gear: Object.fromEntries(STARTER_EQUIPMENT.map((id) => [id, { bought: 0, condition: 80, used: true }])),
    property: { id: 'bedroom', tenure: 'home', since: 0, deposit: 0, fitted: ['bedroom'] },
    perks: [],
    bids: [],
    poach: null,
    social: emptySocial(0),
    career: emptyCareer(0),
    ventures: [],
    life: emptyLife(),
    events: [],
    studioLevel: 1,
    productionQuality: 0,
    timePlan: defaultTimePlan(bg.dayJobHours, diff.hours),
    stats: [],
    endgame: { legendGuestId: 'legend', attempts: 0, cooldownUntil: 0, lastResponse: null, bookingId: null, failedInterviews: 0, referralsFromCircle: [], completed: false, arc: emptyArc(), road: emptyRoad() },
    status: 'active',
    outcome: null,
    flags: { trainingFocus: 'interviewing', adRateMult: 1, adRateUntil: 0, platformBoost: '', platformBoostUntil: 0, forcedRestWeeks: 0 },
    researchBank: {},
    usedEventIds: {},
    world: initWorld(input.seed),
    market: emptyMarket(),
    blocs: emptyBlocs(),
    influenceBank: 0,
    campaigns: [],
    newsroom: emptyNewsroom(),
    held: [],
    pendingCounters: [],
  }
  for (const pack of input.contentPacks ?? []) state.contentPacks.push(addPackGuests(state.guests, pack, input.seed))
  if (input.realPeople) addRealPeople(state.guests, input.seed, !target || target.id === 'broadcast', target ? REAL_TARGETS[target.id].realKey : undefined)
  if (input.realPeople && (!target || target.id === 'broadcast')) for (const c of state.competitors) if (c.id === 'c-legend') { c.name = LEGEND.realShow; c.host = LEGEND.realName }
  if (target) configureTarget(state.guests, target, input.seed, input.realPeople === true)
  state.ties = generateTies(state.guests, input.seed)
  addPersonas(state.guests, input.seed)
  // a few stories to start with (own stream, so the main game stream is unchanged by them)
  { const nrng = new Rng(hashSeed(`news:${input.seed}`)); for (let i = 0; i < 4; i++) state.newsroom.stories.push(makeSimulatedStory(state, nrng)) }
  recomputeProduction(state)

  // Pre-existing contacts from background
  const pool = state.guests.filter((g) => bg.contactCategories.includes(g.category) && g.fame < 60 && g.id !== 'legend')
  rng.shuffle(pool)
  for (const g of pool.slice(0, bg.startingContacts)) remember(state, g.id, `Knows you from your days as a ${bg.name.toLowerCase()}.`, 25 + rng.int(0, 20), 10, 15)

  state.history = generateHistory(rng, bg.id, bg.historyBias)
  state.rngState = rng.state
  log(state, 'milestone', `${player.name} launches “${state.podcast.name}”. Zero listeners. Everything to prove.`)
  return state
}

export function generateHistory(rng: Rng, backgroundId: string, bias: number): PersonalHistoryEvent[] {
  const n = rng.int(3, 6)
  const out: PersonalHistoryEvent[] = []
  const used = new Set<string>()
  for (let i = 0; i < n; i++) {
    const t = rng.weighted(HISTORY_TEMPLATES.filter((x) => !used.has(x.id)), (x) => {
      let w = 1
      if (x.backgrounds?.includes(backgroundId)) w *= 3
      if (x.valence === 'negative') w *= 1 - bias
      if (x.valence === 'positive') w *= 1 + bias
      return w
    })
    used.add(t.id)
    const truth = rng.weighted(Object.entries(t.truthWeights) as [PersonalHistoryEvent['truth'], number][], ([, w]) => w)[0]
    const hidden = t.valence === 'neutral' ? rng.chance(0.3) : rng.chance(0.65)
    out.push({
      id: `h-${t.id}`,
      title: t.title,
      description: t.description,
      valence: t.valence,
      truth: t.valence === 'negative' ? truth : 'verified',
      severity: rng.int(t.severity[0], t.severity[1]),
      hidden,
      discoveryFame: rng.int(12, 75),
      discoveredWeek: null,
      discoverySource: rng.pick(t.sources),
      resolved: false,
      response: null,
    })
  }
  return out
}

export function randomPlayerInput(seed: number): Pick<NewGameInput, 'player' | 'podcast'> {
  const rng = new Rng(seed ^ 0xabcdef)
  const bg = rng.pick(BACKGROUNDS)
  const names = ['Alex Rivera', 'Sam Okoye', 'Jamie Lindqvist', 'Robin Castellano', 'Taylor Nakamura', 'Morgan Fairbanks', 'Charlie Mbeki', 'Drew Halvorsen']
  const cat = rng.pick(['comedy', 'culture', 'technology', 'health', 'business', 'sports', 'science', 'politics', 'selfdev', 'truecrime'])
  const interests = rng.shuffle(THEMES.filter((t) => t.categoryId === cat).map((t) => t.id)).slice(0, 3)
  const outlook = zeroVec()
  for (const k of Object.keys(outlook) as (keyof typeof outlook)[]) outlook[k] = clamp(rng.normal() * 0.4, -1, 1)
  const name = rng.pick(names)
  return {
    player: {
      name, age: rng.int(21, 48), gender: rng.pick(['Woman', 'Man', 'Non-binary']), appearance: rng.pick(['Casual', 'Sharp-dressed', 'Rugged', 'Artsy']),
      nationality: 'Fictional Republic', country: 'United States', city: rng.pick(['Austin', 'Toronto', 'Denver', 'Atlanta', 'Seattle', 'Chicago']),
      education: rng.pick(['High school', 'Trade certificate', 'Bachelor’s degree', 'Master’s degree', 'PhD']),
      backgroundId: bg.id, family: rng.pick(['Single', 'Partnered', 'Married with kids', 'Single parent']),
      personality: { openness: rng.next(), conscientiousness: rng.next(), extraversion: rng.next(), agreeableness: rng.next(), neuroticism: rng.next() },
      communicationStyle: rng.pick(['warm', 'analytical', 'provocative', 'comedic', 'calm'] as const),
      interests, outlook, ambition: rng.pick(['Fame', 'Truth', 'Wealth', 'Influence', 'Craft']),
    },
    podcast: {
      name: `${name.split(' ')[0]} Unplugged`, description: 'Long conversations with interesting people.', logoColor: rng.pick(['#f97316', '#22d3ee', '#a78bfa', '#34d399', '#f43f5e']),
      logoGlyph: name[0], categoryId: cat, format: 'interview', targetAudience: 'Curious adults', episodeMinutes: 75, episodesPerWeek: 1,
      platforms: ['podapps', 'video'], editorialPhilosophy: 'neutral', interviewStyle: 'balanced', contentRestrictions: 'standard',
    },
  }
}

/**
 * 2.0 Phase 7: starting capital. Each difficulty has a base (Beginner $15k … Legendary $500);
 * a background's savings scale it up or down (square root, so wealth helps but never decides).
 */
export function startingCapital(difficulty: string, backgroundCash: number): number {
  return scaledCapital(STARTING_CAPITAL[difficulty] ?? 5_000, backgroundCash)
}

export function scaledCapital(base: number, backgroundCash: number): number {
  const f = Math.min(6, Math.max(0.4, Math.sqrt(backgroundCash / 5_000)))
  return Math.round((base * f) / 50) * 50
}
