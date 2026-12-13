/**
 * Quick Run balance check: plays many seasons with simple bot policies and prints landing rates.
 * Usage: npx tsx scripts/qr-sim.ts [runs=400] [real=1]
 * Policies are crude stand-ins for players, used to compare strategies, not to predict people.
 */
import { canBook, canGuestSpot, has, legendReady, newQuickRun, offers, quickApply, type QRAction, type QROption, type QuickRunState } from '../src/engine/quickRun'
import { HOST_STYLES } from '../src/engine/content/quickRun'
import { QR_GEAR } from '../src/engine/content/quickRunExtras'
import { Rng } from '../src/engine/rng'

type Policy = 'random' | 'smallest-random' | 'cue-big' | 'small-smart' | 'smart'
const POLICIES: Policy[] = ['random', 'smallest-random', 'cue-big', 'small-smart', 'smart']

function choose(p: Policy, s: QuickRunState, rng: Rng): QRAction {
  if (s.phase === 'recap') return { type: 'next' }
  if (s.phase === 'event') return { type: 'event', choice: rng.chance(0.5) ? 0 : 1 }
  if (s.phase === 'pick') {
    if (legendReady(s) && p !== 'random') return { type: 'callLegend' }
    if (legendReady(s) && rng.chance(0.5)) return { type: 'callLegend' }
    if (p !== 'random' && p !== 'smallest-random') {
      const buy = QR_GEAR.find((g) => !has(s, g.id) && (s.cash ?? 0) >= g.price)
      if (buy) return { type: 'buy', id: buy.id }
    }
    if (p === 'smart' && canGuestSpot(s) && s.week >= 2 && s.week <= 6) return { type: 'guestSpot' }
    if (p === 'random' && canGuestSpot(s) && rng.chance(0.2)) return { type: 'guestSpot' }
    const os = offers(s).map((g, index) => ({ g, index })).filter((x) => canBook(s, x.g))
    const bonus = os.find((x) => x.g.tier === 3)
    const base = os.filter((x) => x.g.tier !== 3)
    if (p === 'random') return { type: 'pick', index: rng.pick(os).index }
    if (p === 'smallest-random') return { type: 'pick', index: base[0]!.index }
    if (p === 'cue-big') return { type: 'pick', index: base[base.length - 1]!.index }
    if (p === 'small-smart') return { type: 'pick', index: (bonus ?? base[0]!).index }
    const big = base[base.length - 1]!
    return { type: 'pick', index: (bonus && bonus.g.fame >= big.g.fame - 5 ? bonus : big).index }
  }
  const iv = s.interview!
  if (iv.bombshell) return { type: 'bombshell', choice: p === 'random' || p === 'smallest-random' ? (rng.chance(0.5) ? 'ride' : 'check') : iv.rapport >= 3 ? 'ride' : 'check' }
  if (p === 'random' || p === 'smallest-random') return { type: 'ask', move: rng.pick(iv.options) }
  if (p === 'cue-big') return { type: 'ask', move: iv.readMove! }
  const sp = iv.options.find((o) => o === 'story' || o === 'callback' || o === 'follow' || o === 'recover') as QROption | undefined
  return { type: 'ask', move: sp ?? iv.readMove! }
}

const runs = Number(process.argv[2] ?? 400)
const real = (process.argv[3] ?? '1') === '1'
for (const p of POLICIES) {
  let landed = 0, weeks: number[] = [], listeners = 0, loyal = 0, stories = 0, bonus = 0, finals = 0
  for (let i = 0; i < runs; i++) {
    const host = HOST_STYLES[i % 4]!.id
    let s = newQuickRun({ seed: 1000 + i, real, host })
    const rng = new Rng(77 + i)
    for (let k = 0; k < 500 && s.phase !== 'over'; k++) {
      const a = choose(p, s, rng)
      if (a.type === 'pick' && offers(s)[a.index]?.tier === 3) bonus++
      const r = quickApply(s, a)
      if (r.error) throw new Error(`${p} seed ${i}: ${r.error} ${JSON.stringify(a)}`)
      s = r.state
    }
    if (s.result?.landed) { landed++; weeks.push(s.result.week!) }
    listeners += s.listeners; loyal += s.loyal
    stories += s.episodes.filter((e) => e.story).length
    finals += s.episodes.filter((e) => e.final).length
  }
  weeks.sort((a, b) => a - b)
  console.log(`${p.padEnd(16)} landed ${(landed / runs * 100).toFixed(1).padStart(5)}%  median wk ${weeks[weeks.length >> 1] ?? '-'}  avg listeners ${Math.round(listeners / runs / 1000)}K  loyal ${Math.round(loyal / runs / 1000)}K  stories/run ${(stories / runs).toFixed(2)}  bonus picks/run ${(bonus / runs).toFixed(2)}  final tries/run ${(finals / runs).toFixed(2)}`)
}
