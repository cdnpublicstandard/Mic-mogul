import { Rng, clamp } from '../rng'
import type { Competitor, PoliticalVector } from '../types'
import { POLITICAL_AXES } from '../types'
import { CATEGORIES } from './categories'
import { LEGEND } from '../licensing'

const SHOW_A = ['The', 'Deep', 'Late', 'Open', 'Hidden', 'Unfiltered', 'Morning', 'Midnight', 'Long', 'Honest', 'Weekly', 'Inside', 'Loud', 'Quiet', 'Bright', 'Rogue', 'Sharp', 'Curious', 'Wild', 'Plain']
const SHOW_B = ['Signal', 'Table', 'Hour', 'Room', 'Desk', 'Circuit', 'Frequency', 'Lounge', 'Report', 'Session', 'Machine', 'Bunker', 'Campfire', 'Garage', 'Parlor', 'Dispatch', 'Huddle', 'Static', 'Wavelength', 'Ledger']
const HOSTS_F = ['Dana', 'Lou', 'Kit', 'Sam', 'Mo', 'Jess', 'Teddy', 'Bea', 'Ash', 'Nico', 'Remy', 'Gus', 'Vic', 'Lou', 'Fran', 'Hal', 'Ivy', 'Kai', 'Pat', 'Tess']
const HOSTS_L = ['Mercer', 'Okafor', 'Brandt', 'Calder', 'Ruiz', 'Hale', 'Sato', 'Pruitt', 'Lund', 'Varga', 'Desai', 'Byrne', 'Kole', 'Marsh', 'Novak', 'Reyes', 'Stone', 'Tate', 'Wolfe', 'Yates']
const STRATS: Competitor['strategy'][] = ['bigGuests', 'quality', 'controversy', 'niche', 'volume', 'network']

/** 100 fictional simulated competitors (the Legend's show included). Listener counts are gameplay values. */
export function generateCompetitors(seed: number, count = 100): Competitor[] {
  const rng = new Rng(seed ^ 0x51ed27)
  const used = new Set<string>([LEGEND.fictionalShow])
  const out: Competitor[] = []
  out.push({
    id: 'c-legend', name: LEGEND.fictionalShow, host: LEGEND.fictionalName, categoryId: 'comedy',
    listeners: 11_000_000, trend: 0.001, quality: 92, cash: 50_000_000, strategy: 'bigGuests',
    politics: pol(rng, { civilLiberties: 0.4, openness: 0.6 }), aggression: 0.1, status: 'active', staff: 20,
    isLegendShow: true, dataKind: 'simulated', recentGuests: [],
  })
  for (let i = 1; i < count; i++) {
    let name = ''
    do name = rng.chance(0.4) ? `${rng.pick(SHOW_A)} ${rng.pick(SHOW_B)}` : `${rng.pick(SHOW_A)} ${rng.pick(SHOW_B)} with ${rng.pick(HOSTS_F)}`
    while (used.has(name))
    used.add(name)
    // Power-law listener distribution: a few giants, a long tail
    const listeners = Math.round(6_000_000 * Math.pow(rng.next(), 4.5) + 20_000 + rng.int(0, 40_000))
    out.push({
      id: `c${i}`, name, host: `${rng.pick(HOSTS_F)} ${rng.pick(HOSTS_L)}`, categoryId: rng.pick(CATEGORIES).id,
      listeners, trend: rng.normal() * 0.004, quality: Math.round(clamp(30 + Math.log10(listeners) * 9 + rng.normal() * 8, 10, 98)),
      cash: Math.round(listeners * rng.range(0.5, 3)), strategy: rng.pick(STRATS), politics: pol(rng, {}),
      aggression: rng.next(), status: 'active', staff: Math.max(1, Math.round(Math.log10(listeners) * 2 - 6)),
      isLegendShow: false, dataKind: 'simulated', recentGuests: [],
    })
  }
  return out
}

function pol(rng: Rng, bias: Partial<PoliticalVector>): PoliticalVector {
  const v = {} as PoliticalVector
  for (const a of POLITICAL_AXES) v[a] = clamp((bias[a] ?? 0) + rng.normal() * 0.35, -1, 1)
  return v
}
