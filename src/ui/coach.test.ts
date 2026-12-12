import { describe, expect, it } from 'vitest'
import { applyMut } from '../engine/engine'
import { newGame, randomPlayerInput } from '../engine/systems/newGame'
import { coachDefaultHidden, coachSteps } from './coach'

const fresh = (seed = 5) => { const b = randomPlayerInput(seed); return newGame({ seed, difficulty: 'normal', player: b.player, podcast: b.podcast }) }
const pending = (g: ReturnType<typeof fresh>, v: Parameters<typeof coachSteps>[1] = []) => coachSteps(g, v).filter((s) => !s.done).map((s) => s.id)

describe('first-week guide', () => {
  it('starts with every step open on a new career', () => {
    const g = fresh()
    expect(pending(g)).toEqual(['goal', 'plan', 'book', 'solo', 'talk', 'publish', 'money', 'week', 'guest'])
    expect(coachDefaultHidden(g)).toBe(false)
  })

  it('Quick mode skips the planner and money steps', () => {
    const b = randomPlayerInput(6)
    const g = newGame({ seed: 6, difficulty: 'normal', playStyle: 'quick', player: b.player, podcast: b.podcast })
    expect(pending(g)).toEqual(['goal', 'book', 'solo', 'talk', 'publish', 'week', 'guest'])
  })

  it('ticks steps off from real play, not just clicks', () => {
    const g = fresh()
    const visited = ['objective', 'planner', 'finance'] as const
    expect(pending(g, [...visited])).toEqual(['book', 'solo', 'talk', 'publish', 'week', 'guest'])
    const r = applyMut(g, { type: 'startSolo', themes: g.player.interests.slice(0, 1) })
    expect(r.ok, r.message ?? '').toBe(true)
    expect(pending(g, [...visited])).not.toContain('solo')
    for (let i = 0; i < 12 && !g.activeInterview?.ended; i++) applyMut(g, { type: 'turn', action: { kind: 'question', category: 'friendly', text: 'hi' } })
    applyMut(g, { type: 'publish', options: { title: 't', editLevel: 'light', headlineStyle: 'descriptive', clips: 0, cutControversy: false } })
    expect(g.episodes).toHaveLength(1)
    applyMut(g, { type: 'advanceWeek' })
    expect(pending(g, [...visited])).toEqual(['book', 'guest'])
  })

  it('does not reappear on a save that is well under way', () => {
    const g = fresh()
    g.week = 30
    expect(coachDefaultHidden(g)).toBe(true)
  })

  it('never changes the game state', () => {
    const g = fresh()
    const before = JSON.stringify(g)
    coachSteps(g, ['planner'])
    expect(JSON.stringify(g)).toBe(before)
  })
})
