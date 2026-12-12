import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ShowCover } from '../art'
import { useGame } from '../../store/game'
import { Button, Card, Empty, Meter, Stat, cx, fmt, money } from '../components/kit'
import { cancellationRisk, categoryRank, credibility, guestById, guestNetworkStrength, overallReputation, playerRank, careerYear, dateLabel, themeName } from '../../engine/systems/util'
import { companyValuation, lastLedgerTotals } from '../../engine/systems/finance'
import { upcomingBookings, weekLabel } from '../../engine/systems/booking'
import { legendProgressPct } from '../../engine/systems/endgame'
import { politicalSummary } from './Analytics'
import { legendDisplay } from '../../engine/licensing'
import { SPONSOR_BY_ID } from '../../engine/content/economy'

export function Dashboard() {
  const { game, go } = useGame()
  const g = game!
  const t4 = lastLedgerTotals(g, 4)
  const prevStat = g.stats[g.stats.length - 5]
  const growth = prevStat ? g.audience.totalListeners - prevStat.listeners : 0
  const legend = legendDisplay(g.config.realPersonContent)
  const progress = legendProgressPct(g)
  const chart = g.stats.slice(-104).map((s) => ({ w: s.week + 1, listeners: s.listeners, cash: s.cash }))
  const pending = g.decisions.length + g.crises.filter((c) => c.status === 'active').length + g.sponsorOffers.length + (g.flags.pendingTip ? 1 : 0)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex items-center gap-3">
          <ShowCover podcast={g.podcast} size={64} episode={g.episodes.length || undefined} />
          <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted">{dateLabel(g)} · Career year {careerYear(g)}{g.config.careerLimitYears ? ` of ${g.config.careerLimitYears}` : ''}</p>
          </div>
        </div>
        <button onClick={() => go('objective')} className="min-w-64 rounded-xl border border-accent/50 bg-panel p-3 text-left hover:border-accent">
          <div className="text-xs text-muted">Progress toward the {legend.name} interview</div>
          <div className="mt-1 h-2 rounded-full bg-panel2"><div className="h-2 rounded-full bg-accent" style={{ width: `${progress}%` }} /></div>
          <div className="mt-1 text-xs">{progress}% · open objective →</div>
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Cash" value={money(g.finance.cash)} tone={g.finance.cash < 0 ? 'bad' : undefined} />
        <Stat label="Monthly revenue" value={money(t4.revenue)} sub="last 4 weeks, excl. day job" />
        <Stat label="Monthly profit" value={money(t4.profit)} tone={t4.profit >= 0 ? 'good' : 'bad'} />
        <Stat label="Debt" value={money(g.finance.debt)} tone={g.finance.debt > 0 ? 'warn' : undefined} />
        <Stat label="Company valuation" value={money(companyValuation(g))} tip="Simulated: audience value + profit multiple + assets − debt" />
        <Stat label="Personal wealth" value={money(g.finance.personalWealth)} />
        <Stat label="Audience" value={fmt(g.audience.totalListeners)} sub={<span className={growth >= 0 ? 'text-good' : 'text-bad'}>{growth >= 0 ? '+' : ''}{fmt(growth)} in 4 weeks</span>} />
        <Stat label="Global rank (sim)" value={`#${fmt(playerRank(g))}`} />
        <Stat label="Category rank" value={`#${fmt(categoryRank(g))}`} />
        <Stat label="Credibility" value={credibility(g)} />
        <Stat label="Reputation" value={overallReputation(g)} />
        <Stat label="Influence" value={Math.round(g.influence)} />
        <Stat label="Fame" value={Math.round(g.fame)} />
        <Stat label="Political identity" value={<span className="text-sm">{politicalSummary(g)}</span>} />
        <Stat label="Guest network" value={guestNetworkStrength(g)} tip="Strength of relationships with trust above 20" />
        <Stat label="Cancellation risk" value={cancellationRisk(g)} tone={cancellationRisk(g) > 50 ? 'bad' : cancellationRisk(g) > 30 ? 'warn' : undefined} />
        <Stat label="Burnout" value={Math.round(g.player.burnout)} tone={g.player.burnout > 60 ? 'bad' : undefined} />
        <Stat label="Employees" value="Solo" sub="Hiring arrives in Phase 5" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Audience">
          {chart.length < 2 ? <Empty>Advance a few weeks to see trends.</Empty> : (
            <div className="h-48" role="img" aria-label="Listeners over time">
              <ResponsiveContainer><AreaChart data={chart}><CartesianGrid stroke="var(--line)" strokeDasharray="3 3" /><XAxis dataKey="w" stroke="var(--muted)" fontSize={11} /><YAxis stroke="var(--muted)" fontSize={11} tickFormatter={(v) => fmt(v)} width={48} /><Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)' }} formatter={(v) => fmt(Number(v))} labelFormatter={(l) => `Week ${l}`} /><Area dataKey="listeners" stroke="var(--accent2)" fill="var(--accent2)" fillOpacity={0.15} /></AreaChart></ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card title="Cash">
          {chart.length < 2 ? <Empty>Advance a few weeks to see trends.</Empty> : (
            <div className="h-48" role="img" aria-label="Cash over time">
              <ResponsiveContainer><LineChart data={chart}><CartesianGrid stroke="var(--line)" strokeDasharray="3 3" /><XAxis dataKey="w" stroke="var(--muted)" fontSize={11} /><YAxis stroke="var(--muted)" fontSize={11} tickFormatter={(v) => fmt(v)} width={48} /><Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)' }} formatter={(v) => money(Number(v))} labelFormatter={(l) => `Week ${l}`} /><Line dataKey="cash" stroke="var(--accent)" dot={false} /></LineChart></ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Upcoming interviews" actions={<Button size="sm" onClick={() => go('guests')}>Book guests</Button>}>
          {upcomingBookings(g).length === 0 ? <Empty>No interviews booked. Invite guests from the directory, or record a solo episode.</Empty> : (
            <ul className="space-y-2 text-sm">
              {upcomingBookings(g).slice(0, 6).map((b) => {
                const guest = guestById(g, b.guestId)
                return <li key={b.id} className="flex items-center justify-between"><span>{b.isLegend ? '🏆 ' : ''}{guest?.name} <span className="text-muted">· {b.agreedThemes.map(themeName).join(', ')}</span></span><span className={cx('text-xs', b.week <= g.week ? 'text-accent' : 'text-muted')}>{b.week <= g.week ? 'record now' : weekLabel(g, b.week)}</span></li>
              })}
            </ul>
          )}
        </Card>
        <Card title={`Pending decisions (${pending})`}>
          {pending === 0 ? <Empty>Nothing needs your attention.</Empty> : (
            <ul className="space-y-2 text-sm">
              {g.crises.filter((c) => c.status === 'active').map((c) => <li key={c.id}><button className="text-bad underline" onClick={() => go('crisis')}>🔥 Crisis: {c.title}</button></li>)}
              {g.decisions.map((d) => <li key={d.id}><button className="underline" onClick={() => go('personal')}>❗ {d.title}</button> <span className="text-xs text-muted">(expires {weekLabel(g, d.expiresWeek)})</span></li>)}
              {g.sponsorOffers.map((o) => <li key={o.sponsorId}><button className="underline" onClick={() => go('sponsors')}>🤝 Offer: {SPONSOR_BY_ID[o.sponsorId]?.name} ({money(o.weeklyPay)}/wk)</button></li>)}
              {g.flags.pendingTip ? <li><button className="underline" onClick={() => go('news')}>📨 A news tip is waiting</button></li> : null}
            </ul>
          )}
        </Card>
        <Card title="Sponsorship obligations">
          {g.sponsors.length === 0 ? <Empty>No active sponsors.</Empty> : (
            <ul className="space-y-1 text-sm">{g.sponsors.map((s) => <li key={s.sponsorId} className="flex justify-between"><span>{SPONSOR_BY_ID[s.sponsorId]?.name}</span><span className="text-xs text-muted">{s.readsRequired} read/wk · ends {weekLabel(g, s.endWeek)}{s.strikes ? ` · ${s.strikes} missed` : ''}</span></li>)}</ul>
          )}
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Breaking news (simulated)" actions={<Button size="sm" onClick={() => go('news')}>All news</Button>}>
          <ul className="space-y-1 text-sm">{g.news.filter((n) => n.kind === 'world' || n.kind === 'tip').slice(-5).reverse().map((n) => <li key={n.id}>• {n.headline} <span className="text-xs text-muted">wk {n.week % 52 + 1}</span></li>)}</ul>
          {g.news.filter((n) => n.kind === 'world').length === 0 && <Empty>Quiet week.</Empty>}
        </Card>
        <Card title="Competitor developments" actions={<Button size="sm" onClick={() => go('competitors')}>Rankings</Button>}>
          <ul className="space-y-1 text-sm">{g.news.filter((n) => n.kind === 'competitor' || n.kind === 'industry').slice(-6).reverse().map((n) => <li key={n.id}>• {n.headline}</li>)}</ul>
        </Card>
        <Card title="Wellbeing">
          <div className="space-y-2">
            <Meter label="Energy" value={g.player.energy} />
            <Meter label="Stress" value={g.player.stress} invert />
            <Meter label="Health" value={g.player.health} />
            <Meter label="Relationships" value={g.player.relationshipStability} />
          </div>
        </Card>
      </div>
      <Card title="What happened recently (and why)">
        <ul className="max-h-60 space-y-1 overflow-auto text-sm">
          {g.log.slice(-20).reverse().map((l, i) => <li key={i} className={cx(l.kind === 'bad' && 'text-bad', l.kind === 'good' && 'text-good', l.kind === 'milestone' && 'text-accent')}><span className="text-xs text-muted">wk {l.week % 52 + 1}</span> {l.text}</li>)}
        </ul>
      </Card>
    </div>
  )
}
