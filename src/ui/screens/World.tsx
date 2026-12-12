import { useMemo, useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Empty, Field, Pill, cx, fmt, inputCls } from '../components/kit'
import { rankings } from '../../engine/systems/competitors'
import { CATEGORIES, CATEGORY_BY_ID } from '../../engine/content/categories'
import { THEMES } from '../../engine/content/themes'
import { categoryName } from '../../engine/systems/util'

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
      <p className="rounded-lg border border-accent2/40 bg-panel p-3 text-xs text-muted"><Pill tone="info">Simulated data</Pill> All shows and numbers here are fictional gameplay values in an alternate-reality world. No real-world rankings are shown, and nothing you do affects real charts. Licensed real-world data integration is a Phase 7 item (see DATA_SOURCES.md).</p>
      <div className="flex flex-wrap gap-2">
        <input className={inputCls} placeholder="Search shows or hosts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search shows" />
        <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title={`Top shows (${rows.length})`}>
          {!playerRow && <p className="mb-2 text-xs text-muted">Your show is outside this filter.</p>}
          <div className="max-h-[65vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-panel"><tr className="text-left text-xs text-muted"><th>#</th><th>Show</th><th>Host</th><th>Category</th><th className="text-right">Listeners</th></tr></thead>
              <tbody>{rows.slice(0, 150).map((r) => (
                <tr key={r.id} className={cx('border-t border-line', r.isPlayer && 'bg-accent/15 font-semibold')}>
                  <td className="py-1">{r.rank}</td>
                  <td>{r.isPlayer ? r.name : <button className="text-left hover:text-accent" onClick={() => setSelected(r.id)}>{r.name}</button>}</td>
                  <td className="text-muted">{r.host}</td><td className="text-muted">{CATEGORY_BY_ID[r.categoryId]?.name}</td><td className="text-right tabular-nums">{fmt(r.listeners)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
        <Card title="Competitor profile">
          {!comp ? <Empty>Select a show.</Empty> : (
            <div className="space-y-1 text-sm">
              <div className="text-lg font-bold">{comp.name}</div>
              <div className="text-muted">Hosted by {comp.host} · {categoryName(comp.categoryId)}</div>
              <div>Listeners: {fmt(comp.listeners)} <span className={comp.trend >= 0 ? 'text-good' : 'text-bad'}>({comp.trend >= 0 ? '↑' : '↓'} {(comp.trend * 100).toFixed(1)}%/wk)</span></div>
              <div>Production quality: {comp.quality}</div>
              <div>Staff: {comp.staff}</div>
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
  const trending = THEMES.map((t) => ({ t, s: g.themes[t.id] })).sort((a, b) => b.s.popularity - a.s.popularity)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">News & trends</h1>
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
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Trending topics" actions={<span className="text-xs text-muted">popularity · saturation</span>}>
          <ul className="max-h-[60vh] space-y-1 overflow-auto text-sm" tabIndex={0} aria-label="Trending topics list">
            {trending.slice(0, 40).map(({ t, s }) => (
              <li key={t.id} className="flex items-center gap-2">
                <span className="w-40 shrink-0 truncate">{t.name}</span>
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
                <li key={n.id}><div className="font-medium">{n.headline}</div>{n.body && <div className="text-xs text-muted">{n.body}</div>}<div className="text-[10px] text-muted">Week {n.week + 1} · {n.kind} · simulated</div></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
