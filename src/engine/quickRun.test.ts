import { describe, expect, it } from 'vitest'
import { canBook, dailySeed, legendReady, newQuickRun, offers, quickApply, shareText, summary, QR_WEEKS, type QRAction, type QuickRunState } from './quickRun'
import { REAL_PEOPLE } from './content/realPeople'

/** Plays a whole run following the read-the-room hint and booking the biggest guest available. */
function play(seed: number, real: boolean, host: 'comic' | 'heart' | 'nerd' | 'firebrand' = 'heart', daily: string | null = null) {
  let s: QuickRunState = newQuickRun({ seed, real, host, daily })
  const actions: QRAction[] = []
  for (let i = 0; i < 400 && s.phase !== 'over'; i++) {
    let a: QRAction
    if (s.phase === 'pick') {
      if (legendReady(s)) a = { type: 'callLegend' }
      else { const os = offers(s).map((g, index) => ({ g, index })).filter((x) => canBook(s, x.g)); a = { type: 'pick', index: os[os.length - 1]!.index } }
    } else if (s.phase === 'interview') a = s.interview!.bombshell ? { type: 'bombshell', choice: 'ride' } : { type: 'ask', move: s.interview!.readMove! }
    else a = { type: 'next' }
    const r = quickApply(s, a)
    expect(r.error).toBeNull()
    s = r.state
    actions.push(a)
  }
  return { s, actions }
}

describe('Quick Run', () => {
  it('is deterministic: same seed and choices give the same run', () => {
    const a = play(42, true), b = play(42, true)
    expect(JSON.stringify(a.s)).toBe(JSON.stringify(b.s))
  })

  it('always finishes within the season and is JSON-serializable', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { s } = play(seed, seed % 2 === 0)
      expect(s.phase).toBe('over')
      expect(s.week).toBeLessThanOrEqual(QR_WEEKS)
      expect(JSON.parse(JSON.stringify(s))).toEqual(s)
    }
  })

  it('a hint-following player usually lands the Legend', () => {
    let landed = 0
    for (let seed = 1; seed <= 60; seed++) if (play(seed, true).s.result?.landed) landed++
    expect(landed / 60).toBeGreaterThan(0.5)
  })

  it('daily challenge: everyone gets the same weeks and offers', () => {
    const seed = dailySeed('2026-12-13')
    const a = newQuickRun({ seed, real: true, host: 'comic', daily: '2026-12-13' })
    const b = newQuickRun({ seed, real: true, host: 'nerd', daily: '2026-12-13' })
    expect(a.schedule).toEqual(b.schedule)
    expect(dailySeed('2026-12-14')).not.toBe(seed)
  })

  it('real people never get bombshells, and fictional-only runs have no real people', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const { s } = play(seed, true)
      for (const e of s.episodes) if (e.guest.real) expect(e.turns.some((t) => t.bombshell)).toBe(false)
      for (const week of s.schedule) for (const g of week) if (g.real) expect(g.drama).toBe(0)
      const f = newQuickRun({ seed, real: false, host: 'heart' })
      const names = new Set(REAL_PEOPLE.map((p) => p.name))
      for (const week of f.schedule) for (const g of week) { expect(g.real).toBe(false); expect(names.has(g.name)).toBe(false) }
    }
  })

  it('refuses a booking you cannot afford in listeners, and actions out of phase', () => {
    const s = newQuickRun({ seed: 7, real: true, host: 'heart' })
    const big = offers(s).findIndex((g) => !canBook(s, g))
    if (big >= 0) expect(quickApply(s, { type: 'pick', index: big }).error).toMatch(/listeners/)
    expect(quickApply(s, { type: 'next' }).error).toBeTruthy()
    expect(quickApply(s, { type: 'callLegend' }).error).toBeTruthy()
  })

  it('share text names the result but never quotes a guest', () => {
    const { s } = play(3, true)
    const text = shareText(s, 'https://example.test/')
    expect(text).toContain(summary(s).record)
    expect(text).toMatch(/Simulated/)
    for (const e of s.episodes) for (const t of e.turns) expect(text).not.toContain(t.reply)
  })
})
