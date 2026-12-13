import { LegendEpilogue } from '../components/legendRoad'
import { CareerTimeline } from '../components/maps'
import { DelegationCard } from '../components/empire'
import { careerDisplay } from '../../engine/content/careerTargets'
import { VisualArt } from '../components/VisualArt'
import { ResearchDbCard } from '../components/research'
import { useRef, useState } from 'react'
import { setSoundEnabled, soundEnabled } from '../sfx'
import { storageIsPersistent, useGame } from '../../store/game'
import { Button, Card, Confirm, Empty, Field, Pill, cx, fmt, inputCls, money } from '../components/kit'
import { ACHIEVEMENTS } from '../../engine/systems/achievements'
import { DATA_SOURCE_RECORDS, LICENSE_RECORDS, realPersonContentAvailable } from '../../engine/licensing'
import { careerYear, credibility, playerRank } from '../../engine/systems/util'
import { HOURS_PER_EPISODE } from '../../engine/config'
import { LEGACY_GOALS, canContinueAfterVictory, legacyScore } from '../../engine/systems/legacy'

export function AchievementsScreen() {
  const { game } = useGame()
  const g = game!
  const got = new Map(g.achievements.map((a) => [a.id, a.week]))
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Achievements <span className="text-base font-normal text-muted">{got.size}/{ACHIEVEMENTS.length}</span></h1>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((a) => (
          <div key={a.id} className={cx('rounded-lg border p-3', got.has(a.id) ? 'border-accent bg-panel' : 'border-dashed border-line bg-panel')}>
            <div className={cx('flex items-center gap-2 font-semibold', !got.has(a.id) && 'text-muted')}><VisualArt category="badges" id={a.id} className={cx('h-12 w-12 shrink-0', !got.has(a.id) && 'opacity-50 grayscale')} /><span aria-hidden>{got.has(a.id) ? '' : '🔒'}</span>{a.name}{!got.has(a.id) && <span className="sr-only"> (locked)</span>}</div>
            <div className="text-xs text-muted">{a.description}{got.has(a.id) ? ` · week ${got.get(a.id)! + 1}` : ''}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function HistoryScreen() {
  const { game } = useGame()
  const g = game!
  const [kind, setKind] = useState('')
  const [q, setQ] = useState('')
  const rows = g.log.filter((l) => (!kind || l.kind === kind) && (!q || l.text.toLowerCase().includes(q.toLowerCase()))).slice().reverse()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Career log</h1>
      <CareerTimeline g={g} />
      <div className="flex flex-wrap gap-2">
        <input className={inputCls} placeholder="Search the log" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search log" />
        <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter log"><option value="">Everything</option><option value="milestone">Milestones</option><option value="good">Good news</option><option value="bad">Bad news</option><option value="money">Money</option><option value="info">Info</option></select>
      </div>
      <Card>
        {rows.length === 0 ? <Empty>Nothing logged.</Empty> : (
          <ul className="max-h-[70vh] space-y-1 overflow-auto text-sm">{rows.map((l, i) => <li key={i} className={cx(l.kind === 'bad' && 'text-bad', l.kind === 'good' && 'text-good', l.kind === 'milestone' && 'text-accent')}><span className="mr-2 text-xs text-muted">Y{Math.floor(l.week / 52) + 1} W{(l.week % 52) + 1}</span>{l.text}</li>)}</ul>
        )}
      </Card>
    </div>
  )
}

export function SavesScreen() {
  const { save, slots, load, remove, exportSave, importSave, toast } = useGame()
  const [label, setLabel] = useState('My save')
  const [list, setList] = useState(slots())
  const [del, setDel] = useState<string | null>(null)
  const [paste, setPaste] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const refresh = () => setList(slots())
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Save management</h1>
      <Card title="Save now">
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Label"><input className={inputCls} value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} /></Field>
          <Button variant="primary" onClick={() => { save(`slot-${Date.now()}`, label || 'Save'); refresh() }}>Save to new slot</Button>
          <Button onClick={() => {
            const blob = new Blob([exportSave()], { type: 'application/json' })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = `mic-mogul-${Date.now()}.json`
            a.click()
            URL.revokeObjectURL(a.href)
          }}>Export to file</Button>
          <Button onClick={async () => { try { await navigator.clipboard.writeText(exportSave()); toast('Save copied. Paste it somewhere safe.', 'good') } catch { toast('This browser blocked copying.', 'bad') } }}>Copy save code</Button>
          <Button onClick={() => file.current?.click()}>Import from file</Button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Import save" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const err = importSave(await f.text()); toast(err ?? 'Save imported.', err ? 'bad' : 'good') }} />
        </div>
        {!storageIsPersistent && <p className="mt-2 rounded bg-panel2 p-2 text-sm text-warn" role="status">This browser isn’t letting the game keep saves after you close it. Use “Copy save code” before you leave, and paste it below next time.</p>}
        <details className="mt-2 text-sm"><summary className="cursor-pointer text-muted">Paste a save code</summary>
          <textarea className={cx(inputCls, 'mt-2 h-20 w-full font-mono text-xs')} value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Save code" />
          <Button className="mt-1" size="sm" disabled={!paste.trim()} onClick={() => { const err = importSave(paste.trim()); toast(err ?? 'Save loaded.', err ? 'bad' : 'good'); if (!err) setPaste('') }}>Load this save</Button>
        </details>
        <p className="mt-2 text-xs text-muted">The game autosaves every week. Saves live in this browser’s storage; export files to back them up. Cloud saves are an optional future integration.</p>
      </Card>
      <Card title="Slots">
        {list.length === 0 ? <Empty>No saves.</Empty> : (
          <ul className="space-y-2">{list.map((s) => (
            <li key={s.slot} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-panel2 p-2 text-sm">
              <span><b>{s.label}</b> · {s.name} · week {s.week + 1} · {new Date(s.savedAt).toLocaleString()}</span>
              <span className="flex gap-2"><Button size="sm" onClick={() => { const e = load(s.slot); toast(e ?? 'Loaded.', e ? 'bad' : 'good') }}>Load</Button><Button size="sm" variant="danger" onClick={() => setDel(s.slot)}>Delete</Button></span>
            </li>
          ))}</ul>
        )}
      </Card>
      <Confirm open={!!del} onClose={() => setDel(null)} title="Delete this save?" body="This cannot be undone." confirmLabel="Delete" danger onConfirm={() => { if (del) { remove(del); refresh() } }} />
    </div>
  )
}

export function SettingsScreen() {
  const { theme, setTheme, game, quit, dispatch, toast } = useGame()
  const [confirmQuit, setConfirmQuit] = useState(false)
  const [sound, setSound] = useState(soundEnabled())
  const g = game!
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      <Card title="Play style">
        <div className="flex flex-wrap gap-2">
          <Button variant={g.config.playStyle === 'quick' ? 'primary' : 'subtle'} aria-pressed={g.config.playStyle === 'quick'} onClick={() => { dispatch({ type: 'setPlayStyle', playStyle: 'quick' }); dispatch({ type: 'autopilot' }); toast('Quick mode: your team now handles the details.', 'good') }}>⚡ Quick</Button>
          <Button variant={g.config.playStyle !== 'quick' ? 'primary' : 'subtle'} aria-pressed={g.config.playStyle !== 'quick'} onClick={() => { dispatch({ type: 'setPlayStyle', playStyle: 'indepth' }); toast('In-depth mode: every screen and decision is yours.', 'good') }}>🧠 In-depth</Button>
        </div>
        <p className="mt-2 text-xs text-muted">Quick keeps the core loop (book, record, grow) and lets your team run your schedule, money, sponsors, staff and crises each week. In-depth gives you every screen. Your career carries over either way.</p>
      </Card>
      <DelegationCard g={g} />
      <Card title="Display">
        <div className="flex gap-2"><Button variant={theme === 'dark' ? 'primary' : 'subtle'} onClick={() => setTheme('dark')}>Dark</Button><Button variant={theme === 'light' ? 'primary' : 'subtle'} onClick={() => setTheme('light')}>Light</Button></div>
        <p className="mt-2 text-xs text-muted">Keyboard: Alt+N advances the week. Tab through controls; Esc closes dialogs.</p>
      </Card>
      <Card title="Sound">
        <div className="flex gap-2"><Button variant={sound ? 'primary' : 'subtle'} aria-pressed={sound} onClick={() => { setSoundEnabled(true); setSound(true) }}>Sound effects on</Button><Button variant={!sound ? 'primary' : 'subtle'} aria-pressed={!sound} onClick={() => { setSoundEnabled(false); setSound(false) }}>Off</Button></div>
        <p className="mt-2 text-xs text-muted">Short original chimes for going on air, clip moments, publishing, purchases and the weekly recap.</p>
      </Card>
      <Card title="This career">
        <ul className="text-sm text-muted">
          <li>Seed: {g.seed}</li><li>Play style: {g.config.playStyle === 'quick' ? 'Quick' : 'In-depth'}</li><li>Difficulty: {g.config.difficulty}</li><li>Career limit: {g.config.careerLimitYears ? `${g.config.careerLimitYears} years` : 'none'}</li><li>Save version: {g.saveVersion}</li>
          <li>Content packs: {g.contentPacks.length ? g.contentPacks.map((c) => `${c.name} by ${c.author} (${c.guests} guests)`).join('; ') : 'none'}</li>
        </ul>
      </Card>
      <Card title="Licensing & real-person content">
        <p className="text-sm">Real-person content: <Pill tone={realPersonContentAvailable() ? 'warn' : 'info'}>{realPersonContentAvailable() ? 'licensed build' : 'disabled (fictional stand-ins)'}</Pill></p>
        <ul className="mt-2 text-xs text-muted">{LICENSE_RECORDS.map((r) => <li key={r.subject}>{r.subject}: {r.status}</li>)}</ul>
        <p className="mt-2 text-xs text-muted">Approved real-world data sources: {DATA_SOURCE_RECORDS.filter((d) => d.status === 'approved').length || 'none'}. Live world mode can show real headlines from approved sources, with attribution; everything else in the game is invented.</p>
        <p className="mt-2 text-xs text-muted">Real names and likenesses are enabled only when a license is on record and the build flag is set. Simulated behaviour is always fictional.</p>
      </Card>
      <ResearchDbCard />
      <Card title="Optional AI dialogue">
        <p className="text-sm text-muted">Not configured. The game is fully playable offline with procedural dialogue. An AI provider can only change dialogue text, never numbers (see INTERVIEW_ENGINE.md).</p>
      </Card>
      <Button variant="danger" onClick={() => setConfirmQuit(true)}>Quit to main menu</Button>
      <Confirm open={confirmQuit} onClose={() => setConfirmQuit(false)} title="Quit to main menu?" body="Your progress was autosaved at the start of this week. Changes made since then (this week) are kept only if you save now." confirmLabel="Quit" onConfirm={quit} />
    </div>
  )
}

export function HelpScreen() {
  const { game, go, coachHidden, setCoachHidden } = useGame()
  const legend = careerDisplay(game!)
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">How to play</h1>
      {game!.config.playStyle === 'quick' && (
        <Card title="⚡ Quick mode in four taps">
          <ol className="grid gap-3 sm:grid-cols-4">
            {([['👥', 'Book', 'Tap Invite on a guest card. Green means likely yes.', 'guests'], ['🎙️', 'Record', 'Pick questions, or let your producer finish it.', 'studio'], ['🚀', 'Publish', 'One tap. Good packaging is picked for you.', 'studio'], ['▶️', 'Next week', 'Your team handles money, sponsors and crises.', 'dashboard']] as const).map(([icon, title, text, to], i) => (
              <li key={title}><button onClick={() => go(to)} className="h-full w-full rounded-xl border border-line bg-panel2 p-3 text-center hover:border-accent"><div className="text-4xl" aria-hidden>{icon}</div><div className="mt-1 font-semibold">{i + 1}. {title}</div><p className="mt-1 text-xs text-muted">{text}</p></button></li>
            ))}
          </ol>
          <p className="mt-3 text-sm">🏆 Repeat until you are big enough to land {legend.name}. That last interview you host yourself.</p>
        </Card>
      )}
      <Card title={game!.config.playStyle === 'quick' ? 'The full picture (In-depth mode)' : undefined}>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li><b>Plan your week.</b> In the <button className="underline" onClick={() => go('planner')}>weekly planner</button>, split your hours. Each episode needs {HOURS_PER_EPISODE} recording hours. Keep enough rest or you’ll burn out.</li>
          <li><b>Book guests.</b> In the <button className="underline" onClick={() => go('guests')}>guest directory</button>, start with people near your level: low-fame guests and anyone you already know. Each answer comes with the reasons behind it.</li>
          <li><b>Record.</b> In <button className="underline" onClick={() => go('studio')}>Record</button>, interview guests who are due, or make a solo episode. Read the guest’s comfort meter. Challenging people who hate debate makes them shut down, and follow-ups after great answers pay off.</li>
          <li><b>Publish.</b> Choose the edit, packaging and clips. Sensational headlines spread further but cost trust.</li>
          <li><b>Advance the week</b> (top right, or Alt+N). The world moves on: competitors, news, sponsors, your finances and your past.</li>
          <li><b>Grow up the ladder.</b> Better guests bring bigger audiences. Great interviews make guests friends, and friends refer friends.</li>
          <li><b>Win.</b> Build your access score, earn a path to {legend.name}, make a request, prepare, and nail the final interview. Then publish it.</li>
        </ol>
      </Card>
      <Card title="You can lose">
        <p className="text-sm text-muted">Bankruptcy (10 weeks insolvent), health collapse, losing all professional viability, permanent de-platforming, or running out the career clock. One bad episode never ends a career, and comebacks are possible.</p>
      </Card>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => go('dashboard')}>Go to the dashboard</Button>
        {coachHidden && <Button onClick={() => setCoachHidden(false)}>Show the first-week guide</Button>}
      </div>
    </div>
  )
}

export function EndScreen() {
  const { game, quit, dispatch, go } = useGame()
  const g = game!
  const won = g.status === 'won'
  const legacy = legacyScore(g)
  const legend = careerDisplay(g)
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-line bg-panel p-6 text-center">
        <VisualArt category="career-events" id={won ? 'victory' : /bankrupt/i.test(g.outcome ?? '') ? 'bankruptcy' : 'career-retired'} className="mx-auto aspect-video w-full max-w-md rounded-xl" />
        <h1 className={cx('mt-2 text-3xl font-black', won ? 'text-accent' : 'text-bad')}>{won ? 'VICTORY' : 'CAREER OVER'}</h1>
        <p className="mt-2 text-sm">{g.outcome}</p>
        {won && <p className="mt-1 text-xs text-muted">You completed the {legend.name} interview on your own show. {legend.disclaimer}</p>}
        <LegendEpilogue g={g} />
        <div className="mt-5 grid grid-cols-2 gap-2 text-left text-sm sm:grid-cols-4">
          <div className="rounded bg-panel2 p-2"><div className="text-xs text-muted">Career length</div>{careerYear(g)} yrs ({g.week} wks)</div>
          <div className="rounded bg-panel2 p-2"><div className="text-xs text-muted">Peak audience</div>{fmt(g.audience.peakListeners)}</div>
          <div className="rounded bg-panel2 p-2"><div className="text-xs text-muted">Episodes</div>{g.episodes.length}</div>
          <div className="rounded bg-panel2 p-2"><div className="text-xs text-muted">Best quality</div>{Math.round(Math.max(0, ...g.episodes.map((e) => e.metrics.quality)))}</div>
          <div className="rounded bg-panel2 p-2"><div className="text-xs text-muted">Final rank</div>#{fmt(playerRank(g))}</div>
          <div className="rounded bg-panel2 p-2"><div className="text-xs text-muted">Credibility</div>{credibility(g)}</div>
          <div className="rounded bg-panel2 p-2"><div className="text-xs text-muted">Net worth</div>{money(g.finance.personalWealth)}</div>
          <div className="rounded bg-panel2 p-2"><div className="text-xs text-muted">Achievements</div>{g.achievements.length}</div>
        </div>
        {won && (
          <div className="mt-5 rounded-lg bg-panel2 p-3 text-left">
            <h2 className="text-sm font-semibold">Legacy score: {legacy.total} / 1000</h2>
            <div className="mt-1 grid grid-cols-2 gap-x-4 text-xs text-muted sm:grid-cols-3">{legacy.parts.map((p) => <div key={p.label}>{p.label}: <span className="text-ink">{p.value}</span></div>)}</div>
            {g.postVictory && <p className="mt-2 text-xs text-muted">Legacy goals: {LEGACY_GOALS.filter((x) => g.postVictory!.legacy[x.id] !== undefined).map((x) => x.name).join(', ') || 'none'}.</p>}
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {canContinueAfterVictory(g) && <Button variant="primary" onClick={() => { const r = dispatch({ type: 'continueAfterVictory' }); if (r.ok) go('objective') }}>Keep playing (legacy mode)</Button>}
          <Button variant={canContinueAfterVictory(g) ? 'subtle' : 'primary'} onClick={quit}>Main menu</Button>
        </div>
        {canContinueAfterVictory(g) && <p className="mt-2 text-xs text-muted">Your victory is saved for good. In legacy mode there is no deadline, and if the career later falls apart you retire as a winner.</p>}
        <div className="mt-5 text-left">
          <h2 className="mb-1 text-sm font-semibold text-muted">Career milestones</h2>
          <ul className="max-h-56 space-y-0.5 overflow-auto text-xs">{g.log.filter((l) => l.kind === 'milestone').map((l, i) => <li key={i}><span className="text-muted">Y{Math.floor(l.week / 52) + 1} W{(l.week % 52) + 1}</span> {l.text}</li>)}</ul>
        </div>
        <p className="mt-3 text-xs text-muted">Seed {g.seed} · {g.config.difficulty}. Replay the same seed to try a different path.</p>
      </div>
    </div>
  )
}

export function NoGame() {
  return <Empty>No game loaded.</Empty>
}
