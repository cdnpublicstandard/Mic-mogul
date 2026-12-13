import { realPersonBlocked, defaultGate, type RealContentGate } from './licensing'
import { GUEST_ARCHETYPES } from './content/guests'

/**
 * 2.0 Phase 6: research database for real public figures.
 *
 * Rules (see docs/RESEARCH_DATABASE.md):
 * - Every fact must name a public source (https URL), when it was retrieved and the licence
 *   under which it may be used. Unsourced facts are rejected, never guessed.
 * - Only neutral, public, professional fields are allowed. Allegations, health, family,
 *   religion, sexuality, private beliefs, political views, addresses and quotations are refused
 *   outright, whatever their source.
 * - Nothing here is padded: the shipped database is empty until profiles are researched and
 *   verified, and the coverage report says so.
 * - A profile becomes a playable guest only through the licensing gate (realPersonBlocked).
 * - Imported files are untrusted data: text is cleaned and capped; nothing in them is executed.
 */

export const RESEARCH_FORMAT = 'mic-mogul-research'
export const RESEARCH_VERSION = 1
export const MAX_PROFILES = 2000
export const MAX_FACTS = 30

export type ResearchField = 'occupation' | 'knownFor' | 'notableWork' | 'field' | 'countryOfActivity' | 'activeSince' | 'officialWebsite' | 'publicRole'

export const ALLOWED_FIELDS: ResearchField[] = ['occupation', 'knownFor', 'notableWork', 'field', 'countryOfActivity', 'activeSince', 'officialWebsite', 'publicRole']

/** Fields that are refused whatever the source. */
export const FORBIDDEN_FIELDS = ['allegation', 'allegations', 'scandal', 'controversy', 'health', 'medical', 'diagnosis', 'family', 'children', 'spouse', 'relationship', 'religion', 'faith', 'sexuality', 'orientation', 'belief', 'beliefs', 'politics', 'political', 'opinion', 'quote', 'quotes', 'address', 'phone', 'email', 'criminal', 'arrest', 'netWorth', 'salary', 'privateLife']

export interface ResearchSource { url: string; publisher: string; retrievedAt: string; licence: string }
export interface ResearchFact { field: ResearchField; value: string; source: ResearchSource }
export interface ResearchProfile {
  id: string
  name: string
  /** One of the guest archetype ids (content/guests.ts). */
  category: string
  facts: ResearchFact[]
  verifiedBy?: string
  verifiedOn?: string
}
export interface ResearchDb { format: typeof RESEARCH_FORMAT; version: number; name: string; profiles: ResearchProfile[] }

export interface ResearchCheck {
  profiles: ResearchProfile[]
  rejected: { name: string; reason: string }[]
  droppedFacts: number
  error?: string
}

const clean = (s: unknown, max: number): string =>
  // eslint-disable-next-line no-control-regex
  typeof s === 'string' ? s.replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f​-‏‪-‮]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''

function httpsUrl(u: unknown): string | null {
  if (typeof u !== 'string' || u.length > 500) return null
  try {
    const x = new URL(u)
    return x.protocol === 'https:' && !x.username && !x.password ? x.toString() : null
  } catch { return null }
}

const isoDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) && !Number.isNaN(Date.parse(d))

/** Validate an untrusted research file. Only sourced, allowed facts survive. */
export function checkResearch(raw: unknown): ResearchCheck {
  const out: ResearchCheck = { profiles: [], rejected: [], droppedFacts: 0 }
  let data: unknown = raw
  if (typeof raw === 'string') {
    if (raw.length > 5_000_000) return { ...out, error: 'File is larger than 5 MB.' }
    try { data = JSON.parse(raw) } catch { return { ...out, error: 'Not valid JSON.' } }
  }
  const d = data as Partial<ResearchDb> | null
  if (!d || d.format !== RESEARCH_FORMAT || d.version !== RESEARCH_VERSION || !Array.isArray(d.profiles)) return { ...out, error: `Not a ${RESEARCH_FORMAT} version ${RESEARCH_VERSION} file.` }
  const cats = new Set(GUEST_ARCHETYPES.map((a) => a.id))
  const seen = new Set<string>()
  for (const p of d.profiles.slice(0, MAX_PROFILES) as unknown[]) {
    const pr = (p ?? {}) as Record<string, unknown>
    const name = clean(pr.name, 80)
    if (!name) { out.rejected.push({ name: '(no name)', reason: 'Missing name.' }); continue }
    const key = name.toLowerCase()
    if (seen.has(key)) { out.rejected.push({ name, reason: 'Duplicate name.' }); continue }
    const badKeys = Object.keys(pr).filter((k) => FORBIDDEN_FIELDS.some((f) => k.toLowerCase().includes(f.toLowerCase())))
    if (badKeys.length) { out.rejected.push({ name, reason: `Contains fields that are never allowed (${badKeys.join(', ')}).` }); continue }
    const category = typeof pr.category === 'string' && cats.has(pr.category) ? pr.category : null
    if (!category) { out.rejected.push({ name, reason: 'Unknown category.' }); continue }
    const facts: ResearchFact[] = []
    for (const f of (Array.isArray(pr.facts) ? pr.facts : []).slice(0, MAX_FACTS) as unknown[]) {
      const fx = (f ?? {}) as Record<string, unknown>
      const s = (fx.source ?? {}) as Record<string, unknown>
      const field = fx.field as ResearchField
      const value = clean(fx.value, 200)
      const url = httpsUrl(s.url)
      const publisher = clean(s.publisher, 80)
      const licence = clean(s.licence, 120)
      if (!ALLOWED_FIELDS.includes(field) || !value || !url || !publisher || !licence || !isoDate(s.retrievedAt) || /["“”]/.test(value)) { out.droppedFacts++; continue }
      facts.push({ field, value, source: { url, publisher, retrievedAt: s.retrievedAt as string, licence } })
    }
    const sources = new Set(facts.map((f) => new URL(f.source.url).hostname))
    if (facts.length < 2) { out.rejected.push({ name, reason: 'Fewer than two sourced facts.' }); continue }
    if (sources.size < 2) { out.rejected.push({ name, reason: 'Facts come from only one source; two independent sources are needed.' }); continue }
    seen.add(key)
    const verifiedBy = clean(pr.verifiedBy, 60) || undefined
    const verifiedOn = isoDate(pr.verifiedOn) ? (pr.verifiedOn as string).slice(0, 10) : undefined
    out.profiles.push({ id: `r-${key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`, name, category, facts, verifiedBy, verifiedOn })
  }
  return out
}

export interface ResearchCoverage { profiles: number; verified: number; facts: number; sources: number; byCategory: Record<string, number>; usable: number }

/** Honest counts of what a database holds. "usable" = profiles the licensing gate would allow as guests. */
export function researchCoverage(profiles: ResearchProfile[], gate: RealContentGate = defaultGate()): ResearchCoverage {
  const byCategory: Record<string, number> = {}
  const hosts = new Set<string>()
  let facts = 0
  for (const p of profiles) {
    byCategory[p.category] = (byCategory[p.category] ?? 0) + 1
    facts += p.facts.length
    for (const f of p.facts) hosts.add(new URL(f.source.url).hostname)
  }
  return {
    profiles: profiles.length,
    verified: profiles.filter((p) => p.verifiedBy && p.verifiedOn).length,
    facts,
    sources: hosts.size,
    byCategory,
    usable: profiles.filter((p) => p.verifiedBy && p.verifiedOn && !realPersonBlocked(p.name, 'research-db', gate)).length,
  }
}
