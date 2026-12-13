import { clamp, type Rng } from '../rng'
import type { Competitor, GameState, Guest } from '../types'
import { addLife, chronicle } from './livingWorld'
import { addRep, addTrait, guestById, isProtected, log, newId, remember } from './util'
import { generateCompetitors } from '../content/competitors'
import { guestCategoryToCat } from './audience'
import { THEMES } from '../content/themes'
import { rivalExclusive } from './market'

/**
 * Guests' lives (2.0). Fictional guests change over time: they rise and fall, win awards,
 * change careers, enter politics, launch companies, get into (fictional) trouble, fall out and
 * make up, step away, retire, or start their own shows. Protected people (licensed real people
 * and the Legend) never get invented events. See docs/GUEST_SYSTEM.md.
 */

export function isAvailable(state: GameState, g: Guest): boolean {
  const p = g.persona
  if (!p) return true
  if (p.status === 'retired') return false
  if (p.awayUntil !== undefined && p.awayUntil > state.week) return false
  if (rivalExclusive(state, g.id)) return false
  return true
}

export function unavailableReason(state: GameState, g: Guest): string | null {
  const p = g.persona
  if (!p) return null
  if (p.status === 'retired') return `${g.name} has retired from public life.`
  if (p.awayUntil !== undefined && p.awayUntil > state.week) return `${g.name} is away and not taking interviews for ${p.awayUntil - state.week} more weeks.`
  const ex = rivalExclusive(state, g.id)
  if (ex) return `${g.name} is under an exclusive deal with ${state.competitors.find((c) => c.id === ex.rivalId)?.name ?? 'another show'} for ${ex.until - state.week} more weeks.`
  return null
}

/** Called when a guest appears on the player's show. */
export function recordAppearance(state: GameState, g: Guest): void {
  if (g.persona && !g.persona.firstOnPlayerShow) g.persona.firstOnPlayerShow = { week: state.week, fame: g.fame }
}

/** "You had me on before anyone knew who I was." */
export function earlySupport(g: Guest): number {
  const f = g.persona?.firstOnPlayerShow
  if (!f) return 0
  return Math.max(0, g.fame - f.fame)
}

function news(state: GameState, headline: string, body = ''): void {
  state.news.push({ id: newId(state, 'n'), week: state.week, headline, body, kind: 'industry' })
  if (state.news.length > 200) state.news.splice(0, state.news.length - 200)
}

/** Recent framing of a guest on your show (for guilt or credit by association). */
function recentFraming(state: GameState, guestId: string, weeks = 16) {
  return state.episodes.filter((e) => e.guestId === guestId && state.week - e.week <= weeks).map((e) => e.framing ?? 'neutral')
}

function controversy(state: GameState, g: Guest, rng: Rng): void {
  const kinds = ['a leaked private message', 'a disastrous live interview', 'a business dispute', 'an old post resurfacing', 'a falling-out with a collaborator']
  const k = rng.pick(kinds)
  g.controversy = clamp(g.controversy + rng.int(8, 18), 0, 100)
  g.fame = clamp(g.fame + rng.int(-3, 4), 1, 99)
  g.professionalReputation = clamp(g.professionalReputation - rng.int(4, 10), 0, 100)
  addLife(g, state.week, `Caught up in a controversy over ${k}.`, 'controversy')
  news(state, `${g.name} faces criticism over ${k}`, 'A fictional controversy. Shows that recently hosted them are being asked about it.')
  // association: endorsing or promoting them recently now costs you; having challenged them helps
  const fr = recentFraming(state, g.id)
  if (fr.some((f) => f === 'endorse' || f === 'promote')) {
    addTrait(state, 'independence', -2)
    addRep(state, 'journalists', -2)
    addRep(state, 'sponsors', -1.5)
    log(state, 'bad', `You recently championed ${g.name}; reporters are asking about it.`)
  } else if (fr.some((f) => f === 'challenge' || f === 'investigate')) {
    addRep(state, 'journalists', 2)
    addTrait(state, 'accuracy', 1)
    log(state, 'good', `Your tough interview with ${g.name} is being re-shared as their controversy grows.`)
  }
}

function startShow(state: GameState, g: Guest, rng: Rng): void {
  const base = generateCompetitors(rng.int(1, 1e9), 2)[1]
  const c: Competitor = {
    ...base,
    id: newId(state, 'c'),
    name: `${g.name.split(' ')[0]}${rng.pick([' Unfiltered', ' Talks', '’s Table', ' After Hours', ' Uncut'])}`,
    host: g.name,
    categoryId: guestCategoryToCat(g.category),
    listeners: Math.round(2_000 + g.fame * g.fame * rng.range(15, 40)),
    quality: Math.round(clamp(40 + g.interviewAbility * 0.4, 20, 90)),
    politics: { ...g.politics },
    hostGuestId: g.id,
    recentGuests: [],
  }
  state.competitors.push(c)
  if (g.persona) g.persona.status = 'podcasting'
  addLife(g, state.week, `Launched a podcast, ${c.name}.`, 'podcast')
  news(state, `${g.name} launches a podcast: ${c.name}`, 'A new rival enters the market.')
  chronicle(state, `${g.name} started a rival show, ${c.name}`, 'guest')
  // a friend of the show may bring their audience with them
  const r = state.relationships[g.id]
  if (r && r.friendship > 30) log(state, 'info', `${g.name}, a friend of your show, started their own podcast. Cross-promotion could help you both.`)
}

/** One life event for one guest. */
function lifeEvent(state: GameState, g: Guest, rng: Rng): void {
  const p = g.persona!
  const roll = rng.next()
  // guests with a scheduled booking on your show keep their date (cancellations are a booking-market matter)
  const committed = state.bookings.some((b) => b.guestId === g.id && b.status === 'scheduled')
  const amb = p.ambition
  if (roll < 0.22) {
    // breakout or slide
    const up = rng.chance(0.45 + amb * 0.3 + (g.category === 'emerging' ? 0.15 : 0))
    const d = up ? rng.int(4, g.fame < 30 ? 14 : 8) : -rng.int(3, 8)
    g.fame = clamp(g.fame + d, 1, 99)
    g.influence = clamp(g.influence + d * 0.6, 0, 100)
    if (up && d >= 10) { addLife(g, state.week, 'Had a breakout moment.', 'rise'); news(state, `${g.name} is having a moment`, 'Their profile has jumped.') }
  } else if (roll < 0.32) {
    g.fame = clamp(g.fame + rng.int(4, 9), 1, 99)
    g.professionalReputation = clamp(g.professionalReputation + 6, 0, 100)
    addLife(g, state.week, 'Won a major award.', 'award')
    news(state, `${g.name} wins a major award`, 'A fictional honour for their work.')
  } else if (roll < 0.42) {
    g.promoUntil = state.week + rng.int(6, 12)
    addLife(g, state.week, 'Launched a new project.', 'launch')
  } else if (roll < 0.5 && !isProtected(g)) {
    controversy(state, g, rng)
  } else if (roll < 0.57) {
    // career change
    const t = rng.pick(THEMES)
    if (!g.interests.includes(t.id)) g.interests = [...g.interests.slice(-4), t.id]
    p.career = rng.pick(['consultant', 'commentator', 'author', 'investor', 'producer', 'teacher'])
    addLife(g, state.week, `Changed careers to become a ${p.career}.`, 'career')
  } else if (roll < 0.62 && (g.category === 'activist' || g.category === 'entrepreneur' || g.category === 'athlete' || g.category === 'actor' || g.category === 'journalist')) {
    p.status = 'politics'
    p.career = 'political candidate'
    if (!g.interests.includes('elections')) g.interests = [...g.interests.slice(-4), 'elections']
    addLife(g, state.week, 'Entered politics.', 'politics')
    news(state, `${g.name} enters politics`, 'A surprise move for the fictional public figure.')
  } else if (roll < 0.7) {
    // fall out or make up with someone in their circle
    const other = guestById(state, rng.pick(g.connections.length ? g.connections : ['none']))
    if (other && !isProtected(other)) {
      const key = [g.id, other.id].sort().join('|')
      const tie = state.ties.find((t) => [t.a, t.b].sort().join('|') === key)
      if (tie && tie.kind === 'feud') {
        state.ties = state.ties.filter((t) => t !== tie)
        addLife(g, state.week, `Made peace with ${other.name}.`, 'reconcile'); addLife(other, state.week, `Made peace with ${g.name}.`, 'reconcile')
        news(state, `${g.name} and ${other.name} bury the hatchet`)
      } else if (!tie) {
        state.ties.push({ a: g.id, b: other.id, kind: 'feud', strength: rng.int(40, 80), since: state.week, public: true, cause: rng.pick(['a public argument', 'a business split', 'a credit dispute']) })
        addLife(g, state.week, `Fell out with ${other.name}.`, 'feud'); addLife(other, state.week, `Fell out with ${g.name}.`, 'feud')
        news(state, `${g.name} and ${other.name} fall out publicly`)
      }
    }
  } else if (roll < 0.78 && !committed && !g.isLegendCircle) {
    p.awayUntil = state.week + rng.int(4, 16)
    addLife(g, state.week, rng.pick(['Stepped away to work on a big project.', 'Took time off for family.', 'Went abroad for work.']), 'away')
  } else if (roll < 0.84 && !committed && !g.isLegendCircle && g.fame > 45 && rng.chance(0.4)) {
    p.status = 'retired'
    addLife(g, state.week, 'Retired from public life.', 'retire')
    news(state, `${g.name} retires from public life`)
    chronicle(state, `${g.name} retired`, 'guest')
  } else if (roll < 0.9 && g.fame > 30 && g.interviewAbility > 55 && p.status === 'active' && state.competitors.filter((c) => c.hostGuestId && c.status === 'active').length < 8) {
    startShow(state, g, rng)
  } else {
    g.fame = clamp(g.fame + rng.normal() * 2, 1, 99)
  }
}

/** Weekly: a handful of guests live a little. */
export function weeklyGuestLife(state: GameState, rng: Rng): void {
  const pool = state.guests.filter((g) => g.persona && !isProtected(g) && g.persona.status !== 'retired')
  if (!pool.length) return
  const n = rng.int(1, 3)
  for (let i = 0; i < n; i++) if (rng.chance(0.55)) lifeEvent(state, rng.pick(pool), rng)
  for (const g of pool) {
    if (g.persona!.awayUntil !== undefined && g.persona!.awayUntil <= state.week) delete g.persona!.awayUntil
    // grateful guests: someone you hosted early has made it
    const rise = earlySupport(g)
    if (rise >= 20 && !state.flags[`grateful-${g.id}`]) {
      state.flags[`grateful-${g.id}`] = true
      remember(state, g.id, 'Remembers you had them on before they were famous.', 15, 8, 10)
      log(state, 'milestone', `${g.name} is a big name now, and remembers you had them on early.`)
      chronicle(state, `${g.name} became famous after appearing on your show early`, 'guest')
    }
  }
}
