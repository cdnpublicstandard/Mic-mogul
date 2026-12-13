import { clamp, hashSeed, Rng } from '../rng'
import type { Episode, FeedKind, FeedPost, GameState, Guest, SocialReply, SocialState } from '../types'
import { THEME_BY_ID } from '../content/themes'
import { SPONSOR_BY_ID } from '../content/economy'
import { audienceShock } from './audience'
import { openCrisis } from './crisis'
import { trendingTopics } from './topics'
import { addRep, addTrait, guestById, isProtected, log, newId, rel, themeName } from './util'

/**
 * 2.0 Phase 9: the show's social media (simulated). See docs/SOCIAL_MEDIA.md.
 *
 * Every post comes from a fictional account: invented fans, critics, trolls, communities,
 * fictional rival shows, sponsors (fictional brands) and fictional guests. Nothing is ever
 * posted as, or attributed to, a real person or a protected guest (the Legend, or anyone
 * behind the licensing flag). Posts are generated from what actually happened in the game,
 * on their own random stream, so the rest of the simulation is not shifted by them.
 */

export const MAX_FEED = 30
export const REPLIES_PER_WEEK = 5
export const REPLY_ENERGY = 1
export const CLIP_ENERGY = 3
export const POLL_GAP = 4
export const STATEMENT_GAP = 3

export function emptySocial(followers = 0): SocialState {
  return { followers, sentiment: 0, community: 0, feed: [], repliesThisWeek: 0, clippedEpisodes: [], promoted: [], poll: null, pollTheme: null, lastStatementWeek: -99 }
}

const FIRST = ['Dana', 'Marco', 'Priya', 'Jules', 'Tobias', 'Wren', 'Hal', 'Imani', 'Ollie', 'Rosa', 'Kai', 'Bea', 'Nico', 'Saoirse', 'Theo', 'Mina', 'Ezra', 'Lula', 'Ravi', 'Greta', 'Abe', 'Yara', 'Fitz', 'Noor']
const LAST = ['Quill', 'Ashdown', 'Pell', 'Varga', 'Moreau', 'Okafor', 'Lindqvist', 'Brannigan', 'Tsai', 'Delacroix', 'Penhale', 'Rook', 'Mbeki', 'Castell', 'Haverly', 'Szabo', 'Ferro', 'Ng', 'Whitlow', 'Abara']
const HANDLE_STYLE = ['{f}{l}', '{f}_listens', 'the_{f}{l}', '{f}.{l}', 'pod_{f}', '{f}{n}', '{l}_on_air']
const COMMUNITIES = ['r/MicDrop fans', 'The Late Listeners Club', 'Episode Notes Discord', 'Commute Crew', 'Second Listen Society']
const CRITIC_OUTLETS = ['Pod Watch (fictional)', 'The Static Review', 'Clipboard Media Review', 'Earshot Weekly']

function fakePerson(r: Rng): { author: string; handle: string } {
  const f = r.pick(FIRST)
  const l = r.pick(LAST)
  const handle = r.pick(HANDLE_STYLE).replace('{f}', f.toLowerCase()).replace('{l}', l.toLowerCase()).replace('{n}', String(r.int(2, 99)))
  return { author: `${f} ${l}`, handle: `@${handle}` }
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18)

function socialRng(state: GameState, tag: string): Rng {
  const n = state.social?.feed.length ?? 0
  return new Rng(hashSeed(`${state.seed}:${state.week}:${n}:social:${tag}`))
}

function push(state: GameState, p: Omit<FeedPost, 'id' | 'week' | 'expires'> & { expires?: number }): FeedPost {
  const post: FeedPost = { id: newId(state, 'p'), week: state.week, expires: state.week + 2, ...p }
  state.social.feed.unshift(post)
  if (state.social.feed.length > MAX_FEED) state.social.feed.length = MAX_FEED
  return post
}

/** True if a guest may appear as the author of a post (fictional, not protected). */
export function mayPost(g: Guest | undefined): g is Guest {
  return !!g && !isProtected(g) && !g.isLegendCircle
}

const addSent = (state: GameState, d: number) => { state.social.sentiment = clamp(state.social.sentiment + d, -100, 100) }
// gains get harder as the community grows
const addCommunity = (state: GameState, d: number) => { const c = state.social.community; state.social.community = clamp(c + (d > 0 ? d * (1 - c / 110) : d), 0, 100) }
const addFollowers = (state: GameState, n: number) => { state.social.followers = Math.max(0, Math.round(state.social.followers + n)) }

/** Reactions to a freshly published episode. Called from publish. */
export function onEpisodeSocial(state: GameState, ep: Episode): void {
  if (!state.social) return
  const r = socialRng(state, `ep:${ep.id}`)
  const m = ep.metrics
  const L = state.audience.totalListeners
  const reach = clamp(Math.round(m.viral * 0.6 + Math.log10(L + 10) * 6), 1, 100)
  const theme = themeName(ep.themes[0] ?? '').toLowerCase() || 'this one'
  const g = ep.guestId ? guestById(state, ep.guestId) : undefined
  // promoted ahead of time: people were waiting for it
  const promotedId = state.bookings.find((b) => b.guestId === ep.guestId && b.status === 'completed' && state.social.promoted.includes(b.id) && b.recordedWeek !== undefined && state.week - b.recordedWeek <= 2)
  if (promotedId) addFollowers(state, Math.max(5, L * 0.004))
  if (m.quality >= 58 || m.entertainment >= 60) {
    const who = fakePerson(r)
    push(state, { kind: 'fan', ...who, tone: 'positive', reach, episodeId: ep.id, text: r.pick([`#${ep.number} might be your best yet. That bit about ${theme}!`, `Listened twice. ${g ? g.name.split(' ')[0] + ' was' : 'You were'} on fire in #${ep.number}.`, `Sending #${ep.number} to everyone I know.`, `Finally someone talking about ${theme} like adults.`]) })
    addSent(state, 2)
  }
  if (m.quality < 42) {
    const who = fakePerson(r)
    push(state, { kind: 'critic', ...who, tone: 'negative', reach: Math.round(reach * 0.6), valid: true, episodeId: ep.id, text: r.pick([`#${ep.number} felt phoned in. What happened?`, `Not your best. The ${theme} episode wandered all over.`]) })
    addSent(state, -2)
  }
  // fair criticism from what actually happened on air
  if ((ep.misinformation ?? 0) > 0) {
    push(state, { kind: 'critic', author: r.pick(CRITIC_OUTLETS), handle: '@' + slug(r.pick(CRITIC_OUTLETS)), tone: 'negative', reach: clamp(reach + 15, 0, 100), valid: true, episodeId: ep.id, text: `A claim in #${ep.number} went unchallenged and doesn’t hold up. Will the show correct it? (Fictional review.)`, expires: state.week + 3 })
    addSent(state, -4)
  }
  if (ep.headlineStyle === 'sensational' && m.credibility < 50) {
    const who = fakePerson(r)
    push(state, { kind: 'critic', ...who, tone: 'negative', reach: Math.round(reach * 0.5), valid: true, episodeId: ep.id, text: `That headline for #${ep.number} is pure clickbait. The episode doesn’t deliver it.` })
    addSent(state, -1.5)
  }
  if (m.controversy >= 45) {
    const who = fakePerson(r)
    push(state, { kind: 'troll', ...who, handle: `@${r.pick(['real', 'truth', 'woke', 'based', 'anon'])}${r.int(1000, 9999)}`, tone: 'negative', reach: Math.round(reach * 0.7), episodeId: ep.id, text: r.pick(['Unsubscribed. You’ve lost it.', 'Imagine platforming this. Embarrassing.', 'Ratio. Nobody asked.', 'This show is everything wrong with podcasts.']) })
    addSent(state, -1)
    if (m.viral > 40) addFollowers(state, L * 0.002) // controversy travels
  }
  // the fictional guest reacts (never a protected guest)
  if (mayPost(g)) {
    const sat = m.guestSatisfaction
    push(state, { kind: 'guest', author: g.name, handle: '@' + slug(g.name), guestId: g.id, tone: sat >= 55 ? 'positive' : sat < 35 ? 'negative' : 'neutral', reach: clamp(Math.round(g.fame * 0.8), 5, 100), episodeId: ep.id, text: sat >= 55 ? r.pick(['Had a blast on the show this week. Go listen!', 'One of the best conversations I’ve had in a while.']) : sat < 35 ? r.pick(['Not how I expected that interview to go. Judge for yourselves.', 'Some of my answers were cut oddly. Disappointed.']) : 'Did a podcast this week. Link below.' })
    if (sat >= 55) addFollowers(state, g.fame * 4 + L * 0.002)
    else if (sat < 35) addSent(state, -2)
  }
  // a sponsor gets nervous about a controversial episode
  if (m.controversy >= 55 && state.sponsors.length) {
    const sp = SPONSOR_BY_ID[state.sponsors[0].sponsorId]
    if (sp) push(state, { kind: 'sponsor', author: `${sp.name} (fictional brand)`, handle: '@' + slug(sp.name), sponsorId: sp.id, tone: 'negative', reach: 30, episodeId: ep.id, text: 'We’re aware of the discussion around this week’s episode and are reviewing our partnerships.' })
  }
  // the audience-voted topic delivered
  const pt = state.social.pollTheme
  if (pt && state.week <= pt.until && ep.themes.includes(pt.id)) {
    addCommunity(state, 4); addSent(state, 3)
    const who = fakePerson(r)
    push(state, { kind: 'community', ...who, tone: 'positive', reach, episodeId: ep.id, text: `They actually did the ${themeName(pt.id).toLowerCase()} episode we voted for. This is why I listen.` })
    state.social.pollTheme = null
  }
}

/** Viral bonus for publishing an episode with a guest you promoted in advance. */
export function promotionBoost(state: GameState, bookingId: string): number {
  return state.social?.promoted.includes(bookingId) ? 6 : 0
}

export function replyOptions(p: FeedPost): SocialReply[] {
  switch (p.kind) {
    case 'fan': case 'community': return ['thank', 'engage', 'ignore']
    case 'critic': return ['clarify', 'apologize', 'engage', 'ignore']
    case 'troll': return ['engage', 'ignore']
    case 'rival': return ['engage', 'thank', 'ignore']
    case 'sponsor': return ['clarify', 'apologize', 'ignore']
    case 'guest': return p.tone === 'negative' ? ['apologize', 'clarify', 'engage', 'ignore'] : ['thank', 'ignore']
    case 'dm': return ['accept', 'decline']
    case 'trend': return ['engage', 'ignore']
    default: return ['ignore']
  }
}

/** Reply to a post. Each post can be answered once; a few replies a week. */
export function replyToPost(state: GameState, postId: string, reply: SocialReply): string | null {
  const s = state.social
  const p = s.feed.find((x) => x.id === postId)
  if (!p) return 'Post not found.'
  if (p.replied) return 'You already responded to that.'
  if (!replyOptions(p).includes(reply)) return 'That response doesn’t fit this post.'
  if (reply !== 'ignore' && reply !== 'decline') {
    if (s.repliesThisWeek >= REPLIES_PER_WEEK) return `You’ve spent enough time online this week (${REPLIES_PER_WEEK} replies).`
    if (state.player.energy < REPLY_ENERGY) return 'Too tired to post.'
    s.repliesThisWeek++
    state.player.energy = clamp(state.player.energy - REPLY_ENERGY, 0, 100)
  }
  p.replied = reply
  const w = 0.5 + p.reach / 100 // bigger posts matter more
  const L = state.audience.totalListeners
  const g = p.guestId ? guestById(state, p.guestId) : undefined
  switch (p.kind) {
    case 'fan': case 'community':
      if (reply === 'thank') { addCommunity(state, 2 * w); addSent(state, 1.5 * w) }
      if (reply === 'engage') { addCommunity(state, 3 * w); addSent(state, 1 * w); addFollowers(state, 3 + L * 0.0008 * w) }
      break
    case 'critic':
      if (reply === 'clarify') {
        if (p.valid) { addTrait(state, 'accuracy', 0.8); addRep(state, 'journalists', 0.8); addSent(state, 3 * w) }
        else addSent(state, 1)
      }
      if (reply === 'apologize') {
        if (p.valid) { addTrait(state, 'honesty', 0.8); addSent(state, 4 * w); addRep(state, 'generalPublic', 0.4) }
        else { addSent(state, -1); addTrait(state, 'professionalism', -0.3) }
      }
      if (reply === 'engage') { addFollowers(state, L * 0.002 * w); addSent(state, p.valid ? -3 * w : 1); addTrait(state, 'professionalism', p.valid ? -0.5 : 0) }
      break
    case 'troll':
      // feeding the trolls: attention, but it costs you with everyone else
      if (reply === 'engage') { addFollowers(state, L * 0.0015 * w); addSent(state, -2.5 * w); addTrait(state, 'professionalism', -0.6) }
      break
    case 'rival':
      if (reply === 'engage') { addFollowers(state, L * 0.003 * w + 10); addSent(state, -0.5); state.flags.publicDebates = ((state.flags.publicDebates as number) ?? 0) + 1; const c = state.competitors.find((x) => x.id === p.competitorId); if (c) c.aggression = clamp(c.aggression + 0.05, 0, 1) }
      if (reply === 'thank') { addRep(state, 'podcastIndustry', 0.6); addSent(state, 0.5) }
      break
    case 'sponsor':
      if (reply === 'clarify') addRep(state, 'sponsors', 1)
      if (reply === 'apologize') { addRep(state, 'sponsors', 1.5); addTrait(state, 'independence', -0.4) }
      break
    case 'guest':
      if (!g) break
      if (reply === 'thank') { rel(state, g.id).friendship += 3; addFollowers(state, g.fame * 2) }
      if (reply === 'apologize') { rel(state, g.id).friendship += 5; rel(state, g.id).trust += 3; addSent(state, 1) }
      if (reply === 'clarify') { rel(state, g.id).trust += 1; addSent(state, 0.5) }
      if (reply === 'engage') { rel(state, g.id).friendship -= 8; addFollowers(state, L * 0.003); addSent(state, -2); addRep(state, 'guests', -0.8) }
      break
    case 'trend':
      if (reply === 'engage') { addFollowers(state, L * 0.0015 + 5); addSent(state, 0.5) }
      break
    case 'dm':
      if (reply === 'accept') return acceptOffer(state, p)
      break
  }
  return null
}

function acceptOffer(state: GameState, p: FeedPost): string | null {
  switch (p.offer) {
    case 'meetup':
      if (state.player.energy < 6) return 'Too tired for a meetup this week.'
      state.player.energy = clamp(state.player.energy - 6, 0, 100)
      addCommunity(state, 10); addSent(state, 3)
      for (const seg of state.audience.segments) seg.loyal = Math.min(seg.listeners, seg.loyal * 1.02)
      log(state, 'good', 'You met fans at a listener meetup. The community is buzzing.')
      break
    case 'collab': {
      if (state.player.energy < 5) return 'Too tired for a collab this week.'
      state.player.energy = clamp(state.player.energy - 5, 0, 100)
      addFollowers(state, 40 + state.audience.totalListeners * 0.01)
      audienceShock(state, 0.006)
      log(state, 'good', 'You did a live stream with a fictional creator. New people found the show.')
      break
    }
    case 'panel':
      if (state.player.energy < 8) return 'Too tired for a panel this week.'
      state.player.energy = clamp(state.player.energy - 8, 0, 100)
      addRep(state, 'podcastIndustry', 2); state.fame = clamp(state.fame + 0.6, 0, 100)
      log(state, 'good', 'You spoke on an industry panel. People in the business noticed.')
      break
    case 'tip':
      for (const b of state.bookings) if (b.status === 'scheduled') state.researchBank[b.guestId] = clamp((state.researchBank[b.guestId] ?? 0) + 12, 0, 100)
      addTrait(state, 'accuracy', 0.2)
      log(state, 'info', 'A listener sent a well-sourced tip. Research on your upcoming guests went further.')
      break
  }
  return null
}

/** Cut and post a clip from a recent episode. */
export function releaseClip(state: GameState, episodeId: string): string | null {
  const s = state.social
  const ep = state.episodes.find((e) => e.id === episodeId)
  if (!ep) return 'Episode not found.'
  if (state.week - ep.week > 3) return 'That episode is too old to clip.'
  if (s.clippedEpisodes.includes(ep.id)) return 'You already released a clip from that episode.'
  if (state.player.energy < CLIP_ENERGY) return 'Too tired to edit a clip.'
  state.player.energy = clamp(state.player.energy - CLIP_ENERGY, 0, 100)
  s.clippedEpisodes.push(ep.id)
  state.flags.clipsReleased = ((state.flags.clipsReleased as number) ?? 0) + 1
  if (s.clippedEpisodes.length > 20) s.clippedEpisodes.shift()
  const m = ep.metrics
  const moments = (ep.clipMoments ?? 0) + (ep.highlight ? 1 : 0)
  const L = state.audience.totalListeners
  const power = (m.viral + m.entertainment) / 200 + moments * 0.08 // 0..~1.5
  const r = socialRng(state, `clip:${ep.id}`)
  const views = Math.round((L * 0.4 + s.followers * 0.6 + 50) * (0.4 + power) * (0.7 + r.next() * 0.6))
  addFollowers(state, views * 0.03)
  audienceShock(state, clamp(power * 0.006, 0, 0.012))
  const outOfContext = m.controversy >= 45 && r.chance(0.4)
  push(state, { kind: 'clip', author: state.podcast.name, handle: '@' + slug(state.podcast.name), tone: outOfContext ? 'negative' : 'positive', reach: clamp(Math.round(power * 60), 5, 100), episodeId: ep.id, text: `Clip from #${ep.number}: ${views.toLocaleString()} views${outOfContext ? '. Some people are sharing it out of context.' : '.'}` })
  if (outOfContext) {
    const who = fakePerson(r)
    push(state, { kind: 'critic', ...who, tone: 'negative', reach: 40, valid: false, episodeId: ep.id, text: `This clip from #${ep.number} is outrageous. (They have not heard the full episode.)` })
    addSent(state, -3)
  } else addSent(state, 1)
  return null
}

/** Announce an upcoming booking. If they cancel, people notice. */
export function promoteBooking(state: GameState, bookingId: string): string | null {
  const b = state.bookings.find((x) => x.id === bookingId)
  if (!b || b.status !== 'scheduled') return 'Only upcoming bookings can be promoted.'
  if (state.social.promoted.includes(b.id)) return 'Already announced.'
  if (b.terms?.exclusiveUntil && b.isLegend) return 'Their team asked you not to announce it.'
  state.social.promoted.push(b.id)
  if (state.social.promoted.length > 30) state.social.promoted.shift()
  const g = guestById(state, b.guestId)
  addFollowers(state, (g?.fame ?? 10) * 3 + state.audience.totalListeners * 0.001)
  addSent(state, 1)
  return null
}

/** Ask the audience what they want next. Closes at the next weekly update. */
export function startPoll(state: GameState, options: string[]): string | null {
  const s = state.social
  if (s.poll && !s.poll.result) return 'A poll is already running.'
  if (s.poll && state.week - s.poll.week < POLL_GAP) return `You can run a poll every ${POLL_GAP} weeks.`
  const opts = [...new Set(options)].filter((t) => THEME_BY_ID[t]).slice(0, 4)
  if (opts.length < 2) return 'Pick at least two topics.'
  s.poll = { week: state.week, closes: state.week + 1, options: opts, votes: opts.map(() => 0) }
  return null
}

/** Suggested poll options: hot topics plus what the show covers. */
export function pollSuggestions(state: GameState): string[] {
  const hot = trendingTopics(state, 3).map((t) => t.id)
  const own = [...new Set(state.episodes.slice(-6).flatMap((e) => e.themes))]
  return [...new Set([...hot, ...own])].slice(0, 4)
}

/** A public statement: a correction, or addressing the criticism head-on. */
export function socialStatement(state: GameState, kind: 'correction' | 'address'): string | null {
  const s = state.social
  if (state.week - s.lastStatementWeek < STATEMENT_GAP) return `You made a statement recently. Wait ${STATEMENT_GAP - (state.week - s.lastStatementWeek)} more week(s).`
  if (state.player.energy < 4) return 'Too tired to write a statement.'
  const recent = state.episodes.filter((e) => state.week - e.week <= 4)
  if (kind === 'correction') {
    const ep = recent.find((e) => (e.misinformation ?? 0) > 0 && !state.flags[`corrected-${e.id}`])
    if (!ep) return 'There is nothing that needs correcting.'
    state.flags[`corrected-${ep.id}`] = true
    addTrait(state, 'accuracy', 1.5); addTrait(state, 'honesty', 1); addRep(state, 'journalists', 1.5); addSent(state, 6)
    for (const c of state.crises) if (c.status === 'active' && c.week >= ep.week) c.severity = Math.max(0, c.severity - 12)
    for (const p of s.feed) if (p.episodeId === ep.id && p.kind === 'critic' && p.valid) p.replied ??= 'clarify'
    log(state, 'good', `You posted a correction to #${ep.number}. Fact-checkers noted it.`)
  } else {
    if (s.sentiment > -15) return 'Things aren’t bad enough online to need a statement.'
    const fair = s.feed.filter((p) => p.kind === 'critic' && p.valid && !p.replied).length
    addSent(state, fair ? 8 : 4)
    addTrait(state, 'transparency', 0.8)
    for (const p of s.feed) if (p.kind === 'critic' && !p.replied) p.replied = 'clarify'
    log(state, 'info', 'You addressed the criticism in a public statement.')
  }
  state.player.energy = clamp(state.player.energy - 4, 0, 100)
  s.lastStatementWeek = state.week
  return null
}

const DM_OFFERS: { offer: NonNullable<FeedPost['offer']>; text: string; min: number }[] = [
  { offer: 'meetup', text: 'Our listener group wants to host a meetup. Would you come say hi?', min: 300 },
  { offer: 'collab', text: 'Big fan. Want to do a live stream together on my channel? (A fictional creator.)', min: 1_000 },
  { offer: 'panel', text: 'We’d love you on a panel at our (fictional) audio festival next month.', min: 10_000 },
  { offer: 'tip', text: 'I work in the field and have documents that might help your research. Sources attached.', min: 2_000 },
]

/** Weekly: followers, sentiment, new posts, poll results, expiry and consequences. */
export function weeklySocialMedia(state: GameState): void {
  const s = state.social
  if (!s) return
  const r = socialRng(state, 'week')
  const L = state.audience.totalListeners
  s.repliesThisWeek = 0
  // followers drift toward a target set by reach, fame and the community
  const target = L * (0.25 + state.fame / 250) * (1 + s.community / 200) * (1 + s.sentiment / 400)
  s.followers = Math.max(0, Math.round(s.followers + (target - s.followers) * 0.08))
  // followers who don't listen yet: some try the show, more when the mood is good
  const curious = Math.max(0, s.followers - L * 0.5)
  if (curious > 0 && L > 0) audienceShock(state, clamp((curious * 0.002 * (s.sentiment > 0 ? 1 + s.sentiment / 200 : 0.5)) / L, 0, 0.003))
  // sentiment relaxes toward what your reputation implies
  const base = (state.reputation.generalPublic - 50) * 0.4 + (state.reputation.listeners - 50) * 0.3
  s.sentiment = clamp(s.sentiment + (base - s.sentiment) * 0.1, -100, 100)
  s.community = clamp(s.community * 0.94 + (L > 500 ? 0.3 : 0), 0, 100)
  // an active crisis brings a pile-on
  const crisis = state.crises.find((c) => c.status === 'active')
  if (crisis) {
    const who = fakePerson(r)
    push(state, { kind: 'critic', ...who, tone: 'negative', reach: clamp(crisis.severity, 10, 100), valid: crisis.truthKnown ? crisis.truth === 'verified' : r.chance(0.5), text: r.pick(['Still waiting for the show to address this.', 'The silence from the host is telling.', 'Everyone’s talking about it. What’s the show going to say?']) })
    s.sentiment = clamp(s.sentiment - crisis.severity / 25, -100, 100)
  }
  // an announced guest who then cancelled: people notice
  for (const id of [...s.promoted]) {
    const b = state.bookings.find((x) => x.id === id)
    if (!b || b.status !== 'cancelled') continue
    s.promoted = s.promoted.filter((x) => x !== id)
    const who = fakePerson(r)
    push(state, { kind: 'fan', ...who, tone: 'negative', reach: 30, text: 'Wait, the episode you announced isn’t happening anymore? I was looking forward to that.' })
    addSent(state, -3)
  }
  // trending topic
  const hot = trendingTopics(state, 1)[0]
  if (hot && r.chance(0.6)) {
    const who = fakePerson(r)
    push(state, { kind: 'trend', ...who, tone: 'neutral', reach: 50, text: `Everyone’s arguing about ${themeName(hot.id).toLowerCase()} today. Who’s covering it properly? #trending` })
  }
  // a fictional rival announces something
  const rivals = state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow && c.listeners > L * 0.5)
  if (rivals.length && r.chance(0.35)) {
    const c = r.pick(rivals)
    push(state, { kind: 'rival', author: c.name, handle: '@' + slug(c.name), competitorId: c.id, tone: c.aggression > 0.6 ? 'negative' : 'neutral', reach: clamp(Math.round(Math.log10(c.listeners + 10) * 12), 10, 100), text: c.aggression > 0.6 ? r.pick(['Some shows chase clicks. We do the work. New episode out now.', 'Funny how everyone suddenly covers the stories we broke first.']) : r.pick(['Big guest announcement next week. Stay tuned.', 'New season starts Monday.']) })
  }
  // fan chatter grows with the community
  if (L > 50 && r.chance(0.4 + s.community / 200)) {
    const who = fakePerson(r)
    const comm = s.community > 25 && r.chance(0.5)
    push(state, { kind: comm ? 'community' : 'fan', author: comm ? r.pick(COMMUNITIES) : who.author, handle: comm ? '@' + slug(r.pick(COMMUNITIES)) : who.handle, tone: 'positive', reach: 20 + Math.round(s.community / 3), text: r.pick(['Who else is catching up on the back catalogue this week?', 'Fan theory: the host secretly loves the guests who push back.', 'Started a listening group at work. We’re four episodes in.', 'Request: more long-form episodes, please.']) })
  }
  // occasional DM with an opportunity
  const offers = DM_OFFERS.filter((o) => L >= o.min)
  if (offers.length && r.chance(0.18 + s.community / 300)) {
    const o = r.pick(offers)
    const who = fakePerson(r)
    push(state, { kind: 'dm', ...who, tone: 'positive', reach: 0, offer: o.offer, text: o.text, expires: state.week + 3 })
  }
  // poll closes
  if (s.poll && !s.poll.result && state.week + 1 >= s.poll.closes) {
    const segs = state.audience.segments
    s.poll.votes = s.poll.options.map((t) => {
      const cat = THEME_BY_ID[t]?.categoryId ?? ''
      const heat = state.themes[t]?.popularity ?? 40
      const fans = segs.reduce((a, seg) => a + seg.listeners * (seg.categoryAffinity[cat] ?? 0.2), 0)
      return Math.round((fans + 1) * (0.6 + heat / 100) * (0.9 + r.next() * 0.2) * 0.05 + 1)
    })
    const best = s.poll.votes.indexOf(Math.max(...s.poll.votes))
    s.poll.result = s.poll.options[best]
    s.pollTheme = { id: s.poll.result, until: state.week + 5 }
    addCommunity(state, 3)
    log(state, 'info', `Your audience voted for ${themeName(s.poll.result).toLowerCase()}. Cover it in the next few weeks and they’ll notice.`)
  }
  if (s.pollTheme && state.week > s.pollTheme.until) { s.pollTheme = null; addSent(state, -2) }
  // unanswered posts expire; ignoring fair criticism and guests costs a little
  for (const p of s.feed) {
    if (p.expires !== state.week || p.replied) continue
    if (p.kind === 'critic' && p.valid) { addSent(state, -1.5 * (0.5 + p.reach / 100)); addTrait(state, 'transparency', -0.2) }
    if (p.kind === 'guest' && p.tone === 'negative' && p.guestId) rel(state, p.guestId).friendship -= 2
    p.replied = 'ignore'
  }
  // online mood feeds back into the rest of the game
  addRep(state, 'sponsors', s.sentiment / 800)
  if (s.sentiment < 0) addRep(state, 'generalPublic', s.sentiment / 600)
  if (s.sentiment <= -60 && L > 20_000 && !state.crises.some((c) => c.status === 'active') && !state.flags.socialCrisisWeek) {
    state.flags.socialCrisisWeek = state.week
    openCrisis(state, 'An online pile-on against your show', 'Weeks of unanswered criticism have turned into a fictional public backlash.', 20, 'disputed', null)
  }
  if (typeof state.flags.socialCrisisWeek === 'number' && state.week - (state.flags.socialCrisisWeek as number) > 20) delete state.flags.socialCrisisWeek
}

/** Guests notice the buzz (or the backlash) around a show. Ordinary guests only. */
export function socialBookingFactor(state: GameState, g: Guest): { label: string; impact: number; visible: boolean; group: 'reach' } | null {
  const s = state.social
  if (!s || g.id === state.endgame.legendGuestId || g.isLegendCircle) return null
  if (s.sentiment >= 30 && s.followers >= 500) return { label: 'Your show has real buzz online', impact: 3, visible: true, group: 'reach' }
  if (s.sentiment <= -30) return { label: 'The online backlash around your show', impact: -4, visible: true, group: 'reach' }
  return null
}

export const FEED_LABEL: Record<FeedKind, string> = {
  fan: 'Fan', critic: 'Critic', troll: 'Troll', clip: 'Your clip', trend: 'Trending', rival: 'Rival show', sponsor: 'Sponsor', guest: 'Guest', dm: 'Message', community: 'Fan community', poll: 'Poll',
}
