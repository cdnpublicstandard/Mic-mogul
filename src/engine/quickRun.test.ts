import { describe, expect, it } from 'vitest'
import { QR_START_CASH, QR_TARGETS, canBook, canGuestSpot, challengeUrl, dailyHost, dailyTarget, has, legendGuest, runScore, runStars, unlockState, dailySeed, decodeChallenge, encodeChallenge, legendReady, newQuickRun, offers, quickApply, restoreRun, shareText, signed, summary, QR_WEEKS, type QRAction, type QuickRunState } from './quickRun'
import { ARCS } from './content/quickRunStories'
import { QR_EVENTS, QR_GEAR } from './content/quickRunExtras'
import { REAL_PEOPLE } from './content/realPeople'

/** Plays a whole run following the read-the-room hint and booking the biggest guest available. */
function play(seed: number, real: boolean, host: 'comic' | 'heart' | 'nerd' | 'firebrand' = 'heart', daily: string | null = null) {
  let s: QuickRunState = newQuickRun({ seed, real, host, daily })
  const actions: QRAction[] = []
  for (let i = 0; i < 400 && s.phase !== 'over'; i++) {
    let a: QRAction
    const buy = s.phase === 'pick' ? QR_GEAR.find((g) => !has(s, g.id) && (s.cash ?? 0) >= g.price) : undefined
    if (buy) a = { type: 'buy', id: buy.id }
    else if (s.phase === 'pick') {
      if (legendReady(s)) a = { type: 'callLegend' }
      else { const os = offers(s).map((g, index) => ({ g, index })).filter((x) => canBook(s, x.g)); a = { type: 'pick', index: os[os.length - 1]!.index } }
    } else if (s.phase === 'interview') a = s.interview!.bombshell ? { type: 'bombshell', choice: 'ride' } : { type: 'ask', move: s.interview!.readMove! }
    else if (s.phase === 'event') a = { type: 'event', choice: 1 }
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

describe('Quick Run v2: interviews with a shape', () => {
  it('a good answer offers a follow-up, a flop offers a way to steady it, and warmed-up guests drop a story hook', () => {
    let follow = 0, recover = 0, hooks = 0, stories = 0
    for (let seed = 1; seed <= 60; seed++) {
      let s = newQuickRun({ seed, real: seed % 2 === 0, host: 'heart' })
      for (let i = 0; i < 400 && s.phase !== 'over'; i++) {
        let a: QRAction
        if (s.phase === 'pick') a = legendReady(s) ? { type: 'callLegend' } : { type: 'pick', index: offers(s).findIndex((g) => canBook(s, g)) }
        else if (s.phase === 'interview') {
          const iv = s.interview!
          if (iv.bombshell) a = { type: 'bombshell', choice: 'check' }
          else {
            const last = iv.turns.at(-1)
            if (last?.mood === 'good' && !last.story && !iv.hookDropped) expect(iv.options).toContain('follow')
            if (last?.mood === 'bad' && !(iv.final && iv.q === 0)) expect(iv.options.some((o) => o === 'recover' || o === 'story')).toBe(true)
            if (iv.options.includes('follow')) follow++
            if (iv.options.includes('recover')) recover++
            const sp = iv.options.find((o) => o === 'story')
            a = { type: 'ask', move: sp ?? iv.readMove! }
          }
        } else if (s.phase === 'event') a = { type: 'event', choice: 0 }
        else a = { type: 'next' }
        const r = quickApply(s, a)
        expect(r.error).toBeNull()
        s = r.state
      }
      for (const e of s.episodes) { hooks += e.turns.filter((t) => t.hook).length; stories += e.turns.filter((t) => t.story).length }
    }
    expect(follow).toBeGreaterThan(20)
    expect(recover).toBeGreaterThan(5)
    expect(hooks).toBeGreaterThan(20)
    expect(stories).toBeGreaterThan(10)
  })

  it('real people never get a personality or invented story: only the neutral passion thread', () => {
    const arcText = new Set(ARCS.flatMap((a) => [a.hook, a.good, a.ok, a.bad]))
    for (let seed = 1; seed <= 40; seed++) {
      const s = newQuickRun({ seed, real: true, host: 'heart' })
      for (const w of s.schedule) for (const g of w) if (g.real) { expect(g.quirk).toBeUndefined(); expect(g.arc).toBe('passion') }
      const { s: done } = play(seed, true)
      for (const e of done.episodes) if (e.guest.real) for (const t of e.turns) for (const line of arcText) expect(t.reply).not.toContain(line)
    }
  })

  it('small guests pay off: hits with them bring referrals that need no listeners, and loyal fans', () => {
    let referrals = 0, loyal = 0
    for (let seed = 1; seed <= 40; seed++) {
      let s = newQuickRun({ seed, real: false, host: 'heart' })
      for (let i = 0; i < 400 && s.phase !== 'over'; i++) {
        let a: QRAction
        if (s.phase === 'pick') {
          if (s.bonus) { expect(canBook(s, s.bonus)).toBe(true); referrals++ }
          a = legendReady(s) ? { type: 'callLegend' } : { type: 'pick', index: s.bonus ? 3 : 0 }
        } else if (s.phase === 'interview') a = s.interview!.bombshell ? { type: 'bombshell', choice: 'check' } : { type: 'ask', move: s.interview!.options.find((o) => o === 'story' || o === 'follow') ?? s.interview!.readMove! }
        else if (s.phase === 'event') a = { type: 'event', choice: 0 }
        else a = { type: 'next' }
        s = quickApply(s, a).state
      }
      loyal += s.loyal / s.listeners
    }
    expect(referrals).toBeGreaterThan(40)
    expect(loyal / 40).toBeGreaterThan(0.2)
  })
})

describe('Quick Run v2: fair daily challenge and challenge links', () => {
  it('the daily fixes the host style, so everyone plays the same game', () => {
    const d = '2026-12-13'
    const a = newQuickRun({ seed: dailySeed(d), real: true, host: 'comic', daily: d })
    const b = newQuickRun({ seed: dailySeed(d), real: true, host: 'nerd', daily: d })
    expect(a.host).toBe(b.host)
    expect(a.host).toBe(dailyHost(d))
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
  it('challenge codes round-trip and reject junk', () => {
    const d = '2026-12-13'
    for (const c of [{ daily: d, seed: dailySeed(d), real: true, host: dailyHost(d), target: dailyTarget(d) }, { daily: null, seed: 123456789, real: false, host: 'firebrand' as const, target: 'broadcast' as const }, { daily: null, seed: 0xffffffff, real: true, host: 'comic' as const, target: 'songwriter' as const }]) {
      expect(decodeChallenge(encodeChallenge(c))).toEqual(c)
    }
    for (const bad of ['', '1.d.20261213.m', '2.d.20261340.m', '2.r.zzzzzzzz.m.c', '2.r.abc.x.c', '2.r.abc.m.q', '3.r.abc.m.c.x', '3.r.abc.m.c.12', '<script>', 'x'.repeat(100)]) expect(decodeChallenge(bad)).toBeNull()
    const s = newQuickRun({ seed: 99, real: true, host: 'nerd' })
    expect(challengeUrl('https://example.test/#old', s)).toBe(`https://example.test/#qr=${encodeChallenge({ daily: null, seed: 99, real: true, host: 'nerd', target: 'broadcast' })}`)
  })
  it('signed numbers never print "+-"', () => {
    expect(signed(-1234)).toBe('−1.2K')
    expect(signed(1234)).toBe('+1.2K')
    expect(signed(0)).toBe('+0')
    for (let seed = 1; seed <= 20; seed++) expect(shareText(play(seed, seed % 2 === 0).s, 'https://x.test/')).not.toMatch(/\+-|\+−/)
  })
})

describe('Quick Run v2: saved runs', () => {
  it('a damaged save is refused with a reason, never a crash', () => {
    const s = newQuickRun({ seed: 5, real: true, host: 'heart' })
    expect(restoreRun(JSON.parse(JSON.stringify(s))).run).toEqual(s)
    for (const broken of [null, 'x', 7, { ...s, week: 99 }, { ...s, listeners: -5 }, { ...s, phase: 'lol' }, { ...s, schedule: [] }, { ...s, host: 'nobody' }, { ...s, v: 99 }, { ...s, phase: 'interview', interview: null }]) {
      const r = restoreRun(broken)
      expect(r.run).toBeNull()
      expect(r.error).toBeTruthy()
    }
  })
  it('a v1 run in the middle of an interview upgrades and can be finished', () => {
    let s = newQuickRun({ seed: 8, real: true, host: 'heart' })
    s = quickApply(s, { type: 'pick', index: 0 }).state
    const v1 = JSON.parse(JSON.stringify(s))
    v1.v = 1
    for (const k of ['loyal', 'bonus', 'alumni']) delete v1[k]
    for (const k of ['cues', 'opener', 'topic', 'rapport', 'hookDropped', 'storyTold', 'headStart', 'headStartWhy']) delete v1.interview[k]
    for (const w of v1.schedule) for (const g of w) delete g.tier
    const r = restoreRun(v1)
    expect(r.error).toBeNull()
    let run = r.run!
    expect(run.v).toBe(3)
    for (let i = 0; i < 400 && run.phase !== 'over'; i++) {
      const a: QRAction = run.phase === 'pick' ? (legendReady(run) ? { type: 'callLegend' } : { type: 'pick', index: 0 }) : run.phase === 'interview' ? (run.interview!.bombshell ? { type: 'bombshell', choice: 'check' } : { type: 'ask', move: run.interview!.options[0]! }) : run.phase === 'event' ? { type: 'event', choice: 0 } : { type: 'next' }
      const x = quickApply(run, a)
      expect(x.error).toBeNull()
      run = x.state
    }
    expect(run.phase).toBe('over')
  })
})

describe('Quick Run v3: tension, unlocks, dream guest, guest spots, gear', () => {
  const findBold = (real: boolean) => {
    for (let seed = 1; seed < 400; seed++) {
      let s = newQuickRun({ seed, real, host: 'heart' })
      for (let i = 0; i < 40 && s.phase !== 'over'; i++) {
        if (s.phase === 'interview' && s.interview!.options.includes('bold')) return s
        const a: QRAction = s.phase === 'pick' ? { type: 'pick', index: offers(s).findIndex((g) => canBook(s, g)) } : s.phase === 'event' ? { type: 'event', choice: 0 } : s.phase === 'interview' ? (s.interview!.bombshell ? { type: 'bombshell', choice: 'check' } : { type: 'ask', move: s.interview!.readMove! }) : { type: 'next' }
        s = quickApply(s, a).state
      }
    }
    throw new Error('no bold question found')
  }

  it('the bold question either goes viral with a view count or ends the interview on the spot', () => {
    let good = 0, bad = 0
    for (let k = 0; k < 30; k++) {
      let s = findBold(k % 2 === 0)
      s = { ...s, seed: s.seed } // same state, try it
      const before = s.interview!.turns.length
      const r = quickApply(s, { type: 'ask', move: 'bold' })
      expect(r.error).toBeNull()
      const ep = r.state.interview ? null : r.state.episodes.at(-1)!
      const t = (r.state.interview?.turns ?? ep!.turns)[before]!
      if (t.mood === 'good') { good++; expect(t.clip).toBe(true); expect(t.views).toBeGreaterThan(0); expect(t.points).toBe(5) }
      else { bad++; expect(t.walkout).toBe(true); expect(r.state.phase).toBe('recap') }
      if (t.walkout && (ep!.guest.real)) expect(['Ha. I think that’s a good place to wrap it up.', 'Let’s leave it there for today. Thanks for having me.']).toContain(t.reply)
    }
    expect(good + bad).toBe(30)
  })

  it('one surprise event per run, and the embarrassing ones only ever happen to fictional guests', () => {
    const fictionalOnly = new Set(QR_EVENTS.filter((e) => e.fictionalOnly).map((e) => e.id))
    for (let seed = 1; seed <= 80; seed++) {
      let s = newQuickRun({ seed, real: true, host: 'comic' })
      let events = 0
      for (let i = 0; i < 400 && s.phase !== 'over'; i++) {
        if (s.phase === 'event') {
          events++
          const g = offers(s)[s.event!.index]!
          if (g.real || g.legend) expect(fictionalOnly.has(s.event!.id)).toBe(false)
        }
        const a: QRAction = s.phase === 'pick' ? (legendReady(s) ? { type: 'callLegend' } : { type: 'pick', index: offers(s).findIndex((g) => canBook(s, g)) }) : s.phase === 'event' ? { type: 'event', choice: (seed % 2) as 0 | 1 } : s.phase === 'interview' ? (s.interview!.bombshell ? { type: 'bombshell', choice: 'check' } : { type: 'ask', move: s.interview!.readMove! }) : { type: 'next' }
        const r = quickApply(s, a)
        expect(r.error).toBeNull()
        s = r.state
      }
      expect(events).toBeLessThanOrEqual(1)
    }
  })

  it('any of the ten dream guests can be the final interview, and they never show up as an ordinary booking', () => {
    for (const target of QR_TARGETS) {
      for (const real of [true, false]) {
        const s = newQuickRun({ seed: 7, real, host: 'heart', target })
        expect(s.target).toBe(target)
        const g = legendGuest(real, target)
        expect(g.legend).toBe(true)
        expect(g.fame).toBe(99)
        expect(s.schedule.flat().some((x) => x.id === g.id)).toBe(false)
        if (real) expect(g.real).toBe(true)
        else expect(g.real).toBe(false)
      }
    }
    expect(legendGuest(true, 'kitchen').name).toBe('Gordon Ramsay')
    expect(legendGuest(true).name).toBe('Joe Rogan')
    // on the daily you still pick your final guest, and the weekly guests are the same whoever you pick
    const d = newQuickRun({ seed: dailySeed('2026-12-14'), real: true, host: 'nerd', target: 'kitchen', daily: '2026-12-14' })
    const e = newQuickRun({ seed: dailySeed('2026-12-14'), real: true, host: 'nerd', target: 'cosmos', daily: '2026-12-14' })
    expect(d.target).toBe('kitchen')
    expect(d.schedule).toEqual(e.schedule)
    expect(newQuickRun({ seed: 1, real: true, host: 'nerd', daily: '2026-12-14' }).target).toBe(dailyTarget('2026-12-14'))
    expect(decodeChallenge(encodeChallenge({ daily: '2026-12-14', seed: dailySeed('2026-12-14'), real: true, host: dailyHost('2026-12-14'), target: 'kitchen' }))!.target).toBe('kitchen')
  })

  it('a guest spot grows the show, takes the week, and can’t be repeated straight away', () => {
    const s = newQuickRun({ seed: 3, real: true, host: 'heart' })
    expect(canGuestSpot(s)).toBe(true)
    const r = quickApply(s, { type: 'guestSpot' })
    expect(r.error).toBeNull()
    expect(r.state.listeners).toBeGreaterThan(s.listeners)
    expect(r.state.phase).toBe('recap')
    expect(r.state.recap!.spot!.show).toBeTruthy()
    const next = quickApply(r.state, { type: 'next' }).state
    expect(canGuestSpot(next)).toBe(false)
    expect(quickApply(next, { type: 'guestSpot' }).error).toBeTruthy()
    expect(summary(r.state).row).toBe('🎤')
  })

  it('gear costs money, is bought once, and the show earns money each week', () => {
    let s = newQuickRun({ seed: 4, real: false, host: 'heart' })
    expect(quickApply(s, { type: 'buy', id: 'camera' }).error).toMatch(/need/)
    s = { ...s, cash: 900 }
    const r = quickApply(s, { type: 'buy', id: 'mic' })
    expect(r.error).toBeNull()
    expect(r.state.cash).toBe(100)
    expect(r.state.gear).toEqual(['mic'])
    expect(quickApply({ ...r.state, cash: 5000 }, { type: 'buy', id: 'mic' }).error).toMatch(/already/)
    const played = play(11, true).s
    expect(played.episodes.length).toBeGreaterThan(0)
    expect((played.cash ?? 0) + QR_GEAR.filter((g) => played.gear?.includes(g.id)).reduce((a, g) => a + g.price, 0)).toBeGreaterThan(QR_START_CASH)
  })

  it('every finished run earns stars and a score; unlocks are cosmetic and ordered', () => {
    const { s } = play(21, true)
    expect(runStars(s)).toBeGreaterThanOrEqual(1)
    expect(Number.isFinite(runScore(s))).toBe(true)
    expect(summary(s).score).toBe(runScore(s))
    expect(unlockState(0).title.name).toBe('Rookie Host')
    expect(unlockState(0).mic).toBeNull()
    expect(unlockState(4).mic?.name).toBe('Silver mic')
    expect(unlockState(1000).next).toBeNull()
    expect(unlockState(1000).title.name).toBe('Mic Mogul')
  })

  it('a v2 save in the middle of an interview upgrades to v3 and can be finished', () => {
    const s = newQuickRun({ seed: 8, real: true, host: 'heart' })
    const v2 = JSON.parse(JSON.stringify(quickApply(s, { type: 'pick', index: 0 }).state))
    v2.v = 2
    for (const k of ['event', 'target', 'cash', 'gear', 'spots', 'lastSpot']) delete v2[k]
    if (v2.phase === 'event') return
    const up = restoreRun(v2)
    expect(up.error).toBeNull()
    expect(up.run!.v).toBe(3)
    expect(up.run!.target).toBe('broadcast')
    expect(up.run!.interview!.options).not.toContain('bold')
    let run = up.run!
    for (let i = 0; i < 6 && run.phase === 'interview'; i++) run = quickApply(run, run.interview!.bombshell ? { type: 'bombshell', choice: 'check' } : { type: 'ask', move: run.interview!.options[0]! }).state
    expect(run.phase).toBe('recap')
  })
})
