import { clamp, type Rng } from '../rng'
import type { Booking, GameState, Guest, IndustryEvent, IndustryEventKind, PendingDecision } from '../types'
import { availableCash } from './assets'
import { careerStage } from './stages'
import { mayPost } from './socialMedia'
import { addRep, credibility, log, newId, remember } from './util'
import { playerRank } from './util'
import { gainXp } from './personal'
import { audienceShock } from './audience'

/**
 * 2.0 Phase 10: multi-stage industry events (spec §24): conferences, award ceremonies, charity
 * fundraisers, panel episodes and live debates, and offers from big (fictional) media companies.
 * Each is offered as a decision, may happen weeks later, and resolves with consequences.
 * Only fictional, unprotected guests are ever put on a panel or debate.
 */

const CONFERENCES = ['PodSummit', 'Audio Futures Expo', 'The Creator Economy Forum', 'Spoken Word Week', 'Mic Drop Conference']
const AWARDS = ['the Golden Mic Awards', 'the Audio Excellence Awards', 'the Listener’s Choice Awards']
const MEDIA_COS = ['Horizon Media Group', 'Atlas Streaming', 'Northlight Studios', 'Crestwave Audio']
const CHARITIES = ['a children’s literacy charity', 'a local food bank', 'a mental-health helpline', 'a veterans’ support group', 'a hospital fundraiser']

export function eventStageNeeded(kind: IndustryEventKind): number {
  return { conference: 1, charity: 2, debate: 2, awards: 3, mediaOffer: 4 }[kind]
}

function quality13(state: GameState): number {
  const r = state.episodes.slice(-13)
  return r.length ? r.reduce((s, e) => s + e.metrics.quality, 0) / r.length : 0
}

function openEvent(state: GameState): IndustryEvent | undefined {
  return state.events.find((e) => e.stage === 'offered' || e.stage === 'accepted')
}

function decision(state: GameState, ev: IndustryEvent, title: string, body: string, options: { id: string; label: string; hint: string }[]): void {
  const d: PendingDecision = { id: newId(state, 'd'), templateId: `event:${ev.id}`, title, body, week: state.week, expiresWeek: state.week + 2, options }
  state.decisions.push(d)
}

/** Two fictional guests on opposite sides of an issue, both reachable for this show. */
export function debatePair(state: GameState, rng: Rng): [Guest, Guest] | null {
  const reach = Math.min(92, 20 + Math.log10(state.audience.totalListeners + 10) * 13)
  const pool = state.guests.filter((g) => mayPost(g) && (g.persona?.status ?? 'active') === 'active' && g.fame <= reach && g.fame >= 20 && !state.bookings.some((b) => b.guestId === g.id && b.status === 'scheduled'))
  const left = pool.filter((g) => g.politics.economic + g.politics.social < -0.5)
  const right = pool.filter((g) => g.politics.economic + g.politics.social > 0.5)
  if (!left.length || !right.length) return null
  // pick the side order by coin flip so neither side is always the main guest
  const a = rng.pick(left)
  const shared = right.filter((g) => g.interests.some((t) => a.interests.includes(t)))
  const b = rng.pick(shared.length ? shared : right)
  return rng.chance(0.5) ? [a, b] : [b, a]
}

export function weeklyEvents(state: GameState, rng: Rng): void {
  // happen on their week
  for (const ev of state.events) {
    if (ev.stage !== 'accepted' || ev.eventWeek > state.week) continue
    if (ev.kind === 'conference') resolveConference(state, ev, rng)
    else if (ev.kind === 'awards') resolveAwards(state, ev, rng)
    else if (ev.kind === 'debate') ev.stage = 'done' // the booking carries it from here
  }
  for (const ev of state.events) if (ev.stage === 'offered' && !state.decisions.some((d) => d.templateId === `event:${ev.id}`)) ev.stage = 'expired'
  if (state.events.length > 40) state.events = state.events.slice(-40)
  if (openEvent(state) || !rng.chance(0.07)) return
  const stage = careerStage(state)
  const kinds = (['conference', 'charity', 'debate', 'awards', 'mediaOffer'] as IndustryEventKind[]).filter((k) => stage >= eventStageNeeded(k))
  if (!kinds.length) return
  const kind = rng.pick(kinds)
  const last = Math.max(-999, ...state.events.filter((e) => e.kind === kind).map((e) => e.week))
  if (state.week - last < 26) return
  offer(state, kind, rng)
}

export function offer(state: GameState, kind: IndustryEventKind, rng: Rng): IndustryEvent | null {
  const L = state.audience.totalListeners
  const id = newId(state, 'ev')
  if (kind === 'conference') {
    const name = rng.pick(CONFERENCES)
    const cost = Math.round(400 + Math.min(4_000, L * 0.01))
    const ev: IndustryEvent = { id, kind, title: name, stage: 'offered', week: state.week, eventWeek: state.week + rng.int(3, 6), cost }
    state.events.push(ev)
    const canSpeak = state.fame >= 30
    decision(state, ev, `🎤 ${name} is coming up`, `The big industry conference is in ${ev.eventWeek - state.week} weeks. A ticket and travel cost ${money(cost)}.${canSpeak ? ' They have also asked you to speak (free entry).' : ''}`, [
      ...(canSpeak ? [{ id: 'speak', label: 'Give a talk', hint: 'Free; public speaking decides how it lands' }] : []),
      { id: 'attend', label: `Attend (${money(cost)})`, hint: 'Meet people: contacts and industry reputation' },
      { id: 'skip', label: 'Skip it', hint: 'Nothing changes' },
    ])
    return ev
  }
  if (kind === 'awards') {
    const q = quality13(state)
    if (q < 66 || state.episodes.length < 13) return null
    const name = rng.pick(AWARDS)
    const ev: IndustryEvent = { id, kind, title: name, stage: 'offered', week: state.week, eventWeek: state.week + rng.int(2, 5), cost: 1_500 }
    state.events.push(ev)
    decision(state, ev, `🏆 Nominated at ${name}`, `${state.podcast.name} is up for Show of the Year. The ceremony is in ${ev.eventWeek - state.week} weeks; going costs ${money(1_500)}.`, [
      { id: 'attend', label: `Go to the ceremony (${money(1_500)})`, hint: 'Win or lose, being there counts' },
      { id: 'skip', label: 'Stay home', hint: 'You could still win, with less fanfare' },
    ])
    return ev
  }
  if (kind === 'charity') {
    const cause = rng.pick(CHARITIES)
    const ev: IndustryEvent = { id, kind, title: `Fundraiser for ${cause}`, stage: 'offered', week: state.week, eventWeek: state.week, cost: 0, data: { cause } }
    state.events.push(ev)
    const pledge = Math.round(Math.min(25_000, 500 + L * 0.02))
    ev.data!.pledge = pledge
    decision(state, ev, '💝 Host a charity fundraiser?', `Listeners could raise money for ${cause} (fictional). You would host a special episode and match the first ${money(pledge)} yourself.`, [
      { id: 'match', label: `Host and match (${money(pledge)})`, hint: 'Goodwill with the public, sponsors and fans' },
      { id: 'host', label: 'Host without matching', hint: 'Smaller goodwill' },
      { id: 'decline', label: 'Not this time', hint: 'Nothing changes' },
    ])
    return ev
  }
  if (kind === 'debate') {
    const pair = debatePair(state, rng)
    if (!pair) return null
    const live = careerStage(state) >= 3
    const [a, b] = pair
    const venue = live ? Math.round(2_000 + Math.min(20_000, L * 0.01)) : 0
    const fees = a.appearanceCost + b.appearanceCost
    const ev: IndustryEvent = { id, kind, title: `${live ? 'Live debate' : 'Panel'}: ${a.name} and ${b.name}`, stage: 'offered', week: state.week, eventWeek: state.week + rng.int(2, 4), cost: venue + fees, guestIds: [a.id, b.id], data: { live: live ? 1 : 0, venue, fees } }
    state.events.push(ev)
    decision(state, ev, live ? '🎙️ Host a live debate?' : '🎙️ Host a two-guest panel?', `${a.name} and ${b.name} see things very differently and have both agreed to sit down together on your show${live ? ' in front of a live audience' : ''}. Their fees total ${money(fees)}${live ? `, and the venue costs ${money(venue)}` : ''}. Keeping it fair is up to you.`, [
      { id: 'host', label: `Book it (${money(fees + venue)})`, hint: 'A big episode if you keep it fair; a mess if you don’t' },
      { id: 'decline', label: 'Pass', hint: 'Nothing changes' },
    ])
    return ev
  }
  // mediaOffer
  const co = rng.pick(MEDIA_COS)
  const { profit } = weeklyProfitEstimate(state)
  const upfront = Math.round(Math.max(150_000, profit * 40))
  const ev: IndustryEvent = { id, kind, title: `${co} exclusive deal`, stage: 'offered', week: state.week, eventWeek: state.week, cost: 0, data: { upfront, co } }
  state.events.push(ev)
  decision(state, ev, `💼 ${co} wants your show exclusively`, `${co} (fictional) offers ${money(upfront)} up front for one year of exclusive distribution on their app. Money now, but some listeners won’t follow you there and they will want a say in the show.`, [
    { id: 'accept', label: `Take the ${money(upfront)}`, hint: 'Lose some reach and independence for a year' },
    { id: 'decline', label: 'Stay independent', hint: 'Nothing changes' },
  ])
  return ev
}

function weeklyProfitEstimate(state: GameState): { profit: number } {
  const rows = state.finance.weeklyLedger.slice(-8)
  if (!rows.length) return { profit: 0 }
  const p = rows.reduce((s, r) => s + Object.entries(r.income).filter(([k]) => k !== 'dayJob').reduce((a, [, v]) => a + v, 0) - Object.values(r.expenses).reduce((a, v) => a + v, 0), 0)
  return { profit: p / rows.length }
}

export function isEventDecision(templateId: string): boolean { return templateId.startsWith('event:') }

export function resolveEventDecision(state: GameState, templateId: string, optionId: string): string {
  const ev = state.events.find((e) => `event:${e.id}` === templateId)
  if (!ev || ev.stage !== 'offered') return 'That offer has passed.'
  const decline = () => { ev.stage = 'declined'; return 'You passed.' }
  switch (ev.kind) {
    case 'conference':
      if (optionId === 'skip') return decline()
      if (optionId === 'attend') {
        if (availableCash(state) < ev.cost) return decline() + ' (You couldn’t afford it.)'
        state.finance.cash -= ev.cost; state.finance.totalSpent += ev.cost
      } else ev.cost = 0
      ev.stage = 'accepted'; ev.data = { ...(ev.data ?? {}), mode: optionId }
      return `See you at ${ev.title}.`
    case 'awards':
      ev.stage = 'accepted'; ev.data = { ...(ev.data ?? {}), mode: optionId }
      if (optionId === 'attend') {
        if (availableCash(state) < ev.cost) { ev.data.mode = 'skip'; return 'You couldn’t afford the trip; you’ll watch from home.' }
        state.finance.cash -= ev.cost; state.finance.totalSpent += ev.cost
        return 'You’ll be there on the night.'
      }
      return 'You’ll watch from home.'
    case 'charity': return resolveCharity(state, ev, optionId)
    case 'debate': {
      if (optionId !== 'host') return decline()
      if (availableCash(state) < ev.cost) return decline() + ' (Not enough uncommitted cash.)'
      const [a, b] = ev.guestIds ?? []
      const ga = state.guests.find((g) => g.id === a)
      const gb = state.guests.find((g) => g.id === b)
      if (!ga || !gb || !mayPost(ga) || !mayPost(gb)) return decline()
      const venue = Number(ev.data?.venue ?? 0)
      if (venue) { state.finance.cash -= venue; state.finance.totalSpent += venue }
      const themes = [ga.interests.find((t) => gb.interests.includes(t)) ?? ga.interests[0], gb.interests[0]].filter((t, i, arr) => arr.indexOf(t) === i)
      const bk: Booking = { id: newId(state, 'b'), guestId: ga.id, week: ev.eventWeek, feePaid: ga.appearanceCost + gb.appearanceCost, agreedThemes: themes, conditions: [ev.data?.live ? 'Live debate' : 'Two-guest panel'], status: 'scheduled', isLegend: false, coGuestIds: [gb.id], live: !!ev.data?.live }
      state.bookings.push(bk)
      remember(state, ga.id, 'Agreed to a debate on your show.', 2)
      remember(state, gb.id, 'Agreed to a debate on your show.', 2)
      ev.stage = 'accepted'
      return `Booked: ${ev.title}.`
    }
    case 'mediaOffer': {
      if (optionId !== 'accept') return decline()
      const up = Number(ev.data?.upfront ?? 0)
      state.finance.cash += up; state.finance.totalEarned += up
      state.flags.exclusiveDealUntil = state.week + 52
      audienceShock(state, -0.12)
      addRep(state, 'podcastIndustry', 2)
      addRep(state, 'listeners', -4)
      ev.stage = 'done'; ev.outcome = 'accepted'
      log(state, 'money', `Signed with ${ev.data?.co}: ${money(up)} for a year of exclusivity.`)
      return `You signed. ${money(up)} lands in the bank; some listeners didn’t follow.`
    }
  }
  return 'Done.'
}

function resolveCharity(state: GameState, ev: IndustryEvent, optionId: string): string {
  if (optionId === 'decline') { ev.stage = 'declined'; return 'You passed.' }
  const pledge = Number(ev.data?.pledge ?? 0)
  const match = optionId === 'match' && state.finance.cash >= pledge
  if (match) { state.finance.cash -= pledge; state.finance.totalSpent += pledge }
  const loyal = state.audience.segments.reduce((s, seg) => s + seg.loyal, 0)
  const raised = Math.round(loyal * 0.4 * (0.5 + credibility(state) / 100) + (match ? pledge * 1.5 : 0))
  addRep(state, 'generalPublic', match ? 4 : 2)
  addRep(state, 'sponsors', match ? 3 : 1)
  for (const seg of state.audience.segments) seg.trust = clamp(seg.trust + (match ? 2 : 1), 0, 100)
  state.player.energy = clamp(state.player.energy - 8, 0, 100)
  ev.stage = 'done'; ev.outcome = `raised ${raised}`
  state.flags.charityRaised = ((state.flags.charityRaised as number) ?? 0) + raised
  state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${state.podcast.name} listeners raise ${money(raised)} for charity`, body: 'A simulated fundraiser; no real money moved. (Fictional.)', kind: 'player' })
  return `Your listeners raised ${money(raised)} (simulated).`
}

function resolveConference(state: GameState, ev: IndustryEvent, rng: Rng): void {
  const speak = ev.data?.mode === 'speak'
  state.player.energy = clamp(state.player.energy - 10, 0, 100)
  const reach = Math.min(90, 25 + Math.log10(state.audience.totalListeners + 10) * 12)
  const pool = state.guests.filter((g) => mayPost(g) && g.fame <= reach)
  const met = rng.int(2, 4) + (speak ? 1 : 0)
  for (let i = 0; i < met && pool.length; i++) remember(state, rng.pick(pool).id, `Met at ${ev.title}.`, 4, 1, 2)
  addRep(state, 'podcastIndustry', 2)
  gainXp(state, 'networking', 40)
  let text = `You worked the room at ${ev.title} and met ${met} people worth knowing.`
  if (speak) {
    const good = rng.chance(clamp(0.3 + state.player.skills.publicSpeaking / 120, 0.2, 0.9))
    if (good) { state.fame = clamp(state.fame + 1.5, 0, 100); addRep(state, 'podcastIndustry', 3); text += ' Your talk was the buzz of the day.' }
    else { addRep(state, 'podcastIndustry', -1); text += ' Your talk fell a little flat.' }
    gainXp(state, 'publicSpeaking', 40)
  }
  ev.stage = 'done'; ev.outcome = text
  log(state, 'good', text)
}

function resolveAwards(state: GameState, ev: IndustryEvent, rng: Rng): void {
  const q = quality13(state)
  const rank = playerRank(state)
  const p = clamp(0.15 + (q - 66) / 40 + credibility(state) / 400 + (rank <= 25 ? 0.15 : 0), 0.05, 0.85)
  const won = rng.chance(p)
  const attended = ev.data?.mode === 'attend'
  if (won) {
    state.fame = clamp(state.fame + (attended ? 3 : 1.5), 0, 100)
    addRep(state, 'podcastIndustry', attended ? 5 : 3)
    addRep(state, 'sponsors', 3)
    state.flags.awardsWon = ((state.flags.awardsWon as number) ?? 0) + 1
    state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${state.podcast.name} wins Show of the Year at ${ev.title}`, body: 'A fictional award. (Fictional.)', kind: 'player' })
    ev.outcome = 'won'
    log(state, 'good', `🏆 You won Show of the Year at ${ev.title}!`)
  } else {
    if (attended) addRep(state, 'podcastIndustry', 1)
    ev.outcome = 'lost'
    log(state, 'info', `You didn’t win at ${ev.title}${attended ? ', but the night was good for contacts' : ''}.`)
  }
  ev.stage = 'done'
}

function money(n: number): string { return '$' + Math.round(n).toLocaleString('en-US') }

// ---- player-built panels (two guests in one episode) ----

export const PANEL_STAGE = 2
export const CO_GUEST_FEE_SHARE = 0.6

/** Fictional, unprotected guests who know your show and could join a booked guest. */
export function coGuestCandidates(state: GameState, b: Booking, limit = 6): Guest[] {
  if (b.isLegend || b.coGuestIds?.length || b.status !== 'scheduled') return []
  const appeared = new Set(state.episodes.map((e) => e.guestId).filter(Boolean) as string[])
  return state.guests
    .filter((g) => g.id !== b.guestId && mayPost(g) && (g.persona?.status ?? 'active') === 'active')
    .filter((g) => appeared.has(g.id) || (state.relationships[g.id]?.trust ?? 0) >= 20)
    .filter((g) => !state.bookings.some((x) => x.status === 'scheduled' && (x.guestId === g.id || x.coGuestIds?.includes(g.id))))
    .sort((a, c) => (state.relationships[c.id]?.trust ?? 0) - (state.relationships[a.id]?.trust ?? 0))
    .slice(0, limit)
}

export function coGuestFee(g: Guest): number {
  return Math.round(g.appearanceCost * CO_GUEST_FEE_SHARE)
}

export function addCoGuest(state: GameState, bookingId: string, guestId: string): string | null {
  if (careerStage(state) < PANEL_STAGE) return 'Two-guest panels open at the established-creator stage (10,000 listeners).'
  const b = state.bookings.find((x) => x.id === bookingId)
  if (!b || b.status !== 'scheduled') return 'That booking is not open.'
  if (b.isLegend) return 'The final interview is one on one.'
  if (b.coGuestIds?.length) return 'This episode already has a second guest.'
  const g = state.guests.find((x) => x.id === guestId)
  if (!g || !coGuestCandidates(state, b, 999).some((x) => x.id === guestId)) return 'They can’t join this episode.'
  const fee = coGuestFee(g)
  if (availableCash(state) < fee) return 'Their fee is ' + money(fee) + '.'
  state.finance.cash -= fee
  state.finance.totalSpent += fee
  b.coGuestIds = [guestId]
  log(state, 'info', '👥 ' + g.name + ' will join ' + (state.guests.find((x) => x.id === b.guestId)?.name ?? 'your guest') + ' as a second guest (' + money(fee) + ').')
  return null
}
