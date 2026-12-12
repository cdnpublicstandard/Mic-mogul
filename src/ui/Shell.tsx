import { Suspense, lazy, useEffect, useState, type ComponentType } from 'react'
import { ShowCover } from './art'
import { useGame, type Screen } from '../store/game'
import { Button, Modal, cx, fmt, money } from './components/kit'
import { Coach } from './components/Coach'
import { dateLabel, playerRank, careerYear } from '../engine/systems/util'
import { episodesThisWeek, recordingCapacity } from '../engine/systems/episodes'
import { upcomingBookings } from '../engine/systems/booking'
import { legendDisplay } from '../engine/licensing'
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

const NAV: { group: string; items: { id: Screen; label: string; icon: string }[] }[] = [
  { group: 'Career', items: [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' }, { id: 'planner', label: 'Weekly planner', icon: '🗓️' }, { id: 'objective', label: 'The Legend', icon: '🏆' },
  ] },
  { group: 'Show', items: [
    { id: 'guests', label: 'Guests', icon: '👥' }, { id: 'studio', label: 'Record', icon: '🎙️' }, { id: 'episodes', label: 'Episodes', icon: '📼' },
  ] },
  { group: 'Insights', items: [
    { id: 'audience', label: 'Audience', icon: '🎧' }, { id: 'reputation', label: 'Reputation & politics', icon: '⚖️' }, { id: 'competitors', label: 'Rankings', icon: '📈' }, { id: 'news', label: 'News & trends', icon: '📰' },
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
  const [summary, setSummary] = useState<{ before: GameState; after: GameState } | null>(null)
  const g = game!
  const advance = () => {
    if (g.activeInterview) {
      const done = !!g.activeInterview.ended
      go(done ? 'publish' : 'interview')
      toast(done ? 'Publish (or discard) your recording before ending the week.' : 'Finish the recording that is still open before ending the week.', 'bad')
      return
    }
    const before = g
    const r = dispatch({ type: 'advanceWeek' })
    if (!r.ok || (r.message && !r.message.startsWith('Advanced'))) { toast(r.message ?? 'Could not advance.', 'bad'); return }
    const after = useGame.getState().game!
    setSummary({ before, after })
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); advance() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  if (g.status !== 'active') return <EndScreen />
  const crises = g.crises.filter((c) => c.status === 'active').length + g.lawsuits.filter((l) => l.status === 'active').length
  const badges: Partial<Record<Screen, number>> = {
    personal: g.decisions.length, crisis: crises, sponsors: g.sponsorOffers.length, company: g.business.networkOffer ? 1 : 0,
    studio: upcomingBookings(g).filter((b) => b.week <= g.week).length + (g.activeInterview ? 1 : 0),
  }
  const eps = episodesThisWeek(g)
  const cap = recordingCapacity(g)
  const legend = legendDisplay(g.config.realPersonContent)
  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-panel px-3 py-2">
        <button className="rounded-md px-2 py-1 lg:hidden" onClick={() => setNavOpen(!navOpen)} aria-label="Toggle navigation" aria-expanded={navOpen}>☰</button>
        <div className="flex items-center gap-2">
          <span aria-hidden><ShowCover podcast={g.podcast} size={34} /></span>
          <div className="leading-tight"><div className="text-sm font-bold">{g.podcast.name}</div><div className="text-[11px] text-muted">{dateLabel(g)} · Year {careerYear(g)}</div></div>
        </div>
        <TopStat label="Cash" value={money(g.finance.cash)} tone={g.finance.cash < 0 ? 'bad' : undefined} />
        <TopStat label="Listeners" value={fmt(g.audience.totalListeners)} />
        <TopStat label="Rank" value={`#${fmt(playerRank(g))}`} />
        <TopStat label="Energy" value={`${Math.round(g.player.energy)}`} tone={g.player.energy < 25 ? 'bad' : undefined} />
        <TopStat label="Episodes this week" value={`${eps}/${cap}`} />
        <div className="ml-auto flex items-center gap-2">
          <Button variant="primary" onClick={advance} title="Advance to next week (Alt+N)">Next week ▶</Button>
        </div>
      </header>
      <div className="grid grid-cols-4 gap-1 border-b border-line bg-panel px-3 py-1 text-center sm:hidden" aria-label="Key numbers">
        <MiniStat label="Cash" value={money(g.finance.cash)} bad={g.finance.cash < 0} />
        <MiniStat label="Listeners" value={fmt(g.audience.totalListeners)} />
        <MiniStat label="Energy" value={`${Math.round(g.player.energy)}`} bad={g.player.energy < 25} />
        <MiniStat label="Episodes" value={`${eps}/${cap}`} />
      </div>
      <div className="flex min-h-0 flex-1">
        {navOpen && <div aria-hidden className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setNavOpen(false)} />}
        <nav aria-label="Main" className={cx('w-56 shrink-0 overflow-y-auto border-r border-line bg-panel p-2', navOpen ? 'fixed inset-y-0 left-0 z-40 mt-[52px]' : 'hidden lg:block')}>
          {NAV.map((grp) => (
            <div key={grp.group} className="mb-3">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">{grp.group}</div>
              {grp.items.map((it) => (
                <button key={it.id} onClick={() => { go(it.id); setNavOpen(false) }} aria-current={screen === it.id ? 'page' : undefined}
                  className={cx('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm', screen === it.id ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink')}>
                  <span aria-hidden>{it.icon}</span><span className="flex-1">{it.id === 'objective' ? legend.name : it.label}</span>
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
    </div>
  )
}

function MiniStat({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
  return <div className="leading-tight"><div className="text-[10px] text-muted">{label}</div><div className={cx('text-xs font-semibold tabular-nums', bad && 'text-bad')}>{value}</div></div>
}

function TopStat({ label, value, tone }: { label: string; value: string; tone?: 'bad' }) {
  return <div className="hidden leading-tight sm:block"><div className="text-[10px] uppercase text-muted">{label}</div><div className={cx('text-sm font-semibold tabular-nums', tone === 'bad' && 'text-bad')}>{value}</div></div>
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

function WeekSummary({ data, onClose }: { data: { before: GameState; after: GameState } | null; onClose: () => void }) {
  if (!data) return null
  const { before, after } = data
  const dl = after.audience.totalListeners - before.audience.totalListeners
  const dc = after.finance.cash - before.finance.cash
  const entries: LogEntry[] = after.log.filter((l) => l.week === before.week).slice(-14)
  const ledger = after.finance.weeklyLedger[after.finance.weeklyLedger.length - 1]
  return (
    <Modal open onClose={onClose} title={`Week ${before.week % 52 + 1} recap`}>
      <div className="mb-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div><div className="text-xs text-muted">Listeners</div><div className={dl >= 0 ? 'text-good' : 'text-bad'}>{dl >= 0 ? '+' : ''}{fmt(dl)}</div></div>
        <div><div className="text-xs text-muted">Cash</div><div className={dc >= 0 ? 'text-good' : 'text-bad'}>{dc >= 0 ? '+' : '−'}{money(Math.abs(dc)).replace('−', '')}</div></div>
        <div><div className="text-xs text-muted">Rank</div><div>#{fmt(playerRank(after))}</div></div>
        <div><div className="text-xs text-muted">Stress</div><div>{Math.round(after.player.stress)}</div></div>
      </div>
      {ledger && (
        <div className="mb-3 rounded-lg bg-panel2 p-2 text-xs">
          <div className="mb-1 font-semibold">Why your cash changed</div>
          {Object.entries(ledger.income).map(([k, v]) => <div key={k} className="flex justify-between"><span>{k}</span><span className="text-good">+{money(v)}</span></div>)}
          {Object.entries(ledger.expenses).map(([k, v]) => <div key={k} className="flex justify-between"><span>{k}</span><span className="text-bad">−{money(v).replace('$', '$')}</span></div>)}
        </div>
      )}
      {(() => {
        const m = after.episodes.filter((e) => e.week === before.week && e.highlight?.kind === 'quote').sort((a, b) => b.metrics.viral - a.metrics.viral)[0]
        if (!m) return null
        const who = m.guestId ? after.guests.find((x) => x.id === m.guestId)?.name : null
        return <div className="mb-3 rounded-lg border-l-4 border-accent2 bg-panel2 p-2 text-sm"><div className="text-xs font-semibold text-accent2">Moment of the week</div><span className="italic">“{m.highlight!.text}”</span>{who && <span className="text-muted"> — {who}, episode {m.number}</span>}</div>
      })()}
      {before.episodes.length === after.episodes.length && after.episodes.filter((e) => e.week === before.week).length === 0 && dl < 0 && <p className="mb-2 text-xs text-warn">You published nothing this week, so casual listeners drifted away.</p>}
      <ul className="max-h-64 space-y-1 overflow-auto text-sm">
        {entries.map((l, i) => <li key={i} className={cx(l.kind === 'bad' && 'text-bad', l.kind === 'good' && 'text-good', l.kind === 'milestone' && 'text-accent')}>• {l.text}</li>)}
      </ul>
      <div className="mt-4 flex justify-end"><Button variant="primary" onClick={onClose} autoFocus>Continue</Button></div>
    </Modal>
  )
}
