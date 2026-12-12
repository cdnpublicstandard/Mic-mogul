/**
 * Batch career simulator for balancing.
 * Usage: npx tsx scripts/simulate.ts [careers=200] [maxWeeks=1040] [out=reports/sim-latest.json] [firstIndex=0]
 * Career i always uses seed 1000+i with strategy i%7, difficulty (i/7)%5 and background (i/35)%21, so a
 * large batch can be split into shards (firstIndex) and merged with scripts/merge-sims.ts.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { runCareer, STRATEGIES, summarize, ALL_BACKGROUNDS, type CareerResult } from '../src/engine/sim/bot'
import type { Difficulty } from '../src/engine/types'
import { printSummary } from './sim-report'

const n = Number(process.argv[2] ?? 200)
const maxWeeks = Number(process.argv[3] ?? 1040)
const out = process.argv[4] ?? 'reports/sim-latest.json'
const first = Number(process.argv[5] ?? 0)
const diffs: Difficulty[] = ['beginner', 'normal', 'professional', 'expert', 'legendary']
const results: CareerResult[] = []
const t0 = Date.now()
for (let k = 0; k < n; k++) {
  const i = first + k
  const seed = 1000 + i
  const strategy = STRATEGIES[i % STRATEGIES.length]
  const difficulty = diffs[Math.floor(i / STRATEGIES.length) % diffs.length]
  // one background per block of 35 careers (every strategy x difficulty pair once), so the
  // background is independent of strategy and difficulty. (i % 21 would tie each background
  // to a single strategy because 21 is a multiple of 7.)
  const bg = ALL_BACKGROUNDS[Math.floor(i / 35) % ALL_BACKGROUNDS.length]
  results.push(runCareer(seed, strategy, difficulty, maxWeeks, bg).result)
  if ((k + 1) % 50 === 0) console.error(`${k + 1}/${n} careers (${((Date.now() - t0) / 1000).toFixed(0)}s)`)
}
const summary = summarize(results)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), careers: n, firstIndex: first, maxWeeks, summary, results }, null, 1))
printSummary(summary)
console.log(`elapsed ${((Date.now() - t0) / 1000).toFixed(1)}s`)
