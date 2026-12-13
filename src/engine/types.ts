/**
 * Core simulation types. Pure data: no functions, no class instances,
 * so the whole GameState is JSON-serializable for saves.
 */

export const SAVE_VERSION = 21

export type Difficulty = 'beginner' | 'normal' | 'professional' | 'expert' | 'legendary'
export type GameMode = 'career' | 'alternate' | 'sandbox'
/** How much the player manages by hand. Quick hands the small stuff to an autopilot. */
export type PlayStyle = 'indepth' | 'quick'

/** Political/ideological axes. Each value is in [-1, 1]. See POLITICAL_ENGINE.md. */
export const POLITICAL_AXES = [
  'economic', // -1 redistributive … +1 free-market
  'social', // -1 progressive … +1 traditional
  'cultural', // -1 cosmopolitan … +1 nationalist/heritage
  'institutionalTrust', // -1 distrust … +1 trust
  'establishment', // -1 anti-establishment … +1 establishment
  'civilLiberties', // -1 security-first … +1 liberty-first
  'internationalism', // -1 isolationist … +1 internationalist
  'environment', // -1 low priority … +1 high priority
  'populism', // -1 technocratic … +1 populist
  'engagement', // -1 apolitical … +1 highly engaged
  'openness', // -1 closed to opposing views … +1 seeks them
  'evidence', // -1 intuition-led … +1 evidence-led
  'partisanship', // -1 non-partisan … +1 strongly partisan
] as const
export type PoliticalAxis = (typeof POLITICAL_AXES)[number]
export type PoliticalVector = Record<PoliticalAxis, number>

export const SKILLS = [
  'interviewing', 'listening', 'charisma', 'humour', 'research', 'criticalThinking',
  'factChecking', 'publicSpeaking', 'debating', 'negotiation', 'networking', 'marketing',
  'businessManagement', 'financialManagement', 'crisisManagement', 'leadership',
  'storytelling', 'technicalProduction', 'emotionalIntelligence',
] as const
export type Skill = (typeof SKILLS)[number]
export type SkillSet = Record<Skill, number> // 0..100

export const REPUTATION_GROUPS = [
  'generalPublic', 'listeners', 'potentialListeners', 'guests', 'journalists', 'sponsors',
  'business', 'political', 'entertainment', 'academic', 'podcastIndustry', 'employees', 'platforms',
] as const
export type ReputationGroup = (typeof REPUTATION_GROUPS)[number]

export const REPUTATION_TRAITS = [
  'honesty', 'reliability', 'professionalism', 'interviewQuality', 'independence', 'accuracy',
  'fairness', 'transparency', 'entertainment', 'commercialReliability',
] as const
export type ReputationTrait = (typeof REPUTATION_TRAITS)[number]

export type QuestionCategory =
  | 'friendly' | 'personal' | 'investigative' | 'challenging' | 'humorous' | 'philosophical'
  | 'technical' | 'political' | 'controversial' | 'emotional' | 'adversarial' | 'evidence'

export type TimeActivity =
  | 'recording' | 'research' | 'networking' | 'marketing' | 'business' | 'training'
  | 'family' | 'health' | 'rest' | 'dayJob'

export type TimeAllocation = Record<TimeActivity, number>

export interface Background {
  id: string
  name: string
  description: string
  startingCash: number
  weeklyDayJobIncome: number
  dayJobHours: number
  skillBonuses: Partial<SkillSet>
  reputationBonuses: Partial<Record<ReputationGroup, number>>
  startingContacts: number // number of guests with a pre-existing relationship
  contactCategories: string[] // guest categories the contacts come from
  advantages: string[]
  disadvantages: string[]
  historyBias: number // -1..1, shifts personal-history generation toward negative/positive
}

export interface Player {
  name: string
  age: number
  gender: string
  appearance: string
  nationality: string
  country: string
  city: string
  education: string
  backgroundId: string
  family: string
  personality: { openness: number; conscientiousness: number; extraversion: number; agreeableness: number; neuroticism: number } // 0..1
  communicationStyle: 'warm' | 'analytical' | 'provocative' | 'comedic' | 'calm'
  interests: string[] // theme ids
  outlook: PoliticalVector // private outlook chosen at creation
  ambition: string
  skills: SkillSet
  skillXp: SkillSet
  energy: number // 0..100
  stress: number // 0..100
  burnout: number // 0..100
  health: number // 0..100
  satisfaction: number // 0..100
  relationshipStability: number // 0..100
  motivation: number // 0..100
  hasDayJob: boolean
}

export type PodcastFormat =
  | 'solo' | 'interview' | 'cohosted' | 'panel' | 'debate' | 'investigative' | 'storytelling'
  | 'documentary' | 'educational' | 'comedy' | 'live'

export interface Podcast {
  name: string
  description: string
  logoColor: string
  logoGlyph: string
  categoryId: string
  format: PodcastFormat
  targetAudience: string
  episodeMinutes: number
  episodesPerWeek: number // 0.25..3
  platforms: string[]
  editorialPhilosophy: 'neutral' | 'advocacy' | 'contrarian' | 'entertainment' | 'investigative'
  interviewStyle: 'friendly' | 'balanced' | 'hard-hitting'
  contentRestrictions: 'family' | 'standard' | 'unrestricted'
  launchedWeek: number
  formatChangedWeek: number
}

export interface AudienceSegment {
  id: string
  name: string
  population: number // simulated addressable pool
  listeners: number // currently listening (0..population)
  loyal: number // subset of listeners that are loyal (0..listeners)
  trust: number // 0..100
  fatigue: number // 0..100
  sentiment: number // -100..100
  ageBand: string
  region: string
  categoryAffinity: Record<string, number> // categoryId -> 0..1
  politics: PoliticalVector
  controversySensitivity: number // 0..1 (1 = very sensitive)
  incomeLevel: number // 0..1, affects sponsor value & memberships
  platformPref: string
  recentThemes: string[] // last themes heard, for fatigue
}

export interface AudienceState {
  segments: AudienceSegment[]
  totalListeners: number
  peakListeners: number
  weeklyGrowth: number
  retention: number // 0..1
  completion: number // 0..1
  payingMembers: number
}

export interface Guest {
  id: string
  name: string
  category: string // guest category e.g. 'scientist'
  title: string
  bio: string
  fame: number // 0..100
  influence: number
  expertise: number
  charisma: number
  interviewAbility: number
  politics: PoliticalVector
  controversy: number // 0..100
  professionalReputation: number // 0..100
  availability: number // 0..1 base availability
  appearanceCost: number // $ expected fee (0 for most)
  interests: string[] // theme ids
  loyalty: number // 0..1
  riskTolerance: number // 0..1
  debateAppetite: number // 0..1
  prefersFriendly: number // 0..1
  sensitiveTopics: string[] // theme ids they refuse
  connections: string[] // other guest ids (graph)
  agentId: string | null
  isLegendCircle: boolean
  lastAppearanceWeek: number | null // on any show (player or competitor)
  timesOnPlayerShow: number
  /** Hidden personal preferences revealed only partially to the player. */
  dealbreakers: string[] // 'controversialGuests' | 'lowQualityAudio' | 'hostileHosts' | 'partisanShows' | 'smallShows'
  /** true only for a licensed real person loaded from an approved content pack (see licensing.ts). */
  isReal: boolean
  /** Real-people mode: which public figure this guest is (content/realPeople.ts). Text voice only. */
  realKey?: string
  /** 2.0 personality and life (absent for protected people, who get no invented traits). */
  persona?: GuestPersona
  /** 2.0: promoting a project until this week (more available, wants a plug). */
  promoUntil?: number
}

/** 2.0 guest personality. All values 0..1 unless noted. Fictional guests only. */
export interface GuestPersona {
  intelligence: number
  humour: number
  ambition: number
  honesty: number
  credibility: number
  emotionalIntelligence: number
  ego: number
  controversyTolerance: number
  mediaStrategy: 'open' | 'guarded' | 'provocative' | 'promotional'
  negotiation: 'easygoing' | 'tough' | 'feeAware' | 'relationship'
  goal: 'fame' | 'influence' | 'money' | 'legacy' | 'cause' | 'comeback'
  career: string // current career label
  /** Short fictional life events, newest last. */
  history: { week: number; text: string; kind: string }[]
  /** Week the player first hosted them, and their fame then (for "you believed in me early"). */
  firstOnPlayerShow: { week: number; fame: number } | null
  /** Public claims the guest makes, some of which do not hold up. */
  claims: GuestClaim[]
  status: 'active' | 'retired' | 'unavailable' | 'politics' | 'podcasting'
  /** Away (filming, touring, recovering) until this week. */
  awayUntil?: number
}
export interface GuestClaim {
  id: string
  themeId: string
  text: string
  truth: 'true' | 'exaggerated' | 'false'
  /** An earlier public statement that contradicts this claim (found with research). */
  contradiction: string | null
  /** Week the player exposed it on air; exposed claims are not repeated. */
  exposedWeek?: number
}

export interface ContentPackInfo {
  id: string
  name: string
  author: string
  sourceId: string | null
  guests: number
  realGuests: number
}

export interface GuestTie {
  a: string
  b: string
  kind: 'feud' | 'alliance'
  strength: number // 0..100
  since: number
  public: boolean // hidden ties still affect booking but are not shown
  cause: string
}

export interface Endorsement {
  guestId: string
  week: number
  kind: 'praise' | 'criticism'
}

export interface Relationship {
  targetId: string
  trust: number // -100..100
  respect: number // -100..100
  friendship: number // -100..100
  memories: { week: number; text: string; delta: number }[]
  lastContactWeek: number | null
  invitationsSent: number
  lastInviteWeek: number | null
  referralsGiven: number
}

export type BookingStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled'

/** How the host handled a guest's position, read from what was actually said (2.0). */
export type Framing = 'neutral' | 'challenge' | 'endorse' | 'investigate' | 'promote'
export interface StanceTally { challenge: number; endorse: number; investigate: number; promote: number; neutral: number; hostOpinion: number }

/** Negotiated conditions of an appearance (2.0). Enforced in both play styles. */
export interface GuestTerms {
  bannedThemes: string[]
  /** Agreed length in rounds; going over needs the guest's consent or is a breach. */
  maxRounds: number | null
  /** 'noCuts': no tight edit and no cutting; 'approval': no sensational packaging. */
  editRights: 'none' | 'noCuts' | 'approval'
  /** Earliest publication week (e.g. their book launch). */
  embargoUntil: number | null
  /** Latest publication week (they need it out by then). */
  publishBy: number | null
  /** Guest promises not to appear on rival shows until this week. */
  exclusiveUntil: number | null
  location: 'studio' | 'remote' | 'theirs'
  /** Guest requires a mention of their current project. */
  plug: string | null
}
export type BreachKind = 'topic' | 'length' | 'edit' | 'date' | 'plug'
export interface Breach { kind: BreachKind; week: number; text: string }

export interface Booking {
  id: string
  guestId: string
  week: number // week the interview is scheduled for
  feePaid: number
  agreedThemes: string[]
  conditions: string[]
  status: BookingStatus
  isLegend: boolean
  prepPacks?: string[] // Phase 3 prep focus ids
  storyHint?: string // revealed by a background dossier
  /** 2.0: negotiated terms; absent on very old bookings (treated as no terms). */
  terms?: GuestTerms
  breaches?: Breach[]
  /** 2.0: week the recording was made (for publish-date terms). */
  recordedWeek?: number
  /** 2.0 Phase 10: other guests on a panel or live debate (fictional only). */
  coGuestIds?: string[]
  /** 2.0 Phase 10: recorded in front of a live audience (debates). */
  live?: boolean
}

/** 2.0 Phase 6: what a booking factor is about, so each guest can weigh it differently. */
export type DecisionGroup = 'money' | 'reach' | 'prestige' | 'relationship' | 'topic' | 'values' | 'safety' | 'timing'

export interface GearMeta {
  bought: number // week
  condition: number // 0..100; wears down, repairs restore it
  used?: boolean
  /** Weekly lease payment; leased items are returned, not sold. */
  lease?: number
}

export interface PropertyState {
  id: string // content/property.ts listing id
  tenure: 'home' | 'rent' | 'lease' | 'own'
  since: number
  leaseEnd?: number
  deposit: number
  mortgage?: { balance: number; weekly: number }
  value?: number
  sublet?: boolean
  /** Listings you have already fitted out (moving back costs no new fit-out). */
  fitted: string[]
}

export interface BookingFactor {
  label: string
  impact: number // signed contribution
  visible: boolean // hidden factors are summarized vaguely
  group?: DecisionGroup
}

/** A guest's counter-offer, kept by the engine so it can be accepted once, this week, on its own terms. */
export interface PendingCounter { guestId: string; week: number; fee: number; themes: string[] | null; weeksOut?: number }

export interface BookingResult {
  outcome: 'accepted' | 'declined' | 'counter' | 'needsInfo' | 'contested'
  score: number
  factors: BookingFactor[]
  message: string
  counterFee?: number
  counterThemes?: string[]
  referralGuestId?: string
}

export interface InterviewTurn {
  question: string
  category: QuestionCategory | 'followup' | 'evidence' | 'changeTopic' | 'letTalk' | 'interrupt' | 'endorse' | 'promote' | 'plug' | 'overtime' | 'audience' | 'clash' | 'moderate' | 'moment'
  answer: string
  deltas: Partial<InterviewMetrics>
  clip?: boolean // a clip-worthy moment
  revelation?: boolean
  /** Phase 11 flavour (text only): how the answer landed, an invented pull quote, a streak note. */
  mood?: 'good' | 'ok' | 'bad'
  quote?: string
  note?: string
  /** 2.0: id of a claim the guest made in this answer, and whether a thread opened. */
  claim?: string
  thread?: boolean
  /** What the guest (or you, solo) actually says on air. Text only. */
  reply?: string
  /** First name of the guest who answered (panels have several). */
  speaker?: string
  /** How the guest seems afterwards: which approach would land next, and what to avoid. Text only. */
  read?: string
}

export interface InterviewMetrics {
  guestSatisfaction: number // 0..100
  engagement: number
  credibility: number
  entertainment: number
  information: number
  viral: number
  controversy: number
  quality: number
}

export interface InterviewSession {
  bookingId: string
  guestId: string
  themes: string[]
  prep: number // 0..100 preparation level
  round: number
  maxRounds: number
  trust: number // guest's in-interview comfort 0..100
  momentum: number // 0..100
  currentTheme: string
  lastCategory: string | null
  categoryCounts: Record<string, number>
  metrics: InterviewMetrics
  turns: InterviewTurn[]
  ended: 'completed' | 'walkout' | 'endedEarly' | null
  isLegend: boolean
  prepPacks?: string[]
  revealed?: boolean
  callbackUsed?: boolean
  /** 2.0: how the host handled the guest's positions so far. */
  stance?: StanceTally
  terms?: GuestTerms
  breaches?: Breach[]
  plugged?: boolean
  overtimeUsed?: boolean
  /** 2.0 conversation memory. */
  claimsMade?: string[]
  openClaim?: string | null
  /** Doubtful claims that went unchallenged on air. */
  unaddressed?: string[]
  /** Claims tested on air (evidence, challenge or contradiction) and how it went. */
  tested?: { id: string; result: 'held' | 'walkedBack' | 'exposed' | 'unfair' }[]
  /** An unexpected answer worth pursuing right away. */
  thread?: { text: string; round: number } | null
  threadsPursued?: number
  /** Opening callback to a previous appearance. */
  opener?: string
  /** 2.0 Phase 9: a listener's question was used */
  audienceAsked?: boolean
  /** 2.0 Phase 10: several guests (index 0 is the main guest). */
  panel?: PanelState
  /** 2.0 Phase 11: final interview only */
  moment?: LegendMoment
  startNotes?: string[]
}

export interface PanelState {
  guestIds: string[]
  /** who the host is talking to (index into guestIds) */
  addressing: number
  airtime: number[]
  trusts: number[]
  sats: number[]
  clashes: number
  moderations: number
  live: boolean
}

export interface Episode {
  id: string
  number: number
  week: number
  title: string
  guestId: string | null
  /** 2.0 Phase 10: other guests on a panel or debate */
  coGuestIds?: string[]
  live?: boolean
  themes: string[]
  metrics: InterviewMetrics
  editLevel: 'raw' | 'light' | 'tight'
  headlineStyle: 'descriptive' | 'curious' | 'sensational'
  clips: number
  downloads: number
  newListeners: number
  lostListeners: number
  revenue: number
  slant: PoliticalVector
  isLegend: boolean
  summary: string
  clipMoments?: number // Phase 3
  revelation?: boolean
  /** Phase 11: the moment people will remember from this episode (text only). */
  highlight?: { kind: 'revelation' | 'quote' | 'clip'; text: string }
  /** 2.0 */
  framing?: Framing
  /** 2.0: claims tested on air that did not hold up, and false claims left unchallenged. */
  factChecks?: number
  misinformation?: number
  /** 2.0 Phase 9: doubtful claims flagged by an editor's note before release */
  editorNotes?: number
  /** 2.0 Phase 9: a fan's question was asked on air */
  audienceQuestion?: boolean
  topicPhase?: TopicPhase
  breaches?: number
  /** 2.0 Phase 5: the news story this episode covered, and how that went. */
  storyId?: string
  storyOutcome?: StoryOutcome
}

export interface DraftEpisode {
  session: InterviewSession
  title: string
}

export interface Competitor {
  id: string
  name: string
  host: string
  categoryId: string
  listeners: number
  trend: number // weekly growth rate
  quality: number // 0..100
  cash: number
  strategy: 'bigGuests' | 'quality' | 'controversy' | 'niche' | 'volume' | 'network'
  politics: PoliticalVector
  aggression: number // 0..1 reaction to player
  status: 'active' | 'hiatus' | 'retired' | 'defunct'
  staff: number
  isLegendShow: boolean
  /** 2.0: a show started by a fictional guest. */
  hostGuestId?: string
  /** 2.0 Phase 3: attitude to your show, -100 (ally) .. 100 (bitter rival). */
  rivalry?: number
  dataKind: 'simulated' // real-data records live in the source registry and are never mutated
  recentGuests: string[]
  /** 2.0 Phase 8: last week's simulated revenue and costs, sponsors and studio level. */
  revenue?: number
  costs?: number
  sponsors?: number
  studioLevel?: number
  /** Weeks in a row losing money. */
  lossWeeks?: number
}

/** 2.0 Phase 8: a bidding war between your show and rivals for one guest. All simulated. */
export interface RivalBid { rivalId: string; fee: number; exclusive: boolean; travel: boolean; promo: boolean; withdrawn: boolean; raises: number }
export interface BidOffer { fee: number; themes: string[]; weeksOut: number; editApproval: boolean; travel: boolean; exclusive: boolean }
export interface BidWar {
  id: string
  guestId: string
  opened: number
  /** The guest decides at the start of this week. */
  deadline: number
  player: BidOffer | null
  rivals: RivalBid[]
  status: 'open' | 'won' | 'lost' | 'declined' | 'withdrawn'
  /** What the guest's team asked for, if anything. */
  request: 'fee' | 'terms' | null
  log: { week: number; text: string; tone: 'info' | 'good' | 'bad' }[]
  winnerId?: string
}
export interface PoachAttempt { rivalId: string; employeeId: string; salary: number; week: number }

/** 2.0 Phase 9: the show's (simulated) social media. Every author is fictional. */
export type FeedKind = 'fan' | 'critic' | 'troll' | 'clip' | 'trend' | 'rival' | 'sponsor' | 'guest' | 'dm' | 'community' | 'poll'
export type SocialReply = 'thank' | 'engage' | 'clarify' | 'apologize' | 'ignore' | 'accept' | 'decline'
export interface FeedPost {
  id: string
  week: number
  kind: FeedKind
  /** a fictional display name and handle; never a real person */
  author: string
  handle: string
  text: string
  tone: 'positive' | 'neutral' | 'negative'
  /** how far it travelled (0..100) */
  reach: number
  /** a critic with a fair point (from what actually happened) */
  valid?: boolean
  episodeId?: string
  guestId?: string
  competitorId?: string
  sponsorId?: string
  /** a DM offer: what accepting it does */
  offer?: 'meetup' | 'collab' | 'panel' | 'tip'
  replied?: SocialReply
  expires: number
}
export interface SocialPoll { week: number; closes: number; options: string[]; votes: number[]; result?: string }
export interface SocialState {
  followers: number
  /** how the online crowd feels about the show (−100..100) */
  sentiment: number
  /** strength of the fan community (0..100) */
  community: number
  feed: FeedPost[]
  repliesThisWeek: number
  clippedEpisodes: string[]
  promoted: string[]
  poll: SocialPoll | null
  /** theme the audience voted for, and until when it counts */
  pollTheme: { id: string; until: number } | null
  lastStatementWeek: number
}

/** 2.0 Phase 4: influence campaigns (see systems/influence.ts). */
export type CampaignKind = 'candidate' | 'cause' | 'charity' | 'product' | 'investigation'
export interface Campaign {
  id: string
  kind: CampaignKind
  /** candidate: guest id; cause: theme id; investigation: company name; others: a label. */
  target: string
  label: string
  startWeek: number
  weeks: number
  progress: number // 0..100
  status: 'active' | 'done' | 'stopped'
  result?: string
  /** Running total for charities (raised) and products (earned). */
  amount?: number
}

export type BlocId = 'progressive' | 'conservative' | 'centrist' | 'libertarian' | 'populist' | 'independent' | 'apolitical'

export type PitchReason = 'promo' | 'grateful' | 'rising' | 'comeback' | 'agent' | 'standIn'
export interface Pitch {
  id: string
  guestId: string
  /** Week the pitch arrived and the last week you can accept it. */
  week: number
  expires: number
  /** Week they would record (stand-ins: the cancelled slot). */
  recordWeek: number
  reason: PitchReason
  fee: number
  themes: string[]
  text: string
}
export interface RivalExclusive { guestId: string; rivalId: string; until: number }
export interface RivalDrop { rivalId: string; themeId: string; week: number }
export interface RivalFeud { rivalId: string; week: number; text: string }
export interface MarketState {
  pitches: Pitch[]
  exclusives: RivalExclusive[]
  /** Recent guest appearances on rival shows (for promo-tour overexposure). */
  appearances: { guestId: string; rivalId: string; week: number }[]
  /** Big rival releases this week, by topic (attention competition). */
  drops: RivalDrop[]
  /** A rival calling you out, waiting for your response. */
  feud: RivalFeud | null
  /** Next episode gets a boost from firing back. */
  feudBoostWeek?: number
}

export type TopicPhase = 'breaking' | 'hot' | 'steady' | 'saturated' | 'cold'
export interface ThemeState {
  popularity: number // 0..100
  saturation: number // 0..100 (industry-wide)
  /** 2.0: recent change in popularity (EMA, points per week). */
  momentum?: number
}

/** 2.0 living world. Everything here is fictional and simulated. */
export interface ElectionCandidate { guestId: string; name: string; support: number; politics: PoliticalVector; coverage: number }
export interface WorldState {
  economy: { index: number; trend: number; phase: 'boom' | 'steady' | 'slowdown' | 'recession'; since: number }
  election: {
    week: number // election day
    stage: 'quiet' | 'primaries' | 'campaign' | 'final' | 'aftermath'
    candidates: ElectionCandidate[]
    cycle: number
    lastWinner: string | null
    history: { cycle: number; week: number; winner: string; margin: number; playerCoverage: number }[]
  }
  storylines: Storyline[]
  /** Short memory of what happened, so later events can refer back. */
  chronicle: { week: number; text: string; tag: string }[]
}
export interface Storyline {
  id: string
  templateId: string
  title: string
  stage: number
  startedWeek: number
  nextWeek: number
  themes: string[]
  guestIds: string[]
  /** How much the player's show covered it (episodes on its themes while active). */
  playerCoverage: number
  done: boolean
  /** Fictional company named in the story. */
  company?: string
}

export interface Theme {
  id: string
  name: string
  categoryId: string
  basePopularity: number
  politicalSensitivity: number // 0..1
  controversy: number // 0..1
  educational: number // 0..1
  commercial: number // 0..1
  evergreen: number // 0..1
  slant: Partial<PoliticalVector> // signal sent by covering it
}

export type HistoryTruth = 'verified' | 'disputed' | 'misleading' | 'fabricated'

export interface PersonalHistoryEvent {
  id: string
  title: string
  description: string
  valence: 'positive' | 'negative' | 'neutral'
  truth: HistoryTruth
  severity: number // 0..100
  hidden: boolean
  discoveryFame: number // fame needed before it can surface
  discoveredWeek: number | null
  discoverySource: string | null
  resolved: boolean
  response: string | null
}

export interface CrisisOption {
  id: string
  label: string
  description: string
  cost: number
}

export interface Crisis {
  id: string
  title: string
  description: string
  week: number
  severity: number // 0..100
  truth: HistoryTruth
  truthKnown: boolean
  investigated: boolean
  sourceHistoryId: string | null
  status: 'active' | 'resolved' | 'escalated'
  responses: string[]
  weeksActive: number
  kind?: 'history' | 'episode' | 'world' // Phase 4
  episodeId?: string
  coverage?: string[] // outlet ids that covered it
}

export type StaffRole = 'producer' | 'editor' | 'booker' | 'researcher' | 'social' | 'sales' | 'publicist'

export interface Employee {
  id: string
  name: string
  role: StaffRole
  skill: number
  salary: number // weekly
  morale: number
  hiredWeek: number
}

export interface BusinessState {
  staff: Employee[]
  candidates: { id: string; name: string; role: StaffRole; skill: number; salary: number; expiresWeek: number }[]
  cohost: { guestId: string; chemistry: number; share: number; sinceWeek: number } | null
  partnerships: { competitorId: string; untilWeek: number }[]
  network: { kind: 'none' | 'member' | 'owner'; name: string; contractUntil: number; guarantee: number; signedShows: string[] }
  networkOffer: { name: string; guarantee: number; expiresWeek: number } | null
  merchLevel: number
  tour: { weeksLeft: number; weeks: number; upfront: number } | null
}

export interface Lawsuit {
  id: string
  title: string
  againstPlayer: boolean
  claim: number
  merit: number // 0..1 chance the plaintiff wins
  weeksLeft: number
  startWeek: number
  status: 'active' | 'settled' | 'won' | 'lost' | 'dropped'
  crisisId: string | null
  feesPaid: number
}

export interface DecisionOption {
  id: string
  label: string
  hint: string
}

export interface PendingDecision {
  id: string
  templateId: string
  title: string
  body: string
  week: number
  options: DecisionOption[]
  expiresWeek: number
}

/** 2.0 Phase 5: the news engine. See docs/NEWS_ENGINE.md. */
export type WorldMode = 'simulated' | 'live' | 'historical'
export type StoryProvenance = 'simulated' | 'live' | 'historical'
export type TrendBucket = 'breaking' | 'rising' | 'worldwide' | 'established' | 'declining' | 'oversaturated' | 'emerging' | 'underreported' | 'upcoming'
export type StoryOutcome = 'scoop' | 'early' | 'onTime' | 'late' | 'correction'
export interface StorySource {
  /** registry id of the provider (e.g. 'gdelt') or 'simulated' */
  id: string
  /** outlet name as the provider reports it */
  name: string
  url?: string
  /** when the provider saw or published it (ISO), as reported */
  publishedAt?: string
  /** when Mic Mogul fetched it (ISO) */
  retrievedAt?: string
}
/** Measured counts for real stories (from the provider); simulated counts for simulated ones. */
export interface StoryIndicators { articles: number; outlets: number; regions: number; languages: number }
export interface Story {
  id: string
  title: string
  summary: string
  themeId: string
  region: string
  provenance: StoryProvenance
  sources: StorySource[]
  /** game week it entered the newsroom */
  week: number
  /** scheduled stories: the week the event happens */
  upcomingWeek?: number
  /** last week it is worth covering */
  deadline: number
  /** two or more independent outlets (real) / verified by your research (simulated) */
  confirmed: boolean
  indicators: StoryIndicators
  /** gameplay score 0..100: how much the in-game public cares */
  heat: number
  momentum: number
  /** simulated stories: peak heat of the life curve */
  peak?: number
  light?: boolean
  /** competitor ids covering it */
  rivals: string[]
  followed?: boolean
  /** your research on it, 0..100 */
  research: number
  assignedStaffId?: string
  commissioned?: boolean
  /** simulated only, hidden until researched: how accurate the first reports were */
  truth?: 'true' | 'partly' | 'false'
  revealed?: boolean
  covered?: { week: number; episodeId: string; outcome: StoryOutcome }
  corrected?: boolean
}
/** A story as a source adapter hands it to the game (already sanitised; validated again here). */
export interface StoryImport {
  title: string
  url: string
  outlet: string
  publishedAt?: string
  country?: string
  language?: string
  /** extra articles about the same story from the clustering step */
  articles?: number
  outlets?: number
  countries?: string[]
  languages?: string[]
}
export interface NewsSnapshot {
  format: 'mic-mogul-news-snapshot'
  version: 1
  name: string
  sourceId: string
  licence: string
  stories: (StoryImport & { publishedAt: string })[]
}
export interface NewsroomState {
  stories: Story[]
  focus: string | null
  imports: { sourceId: string; week: number; at: string; count: number }[]
  /** historical mode: snapshot stories not yet released (no future information) */
  pending: (StoryImport & { publishedAt: string; sourceId: string })[]
  snapshotName?: string
}

export interface NewsItem {
  id: string
  week: number
  headline: string
  body: string
  kind: 'world' | 'industry' | 'competitor' | 'player' | 'tip'
  themeId?: string
}

export interface LogEntry {
  week: number
  kind: 'info' | 'good' | 'bad' | 'money' | 'milestone'
  text: string
}

export interface SponsorTemplate {
  id: string
  name: string
  industry: string
  weeklyPay: number
  minListeners: number
  brandSafety: number // 0..1, higher = more sensitive to controversy
  politics: Partial<PoliticalVector>
  categories: string[]
  trustCost: number // audience trust hit from accepting (e.g. dubious products)
  durationWeeks: number
  exclusivityCategory: string
}

export interface SponsorContract {
  sponsorId: string
  startWeek: number
  endWeek: number
  weeklyPay: number
  readsRequired: number // ad reads per week
  readsDone: number
  strikes: number
}

export interface EquipmentItem {
  id: string
  name: string
  kind: 'microphone' | 'camera' | 'computer' | 'lighting' | 'interface' | 'software' | 'acoustics' | 'furniture' | 'remote' | 'broadcast' | 'facility'
  cost: number
  quality: number // contribution to production quality
  reliability: number // 0..1
  upkeep: number // weekly
  minStudio: number
}

export interface FinanceState {
  cash: number
  debt: number
  loanRate: number // annual
  creditLimit: number
  weeklyLedger: { week: number; income: Record<string, number>; expenses: Record<string, number> }[]
  totalEarned: number
  totalSpent: number
  weeksInsolvent: number
  marketingBudget: number // weekly
  livingCost: number
  personalWealth: number
  /** 2.0 Phase 10: share of profits owed to outside investors (0..0.49) and what they paid. */
  investorShare?: number
  investorRaised?: number
  lastRefinanceWeek?: number
  /** running total of business tax paid */
  taxPaid?: number
}

export interface WeeklyStat {
  week: number
  listeners: number
  cash: number
  rank: number
  credibility: number
  fame: number
  revenue: number
  expenses: number
}

export interface EndgameState {
  legendGuestId: string
  attempts: number
  cooldownUntil: number
  lastResponse: string | null
  bookingId: string | null
  failedInterviews: number
  referralsFromCircle: string[]
  completed: boolean
  /** Phase 8 Legend arc before the interview. */
  arc: { noticedWeek: number | null; guestSpotWeek: number | null; guestSpotResult: 'great' | 'fine' | 'rough' | 'declined' | null }
  /** 2.0 Phase 11: the road's pitch meeting and the consequences once it's over. */
  road?: LegendRoad
}

export interface LegendRoad {
  pitchWeek: number | null
  pitch: 'won' | 'lost' | null
  rivalId: string | null
  epilogue: string[]
}

/** 2.0 Phase 11: the one moment in the final interview where the conversation turns to the host. */
export interface LegendMoment {
  round: number
  kind: 'mistake' | 'walkout' | 'lean' | 'money' | 'origin'
  question: string
  answered?: 'honest' | 'humour' | 'deflect'
}

export interface PostVictoryState {
  victoryWeek: number
  /** legacy goal id -> week reached */
  legacy: Record<string, number>
  retiredWeek: number | null
}

/** 2.0 Phase 10: what staff handle for you in In-depth mode. */
export interface Delegation {
  routineEpisodes: boolean
  social: boolean
  sponsors: boolean
  staff: boolean
}

export interface GameConfig {
  /** 2.0 Phase 10 */
  delegation?: Delegation
  difficulty: Difficulty
  /** v3: the chosen ultimate interview. Absent on older careers, which keep the original Legend objective. */
  careerTargetId?: import('./content/careerTargets').CareerTargetId
  mode: GameMode
  playStyle: PlayStyle
  careerLimitYears: number | null
  /** Real-people mode (owner decision 2026-12-13): some guests and the Legend are real public figures, simulated. */
  realPersonContent: boolean
  weeklyHours: number
  startingCashMultiplier: number
  /** 2.0 Phase 5: where the news comes from. Simulated is fully fictional and offline. */
  worldMode?: WorldMode
  /** Historical mode: real-world date (YYYY-MM-DD) that week 0 of this career maps to. */
  worldStartDate?: string
}

export interface Flags {
  [key: string]: number | boolean | string
}

export interface GameState {
  saveVersion: number
  id: string
  createdAt: string
  seed: number
  rngState: number
  config: GameConfig
  week: number
  startYear: number
  player: Player
  podcast: Podcast
  audience: AudienceState
  reputation: Record<ReputationGroup, number>
  traits: Record<ReputationTrait, number>
  fame: number
  influence: number
  publicPolitics: PoliticalVector
  politicsSamples: number
  guests: Guest[]
  relationships: Record<string, Relationship>
  ties: GuestTie[]
  lawsuits: Lawsuit[]
  business: BusinessState
  /** Content packs loaded at career start (Phase 7). */
  contentPacks: ContentPackInfo[]
  /** Set when the player keeps playing after victory (Phase 8). */
  postVictory: PostVictoryState | null
  endorsements: Endorsement[]
  bookings: Booking[]
  episodes: Episode[]
  activeInterview: InterviewSession | null
  draft: DraftEpisode | null
  competitors: Competitor[]
  themes: Record<string, ThemeState>
  history: PersonalHistoryEvent[]
  crises: Crisis[]
  decisions: PendingDecision[]
  news: NewsItem[]
  log: LogEntry[]
  achievements: { id: string; week: number }[]
  finance: FinanceState
  sponsors: SponsorContract[]
  sponsorOffers: { sponsorId: string; expiresWeek: number; weeklyPay: number }[]
  equipment: string[]
  studioLevel: number // 1..7
  productionQuality: number // 0..100
  timePlan: TimeAllocation
  stats: WeeklyStat[]
  endgame: EndgameState
  status: 'active' | 'won' | 'lost'
  outcome: string | null
  flags: Flags
  /** 2.0 living world (economy, election, storylines). */
  world: WorldState
  /** 2.0: finished recordings held back for later publication (max 3). */
  held: InterviewSession[]
  /** Counter-offers the engine made this week. Accepting one uses these stored terms, once. */
  pendingCounters: PendingCounter[]
  /** 2.0 Phase 3: the booking market (pitches, rival exclusives, rival moves). */
  market: MarketState
  /** 2.0 Phase 4: standing with each audience bloc (−100..100), banked influence, campaigns. */
  blocs: Record<BlocId, number>
  influenceBank: number
  campaigns: Campaign[]
  /** 2.0 Phase 5 */
  newsroom: NewsroomState
  /** 2.0 Phase 7: condition and terms of each owned or leased item, by equipment id. */
  gear: Record<string, GearMeta>
  /** 2.0 Phase 7: where you record and on what terms. */
  property: PropertyState
  /** 2.0 Phase 7: active perks and services (ids from content/perks.ts). */
  perks: string[]
  /** 2.0 Phase 8: guests you are competing with rival shows for. */
  bids: BidWar[]
  /** 2.0 Phase 8: a rival trying to hire one of your staff. */
  poach: PoachAttempt | null
  /** 2.0 Phase 9: the show's social media */
  social: SocialState
  /** 2.0 Phase 10 */
  career: CareerStageState
  ventures: Venture[]
  life: LifeState
  events: IndustryEvent[]
  researchBank: Record<string, number> // guestId -> research points
  usedEventIds: Record<string, number> // template id -> last week used (anti-repeat)
}

/** 2.0 Phase 10: career stages (docs/CAREER_STAGES.md). */
export interface CareerStageState {
  /** highest stage reached (index into STAGES) */
  stage: number
  reached: (number | null)[]
  /** a stage-up the UI hasn't celebrated yet */
  celebrate: number | null
}

export type VentureId = 'video' | 'events' | 'publishing' | 'research' | 'international' | 'adsales' | 'documentary'
export interface Venture {
  id: VentureId
  level: number
  since: number
  /** 0..100: how well run it is */
  health: number
  lastProfit: number
  totalProfit: number
  invested: number
}

export interface LifeArc {
  id: string
  stage: number
  nextWeek: number
  choices: string[]
}
export interface LifeState {
  active: LifeArc[]
  done: { id: string; week: number; outcome: string }[]
}

export type IndustryEventKind = 'conference' | 'awards' | 'charity' | 'debate' | 'mediaOffer'
export interface IndustryEvent {
  id: string
  kind: IndustryEventKind
  title: string
  stage: 'offered' | 'accepted' | 'done' | 'declined' | 'expired'
  week: number
  /** week it happens (conference, awards, debate recording) */
  eventWeek: number
  cost: number
  guestIds?: string[]
  outcome?: string
  data?: Record<string, number | string>
}
