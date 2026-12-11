/**
 * Batch career simulator for balancing.
 * Usage: npx tsx scripts/simulate.ts [careers=200] [maxWeeks=1040] [out=reports/sim-latest.json]
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { runCareer, STRATEGIES, summarize, ALL_BACKGROUNDS, type CareerResult } from '../src/engine/sim/bot'
import type { Difficulty } from '../src/engine/types'

const n = Number(process.argv[2] ?? 200)
const maxWeeks = Number(process.argv[3] ?? 1040)
const out = process.argv[4] ?? 'reports/sim-latest.json'
const diffs: Difficulty[] = ['beginner', 'normal', 'professional', 'expert', 'legendary']
const results: CareerResult[] = []
const t0 = Date.now()
for (let i = 0; i < n; i++) {
  const seed = 1000 + i
  const strategy = STRATEGIES[i % STRATEGIES.length]
  const difficulty = diffs[Math.floor(i / STRATEGIES.length) % diffs.length]
  const bg = ALL_BACKGROUNDS[i % ALL_BACKGROUNDS.length]
  results.push(runCareer(seed, strategy, difficulty, maxWeeks, bg).result)
  if ((i + 1) % 50 === 0) console.error(`${i + 1}/${n} careers (${((Date.now() - t0) / 1000).toFixed(0)}s)`)
}
const summary = summarize(results)
mkdirSync('reports', { recursive: true })
writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), careers: n, maxWeeks, summary, results }, null, 1))
console.log(JSON.stringify(summary.overall, null, 1))
console.log('byStrategy', JSON.stringify(Object.fromEntries(Object.entries(summary.byStrategy).map(([k, v]) => [k, { win: v.victoryPct, lost: v.lossPct, bk: v.bankruptcyPct, peak: v.medianPeakListeners, winWk: v.medianWinWeek, q: v.avgQuality }])), null, 0))
console.log('byDifficulty', JSON.stringify(Object.fromEntries(Object.entries(summary.byDifficulty).map(([k, v]) => [k, { win: v.victoryPct, lost: v.lossPct, bk: v.bankruptcyPct, peak: v.medianPeakListeners }])), null, 0))
console.log(`elapsed ${((Date.now() - t0) / 1000).toFixed(1)}s`)
