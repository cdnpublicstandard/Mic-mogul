import { applyMut } from '../engine'
import type { GameState, SocialReply } from '../types'
import { pollSuggestions, POLL_GAP, replyOptions, REPLIES_PER_WEEK, STATEMENT_GAP } from '../systems/socialMedia'

export type SocialStyle = 'balanced' | 'credible' | 'sensational' | 'grinder' | 'networker' | 'quiet'

/**
 * Social media chores for bots and the Quick-mode autopilot (2.0 Phase 9).
 * Only uses what the player can see on the feed.
 */
export function socialChores(state: GameState, style: SocialStyle, notes?: string[]): void {
  const s = state.social
  if (!s || style === 'quiet') return
  const did = (ok: boolean, n: string) => { if (ok && notes) notes.push(n) }
  // statements first: a correction is always worth posting; address a pile-on
  const corr = state.episodes.some((e) => state.week - e.week <= 4 && (e.misinformation ?? 0) > 0 && !state.flags[`corrected-${e.id}`])
  if (corr && state.week - s.lastStatementWeek >= STATEMENT_GAP) did(applyMut(state, { type: 'socialStatement', kind: 'correction' }).ok, 'Posted a correction')
  else if (s.sentiment < -25 && state.week - s.lastStatementWeek >= STATEMENT_GAP) did(applyMut(state, { type: 'socialStatement', kind: 'address' }).ok, 'Addressed the criticism')
  // replies, most important first
  const open = s.feed.filter((p) => !p.replied && p.week >= state.week - 1)
  const rank = (k: string) => ['guest', 'dm', 'critic', 'sponsor', 'community', 'fan', 'rival', 'trend', 'troll'].indexOf(k)
  open.sort((a, b) => rank(a.kind) - rank(b.kind) || b.reach - a.reach)
  let fans = 0
  for (const p of open) {
    if (s.repliesThisWeek >= REPLIES_PER_WEEK - 1 || state.player.energy < 25) break
    let reply: SocialReply = 'ignore'
    switch (p.kind) {
      case 'critic': reply = p.valid ? (style === 'credible' && p.episodeId ? 'apologize' : 'clarify') : style === 'sensational' ? 'engage' : 'ignore'; break
      case 'troll': reply = style === 'sensational' ? 'engage' : 'ignore'; break
      case 'fan': case 'community': reply = fans++ < 2 ? (style === 'networker' || style === 'grinder' ? 'engage' : 'thank') : 'ignore'; break
      case 'guest': reply = p.tone === 'negative' ? 'apologize' : 'thank'; break
      case 'sponsor': reply = 'clarify'; break
      case 'rival': reply = style === 'sensational' || style === 'grinder' ? 'engage' : 'ignore'; break
      case 'trend': reply = style === 'grinder' || style === 'sensational' ? 'engage' : 'ignore'; break
      case 'dm': reply = state.player.energy > (p.offer === 'panel' ? 55 : 40) ? 'accept' : 'decline'; break
    }
    if (!replyOptions(p).includes(reply)) reply = 'ignore'
    did(applyMut(state, { type: 'socialReply', postId: p.id, reply }).ok && reply !== 'ignore' && reply !== 'decline', `Replied to a ${p.kind} post`)
  }
  // clips from this week's best episode
  const ep = state.episodes.filter((e) => e.week === state.week && !s.clippedEpisodes.includes(e.id)).sort((a, b) => b.metrics.viral - a.metrics.viral)[0]
  if (ep && state.player.energy > 30 && ((ep.clipMoments ?? 0) > 0 || ep.metrics.viral > 30 || style === 'grinder' || style === 'sensational')) did(applyMut(state, { type: 'releaseClip', episodeId: ep.id }).ok, `Posted a clip from #${ep.number}`)
  // announce notable guests
  for (const b of state.bookings) {
    if (b.status !== 'scheduled' || b.isLegend || s.promoted.includes(b.id)) continue
    const g = state.guests.find((x) => x.id === b.guestId)
    if (g && g.fame >= 40) did(applyMut(state, { type: 'promoteBooking', bookingId: b.id }).ok, `Announced ${g.name}`)
  }
  // ask the audience every few weeks
  if ((!s.poll || (s.poll.result && state.week - s.poll.week >= POLL_GAP)) && state.audience.totalListeners > 200) {
    const opts = pollSuggestions(state)
    if (opts.length >= 2) did(applyMut(state, { type: 'startPoll', options: opts }).ok, 'Ran an audience poll')
  }
}
