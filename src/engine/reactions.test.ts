import { describe, expect, it } from 'vitest'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { NEUTRAL } from './content/reactions'
import { episodeHighlight } from './systems/episodes'
import type { GameState, InterviewTurn } from './types'

const fresh = (seed = 33): GameState => { const b = randomPlayerInput(seed); return newGame({ seed, difficulty: 'normal', player: b.player, podcast: b.podcast }) }
function record(g: GameState, guestId: string, n = 12) {
  g.bookings.push({ id: 'bx', guestId, week: g.week, feePaid: 0, agreedThemes: g.guests.find((x) => x.id === guestId)!.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false })
  const r = applyMut(g, { type: 'startInterview', bookingId: 'bx' })
  expect(r.ok, r.message ?? '').toBe(true)
  const cats = ['friendly', 'personal', 'humorous', 'challenging', 'emotional', 'evidence'] as const
  for (let i = 0; i < n && !g.activeInterview!.ended; i++) applyMut(g, { type: 'turn', action: { kind: 'question', category: cats[i % cats.length], text: 'q' } })
  return g.activeInterview!
}

describe('livelier interviews (text only)', () => {
  it('varies reactions and tags every guest turn with a mood', () => {
    const g = fresh()
    const s = record(g, g.guests.find((x) => x.fame < 30 && !x.isReal && x.id !== 'legend')!.id)
    expect(s.turns.every((t) => t.mood)).toBe(true)
    expect(new Set(s.turns.map((t) => t.answer)).size).toBeGreaterThan(s.turns.length / 2)
  })

  it('never puts persona lines or invented quotes in a protected guest’s mouth', () => {
    const g = fresh()
    const guest = g.guests.find((x) => x.fame < 30 && x.id !== 'legend')!
    guest.isReal = true
    const s = record(g, guest.id)
    const neutral = new Set(Object.values(NEUTRAL).flat())
    for (const t of s.turns) {
      expect(t.quote).toBeUndefined()
      if (!t.revelation) expect(neutral.has(t.answer.replace(/ \S+ takes off their headphones.*$/, ''))).toBe(true)
    }
  })

  it('picks a revelation, then the best quote, as the episode highlight', () => {
    const mk = (p: Partial<InterviewTurn>): InterviewTurn => ({ question: 'q', category: 'friendly', answer: 'a', deltas: {}, ...p })
    expect(episodeHighlight([mk({ quote: 'x', clip: true, deltas: { viral: 9 } }), mk({ revelation: true, answer: 'story' })])).toEqual({ kind: 'revelation', text: 'story' })
    expect(episodeHighlight([mk({ quote: 'low', deltas: { viral: 1 } }), mk({ quote: 'high', deltas: { viral: 8 } })])).toEqual({ kind: 'quote', text: 'high' })
    expect(episodeHighlight([mk({})])).toBeUndefined()
  })
})
