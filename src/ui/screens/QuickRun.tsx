import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../store/game'
import { today, useQuickRun } from '../../store/quickRun'
import {
  QR_FINAL_PASS, QR_LEGEND_AT, QR_RETRY_WEEKS, QR_WEEKS, canBook, compact, dailySeed, fanbase, legendGuest, legendReady, offers, requiredListeners, shareText, summary,
  type QRGuest, type QRTurn, type QuickRunState,
} from '../../engine/quickRun'
import { HOST_STYLES, MOVE_INFO, MOVE_READ, type QRMove } from '../../engine/content/quickRun'
import { REAL_PEOPLE_NOTICE } from '../../engine/content/realPeople'
import { hashSeed } from '../../engine/rng'
import { GuestPortrait } from '../art'
import { Button, Pill, cx } from '../components/kit'

export const PUBLIC_URL = 'https://cdnpublicstandard.github.io/Mic-mogul/'

const MOOD_UI: Record<QRTurn['mood'], { label: string; cls: string; icon: string }> = {
  good: { label: 'Great answer', cls: 'border-good/70 bg-good/10', icon: '🔥' },
  ok: { label: 'Solid', cls: 'border-line bg-panel2', icon: '👍' },
  bad: { label: 'Flopped', cls: 'border-bad/70 bg-bad/10', icon: '😬' },
}

const portrait = (g: Pick<QRGuest, 'id' | 'name' | 'category' | 'real' | 'legend'>) => ({ id: g.id, name: g.name, category: g.category, isReal: g.real || !!g.legend })

export function QuickRunScreen() {
  const run = useQuickRun((s) => s.run)
  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col p-3 pb-8 sm:p-4" id="main">
      {run ? <RunView run={run} /> : <QuickSetup />}
    </div>
  )
}

function QuickSetup() {
  const setMenu = useGame((s) => s.setMenu)
  const { start, stats } = useQuickRun()
  const date = today()
  const [daily, setDaily] = useState(true)
  const [real, setReal] = useState(true)
  const doneToday = stats.daily[date]
  const legend = legendGuest(real).name
  const go = (host: (typeof HOST_STYLES)[number]['id']) => {
    const seed = daily ? dailySeed(date) : hashSeed(`quick:${Date.now()}:${Math.random()}`)
    start({ seed, real, host, daily: daily ? date : null })
  }
  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setMenu('main')}>← Menu</Button>
        {stats.runs > 0 && <span className="text-xs text-muted">Landed {stats.landed}/{stats.runs}{stats.bestWeek ? ` · best: week ${stats.bestWeek}` : ''}</span>}
      </div>
      <div className="text-center">
        <div aria-hidden className="text-5xl">⚡🎙️</div>
        <h1 className="mt-1 text-3xl font-black tracking-tight">Quick Run</h1>
        <p className="mt-1 text-sm text-muted">Land <b className="text-ink">{legend}</b> in {QR_WEEKS} weeks. About 5–10 minutes.</p>
      </div>
      <ol className="my-4 space-y-1.5 text-sm">
        <li>🎟️ <b>Book a guest</b> each week. Bigger names bring more listeners.</li>
        <li>🎤 <b>Ask three questions.</b> Read the room and pick the right move.</li>
        <li>📞 Hit <b>{compact(QR_LEGEND_AT)} listeners</b> and {legend.split(' ')[0]}’s producer calls.</li>
      </ol>
      <div role="radiogroup" aria-label="Run type" className="mb-3 grid grid-cols-2 gap-2">
        <button role="radio" aria-checked={daily} onClick={() => setDaily(true)} className={cx('rounded-xl border-2 p-2 text-left text-sm', daily ? 'border-accent bg-panel' : 'border-line')}>
          <div className="font-bold">📅 Daily challenge</div><div className="text-xs text-muted">Same guests for everyone today</div>
        </button>
        <button role="radio" aria-checked={!daily} onClick={() => setDaily(false)} className={cx('rounded-xl border-2 p-2 text-left text-sm', !daily ? 'border-accent bg-panel' : 'border-line')}>
          <div className="font-bold">🎲 Random run</div><div className="text-xs text-muted">A fresh set of guests</div>
        </button>
      </div>
      {daily && doneToday && <p className="mb-3 rounded-lg border border-line bg-panel2 p-2 text-center text-sm">Today: <b>{doneToday.title}</b> ({doneToday.grade}) {doneToday.row}<br /><span className="text-xs text-muted">You can play it again; your first result is the one that counts.</span></p>}
      <label className="mb-4 flex items-center justify-between gap-2 text-sm">
        <span>Guests</span>
        <select className="rounded-lg border border-line bg-panel2 px-2 py-1.5 text-sm" value={real ? 'real' : 'fictional'} onChange={(e) => setReal(e.target.value === 'real')} aria-label="Guest pool">
          <option value="real">🌍 Real people + fictional cast</option>
          <option value="fictional">🎭 Fictional cast only</option>
        </select>
      </label>
      <h2 className="mb-2 text-center text-sm font-bold uppercase tracking-wide text-muted">Pick your hosting style to start</h2>
      <div className="grid grid-cols-2 gap-2">
        {HOST_STYLES.map((h) => (
          <button key={h.id} onClick={() => go(h.id)} className="rounded-2xl border-2 border-line bg-panel p-3 text-left transition hover:border-accent active:scale-[0.98]">
            <div aria-hidden className="text-3xl">{h.icon}</div>
            <div className="font-bold">{h.name}</div>
            <div className="text-xs text-muted">{h.blurb}</div>
          </button>
        ))}
      </div>
      {real && <p className="mt-4 text-[11px] leading-snug text-muted">{REAL_PEOPLE_NOTICE}</p>}
    </>
  )
}

function TopBar({ run }: { run: QuickRunState }) {
  const abandon = useQuickRun((s) => s.abandon)
  const setMenu = useGame((s) => s.setMenu)
  const [confirm, setConfirm] = useState(false)
  const pct = Math.min(100, (run.listeners / QR_LEGEND_AT) * 100)
  const legend = legendGuest(run.real)
  return (
    <div className="sticky top-0 z-10 -mx-3 mb-3 border-b border-line bg-bg/95 px-3 pb-2 pt-1 backdrop-blur sm:-mx-4 sm:px-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-bold">Week {run.week}<span className="text-muted">/{QR_WEEKS}</span></span>
        <span className="truncate px-2 text-xs text-muted">{run.showName}{run.daily ? ' · Daily' : ''}</span>
        {confirm
          ? <span className="flex gap-1"><Button size="sm" variant="danger" onClick={() => { abandon(); setMenu('main') }}>Quit run</Button><Button size="sm" onClick={() => setConfirm(false)}>Stay</Button></span>
          : <Button size="sm" variant="ghost" onClick={() => setConfirm(true)} aria-label="Quit this run">✕</Button>}
      </div>
      <div className="mt-1 flex items-center gap-2" title={`${legend.name} calls at ${compact(QR_LEGEND_AT)} listeners`}>
        <span className="text-sm font-bold tabular-nums">🎧 {compact(run.listeners)}</span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-panel2" role="progressbar" aria-label={`Listeners toward ${legend.name}`} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className={cx('h-full rounded-full transition-all duration-700', pct >= 100 ? 'bg-good' : 'bg-accent')} style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs text-muted">{run.legendUnlocked ? '📞' : `🏆 ${compact(QR_LEGEND_AT)}`}</span>
      </div>
    </div>
  )
}

function RunView({ run }: { run: QuickRunState }) {
  const error = useQuickRun((s) => s.error)
  if (run.phase === 'over') return <ResultCard run={run} />
  return (
    <>
      <TopBar run={run} />
      {run.phase === 'pick' && <PickGuest run={run} />}
      {run.phase === 'interview' && <Interview run={run} />}
      {run.phase === 'recap' && <Recap run={run} />}
      {error && <p role="alert" className="mt-3 text-center text-sm text-bad">{error}</p>}
      {run.real && <p className="mt-auto pt-6 text-[11px] leading-snug text-muted">Real people here are simulated from their public persona. Their lines are written for the game, not real quotes, and imply no endorsement.</p>}
    </>
  )
}

function traits(g: QRGuest): string {
  const top = (['warm', 'tough', 'play', 'ideas', 'digging'] as QRMove[]).sort((a, b) => g[b] - g[a]).slice(0, 2)
  return top.map((m) => MOVE_INFO[m].icon).join(' ')
}

function PickGuest({ run }: { run: QuickRunState }) {
  const act = useQuickRun((s) => s.act)
  const legend = legendGuest(run.real)
  const week = run.episodes.length === 0
  return (
    <>
      {legendReady(run) && (
        <div className="mb-4 animate-pulse rounded-2xl border-2 border-[#f5b301] bg-[#f5b301]/10 p-4 text-center">
          <div aria-hidden className="text-4xl">📞</div>
          <div className="text-lg font-black">{legend.name}’s producer is calling!</div>
          <p className="mb-3 text-sm text-muted">Five questions. Score {QR_FINAL_PASS}+ points and you’ve landed {legend.name.split(' ')[0]}. Miss, and you wait {QR_RETRY_WEEKS} weeks.</p>
          <Button variant="primary" className="w-full text-base" onClick={() => act({ type: 'callLegend' })}>Take the interview</Button>
          <p className="mt-2 text-xs text-muted">Or book one more guest first:</p>
        </div>
      )}
      <h2 className="mb-1 text-xl font-black">Who’s on the show this week?</h2>
      {week && <p className="mb-2 text-sm text-muted">Bigger names bring more listeners but are tougher interviews. Icons show what they enjoy.</p>}
      <div className="space-y-2">
        {offers(run).map((g, i) => {
          const ok = canBook(run, g)
          return (
            <button key={g.id} disabled={!ok} onClick={() => act({ type: 'pick', index: i })} className={cx('flex w-full items-center gap-3 rounded-2xl border-2 bg-panel p-3 text-left transition', ok ? 'border-line hover:border-accent active:scale-[0.98]' : 'cursor-not-allowed border-line opacity-50')}>
              <GuestPortrait guest={portrait(g)} size={56} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1 font-bold">{g.name} {g.real && <Pill tone="info">Simulated</Pill>}</div>
                <div className="truncate text-xs text-muted">{g.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
                  <span aria-label={`Fame ${g.fame}`}>{'★'.repeat(Math.max(1, Math.round(g.fame / 20)))}</span>
                  <span>up to +{compact(fanbase(g.fame))} 🎧</span>
                  <span aria-label="Enjoys">{traits(g)}</span>
                </div>
              </div>
              {!ok && <span className="text-right text-xs font-semibold text-warn">🔒 {compact(requiredListeners(g.fame))}<br />listeners</span>}
            </button>
          )
        })}
      </div>
    </>
  )
}

function Bubble({ t, guest }: { t: QRTurn; guest: QRGuest }) {
  const m = MOOD_UI[t.mood]
  return (
    <div className="space-y-1">
      <p className="ml-8 rounded-2xl rounded-br-sm bg-accent/15 px-3 py-2 text-sm"><span aria-hidden>{MOVE_INFO[t.move].icon} </span>{t.question}</p>
      <div className={cx('mr-6 rounded-2xl rounded-bl-sm border-2 px-3 py-2 text-sm', m.cls)}>
        <div className="mb-0.5 flex items-center justify-between gap-2 text-xs font-bold">
          <span>{guest.name.split(' ')[0]}</span>
          <span>{m.icon} {m.label} {t.points >= 0 ? `+${t.points}` : t.points}{t.clip ? ' · 🎬 CLIP!' : ''}</span>
        </div>
        <p>“{t.reply}”</p>
        {t.bombshell && <p className="mt-1 text-xs font-semibold">{t.bombshell === 'checked' ? '✅ You fact-checked it live. Respect.' : t.bombshell === 'rode-good' ? '💥 You let it ride. The internet explodes!' : '📉 You let it ride. It backfires.'}</p>}
      </div>
    </div>
  )
}

function Interview({ run }: { run: QuickRunState }) {
  const act = useQuickRun((s) => s.act)
  const iv = run.interview!
  const g = iv.guest
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }) }, [iv.turns.length, iv.bombshell])
  const pts = iv.turns.reduce((a, t) => a + t.points, 0)
  return (
    <div className={cx('rounded-2xl', iv.final && 'border-2 border-[#f5b301] p-2')}>
      <div className="mb-3 flex items-center gap-3">
        <GuestPortrait guest={portrait(g)} size={64} legend={!!g.legend} mood={iv.turns.at(-1)?.mood} />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-wide text-bad">● On air{iv.final ? ' · The big one' : ''}</div>
          <div className="text-lg font-black leading-tight">{g.name}</div>
          <div className="truncate text-xs text-muted">{g.title}</div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black tabular-nums">{pts}</div>
          <div className="text-[10px] text-muted">{iv.final ? `need ${QR_FINAL_PASS}` : 'points'}</div>
        </div>
      </div>
      <div className="mb-2 flex gap-1" aria-label={`Question ${Math.min(iv.q + 1, iv.total)} of ${iv.total}`}>
        {Array.from({ length: iv.total }, (_, i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full', i < iv.turns.length ? (iv.turns[i]!.mood === 'good' ? 'bg-good' : iv.turns[i]!.mood === 'bad' ? 'bg-bad' : 'bg-muted') : i === iv.q ? 'bg-accent' : 'bg-panel2')} />)}
      </div>
      <div className="space-y-3" aria-live="polite">
        {iv.turns.map((t, i) => <Bubble key={i} t={t} guest={g} />)}
      </div>
      {iv.bombshell ? (
        <div className="mt-4 rounded-2xl border-2 border-bad bg-bad/10 p-3">
          <div className="text-sm font-black uppercase text-bad">💣 Bombshell!</div>
          <p className="my-2 text-sm">{iv.bombshell}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button className="flex-col" onClick={() => act({ type: 'bombshell', choice: 'check' })}>✅ Fact-check it<br /><span className="text-[10px] text-muted">Safe, small boost</span></Button>
            <Button variant="danger" className="flex-col" onClick={() => act({ type: 'bombshell', choice: 'ride' })}>💥 Let it ride<br /><span className="text-[10px] opacity-80">Viral… or backlash</span></Button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          {iv.readMove && <p className="mb-2 rounded-lg bg-panel2 px-3 py-2 text-xs"><b>👀 Read the room:</b> {MOVE_READ[iv.readMove]}</p>}
          <div className="space-y-2">
            {iv.options.map((m) => (
              <button key={m} onClick={() => act({ type: 'ask', move: m })} className="flex w-full items-start gap-2 rounded-xl border-2 border-line bg-panel p-2.5 text-left transition hover:border-accent active:scale-[0.98]">
                <span aria-hidden className="text-2xl leading-none">{MOVE_INFO[m].icon}</span>
                <span><span className="block text-sm font-bold">{MOVE_INFO[m].label}</span><span className="block text-xs text-muted">“{iv.questions[m]}”</span></span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div ref={end} />
    </div>
  )
}

function Recap({ run }: { run: QuickRunState }) {
  const act = useQuickRun((s) => s.act)
  const ep = run.episodes[run.episodes.length - 1]!
  const rc = run.recap!
  const legend = legendGuest(run.real)
  const last = run.week >= QR_WEEKS
  const head = ep.final ? { icon: '😔', text: `${legend.name.split(' ')[0]} passed… for now` } : ep.result === 'hit' ? { icon: ep.clip ? '🔥' : '🎉', text: ep.clip ? 'It went viral!' : 'Banger episode!' } : ep.result === 'ok' ? { icon: '👍', text: 'Decent episode' } : rc.gained >= 0 ? { icon: '😐', text: 'Quiet episode' } : { icon: '📉', text: 'Rough episode' }
  return (
    <div className="text-center">
      <div aria-hidden className="text-6xl">{head.icon}</div>
      <h2 className="mt-1 text-2xl font-black">{head.text}</h2>
      <p className="text-sm text-muted">Week {ep.week} · {ep.guest.name} · {ep.points} {Math.abs(ep.points) === 1 ? 'point' : 'points'}</p>
      {!ep.final && <div className={cx('my-4 text-4xl font-black tabular-nums', rc.gained >= 0 ? 'text-good' : 'text-bad')}>{rc.gained >= 0 ? '+' : ''}{compact(rc.gained)} <span className="text-lg">listeners</span></div>}
      {rc.news && <p className="mx-auto mb-3 max-w-sm rounded-lg border border-line bg-panel2 p-2 text-sm">{rc.news}{rc.newsEffect ? <b className={rc.newsEffect > 0 ? ' text-good' : ' text-bad'}> {rc.newsEffect > 0 ? '+' : ''}{compact(rc.newsEffect)}</b> : null}</p>}
      {rc.legendCall && <p className="mb-3 font-bold text-good">📞 You hit {compact(QR_LEGEND_AT)}! {legend.name}’s producer wants to talk.</p>}
      <Button variant="primary" className="w-full text-base" onClick={() => act({ type: 'next' })}>{last ? 'See how your season went' : `Week ${run.week + 1} →`}</Button>
    </div>
  )
}

function ResultCard({ run }: { run: QuickRunState }) {
  const setMenu = useGame((s) => s.setMenu)
  const { abandon, start } = useQuickRun()
  const m = summary(run)
  const [copied, setCopied] = useState<string | null>(null)
  const landed = !!run.result?.landed
  const legend = legendGuest(run.real)
  const share = async () => {
    const text = shareText(run, PUBLIC_URL)
    try {
      if (navigator.share) { await navigator.share({ text }); return }
      await navigator.clipboard.writeText(text)
      setCopied('Copied! Paste it anywhere.')
    } catch { setCopied(text) }
  }
  const again = () => start({ seed: hashSeed(`quick:${Date.now()}:${Math.random()}`), real: run.real, host: run.host, daily: null })
  return (
    <div className="pt-2">
      <div className={cx('overflow-hidden rounded-3xl border-2 p-5 text-center shadow-xl', landed ? 'border-[#f5b301] bg-gradient-to-b from-[#f5b301]/25 to-panel' : 'border-line bg-panel')} data-testid="result-card">
        <div className="text-xs font-bold uppercase tracking-widest text-muted">Mic Mogul · Quick Run{run.daily ? ` · ${run.daily}` : ''}</div>
        <div aria-hidden className="mt-2 text-6xl">{landed ? '🏆' : '🎙️'}</div>
        <h1 className="mt-2 text-2xl font-black leading-tight">{m.title}</h1>
        <div className="mt-3 flex items-center justify-center gap-3">
          <div><div className="text-5xl font-black">{m.grade}</div><div className="text-[10px] uppercase text-muted">grade</div></div>
          <div className="h-12 w-px bg-line" />
          <div><div className="text-2xl font-black">{m.record}</div><div className="text-[10px] uppercase text-muted">record</div></div>
          <div className="h-12 w-px bg-line" />
          <div><div className="text-2xl font-black">{compact(m.listeners)}</div><div className="text-[10px] uppercase text-muted">listeners</div></div>
        </div>
        <div className="mt-3 break-all text-2xl tracking-wider" aria-label="Season, week by week">{m.row}</div>
        {m.best && <p className="mt-2 text-sm"><b>Best moment:</b> {m.best}</p>}
        <p className="mt-2 text-xs text-muted">{run.showName} · {HOST_STYLES.find((h) => h.id === run.host)?.name}</p>
      </div>
      <div className="mt-4 grid gap-2">
        <Button variant="primary" className="text-base" onClick={share}>📤 Share result</Button>
        {copied && <p className="whitespace-pre-wrap rounded-lg bg-panel2 p-2 text-center text-xs" role="status">{copied}</p>}
        <Button onClick={again}>🎲 Play again</Button>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => { abandon() }}>⚡ Quick Run menu</Button>
          <Button onClick={() => { abandon(); setMenu('main') }}>🏠 Main menu</Button>
        </div>
      </div>
      {!landed && <p className="mt-3 text-center text-sm text-muted">Tip: follow 👀 Read the room, and book the biggest name you can. {legend.name.split(' ')[0]} calls at {compact(QR_LEGEND_AT)} listeners.</p>}
      {run.real && <p className="mt-4 text-[11px] leading-snug text-muted">{REAL_PEOPLE_NOTICE}</p>}
    </div>
  )
}
