import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { GuestFace, ShowCover } from '../art'
import { useGame } from '../../store/game'
import { Button, Card, Empty, Meter, Ring, Stars, Stat, Tile, cx, fmt, money } from '../components/kit'
import { episodesThisWeek, recordingCapacity } from '../../engine/systems/episodes'
import { cancellationRisk, categoryRank, credibility, guestById, guestNetworkStrength, overallReputation, playerRank, careerYear, dateLabel, themeName } from '../../engine/systems/util'
import { companyValuation, lastLedgerTotals } from '../../engine/systems/finance'
import { upcomingBookings, weekLabel } from '../../engine/systems/booking'
import { legendProgressPct } from '../../engine/systems/endgame'
import { politicalSummary } from './Analytics'
import { careerDisplay, targetFor } from '../../engine/content/careerTargets'
import { TargetArt } from '../components/targets'
import { SPONSOR_BY_ID } from '../../engine/content/economy'
import { FeudCard, PitchesCard } from '../components/market'
import { BiddingCard, PoachCard } from '../components/bidding'
import { SocialPulseCard } from '../components/social'
import { BlocsCard } from '../components/politics'
import { TopStoryCard } from '../components/newsroom'

export function Dashboard() {
  const { game, go, dispatch, toast } = useGame()
  const g = game!
  const quick = g.config.playStyle === 'quick'
  const prevStat = g.stats[g.stats.length - 5]
  const growth = prevStat ? g.audience.totalListeners - prevStat.listeners : 0
  const cashGrowth = prevStat ? g.finance.cash - prevStat.cash : 0
  const rankGrowth = prevStat ? prevStat.rank - playerRank(g) : 0
  const legend = careerDisplay(g)
  const progress = legendProgressPct(g)
  const chart = g.stats.slice(-104).map((s) => ({ w: s.week + 1, listeners: s.listeners, cash: s.cash }))
  const upcoming = upcomingBookings(g)
  const due = upcoming.filter((b) => b.week <= g.week)
  const eps = episodesThisWeek(g)
  const cap = recordingCapacity(g)
  const recent = [...g.episodes].slice(-4).reverse()
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShowCover podcast={g.podcast} size={72} episode={g.episodes.length || undefined} />
          <div>
            <h1 className="text-2xl font-bold">{quick ? 'Home' : 'Dashboard'}</h1>
            <p className="text-sm text-muted">{dateLabel(g)} · Year {careerYear(g)}{g.config.careerLimitYears ? ` of ${g.config.careerLimitYears}` : ''}</p>
          </div>
        </div>
        <button onClick={() => go('objective')} className="flex items-center gap-3 rounded-xl border border-accent/50 bg-panel p-2 pr-4 text-left hover:border-accent" aria-label={`Progress toward the ${legend.name} interview: ${progress}%`}>
          <Ring value={progress} size={60} label="Progress toward the interview" hideLabel color="var(--accent)">{progress}%</Ring>
          {targetFor(g) && <TargetArt id={targetFor(g)!.id} size={44} />}
          <div><div className="text-xs text-muted">🏆 Road to {legend.name}</div><div className="text-sm font-semibold">Open the goal →</div></div>
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Tile icon="💵" label="Cash" value={money(g.finance.cash)} tone={g.finance.cash < 0 ? 'bad' : undefined} delta={cashGrowth} deltaText={`${money(Math.abs(cashGrowth))} / 4 wk`} onClick={quick ? undefined : () => go('finance')} />
        <Tile icon="🎧" label="Listeners" value={fmt(g.audience.totalListeners)} delta={growth} deltaText={`${fmt(Math.abs(growth))} / 4 wk`} onClick={quick ? undefined : () => go('audience')} />
        <Tile icon="📈" label="Rank" value={`#${fmt(playerRank(g))}`} delta={rankGrowth} deltaText={`${fmt(Math.abs(rankGrowth))} places`} onClick={quick ? undefined : () => go('competitors')} />
        <Tile icon="🎙️" label="Episodes this week" value={`${eps} / ${cap}`} tone={eps < cap ? 'warn' : 'good'} onClick={() => go('studio')} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card title="Up next">
          <div className="grid gap-2 sm:grid-cols-3">
            {g.activeInterview ? (
              <BigAction icon="🔴" title={g.activeInterview.ended ? 'Publish your recording' : 'Back to the recording'} sub="It is still open" onClick={() => go(g.activeInterview!.ended ? 'publish' : 'interview')} primary />
            ) : due.length ? (
              <BigAction icon="🎙️" title={`Record with ${guestById(g, due[0].guestId)?.name.split(' ')[0] ?? 'your guest'}`} sub={`${due.length} guest${due.length > 1 ? 's' : ''} ready`} onClick={() => go('studio')} primary />
            ) : (
              <BigAction icon="🎙️" title="Record a solo episode" sub={eps < cap ? 'You have studio time left' : 'Studio time used up'} onClick={() => go('studio')} primary={eps < cap} />
            )}
            <BigAction icon="👥" title="Book a guest" sub={upcoming.length ? `${upcoming.length} booked` : 'Nobody booked yet'} onClick={() => go('guests')} />
            <BigAction icon="▶️" title="Next week" sub="See what your week brought" onClick={() => window.dispatchEvent(new Event('mic-mogul:advance'))} />
          </div>
          {upcoming.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2" aria-label="Booked guests">
              {upcoming.slice(0, 6).map((b) => { const guest = guestById(g, b.guestId); if (!guest) return null; return (
                <div key={b.id} className="flex items-center gap-2 rounded-full bg-panel2 py-1 pl-1 pr-3 text-xs">
                  <GuestFace g={g} guest={guest} size={28} />
                  <span><span className="font-semibold">{b.isLegend ? '🏆 ' : ''}{guest.name.split(' ')[0]}</span> <span className={b.week <= g.week ? 'text-accent' : 'text-muted'}>{b.week <= g.week ? 'now' : weekLabel(g, b.week)}</span></span>
                </div>
              ) })}
            </div>
          )}
        </Card>
        <Card title="You">
          <div className="flex justify-around gap-3">
            <Ring value={g.player.energy} label="⚡ Energy" />
            <Ring value={g.player.stress} label="😰 Stress" invert />
            <Ring value={g.player.health} label="❤️ Health" />
            {!quick && <Ring value={g.player.relationshipStability} label="🏡 Home life" />}
          </div>
        </Card>
      </div>
      <FeudCard />
      <PoachCard />
      <SocialPulseCard onOpen={quick ? undefined : () => go('social')} />
      <BiddingCard />
      <PitchesCard />
      <TopStoryCard />
      {quick && <BlocsCard compact />}
      {g.decisions.length > 0 && (
        <Card title={`🤔 Your call (${g.decisions.length})`}>
          <div className="grid gap-3 md:grid-cols-2">
            {g.decisions.slice(0, quick ? 4 : 2).map((d) => (
              <div key={d.id} className="rounded-xl border border-line bg-panel2 p-3">
                <div className="font-semibold">{d.title}</div>
                <p className="mb-2 text-xs text-muted">{d.body}</p>
                <div className="flex flex-wrap gap-2">{d.options.map((o) => <Button key={o.id} size="sm" title={o.hint} onClick={() => { const r = dispatch({ type: 'resolveDecision', decisionId: d.id, optionId: o.id }); if (r.message) toast(r.message, 'info') }}>{o.label}</Button>)}</div>
              </div>
            ))}
          </div>
          {!quick && g.decisions.length > 2 && <Button className="mt-2" size="sm" variant="ghost" onClick={() => go('personal')}>See all decisions →</Button>}
        </Card>
      )}
      {quick && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="🎧 Audience">
            {chart.length < 2 ? <Empty>Play a few weeks to see your audience grow.</Empty> : (
              <div className="h-44" role="img" aria-label="Listeners over time">
                <ResponsiveContainer><AreaChart data={chart}><XAxis dataKey="w" stroke="var(--muted)" fontSize={11} /><YAxis stroke="var(--muted)" fontSize={11} tickFormatter={(v) => fmt(v)} width={44} /><Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)' }} formatter={(v) => fmt(Number(v))} labelFormatter={(l) => `Week ${l}`} /><Area dataKey="listeners" stroke="var(--accent2)" fill="var(--accent2)" fillOpacity={0.2} /></AreaChart></ResponsiveContainer>
              </div>
            )}
          </Card>
          <Card title="📼 Latest episodes" actions={<Button size="sm" onClick={() => go('episodes')}>All</Button>}>
            {recent.length === 0 ? <Empty>No episodes yet. Hit Record!</Empty> : (
              <ul className="space-y-2">{recent.map((e) => { const guest = e.guestId ? guestById(g, e.guestId) : null; return (
                <li key={e.id} className="flex items-center gap-3">
                  {guest ? <GuestFace g={g} guest={guest} size={36} /> : <ShowCover podcast={g.podcast} size={36} episode={e.number} />}
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{e.isLegend ? '🏆 ' : ''}{e.title}</div><div className="text-xs"><Stars value={e.metrics.quality} label="Quality" /> <span className="text-good">+{fmt(e.newListeners)}</span></div></div>
                </li>
              ) })}</ul>
            )}
          </Card>
        </div>
      )}
      {!quick && <InDepthDetails />}
    </div>
  )
}

function BigAction({ icon, title, sub, onClick, primary }: { icon: string; title: string; sub: string; onClick: () => void; primary?: boolean }) {
  return (
    <button onClick={onClick} className={cx('flex items-center gap-3 rounded-xl border p-3 text-left transition', primary ? 'border-accent bg-accent/10 hover:bg-accent/20' : 'border-line bg-panel2 hover:border-accent')}>
      <span aria-hidden className="text-3xl">{icon}</span>
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-muted">{sub}</span></span>
    </button>
  )
}

function InDepthDetails() {
  const { game, go } = useGame()
  const g = game!
  const t4 = lastLedgerTotals(g, 4)
  const chart = g.stats.slice(-104).map((s) => ({ w: s.week + 1, listeners: s.listeners, cash: s.cash }))
  const pending = g.crises.filter((c) => c.status === 'active').length + g.sponsorOffers.length + (g.flags.pendingTip ? 1 : 0)
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="📅 Monthly revenue" value={money(t4.revenue)} sub="last 4 weeks, excl. day job" />
        <Stat label="💰 Monthly profit" value={money(t4.profit)} tone={t4.profit >= 0 ? 'good' : 'bad'} />
        <Stat label="🏦 Debt" value={money(g.finance.debt)} tone={g.finance.debt > 0 ? 'warn' : undefined} />
        <Stat label="🏢 Company value" value={money(companyValuation(g))} tip="Simulated: audience value + profit multiple + assets − debt" />
        <Stat label="👛 Personal wealth" value={money(g.finance.personalWealth)} />
        <Stat label="🗂️ Category rank" value={`#${fmt(categoryRank(g))}`} />
        <Stat label="🎓 Credibility" value={credibility(g)} />
        <Stat label="⭐ Reputation" value={overallReputation(g)} />
        <Stat label="📣 Influence" value={Math.round(g.influence)} />
        <Stat label="🌟 Fame" value={Math.round(g.fame)} />
        <Stat label="⚖️ Political identity" value={<span className="text-sm">{politicalSummary(g)}</span>} />
        <Stat label="🕸️ Guest network" value={guestNetworkStrength(g)} tip="Strength of relationships with trust above 20" />
        <Stat label="🚨 Cancellation risk" value={cancellationRisk(g)} tone={cancellationRisk(g) > 50 ? 'bad' : cancellationRisk(g) > 30 ? 'warn' : undefined} />
        <Stat label="🔥 Burnout" value={Math.round(g.player.burnout)} tone={g.player.burnout > 60 ? 'bad' : undefined} />
        <Stat label="👥 Staff" value={g.business.staff.length || 'Solo'} />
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
        <Card title={`🔔 Needs attention (${pending})`}>
          {pending === 0 ? <Empty>Nothing needs your attention.</Empty> : (
            <ul className="space-y-2 text-sm">
              {g.crises.filter((c) => c.status === 'active').map((c) => <li key={c.id}><button className="text-bad underline" onClick={() => go('crisis')}>🔥 Crisis: {c.title}</button></li>)}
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
        <Card title="🧘 Wellbeing">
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
    </>
  )
}
