import type { PoliticalVector } from '../types'
import { POLITICAL_AXES } from '../types'

export interface SegmentTemplate {
  id: string
  name: string
  population: number // simulated people (not a real-world statistic)
  ageBand: string
  region: string
  affinity: Record<string, number>
  politics: Partial<PoliticalVector>
  sensitivity: number
  income: number
  platform: string
}

export function vec(p: Partial<PoliticalVector> = {}): PoliticalVector {
  const v = {} as PoliticalVector
  for (const a of POLITICAL_AXES) v[a] = p[a] ?? 0
  return v
}

// 20 simulated audience segments. Populations are gameplay values only.
export const SEGMENT_TEMPLATES: SegmentTemplate[] = [
  { id: 'young-urban-progressive', name: 'Young urban progressives', population: 2_400_000, ageBand: '18-29', region: 'North America', affinity: { culture: 0.9, comedy: 0.7, politics: 0.6, relationships: 0.7, entertainment: 0.7 }, politics: { economic: -0.5, social: -0.6, cultural: -0.5, engagement: 0.5 }, sensitivity: 0.75, income: 0.4, platform: 'shorts' },
  { id: 'young-men-fitness', name: 'Young men into fitness & self-improvement', population: 2_600_000, ageBand: '18-29', region: 'North America', affinity: { fitness: 1, selfdev: 0.9, sports: 0.7, comedy: 0.6, health: 0.6 }, politics: { social: 0.2, establishment: -0.4, populism: 0.3 }, sensitivity: 0.2, income: 0.45, platform: 'video' },
  { id: 'suburban-parents', name: 'Suburban parents', population: 3_000_000, ageBand: '30-49', region: 'North America', affinity: { relationships: 0.8, health: 0.7, truecrime: 0.8, education: 0.6, news: 0.5 }, politics: { social: 0.1 }, sensitivity: 0.6, income: 0.6, platform: 'podapps' },
  { id: 'rural-traditional', name: 'Rural traditionalists', population: 1_900_000, ageBand: '40-64', region: 'North America', affinity: { politics: 0.7, religion: 0.7, history: 0.6, fitness: 0.4, news: 0.6 }, politics: { economic: 0.4, social: 0.6, cultural: 0.5, institutionalTrust: -0.3, establishment: -0.3, populism: 0.4 }, sensitivity: 0.45, income: 0.4, platform: 'video' },
  { id: 'tech-professionals', name: 'Tech professionals', population: 1_800_000, ageBand: '25-44', region: 'Global', affinity: { technology: 1, business: 0.8, science: 0.7, investing: 0.7, philosophy: 0.5 }, politics: { economic: 0.1, social: -0.3, civilLiberties: 0.4, evidence: 0.5 }, sensitivity: 0.4, income: 0.85, platform: 'podapps' },
  { id: 'finance-bros', name: 'Retail investors', population: 1_400_000, ageBand: '25-44', region: 'Global', affinity: { investing: 1, business: 0.8, economics: 0.8, technology: 0.5 }, politics: { economic: 0.6, establishment: -0.1 }, sensitivity: 0.25, income: 0.8, platform: 'video' },
  { id: 'academics-curious', name: 'Intellectually curious graduates', population: 1_700_000, ageBand: '25-54', region: 'Global', affinity: { science: 0.9, history: 0.9, philosophy: 0.9, education: 0.7, arts: 0.6 }, politics: { social: -0.2, evidence: 0.7, openness: 0.5, institutionalTrust: 0.3 }, sensitivity: 0.55, income: 0.7, platform: 'podapps' },
  { id: 'news-junkies-left', name: 'Left-leaning news junkies', population: 1_600_000, ageBand: '35-64', region: 'North America', affinity: { news: 1, politics: 1, economics: 0.5 }, politics: { economic: -0.4, social: -0.5, institutionalTrust: 0.3, establishment: 0.2, engagement: 0.9, partisanship: 0.6 }, sensitivity: 0.6, income: 0.6, platform: 'podapps' },
  { id: 'news-junkies-right', name: 'Right-leaning news junkies', population: 1_600_000, ageBand: '35-64', region: 'North America', affinity: { news: 1, politics: 1, economics: 0.5 }, politics: { economic: 0.5, social: 0.5, institutionalTrust: -0.3, establishment: -0.2, engagement: 0.9, partisanship: 0.6 }, sensitivity: 0.4, income: 0.6, platform: 'video' },
  { id: 'independent-skeptics', name: 'Independent skeptics', population: 2_000_000, ageBand: '25-54', region: 'Global', affinity: { culture: 0.8, health: 0.6, science: 0.6, comedy: 0.6, politics: 0.5 }, politics: { institutionalTrust: -0.5, establishment: -0.6, civilLiberties: 0.6, openness: 0.4, partisanship: -0.4 }, sensitivity: 0.25, income: 0.5, platform: 'video' },
  { id: 'comedy-fans', name: 'Comedy fans', population: 2_800_000, ageBand: '18-39', region: 'Global', affinity: { comedy: 1, entertainment: 0.8, gaming: 0.4, culture: 0.5 }, politics: {}, sensitivity: 0.3, income: 0.45, platform: 'shorts' },
  { id: 'sports-fans', name: 'Sports fans', population: 3_200_000, ageBand: '18-54', region: 'Global', affinity: { sports: 1, fitness: 0.5, comedy: 0.5, entertainment: 0.4 }, politics: { social: 0.1 }, sensitivity: 0.35, income: 0.55, platform: 'video' },
  { id: 'true-crime-women', name: 'True crime devotees', population: 2_500_000, ageBand: '25-49', region: 'North America', affinity: { truecrime: 1, relationships: 0.6, news: 0.4, culture: 0.5 }, politics: { social: -0.1 }, sensitivity: 0.5, income: 0.55, platform: 'podapps' },
  { id: 'wellness-seekers', name: 'Wellness seekers', population: 2_100_000, ageBand: '25-54', region: 'Global', affinity: { health: 1, fitness: 0.7, religion: 0.6, selfdev: 0.8, relationships: 0.5 }, politics: { environment: 0.4, institutionalTrust: -0.2 }, sensitivity: 0.45, income: 0.65, platform: 'photo' },
  { id: 'faith-community', name: 'Faith communities', population: 1_500_000, ageBand: '30-64', region: 'Global', affinity: { religion: 1, relationships: 0.7, history: 0.5, philosophy: 0.5, selfdev: 0.5 }, politics: { social: 0.5, cultural: 0.3 }, sensitivity: 0.7, income: 0.5, platform: 'podapps' },
  { id: 'gamers', name: 'Gamers', population: 2_200_000, ageBand: '13-29', region: 'Global', affinity: { gaming: 1, technology: 0.6, comedy: 0.6, entertainment: 0.6 }, politics: { establishment: -0.2 }, sensitivity: 0.3, income: 0.35, platform: 'video' },
  { id: 'retirees', name: 'Retirees', population: 1_800_000, ageBand: '65+', region: 'North America', affinity: { history: 0.9, news: 0.8, politics: 0.6, investing: 0.5, health: 0.6 }, politics: { social: 0.2, institutionalTrust: 0.2, engagement: 0.6 }, sensitivity: 0.65, income: 0.6, platform: 'podapps' },
  { id: 'uk-europe', name: 'UK & European listeners', population: 2_300_000, ageBand: '18-54', region: 'Europe', affinity: { culture: 0.6, politics: 0.6, comedy: 0.6, history: 0.6, science: 0.5 }, politics: { economic: -0.2, internationalism: 0.4, environment: 0.4 }, sensitivity: 0.55, income: 0.6, platform: 'podapps' },
  { id: 'global-south', name: 'International emerging-market listeners', population: 2_700_000, ageBand: '18-39', region: 'Asia, Africa & Latin America', affinity: { business: 0.7, technology: 0.7, selfdev: 0.8, sports: 0.6, education: 0.6 }, politics: { internationalism: 0.3 }, sensitivity: 0.4, income: 0.25, platform: 'shorts' },
  { id: 'creatives', name: 'Creatives & artists', population: 1_200_000, ageBand: '18-44', region: 'Global', affinity: { arts: 1, entertainment: 0.7, philosophy: 0.6, culture: 0.6 }, politics: { social: -0.4, environment: 0.4 }, sensitivity: 0.6, income: 0.4, platform: 'photo' },
]

export function freshSegmentVector(p: Partial<PoliticalVector>): PoliticalVector {
  return vec(p)
}
