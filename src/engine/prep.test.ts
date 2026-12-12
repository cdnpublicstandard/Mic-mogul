import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { startInterview, takeTurn } from './systems/interview'
import { callbackAvailable, effectiveClips, hiddenStory, MAX_PACKS } from './systems/prep'
import { guestById } from './systems/util'
import type { GameState } from './types'

function fresh(seed = 31): GameState {
  const base = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
  s.player.energy = 100
  return s
}
function book(s: GameState, guestId: string, id = 'bp') {
  s.bookings.push({ id, guestId, week: s.week, feePaid: 0, agreedThemes: guestById(s, guestId)!.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false })
}

describe('interview prep packs', () => {
  it('cost energy, cannot repeat, and are capped per interview', () => {
    const s = fresh()
    const g = s.guests.find((x) => x.fame < 40 && x.id !== 'legend')!
    book(s, g.id)
    const e0 = s.player.energy
    expect(applyMut(s, { type: 'prepare', bookingId: 'bp', focus: 'facts' }).ok).toBe(true)
    expect(s.player.energy).toBeLessThan(e0)
    expect(applyMut(s, { type: 'prepare', bookingId: 'bp', focus: 'facts' }).ok).toBe(false)
    expect(applyMut(s, { type: 'prepare', bookingId: 'bp', focus: 'rapport' }).ok).toBe(true)
    expect(applyMut(s, { type: 'prepare', bookingId: 'bp', focus: 'opposition' }).ok).toBe(false)
    expect(s.bookings[0].prepPacks).toHaveLength(MAX_PACKS)
  })

  it('a pre-interview call starts the conversation with more trust', () => {
    const a = fresh(), b = fresh()
    const g = a.guests.find((x) => x.fame < 40 && x.id !== 'legend')!
    book(a, g.id); book(b, g.id)
    applyMut(b, { type: 'prepare', bookingId: 'bp', focus: 'rapport' })
    startInterview(a, 'bp'); startInterview(b, 'bp')
    expect(b.activeInterview!.trust).toBeGreaterThan(a.activeInterview!.trust)
  })

  it('a background dossier reveals a hint about the guest’s hidden story', () => {
    const s = fresh()
    const g = s.guests.find((x) => x.id !== 'legend' && hiddenStory(s, x.id))!
    book(s, g.id)
    applyMut(s, { type: 'prepare', bookingId: 'bp', focus: 'background' })
    expect(s.bookings[0].storyHint).toBeTruthy()
  })
})

describe('revelations, callbacks and clips', () => {
  it('asking the right question on the right topic at high trust triggers one revelation', () => {
    const s = fresh()
    const g = s.guests.find((x) => x.id !== 'legend' && x.fame < 50 && hiddenStory(s, x.id))!
    const story = hiddenStory(s, g.id)!
    book(s, g.id)
    startInterview(s, 'bp')
    const sess = s.activeInterview!
    sess.currentTheme = story.themeId
    sess.trust = 95
    const rng = new Rng(2)
    const t = takeTurn(s, { kind: 'question', category: story.category, text: 'q' }, rng)!
    expect(t.revelation).toBe(true)
    expect(t.clip).toBe(true)
    sess.trust = 95
    const t2 = takeTurn(s, { kind: 'question', category: story.category, text: 'q' }, rng)
    expect(t2?.revelation).toBeFalsy()
  })

  it('a wrong category never triggers the revelation', () => {
    const s = fresh()
    const g = s.guests.find((x) => x.id !== 'legend' && hiddenStory(s, x.id))!
    const story = hiddenStory(s, g.id)!
    book(s, g.id)
    startInterview(s, 'bp')
    s.activeInterview!.currentTheme = story.themeId
    s.activeInterview!.trust = 95
    const t = takeTurn(s, { kind: 'question', category: story.category === 'personal' ? 'technical' : 'personal', text: 'q' }, new Rng(3))!
    expect(t.revelation).toBeFalsy()
  })

  it('callbacks need an earlier strong answer and can be used once', () => {
    const s = fresh()
    const g = s.guests.find((x) => x.fame < 40 && x.id !== 'legend')!
    book(s, g.id)
    startInterview(s, 'bp')
    const sess = s.activeInterview!
    expect(callbackAvailable(sess)).toBe(false)
    sess.turns.push({ question: 'q', category: 'friendly', answer: 'a', deltas: { engagement: 10, information: 6 } }, { question: 'q', category: 'friendly', answer: 'a', deltas: {} })
    sess.round = 3
    expect(callbackAvailable(sess)).toBe(true)
    expect(takeTurn(s, { kind: 'callback' }, new Rng(1))).not.toBeNull()
    expect(callbackAvailable(sess)).toBe(false)
    expect(takeTurn(s, { kind: 'callback' }, new Rng(1))).toBeNull()
  })

  it('clips cut from real moments count fully; padding counts for little', () => {
    expect(effectiveClips(2, 3)).toBe(2)
    expect(effectiveClips(6, 2)).toBeCloseTo(3.2)
    expect(effectiveClips(0, 5)).toBe(0)
  })
})
