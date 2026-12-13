import type { GameState, Guest, Skill } from '../types'
import { LEGEND, legendDisplay } from '../licensing'
import { THEMES } from './themes'
import { hashSeed, Rng } from '../rng'

/**
 * Career Expansion v3: two career levels (Beginner, Expert), five ultimate interview targets each.
 *
 * Each target has an ORIGINAL FICTIONAL character (fictional-cast careers) and, since the owner's
 * decision of 2026-12-13, the real public figure the owner chose (REAL_TARGETS, real-people careers).
 * Real targets are simulated from public persona only; nothing here describes a real person's private
 * life, views, likeness or consent, and nobody is contacted.
 */

export type CareerLevel = 'beginner' | 'expert'
export type CareerTargetId = 'venture' | 'kitchen' | 'cosmos' | 'skate' | 'broadcast' | 'improv' | 'court' | 'street-art' | 'cinema' | 'songwriter'
export type AccessFocus = 'reach' | 'credibility' | 'circle' | 'interviewing' | 'conduct' | 'satisfaction'

export interface CareerTarget {
  id: CareerTargetId
  level: CareerLevel
  name: string
  /** where the career's invitation comes from (fictional) */
  venue: string
  profession: string
  title: string
  description: string
  /** the industry opportunity that replaces the guest spot */
  event: string
  /** three fictional story beats, revealed as you make progress */
  story: [string, string, string]
  /** guest categories of their professional network */
  circle: string[]
  themes: string[]
  skill: Skill
  skillMin: number
  listeners: number
  /** strong (quality 55+) guest episodes on their themes */
  episodes: number
  referrals: number
  credibility: number
  threshold: number
  satisfaction: number
  quality: number
  focus: AccessFocus
  /** what their team prefers when you make the request */
  prefers: { location: 'theirStudio' | 'yourStudio'; length: 'one' | 'three'; editorial: 'noEdits' | 'standard' }
  leadWeeks: [number, number]
  /** how they behave in the chair */
  temperament: { prefersFriendly: number; debateAppetite: number; riskTolerance: number; controversy: number; charisma: number; expertise: number; dealbreakers: string[] }
}

export const CAREER_TARGETS: readonly CareerTarget[] = [
  {
    id: 'venture', level: 'beginner', name: 'Mira Sterling', venue: 'the Founders’ Showcase', profession: 'Entrepreneurship', title: 'The Venture Builder',
    description: 'A founder who turns overlooked ideas into businesses. Build a show that helps independent founders solve real problems.',
    event: 'An invitation to pitch-judge at the Founders’ Showcase',
    story: ['A founder you interviewed forwards your episode to Mira Sterling’s team.', 'Mira Sterling’s newsletter lists your show under “worth your commute”.', 'Her chief of staff asks what you would want to talk about.'],
    circle: ['entrepreneur', 'investor', 'executive'], themes: ['startups', 'small-business', 'venture-capital', 'leadership'],
    skill: 'businessManagement', skillMin: 25, listeners: 15_000, episodes: 4, referrals: 0, credibility: 40, threshold: 57, satisfaction: 58, quality: 58,
    focus: 'credibility', prefers: { location: 'theirStudio', length: 'one', editorial: 'standard' }, leadWeeks: [2, 4],
    temperament: { prefersFriendly: 0.5, debateAppetite: 0.65, riskTolerance: 0.6, controversy: 25, charisma: 80, expertise: 85, dealbreakers: ['lowQualityAudio'] },
  },
  {
    id: 'kitchen', level: 'beginner', name: 'Mateo Solís', venue: 'the Night Market Awards', profession: 'Food & entertainment', title: 'The Culinary Icon',
    description: 'An international restaurant innovator. Champion food culture, small businesses and the people behind the plate.',
    event: 'An invitation to host a stage at the Night Market Awards',
    story: ['A line cook you featured now works in one of Mateo Solís’s kitchens.', 'Mateo Solís shares your episode about family restaurants.', 'His publicist says he “only does shows that respect the work”.'],
    circle: ['entrepreneur', 'influencer', 'emerging'], themes: ['food-culture', 'small-business', 'celebrity-culture', 'leadership'],
    skill: 'storytelling', skillMin: 25, listeners: 20_000, episodes: 4, referrals: 0, credibility: 36, threshold: 57, satisfaction: 60, quality: 58,
    focus: 'satisfaction', prefers: { location: 'theirStudio', length: 'one', editorial: 'standard' }, leadWeeks: [2, 5],
    temperament: { prefersFriendly: 0.6, debateAppetite: 0.55, riskTolerance: 0.6, controversy: 30, charisma: 90, expertise: 80, dealbreakers: ['hostileHosts'] },
  },
  {
    id: 'cosmos', level: 'beginner', name: 'Dr. Leila Haddad', venue: 'the Public Science Forum', profession: 'Science & education', title: 'The Cosmic Guide',
    description: 'A science communicator who explains difficult ideas clearly. Earn a reputation for accuracy and curiosity.',
    event: 'An invitation to moderate a panel at the Public Science Forum',
    story: ['A researcher you interviewed mentions your careful questions to Dr. Haddad.', 'Dr. Haddad cites your episode in a lecture about explaining science.', 'Her lab’s outreach office asks whether you’d do a long conversation.'],
    circle: ['scientist', 'academic', 'tech'], themes: ['physics', 'space', 'biology', 'climate-science'],
    skill: 'factChecking', skillMin: 28, listeners: 12_000, episodes: 5, referrals: 0, credibility: 50, threshold: 59, satisfaction: 59, quality: 61,
    focus: 'credibility', prefers: { location: 'yourStudio', length: 'three', editorial: 'noEdits' }, leadWeeks: [2, 4],
    temperament: { prefersFriendly: 0.55, debateAppetite: 0.7, riskTolerance: 0.4, controversy: 10, charisma: 85, expertise: 95, dealbreakers: ['controversialGuests'] },
  },
  {
    id: 'skate', level: 'beginner', name: 'Jun Park', venue: 'the Ramp Jam Festival', profession: 'Action sports', title: 'The Action Sports Pioneer',
    description: 'An action-sports champion and youth mentor. Build connections through grassroots sporting stories and a loyal audience.',
    event: 'An invitation to emcee the Ramp Jam community festival',
    story: ['Kids from Jun Park’s youth program call in to your show.', 'Jun Park reposts your clip of a grassroots athlete.', 'A coach in his crew says Jun “wants to meet the host who gets it”.'],
    circle: ['athlete', 'emerging', 'influencer'], themes: ['athlete-stories', 'endurance', 'sports-business', 'hunting-outdoors'],
    skill: 'networking', skillMin: 26, listeners: 22_000, episodes: 4, referrals: 1, credibility: 38, threshold: 58, satisfaction: 59, quality: 58,
    focus: 'circle', prefers: { location: 'yourStudio', length: 'one', editorial: 'standard' }, leadWeeks: [2, 5],
    temperament: { prefersFriendly: 0.75, debateAppetite: 0.4, riskTolerance: 0.7, controversy: 15, charisma: 85, expertise: 70, dealbreakers: ['hostileHosts'] },
  },
  {
    id: 'broadcast', level: 'beginner', name: LEGEND.fictionalName, venue: LEGEND.fictionalShow, profession: 'Podcasting & comedy', title: 'The Broadcast Titan',
    description: 'The host of an iconic long-form show. Grow your own audience and earn a reputation for engaging interviews.',
    event: `An invitation to appear on ${LEGEND.fictionalShow}`,
    story: ['A comic you booked tells the story of your show on a late-night podcast.', `${LEGEND.fictionalName} mentions your show on air.`, 'His producer says the door is open if the conversation is good.'],
    circle: ['comedian', 'athlete', 'podcaster'], themes: ['standup', 'martial-arts', 'combat-sports', 'consciousness', 'free-speech'],
    skill: 'interviewing', skillMin: 30, listeners: 75_000, episodes: 6, referrals: 1, credibility: 45, threshold: 64, satisfaction: 62, quality: 63,
    focus: 'reach', prefers: { location: 'theirStudio', length: 'three', editorial: 'noEdits' }, leadWeeks: [3, 6],
    temperament: { prefersFriendly: 0.6, debateAppetite: 0.75, riskTolerance: 0.75, controversy: 55, charisma: 92, expertise: 70, dealbreakers: ['hostileHosts', 'lowQualityAudio'] },
  },
  {
    id: 'improv', level: 'expert', name: 'Celia Rourke', venue: 'the Unscripted Festival', profession: 'Comedy & performance', title: 'The Improvisation Legend',
    description: 'A celebrated performer who values the art of improvisation over scripted promotion. Build creative rapport and a network of comedy peers.',
    event: 'A limited invitation to perform at the Unscripted Festival',
    story: ['An improv troupe you interviewed name a scene after your show.', 'Celia Rourke is spotted laughing at your clip in a festival green room.', 'Her old scene partner says she “might show up, if it feels like play”.'],
    circle: ['comedian', 'actor', 'podcaster'], themes: ['standup', 'roasts', 'movies', 'art-creativity'],
    skill: 'humour', skillMin: 47, listeners: 65_000, episodes: 8, referrals: 2, credibility: 64, threshold: 70, satisfaction: 73, quality: 70,
    focus: 'satisfaction', prefers: { location: 'yourStudio', length: 'one', editorial: 'noEdits' }, leadWeeks: [2, 4],
    temperament: { prefersFriendly: 0.7, debateAppetite: 0.35, riskTolerance: 0.8, controversy: 20, charisma: 98, expertise: 75, dealbreakers: ['hostileHosts'] },
  },
  {
    id: 'court', level: 'expert', name: 'Darius Okafor', venue: 'the Hall of Champions Gala', profession: 'Sports & business', title: 'The Court Legend',
    description: 'A retired champion and sports entrepreneur. Win the confidence of an elite sporting network and prove you can deliver an exceptional retrospective.',
    event: 'An invitation to the Hall of Champions Gala',
    story: ['A former teammate of Darius Okafor praises your interview on a sports network.', 'Okafor’s foundation shares your episode about youth leagues.', 'His business manager asks for your audience numbers and a topic list.'],
    circle: ['athlete', 'investor', 'executive'], themes: ['pro-leagues', 'athlete-stories', 'sports-business', 'leadership'],
    skill: 'interviewing', skillMin: 50, listeners: 220_000, episodes: 9, referrals: 2, credibility: 70, threshold: 72, satisfaction: 73, quality: 73,
    focus: 'reach', prefers: { location: 'theirStudio', length: 'one', editorial: 'standard' }, leadWeeks: [4, 8],
    temperament: { prefersFriendly: 0.5, debateAppetite: 0.6, riskTolerance: 0.45, controversy: 20, charisma: 88, expertise: 85, dealbreakers: ['lowQualityAudio', 'hostileHosts'] },
  },
  {
    id: 'street-art', level: 'expert', name: 'MOSAIC', venue: 'the Open Walls Forum', profession: 'Anonymous visual art', title: 'The Invisible Artist',
    description: 'An original anonymous artist working with public spaces and collective creativity. Keep confidences and earn community trust; nothing requires uncovering an identity.',
    event: 'An invitation to the consent-based Open Walls Forum',
    story: ['A muralist you interviewed vouches for how you handled an off-the-record moment.', 'A new MOSAIC piece appears with a microphone hidden in the design.', 'An intermediary offers a voice-only conversation, on strict terms.'],
    circle: ['author', 'activist', 'emerging', 'journalist'], themes: ['art-creativity', 'architecture', 'ethics', 'books'],
    skill: 'listening', skillMin: 50, listeners: 35_000, episodes: 10, referrals: 1, credibility: 70, threshold: 73, satisfaction: 78, quality: 75,
    focus: 'conduct', prefers: { location: 'yourStudio', length: 'one', editorial: 'noEdits' }, leadWeeks: [3, 7],
    temperament: { prefersFriendly: 0.7, debateAppetite: 0.3, riskTolerance: 0.3, controversy: 35, charisma: 75, expertise: 90, dealbreakers: ['hostileHosts', 'controversialGuests'] },
  },
  {
    id: 'cinema', level: 'expert', name: 'August Vale', venue: 'the Lantern Retrospective', profession: 'Film & theatre', title: 'The Screen Icon',
    description: 'A veteran of stage and cinema who has stepped away from publicity. Build relationships with film crews and craft a career-spanning artistic retrospective.',
    event: 'An invitation to introduce a film at the Lantern Retrospective',
    story: ['A cinematographer you interviewed tells August Vale about your research.', 'Vale’s longtime editor sends you a box of old production notes.', 'His agent says Vale “might talk, if it is about the work”.'],
    circle: ['actor', 'author', 'comedian'], themes: ['movies', 'art-creativity', 'books', 'celebrity-culture'],
    skill: 'research', skillMin: 52, listeners: 125_000, episodes: 10, referrals: 2, credibility: 72, threshold: 72, satisfaction: 75, quality: 76,
    focus: 'circle', prefers: { location: 'theirStudio', length: 'three', editorial: 'standard' }, leadWeeks: [5, 9],
    temperament: { prefersFriendly: 0.55, debateAppetite: 0.5, riskTolerance: 0.5, controversy: 30, charisma: 95, expertise: 85, dealbreakers: ['hostileHosts', 'controversialGuests'] },
  },
  {
    id: 'songwriter', level: 'expert', name: 'Inez Marlowe', venue: 'the Lamplight Salon', profession: 'Music & literature', title: 'The Timeless Songwriter',
    description: 'An influential experimental songwriter and poet. Show real knowledge of music, literature and the creative process without relying on gossip.',
    event: 'An invitation to read at the Lamplight songwriter and poetry salon',
    story: ['A poet you interviewed sends Inez Marlowe a transcript of your talk.', 'Marlowe answers a listener letter you read on air, in a song lyric.', 'Her publisher says she rarely talks, but she has read your questions.'],
    circle: ['musician', 'author', 'academic'], themes: ['music-industry', 'books', 'art-creativity', 'meaning-of-life'],
    skill: 'research', skillMin: 55, listeners: 80_000, episodes: 12, referrals: 2, credibility: 73, threshold: 73, satisfaction: 77, quality: 78,
    focus: 'interviewing', prefers: { location: 'theirStudio', length: 'three', editorial: 'noEdits' }, leadWeeks: [4, 8],
    temperament: { prefersFriendly: 0.45, debateAppetite: 0.55, riskTolerance: 0.55, controversy: 25, charisma: 80, expertise: 95, dealbreakers: ['partisanShows'] },
  },
]

/**
 * Real-people mode (owner decision 2026-12-13): the ten ultimate interviews are the real public figures
 * the owner chose. Same rules as other real guests (content/realPeople.ts): public persona only, simulated,
 * no invented private life, scandals or endorsements. Banksy stays anonymous: a voice only, never an identity.
 * Venues and events stay fictional. `realKey` picks their voice in content/realPeople.ts.
 */
export const REAL_TARGETS: Record<CareerTargetId, { name: string; realKey: string; description?: string; story: [string, string, string] }> = {
  venture: { name: 'Mark Cuban', realKey: 'mark-cuban', story: ['A founder you interviewed forwards your episode to Mark Cuban’s team.', 'Someone on Mark Cuban’s team shares your episode about small businesses.', 'His office asks what you would want to talk about.'] },
  kitchen: { name: 'Gordon Ramsay', realKey: 'gordon-ramsay', story: ['A line cook you featured now works in a big-name London kitchen.', 'Gordon Ramsay’s team shares your episode about family restaurants.', 'His publicist says he “only does shows that respect the work”.'] },
  cosmos: { name: 'Neil deGrasse Tyson', realKey: 'neil-degrasse-tyson', story: ['A researcher you interviewed mentions your careful questions to Neil deGrasse Tyson’s team.', 'Your episode gets passed around his science-outreach circle.', 'His office asks whether you’d do a long conversation.'] },
  skate: { name: 'Tony Hawk', realKey: 'tony-hawk', story: ['Kids from a skatepark program call in to your show.', 'Tony Hawk’s team reposts your clip of a grassroots skater.', 'Someone in his crew says he “wants to meet the host who gets it”.'] },
  broadcast: { name: LEGEND.realName, realKey: 'joe-rogan', story: ['A comic you booked tells the story of your show on a late-night podcast.', `Your show comes up on ${LEGEND.realShow}.`, 'His producer says the door is open if the conversation is good.'] },
  improv: { name: 'Bill Murray', realKey: 'bill-murray', story: ['An improv troupe you interviewed names a scene after your show.', 'Word reaches you that Bill Murray laughed at one of your clips.', 'An old friend of his says he “might show up, if it feels like play”.'] },
  court: { name: 'Michael Jordan', realKey: 'michael-jordan', story: ['A former pro you interviewed praises your show on a sports network.', 'Your episode about youth leagues reaches Michael Jordan’s circle.', 'His business manager asks for your audience numbers and a topic list.'] },
  'street-art': { name: 'Banksy', realKey: 'banksy', description: 'The anonymous street artist. Keep confidences and earn the art world’s trust; nothing requires uncovering an identity, and none is ever shown.', story: ['A muralist you interviewed vouches for how you handled an off-the-record moment.', 'People in the street-art world start sharing your episode.', 'An intermediary offers a voice-only conversation with Banksy, on strict terms.'] },
  cinema: { name: 'Jack Nicholson', realKey: 'jack-nicholson', story: ['A cinematographer you interviewed tells Jack Nicholson’s people about your research.', 'A film editor sends you a box of old production notes.', 'His agent says he “might talk, if it is about the work”.'] },
  songwriter: { name: 'Bob Dylan', realKey: 'bob-dylan', story: ['A poet you interviewed sends Bob Dylan’s office a transcript of your talk.', 'Word comes back that he listened to the episode about songwriting.', 'His publisher says he rarely talks, but he has read your questions.'] },
}

/** The target as shown in a career: the real person in real-people mode, otherwise the fictional character. */
export function targetView(t: CareerTarget, real: boolean): CareerTarget {
  if (!real) return t
  const r = REAL_TARGETS[t.id]
  return { ...t, name: r.name, description: r.description ?? t.description.replace('An original anonymous artist', 'The anonymous artist'), story: r.story, ...(t.id === 'broadcast' ? { venue: LEGEND.realShow, event: `An invitation to appear on ${LEGEND.realShow}` } : {}) }
}

export const TARGET_BY_ID = new Map<string, CareerTarget>(CAREER_TARGETS.map((t) => [t.id, t]))
export const targetsForLevel = (level: CareerLevel, real = false) => CAREER_TARGETS.filter((t) => t.level === level).map((t) => targetView(t, real))
export const targetFor = (s: Pick<GameState, 'config'>): CareerTarget | undefined => {
  const t = s.config.careerTargetId ? TARGET_BY_ID.get(s.config.careerTargetId) : undefined
  return t && targetView(t, !!s.config.realPersonContent)
}
/** Relative path (Vite base './'). */
export const targetArt = (id: CareerTargetId) => `assets/mic-mogul/careers-v3/${id}.svg`
export const STARTING_CASH: Record<CareerLevel, number> = { beginner: 5_000, expert: 500 }

/** Name, venue and disclaimer for the career's ultimate guest, respecting the license gate. */
export function careerDisplay(s: Pick<GameState, 'config'>): { name: string; show: string; disclaimer: string } {
  const t = targetFor(s)
  if (!t || t.id === 'broadcast') return legendDisplay(s.config.realPersonContent)
  if (s.config.realPersonContent) return { name: t.name, show: t.venue, disclaimer: `Real person, simulated from their public persona. Everything ${t.id === 'street-art' ? 'they say' : 'they say and do'} in this game is invented: not real quotes, not their views, and no endorsement. Events and venues are fictional.${t.id === 'street-art' ? ' Banksy appears only as a voice; no identity is shown or guessed.' : ''}` }
  return { name: t.name, show: t.venue, disclaimer: 'Original fictional character and simulated events. No real person is contacted, portrayed or quoted.' }
}

/** Strong (quality 55+) guest episodes on the target's themes, not counting the target. */
export function targetEpisodes(s: GameState, t: CareerTarget): number {
  return s.episodes.filter((e) => e.guestId && e.guestId !== s.endgame.legendGuestId && e.metrics.quality >= 55 && e.themes.some((x) => t.themes.includes(x))).length
}

/**
 * Reuse the protected Legend slot (id 'legend') for the chosen character and rebuild its professional
 * network around the target's field. 'broadcast' keeps the original profile and network untouched.
 */
export function configureTarget(guests: Guest[], t: CareerTarget, seed: number, real = false): void {
  if (t.id === 'broadcast') return
  const l = guests.find((g) => g.id === 'legend')
  if (!l) return
  const rng = new Rng(hashSeed(`target:${t.id}:${seed}`))
  for (const g of guests) {
    g.isLegendCircle = false
    g.connections = g.connections.filter((id) => id !== 'legend')
  }
  const tm = t.temperament
  Object.assign(l, {
    name: t.name, category: t.circle[0], title: t.title, bio: `${t.description} Fictional character.`,
    fame: t.level === 'expert' ? 99 : 92, interests: [...t.themes], connections: [], isReal: false,
    controversy: tm.controversy, prefersFriendly: tm.prefersFriendly, debateAppetite: tm.debateAppetite, riskTolerance: tm.riskTolerance,
    charisma: tm.charisma, expertise: tm.expertise, dealbreakers: [...tm.dealbreakers], sensitiveTopics: [],
  })
  if (real) Object.assign(l, { name: REAL_TARGETS[t.id].name, realKey: REAL_TARGETS[t.id].realKey, isReal: true, bio: `${targetView(t, true).description} Real person, simulated from their public persona: everything they say in this game is invented, not a real quote, and not an endorsement.` })
  else delete l.realKey
  // ten people in their network, spread across the field's categories, like the original circle
  const per = Math.ceil(10 / t.circle.length)
  const picked: Guest[] = []
  for (const c of t.circle) {
    const pool = guests.filter((g) => g.id !== 'legend' && g.category === c && g.fame >= 30 && !g.isReal && !picked.includes(g)).sort((a, b) => b.fame - a.fame).slice(0, per + 3)
    picked.push(...rng.shuffle(pool).slice(0, per))
  }
  const small = guests.filter((x) => x.fame < 40 && x.id !== 'legend')
  for (const g of picked.slice(0, 10)) {
    g.isLegendCircle = true
    g.connections.push(l.id)
    l.connections.push(g.id)
    for (let i = 0; i < 3 && small.length; i++) {
      const o = rng.pick(small)
      if (o.id !== g.id && !g.connections.includes(o.id)) { g.connections.push(o.id); o.connections.push(g.id) }
    }
  }
}

export function validateCareerTargets(): string[] {
  const errors: string[] = []
  const themeIds = new Set(THEMES.map((x) => x.id))
  if (CAREER_TARGETS.length !== 10) errors.push('There must be exactly ten targets.')
  for (const l of ['beginner', 'expert'] as const) if (targetsForLevel(l).length !== 5) errors.push(`${l} must have exactly five targets.`)
  for (const t of CAREER_TARGETS) for (const x of t.themes) if (!themeIds.has(x)) errors.push(`${t.id}: unknown theme ${x}`)
  return errors
}
