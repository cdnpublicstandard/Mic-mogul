import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../store/game'
import { today, useQuickRun } from '../../store/quickRun'
import {
  QR_FINAL_PASS, QR_LEGEND_AT, QR_RETRY_WEEKS, QR_WEEKS, canBook, challengeUrl, compact, dailyHost, dailySeed, fanbase, legendGuest, legendReady, offers, requiredListeners, shareText, signed, studio, summary,
  type Challenge, type QRGuest, type QROption, type QRTurn, type QuickRunState,
} from '../../engine/quickRun'
import { HOST_BY_ID, HOST_STYLES, MOVE_INFO, SPECIAL_INFO, type QRMove } from '../../engine/content/quickRun'
import { QUIRK_BY_ID } from '../../engine/content/quickRunStories'
import { REAL_PEOPLE_NOTICE } from '../../engine/content/realPeople'
import { hashSeed } from '../../engine/rng'
import { visualPath } from '../visualAssets'
import { motionPref, setMotionPref, setSoundEnabled, soundEnabled, play } from '../sfx'
import { Confetti, CountUp, GuestFace, StudioStage } from '../components/studioStage'
import { exprFor } from '../studioMood'
import { Button, Pill, cx } from '../components/kit'
import { PUBLIC_URL } from '../links'


const MOOD_UI: Record<QRTurn['mood'], { label: string; cls: string; icon: string }> = {
  good: { label: 'Great answer', cls: 'border-good/70 bg-good/10', icon: '🔥' },
  ok: { label: 'Solid', cls: 'border-line bg-panel2', icon: '👍' },
  bad: { label: 'Flopped', cls: 'border-bad/70 bg-bad/10', icon: '😬' },
}
const optionInfo = (m: QROption) => (m in MOVE_INFO ? { ...MOVE_INFO[m as QRMove], hint: '' } : SPECIAL_INFO[m as keyof typeof SPECIAL_INFO])
const TIER_UI = [
  { label: '🌱 Rising', note: 'Easy to talk to. Fans stay loyal, and they may introduce you to someone bigger.' },
  { label: '📈 Mid-size', note: 'A solid audience and a fair challenge.' },
  { label: '⭐ Star', note: 'Huge reach, tough interview. A flop costs more.' },
]

export function QuickRunScreen() {
  const run = useQuickRun((s) => s.run)
  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col p-3 pb-8 sm:p-4" id="main">
      {run ? <RunView run={run} /> : <QuickSetup />}
    </div>
  )
}

function SoundMotion() {
  const [sound, setSound] = useState(soundEnabled())
  const [motion, setMotion] = useState(motionPref())
  const reduced = motion === 'reduced'
  return (
    <span className="flex items-center">
      <Button size="sm" variant="ghost" aria-pressed={!sound} aria-label={sound ? 'Mute sound' : 'Turn sound on'} title={sound ? 'Mute' : 'Sound on'} onClick={() => { setSoundEnabled(!sound); setSound(!sound) }}>{sound ? '🔊' : '🔇'}</Button>
      <Button size="sm" variant="ghost" aria-pressed={reduced} aria-label={reduced ? 'Turn animations on' : 'Reduce motion'} title={reduced ? 'Animations off' : 'Animations on'} onClick={() => { const m = reduced ? 'full' : 'reduced'; setMotionPref(m); setMotion(m) }}>{reduced ? '⏸️' : '✨'}</Button>
    </span>
  )
}

function QuickSetup() {
  const setMenu = useGame((s) => s.setMenu)
  const { start, stats, invite, setInvite, notice, dismissNotice } = useQuickRun()
  const date = today()
  const [daily, setDaily] = useState(true)
  const [real, setReal] = useState(true)
  const doneToday = stats.daily[date]
  const legend = legendGuest(real).name
  const todayHost = HOST_BY_ID.get(dailyHost(date))!
  const go = (host: (typeof HOST_STYLES)[number]['id']) => {
    const seed = daily ? dailySeed(date) : hashSeed(`quick:${Date.now()}:${Math.random()}`)
    start({ seed, real, host, daily: daily ? date : null })
  }
  return (
    <>
      <div className="mb-2 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setMenu('main')}>← Menu</Button>
        <span className="flex items-center gap-2 text-xs text-muted">
          {stats.runs > 0 && <span>Landed {stats.landed}/{stats.runs}{stats.bestWeek ? ` · best wk ${stats.bestWeek}` : ''}</span>}
          {(stats.streak ?? 0) > 1 && <span title="Days in a row you played the daily">🔥 {stats.streak}</span>}
          <SoundMotion />
        </span>
      </div>
      {notice && <p role="alert" className="mb-2 rounded-lg border border-warn/60 bg-warn/10 p-2 text-sm">{notice} <button className="underline" onClick={dismissNotice}>OK</button></p>}
      {invite && <InviteCard invite={invite} onPlay={() => start(invite)} onDismiss={() => setInvite(null)} />}
      <StudioStage listeners={1000} live={false} host={{ icon: daily ? todayHost.icon : '🎙️', name: 'you' }} />
      <div className="text-center">
        <h1 className="text-3xl font-black tracking-tight">Quick Run</h1>
        <p className="mt-1 text-sm text-muted">Grow a tiny show into a hit and land <b className="text-ink">{legend}</b> in {QR_WEEKS} weeks. About 10 minutes.</p>
      </div>
      <ol className="my-3 grid grid-cols-3 gap-2 text-center text-xs">
        <li className="rounded-xl bg-panel p-2"><div className="text-2xl" aria-hidden>🎟️</div><b>Book</b> a guest each week</li>
        <li className="rounded-xl bg-panel p-2"><div className="text-2xl" aria-hidden>🎤</div><b>Read them</b> and ask the right thing</li>
        <li className="rounded-xl bg-panel p-2"><div className="text-2xl" aria-hidden>📞</div><b>{compact(QR_LEGEND_AT)}</b> listeners and the Legend calls</li>
      </ol>
      <div role="radiogroup" aria-label="Run type" className="mb-3 grid grid-cols-2 gap-2">
        <button role="radio" aria-checked={daily} onClick={() => setDaily(true)} className={cx('rounded-xl border-2 p-2 text-left text-sm', daily ? 'border-accent bg-panel' : 'border-line')}>
          <div className="font-bold">📅 Daily challenge</div><div className="text-xs text-muted">Same guests and host for everyone. New at midnight UTC.</div>
        </button>
        <button role="radio" aria-checked={!daily} onClick={() => setDaily(false)} className={cx('rounded-xl border-2 p-2 text-left text-sm', !daily ? 'border-accent bg-panel' : 'border-line')}>
          <div className="font-bold">🎲 Random run</div><div className="text-xs text-muted">Fresh guests, pick your own style</div>
        </button>
      </div>
      {daily && doneToday && <p className="mb-3 rounded-lg border border-line bg-panel2 p-2 text-center text-sm">Today: <b>{doneToday.title}</b> ({doneToday.grade}) {doneToday.row}<br /><span className="text-xs text-muted">Play again if you like; your first result is the one that counts.</span></p>}
      <label className="mb-3 flex items-center justify-between gap-2 text-sm">
        <span>Guests</span>
        <select className="rounded-lg border border-line bg-panel2 px-2 py-1.5 text-sm" value={real ? 'real' : 'fictional'} onChange={(e) => setReal(e.target.value === 'real')} aria-label="Guest pool">
          <option value="real">🌍 Real people + fictional cast</option>
          <option value="fictional">🎭 Fictional cast only</option>
        </select>
      </label>
      {daily ? (
        <>
          <p className="mb-2 text-center text-sm">Today’s host style: <b>{todayHost.icon} {todayHost.name}</b><br /><span className="text-xs text-muted">{todayHost.blurb}</span></p>
          <Button variant="primary" className="w-full py-3 text-base" onClick={() => go(todayHost.id)}>▶ Start today’s challenge</Button>
          {!real && <p className="mt-1 text-center text-[11px] text-muted">The fictional-cast daily is its own challenge, compared only with others who chose it.</p>}
        </>
      ) : (
        <>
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
        </>
      )}
      {real && <p className="mt-4 text-[11px] leading-snug text-muted">{REAL_PEOPLE_NOTICE}</p>}
    </>
  )
}

function InviteCard({ invite, onPlay, onDismiss }: { invite: Challenge; onPlay: () => void; onDismiss: () => void }) {
  const h = HOST_BY_ID.get(invite.host)!
  return (
    <div className="qr-in mb-3 rounded-2xl border-2 border-accent2 bg-panel p-3 text-center">
      <div className="text-sm font-black">🎯 You’ve been challenged!</div>
      <p className="my-1 text-sm">{invite.daily ? `Daily challenge ${invite.daily}` : 'A shared season'} · {h.icon} {h.name} · {invite.real ? 'Real people + fictional cast' : 'Fictional cast'}</p>
      <p className="mb-2 text-xs text-muted">Same guests, same host style. Beat their result.</p>
      <div className="grid grid-cols-2 gap-2"><Button variant="primary" onClick={onPlay}>Play this challenge</Button><Button onClick={onDismiss}>No thanks</Button></div>
    </div>
  )
}

function TopBar({ run }: { run: QuickRunState }) {
  const abandon = useQuickRun((s) => s.abandon)
  const save = useQuickRun((s) => s.save)
  const setMenu = useGame((s) => s.setMenu)
  const [confirm, setConfirm] = useState(false)
  const pct = Math.min(100, (run.listeners / QR_LEGEND_AT) * 100)
  const legend = legendGuest(run.real)
  return (
    <div className="sticky top-0 z-10 -mx-3 mb-2 border-b border-line bg-bg/95 px-3 pb-2 pt-1 backdrop-blur sm:-mx-4 sm:px-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-bold">Week {run.week}<span className="text-muted">/{QR_WEEKS}</span></span>
        <span className="truncate px-1 text-xs text-muted">{run.showName}{run.daily ? ' · Daily' : ''}</span>
        <span className="flex items-center">
          <SoundMotion />
          {confirm
            ? <span className="flex gap-1"><Button size="sm" variant="danger" onClick={() => { abandon(); setMenu('main') }}>Quit run</Button><Button size="sm" onClick={() => setConfirm(false)}>Stay</Button></span>
            : <Button size="sm" variant="ghost" onClick={() => setConfirm(true)} aria-label="Quit this run">✕</Button>}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-2" title={`${legend.name} calls at ${compact(QR_LEGEND_AT)} listeners`}>
        <span className="text-sm font-bold tabular-nums">🎧 {compact(run.listeners)}</span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-panel2" role="progressbar" aria-label={`Listeners toward ${legend.name}`} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className={cx('h-full rounded-full transition-all duration-700', pct >= 100 ? 'bg-good' : 'bg-accent')} style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs text-muted">{run.legendUnlocked ? '📞' : `🏆 ${compact(QR_LEGEND_AT)}`}</span>
      </div>
      <div className="mt-0.5 text-[11px] text-muted"><span title="Loyal fans never drift away, and bring friends">💛 {compact(run.loyal ?? 0)} loyal</span></div>
      {save.kind !== 'ok' && <p role="status" className="mt-1 rounded bg-warn/15 px-2 py-1 text-[11px] text-warn">{save.kind === 'memory' ? '⚠️ This browser isn’t keeping saves: finish the run before you close the page.' : `⚠️ ${save.message}`}</p>}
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
  const top = (['warm', 'tough', 'play', 'ideas', 'digging'] as QRMove[]).sort((a, b) => g[b] - g[a]).slice(0, 1)
  return top.map((m) => MOVE_INFO[m].icon).join(' ')
}

function GuestCard({ run, g, i }: { run: QuickRunState; g: QRGuest; i: number }) {
  const act = useQuickRun((s) => s.act)
  const ok = canBook(run, g)
  const quirk = g.quirk ? QUIRK_BY_ID.get(g.quirk) : null
  const bonus = g.tier === 3
  const tier = bonus ? null : TIER_UI[g.tier ?? i]
  return (
    <button disabled={!ok} onClick={() => act({ type: 'pick', index: i })} className={cx('qr-in flex w-full items-center gap-3 rounded-2xl border-2 bg-panel p-3 text-left transition', bonus ? 'border-accent2' : 'border-line', ok ? 'hover:border-accent active:scale-[0.98]' : 'cursor-not-allowed opacity-50')} style={{ animationDelay: `${i * 0.06}s` }}>
      <GuestFace guest={g} expr={quirk?.id === 'nervous' ? 'nervous' : quirk?.id === 'deadpan' ? 'neutral' : 'happy'} size={58} />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold uppercase tracking-wide text-muted">{bonus ? (g.returning ? '🔁 Back by popular demand' : `🤝 Referred by ${g.referredBy}`) : tier!.label}</div>
        <div className="flex flex-wrap items-center gap-1 font-bold">{g.name} {g.real && <Pill tone="info">Simulated</Pill>}</div>
        <div className="truncate text-xs text-muted">{g.title}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
          <span aria-label={`Fame ${g.fame}`}>{'★'.repeat(Math.max(1, Math.round(g.fame / 20)))}</span>
          <span>up to +{compact(fanbase(g.fame))} 🎧</span>
          {quirk ? <span>{quirk.icon} {quirk.label}</span> : <span aria-label="Seems to enjoy">{traits(g)}</span>}
        </div>
        <div className="mt-0.5 text-[11px] text-muted">{bonus ? (g.returning ? 'They already like you: they start relaxed.' : 'No listener minimum: they’re doing it as a favour.') : tier!.note}</div>
      </div>
      {!ok && <span className="text-right text-xs font-semibold text-warn">🔒 {compact(requiredListeners(g.fame))}<br />listeners</span>}
    </button>
  )
}

function PickGuest({ run }: { run: QuickRunState }) {
  const act = useQuickRun((s) => s.act)
  const legend = legendGuest(run.real)
  const firstWeek = run.episodes.length === 0
  return (
    <>
      <StudioStage listeners={run.listeners} live={false} host={HOST_BY_ID.get(run.host)!} guest={null} />
      {legendReady(run) && (
        <div className="mb-4 rounded-2xl border-2 border-[#f5b301] bg-[#f5b301]/10 p-4 text-center">
          <div aria-hidden className="qr-bob text-4xl">📞</div>
          <div className="text-lg font-black">{legend.name}’s producer is calling!</div>
          <p className="mb-3 text-sm text-muted">Five questions. Score {QR_FINAL_PASS}+ points to land {legend.name.split(' ')[0]}. Your season counts: viral clips, loyal fans and guests who vouch for you give you a head start. Miss, and you wait {QR_RETRY_WEEKS} weeks.</p>
          <Button variant="primary" className="w-full text-base" onClick={() => act({ type: 'callLegend' })}>Take the interview</Button>
          <p className="mt-2 text-xs text-muted">Or book one more guest first:</p>
        </div>
      )}
      <h2 className="mb-1 text-xl font-black">Who’s on the show this week?</h2>
      {firstWeek && <p className="mb-2 text-sm text-muted">Stars bring the most listeners but are tough. Rising guests are easier, their fans stay loyal, and a great episode can get you introduced to someone bigger.</p>}
      <div className="space-y-2">
        {offers(run).map((g, i) => <GuestCard key={g.id + i} run={run} g={g} i={i} />)}
      </div>
    </>
  )
}

function Bubble({ t, guest }: { t: QRTurn; guest: QRGuest }) {
  const m = MOOD_UI[t.mood]
  const info = optionInfo(t.move)
  return (
    <div className="qr-in space-y-1">
      <p className="ml-8 rounded-2xl rounded-br-sm bg-accent/15 px-3 py-2 text-sm"><span aria-hidden>{info.icon} </span>{t.question}</p>
      <div className={cx('mr-6 rounded-2xl rounded-bl-sm border-2 px-3 py-2 text-sm', m.cls, t.story && t.mood === 'good' && 'border-[#f5b301] bg-[#f5b301]/10')}>
        <div className="mb-0.5 flex items-center justify-between gap-2 text-xs font-bold">
          <span>{guest.name.split(' ')[0]}</span>
          <span>{m.icon} {m.label} {t.points >= 0 ? `+${t.points}` : `−${-t.points}`}{t.clip ? ' · 🎬 CLIP!' : ''}{t.story && t.mood === 'good' ? ' · 🔓 STORY' : ''}</span>
        </div>
        <p>“{t.reply}”</p>
        {t.hook && <p className="mt-1 text-xs font-semibold text-accent2">🔓 They let something slip. You could ask about it.</p>}
        {t.bombshell && <p className="mt-1 text-xs font-semibold">{t.bombshell === 'checked' ? '✅ You fact-checked it live. Respect.' : t.bombshell === 'rode-good' ? '💥 You let it ride. The internet explodes!' : '📉 You let it ride. It backfires.'}</p>}
      </div>
    </div>
  )
}

function Trust({ value }: { value: number }) {
  const n = Math.max(0, Math.min(5, value))
  return <span className="text-xs" aria-label={`Trust ${n} of 5`} title="Trust: good answers build it. High trust and they open up.">{'💛'.repeat(n)}{'🤍'.repeat(5 - n)}</span>
}

function Interview({ run }: { run: QuickRunState }) {
  const act = useQuickRun((s) => s.act)
  const iv = run.interview!
  const g = iv.guest
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' }) }, [iv.turns.length, iv.bombshell])
  useEffect(() => { if (iv.bombshell) play('gasp') }, [iv.bombshell])
  const pts = iv.turns.reduce((a, t) => a + t.points, 0) + iv.headStart
  const last = iv.turns.at(-1)
  const beat = iv.turns.length + (iv.bombshell ? 100 : 0)
  const reaction = iv.bombshell ? { emoji: '😱', tone: 'bad' as const } : last ? { emoji: last.story && last.mood === 'good' ? '🥹' : last.clip ? '🎬' : last.mood === 'good' ? '😂' : last.mood === 'bad' ? '😬' : '🤔', tone: last.mood } : null
  const chat = iv.bombshell ? 'story' : last ? (last.story && last.mood === 'good' ? 'story' : last.clip ? 'clip' : last.mood) : null
  const big = !!last && last.mood === 'good' && (last.clip || !!last.story)
  return (
    <div>
      {big && <Confetti beat={beat} />}
      <StudioStage listeners={run.listeners} live host={HOST_BY_ID.get(run.host)!} guest={g} expr={exprFor(g, last, !!iv.bombshell)} beat={beat} reaction={reaction} chat={chat} flash={!!last?.clip && !iv.bombshell} shake={!!iv.bombshell || last?.bombshell === 'rode-bad'} final={iv.final} />
      <div className="mb-2 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-wide text-bad">● On air{iv.final ? ' · The big one' : ''}</div>
          <div className="text-lg font-black leading-tight">{g.name}</div>
          <div className="truncate text-xs text-muted">{g.title}{g.quirk ? ` · ${QUIRK_BY_ID.get(g.quirk)?.icon} ${QUIRK_BY_ID.get(g.quirk)?.label}` : ''}</div>
          <Trust value={iv.rapport} />
        </div>
        <div className="text-right">
          <div className="text-2xl font-black tabular-nums">{pts}</div>
          <div className="text-[10px] text-muted">{iv.final ? `need ${QR_FINAL_PASS}` : 'points'}</div>
        </div>
      </div>
      <div className="mb-2 flex gap-1" aria-label={`Question ${Math.min(iv.q + 1, iv.total)} of ${iv.total}`}>
        {Array.from({ length: iv.total }, (_, i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full', i < iv.turns.length ? (iv.turns[i]!.mood === 'good' ? 'bg-good' : iv.turns[i]!.mood === 'bad' ? 'bg-bad' : 'bg-muted') : i === iv.q ? 'bg-accent' : 'bg-panel2')} />)}
      </div>
      {iv.final && iv.headStart > 0 && <p className="mb-2 rounded-lg border border-[#f5b301]/60 bg-[#f5b301]/10 px-3 py-2 text-xs"><b>⭐ Your season gives you a head start: +{iv.headStart}.</b> {iv.headStartWhy.join(' · ')}</p>}
      <div className="space-y-3" aria-live="polite">
        {iv.opener && <p className="mr-6 rounded-2xl rounded-bl-sm border border-line bg-panel px-3 py-2 text-sm"><span className="block text-xs font-bold">{g.name.split(' ')[0]}</span>“{iv.opener}”</p>}
        {iv.turns.map((t, i) => <Bubble key={i} t={t} guest={g} />)}
      </div>
      {iv.bombshell ? (
        <div className="qr-in mt-4 rounded-2xl border-2 border-bad bg-bad/10 p-3">
          <div className="text-sm font-black uppercase text-bad">💣 Bombshell!</div>
          <p className="my-2 text-sm">{iv.bombshell}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button className="flex-col" onClick={() => act({ type: 'bombshell', choice: 'check' })}>✅ Fact-check it<br /><span className="text-[10px] text-muted">Safe, small boost</span></Button>
            <Button variant="danger" className="flex-col" onClick={() => act({ type: 'bombshell', choice: 'ride' })}>💥 Let it ride<br /><span className="text-[10px] opacity-80">Viral… or backlash. Trust helps.</span></Button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          {iv.cues.length > 0 && (
            <div className="mb-2 rounded-lg bg-panel2 px-3 py-2 text-xs">
              <b>👀 You notice:</b>
              <ul className="mt-0.5 list-disc pl-4">{iv.cues.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </div>
          )}
          <div className="space-y-2">
            {iv.options.map((m) => {
              const info = optionInfo(m)
              const special = !(m in MOVE_INFO)
              return (
                <button key={m} onClick={() => act({ type: 'ask', move: m })} className={cx('qr-in flex w-full items-start gap-2 rounded-xl border-2 bg-panel p-2.5 text-left transition hover:border-accent active:scale-[0.98]', special ? 'border-accent2' : 'border-line')}>
                  <span aria-hidden className="text-2xl leading-none">{info.icon}</span>
                  <span><span className="block text-sm font-bold">{info.label}{special && <span className="ml-1 text-[10px] font-semibold uppercase text-accent2">{info.hint}</span>}</span><span className="block text-xs text-muted">“{iv.questions[m]}”</span></span>
                </button>
              )
            })}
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
  const lastWeek = run.week >= QR_WEEKS
  useEffect(() => { if (rc.studioUp) play('studioUp') }, [rc.studioUp])
  const head = ep.final ? { icon: '😔', text: `${legend.name.split(' ')[0]} passed… for now` } : ep.result === 'hit' ? { icon: ep.clip ? '🔥' : ep.story ? '🥹' : '🎉', text: ep.clip ? 'It went viral!' : ep.story ? 'They told you everything' : 'Banger episode!' } : ep.result === 'ok' ? { icon: '👍', text: 'Decent episode' } : rc.gained >= 0 ? { icon: '😐', text: 'Quiet episode' } : { icon: '📉', text: 'Rough episode' }
  const lv = studio(run)
  return (
    <div className="text-center">
      {(ep.clip || rc.studioUp) && <Confetti beat={run.week} />}
      <div aria-hidden className="qr-pop text-6xl">{head.icon}</div>
      <h2 className="mt-1 text-2xl font-black">{head.text}</h2>
      <p className="text-sm text-muted">Week {ep.week} · {ep.guest.name} · {ep.points} {Math.abs(ep.points) === 1 ? 'point' : 'points'}</p>
      {!ep.final && (
        <>
          <div className={cx('my-3 text-4xl font-black tabular-nums', rc.gained >= 0 ? 'text-good' : 'text-bad')}><CountUp to={rc.gained} format={signed} /> <span className="text-lg">listeners</span></div>
          <div className="mx-auto mb-3 max-w-sm space-y-1 rounded-xl border border-line bg-panel p-2 text-left text-sm">
            {!!rc.churn && <div className="flex justify-between"><span>🍂 Casual listeners drifted off</span><b className="text-bad">{signed(-rc.churn)}</b></div>}
            {!!rc.wordOfMouth && <div className="flex justify-between"><span>💛 Loyal fans brought friends</span><b className="text-good">{signed(rc.wordOfMouth)}</b></div>}
            {!!rc.loyalGained && <div className="flex justify-between"><span>🫶 New loyal fans</span><b>{compact(rc.loyalGained)}</b></div>}
            <div className="flex justify-between border-t border-line pt-1"><span>🎧 Total listeners</span><b>{compact(run.listeners)}</b></div>
          </div>
        </>
      )}
      {rc.news && <p className="mx-auto mb-3 max-w-sm rounded-lg border border-line bg-panel2 p-2 text-sm">{rc.news}{rc.newsEffect ? <b className={rc.newsEffect > 0 ? ' text-good' : ' text-bad'}> {signed(rc.newsEffect)}</b> : null}</p>}
      {rc.studioUp && (
        <div className="qr-pop mx-auto mb-3 max-w-sm overflow-hidden rounded-xl border-2 border-accent bg-panel">
          {visualPath('studios', `level-${lv.level}`) && <img src={visualPath('studios', `level-${lv.level}`)} alt="" className="h-24 w-full object-cover" />}
          <p className="p-2 text-sm font-bold">🏗️ Studio upgrade: welcome to the {rc.studioUp}!</p>
        </div>
      )}
      {rc.referral && <p className="mb-2 text-sm font-semibold text-accent2">🤝 {ep.guest.name.split(' ')[0]} is introducing you to {rc.referral}. They’re free next week, no listener minimum.</p>}
      {rc.returning && <p className="mb-2 text-sm font-semibold text-accent2">🔁 {rc.returning} wants to come back next week.</p>}
      {rc.legendCall && <p className="mb-3 font-bold text-good">📞 You hit {compact(QR_LEGEND_AT)}! {legend.name}’s producer wants to talk.</p>}
      <Button variant="primary" className="w-full text-base" onClick={() => act({ type: 'next' })}>{lastWeek ? 'See how your season went' : `Week ${run.week + 1} →`}</Button>
    </div>
  )
}

function ResultCard({ run }: { run: QuickRunState }) {
  const setMenu = useGame((s) => s.setMenu)
  const { abandon, start, stats } = useQuickRun()
  const m = summary(run)
  const [copied, setCopied] = useState<string | null>(null)
  const landed = !!run.result?.landed
  const legend = legendGuest(run.real)
  const lv = studio(run)
  const share = async () => {
    const text = shareText(run, PUBLIC_URL)
    try {
      if (navigator.share) { await navigator.share({ text }); setCopied('Shared!'); return }
      await navigator.clipboard.writeText(text)
      setCopied('Copied! Paste it anywhere. The link replays this exact season.')
    } catch (e) {
      // the player closed the share sheet: nothing to do
      if (e instanceof DOMException && e.name === 'AbortError') return
      setCopied(text)
    }
  }
  const again = () => start({ seed: hashSeed(`quick:${Date.now()}:${Math.random()}`), real: run.real, host: run.host, daily: null })
  const img = visualPath('studios', `level-${lv.level}`)
  return (
    <div className="pt-2">
      {landed && <Confetti beat={1} />}
      <div className={cx('overflow-hidden rounded-3xl border-2 text-center shadow-xl', landed ? 'border-[#f5b301] bg-gradient-to-b from-[#f5b301]/25 to-panel' : 'border-line bg-panel')} data-testid="result-card">
        {img && <div className="relative h-24"><img src={img} alt="" className="h-full w-full object-cover opacity-80" /><span className="absolute bottom-1 left-2 rounded bg-black/60 px-1.5 text-[10px] font-bold text-white">🏠 {lv.name}</span></div>}
        <div className="p-5 pt-3">
          <div className="text-xs font-bold uppercase tracking-widest text-muted">Mic Mogul · Quick Run{run.daily ? ` · ${run.daily}` : ''}</div>
          <div aria-hidden className="qr-pop mt-1 text-6xl">{landed ? '🏆' : '🎙️'}</div>
          <h1 className="mt-2 text-2xl font-black leading-tight">{m.title}</h1>
          <div className="mt-3 flex items-center justify-center gap-3">
            <div><div className="text-5xl font-black">{m.grade}</div><div className="text-[10px] uppercase text-muted">grade</div></div>
            <div className="h-12 w-px bg-line" />
            <div><div className="text-2xl font-black">{m.record}</div><div className="text-[10px] uppercase text-muted">record</div></div>
            <div className="h-12 w-px bg-line" />
            <div><div className="text-2xl font-black">{compact(m.listeners)}</div><div className="text-[10px] uppercase text-muted">listeners</div></div>
          </div>
          <div className="mt-3 break-all text-2xl tracking-wider" aria-label="Season, week by week">{m.row}</div>
          <p className="mt-2 text-xs text-muted">💛 {compact(m.loyal)} loyal fans · 🔓 {m.stories} {m.stories === 1 ? 'story' : 'stories'} told{(stats.streak ?? 0) > 1 && run.daily ? ` · 🔥 ${stats.streak}-day streak` : ''}</p>
          {m.best && <p className="mt-2 text-sm"><b>Best moment:</b> {m.best}</p>}
          <p className="mt-2 text-xs text-muted">{run.showName} · {HOST_STYLES.find((h) => h.id === run.host)?.name}{run.real ? '' : ' · Fictional cast'}</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2">
        <Button variant="primary" className="text-base" onClick={share}>📤 Share and challenge a friend</Button>
        {copied && <p className="whitespace-pre-wrap break-all rounded-lg bg-panel2 p-2 text-center text-xs" role="status">{copied}</p>}
        <p className="text-center text-[11px] text-muted">The link opens this same season: <span className="break-all">{challengeUrl(PUBLIC_URL, run)}</span></p>
        <Button onClick={again}>🎲 Play again</Button>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => { abandon() }}>⚡ Quick Run menu</Button>
          <Button onClick={() => { abandon(); setMenu('main') }}>🏠 Main menu</Button>
        </div>
      </div>
      {!landed && <p className="mt-3 text-center text-sm text-muted">Tip: follow up when an answer lands, ask about it when a guest lets something slip, and don’t ignore rising guests: their introductions and loyal fans add up. {legend.name.split(' ')[0]} calls at {compact(QR_LEGEND_AT)} listeners.</p>}
      {run.real && <p className="mt-4 text-[11px] leading-snug text-muted">{REAL_PEOPLE_NOTICE}</p>}
    </div>
  )
}
