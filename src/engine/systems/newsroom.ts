import { clamp, Rng, hashSeed } from '../rng'
import type { GameState, Guest, InterviewMetrics, NewsSnapshot, NewsroomState, Story, StoryImport, StoryOutcome, TrendBucket } from '../types'
import { THEME_BY_ID } from '../content/themes'
import { classifyHeadline } from '../content/newsKeywords'
import { FICTIONAL_PLACES, SIM_OUTLETS, STORY_TEMPLATES, fillTemplate } from '../content/newsgen'
import { PLACE_REGIONS, REGION_BY_ID, regionOfCountry, type RegionId } from '../content/regions'
import { addRep, addTrait, isProtected, log, newId, themeName } from './util'
import { cashFlow } from './ledger'
import { isAvailable } from './guestLife'

/**
 * The newsroom (2.0 Phase 5). Stories enter from three worlds:
 * - Simulated: fictional stories generated in-game (fully offline).
 * - Live: real headlines fetched by a permitted source adapter in the browser (src/news/),
 *   handed to the engine as data through the `importStories` action. The engine never fetches.
 * - Historical: a dated snapshot file; each week releases only stories dated on or before the
 *   current in-game date, so the game never shows future information.
 * Imported text is untrusted: it is validated and stripped here again and only ever shown as text.
 * Real stories never get invented facts, fictional guests are offered as commentators on a topic,
 * and no real person is ever linked to a story. Indicators on real stories are the provider's
 * counts (measured); heat, deadlines and rival interest are gameplay scores and labelled so.
 * See docs/NEWS_ENGINE.md.
 */

export function emptyNewsroom(): NewsroomState {
  return { stories: [], focus: null, imports: [], pending: [] }
}
const nr = (state: GameState): NewsroomState => (state.newsroom ??= emptyNewsroom())
export const worldMode = (state: GameState) => state.config.worldMode ?? 'simulated'

export const MAX_STORIES = 60
const STALE_AFTER = 4

// ---------------------------------------------------------------- trend buckets

export const BUCKET_INFO: Record<TrendBucket, { icon: string; label: string; hint: string }> = {
  breaking: { icon: '🚨', label: 'Breaking', hint: 'New this week and already hot.' },
  rising: { icon: '📈', label: 'Rising', hint: 'Interest is climbing fast.' },
  worldwide: { icon: '🌐', label: 'Worldwide', hint: 'Reported across many regions.' },
  established: { icon: '📰', label: 'Established', hint: 'A big story that has settled in.' },
  declining: { icon: '📉', label: 'Declining', hint: 'Interest is falling.' },
  oversaturated: { icon: '🥱', label: 'Oversaturated', hint: 'Many shows already cover it.' },
  emerging: { icon: '🌱', label: 'Emerging', hint: 'Small but growing.' },
  underreported: { icon: '🔦', label: 'Underreported', hint: 'People care, but few outlets or shows cover it.' },
  upcoming: { icon: '📅', label: 'Upcoming', hint: 'A scheduled event; prepare before it happens.' },
}

/** The trend bucket and the plain reasons for it (every bucket is explainable). */
export function classifyStory(state: GameState, s: Story): { bucket: TrendBucket; reasons: string[] } {
  const age = state.week - s.week
  const reasons: string[] = []
  const rivals = s.rivals.length
  if (s.upcomingWeek !== undefined && s.upcomingWeek > state.week) {
    reasons.push(`Scheduled for ${s.upcomingWeek - state.week === 1 ? 'next week' : `${s.upcomingWeek - state.week} weeks from now`}.`)
    return { bucket: 'upcoming', reasons }
  }
  if (rivals >= 5) { reasons.push(`${rivals} rival shows already cover it.`); return { bucket: 'oversaturated', reasons } }
  if (age <= 0 && s.heat >= 55) { reasons.push('Arrived this week.', `Heat ${Math.round(s.heat)} (gameplay score).`); return { bucket: 'breaking', reasons } }
  if (s.momentum >= 6) { reasons.push(`Heat up ${Math.round(s.momentum)} this week.`); return { bucket: 'rising', reasons } }
  if (s.momentum <= -6) { reasons.push(`Heat down ${Math.round(-s.momentum)} this week.`); return { bucket: 'declining', reasons } }
  if (s.indicators.regions >= 4) { reasons.push(`Reported in ${s.indicators.regions} regions${s.provenance === 'simulated' ? ' (simulated)' : ''}.`); return { bucket: 'worldwide', reasons } }
  if (s.heat >= 45 && s.indicators.outlets <= 2 && rivals <= 1) { reasons.push(`Heat ${Math.round(s.heat)} but only ${s.indicators.outlets} outlet${s.indicators.outlets === 1 ? '' : 's'} and ${rivals} rival show${rivals === 1 ? '' : 's'}.`); return { bucket: 'underreported', reasons } }
  if (s.heat < 40 && s.momentum > 0) { reasons.push('Small but growing.'); return { bucket: 'emerging', reasons } }
  reasons.push(`Heat ${Math.round(s.heat)}, steady.`)
  return { bucket: 'established', reasons }
}

export function activeStories(state: GameState): Story[] {
  return nr(state).stories.filter((s) => state.week <= s.deadline + STALE_AFTER)
}
export function storyById(state: GameState, id: string): Story | undefined {
  return nr(state).stories.find((s) => s.id === id)
}

// ---------------------------------------------------------------- simulated stories

function regionCycle(state: GameState): RegionId {
  // even spread: rotate through regions, starting from a seeded offset
  const n = (state.flags.simStoryCount as number | undefined) ?? 0
  state.flags.simStoryCount = n + 1
  const off = hashSeed(`regions:${state.seed}`) % PLACE_REGIONS.length
  return PLACE_REGIONS[(n + off) % PLACE_REGIONS.length]
}

export function makeSimulatedStory(state: GameState, rng: Rng): Story {
  const region = regionCycle(state)
  const t = rng.pick(STORY_TEMPLATES)
  const place = rng.pick(FICTIONAL_PLACES[region as Exclude<RegionId, 'global'>])
  const pick = (n: number) => rng.int(0, n - 1)
  const title = fillTemplate(t.title, place, pick)
  const summary = fillTemplate(t.summary, place, pick)
  const r = rng.next()
  const truth: Story['truth'] = r < t.reliability ? 'true' : r < t.reliability + (1 - t.reliability) * 0.55 ? 'partly' : 'false'
  const worldwide = rng.chance(0.18)
  const peak = clamp(40 + rng.int(0, 50) + (THEME_BY_ID[t.themeId]?.basePopularity ?? 45) / 6, 30, 98)
  const upcoming = t.upcoming ? state.week + rng.int(2, 5) : undefined
  return {
    id: newId(state, 'st'),
    title,
    summary,
    themeId: t.themeId,
    region,
    provenance: 'simulated',
    sources: [{ id: 'simulated', name: rng.pick(SIM_OUTLETS) }],
    week: state.week,
    upcomingWeek: upcoming,
    deadline: (upcoming ?? state.week) + (t.light ? 2 : 3),
    confirmed: false,
    indicators: { articles: rng.int(3, 40) * (worldwide ? 5 : 1), outlets: rng.int(1, 6) + (worldwide ? 8 : 0), regions: worldwide ? rng.int(4, 7) : rng.int(1, 2), languages: worldwide ? rng.int(4, 12) : rng.int(1, 3) },
    heat: upcoming ? peak * 0.3 : peak * (0.75 + rng.next() * 0.25),
    momentum: 0,
    peak,
    light: t.light,
    rivals: [],
    research: 0,
    truth,
  }
}

// ---------------------------------------------------------------- real stories (live / historical)

const MAX_TITLE = 220
/** Strip markup and control characters; real stories are only ever displayed as plain text. */
export function cleanText(s: unknown, max = MAX_TITLE): string {
  if (typeof s !== 'string') return ''
  // control and bidi characters are stripped on purpose (untrusted headlines)
  // eslint-disable-next-line no-control-regex
  return s.replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f​-‏‪-‮]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}
export function safeUrl(u: unknown): string | null {
  if (typeof u !== 'string' || u.length > 2048) return null
  try {
    const url = new URL(u)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (url.username || url.password) return null
    return url.toString()
  } catch { return null }
}
export function validIso(d: unknown): string | undefined {
  if (typeof d !== 'string') return undefined
  const m = /^(\d{4})-(\d{2})-(\d{2})(T[\d:.]+Z?)?$/.exec(d.trim())
  if (!m) return undefined
  const t = Date.parse(d.trim().length === 10 ? `${d.trim()}T00:00:00Z` : d.trim())
  return Number.isFinite(t) ? new Date(t).toISOString() : undefined
}
export function normTitle(t: string): string {
  return t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
}
const num = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && Number.isFinite(x) ? clamp(Math.round(x), lo, hi) : d)

/** Validate one imported item. Returns null for anything unusable. */
export function validateImport(x: unknown): StoryImport | null {
  if (!x || typeof x !== 'object') return null
  const o = x as Record<string, unknown>
  const title = cleanText(o.title)
  const url = safeUrl(o.url)
  const outlet = cleanText(o.outlet, 80)
  if (title.length < 12 || !url || !outlet) return null
  const strList = (v: unknown) => Array.isArray(v) ? v.filter((y): y is string => typeof y === 'string').map((y) => cleanText(y, 60)).filter(Boolean).slice(0, 40) : undefined
  return {
    title, url, outlet,
    publishedAt: validIso(o.publishedAt),
    country: cleanText(o.country, 60) || undefined,
    language: cleanText(o.language, 30) || undefined,
    articles: num(o.articles, 1, 100_000, 1),
    outlets: num(o.outlets, 1, 10_000, 1),
    countries: strList(o.countries),
    languages: strList(o.languages),
  }
}

/** Gameplay heat for a real story, from the provider's measured counts. */
export function realHeat(i: { articles: number; outlets: number; regions: number }): number {
  return clamp(28 + Math.log2(Math.max(1, i.articles)) * 7 + Math.min(i.outlets, 12) * 2 + i.regions * 4, 20, 95)
}

function storyFromImport(state: GameState, it: StoryImport, sourceId: string, provenance: 'live' | 'historical', at: string): Story {
  const countries = it.countries?.length ? it.countries : it.country ? [it.country] : []
  const regions = new Set(countries.map(regionOfCountry).filter((r) => r !== 'global'))
  const region: RegionId = regions.size >= 3 ? 'global' : regionOfCountry(it.country)
  const indicators = { articles: it.articles ?? 1, outlets: it.outlets ?? 1, regions: Math.max(1, regions.size), languages: Math.max(1, it.languages?.length ?? (it.language ? 1 : 1)) }
  const heat = realHeat(indicators)
  return {
    id: newId(state, 'st'),
    title: it.title,
    summary: '',
    themeId: classifyHeadline(it.title),
    region,
    provenance,
    sources: [{ id: sourceId, name: it.outlet, url: it.url, publishedAt: it.publishedAt, retrievedAt: at }],
    week: state.week,
    deadline: state.week + 3,
    confirmed: indicators.outlets >= 2,
    indicators,
    heat,
    momentum: 0,
    rivals: [],
    research: 0,
  }
}

/** Add real stories handed over by a source adapter. Deduplicates against what is already in the newsroom. */
export function importStories(state: GameState, items: unknown[], sourceId: string, at: string, provenance: 'live' | 'historical' = 'live'): { added: number; skipped: number } {
  const room = nr(state)
  const src = cleanText(sourceId, 40)
  const when = validIso(at) ?? new Date(0).toISOString()
  if (!src || !Array.isArray(items)) return { added: 0, skipped: 0 }
  const seen = new Set(room.stories.map((s) => normTitle(s.title)))
  let added = 0, skipped = 0
  for (const raw of items.slice(0, 200)) {
    const it = validateImport(raw)
    if (!it || seen.has(normTitle(it.title))) { skipped++; continue }
    seen.add(normTitle(it.title))
    room.stories.push(storyFromImport(state, it, src, provenance, when))
    added++
  }
  room.imports.push({ sourceId: src, week: state.week, at: when, count: added })
  if (room.imports.length > 30) room.imports.splice(0, room.imports.length - 30)
  trimStories(state)
  return { added, skipped }
}

/** Load a dated snapshot for Historical mode. Week 0 of the release maps to its earliest story date. */
export function loadSnapshot(state: GameState, snap: unknown): string | null {
  if (!snap || typeof snap !== 'object') return 'That file is not a news snapshot.'
  const o = snap as Partial<NewsSnapshot>
  if (o.format !== 'mic-mogul-news-snapshot' || o.version !== 1 || !Array.isArray(o.stories)) return 'That file is not a Mic Mogul news snapshot (format v1).'
  const sourceId = cleanText(o.sourceId, 40)
  if (!sourceId) return 'The snapshot does not name its source.'
  const items: NewsroomState['pending'] = []
  for (const raw of o.stories.slice(0, 5000)) {
    const it = validateImport(raw)
    if (it?.publishedAt) items.push({ ...it, publishedAt: it.publishedAt, sourceId })
  }
  if (!items.length) return 'The snapshot has no usable dated stories.'
  items.sort((a, b) => a.publishedAt.localeCompare(b.publishedAt))
  const room = nr(state)
  room.pending = items
  room.snapshotName = cleanText(o.name, 80) || 'News snapshot'
  const first = new Date(items[0].publishedAt)
  first.setUTCDate(first.getUTCDate() - state.week * 7)
  state.config.worldStartDate = first.toISOString().slice(0, 10)
  state.config.worldMode = 'historical'
  log(state, 'info', `📚 Historical world: loaded ${items.length} dated stories from “${room.snapshotName}”.`)
  return null
}

/** The real-world date an in-game week maps to (Historical mode). */
export function worldDateOf(state: GameState, week: number): Date | null {
  const d = state.config.worldStartDate
  if (!d) return null
  const t = Date.parse(`${d}T00:00:00Z`)
  if (!Number.isFinite(t)) return null
  return new Date(t + week * 7 * 86_400_000)
}

/** Release snapshot stories dated before the current in-game date. Never anything later. */
function releaseHistorical(state: GameState): number {
  const room = nr(state)
  if (!room.pending.length) return 0
  const end = worldDateOf(state, state.week)
  if (!end) return 0
  const due: typeof room.pending = []
  while (room.pending.length && Date.parse(room.pending[0].publishedAt) < end.getTime()) due.push(room.pending.shift()!)
  if (!due.length) return 0
  // cluster same-titled items released together
  const bySource = new Map<string, StoryImport[]>()
  for (const d of due) { const l = bySource.get(d.sourceId) ?? []; l.push(d); bySource.set(d.sourceId, l) }
  let n = 0
  for (const [src, list] of bySource) n += importStories(state, list.slice(0, 12), src, list[list.length - 1].publishedAt!, 'historical').added
  return n
}

function trimStories(state: GameState): void {
  const room = nr(state)
  room.stories = room.stories.filter((s) => s.followed || s.covered || state.week <= s.deadline + STALE_AFTER)
  if (room.stories.length > MAX_STORIES) {
    const keep = room.stories.filter((s) => s.followed || s.covered)
    const rest = room.stories.filter((s) => !s.followed && !s.covered).sort((a, b) => b.week - a.week || b.heat - a.heat)
    room.stories = [...keep, ...rest.slice(0, Math.max(0, MAX_STORIES - keep.length))].sort((a, b) => a.week - b.week)
  }
  if (room.focus && !room.stories.some((s) => s.id === room.focus)) room.focus = null
}

// ---------------------------------------------------------------- weekly

export function researchRate(state: GameState, s: Story): number {
  const staff = s.assignedStaffId ? state.business.staff.find((e) => e.id === s.assignedStaffId) : undefined
  return 6 + (state.perks?.includes('research') ? 6 : 0) + state.player.skills.research / 10 + (staff ? staff.skill * (0.6 + staff.morale / 250) / 6 : 0)
}

export function weeklyNewsroom(state: GameState, rng: Rng): void {
  const room = nr(state)
  const mode = worldMode(state)
  if (mode === 'historical') releaseHistorical(state)
  const lastReal = room.imports.filter((i) => i.count > 0).reduce((m, i) => Math.max(m, i.week), -99)
  const haveReal = mode !== 'simulated' && state.week - lastReal <= 2
  // simulated stories fill the world when no real ones are coming in (the offline fallback)
  const n = haveReal ? 0 : 2 + (rng.chance(0.5) ? 1 : 0)
  for (let i = 0; i < n; i++) room.stories.push(makeSimulatedStory(state, rng))

  for (const s of room.stories) {
    if (s.covered && state.week > s.deadline + STALE_AFTER) continue
    const before = s.heat
    const age = state.week - (s.upcomingWeek ?? s.week)
    if (s.provenance === 'simulated') {
      const peak = s.peak ?? 60
      if (s.upcomingWeek !== undefined && state.week < s.upcomingWeek) s.heat = clamp(peak * (0.3 + 0.12 * (4 - (s.upcomingWeek - state.week))), 10, peak)
      else s.heat = clamp(age <= 1 ? peak * (age === 0 ? 0.85 : 1) : peak * Math.pow(0.72, age - 1), 3, 100)
    } else {
      // real stories: we do not invent developments; interest simply fades with age unless re-imported
      s.heat = clamp(s.heat * (age <= 0 ? 1 : 0.8), 3, 100)
    }
    s.momentum = s.heat - before
    // rivals pick up hot stories in their field
    if (state.week <= s.deadline && s.rivals.length < 8) {
      const cat = THEME_BY_ID[s.themeId]?.categoryId
      for (const c of state.competitors) {
        if (c.status !== 'active' || s.rivals.includes(c.id)) continue
        if (c.categoryId !== cat && c.categoryId !== 'news') continue
        if (rng.chance(s.heat / 900)) s.rivals.push(c.id)
      }
    }
    // your research
    if (s.followed && s.research < 100 && !s.covered) {
      s.research = clamp(s.research + researchRate(state, s), 0, 100)
      if (s.provenance === 'simulated' && s.research >= 60 && !s.revealed) {
        s.revealed = true
        s.confirmed = s.truth === 'true'
        log(state, s.truth === 'false' ? 'bad' : 'info', s.truth === 'true' ? `🔎 Your research confirms “${s.title}”.` : s.truth === 'partly' ? `🔎 Your research finds “${s.title}” is only partly right.` : `🔎 Your research finds “${s.title}” does not hold up. Glad you checked.`)
      }
    }
    // stories feed topic interest (gameplay only)
    const ts = state.themes[s.themeId]
    if (ts && state.week <= s.deadline && s.heat >= 50) ts.popularity = clamp(ts.popularity + (s.heat - 45) / 60, 0, 100)
  }
  trimStories(state)
}

// ---------------------------------------------------------------- player actions

export function followStory(state: GameState, id: string, follow = true): string | null {
  const s = storyById(state, id)
  if (!s) return 'Story not found.'
  if (follow && nr(state).stories.filter((x) => x.followed && !x.covered).length >= 6) return 'You can follow at most 6 stories at once.'
  s.followed = follow
  if (!follow && nr(state).focus === id) nr(state).focus = null
  return null
}

export function commissionCost(s: Story): number {
  return Math.round(300 + s.heat * 6)
}
export function commissionResearch(state: GameState, id: string): string | null {
  const s = storyById(state, id)
  if (!s) return 'Story not found.'
  if (s.commissioned) return 'You already commissioned research on this story.'
  if (s.covered) return 'You have already covered this story.'
  const cost = commissionCost(s)
  if (state.finance.cash < cost) return `Research costs $${cost.toLocaleString()}.`
  cashFlow(state, 'research', -cost)
  s.commissioned = true
  s.followed = true
  s.research = clamp(s.research + 35, 0, 100)
  if (s.provenance === 'simulated' && s.research >= 60 && !s.revealed) { s.revealed = true; s.confirmed = s.truth === 'true' }
  return null
}

export function assignResearcher(state: GameState, id: string, staffId: string | null): string | null {
  const s = storyById(state, id)
  if (!s) return 'Story not found.'
  if (staffId) {
    const e = state.business.staff.find((x) => x.id === staffId)
    if (!e || (e.role !== 'researcher' && e.role !== 'producer')) return 'Only a researcher or producer can dig into a story.'
    for (const o of nr(state).stories) if (o.assignedStaffId === staffId) delete o.assignedStaffId
    s.assignedStaffId = staffId
    s.followed = true
  } else delete s.assignedStaffId
  return null
}

export function setFocus(state: GameState, id: string | null): string | null {
  if (id && !storyById(state, id)) return 'Story not found.'
  nr(state).focus = id
  if (id) storyById(state, id)!.followed = true
  return null
}

/** An emergency episode: record on the story now, even with no studio time left, at a price. */
export const EMERGENCY_ENERGY = 12
export const EMERGENCY_COST = 250
export function canEmergency(state: GameState, s: Story): string | null {
  if (s.covered) return 'You have already covered this story.'
  if (state.week > s.deadline) return 'This story has gone stale.'
  if (s.upcomingWeek !== undefined && s.upcomingWeek > state.week) return 'It has not happened yet.'
  if (state.activeInterview && !state.activeInterview.ended) return 'Finish the current recording first.'
  if (state.flags.suspended) return 'Publishing is suspended while you handle a crisis.'
  if (state.player.energy < 10 + EMERGENCY_ENERGY) return 'You are too tired for an emergency episode.'
  if (state.finance.cash < EMERGENCY_COST) return `An emergency episode costs $${EMERGENCY_COST}.`
  if ((state.flags.emergencyWeek as number | undefined) === state.week) return 'One emergency episode a week.'
  return null
}

/** A correction after coverage that did not hold up. */
export function issueCorrection(state: GameState, id: string): string | null {
  const s = storyById(state, id)
  if (!s || s.covered?.outcome !== 'correction') return 'Nothing to correct.'
  if (s.corrected) return 'You already issued a correction.'
  s.corrected = true
  addTrait(state, 'transparency', 2)
  addTrait(state, 'accuracy', 1.5)
  addTrait(state, 'honesty', 1)
  addRep(state, 'journalists', 2)
  state.fame = clamp(state.fame - 0.3, 0, 100)
  log(state, 'info', `You issued an on-air correction about “${s.title}”. Journalists noticed you owned it.`)
  return null
}

// ---------------------------------------------------------------- coverage

export interface Coverage { story: Story; outcome: StoryOutcome; viral: number; credibility: number; engagement: number; risk: number }

/** The story an episode on these topics covers: your focus story if it fits, else a followed one. */
export function storyFor(state: GameState, themes: string[]): Story | undefined {
  const room = nr(state)
  const open = (s: Story) => !s.covered && state.week <= s.deadline + 1 && !(s.upcomingWeek !== undefined && s.upcomingWeek > state.week) && themes.includes(s.themeId)
  const f = room.focus ? room.stories.find((s) => s.id === room.focus) : undefined
  if (f && open(f)) return f
  return room.stories.filter((s) => s.followed && open(s)).sort((a, b) => b.heat - a.heat)[0]
}

/** What covering a story is worth now. Pure apart from reading state. */
export function coverageValue(state: GameState, s: Story): Coverage {
  const { bucket } = classifyStory(state, s)
  const late = state.week > s.deadline
  const outcome: StoryOutcome = late || bucket === 'declining' || bucket === 'oversaturated' ? 'late'
    : (bucket === 'breaking' || state.week - s.week <= 0) && s.rivals.length === 0 ? 'scoop'
      : bucket === 'breaking' || bucket === 'rising' || bucket === 'emerging' || bucket === 'underreported' ? 'early' : 'onTime'
  const base = { scoop: 14, early: 9, onTime: 4, late: -2, correction: 0 }[outcome]
  const crowd = 1 - Math.min(0.6, s.rivals.length * 0.08)
  const viral = base * crowd * (s.heat / 70)
  const verified = s.research >= 60
  // risk that the coverage gets ahead of the facts
  let risk = 0
  if (!verified) {
    if (s.provenance === 'simulated') risk = s.truth === 'false' ? 0.75 : s.truth === 'partly' ? 0.35 : 0.04
    else risk = s.confirmed ? 0.05 : 0.2
    risk *= 1 - s.research / 100
  }
  return { story: s, outcome, viral, credibility: verified ? 4 : 0, engagement: s.light ? 3 : 2, risk }
}

/** Apply the story to an episode's metrics before release. */
export function boostForStory(state: GameState, themes: string[], m: InterviewMetrics): Coverage | null {
  const s = storyFor(state, themes)
  if (!s) return null
  const c = coverageValue(state, s)
  m.viral = clamp(m.viral + c.viral, 0, 100)
  m.credibility = clamp(m.credibility + c.credibility, 0, 100)
  m.engagement = clamp(m.engagement + c.engagement, 0, 100)
  return c
}

/** After release: record the coverage, roll for a correction, and pay the consequences. */
export function finishCoverage(state: GameState, episodeId: string, c: Coverage, rng: Rng): StoryOutcome {
  const s = c.story
  let outcome = c.outcome
  if (c.risk > 0 && rng.chance(c.risk)) {
    outcome = 'correction'
    addTrait(state, 'accuracy', -2.5)
    addRep(state, 'journalists', -3)
    state.fame = clamp(state.fame - 0.2, 0, 100)
    log(state, 'bad', s.provenance === 'simulated'
      ? `⚠️ “${s.title}” turned out ${s.truth === 'false' ? 'to be wrong' : 'to be only partly right'}, and you ran with it. Consider an on-air correction.`
      : `⚠️ You covered “${s.title}” before it was confirmed, and listeners say you got ahead of the facts (in the game). Consider an on-air correction.`)
  } else if (s.research >= 60) {
    addTrait(state, 'accuracy', 0.8)
    addRep(state, 'journalists', 0.8)
  }
  if (outcome === 'scoop') log(state, 'milestone', `📰 You were first to “${s.title}”.`)
  s.covered = { week: state.week, episodeId, outcome }
  if (nr(state).focus === s.id) nr(state).focus = null
  return outcome
}

// ---------------------------------------------------------------- news to guests

/** Fictional guests who could talk about this story's topic. Real people are never matched to news. */
export function storyGuests(state: GameState, s: Story, n = 4): Guest[] {
  const cat = THEME_BY_ID[s.themeId]?.categoryId
  return state.guests
    .filter((g) => !isProtected(g) && g.id !== state.endgame.legendGuestId && isAvailable(state, g))
    .map((g) => ({ g, fit: (g.interests.includes(s.themeId) ? 2 : g.interests.some((t) => THEME_BY_ID[t]?.categoryId === cat) ? 1 : 0) }))
    .filter((x) => x.fit > 0)
    .sort((a, b) => b.fit - a.fit || b.g.expertise + b.g.fame / 2 - (a.g.expertise + a.g.fame / 2))
    .slice(0, n)
    .map((x) => x.g)
}

const QUESTIONS: Record<string, string[]> = {
  default: ['What do we actually know so far, and what is still unclear?', 'Who is affected most, and how?', 'What would change your mind about this?', 'What happens next, and when will we know?'],
  politics: ['Who gains and who loses if this goes ahead?', 'What is the strongest argument from the other side?', 'What does this mean for ordinary voters?'],
  news: ['How reliable are the first reports?', 'What are people getting wrong about this?', 'What should we be watching for?'],
  science: ['How strong is the evidence?', 'What would a sceptic say?', 'What does this mean in plain terms?'],
  technology: ['Is this as big as the hype?', 'Who controls it, and who checks them?', 'What could go wrong?'],
  economics: ['What does this do to household budgets?', 'Who saw this coming?', 'Is this temporary?'],
  sports: ['What was the turning point?', 'What does this mean for next season?', 'What was it like in the room?'],
  entertainment: ['Why did this one connect with people?', 'What happened behind the scenes?', 'What does it say about the industry?'],
  truecrime: ['What does the evidence actually show?', 'What questions remain open?', 'How are the families coping?'],
  health: ['What should listeners actually do?', 'How sure are the experts?', 'What is being overstated?'],
}

export interface StoryBrief { questions: string[]; commercial: string; risks: string[]; window: string; rivals: string[] }
export function storyBrief(state: GameState, s: Story): StoryBrief {
  const theme = THEME_BY_ID[s.themeId]
  const cat = theme?.categoryId ?? 'news'
  const questions = [...(QUESTIONS[cat] ?? []), ...QUESTIONS.default].slice(0, 4)
  const risks: string[] = []
  if (!s.confirmed) risks.push(s.provenance === 'simulated' ? 'Unverified: first reports may be wrong. Research before you run it.' : 'Unconfirmed: reported by only one outlet so far.')
  if ((theme?.politicalSensitivity ?? 0) > 0.7) risks.push('Politically sensitive: framing will be watched closely.')
  if ((theme?.controversy ?? 0) > 0.7) risks.push('Controversial topic: sponsors may get nervous.')
  if (s.rivals.length >= 3) risks.push(`${s.rivals.length} rival shows already on it.`)
  const commercial = (theme?.commercial ?? 0) >= 0.6 ? 'Sponsor-friendly topic.' : (theme?.commercial ?? 0) <= 0.25 ? 'Hard to sell ads against.' : 'Ordinary ad appeal.'
  const left = s.deadline - state.week
  const window = s.upcomingWeek !== undefined && s.upcomingWeek > state.week ? `Happens in ${s.upcomingWeek - state.week} week${s.upcomingWeek - state.week === 1 ? '' : 's'}; worth covering until ${left} weeks from now.` : left < 0 ? 'Gone stale.' : left === 0 ? 'Last week to cover it.' : `Worth covering for ${left} more week${left === 1 ? '' : 's'}.`
  const rivals = s.rivals.map((id) => state.competitors.find((c) => c.id === id)?.name).filter((x): x is string => !!x)
  return { questions, commercial, risks, window, rivals }
}

export function regionName(id: string): string { return REGION_BY_ID[id as RegionId]?.name ?? 'Global' }
export function storyTopic(s: Story): string { return themeName(s.themeId) }

// ---------------------------------------------------------------- helpers for bots, autopilot and Quick mode

/** Open stories you could still cover, hottest first; optionally only on these topics. */
export function coverableStories(state: GameState, themes: string[] | null = null): Story[] {
  return nr(state).stories
    .filter((s) => !s.covered && state.week <= s.deadline && !(s.revealed && s.truth === 'false') && (!themes || themes.includes(s.themeId)))
    .sort((a, b) => b.heat - a.heat)
}
/** The best story to follow now, for automated play. */
export function newsTarget(state: GameState, themes: string[] | null): Story | undefined {
  return coverableStories(state, themes).find((s) => !(s.upcomingWeek !== undefined && s.upcomingWeek > state.week + 1))
}
/** A followed story that is ready to cover. `careful` waits for research to confirm it. */
export function readyStory(state: GameState, careful: boolean): Story | undefined {
  return coverableStories(state).find((s) => s.followed && !(s.upcomingWeek !== undefined && s.upcomingWeek > state.week) && (!careful || s.research >= 60))
}
