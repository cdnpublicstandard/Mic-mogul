import type { summarize } from '../src/engine/sim/bot'

export function printSummary(summary: ReturnType<typeof summarize>): void {
  console.log(JSON.stringify(summary.overall, null, 1))
  console.log('byStrategy', JSON.stringify(Object.fromEntries(Object.entries(summary.byStrategy).map(([k, v]) => [k, { n: v.n, win: v.victoryPct, lost: v.lossPct, bk: v.bankruptcyPct, peak: v.medianPeakListeners, winWk: v.medianWinWeek, q: v.avgQuality }])), null, 0))
  console.log('byDifficulty', JSON.stringify(Object.fromEntries(Object.entries(summary.byDifficulty).map(([k, v]) => [k, { n: v.n, win: v.victoryPct, lost: v.lossPct, bk: v.bankruptcyPct, peak: v.medianPeakListeners, winWk: v.medianWinWeek }])), null, 0))
  console.log('byBackground', JSON.stringify(Object.fromEntries(Object.entries(summary.byBackground).map(([k, v]) => [k, v.victoryPct])), null, 0))
}
