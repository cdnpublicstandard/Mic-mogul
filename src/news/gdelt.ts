import type { RawArticle } from './pipeline'
import { sanitizeArticle } from './pipeline'

/**
 * GDELT DOC 2.0 API adapter. No key; free under GDELT's terms with citation (see registry.ts).
 * Queries are broad and topic-based, never country-filtered, so no region is favoured.
 * https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/
 */
export const GDELT_ENDPOINT = 'https://api.gdeltproject.org/api/v2/doc/doc'

/** Two broad sweeps: serious news, then culture, sport, science and the odd stuff. */
export const GDELT_QUERIES = [
  '(election OR economy OR inflation OR climate OR war OR ceasefire OR protest OR court OR health OR outbreak OR technology OR AI)',
  '(football OR cricket OR film OR album OR festival OR space OR discovery OR scientists OR wildlife OR record OR viral OR tourism)',
]

export function gdeltUrl(query: string, max = 100, timespan = '1d'): string {
  const p = new URLSearchParams({ query, mode: 'artlist', format: 'json', maxrecords: String(Math.min(250, Math.max(1, max))), timespan, sort: 'hybridrel' })
  return `${GDELT_ENDPOINT}?${p.toString()}`
}

/** GDELT's seendate "20261212T153000Z" → ISO. */
export function gdeltDate(s: unknown): string | undefined {
  if (typeof s !== 'string') return undefined
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(s)
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.000Z` : undefined
}

/** Parse a DOC API artlist response. Anything unexpected is dropped, never executed. */
export function parseGdelt(json: unknown): RawArticle[] {
  if (!json || typeof json !== 'object') return []
  const arts = (json as { articles?: unknown }).articles
  if (!Array.isArray(arts)) return []
  const out: RawArticle[] = []
  for (const a of arts.slice(0, 300)) {
    if (!a || typeof a !== 'object') continue
    const o = a as Record<string, unknown>
    const r = sanitizeArticle({ title: o.title as string, url: o.url as string, outlet: o.domain as string, publishedAt: gdeltDate(o.seendate), country: o.sourcecountry as string, language: o.language as string })
    if (r) out.push(r)
  }
  return out
}
