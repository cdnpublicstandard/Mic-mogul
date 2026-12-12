/**
 * Merge shard files from scripts/simulate.ts into one summary.
 * Usage: npx tsx scripts/merge-sims.ts <out.json> <shard1.json> [shard2.json ...]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { summarize, type CareerResult } from '../src/engine/sim/bot'
import { printSummary } from './sim-report'

const [out, ...files] = process.argv.slice(2)
const results: CareerResult[] = []
for (const f of files) results.push(...(JSON.parse(readFileSync(f, 'utf8')).results as CareerResult[]))
const summary = summarize(results)
writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), careers: results.length, shards: files.length, summary }, null, 1))
printSummary(summary)
