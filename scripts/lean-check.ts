/**
 * Head-to-head political-symmetry check: identical seeds, difficulties and backgrounds,
 * only the lean differs. Usage: npx tsx scripts/lean-check.ts [careersPerSide=40] [seedOffset=0]
 */
import { runCareer, ALL_BACKGROUNDS } from '../src/engine/sim/bot'
import { newGame, randomPlayerInput } from '../src/engine/systems/newGame'
import type { Difficulty } from '../src/engine/types'

const n = Number(process.argv[2] ?? 40)
const offset = Number(process.argv[3] ?? 0)
const pairs = { leftOnly: 0, rightOnly: 0 }
const diffs: Difficulty[] = ['beginner', 'normal', 'professional', 'expert']
const res = { leftLean: { win: 0, peak: 0 }, rightLean: { win: 0, peak: 0 } }
for (let i = 0; i < n; i++) {
  const won: Record<string, boolean> = {}
  const k = i + offset
  for (const s of ['leftLean', 'rightLean'] as const) {
    const r = runCareer(5000 + k, s, diffs[k % diffs.length], 1040, ALL_BACKGROUNDS[k % ALL_BACKGROUNDS.length]).result
    won[s] = r.status === 'won'
    if (won[s]) res[s].win++
    res[s].peak += r.peakListeners / n
  }
  if (won.leftLean && !won.rightLean) pairs.leftOnly++
  if (won.rightLean && !won.leftLean) pairs.rightOnly++
}
console.log(JSON.stringify({ ...res, pairs }))
// guest pool balance
const base = randomPlayerInput(1)
const g = newGame({ seed: 1, difficulty: 'normal', player: base.player, podcast: base.podcast })
const guests = g.guests.filter((x) => x.id !== 'legend')
const lean = (x: (typeof guests)[0]) => (x.politics.economic + x.politics.social) / 2
console.log('guests left/right/centre', guests.filter((x) => lean(x) < -0.2).length, guests.filter((x) => lean(x) > 0.2).length, guests.filter((x) => Math.abs(lean(x)) <= 0.2).length)
console.log('fame-weighted mean lean', (guests.reduce((s, x) => s + lean(x) * x.fame, 0) / guests.reduce((s, x) => s + x.fame, 0)).toFixed(3))
const circle = guests.filter((x) => x.isLegendCircle)
console.log('legend circle leans', circle.map((x) => lean(x).toFixed(2)).join(' '))
