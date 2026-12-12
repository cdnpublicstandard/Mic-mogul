import { clamp, hashSeed, Rng } from '../rng'
import type { ElectionCandidate, GameState, Guest, Storyline, WorldState } from '../types'
import { FICTIONAL_COMPANIES, FICTIONAL_PLACES, STORY_TEMPLATES, type StoryTemplate } from '../content/storylines'
import { THEME_BY_ID } from '../content/themes'
import { guestById, isProtected, log, newId } from './util'
import { framingOf } from './framing'

/**
 * The living world (2.0): an economy cycle, a fictional election cycle and connected
 * storylines. The world moves on its own; the player's coverage can change how stories end.
 * Everything here is simulated and fictional. See docs/WORLD_EVENTS.md.
 */

export const ELECTION_EVERY = 208

export function initWorld(seed: number): WorldState {
  const rng = new Rng(hashSeed(`world:${seed}`))
  return {
    economy: { index: rng.range(-0.15, 0.25), trend: 0, phase: 'steady', since: 0 },
    election: { week: rng.int(70, 130), stage: 'quiet', candidates: [], cycle: 1, lastWinner: null, history: [] },
    storylines: [],
    chronicle: [],
  }
}

export function chronicle(state: GameState, text: string, tag: string): void {
  const c = state.world.chronicle
  c.push({ week: state.week, text, tag })
  if (c.length > 80) c.splice(0, c.length - 80)
}

function pushNews(state: GameState, headline: string, body: string, themeId?: string): void {
  state.news.push({ id: newId(state, 'n'), week: state.week, headline, body, kind: 'world', themeId })
  if (state.news.length > 200) state.news.splice(0, state.news.length - 200)
}

// ---------------- economy
export function economyPhase(index: number): WorldState['economy']['phase'] {
  return index > 0.35 ? 'boom' : index > -0.1 ? 'steady' : index > -0.4 ? 'slowdown' : 'recession'
}

function weeklyEconomy(state: GameState, rng: Rng): void {
  const e = state.world.economy
  // business cycle: momentum with mean reversion, bounded
  e.trend = clamp(e.trend * 0.93 + rng.normal() * 0.012 - e.index * 0.004, -0.05, 0.05)
  e.index = clamp(e.index + e.trend, -1, 1)
  const phase = economyPhase(e.index)
  if (phase !== e.phase) {
    const was = e.phase
    e.phase = phase
    e.since = state.week
    const text = phase === 'recession' ? 'The fictional economy tips into recession' : phase === 'boom' ? 'The fictional economy is booming' : phase === 'slowdown' ? 'Economic growth slows' : 'The economy steadies'
    pushNews(state, text, `Simulated economy moved from ${was} to ${phase}. Ad budgets and sponsor appetite follow it.`, phase === 'recession' || phase === 'slowdown' ? 'inflation' : 'startups')
    chronicle(state, text, 'economy')
    const ts = state.themes[phase === 'recession' || phase === 'slowdown' ? 'inflation' : 'startups']
    if (ts) ts.popularity = clamp(ts.popularity + 10, 0, 100)
  }
  // the ad market follows the economy (simulated, not real data)
  const mk = (state.flags.adMarket as number | undefined) ?? 1
  const target = 1 + e.index * 0.18
  state.flags.adMarket = clamp(mk + (target - mk) * 0.05 + rng.normal() * 0.008, 0.72, 1.28)
  // business launches and failures among fictional entrepreneurs
  if (rng.chance(0.03)) {
    const pool = state.guests.filter((g) => (g.category === 'entrepreneur' || g.category === 'executive' || g.category === 'investor') && !isProtected(g) && g.persona?.status !== 'retired')
    if (pool.length) {
      const g = rng.pick(pool)
      const good = rng.chance(0.5 + e.index * 0.35)
      g.fame = clamp(g.fame + (good ? rng.int(3, 8) : -rng.int(3, 8)), 1, 99)
      const co = rng.pick(FICTIONAL_COMPANIES)
      const text = good ? `${g.name} launches ${co.split(' ')[0]} Labs` : `${g.name}’s venture ${co.split(' ')[0]} Labs collapses`
      pushNews(state, text, good ? 'A fictional launch makes waves in business media.' : 'Investors lose money in the fictional failure.', 'startups')
      addLife(g, state.week, good ? `Launched a new company.` : `Saw a company fail.`, good ? 'launch' : 'failure')
      if (good) g.promoUntil = state.week + 6
    }
  }
}

// ---------------- election
export function electionStage(state: GameState): WorldState['election']['stage'] {
  const d = state.world.election.week - state.week
  if (d < 0) return d >= -8 ? 'aftermath' : 'quiet'
  if (d === 0) return 'final'
  if (d <= 8) return 'final'
  if (d <= 26) return 'campaign'
  if (d <= 40) return 'primaries'
  return 'quiet'
}

function pickCandidates(state: GameState, rng: Rng): ElectionCandidate[] {
  const pool = state.guests.filter((g) => (g.category === 'politician' || g.category === 'formerLeader' || g.category === 'activist') && !isProtected(g) && g.persona?.status !== 'retired')
  if (pool.length < 3) return []
  // symmetric by construction: one from each side of the economic axis, plus the nearest to the centre
  const left = rng.shuffle(pool.filter((g) => g.politics.economic < -0.1)).slice(0, 1)
  const right = rng.shuffle(pool.filter((g) => g.politics.economic > 0.1)).slice(0, 1)
  const used = new Set([...left, ...right].map((g) => g.id))
  const centre = [...pool].filter((g) => !used.has(g.id)).sort((a, b) => Math.abs(a.politics.economic) + Math.abs(a.politics.social) - Math.abs(b.politics.economic) - Math.abs(b.politics.social))[rng.int(0, 2)]
  const picks = [...left, ...right, ...(centre ? [centre] : [])]
  return picks.map((g, i) => ({ guestId: g.id, name: g.name, support: i < 2 ? 36 + rng.normal() * 3 : 22 + rng.normal() * 3, politics: { ...g.politics }, coverage: 0 }))
}

/** How the player's episodes treated a candidate (influence on support; scaled by reach). */
export function playerCandidateEffect(state: GameState, guestId: string, sinceWeek: number): number {
  let eff = 0
  for (const ep of state.episodes) {
    if (ep.week < sinceWeek || ep.guestId !== guestId) continue
    const f = ep.framing ?? 'neutral'
    eff += f === 'endorse' ? 1.2 : f === 'promote' ? 1.6 : f === 'challenge' ? -0.8 : f === 'investigate' ? -0.2 : 0.6 // a neutral interview still adds name recognition
  }
  return eff
}

function weeklyElection(state: GameState, rng: Rng): void {
  const el = state.world.election
  const prev = el.stage
  el.stage = electionStage(state)
  if (el.stage === 'primaries' && prev === 'quiet') {
    el.candidates = pickCandidates(state, rng)
    if (el.candidates.length) {
      const text = `Election season opens: ${el.candidates.map((c) => c.name).join(', ')} enter the race`
      pushNews(state, text, 'A fictional national election is coming. Political guests are suddenly in demand.', 'elections')
      chronicle(state, text, 'election')
      for (const c of el.candidates) { const g = guestById(state, c.guestId); if (g) { g.fame = clamp(g.fame + 6, 0, 99); g.promoUntil = el.week; addLife(g, state.week, 'Entered the national election race.', 'politics') } }
    }
  }
  if (el.stage === 'primaries' || el.stage === 'campaign' || el.stage === 'final') {
    const intensity = el.stage === 'final' ? 3 : el.stage === 'campaign' ? 2 : 1
    for (const id of ['elections', 'political-polarization', 'tax-policy']) { const ts = state.themes[id]; if (ts) ts.popularity = clamp(ts.popularity + intensity * 0.8, 0, 100) }
    // campaign dynamics: drift, debates, and coverage (including yours, scaled by reach and credibility)
    const reach = Math.min(1, Math.log10(state.audience.totalListeners + 10) / 6.5)
    for (const c of el.candidates) {
      const mine = playerCandidateEffect(state, c.guestId, el.week - 40)
      const delta = mine - c.coverage
      c.coverage = mine
      c.support = clamp(c.support + rng.normal() * 0.9 + delta * reach * 3.5, 3, 80)
    }
    if (el.stage === 'campaign' && rng.chance(0.08) && el.candidates.length >= 2) {
      const a = rng.pick(el.candidates)
      a.support = clamp(a.support + rng.range(-4, 4), 3, 80)
      pushNews(state, `Debate night: ${a.name} ${a.support > 33 ? 'lands the strongest blows' : 'stumbles'}`, 'Clips are everywhere. (Fictional.)', 'elections')
    }
  }
  if (state.week === el.week && el.candidates.length) {
    // election day: support plus a little noise
    const total = el.candidates.reduce((s, c) => s + c.support, 0)
    const results = el.candidates.map((c) => ({ c, v: (c.support / total) * 100 + rng.normal() * 2.5 })).sort((a, b) => b.v - a.v)
    const win = results[0]
    const margin = Math.round((win.v - results[1].v) * 10) / 10
    el.lastWinner = win.c.name
    el.history.push({ cycle: el.cycle, week: state.week, winner: win.c.name, margin, playerCoverage: el.candidates.reduce((s, c) => s + Math.abs(c.coverage), 0) })
    const text = `${win.c.name} wins the national election by ${margin} points`
    pushNews(state, text, 'The fictional result reshapes the political conversation.', 'elections')
    chronicle(state, text, 'election')
    log(state, 'info', `NEWS (simulated): ${text}.`)
    const wg = guestById(state, win.c.guestId)
    if (wg) { wg.fame = clamp(wg.fame + 15, 0, 99); addLife(wg, state.week, 'Won the national election.', 'politics'); if (wg.persona) wg.persona.status = 'politics' }
    for (const r of results.slice(1)) {
      const g = guestById(state, r.c.guestId)
      if (!g) continue
      addLife(g, state.week, 'Lost the national election.', 'politics')
      g.fame = clamp(g.fame + 3, 0, 99)
      g.promoUntil = state.week + 10 // the post-defeat interview circuit
    }
    // did the player's coverage matter? Only if the margin was close and you covered them
    const helped = win.c.coverage > 0.5 && margin < 4
    if (helped) log(state, 'milestone', `Your interviews with ${win.c.name} were credited with helping a close race. (Simulated.)`)
    const ts = state.themes.elections
    if (ts) ts.popularity = clamp(ts.popularity + 15, 0, 100)
  }
  if (el.stage === 'quiet' && prev === 'aftermath') {
    el.week += ELECTION_EVERY
    el.cycle++
    el.candidates = []
  }
}

// ---------------- storylines
function fill(text: string, story: Storyline, state: GameState): string {
  const g = story.guestIds.length ? guestById(state, story.guestIds[0]) : undefined
  const r = new Rng(hashSeed(`${story.id}:names`))
  return text.replace(/\{g\}/g, g?.name ?? 'a well-known figure').replace(/\{co\}/g, story.company ?? r.pick(FICTIONAL_COMPANIES)).replace(/\{place\}/g, r.pick(FICTIONAL_PLACES))
}

function startStory(state: GameState, t: StoryTemplate, rng: Rng): void {
  const pool = state.guests.filter((g) => t.guestCats.includes(g.category) && !isProtected(g) && g.persona?.status !== 'retired' && g.fame >= 15)
  const guestIds = pool.length ? [rng.pick(pool).id] : []
  const story: Storyline = { id: newId(state, 's'), templateId: t.id, title: t.title, stage: -1, startedWeek: state.week, nextWeek: state.week, themes: t.themes.filter((x) => THEME_BY_ID[x]), guestIds, playerCoverage: 0, done: false, company: rng.pick(FICTIONAL_COMPANIES) }
  story.title = fill(t.title, story, state)
  state.world.storylines.push(story)
  state.usedEventIds[`story:${t.id}`] = state.week
  advanceStory(state, story, t, rng)
}

function advanceStory(state: GameState, story: Storyline, t: StoryTemplate, rng: Rng): void {
  let next = story.stage + 1
  const cur = story.stage >= 0 ? t.stages[story.stage] : null
  if (cur?.branch) {
    const econ = state.world.economy.index
    for (const b of cur.branch) {
      if (b.ifCoverageAtLeast !== undefined && story.playerCoverage < b.ifCoverageAtLeast) continue
      if (b.ifEconBelow !== undefined && econ >= b.ifEconBelow) continue
      if (b.ifEconAbove !== undefined && econ <= b.ifEconAbove) continue
      next = b.goto
      break
    }
  } else if (cur?.end) { story.done = true; return }
  const stage = t.stages[next]
  if (!stage) { story.done = true; return }
  story.stage = next
  story.nextWeek = state.week + rng.int(stage.gap[0], stage.gap[1])
  const e = stage.effect
  for (const id of story.themes) {
    const ts = state.themes[id]
    if (!ts) continue
    if (e.boost) ts.popularity = clamp(ts.popularity + e.boost, 2, 100)
    if (e.sat) ts.saturation = clamp(ts.saturation + e.sat, 0, 100)
  }
  if (e.econ) state.world.economy.index = clamp(state.world.economy.index + e.econ, -1, 1)
  if (e.adMarket) { state.flags.adRateMult = e.adMarket; state.flags.adRateUntil = state.week + 12 }
  if (e.platformShift) { state.flags.platformBoost = e.platformShift; state.flags.platformBoostUntil = state.week + 12 }
  for (const gid of story.guestIds) {
    const g = guestById(state, gid)
    if (!g) continue
    if (e.guestFame) g.fame = clamp(g.fame + e.guestFame, 1, 99)
    if (e.guestPromo) g.promoUntil = state.week + 8
    if (e.guestRetire && g.persona) { g.persona.status = 'retired'; addLife(g, state.week, 'Retired from public life.', 'retire') }
  }
  if (e.rivalTrend) for (const c of state.competitors) if (c.status === 'active' && c.categoryId === t.categoryId) c.trend = clamp(c.trend + e.rivalTrend, -0.02, 0.02)
  const headline = fill(stage.headline, story, state)
  pushNews(state, headline, fill(stage.body, story, state), story.themes[0])
  if (next === 0 || stage.end) chronicle(state, headline, `story:${t.id}`)
  if (stage.end) story.done = true
  if (stage.end && story.playerCoverage >= 2) log(state, 'good', `Your coverage of “${story.title}” is part of how the story ended. (Simulated.)`)
}

function weeklyStorylines(state: GameState, rng: Rng): void {
  const w = state.world
  // coverage: your episodes this week on a live storyline's themes
  for (const s of w.storylines) {
    if (s.done) continue
    const eps = state.episodes.filter((e) => e.week === state.week && e.themes.some((t) => s.themes.includes(t)))
    for (const ep of eps) s.playerCoverage += ep.metrics.quality >= 50 ? 1 : 0.5
    // rivals keep piling onto a live story
    for (const id of s.themes) { const ts = state.themes[id]; if (ts) ts.saturation = clamp(ts.saturation + 1.2, 0, 100) }
    if (state.week >= s.nextWeek) {
      const t = STORY_TEMPLATES.find((x) => x.id === s.templateId)
      if (t) advanceStory(state, s, t, rng)
      else s.done = true
    }
  }
  // trim finished stories after a while
  w.storylines = w.storylines.filter((s) => !s.done || state.week - s.nextWeek < 26)
  // new storylines: triggered by the economy, the season, or at random
  const live = w.storylines.filter((s) => !s.done).length
  if (live >= 3) return
  const phase = w.economy.phase
  const eligible = STORY_TEMPLATES.filter((t) => {
    if (w.storylines.some((s) => !s.done && s.templateId === t.id)) return false
    if (state.week - (state.usedEventIds[`story:${t.id}`] ?? -999) < 60) return false
    if (t.trigger === 'recession') return phase === 'recession' || phase === 'slowdown'
    if (t.trigger === 'boom') return phase === 'boom' || (phase === 'steady' && w.economy.index > 0.2)
    if (t.trigger === 'season') return state.week % 52 >= 18 && state.week % 52 <= 24
    return true
  })
  if (!eligible.length) return
  const seasonal = eligible.find((t) => t.trigger === 'season')
  if (seasonal && rng.chance(0.5)) { startStory(state, seasonal, rng); return }
  if (!rng.chance(live === 0 ? 0.12 : 0.06)) return
  startStory(state, rng.weighted(eligible, (t) => t.weight * (t.trigger === 'random' ? 1 : 2)), rng)
}

// ---------------- guests' lives (small part here; Phase 2 adds more)
export function addLife(g: Guest, week: number, text: string, kind: string): void {
  if (!g.persona) return
  g.persona.history.push({ week, text, kind })
  if (g.persona.history.length > 10) g.persona.history.shift()
}

export function weeklyLivingWorld(state: GameState, rng: Rng): void {
  weeklyEconomy(state, rng)
  weeklyElection(state, rng)
  weeklyStorylines(state, rng)
}

/** Live storylines a player can act on, newest first. */
export function liveStorylines(state: GameState): Storyline[] {
  return state.world.storylines.filter((s) => !s.done).sort((a, b) => b.startedWeek - a.startedWeek)
}

export function storyStageText(state: GameState, s: Storyline): string {
  const t = STORY_TEMPLATES.find((x) => x.id === s.templateId)
  const st = t?.stages[s.stage]
  return st ? fill(st.headline, s, state) : s.title
}

/** Re-export for the UI: how an election candidate was treated on the show. */
export { framingOf }
