import type { CareerStageState, GameState } from '../types'
import { addRep, log, newId } from './util'

/**
 * 2.0 Phase 10: career stages (spec §25). Reaching a stage unlocks opportunities; stages are
 * never victory requirements. The stage is the highest reached; a show that shrinks keeps it.
 */
export interface StageDef { id: string; name: string; min: number; icon: string; unlocks: string[] }

export const STAGES: StageDef[] = [
  { id: 'unknown', name: 'Unknown creator', min: 0, icon: '🌱', unlocks: ['Record, book small guests, learn the ropes.'] },
  { id: 'emerging', name: 'Emerging creator', min: 1_000, icon: '📈', unlocks: ['Industry conferences', 'Simulate several weeks at once', 'Staff can take routine work off your hands'] },
  { id: 'established', name: 'Established creator', min: 10_000, icon: '🎧', unlocks: ['Business ventures: video and research', 'Charity events', 'Panel episodes with two guests'] },
  { id: 'major', name: 'Major broadcaster', min: 100_000, icon: '📡', unlocks: ['Live debates in front of an audience', 'Award nominations', 'Ventures: events, publishing, ad sales'] },
  { id: 'powerhouse', name: 'Media powerhouse', min: 500_000, icon: '🏢', unlocks: ['Ventures: international studio and documentaries', 'Offers from major media companies', 'Outside investors'] },
  { id: 'leader', name: 'Industry leader', min: 2_000_000, icon: '👑', unlocks: ['Everything is open: the industry now watches what you do.'] },
]

export function emptyCareer(listeners = 0): CareerStageState {
  const stage = stageFor(listeners)
  return { stage, reached: STAGES.map((_, i) => (i <= stage ? 0 : null)), celebrate: null }
}

export function stageFor(listeners: number): number {
  let i = 0
  for (let k = 0; k < STAGES.length; k++) if (listeners >= STAGES[k].min) i = k
  return i
}

/** Current stage (highest reached). */
export function careerStage(state: GameState): number {
  return state.career?.stage ?? stageFor(state.audience.totalListeners)
}

export function stageUnlocked(state: GameState, stage: number): boolean {
  return careerStage(state) >= stage
}

export function weeklyStages(state: GameState): void {
  const c = state.career
  const now = stageFor(state.audience.totalListeners)
  if (now <= c.stage) return
  for (let i = c.stage + 1; i <= now; i++) c.reached[i] = state.week
  c.stage = now
  c.celebrate = now
  const st = STAGES[now]
  log(state, 'good', `${st.icon} New career stage: ${st.name}. Unlocked: ${st.unlocks.join('; ')}.`)
  state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${state.podcast.name} is now a ${st.name.toLowerCase()}`, body: 'Industry watchers take note. (Fictional.)', kind: 'player' })
  addRep(state, 'podcastIndustry', 2)
}
