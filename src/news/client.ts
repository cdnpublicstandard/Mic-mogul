import type { StoryImport } from '../engine/types'
import { GDELT_QUERIES, gdeltUrl, parseGdelt } from './gdelt'
import { cluster, type RawArticle } from './pipeline'
import { SOURCE_BY_ID } from './registry'
import { dataSourceApproved } from '../engine/licensing'

/**
 * Browser-side fetching for Live mode: permission check, rate limit, cache and timeout.
 * If anything fails the game keeps running on simulated stories (the offline fallback).
 * No credentials are used or stored. Results are handed to the engine as data.
 */
const CACHE_KEY = 'mic-mogul/news-cache/v1'
const CACHE_TTL_MS = 30 * 60_000
const MIN_GAP_MS = 5 * 60_000
const REQUEST_GAP_MS = 6_000 // GDELT asks for at most one request every 5 seconds
const TIMEOUT_MS = 15_000

export interface LiveResult { ok: boolean; sourceId: string; at: string; stories: StoryImport[]; error?: string; cached?: boolean }

interface Cache { sourceId: string; at: string; stories: StoryImport[] }
function readCache(): Cache | null {
  try { const raw = localStorage.getItem(CACHE_KEY); return raw ? JSON.parse(raw) as Cache : null } catch { return null }
}
function writeCache(c: Cache): void {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)) } catch { /* storage full: skip caching */ }
}

let lastFetch = 0
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function getJson(url: string): Promise<unknown> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    if (text.length > 3_000_000) throw new Error('Response too large')
    return JSON.parse(text)
  } finally { clearTimeout(t) }
}

export async function fetchLive(sourceId = 'gdelt', now = Date.now()): Promise<LiveResult> {
  const src = SOURCE_BY_ID[sourceId]
  const at = new Date(now).toISOString()
  if (!src || src.status !== 'permitted' || src.cost !== 'free') return { ok: false, sourceId, at, stories: [], error: 'This source is not permitted. Only free, permitted sources can be fetched.' }
  if (!dataSourceApproved(sourceId)) return { ok: false, sourceId, at, stories: [], error: 'Live news is waiting for the owner to approve this source (docs/DATA_SOURCES.md).' }
  const cached = readCache()
  if (cached && cached.sourceId === sourceId && now - Date.parse(cached.at) < CACHE_TTL_MS) return { ok: true, sourceId, at: cached.at, stories: cached.stories, cached: true }
  if (now - lastFetch < MIN_GAP_MS) return { ok: false, sourceId, at, stories: [], error: 'Fetched recently; try again in a few minutes.' }
  lastFetch = now
  try {
    const raw: RawArticle[] = []
    for (let i = 0; i < GDELT_QUERIES.length; i++) {
      if (i) await sleep(REQUEST_GAP_MS)
      raw.push(...parseGdelt(await getJson(gdeltUrl(GDELT_QUERIES[i]))))
    }
    const stories = cluster(raw).slice(0, 40)
    if (!stories.length) return { ok: false, sourceId, at, stories: [], error: 'The source returned no usable stories.' }
    writeCache({ sourceId, at, stories })
    return { ok: true, sourceId, at, stories }
  } catch (e) {
    return { ok: false, sourceId, at, stories: [], error: e instanceof Error && e.name === 'AbortError' ? 'The source took too long to answer.' : 'Could not reach the news source (offline, blocked, or the source is down).' }
  }
}
