import { useState } from 'react'
import { useGame } from '../../store/game'
import type { FeedPost, GameState, SocialReply } from '../../engine/types'
import { Button, Card, Empty, Pill, Ring, Tile, cx, fmt } from './kit'
import { CLIP_ENERGY, FEED_LABEL, POLL_GAP, pollSuggestions, REPLIES_PER_WEEK, replyOptions, STATEMENT_GAP } from '../../engine/systems/socialMedia'
import { themeName } from '../../engine/systems/util'

const ICON: Record<FeedPost['kind'], string> = { fan: '💬', critic: '🧐', troll: '👹', clip: '🎬', trend: '📈', rival: '🥊', sponsor: '🤝', guest: '🎤', dm: '✉️', community: '👥', poll: '📊' }
const REPLY_LABEL: Record<SocialReply, string> = { thank: 'Thank them', engage: 'Join in', clarify: 'Clarify', apologize: 'Apologize', ignore: 'Ignore', accept: 'Accept', decline: 'Decline' }
const REPLY_TIP: Partial<Record<SocialReply, string>> = {
  engage: 'Attention and followers, but arguing with critics, trolls or guests costs goodwill.',
  clarify: 'Set the record straight. Helps most when the criticism is fair.',
  apologize: 'Owning a real mistake wins people back; apologizing to a troll looks weak.',
  thank: 'Builds your fan community.',
}

function Post({ g, p }: { g: GameState; p: FeedPost }) {
  const { dispatch, toast } = useGame()
  const opts = replyOptions(p)
  const run = (reply: SocialReply) => { const r = dispatch({ type: 'socialReply', postId: p.id, reply }); toast(r.ok ? (reply === 'ignore' || reply === 'decline' ? 'Left it.' : 'Posted.') : r.message ?? '', r.ok ? 'info' : 'bad') }
  const ep = p.episodeId ? g.episodes.find((e) => e.id === p.episodeId) : undefined
  return (
    <li className={cx('rounded-lg border p-3 text-sm', p.tone === 'negative' ? 'border-bad/40' : p.tone === 'positive' ? 'border-good/40' : 'border-line')}>
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden>{ICON[p.kind]}</span>
        <b>{p.author}</b>
        <span className="text-xs text-muted">{p.handle}</span>
        <Pill tone={p.kind === 'critic' || p.kind === 'troll' ? 'bad' : p.kind === 'dm' ? 'warn' : 'info'}>{FEED_LABEL[p.kind]}</Pill>
        {p.kind === 'critic' && p.valid && <Pill tone="warn">fair point</Pill>}
        <span className="ml-auto text-xs text-muted">{g.week - p.week === 0 ? 'this week' : `${g.week - p.week}w ago`}{p.reach ? ` · reach ${p.reach}` : ''}</span>
      </div>
      <p className="mt-1">{p.text}</p>
      {ep && <p className="text-xs text-muted">About #{ep.number} “{ep.title}”</p>}
      {p.replied ? (
        <p className="mt-1 text-xs text-muted">You: {REPLY_LABEL[p.replied].toLowerCase()}{p.replied === 'ignore' ? 'd' : ''}.</p>
      ) : opts.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label={`Respond to ${p.author}`}>
          {opts.map((o) => <Button key={o} size="sm" variant={o === 'ignore' || o === 'decline' ? 'ghost' : 'subtle'} title={REPLY_TIP[o]} onClick={() => run(o)}>{REPLY_LABEL[o]}</Button>)}
        </div>
      )}
    </li>
  )
}

/** Followers, mood and community at a glance (Dashboard). */
export function SocialPulseCard({ onOpen }: { onOpen?: () => void }) {
  const { game } = useGame()
  const s = game?.social
  if (!s) return null
  const waiting = s.feed.filter((p) => !p.replied && p.kind !== 'clip' && p.kind !== 'poll' && p.kind !== 'trend').length
  return (
    <Card title="📱 Social buzz" actions={onOpen && <Button size="sm" onClick={onOpen}>Open feed{waiting ? ` (${waiting})` : ''}</Button>}>
      <div className="grid grid-cols-3 gap-2">
        <Tile icon="👣" label="Followers" value={fmt(s.followers)} />
        <Tile icon={s.sentiment >= 15 ? '😊' : s.sentiment <= -15 ? '😠' : '😐'} label="Online mood" value={s.sentiment >= 15 ? 'Warm' : s.sentiment <= -15 ? 'Hostile' : 'Mixed'} tone={s.sentiment <= -15 ? 'bad' : s.sentiment >= 15 ? 'good' : undefined} tip={`Sentiment ${Math.round(s.sentiment)} (−100 to 100)`} />
        <Tile icon="👥" label="Fan community" value={`${Math.round(s.community)}/100`} />
      </div>
    </Card>
  )
}

export function SocialScreen() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const s = g.social
  const [filter, setFilter] = useState<'open' | 'all'>('open')
  const run = (a: Parameters<typeof dispatch>[0], ok: string) => { const r = dispatch(a); toast(r.ok ? ok : r.message ?? '', r.ok ? 'good' : 'bad') }
  const recent = g.episodes.filter((e) => g.week - e.week <= 3 && !s.clippedEpisodes.includes(e.id)).slice(-3).reverse()
  const upcoming = g.bookings.filter((b) => b.status === 'scheduled' && !s.promoted.includes(b.id))
  const pollOpts = pollSuggestions(g)
  const canPoll = !(s.poll && (!s.poll.result || g.week - s.poll.week < POLL_GAP))
  const statementWait = STATEMENT_GAP - (g.week - s.lastStatementWeek)
  const needsCorrection = g.episodes.some((e) => g.week - e.week <= 4 && (e.misinformation ?? 0) > 0 && !g.flags[`corrected-${e.id}`])
  const posts = s.feed.filter((p) => filter === 'all' || !p.replied)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Social media</h1>
      <p className="text-xs text-muted">Everything on this feed is simulated. Every account is fictional: no post here comes from, or speaks for, a real person.</p>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="📱 Your following">
          <div className="flex items-center gap-4">
            <Ring value={s.sentiment + 100} max={200} label="Online mood" color={s.sentiment < -15 ? 'var(--color-bad)' : s.sentiment > 15 ? 'var(--color-good)' : undefined}><span className="text-xs">{Math.round(s.sentiment)}</span></Ring>
            <div className="text-sm">
              <div><b>{fmt(s.followers)}</b> followers</div>
              <div>Fan community <b>{Math.round(s.community)}</b>/100</div>
              <div className="text-xs text-muted">Replies this week: {s.repliesThisWeek}/{REPLIES_PER_WEEK}</div>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">A warm crowd brings new listeners, helps with sponsors and makes guests keener. A hostile one does the opposite, and left alone it can become a crisis.</p>
        </Card>
        <Card title="🎬 Clips and announcements">
          {recent.length === 0 && upcoming.length === 0 ? <Empty>Publish an episode or book a guest first.</Empty> : (
            <div className="space-y-2 text-sm">
              {recent.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">#{e.number} {e.title}</span>
                  <Button size="sm" variant="primary" onClick={() => run({ type: 'releaseClip', episodeId: e.id }, 'Clip posted.')} title={`Costs ${CLIP_ENERGY} energy. Viral, entertaining episodes with clip-worthy moments travel furthest; controversial ones can be taken out of context.`}>Post a clip</Button>
                </div>
              ))}
              {upcoming.slice(0, 4).map((b) => {
                const guest = g.guests.find((x) => x.id === b.guestId)
                return (
                  <div key={b.id} className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 truncate">Upcoming: {guest?.name ?? 'guest'} (week {b.week + 1})</span>
                    <Button size="sm" onClick={() => run({ type: 'promoteBooking', bookingId: b.id }, 'Announced.')} title="Builds anticipation (a viral boost when it airs). If they cancel, people notice.">Announce</Button>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
        <Card title="📊 Ask your audience">
          {s.poll && !s.poll.result ? (
            <p className="text-sm">Poll running: {s.poll.options.map((t) => themeName(t)).join(' · ')}. Results at the end of the week.</p>
          ) : (
            <>
              {s.poll?.result && <p className="mb-2 text-sm">Last poll: <b>{themeName(s.poll.result)}</b> won{s.pollTheme ? ` (cover it by week ${s.pollTheme.until + 1})` : ''}.</p>}
              <Button size="sm" disabled={!canPoll || pollOpts.length < 2} onClick={() => run({ type: 'startPoll', options: pollOpts }, 'Poll posted.')}>Poll: {pollOpts.map((t) => themeName(t)).join(' vs ') || 'no topics yet'}</Button>
              {!canPoll && <p className="mt-1 text-xs text-muted">One poll every {POLL_GAP} weeks.</p>}
            </>
          )}
          <div className="mt-3 flex flex-wrap gap-1">
            <Button size="sm" disabled={!needsCorrection || statementWait > 0} onClick={() => run({ type: 'socialStatement', kind: 'correction' }, 'Correction posted.')} title="Correct a claim that aired unchallenged in a recent episode.">Post a correction</Button>
            <Button size="sm" disabled={s.sentiment > -15 || statementWait > 0} onClick={() => run({ type: 'socialStatement', kind: 'address' }, 'Statement posted.')} title="Address the criticism head-on when the mood turns hostile.">Address the criticism</Button>
          </div>
          {statementWait > 0 && <p className="mt-1 text-xs text-muted">Next statement in {statementWait} week(s).</p>}
        </Card>
      </div>
      <Card title="💬 Feed" actions={<div className="flex gap-1"><Button size="sm" variant={filter === 'open' ? 'primary' : 'ghost'} onClick={() => setFilter('open')}>Needs a response</Button><Button size="sm" variant={filter === 'all' ? 'primary' : 'ghost'} onClick={() => setFilter('all')}>Everything</Button></div>}>
        {posts.length === 0 ? <Empty>Nothing waiting. Publish episodes and the conversation will start.</Empty> : <ul className="space-y-2">{posts.map((p) => <Post key={p.id} g={g} p={p} />)}</ul>}
      </Card>
    </div>
  )
}
