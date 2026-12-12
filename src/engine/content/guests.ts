import { Rng, clamp } from '../rng'
import type { Guest, PoliticalVector } from '../types'
import { POLITICAL_AXES } from '../types'
import { THEMES } from './themes'
import { LEGEND } from '../licensing'

export interface GuestArchetype {
  id: string
  label: string
  titles: string[]
  themeCats: string[] // theme categories they like talking about
  fame: [number, number]
  politicsBias: Partial<PoliticalVector> // mean tendency; individuals vary widely
  feeChance: number
  count: number
}

// Counts sum to 499 (+ the Legend = 500 fictional guests).
export const GUEST_ARCHETYPES: GuestArchetype[] = [
  { id: 'politician', label: 'Politician', titles: ['State senator', 'City councillor', 'Member of parliament', 'Congressional representative', 'Mayor', 'Party strategist'], themeCats: ['politics', 'economics', 'news'], fame: [15, 70], politicsBias: { engagement: 0.8, partisanship: 0.4 }, feeChance: 0.05, count: 30 },
  { id: 'formerLeader', label: 'Former political leader', titles: ['Former governor', 'Former prime minister', 'Former cabinet secretary', 'Former ambassador'], themeCats: ['politics', 'history', 'economics'], fame: [55, 90], politicsBias: { engagement: 0.7, establishment: 0.4 }, feeChance: 0.5, count: 10 },
  { id: 'entrepreneur', label: 'Entrepreneur', titles: ['Founder & CEO', 'Serial entrepreneur', 'Startup founder', 'Restaurateur', 'Brand founder'], themeCats: ['business', 'selfdev', 'technology', 'investing'], fame: [10, 70], politicsBias: { economic: 0.3 }, feeChance: 0.05, count: 35 },
  { id: 'billionaire', label: 'Billionaire', titles: ['Industrialist', 'Tech billionaire', 'Shipping magnate', 'Hedge fund founder'], themeCats: ['business', 'technology', 'investing', 'culture'], fame: [60, 95], politicsBias: { economic: 0.4, establishment: 0.2 }, feeChance: 0.0, count: 8 },
  { id: 'executive', label: 'Business executive', titles: ['Chief operating officer', 'Chief marketing officer', 'Bank executive', 'Retail CEO'], themeCats: ['business', 'economics', 'technology'], fame: [10, 55], politicsBias: { establishment: 0.4, economic: 0.2 }, feeChance: 0.02, count: 20 },
  { id: 'economist', label: 'Economist', titles: ['Professor of economics', 'Central bank adviser', 'Think-tank economist', 'Market strategist'], themeCats: ['economics', 'investing', 'politics'], fame: [8, 55], politicsBias: { evidence: 0.5 }, feeChance: 0.05, count: 18 },
  { id: 'investor', label: 'Investor', titles: ['Venture capitalist', 'Value investor', 'Angel investor', 'Fund manager'], themeCats: ['investing', 'business', 'technology'], fame: [10, 65], politicsBias: { economic: 0.45 }, feeChance: 0.03, count: 18 },
  { id: 'actor', label: 'Actor', titles: ['Film actor', 'Television actor', 'Character actor', 'Stage actor'], themeCats: ['entertainment', 'arts', 'culture'], fame: [20, 95], politicsBias: { social: -0.2 }, feeChance: 0.3, count: 30 },
  { id: 'musician', label: 'Musician', titles: ['Singer-songwriter', 'Rapper', 'Producer', 'Rock guitarist', 'Country artist'], themeCats: ['entertainment', 'arts', 'culture'], fame: [15, 90], politicsBias: {}, feeChance: 0.25, count: 28 },
  { id: 'comedian', label: 'Comedian', titles: ['Stand-up comedian', 'Comedy writer', 'Sketch comedian', 'Late-night writer'], themeCats: ['comedy', 'entertainment', 'culture'], fame: [10, 85], politicsBias: { civilLiberties: 0.3 }, feeChance: 0.1, count: 34 },
  { id: 'athlete', label: 'Athlete', titles: ['Pro fighter', 'Olympic sprinter', 'Retired quarterback', 'Pro basketball player', 'Ultra-runner', 'Pro surfer'], themeCats: ['sports', 'fitness', 'selfdev'], fame: [15, 90], politicsBias: {}, feeChance: 0.2, count: 34 },
  { id: 'scientist', label: 'Scientist', titles: ['Astrophysicist', 'Neuroscientist', 'Marine biologist', 'Climate researcher', 'Geneticist', 'Physicist'], themeCats: ['science', 'health', 'technology', 'philosophy'], fame: [5, 70], politicsBias: { evidence: 0.7, institutionalTrust: 0.2 }, feeChance: 0.02, count: 34 },
  { id: 'author', label: 'Author', titles: ['Bestselling novelist', 'Non-fiction author', 'Memoirist', 'Thriller writer', 'Essayist'], themeCats: ['arts', 'culture', 'history', 'philosophy', 'selfdev'], fame: [8, 75], politicsBias: { openness: 0.3 }, feeChance: 0.03, count: 28 },
  { id: 'academic', label: 'Academic', titles: ['Professor of psychology', 'Professor of philosophy', 'Sociologist', 'Political scientist', 'Linguist'], themeCats: ['education', 'philosophy', 'science', 'culture'], fame: [5, 60], politicsBias: { social: -0.2, evidence: 0.5 }, feeChance: 0.02, count: 26 },
  { id: 'journalist', label: 'Journalist', titles: ['Investigative reporter', 'Foreign correspondent', 'Columnist', 'TV anchor', 'Independent journalist'], themeCats: ['news', 'politics', 'truecrime'], fame: [10, 70], politicsBias: { engagement: 0.6 }, feeChance: 0.02, count: 26 },
  { id: 'influencer', label: 'Influencer', titles: ['Lifestyle influencer', 'Fitness influencer', 'Finance creator', 'Prank creator', 'Beauty creator'], themeCats: ['selfdev', 'fitness', 'entertainment', 'relationships'], fame: [15, 85], politicsBias: {}, feeChance: 0.35, count: 24 },
  { id: 'podcaster', label: 'Podcaster', titles: ['Podcast host', 'Network founder', 'Radio-turned-podcaster'], themeCats: ['culture', 'comedy', 'news', 'selfdev'], fame: [10, 80], politicsBias: { openness: 0.2 }, feeChance: 0.02, count: 20 },
  { id: 'historian', label: 'Historian', titles: ['Military historian', 'Historian of antiquity', 'Biographer', 'Museum curator'], themeCats: ['history', 'politics', 'religion'], fame: [5, 60], politicsBias: { evidence: 0.5 }, feeChance: 0.02, count: 16 },
  { id: 'activist', label: 'Activist', titles: ['Climate activist', 'Free-speech campaigner', 'Labour organizer', 'Civil-liberties advocate', 'Faith-based organizer'], themeCats: ['politics', 'culture', 'news'], fame: [8, 65], politicsBias: { engagement: 0.9, partisanship: 0.5 }, feeChance: 0.02, count: 16 },
  { id: 'religious', label: 'Religious figure', titles: ['Pastor', 'Rabbi', 'Imam', 'Monk', 'Theologian'], themeCats: ['religion', 'philosophy', 'relationships'], fame: [5, 60], politicsBias: { social: 0.3 }, feeChance: 0.02, count: 14 },
  { id: 'medical', label: 'Medical professional', titles: ['Cardiologist', 'Psychiatrist', 'ER physician', 'Sports medicine doctor', 'Nutritionist'], themeCats: ['health', 'fitness', 'science'], fame: [5, 65], politicsBias: { evidence: 0.5 }, feeChance: 0.03, count: 20 },
  { id: 'tech', label: 'Technology leader', titles: ['AI researcher', 'Chief technology officer', 'Robotics founder', 'Open-source maintainer', 'Chip designer'], themeCats: ['technology', 'science', 'business'], fame: [10, 80], politicsBias: { civilLiberties: 0.3, evidence: 0.4 }, feeChance: 0.02, count: 24 },
  { id: 'emerging', label: 'Emerging personality', titles: ['Viral storyteller', 'Local legend', 'Up-and-coming comic', 'Survivor', 'Inventor', 'Street chef'], themeCats: ['culture', 'selfdev', 'comedy', 'relationships'], fame: [1, 25], politicsBias: {}, feeChance: 0.0, count: 40 },
]

export const FIRST = ['Avery', 'Jordan', 'Morgan', 'Riley', 'Casey', 'Quinn', 'Dakota', 'Rowan', 'Sasha', 'Elena', 'Marcus', 'Priya', 'Tomas', 'Ingrid', 'Kofi', 'Mei', 'Rafael', 'Nadia', 'Owen', 'Lucia', 'Dmitri', 'Amara', 'Felix', 'Hana', 'Gideon', 'Ximena', 'Bram', 'Tariq', 'Odette', 'Rhys', 'Yusuf', 'Clara', 'Desmond', 'Ines', 'Malik', 'Freya', 'Hugo', 'Leilani', 'Silas', 'Wren', 'Anika', 'Callum', 'Delphine', 'Emeka', 'Greta', 'Haruto', 'Imogen', 'Jasper', 'Keziah', 'Lorenzo', 'Mila', 'Nikolai', 'Olamide', 'Paloma', 'Ravi', 'Saoirse', 'Thaddeus', 'Uma', 'Vikram', 'Wanjiru', 'Xavier', 'Yara', 'Zane', 'Beatrix', 'Cyrus', 'Dahlia', 'Ezra', 'Fatima', 'Gareth', 'Hollis', 'Isla', 'Joaquin', 'Kenji', 'Lena', 'Mateo', 'Noor', 'Oskar', 'Petra', 'Quentin', 'Rosalind']
export const LAST = ['Ashcombe', 'Bellweather', 'Castellanos', 'Driscoll', 'Eberhardt', 'Fairbanks', 'Galloway', 'Hargrove', 'Ibarra', 'Jansen', 'Kowalczyk', 'Lindqvist', 'Mbeki', 'Nakamura', 'Okonkwo', 'Pemberton', 'Quill', 'Rasmussen', 'Sandoval', 'Thackeray', 'Underhill', 'Valcourt', 'Whitlock', 'Yamada', 'Zielinski', 'Abernathy', 'Bramwell', 'Cardenas', 'Delacroix', 'Ellison', 'Farrow', 'Grimaldi', 'Holloway', 'Iwu', 'Jovanovic', 'Kaplan', 'Lachance', 'Moreau', 'Nyström', 'Oyelaran', 'Prescott', 'Ramanathan', 'Stavros', 'Tremblay', 'Usman', 'Vance', 'Wexley', 'Xu', 'Yilmaz', 'Zamora', 'Blackwood', 'Crane', 'Dunmore', 'Everhart', 'Fitzwilliam', 'Gaspard', 'Hawthorne', 'Kincaid', 'Larkspur', 'Montague', 'Northcott', 'Ostrander', 'Penhaligon', 'Redgrave', 'Sorensen', 'Tolliver', 'Voss', 'Winterbourne', 'Achebe', 'Bergstrom', 'Coutinho', 'Dempsey', 'Esposito', 'Fontaine', 'Gunnarsson', 'Halvorsen', 'Iyer', 'Jablonski', 'Kruger', 'Lowell']

const DEALBREAKERS = ['controversialGuests', 'lowQualityAudio', 'hostileHosts', 'partisanShows', 'smallShows']

export function randomPolitics(rng: Rng, bias: Partial<PoliticalVector>): PoliticalVector {
  const v = {} as PoliticalVector
  for (const a of POLITICAL_AXES) {
    // wide individual variance so no archetype behaves uniformly
    v[a] = clamp((bias[a] ?? 0) * 0.6 + rng.normal() * 0.45, -1, 1)
  }
  return v
}

export function themesFor(rng: Rng, cats: string[]): string[] {
  const pool = THEMES.filter((t) => cats.includes(t.categoryId))
  const extra = THEMES
  const out = new Set<string>()
  const n = rng.int(3, 5)
  while (out.size < n) out.add(rng.chance(0.8) && pool.length ? rng.pick(pool).id : rng.pick(extra).id)
  return [...out]
}

/** Generates the fictional guest world. Deterministic for a given seed. */
export function generateGuests(seed: number): Guest[] {
  const rng = new Rng(seed ^ 0x9e3779b9)
  const usedNames = new Set<string>([LEGEND.fictionalName])
  const guests: Guest[] = []
  let idx = 0
  for (const arch of GUEST_ARCHETYPES) {
    for (let i = 0; i < arch.count; i++) {
      let name = ''
      do name = `${rng.pick(FIRST)} ${rng.pick(LAST)}`
      while (usedNames.has(name))
      usedNames.add(name)
      // Fame skewed low: most guests are not famous.
      const f = Math.pow(rng.next(), 1.8)
      const fame = Math.round(arch.fame[0] + (arch.fame[1] - arch.fame[0]) * f)
      const controversy = Math.round(clamp(rng.normal() * 18 + 25 + (arch.id === 'activist' || arch.id === 'comedian' || arch.id === 'influencer' ? 15 : 0), 0, 100))
      const politics = randomPolitics(rng, arch.politicsBias)
      const fee = rng.chance(arch.feeChance) ? Math.round((fame * fame * 2 + rng.int(0, 2000)) / 50) * 50 : 0
      const sens = rng.chance(0.5) ? [rng.pick(THEMES).id] : []
      const dealbreakers = DEALBREAKERS.filter(() => rng.chance(0.18))
      guests.push({
        id: `g${idx++}`,
        name,
        category: arch.id,
        title: rng.pick(arch.titles),
        bio: '',
        fame,
        influence: Math.round(clamp(fame * 0.7 + rng.normal() * 12 + 10, 0, 100)),
        expertise: Math.round(clamp(rng.normal() * 15 + 60, 10, 100)),
        charisma: Math.round(clamp(rng.normal() * 18 + 55, 5, 100)),
        interviewAbility: Math.round(clamp(rng.normal() * 18 + 55, 5, 100)),
        politics,
        controversy,
        professionalReputation: Math.round(clamp(rng.normal() * 15 + 62 - controversy * 0.2, 5, 100)),
        availability: clamp(0.85 - fame / 160 + rng.normal() * 0.1, 0.15, 0.95),
        appearanceCost: fee,
        interests: themesFor(rng, arch.themeCats),
        loyalty: rng.next(),
        riskTolerance: rng.next(),
        debateAppetite: clamp(rng.next() * 0.8 + (politics.openness > 0.3 ? 0.2 : 0), 0, 1),
        prefersFriendly: rng.next(),
        sensitiveTopics: sens,
        connections: [],
        agentId: fame > 55 ? `agent${rng.int(0, 11)}` : null,
        isLegendCircle: false,
        lastAppearanceWeek: null,
        timesOnPlayerShow: 0,
        dealbreakers,
        isReal: false,
      })
    }
  }
  // Legend (fictional stand-in by default; see licensing.ts)
  const legend: Guest = {
    id: 'legend',
    name: LEGEND.fictionalName,
    category: 'podcaster',
    title: LEGEND.fictionalTitle,
    bio: LEGEND.fictionalBio,
    fame: 99,
    influence: 97,
    expertise: 70,
    charisma: 92,
    interviewAbility: 95,
    politics: randomPolitics(new Rng(seed ^ 0x1234), { civilLiberties: 0.4, openness: 0.6, establishment: -0.3, partisanship: -0.5 }),
    controversy: 55,
    professionalReputation: 80,
    availability: 0.25,
    appearanceCost: 0,
    interests: ['martial-arts', 'comedy-politics', 'standup', 'psychedelics', 'hunting-outdoors', 'aliens-uap', 'free-speech', 'combat-sports', 'consciousness', 'ancient-history'],
    loyalty: 0.8,
    riskTolerance: 0.75,
    debateAppetite: 0.75,
    prefersFriendly: 0.6,
    sensitiveTopics: [],
    connections: [],
    agentId: null,
    isLegendCircle: false,
    lastAppearanceWeek: null,
    timesOnPlayerShow: 0,
    dealbreakers: ['hostileHosts', 'lowQualityAudio'],
    isReal: false,
  }
  guests.push(legend)

  // Relationship graph: clusters by archetype plus cross-links
  const byCat: Record<string, Guest[]> = {}
  for (const g of guests) (byCat[g.category] ??= []).push(g)
  const link = (a: Guest, b: Guest) => {
    if (a.id === b.id) return
    if (!a.connections.includes(b.id)) a.connections.push(b.id)
    if (!b.connections.includes(a.id)) b.connections.push(a.id)
  }
  for (const g of guests) {
    if (g.id === 'legend') continue
    const same = byCat[g.category]
    const n = 1 + Math.floor(g.fame / 25) + rng.int(0, 2)
    for (let i = 0; i < n; i++) link(g, rng.pick(same))
    if (rng.chance(0.5)) link(g, rng.pick(guests.filter((x) => x.id !== 'legend')))
  }
  // Legend's inner circle: multiple archetypes => multiple paths (comedy, fighting, science, outdoors, podcasting, music)
  const circleCats = ['comedian', 'comedian', 'athlete', 'athlete', 'scientist', 'podcaster', 'musician', 'author', 'medical', 'tech']
  for (const c of circleCats) {
    const candidates = (byCat[c] ?? []).filter((x) => !x.isLegendCircle && x.fame >= 30).sort((a, b) => b.fame - a.fame)
    const pick = candidates[rng.int(0, Math.min(4, candidates.length - 1))]
    if (!pick) continue
    pick.isLegendCircle = true
    link(pick, legend)
    // second-degree connections so mid-tier guests can lead to the circle
    for (let i = 0; i < 3; i++) link(pick, rng.pick(guests.filter((x) => x.fame < 40 && x.id !== 'legend')))
  }
  for (const g of guests) g.bio = bioFor(g)
  return guests
}

export function bioFor(g: Guest): string {
  if (g.id === 'legend') return g.bio
  const fameWord = g.fame > 75 ? 'household name' : g.fame > 50 ? 'well-known' : g.fame > 25 ? 'respected' : 'up-and-coming'
  const t = g.interests.slice(0, 2).map((id) => THEMES.find((x) => x.id === id)?.name.toLowerCase()).filter(Boolean).join(' and ')
  return `A ${fameWord} ${g.title.toLowerCase()} who talks about ${t}. Fictional character.`
}
