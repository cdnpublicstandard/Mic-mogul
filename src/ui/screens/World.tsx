import { PromoBanner } from '../components/promo'
import { RivalIntelCard } from '../components/bidding'
import { VisualArt } from '../components/VisualArt'
import { podcastMark } from '../visualAssets'
import { useMemo, useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Empty, Field, Pill, cx, fmt, inputCls } from '../components/kit'
import { rankings } from '../../engine/systems/competitors'
import { CATEGORIES, CATEGORY_BY_ID } from '../../engine/content/categories'
import { THEMES } from '../../engine/content/themes'
import { categoryName, themeName } from '../../engine/systems/util'
import { readTopic, PHASE_LABEL } from '../../engine/systems/topics'
import { liveStorylines, storyStageText } from '../../engine/systems/livingWorld'
import { PHASE_ICON, TopicBadge } from '../components/v2'
import { framingOf, FRAMING_LABEL } from '../../engine/systems/framing'
import type { GameState } from '../../engine/types'
import { TrendingStories, WorldModeCard } from '../components/newsroom'

const ECON: Record<string, { icon: string; text: string }> = {
  boom: { icon: '📈', text: 'Booming: sponsors spend freely, ad rates are high.' },
  steady: { icon: '➖', text: 'Steady: normal sponsor appetite.' },
  slowdown: { icon: '📉', text: 'Slowing: sponsors are more careful.' },
  recession: { icon: '🧯', text: 'Recession: fewer and smaller sponsor deals.' },
}

/** The living world: economy, election, and the stories in motion. */
function WorldPulse({ g }: { g: GameState }) {
  const w = g.world
  const el = w.election
  const stories = liveStorylines(g)
  const weeksTo = el.week - g.week
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title={`${ECON[w.economy.phase].icon} Economy`}>
        <p className="text-sm">{ECON[w.economy.phase].text}</p>
        <div className="mt-2 h-2 rounded bg-panel2" role="img" aria-label={`Economy index ${Math.round(w.economy.index * 100)}`}><div className={cx('h-2 rounded', w.economy.index >= 0 ? 'bg-good' : 'bg-bad')} style={{ width: `${Math.round((w.economy.index + 1) * 50)}%` }} /></div>
        <p className="mt-1 text-[11px] text-muted">Ad market {Math.round(((g.flags.adMarket as number) ?? 1) * 100)}% of normal. Simulated.</p>
      </Card>
      <Card title="🗳️ Election">
        {el.stage === 'quiet' || !el.candidates.length ? (
          <p className="text-sm text-muted">Next national election in about {Math.max(0, Math.round(weeksTo / 4.3))} months.{el.lastWinner ? ` Last winner: ${el.lastWinner}.` : ''}</p>
        ) : (
          <div className="space-y-1 text-sm">
            <p className="text-xs text-muted">{el.stage === 'aftermath' ? `Result: ${el.lastWinner} won.` : `${weeksTo <= 0 ? 'Election week' : `${weeksTo} weeks to election day`} · ${el.stage}`}</p>
            {[...el.candidates].sort((a, b) => b.support - a.support).map((c) => {
              const mine = g.episodes.filter((e) => e.guestId === c.guestId && e.week >= el.week - 40)
              return (
                <div key={c.guestId}>
                  <div className="flex justify-between"><span>{c.name}</span><span className="tabular-nums">{Math.round(c.support)}%</span></div>
                  <div className="h-1.5 rounded bg-panel2"><div className="h-1.5 rounded bg-accent" style={{ width: `${Math.min(100, c.support)}%` }} /></div>
                  {mine.length > 0 && <div className="text-[11px] text-muted">On your show: {mine.map((e) => FRAMING_LABEL[e.framing ?? framingOf(undefined)].toLowerCase()).join(', ')}</div>}
                </div>
              )
            })}
            <p className="pt-1 text-[11px] text-muted">Fictional candidates. Interviewing one raises their profile; how you frame it matters more the bigger your audience.</p>
          </div>
        )}
      </Card>
      <Card title="📰 Stories in motion">
        {stories.length === 0 ? <Empty>Quiet week. Stories start from the economy, the season or out of nowhere.</Empty> : (
          <ul className="space-y-2 text-sm">
            {stories.map((st) => (
              <li key={st.id}>
                <div className="font-semibold">{st.title}</div>
                <div className="text-xs text-muted">{storyStageText(g, st)}</div>
                <div className="mt-0.5 flex flex-wrap gap-1">{st.themes.map((t) => <span key={t} className="rounded-full bg-panel2 px-2 py-0.5 text-[11px]">{themeName(t)}<TopicBadge g={g} themeId={t} /></span>)}</div>
                {st.playerCoverage > 0 && <div className="text-[11px] text-good">You have covered this ({st.playerCoverage.toFixed(1)}). Sustained coverage can change how it ends.</div>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

export function Competitors() {
  const { game } = useGame()
  const g = game!
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const all = useMemo(() => rankings(g), [g])
  const rows = all.map((r, i) => ({ ...r, rank: i + 1 })).filter((r) => (!cat || r.categoryId === cat) && (!q || r.name.toLowerCase().includes(q.toLowerCase()) || r.host.toLowerCase().includes(q.toLowerCase())))
  const playerRow = rows.find((r) => r.isPlayer)
  const comp = selected ? g.competitors.find((c) => c.id === selected) : null
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Rankings</h1>
      <p className="rounded-lg border border-accent2/40 bg-panel p-3 text-xs text-muted"><Pill tone="info">Simulated data</Pill> All shows and numbers here are fictional gameplay values in an alternate-reality world. No real-world rankings are shown, and nothing you do affects real charts. Licensed real-world chart data is not used (see DATA_SOURCES.md).</p>
      <div className="flex flex-wrap gap-2">
        <input className={inputCls} placeholder="Search shows or hosts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search shows" />
        <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </div>
      <RivalIntelCard />
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title={`Top shows (${rows.length})`}>
          {!playerRow && <p className="mb-2 text-xs text-muted">Your show is outside this filter.</p>}
          <div className="max-h-[65vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-panel"><tr className="text-left text-xs text-muted"><th>#</th><th>Show</th><th>Host</th><th>Category</th><th className="text-right">Listeners</th></tr></thead>
              <tbody>{rows.slice(0, 150).map((r) => (
                <tr key={r.id} className={cx('border-t border-line', r.isPlayer && 'bg-accent/15 font-semibold')}>
                  <td className="py-1">{r.rank}</td>
                  <td>{r.isPlayer ? r.name : <button className="flex items-center gap-2 text-left hover:text-accent" onClick={() => setSelected(r.id)}><VisualArt category="logos" id={podcastMark(r.id)} className="h-8 w-8 shrink-0 rounded-md" />{r.name}</button>}</td>
                  <td className="text-muted">{r.host}{(() => { const rv = g.competitors.find((c) => c.id === r.id)?.rivalry ?? 0; return rv > 40 ? <span className="ml-1 text-[11px] font-semibold text-bad">· rival</span> : rv < -30 ? <span className="ml-1 text-[11px] font-semibold text-good">· ally</span> : null })()}</td><td className="text-muted">{CATEGORY_BY_ID[r.categoryId]?.name}</td><td className="text-right tabular-nums">{fmt(r.listeners)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
        <Card title="Competitor profile">
          {!comp ? <Empty>Select a show.</Empty> : (
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-3"><VisualArt category="logos" id={podcastMark(comp.id)} className="h-14 w-14 shrink-0 rounded-lg" /><div className="text-lg font-bold">{comp.name}</div></div>
              <div className="text-muted">Hosted by {comp.host} · {categoryName(comp.categoryId)}</div>
              <div>Listeners: {fmt(comp.listeners)} <span className={comp.trend >= 0 ? 'text-good' : 'text-bad'}>({comp.trend >= 0 ? '↑' : '↓'} {(comp.trend * 100).toFixed(1)}%/wk)</span></div>
              <div>Production quality: {comp.quality}</div>
              <div>Attitude to your show: {(comp.rivalry ?? 0) > 40 ? 'bitter rival' : (comp.rivalry ?? 0) > 15 ? 'competitive' : (comp.rivalry ?? 0) < -30 ? 'ally (sends listeners your way)' : 'neutral'}</div>
              {comp.hostGuestId && <div className="text-muted">Started by a former guest.</div>}
              <div>Staff: {comp.staff}{comp.sponsors !== undefined ? ` · sponsors: ${comp.sponsors}` : ''}</div>
              {(comp.lossWeeks ?? 0) >= 8 && <div className="text-warn">Losing money for {comp.lossWeeks} weeks.</div>}
              <div>Strategy: {({ bigGuests: 'Chases big-name guests', quality: 'Invests in quality', controversy: 'Courts controversy', niche: 'Serves a niche', volume: 'High volume', network: 'Builds a network' } as Record<string, string>)[comp.strategy]}</div>
              <div>Recent guests: {comp.recentGuests.length ? comp.recentGuests.map((id) => g.guests.find((x) => x.id === id)?.name).filter(Boolean).join(', ') : '—'}</div>
              <Pill tone="info">Simulated profile</Pill>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

export function NewsScreen() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const [filter, setFilter] = useState<'all' | 'world' | 'competitor' | 'industry' | 'tip'>('all')
  const tip = g.flags.pendingTip ? JSON.parse(g.flags.pendingTip as string) as { themeId: string } : null
  const trending = THEMES.map((t) => ({ t, s: g.themes[t.id], r: readTopic(g, t.id) })).sort((a, b) => b.r.reach - a.r.reach)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">News & trends</h1>
      <PromoBanner id="newsroom" className="max-h-40" />
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <WorldModeCard />
        <TrendingStories />
      </div>
      {tip && (
        <Card title="📨 News tip (fictional)">
          <p className="mb-3 text-sm">A source says they have a scoop about <b>{THEMES.find((t) => t.id === tip.themeId)?.name}</b>. Verified scoops build credibility. False ones bring corrections and legal threats.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => toast(String(dispatch({ type: 'tip', choice: 'investigate' }).message), 'info')}>Investigate first ($300)</Button>
            <Button onClick={() => toast(String(dispatch({ type: 'tip', choice: 'publish' }).message), 'info')}>Publish now</Button>
            <Button variant="ghost" onClick={() => dispatch({ type: 'tip', choice: 'pass' })}>Pass</Button>
          </div>
        </Card>
      )}
      <WorldPulse g={g} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Trending topics" actions={<span className="text-xs text-muted">interest · how crowded</span>}>
          <p className="mb-2 text-xs text-muted">🚨 Breaking: rising and few shows have it, so it travels furthest. 🔥 Hot: lots of interest. 🥱 Oversaturated: everyone has covered it. 🧊 Cold: few care.</p>
          <ul className="max-h-[60vh] space-y-1 overflow-auto text-sm" tabIndex={0} aria-label="Trending topics list">
            {trending.slice(0, 40).map(({ t, s, r }) => (
              <li key={t.id} className="flex items-center gap-2">
                <span className="w-40 shrink-0 truncate" title={PHASE_LABEL[r.phase]}><span aria-hidden>{PHASE_ICON[r.phase] || '·'} </span>{t.name}</span>
                <div className="h-2 flex-1 rounded bg-panel2"><div className="h-2 rounded bg-accent" style={{ width: `${s.popularity}%` }} /></div>
                <span className="w-16 text-right text-xs text-muted">{Math.round(s.popularity)} · {Math.round(s.saturation)}</span>
                {t.politicalSensitivity > 0.7 && <span title="Politically sensitive">⚠️</span>}
              </li>
            ))}
          </ul>
        </Card>
        <Card title="News feed" actions={
          <Field label=""><select className={cx(inputCls, 'py-1 text-xs')} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter news"><option value="all">All</option><option value="world">World</option><option value="competitor">Competitors</option><option value="industry">Industry</option><option value="tip">Tips</option></select></Field>
        }>
          {g.news.length === 0 ? <Empty>No news yet.</Empty> : (
            <ul className="max-h-[60vh] space-y-2 overflow-auto text-sm" tabIndex={0} aria-label="News headlines">
              {g.news.filter((n) => filter === 'all' || n.kind === filter).slice().reverse().slice(0, 80).map((n) => (
                <li key={n.id} className="flex gap-2"><VisualArt category="templates" id={n.kind === 'world' ? 'world-news' : n.kind === 'competitor' ? 'ranking-card' : n.kind === 'tip' ? 'verification' : 'newspaper'} className="h-9 w-16 shrink-0 rounded" /><div className="min-w-0"><div className="font-medium">{n.headline}</div>{n.body && <div className="text-xs text-muted">{n.body}</div>}<div className="text-[10px] text-muted">Week {n.week + 1} · {n.kind} · simulated (fictional)</div></div></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
