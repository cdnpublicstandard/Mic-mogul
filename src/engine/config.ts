import type { Difficulty } from './types'

/** Difficulty parameters. All values are configurable gameplay assumptions. */
export const DIFFICULTY: Record<Difficulty, { cash: number; hours: number; booking: number; costs: number; competitorGrowth: number; recovery: number; access: number }> = {
  beginner: { cash: 1.6, hours: 75, booking: 12, costs: 0.8, competitorGrowth: 0.7, recovery: 1.4, access: -6 },
  normal: { cash: 1.0, hours: 70, booking: 0, costs: 1.0, competitorGrowth: 1.0, recovery: 1.0, access: 0 },
  professional: { cash: 0.85, hours: 66, booking: -5, costs: 1.1, competitorGrowth: 1.15, recovery: 0.9, access: 7 },
  expert: { cash: 0.7, hours: 62, booking: -10, costs: 1.25, competitorGrowth: 1.3, recovery: 0.75, access: 10 },
  legendary: { cash: 0.5, hours: 58, booking: -16, costs: 1.4, competitorGrowth: 1.5, recovery: 0.6, access: 13 },
}

/** Hours of recording/production time each published episode consumes. */
export const HOURS_PER_EPISODE = 5
