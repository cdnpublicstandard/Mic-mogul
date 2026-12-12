import type { StoryImport } from '../engine/types'
import { cleanText, normTitle, safeUrl } from '../engine/systems/newsroom'

/**
 * Turns raw provider articles into story imports: validate, deduplicate and cluster articles
 * about the same story, keeping the provider's measured counts. Everything is untrusted text.
 */
export interface RawArticle { title: string; url: string; outlet: string; publishedAt?: string; country?: string; language?: string }

const STOP = new Set(['the', 'a', 'an', 'of', 'in', 'on', 'to', 'for', 'and', 'or', 'with', 'at', 'by', 'from', 'as', 'is', 'are', 'after', 'over', 'new', 'says', 'say', 'its', 'it', 'be', 'has', 'have'])
export function tokens(title: string): Set<string> {
  return new Set(normTitle(title).split(' ').filter((w) => w.length > 2 && !STOP.has(w)))
}
export function similarity(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0
  let inter = 0
  for (const w of a) if (b.has(w)) inter++
  return inter / (a.size + b.size - inter)
}

export function sanitizeArticle(a: Partial<RawArticle>): RawArticle | null {
  const title = cleanText(a.title)
  const url = safeUrl(a.url)
  const outlet = cleanText(a.outlet, 80)
  if (title.length < 12 || !url || !outlet) return null
  return { title, url, outlet, publishedAt: a.publishedAt, country: cleanText(a.country, 60) || undefined, language: cleanText(a.language, 30) || undefined }
}

/** Group articles about the same story (title overlap ≥ threshold). Order: biggest clusters first. */
export function cluster(articles: RawArticle[], threshold = 0.5): StoryImport[] {
  const groups: { lead: RawArticle; tok: Set<string>; items: RawArticle[] }[] = []
  const seenUrl = new Set<string>()
  const seenTitle = new Set<string>()
  for (const a of articles) {
    const n = normTitle(a.title)
    if (seenUrl.has(a.url) || seenTitle.has(n)) {
      // exact duplicates still count toward a cluster's size
      const g = groups.find((x) => normTitle(x.lead.title) === n)
      if (g && !seenUrl.has(a.url)) g.items.push(a)
      seenUrl.add(a.url)
      continue
    }
    seenUrl.add(a.url)
    seenTitle.add(n)
    const tok = tokens(a.title)
    const g = groups.find((x) => similarity(x.tok, tok) >= threshold)
    if (g) g.items.push(a)
    else groups.push({ lead: a, tok, items: [a] })
  }
  return groups
    .sort((a, b) => b.items.length - a.items.length)
    .map((g) => {
      const outlets = new Set(g.items.map((i) => i.outlet.toLowerCase()))
      const countries = Array.from(new Set(g.items.map((i) => i.country).filter((x): x is string => !!x)))
      const languages = Array.from(new Set(g.items.map((i) => i.language).filter((x): x is string => !!x)))
      return { title: g.lead.title, url: g.lead.url, outlet: g.lead.outlet, publishedAt: g.lead.publishedAt, country: g.lead.country, language: g.lead.language, articles: g.items.length, outlets: outlets.size, countries, languages }
    })
}
