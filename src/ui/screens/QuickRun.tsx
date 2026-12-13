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
import { Button, cx } from '../components/kit'
import { PUBLIC_URL } from '../links'


const MOOD_UI: Record<QRTurn['mood'], { label: string; cls: string; icon: string }> = {
  good: { label: 'Great answer', cls: 'border-good/70 bg-good/10', icon: '🔥' },
  ok: { label: 'Solid', cls: 'border-line bg-panel2', icon: '👍' },
  bad: { label: 'Flopped', cls: 'border-bad/70 bg-bad/10', icon: '😬' },
}
const optionInfo = (m: QROption) => (m in MOVE_INFO ? { ...MOVE_INFO[m as QRMove], hint: '' } : SPECIAL_INFO[m as keyof typeof SPECIAL_INFO])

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
        <h1 className="text-4xl font-black tracking-tight">Quick Run</h1>
        <p className="mt-1 text-base">Land <b className="text-accent">{legend}</b> in {QR_WEEKS} weeks</p>
      </div>
      <div aria-label={`Book guests, nail the interview, grow to ${compact(QR_LEGEND_AT)} listeners, land the Legend`} className="my-4 flex items-center justify-center gap-1.5 text-3xl">
        <span aria-hidden title="Book a guest">🎟️</span><span aria-hidden className="text-base text-muted">›</span>
        <span aria-hidden title="Ask the right thing">🎤</span><span aria-hidden className="text-base text-muted">›</span>
        <span aria-hidden title="Grow your audience">📈</span><span aria-hidden className="text-base text-muted">›</span>
        <span aria-hidden title={`${compact(QR_LEGEND_AT)} listeners: the Legend calls`}>📞</span><span aria-hidden className="text-base text-muted">›</span>
        <span aria-hidden title="Land the interview">🏆</span>
      </div>
      {daily && doneToday && <p className="mb-3 rounded-xl border border-line bg-panel2 p-2 text-center text-sm">✅ Today: <b>{doneToday.grade}</b> {doneToday.row}</p>}
      {daily ? (
        <>
          <Button variant="primary" className="qr-pop w-full flex-col gap-0 rounded-2xl py-4 text-xl font-black shadow-lg" onClick={() => go(todayHost.id)}>
            <span>▶ Start today’s challenge</span>
            <span className="text-xs font-semibold opacity-80">You’re {todayHost.icon} {todayHost.name}</span>
          </Button>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {HOST_STYLES.map((h) => (
            <button key={h.id} onClick={() => go(h.id)} title={h.blurb} className="qr-in rounded-2xl border-2 border-line bg-panel p-3 text-center transition hover:border-accent active:scale-[0.97]">
              <div aria-hidden className="text-5xl">{h.icon}</div>
              <div className="mt-1 font-black">{h.name}</div>
            </button>
          ))}
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div role="radiogroup" aria-label="Run type" className="flex rounded-xl bg-panel p-1 text-sm font-bold">
          <button role="radio" aria-checked={daily} onClick={() => setDaily(true)} className={cx('flex-1 rounded-lg py-1.5', daily ? 'bg-accent text-black' : 'text-muted')}>📅 Daily</button>
          <button role="radio" aria-checked={!daily} onClick={() => setDaily(false)} className={cx('flex-1 rounded-lg py-1.5', !daily ? 'bg-accent text-black' : 'text-muted')} aria-label="Random run">🎲 Random</button>
        </div>
        <div role="radiogroup" aria-label="Guest pool" className="flex rounded-xl bg-panel p-1 text-sm font-bold">
          <button role="radio" aria-checked={real} onClick={() => setReal(true)} className={cx('flex-1 rounded-lg py-1.5', real ? 'bg-accent text-black' : 'text-muted')} aria-label="Real people and fictional cast" title="Real people + fictional cast">🌍 Real</button>
          <button role="radio" aria-checked={!real} onClick={() => setReal(false)} className={cx('flex-1 rounded-lg py-1.5', !real ? 'bg-accent text-black' : 'text-muted')} aria-label="Fictional cast only" title="Fictional cast only">🎭 Fiction</button>
        </div>
      </div>
      {real && <RealNote />}
    </>
  )
}

/** One short line about simulated real people, with the full wording a tap away. */
function RealNote() {
  return (
    <details className="mt-4 text-center text-[11px] text-muted">
      <summary className="cursor-pointer list-none">🎭 Real people are simulated, not real quotes. <span className="underline">More</span></summary>
      <p className="mt-1 text-left leading-snug">{REAL_PEOPLE_NOTICE}</p>
    </details>
  )
}

function InviteCard({ invite, onPlay, onDismiss }: { invite: Challenge; onPlay: () => void; onDismiss: () => void }) {
  const h = HOST_BY_ID.get(invite.host)!
  return (
    <div className="qr-in mb-3 rounded-2xl border-2 border-accent2 bg-panel p-3 text-center">
      <div className="text-sm font-black">🎯 You’ve been challenged!</div>
      <p className="my-2 text-3xl" aria-label={`${h.name}, ${invite.real ? 'real people and fictional cast' : 'fictional cast'}`}>{h.icon} {invite.real ? '🌍' : '🎭'}{invite.daily ? ' 📅' : ' 🎲'}</p>
      <p className="mb-2 text-xs text-muted">{h.name} · Same guests. Beat their score.</p>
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
        <span className="text-xs font-bold" title="Loyal fans never drift away, and bring friends" aria-label={`${compact(run.loyal ?? 0)} loyal fans`}>💛 {compact(run.loyal ?? 0)}</span>
      </div>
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
      {run.real && <div className="mt-auto pt-4"><RealNote /></div>}
    </>
  )
}

function traits(g: QRGuest): string {
  const top = (['warm', 'tough', 'play', 'ideas', 'digging'] as QRMove[]).sort((a, b) => g[b] - g[a]).slice(0, 1)
  return top.map((m) => MOVE_INFO[m].icon).join(' ')
}

const TIER_ICON = ['🌱', '📈', '⭐']
const TIER_NAME = ['Rising: easy, loyal fans, may refer you', 'Mid-size', 'Star: huge reach, tough']

function GuestCard({ run, g, i }: { run: QuickRunState; g: QRGuest; i: number }) {
  const act = useQuickRun((s) => s.act)
  const ok = canBook(run, g)
  const quirk = g.quirk ? QUIRK_BY_ID.get(g.quirk) : null
  const bonus = g.tier === 3
  const tier = g.tier ?? i
  const badge = bonus ? (g.returning ? '🔁' : '🤝') : TIER_ICON[tier]
  const badgeName = bonus ? (g.returning ? 'Back by popular demand' : `Referred by ${g.referredBy}`) : TIER_NAME[tier]
  return (
    <button disabled={!ok} onClick={() => act({ type: 'pick', index: i })} className={cx('qr-in relative flex w-full items-center gap-3 rounded-2xl border-2 bg-panel p-3 text-left transition', bonus ? 'border-accent2 bg-accent2/10' : 'border-line', ok ? 'hover:border-accent active:scale-[0.98]' : 'cursor-not-allowed opacity-45')} style={{ animationDelay: `${i * 0.06}s` }}>
      <span className="relative shrink-0">
        <GuestFace guest={g} expr={quirk?.id === 'nervous' ? 'nervous' : quirk?.id === 'deadpan' ? 'neutral' : 'happy'} size={64} />
        <span className="absolute -bottom-1 -right-1 rounded-full bg-bg px-0.5 text-xl leading-none" title={badgeName} aria-label={badgeName}>{badge}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1 text-lg font-black leading-tight">{g.name}</span>
        {bonus && <span className="block truncate text-[11px] font-bold text-accent2">{badgeName}</span>}
        <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm">
          <span aria-label={`Fame ${g.fame}`} className="text-[#f5b301]">{'★'.repeat(Math.max(1, Math.round(g.fame / 20)))}</span>
          <b className="text-good">+{compact(fanbase(g.fame))} 🎧</b>
          {quirk ? <span title={quirk.label} aria-label={quirk.label}>{quirk.icon}</span> : <span aria-label="Seems to enjoy">{traits(g)}</span>}
        </span>
      </span>
      {!ok && <span className="text-center text-xs font-bold text-warn"><span className="block text-2xl" aria-hidden>🔒</span>{compact(requiredListeners(g.fame))}</span>}
    </button>
  )
}

function PickGuest({ run }: { run: QuickRunState }) {
  const act = useQuickRun((s) => s.act)
  const legend = legendGuest(run.real)
  return (
    <>
      <StudioStage listeners={run.listeners} live={false} host={HOST_BY_ID.get(run.host)!} guest={null} />
      {legendReady(run) && (
        <div className="qr-pop mb-4 rounded-2xl border-2 border-[#f5b301] bg-[#f5b301]/10 p-4 text-center">
          <div aria-hidden className="qr-bob text-5xl">📞</div>
          <div className="text-xl font-black">{legend.name} is calling!</div>
          <p className="mb-3 text-sm text-muted">5 questions · need {QR_FINAL_PASS} points · miss = wait {QR_RETRY_WEEKS} weeks</p>
          <Button variant="primary" className="w-full py-3 text-lg font-black" onClick={() => act({ type: 'callLegend' })}>Take the interview</Button>
          <p className="mt-2 text-xs text-muted">or book one more guest ↓</p>
        </div>
      )}
      <h2 className="mb-2 text-center text-xl font-black">Who’s on the show this week?</h2>
      <div className="space-y-2">
        {offers(run).map((g, i) => <GuestCard key={g.id + i} run={run} g={g} i={i} />)}
      </div>
      <p className="mt-2 text-center text-xs text-muted" aria-label="Key">🌱 easy · 📈 fair · ⭐ big but tough · 🤝 favour</p>
    </>
  )
}

function Bubble({ t, guest }: { t: QRTurn; guest: QRGuest }) {
  const m = MOOD_UI[t.mood]
  const info = optionInfo(t.move)
  const gold = !!t.story && t.mood === 'good'
  return (
    <div className="qr-in space-y-1.5">
      <p className="ml-10 rounded-2xl rounded-br-sm bg-accent/15 px-3 py-1.5 text-sm"><span aria-hidden>{info.icon} </span>{t.question}</p>
      <div className={cx('relative mr-4 rounded-2xl rounded-bl-sm border-2 px-3 py-2 text-[15px]', m.cls, gold && 'border-[#f5b301] bg-[#f5b301]/10')}>
        <span className={cx('qr-pop absolute -right-3 -top-3 rounded-full border-2 bg-bg px-2 py-0.5 text-sm font-black', t.mood === 'good' ? 'border-good text-good' : t.mood === 'bad' ? 'border-bad text-bad' : 'border-line')} aria-label={`${m.label} ${signed(t.points)}`}>
          {gold ? '🔓' : t.clip ? '🎬' : m.icon} {t.points >= 0 ? `+${t.points}` : `−${-t.points}`}
        </span>
        <span className="sr-only">{guest.name.split(' ')[0]}: </span>“{t.reply}”
        {t.hook && <p className="mt-1 text-xs font-bold text-accent2">🔓 They let something slip…</p>}
        {t.bombshell && <p className="mt-1 text-xs font-bold">{t.bombshell === 'checked' ? '✅ Fact-checked. Respect.' : t.bombshell === 'rode-good' ? '💥 The internet explodes!' : '📉 It backfires.'}</p>}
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
  useEffect(() => { if (iv.bombshell) play('gasp') }, [iv.bombshell])
  const pts = iv.turns.reduce((a, t) => a + t.points, 0) + iv.headStart
  const last = iv.turns.at(-1)
  const beat = iv.turns.length + (iv.bombshell ? 100 : 0)
  const reaction = iv.bombshell ? { emoji: '😱', tone: 'bad' as const } : last ? { emoji: last.story && last.mood === 'good' ? '🥹' : last.clip ? '🎬' : last.mood === 'good' ? '😂' : last.mood === 'bad' ? '😬' : '🤔', tone: last.mood } : null
  const chat = iv.bombshell ? 'story' : last ? (last.story && last.mood === 'good' ? 'story' : last.clip ? 'clip' : last.mood) : null
  const big = !!last && last.mood === 'good' && (last.clip || !!last.story)
  const latest = iv.turns.at(-1)
  const normals = iv.options.filter((o) => o in MOVE_INFO)
  return (
    <div>
      {big && <Confetti beat={beat} />}
      <StudioStage listeners={run.listeners} live host={HOST_BY_ID.get(run.host)!} guest={g} expr={exprFor(g, last, !!iv.bombshell)} beat={beat} reaction={reaction} chat={chat} flash={!!last?.clip && !iv.bombshell} shake={!!iv.bombshell || last?.bombshell === 'rode-bad'} final={iv.final}
        score={{ points: pts, need: iv.final ? QR_FINAL_PASS : null }} trust={iv.rapport} />
      <div className="mb-3 flex gap-1" aria-label={`Question ${Math.min(iv.q + 1, iv.total)} of ${iv.total}`}>
        {Array.from({ length: iv.total }, (_, i) => <span key={i} className={cx('h-2 flex-1 rounded-full', i < iv.turns.length ? (iv.turns[i]!.mood === 'good' ? 'bg-good' : iv.turns[i]!.mood === 'bad' ? 'bg-bad' : 'bg-muted') : i === iv.q ? 'bg-accent' : 'bg-panel2')} />)}
      </div>
      {iv.final && iv.headStart > 0 && !latest && <p className="qr-pop mb-2 text-center text-sm font-bold text-[#f5b301]" title={iv.headStartWhy.join(' · ')}>⭐ Head start +{iv.headStart}</p>}
      <div className="min-h-[5.5rem]" aria-live="polite">
        {latest
          ? <Bubble key={iv.turns.length} t={latest} guest={g} />
          : iv.opener && <p className="qr-in mr-4 rounded-2xl rounded-bl-sm border border-line bg-panel px-3 py-2 text-[15px]"><span className="sr-only">{g.name.split(' ')[0]}: </span>“{iv.opener}”</p>}
      </div>
      {iv.bombshell ? (
        <div className="qr-in mt-3 rounded-2xl border-2 border-bad bg-bad/10 p-3 text-center">
          <div className="text-lg font-black uppercase text-bad">💣 Bombshell!</div>
          <p className="my-2 text-sm">{iv.bombshell}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button className="flex-col py-3" onClick={() => act({ type: 'bombshell', choice: 'check' })}><span className="text-3xl" aria-hidden>✅</span>Fact-check it<span className="text-[10px] text-muted">safe</span></Button>
            <Button variant="danger" className="flex-col py-3" onClick={() => act({ type: 'bombshell', choice: 'ride' })}><span className="text-3xl" aria-hidden>💥</span>Let it ride<span className="text-[10px] opacity-80">viral… or not</span></Button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          {iv.cues.length > 0 && (
            <div className="mb-2 flex flex-wrap justify-center gap-1.5" aria-label="You notice">
              <span className="sr-only">You notice:</span>
              {iv.cues.map((c, i) => <span key={i} className="qr-in rounded-full bg-panel2 px-2.5 py-1 text-xs"><span aria-hidden>👀 </span>{c}</span>)}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {iv.options.map((m) => {
              const info = optionInfo(m)
              const special = !(m in MOVE_INFO)
              return (
                <button key={m} data-testid="move" title={iv.questions[m]} onClick={() => act({ type: 'ask', move: m })} className={cx('qr-in flex flex-col items-center justify-center rounded-2xl border-2 bg-panel px-2 py-3 text-center transition hover:border-accent active:scale-[0.96]', special ? 'col-span-2 border-accent2 bg-accent2/10' : 'border-line', !special && normals.length % 2 === 1 && m === normals.at(-1) && 'col-span-2')}>
                  <span aria-hidden className="text-4xl leading-none">{info.icon}</span>
                  <span className="mt-1 text-sm font-black">{info.label}</span>
                  {special && <span className="text-[11px] font-semibold text-accent2">{info.hint}</span>}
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
  const studioImg = visualPath('studios', `level-${lv.level}`)
  const chip = 'flex items-center gap-1 rounded-full bg-panel px-2.5 py-1 text-sm font-bold'
  return (
    <div className="text-center">
      {(ep.clip || rc.studioUp) && <Confetti beat={run.week} />}
      <div aria-hidden className="qr-pop text-7xl">{head.icon}</div>
      <h2 className="mt-1 text-2xl font-black">{head.text}</h2>
      <div className="mt-1 flex items-center justify-center gap-2 text-sm text-muted">
        <GuestFace guest={ep.guest} expr={ep.result === 'hit' ? 'happy' : ep.result === 'miss' ? 'nervous' : 'neutral'} size={28} />
        <span>{ep.guest.name}</span>
      </div>
      {!ep.final && (
        <>
          <div className={cx('my-3 text-5xl font-black tabular-nums', rc.gained >= 0 ? 'text-good' : 'text-bad')}><CountUp to={rc.gained} format={signed} /> <span aria-hidden className="text-3xl">🎧</span><span className="sr-only">listeners</span></div>
          <div className="mb-3 flex flex-wrap justify-center gap-1.5">
            {!!rc.churn && <span className={chip} title="Casual listeners drifted off" aria-label={`Casual listeners drifted off ${signed(-rc.churn)}`}>🍂 <span className="text-bad">{signed(-rc.churn)}</span></span>}
            {!!rc.wordOfMouth && <span className={chip} title="Loyal fans brought friends" aria-label={`Loyal fans brought friends ${signed(rc.wordOfMouth)}`}>🗣️ <span className="text-good">{signed(rc.wordOfMouth)}</span></span>}
            {!!rc.loyalGained && <span className={chip} title="New loyal fans" aria-label={`New loyal fans ${compact(rc.loyalGained)}`}>💛 +{compact(rc.loyalGained)}</span>}
            <span className={chip} title="Total listeners" aria-label={`Total listeners ${compact(run.listeners)}`}>🎧 {compact(run.listeners)}</span>
          </div>
        </>
      )}
      {rc.news && <p className="mx-auto mb-3 max-w-sm rounded-xl bg-panel2 p-2 text-sm"><span aria-hidden>📰 </span>{rc.news}{rc.newsEffect ? <b className={rc.newsEffect > 0 ? ' text-good' : ' text-bad'}> {signed(rc.newsEffect)}</b> : null}</p>}
      {rc.studioUp && (
        <div className="qr-pop mx-auto mb-3 max-w-sm overflow-hidden rounded-2xl border-2 border-accent bg-panel">
          {studioImg && <img src={studioImg} alt="" className="h-28 w-full object-cover" />}
          <p className="p-2 text-base font-black">🏗️ New studio: {rc.studioUp}!</p>
        </div>
      )}
      {(rc.referral || rc.returning) && (
        <p className="qr-pop mx-auto mb-3 max-w-sm rounded-2xl border-2 border-accent2 bg-accent2/10 p-2 text-sm font-bold">
          {rc.referral ? <>🤝 Next week: <span className="text-accent2">{rc.referral}</span></> : <>🔁 <span className="text-accent2">{rc.returning}</span> is coming back</>}
        </p>
      )}
      {rc.legendCall && <p className="qr-pop mb-3 text-lg font-black text-good">📞 {legend.name.split(' ')[0]} is calling!</p>}
      <Button variant="primary" className="w-full py-3 text-lg font-black" onClick={() => act({ type: 'next' })}>{lastWeek ? 'See how your season went' : `Week ${run.week + 1} →`}</Button>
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
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-sm font-bold">
            <span className="rounded-full bg-black/20 px-2.5 py-1" aria-label={`${compact(m.loyal)} loyal fans`}>💛 {compact(m.loyal)}</span>
            <span className="rounded-full bg-black/20 px-2.5 py-1" aria-label={`${m.stories} stories told`}>🔓 {m.stories}</span>
            {(stats.streak ?? 0) > 1 && run.daily && <span className="rounded-full bg-black/20 px-2.5 py-1" aria-label={`${stats.streak}-day streak`}>🔥 {stats.streak}</span>}
            <span className="rounded-full bg-black/20 px-2.5 py-1" aria-label={HOST_STYLES.find((h) => h.id === run.host)?.name}>{HOST_STYLES.find((h) => h.id === run.host)?.icon}{run.real ? '' : ' 🎭'}</span>
          </div>
          {m.best && <p className="mt-3 text-sm">⭐ {m.best}</p>}
          <p className="mt-2 text-xs text-muted">{run.showName}</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2">
        <Button variant="primary" className="text-base" onClick={share}>📤 Share and challenge a friend</Button>
        {copied && <p className="whitespace-pre-wrap break-all rounded-lg bg-panel2 p-2 text-center text-xs" role="status">{copied}</p>}
        <a data-testid="challenge-link" href={challengeUrl(PUBLIC_URL, run)} className="text-center text-xs text-muted underline">🔗 Challenge link</a>
        <Button onClick={again}>🎲 Play again</Button>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => { abandon() }}>⚡ Quick Run menu</Button>
          <Button onClick={() => { abandon(); setMenu('main') }}>🏠 Main menu</Button>
        </div>
      </div>
      {!landed && <p className="mt-3 text-center text-sm text-muted" aria-label={`Tips: follow up on good answers, ask when a guest lets something slip, grow loyal fans with rising guests. ${legend.name.split(' ')[0]} calls at ${compact(QR_LEGEND_AT)} listeners.`}>💡 🔁 follow up · 🔓 ask about hints · 🌱 grow 💛 fans</p>}
      {run.real && <RealNote />}
    </div>
  )
}
