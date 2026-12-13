import { VisualArt } from './components/VisualArt'
import { careerMoments } from './careerEvents'
import { VisualIcon } from './components/VisualArt'
import { NAV_ART } from './visualAssets'
import { Suspense, lazy, useEffect, useState, type ComponentType } from 'react'
import { ShowCover } from './art'
import { useGame, type Screen } from '../store/game'
import { Button, HBar, Modal, cx, fmt, money } from './components/kit'
import { Coach } from './components/Coach'
import { dateLabel, playerRank, careerYear } from '../engine/systems/util'
import { episodesThisWeek, recordingCapacity } from '../engine/systems/episodes'
import { upcomingBookings } from '../engine/systems/booking'
import { careerDisplay } from '../engine/content/careerTargets'
import { careerStage } from '../engine/systems/stages'
import { SKIP_CHOICES, autoPauseReason, canSkip } from '../engine/systems/timeskip'
import { StageBadge, StageCelebration } from './components/empire'
import { BreakingAlert } from './components/maps'
import type { GameState, LogEntry } from '../engine/types'
import { EndScreen, HelpScreen, AchievementsScreen, HistoryScreen, SavesScreen, SettingsScreen } from './screens/Meta'

// Screens load on first visit (smaller first download).
const named = <K extends string>(load: () => Promise<Record<K, ComponentType>>, key: K) => lazy(() => load().then((m) => ({ default: m[key] })))
const Dashboard = named(() => import('./screens/Dashboard'), 'Dashboard')
const Planner = named(() => import('./screens/Planner'), 'Planner')
const Guests = named(() => import('./screens/Guests'), 'Guests')
const Studio = named(() => import('./screens/Studio'), 'Studio')
const InterviewScreen = named(() => import('./screens/Studio'), 'InterviewScreen')
const PublishScreen = named(() => import('./screens/Studio'), 'PublishScreen')
const Episodes = named(() => import('./screens/Studio'), 'Episodes')
const AudienceScreen = named(() => import('./screens/Analytics'), 'AudienceScreen')
const SocialScreen = named(() => import('./components/social'), 'SocialScreen')
const ReputationScreen = named(() => import('./screens/Analytics'), 'ReputationScreen')
const Competitors = named(() => import('./screens/World'), 'Competitors')
const NewsScreen = named(() => import('./screens/World'), 'NewsScreen')
const FinanceScreen = named(() => import('./screens/Business'), 'FinanceScreen')
const SponsorsScreen = named(() => import('./screens/Business'), 'SponsorsScreen')
const EquipmentScreen = named(() => import('./screens/Business'), 'EquipmentScreen')
const CompanyScreen = named(() => import('./screens/Company'), 'CompanyScreen')
const PersonalScreen = named(() => import('./screens/Personal'), 'PersonalScreen')
const CrisisScreen = named(() => import('./screens/Personal'), 'CrisisScreen')
const ObjectiveScreen = named(() => import('./screens/Objective'), 'ObjectiveScreen')

type NavGroup = { group: string; items: { id: Screen; label: string; icon: string }[] }
/** Quick mode keeps only the core loop: book, record, grow. */
const QUICK_NAV: NavGroup[] = [
  { group: 'Play', items: [
    { id: 'dashboard', label: 'Home', icon: '🏠' }, { id: 'guests', label: 'Guests', icon: '👥' }, { id: 'studio', label: 'Record', icon: '🎙️' }, { id: 'episodes', label: 'Episodes', icon: '📼' }, { id: 'objective', label: 'The Legend', icon: '🏆' },
  ] },
  { group: 'Game', items: [
    { id: 'achievements', label: 'Achievements', icon: '🏅' }, { id: 'saves', label: 'Saves', icon: '💾' }, { id: 'settings', label: 'Settings', icon: '⚙️' }, { id: 'help', label: 'How to play', icon: '❓' },
  ] },
]

const NAV: NavGroup[] = [
  { group: 'Career', items: [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' }, { id: 'planner', label: 'Weekly planner', icon: '🗓️' }, { id: 'objective', label: 'The Legend', icon: '🏆' },
  ] },
  { group: 'Show', items: [
    { id: 'guests', label: 'Guests', icon: '👥' }, { id: 'studio', label: 'Record', icon: '🎙️' }, { id: 'episodes', label: 'Episodes', icon: '📼' },
  ] },
  { group: 'Insights', items: [
    { id: 'audience', label: 'Audience', icon: '🎧' }, { id: 'social', label: 'Social media', icon: '📱' }, { id: 'reputation', label: 'Reputation & politics', icon: '⚖️' }, { id: 'competitors', label: 'Rankings', icon: '📈' }, { id: 'news', label: 'News & trends', icon: '📰' },
  ] },
  { group: 'Business', items: [
    { id: 'finance', label: 'Finances', icon: '💵' }, { id: 'sponsors', label: 'Sponsors', icon: '🤝' }, { id: 'equipment', label: 'Studio & gear', icon: '🎚️' }, { id: 'company', label: 'Company', icon: '🏢' },
  ] },
  { group: 'Life', items: [
    { id: 'personal', label: 'Personal life', icon: '🧘' }, { id: 'crisis', label: 'Crises & history', icon: '🔥' },
  ] },
  { group: 'Game', items: [
    { id: 'achievements', label: 'Achievements', icon: '🏅' }, { id: 'history', label: 'Career log', icon: '📜' }, { id: 'saves', label: 'Saves', icon: '💾' }, { id: 'settings', label: 'Settings', icon: '⚙️' }, { id: 'help', label: 'How to play', icon: '❓' },
  ] },
]

export function Shell() {
  const { game, screen, go, dispatch, toast } = useGame()
  const [navOpen, setNavOpen] = useState(false)
  const [summary, setSummary] = useState<WeekData | null>(null)
  const g = game!
  const quick = g.config.playStyle === 'quick'
  /** One week: delegated chores (In-depth) or the autopilot (Quick), then the engine's week. */
  const step = (notes: string[]): boolean => {
    if (quick) notes.push(...((dispatch({ type: 'autopilot' }).data as string[] | undefined) ?? []))
    else notes.push(...((dispatch({ type: 'delegate' }).data as string[] | undefined) ?? []))
    const r = dispatch({ type: 'advanceWeek' })
    if (!r.ok || (r.message && !r.message.startsWith('Advanced'))) { toast(r.message ?? 'Could not advance.', 'bad'); return false }
    if (quick) notes.push(...((dispatch({ type: 'autopilot' }).data as string[] | undefined) ?? []))
    return true
  }
  const advance = (weeks = 1) => {
    if (g.activeInterview) {
      const done = !!g.activeInterview.ended
      go(done ? 'publish' : 'interview')
      toast(done ? 'Publish (or discard) your recording before ending the week.' : 'Finish the recording that is still open before ending the week.', 'bad')
      return
    }
    if (weeks > 1) { const why = canSkip(g, weeks); if (why) { toast(why, 'info'); return } }
    const before = g
    const weekStart = useGame.getState().weekStart ?? g
    const notes: string[] = []
    let pause: string | null = null
    let done = 0
    for (let i = 0; i < weeks; i++) {
      const prev = useGame.getState().game!
      if (!step(notes)) break
      done++
      const now = useGame.getState().game!
      if (weeks > 1 && i < weeks - 1) { pause = autoPauseReason(prev, now); if (pause) break }
    }
    if (!done) return
    const after = useGame.getState().game!
    setSummary({ before, weekStart, after, notes: weeks > 1 ? [...new Set(notes)].slice(-12) : notes, quick, weeks: done, pause })
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); advance() }
      if (e.altKey && (e.key === 'm' || e.key === 'M')) { e.preventDefault(); advance(4) }
    }
    const onAdvance = () => advance()
    window.addEventListener('keydown', onKey)
    window.addEventListener('mic-mogul:advance', onAdvance)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mic-mogul:advance', onAdvance) }
  })
  if (g.status !== 'active') return <EndScreen />
  const crises = g.crises.filter((c) => c.status === 'active').length + g.lawsuits.filter((l) => l.status === 'active').length
  const badges: Partial<Record<Screen, number>> = {
    dashboard: quick ? g.decisions.length : 0,
    personal: g.decisions.length, crisis: crises, sponsors: g.sponsorOffers.length, company: g.business.networkOffer ? 1 : 0,
    studio: upcomingBookings(g).filter((b) => b.week <= g.week).length + (g.activeInterview ? 1 : 0),
  }
  const eps = episodesThisWeek(g)
  const cap = recordingCapacity(g)
  const legend = careerDisplay(g)
  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-panel px-3 py-2">
        <button className="rounded-md px-2 py-1 lg:hidden" onClick={() => setNavOpen(!navOpen)} aria-label="Toggle navigation" aria-expanded={navOpen}>☰</button>
        <div className="flex items-center gap-2">
          <span aria-hidden><ShowCover podcast={g.podcast} size={34} /></span>
          <div className="leading-tight"><div className="text-sm font-bold">{g.podcast.name}</div><div className="text-[11px] text-muted">{dateLabel(g)} · Year {careerYear(g)} <StageBadge g={g} /></div></div>
        </div>
        <TopStat icon="💵" label="Cash" value={money(g.finance.cash)} tone={g.finance.cash < 0 ? 'bad' : undefined} />
        <TopStat icon="🎧" label="Listeners" value={fmt(g.audience.totalListeners)} />
        <TopStat icon="📈" label="Rank" value={`#${fmt(playerRank(g))}`} />
        <TopStat icon="⚡" label="Energy" value={`${Math.round(g.player.energy)}`} tone={g.player.energy < 25 ? 'bad' : undefined} bar={g.player.energy} />
        <TopStat icon="🎙️" label="Episodes this week" value={`${eps}/${cap}`} />
        {quick && <span className="hidden rounded-full border border-accent2/50 px-2 py-0.5 text-[11px] text-accent2 md:inline" title="Your team handles money, staff, sponsors, crises and your schedule. Change in Settings.">⚡ Quick mode</span>}
        <div className="ml-auto flex items-center gap-2">
          {careerStage(g) >= 1 && <SkipMenu g={g} onSkip={advance} />}
          <Button variant="primary" onClick={() => advance()} title="Advance to next week (Alt+N)">Next week ▶</Button>
        </div>
      </header>
      <div className="grid grid-cols-4 gap-1 border-b border-line bg-panel px-3 py-1 text-center sm:hidden" aria-label="Key numbers">
        <MiniStat label="💵 Cash" value={money(g.finance.cash)} bad={g.finance.cash < 0} />
        <MiniStat label="🎧 Listeners" value={fmt(g.audience.totalListeners)} />
        <MiniStat label="⚡ Energy" value={`${Math.round(g.player.energy)}`} bad={g.player.energy < 25} />
        <MiniStat label="🎙️ Episodes" value={`${eps}/${cap}`} />
      </div>
      <BreakingAlert g={g} />
      <div className="flex min-h-0 flex-1">
        {navOpen && <div aria-hidden className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setNavOpen(false)} />}
        <nav aria-label="Main" className={cx('w-56 shrink-0 overflow-y-auto border-r border-line bg-panel p-2', navOpen ? 'fixed inset-y-0 left-0 z-40 mt-[52px]' : 'hidden lg:block')}>
          {(quick ? QUICK_NAV : NAV).map((grp) => (
            <div key={grp.group} className="mb-3">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">{grp.group}</div>
              {grp.items.map((it) => (
                <button key={it.id} onClick={() => { go(it.id); setNavOpen(false) }} aria-current={screen === it.id ? 'page' : undefined}
                  className={cx('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm', screen === it.id ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink')}>
                  {NAV_ART[it.id] ? <VisualIcon id={NAV_ART[it.id]} size={18} /> : <span aria-hidden>{it.icon}</span>}<span className="flex-1">{it.id === 'objective' ? legend.name : it.label}</span>
                  {!!badges[it.id] && <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-on-accent">{badges[it.id]}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <main className="min-w-0 flex-1 overflow-y-auto p-3 sm:p-5" id="main" tabIndex={0} aria-label="Screen content">
          <Coach />
          <Suspense fallback={<p className="text-sm text-muted" role="status">Loading…</p>}><ScreenView screen={screen} /></Suspense>
        </main>
      </div>
      <WeekSummary data={summary} onClose={() => setSummary(null)} />
      {!summary && <StageCelebration />}
    </div>
  )
}

function MiniStat({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
  return <div className="leading-tight"><div className="text-[10px] text-muted">{label}</div><div className={cx('text-xs font-semibold tabular-nums', bad && 'text-bad')}>{value}</div></div>
}

function TopStat({ icon, label, value, tone, bar }: { icon: string; label: string; value: string; tone?: 'bad'; bar?: number }) {
  return (
    <div className="hidden items-center gap-1.5 leading-tight sm:flex" title={label}>
      <span aria-hidden className="text-lg">{icon}</span>
      <div><div className="text-[10px] uppercase text-muted">{label}</div><div className={cx('text-sm font-semibold tabular-nums', tone === 'bad' && 'text-bad')}>{value}</div>
        {bar !== undefined && <div className="mt-0.5 h-1 w-12 rounded-full bg-panel2"><div className={cx('h-1 rounded-full', bar < 25 ? 'bg-bad' : bar < 50 ? 'bg-warn' : 'bg-good')} style={{ width: `${Math.max(0, Math.min(100, bar))}%` }} /></div>}
      </div>
    </div>
  )
}

function ScreenView({ screen }: { screen: Screen }) {
  switch (screen) {
    case 'dashboard': return <Dashboard />
    case 'planner': return <Planner />
    case 'guests': return <Guests />
    case 'studio': return <Studio />
    case 'interview': return <InterviewScreen />
    case 'publish': return <PublishScreen />
    case 'episodes': return <Episodes />
    case 'audience': return <AudienceScreen />
    case 'social': return <SocialScreen />
    case 'reputation': return <ReputationScreen />
    case 'competitors': return <Competitors />
    case 'news': return <NewsScreen />
    case 'finance': return <FinanceScreen />
    case 'sponsors': return <SponsorsScreen />
    case 'company': return <CompanyScreen />
    case 'equipment': return <EquipmentScreen />
    case 'personal': return <PersonalScreen />
    case 'crisis': return <CrisisScreen />
    case 'objective': return <ObjectiveScreen />
    case 'achievements': return <AchievementsScreen />
    case 'history': return <HistoryScreen />
    case 'saves': return <SavesScreen />
    case 'settings': return <SettingsScreen />
    case 'help': return <HelpScreen />
  }
}

type WeekData = { before: GameState; weekStart: GameState; after: GameState; notes: string[]; quick: boolean; weeks?: number; pause?: string | null }

const LEDGER_LABEL: Record<string, string> = {
  advertising: '📢 Ads', sponsorships: '🤝 Sponsors', memberships: '💳 Members', merch: '👕 Merch', dayJob: '💼 Day job', tour: '🎟️ Tour',
  living: '🏠 Living', rent: '🏢 Studio rent', equipment: '🎚️ Gear upkeep', marketing: '📣 Marketing', salaries: '👥 Salaries', guestFees: '🎤 Guest fees',
  sublet: '🔑 Sublet', utilities: '💡 Utilities', mortgage: '🏦 Mortgage', maintenance: '🧰 Property upkeep', services: '⭐ Services', leases: '📄 Gear leases', repairs: '🔧 Repairs',
  propertyDeposit: '🔐 Deposit', propertyReleased: '🔓 Deposit back', propertyPurchase: '🏠 Down payment', studioFitOut: '🛠️ Fit-out', leaseBreak: '📄 Lease break',
  tax: '🧾 Tax', investors: '🏦 Investors', wealthUpkeep: '💼 Advisers & admin',
}
const ledgerLabel = (k: string) => LEDGER_LABEL[k] ?? k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())

function WeekSummary({ data, onClose }: { data: WeekData | null; onClose: () => void }) {
  const [showAll, setShowAll] = useState(false)
  if (!data) return null
  const { before, weekStart, after, notes, quick } = data
  const span = data.weeks ?? 1
  const inSpan = (w: number) => w >= before.week && w < before.week + span
  // measure from the start of the week, so episodes published earlier this week count
  const start = before.stats[before.stats.length - 1]
  const dl = after.audience.totalListeners - (start?.listeners ?? before.audience.totalListeners)
  const dc = after.finance.cash - (start?.cash ?? before.finance.cash)
  const dr = playerRank(before) - playerRank(after)
  const de = after.player.energy - before.player.energy
  const all: LogEntry[] = after.log.filter((l) => inSpan(l.week))
  const key = all.filter((l) => l.kind === 'good' || l.kind === 'bad' || l.kind === 'milestone')
  const entries = (showAll ? all : (key.length ? key : all)).slice(showAll ? -30 : -6)
  const ledger = after.finance.weeklyLedger[after.finance.weeklyLedger.length - 1]
  const rows = ledger ? [...Object.entries(ledger.income).map(([k, v]) => ({ k, v, inc: true })), ...Object.entries(ledger.expenses).map(([k, v]) => ({ k, v, inc: false }))].filter((r) => r.v > 0).sort((a, b) => b.v - a.v) : []
  const maxRow = Math.max(1, ...rows.map((r) => r.v))
  const eps = after.episodes.filter((e) => inSpan(e.week))
  const moment = eps.filter((e) => e.highlight?.kind === 'quote').sort((a, b) => b.metrics.viral - a.metrics.viral)[0]
  const who = moment?.guestId ? after.guests.find((x) => x.id === moment.guestId)?.name : null
  const moments = careerMoments(weekStart.week === before.week ? weekStart : before, after)
  const icon = (k: LogEntry['kind']) => k === 'good' ? '✅' : k === 'bad' ? '⚠️' : k === 'milestone' ? '🌟' : k === 'money' ? '💵' : '•'
  return (
    <Modal open onClose={onClose} title={span > 1 ? `${span} weeks recap (weeks ${before.week % 52 + 1}–${(before.week + span - 1) % 52 + 1})` : `Week ${before.week % 52 + 1} recap`}>
      {data.pause && <p role="status" className="mb-2 rounded-lg border border-warn/50 bg-panel2 p-2 text-sm">⏸️ Stopped early after {span} week{span === 1 ? "" : "s"}: {data.pause}</p>}
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Delta4 icon="🎧" label="Listeners" v={dl} text={fmt(Math.abs(dl))} sub={`now ${fmt(after.audience.totalListeners)}`} />
        <Delta4 icon="💵" label="Cash" v={dc} text={money(Math.abs(dc))} sub={`now ${money(after.finance.cash)}`} />
        <Delta4 icon="📈" label="Rank" v={dr} text={`${fmt(Math.abs(dr))} places`} sub={`now #${fmt(playerRank(after))}`} />
        <Delta4 icon="⚡" label="Energy" v={Math.round(de)} text={`${Math.abs(Math.round(de))}`} sub={`now ${Math.round(after.player.energy)}`} />
      </div>
      {moments.length > 0 && (
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Big moments this week">
          {moments.map((m) => <figure key={m.art} className="overflow-hidden rounded-lg bg-panel2"><VisualArt category="career-events" id={m.art} className="aspect-video w-full object-cover" /><figcaption className="p-1 text-center text-xs font-semibold">{m.label}</figcaption></figure>)}
        </div>
      )}
      {eps.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2" aria-label="Episodes published this week">
          {eps.map((e) => <div key={e.id} className="flex items-center gap-2 rounded-lg bg-panel2 px-2 py-1 text-xs"><ShowCover podcast={after.podcast} size={28} episode={e.number} /><div><div className="max-w-[10rem] truncate font-semibold">{e.title}</div><div className="text-good">+{fmt(e.newListeners)} new</div></div></div>)}
        </div>
      )}
      {moment && <div className="mb-3 rounded-lg border-l-4 border-accent2 bg-panel2 p-2 text-sm"><div className="text-xs font-semibold text-accent2">💬 Moment of the week</div><span className="italic">“{moment.highlight!.text}”</span>{who && <span className="text-muted"> — {who}</span>}</div>}
      {eps.length === 0 && dl < 0 && <p className="mb-2 rounded-lg bg-panel2 p-2 text-xs text-warn">📭 You published nothing this week, so casual listeners drifted away.</p>}
      {rows.length > 0 && (
        <details className="mb-3 rounded-lg bg-panel2 p-2" open={!quick}>
          <summary className="cursor-pointer text-xs font-semibold">Where the money went</summary>
          <div className="mt-2 space-y-1">{rows.map((r) => <HBar key={(r.inc ? '+' : '-') + r.k} label={ledgerLabel(r.k)} value={r.v} max={maxRow} tone={r.inc ? 'good' : 'bad'} text={`${r.inc ? '+' : '−'}${money(r.v)}`} />)}</div>
        </details>
      )}
      {quick && notes.length > 0 && (
        <div className="mb-3">
          <div className="mb-1 text-xs font-semibold text-muted">🤖 Your team handled</div>
          <div className="flex flex-wrap gap-1">{Array.from(new Set(notes)).map((n) => <span key={n} className="rounded-full bg-panel2 px-2 py-0.5 text-xs">{n}</span>)}</div>
        </div>
      )}
      <ul className="max-h-56 space-y-1 overflow-auto text-sm">
        {entries.map((l, i) => <li key={i} className={cx('flex gap-1.5', l.kind === 'bad' && 'text-bad', l.kind === 'good' && 'text-good', l.kind === 'milestone' && 'text-accent')}><span aria-hidden>{icon(l.kind)}</span><span>{l.text}</span></li>)}
      </ul>
      {all.length > entries.length && !showAll && <button className="mt-1 text-xs text-muted underline" onClick={() => setShowAll(true)}>Show everything that happened ({all.length})</button>}
      <div className="mt-4 flex justify-end"><Button variant="primary" onClick={onClose} autoFocus>Continue</Button></div>
    </Modal>
  )
}

function Delta4({ icon, label, v, text, sub }: { icon: string; label: string; v: number; text: string; sub: string }) {
  return (
    <div className="rounded-xl bg-panel2 p-2 text-center">
      <div aria-hidden className="text-2xl">{icon}</div>
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <div className={cx('text-base font-bold tabular-nums', v > 0 ? 'text-good' : v < 0 ? 'text-bad' : '')}>{v > 0 ? '▲ ' : v < 0 ? '▼ ' : '± '}{text}</div>
      <div className="text-[11px] text-muted tabular-nums">{sub}</div>
    </div>
  )
}

function SkipMenu({ g, onSkip }: { g: GameState; onSkip: (weeks: number) => void }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Simulate several weeks">
      {SKIP_CHOICES.map((c) => {
        const why = canSkip(g, c.weeks)
        return <Button key={c.weeks} size="sm" variant="ghost" disabled={!!why && careerStage(g) < c.stage} onClick={() => onSkip(c.weeks)} title={why ?? `Simulate ${c.label} (${c.weeks} weeks). It stops early when something needs you.${c.weeks === 4 ? ' Alt+M' : ''}`}>⏩ {c.weeks} wks</Button>
      })}
    </div>
  )
}
