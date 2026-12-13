import { REAL_PEOPLE_NOTICE } from '../../engine/content/realPeople'
import { momentPending } from '../../engine/systems/legendRoad'
import { BookingCalendar } from '../components/maps'
import { LegendInterviewPanel } from '../components/legendRoad'
import { CoGuestPicker, PanelControls } from '../components/empire'
import { useEffect, useRef, useState } from 'react'
import { GuestFace, ShowCover } from '../art'
import { useGame } from '../../store/game'
import { Button, Card, Confirm, Empty, Field, Meter, Pill, Ring, Stars, cx, fmt, inputCls, money } from '../components/kit'
import { QUICK_PUBLISH } from '../../engine/systems/autopilot'
import { guestById, themeName } from '../../engine/systems/util'
import { upcomingBookings, weekLabel } from '../../engine/systems/booking'
import { canRecord, episodesThisWeek, recordingCapacity } from '../../engine/systems/episodes'
import { CATEGORY_LABELS, interviewOutcomeText, suggestedQuestions, classifyQuestion, audienceQuestionAvailable } from '../../engine/systems/interview'
import { THEMES } from '../../engine/content/themes'
import type { Episode } from '../../engine/types'
import { careerDisplay } from '../../engine/content/careerTargets'
import { FINAL_SUCCESS } from '../../engine/systems/endgame'
import { callbackAvailable, MAX_PACKS, PREP_PACKS, readTheRoom, type PrepFocus } from '../../engine/systems/prep'
import type { Booking } from '../../engine/types'
import { FramingRead, TermsList, TopicBadge, topicIcon } from '../components/v2'
import { DropsNote } from '../components/market'
import { CoveringNote } from '../components/newsroom'
import { compliantOptions, mustHold, publishBreaches } from '../../engine/systems/contracts'
import { trendingTopics } from '../../engine/systems/topics'
import { claimById, claimHint, contradictionKnown, factCheckCost } from '../../engine/systems/conversation'

/** Finished recordings waiting for their release date. */
function HeldRecordings() {
  const { game, dispatch, go, toast } = useGame()
  const g = game!
  if (!g.held?.length) return null
  return (
    <Card title="Held recordings">
      <ul className="space-y-2">
        {g.held.map((h) => { const guest = guestById(g, h.guestId); const wait = mustHold(g, h); return (
          <li key={h.bookingId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-panel2 p-2 text-sm">
            <span>{guest?.name ?? 'Recording'} · quality {Math.round(h.metrics.quality)}{wait ? ` · release ${weekLabel(g, h.terms!.embargoUntil!)}` : ' · ready to release'}</span>
            <Button size="sm" variant={wait ? 'ghost' : 'primary'} disabled={!!g.activeInterview} onClick={() => { const r = dispatch({ type: 'resumeHeld', bookingId: h.bookingId }); if (r.ok) go('publish'); else toast(r.message ?? '', 'bad') }}>{wait ? 'Release early…' : 'Publish now'}</Button>
          </li>
        ) })}
      </ul>
    </Card>
  )
}

function PrepControls({ b }: { b: Booking }) {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const packs = b.prepPacks ?? []
  return (
    <div className="mt-2 w-full">
      <div className="flex flex-wrap gap-1">
        {(Object.keys(PREP_PACKS) as PrepFocus[]).map((f) => {
          const done = packs.includes(f)
          return (
            <button key={f} aria-pressed={done} disabled={done || packs.length >= MAX_PACKS} title={PREP_PACKS[f].desc}
              onClick={() => { const r = dispatch({ type: 'prepare', bookingId: b.id, focus: f }); if (!r.ok) toast(r.message ?? 'Cannot prepare', 'bad') }}
              className={cx('rounded-full border px-2 py-0.5 text-xs', done ? 'border-good text-good' : 'border-line text-muted hover:text-ink disabled:opacity-40')}>
              {done ? '✓ ' : ''}{PREP_PACKS[f].label} <span className="text-[10px]">(−{PREP_PACKS[f].energy} energy)</span>
            </button>
          )
        })}
      </div>
      <p className="mt-1 text-[11px] text-muted">Prep packs: {packs.length}/{MAX_PACKS}. Hover or long-press a pack to see what it does. Energy now {Math.round(g.player.energy)}.</p>
      {b.storyHint && <p className="mt-1 text-xs text-accent2">Dossier: {b.storyHint}</p>}
    </div>
  )
}

const Q_ICON: Record<string, string> = {
  friendly: '🤝', personal: '💬', investigative: '🔍', challenging: '🎯', humorous: '😂', philosophical: '🤔', technical: '⚙️',
  political: '🏛️', controversial: '🌶️', emotional: '❤️', adversarial: '⚔️', evidence: '📑', followup: '↪️', letTalk: '🤫', interrupt: '✋', changeTopic: '🔀', callback: '🔁', custom: '✍️', audience: '🙋', clash: '🔥', moderate: '⚖️', moment: '🔄',
}
const MOOD: Record<string, string> = { good: '😀', ok: '🙂', bad: '😬' }

function QuickStudio() {
  const { game, dispatch, go, toast } = useGame()
  const g = game!
  const due = upcomingBookings(g).filter((b) => b.week <= g.week)
  const later = upcomingBookings(g).filter((b) => b.week > g.week)
  const blocker = canRecord(g)
  const hotId = trendingTopics(g, 1)[0]?.id
  const hot = THEMES.find((t) => t.id === hotId)
  const mine = g.player.interests.slice(0, 2)
  const start = (r: { ok: boolean; message: string | null }) => { if (r.ok) go('interview'); else toast(r.message ?? 'Cannot record', 'bad') }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Record</h1>
        <div className="flex gap-1" aria-label={`${episodesThisWeek(g)} of ${recordingCapacity(g)} episodes recorded this week`}>{Array.from({ length: recordingCapacity(g) }, (_, i) => <span key={i} className={cx('h-3 w-8 rounded-full', i < episodesThisWeek(g) ? 'bg-good' : 'bg-panel2')} />)}</div>
      </div>
      {blocker && <p role="status" className="rounded-lg border border-warn/40 bg-panel p-3 text-sm text-warn">⏸️ {blocker.replace(' in the weekly planner', '')}</p>}
      <DropsNote g={g} />
      {due.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {due.map((b) => { const guest = guestById(g, b.guestId)!; return (
            <div key={b.id} className="flex flex-col items-center gap-2 rounded-xl border border-accent/50 bg-panel p-4 text-center">
              <GuestFace g={g} guest={guest} size={88} />
              <div className="text-lg font-bold">{b.isLegend ? '🏆 ' : ''}{guest.name}</div>
              <div className="flex flex-wrap justify-center gap-1">{b.agreedThemes.map((t) => <span key={t} className="rounded-full bg-panel2 px-2 py-0.5 text-xs">{themeName(t)}<TopicBadge g={g} themeId={t} /></span>)}</div>
              <TermsList terms={b.terms} week={g.week} compact />
              <Button variant="primary" disabled={!!blocker} onClick={() => start(dispatch({ type: 'startInterview', bookingId: b.id }))}>🎙️ Start recording</Button>
            </div>
          ) })}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <button disabled={!!blocker || !mine.length} onClick={() => start(dispatch({ type: 'startSolo', themes: mine }))} className="flex items-center gap-3 rounded-xl border border-line bg-panel p-4 text-left hover:border-accent disabled:opacity-40">
          <ShowCover podcast={g.podcast} size={56} />
          <span><span className="block font-semibold">Solo episode</span><span className="block text-xs text-muted">On your favourite topics: {mine.map(themeName).join(', ')}</span></span>
        </button>
        {hot && <button disabled={!!blocker} onClick={() => start(dispatch({ type: 'startSolo', themes: [hot.id] }))} className="flex items-center gap-3 rounded-xl border border-line bg-panel p-4 text-left hover:border-accent disabled:opacity-40">
          <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-xl bg-panel2 text-3xl">{topicIcon(g, hot.id) || '🔥'}</span>
          <span><span className="block font-semibold">Hot-topic solo</span><span className="block text-xs text-muted">Everyone is talking about {hot.name}<TopicBadge g={g} themeId={hot.id} /></span></span>
        </button>}
      </div>
      {later.length > 0 && (
        <Card title="Coming up">
          <div className="flex flex-wrap gap-2">{later.map((b) => { const guest = guestById(g, b.guestId)!; return (
            <div key={b.id} className="flex items-center gap-2 rounded-full bg-panel2 py-1 pl-1 pr-3 text-xs"><GuestFace g={g} guest={guest} size={28} /><span className="font-semibold">{guest.name.split(' ')[0]}</span><span className="text-muted">{weekLabel(g, b.week)}</span></div>
          ) })}</div>
        </Card>
      )}
      <HeldRecordings />
      {due.length === 0 && later.length === 0 && <p className="text-sm text-muted">No guests booked. <button className="underline" onClick={() => go('guests')}>Invite someone</button>: guests come on a week or two later.</p>}
    </div>
  )
}

export function Studio() {
  const { game, dispatch, go, toast } = useGame()
  const g = game!
  const [soloThemes, setSoloThemes] = useState<string[]>(g.player.interests.slice(0, 1))
  const due = upcomingBookings(g).filter((b) => b.week <= g.week)
  const later = upcomingBookings(g).filter((b) => b.week > g.week)
  const blocker = canRecord(g)
  if (g.activeInterview) {
    return (
      <Card title="Recording in progress">
        <p className="mb-3 text-sm">🔴 You have a recording open.</p>
        <Button variant="primary" onClick={() => go(g.activeInterview!.ended ? 'publish' : 'interview')}>{g.activeInterview.ended ? 'Edit & publish' : 'Return to the interview'}</Button>
      </Card>
    )
  }
  if (g.config.playStyle === 'quick') return <QuickStudio />
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Record</h1>
      <p className="text-sm text-muted">This week: {episodesThisWeek(g)} of {recordingCapacity(g)} possible episodes recorded (set recording hours in the planner).</p>
      {blocker && <p role="status" className="rounded-lg border border-warn/40 bg-panel p-3 text-sm text-warn">{blocker}</p>}
      <DropsNote g={g} />
      <BookingCalendar g={g} />
      <Card title="Guests ready to record">
        {due.length === 0 ? <Empty>Nobody is booked for this week. {later.length ? `Next: ${guestById(g, later[0].guestId)?.name} ${weekLabel(g, later[0].week)}.` : 'Invite guests from the directory.'}</Empty> : (
          <ul className="space-y-2">
            {due.map((b) => {
              const guest = guestById(g, b.guestId)!
              const prep = Math.round(g.researchBank[guest.id] ?? 0)
              return (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-panel2 p-3">
                  <div>
                    <div className="font-semibold">{b.isLegend ? '🏆 ' : ''}{guest.name} <span className="text-sm font-normal text-muted">· {guest.title}</span></div>
                    <div className="text-xs text-muted">Topics: {b.agreedThemes.map((t) => <span key={t}>{themeName(t)}<TopicBadge g={g} themeId={t} /> </span>)} · Research prep {prep}/100</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2"><TermsList terms={b.terms} week={g.week} compact /><CoGuestPicker g={g} b={b} /></div>
                  </div>
                  <Button variant="primary" disabled={!!blocker} onClick={() => { const r = dispatch({ type: 'startInterview', bookingId: b.id }); if (r.ok) go('interview'); else toast(r.message ?? 'Cannot start', 'bad') }}>Start interview</Button>
                  <PrepControls b={b} />
                </li>
              )
            })}
          </ul>
        )}
      </Card>
      {later.length > 0 && (
        <Card title="Coming up: prepare ahead">
          <ul className="space-y-2">
            {later.map((b) => { const guest = guestById(g, b.guestId)!; return (
              <li key={b.id} className="rounded-lg bg-panel2 p-3">
                <div className="font-semibold">{b.isLegend ? '🏆 ' : ''}{guest.name} <span className="text-sm font-normal text-muted">· {weekLabel(g, b.week)}</span></div>
                <div className="mt-1 flex flex-wrap items-center gap-2"><TermsList terms={b.terms} week={g.week} compact /><CoGuestPicker g={g} b={b} /></div>
                <PrepControls b={b} />
              </li>
            ) })}
          </ul>
        </Card>
      )}
      <HeldRecordings />
      <Card title="Solo episode">
        <p className="mb-2 text-sm text-muted">No guest needed. Pick up to three themes; your skills and research drive the result. 🚨 breaking stories travel furthest; 🥱 oversaturated ones get lost in the noise.</p>
        <div className="mb-3 flex max-h-40 flex-wrap gap-1 overflow-auto">
          {THEMES.map((t) => { const on = soloThemes.includes(t.id); const pop = g.themes[t.id]?.popularity ?? 0; return (
            <button key={t.id} aria-pressed={on} onClick={() => setSoloThemes(on ? soloThemes.filter((x) => x !== t.id) : [...soloThemes, t.id].slice(-3))} className={cx('rounded-full border px-2 py-0.5 text-xs', on ? 'border-accent bg-accent text-on-accent' : 'border-line text-muted hover:text-ink')} title={`Popularity ${Math.round(pop)}`}>{t.name}{topicIcon(g, t.id) ? ` ${topicIcon(g, t.id)}` : ''}</button>
          ) })}
        </div>
        <Button variant="primary" disabled={!!blocker || soloThemes.length === 0} onClick={() => { const r = dispatch({ type: 'startSolo', themes: soloThemes }); if (r.ok) go('interview'); else toast(r.message ?? '', 'bad') }}>Record solo episode</Button>
      </Card>
    </div>
  )
}

export function InterviewScreen() {
  const { game, dispatch, go, toast } = useGame()
  const g = game!
  const s = g.activeInterview
  const [custom, setCustom] = useState('')
  const [confirmEnd, setConfirmEnd] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }) }, [s?.turns.length])
  if (!s) return <Card><Empty>No recording in progress. <Button size="sm" onClick={() => go('studio')}>Go to the studio</Button></Empty></Card>
  const guest = s.guestId ? guestById(g, s.guestId) : null
  const opts = suggestedQuestions(g, s, g.seed + g.week)
  const legend = careerDisplay(g)
  const name = guest ? (s.isLegend ? legend.name : guest.name) : 'Solo'
  const preview = custom.trim() ? classifyQuestion(custom) : null
  const quick = g.config.playStyle === 'quick'
  const autoHost = () => { const r = dispatch({ type: 'autoHost' }); if (!r.ok && r.message) toast(r.message, 'info') }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">{guest ? <GuestFace g={g} guest={guest} size={52} mood={s.turns[s.turns.length - 1]?.mood} /> : <ShowCover podcast={g.podcast} size={52} />}<h1 className="text-2xl font-bold">{guest ? `Live: ${name}` : 'Solo recording'}</h1></div>
        <Pill tone="info">Segment {Math.min(s.round + 1, s.maxRounds)} / {s.maxRounds}</Pill>
      </div>
      {guest?.isReal && !s.isLegend && <p className="rounded-lg border border-line p-2 text-xs text-muted" data-testid="real-notice"><span aria-hidden>🌍 </span>{REAL_PEOPLE_NOTICE}</p>}
      {s.isLegend && <p className="rounded-lg border border-accent/50 p-2 text-xs text-muted">{legend.disclaimer} To win, finish all segments with guest satisfaction ≥ {FINAL_SUCCESS.satisfaction} and quality ≥ {FINAL_SUCCESS.quality} (higher on harder difficulties), then publish.</p>}
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card title="Conversation">
          <div ref={logRef} className="max-h-[48vh] space-y-3 overflow-y-auto pr-1" aria-live="polite" tabIndex={0} role="log" aria-label="Conversation so far">
            {s.opener && <p className="rounded-lg bg-panel2 p-2 text-sm"><span aria-hidden>👋 </span>{s.opener}</p>}
            {s.turns.length === 0 && <p className="text-sm text-muted">{guest ? `${guest.name.split(' ')[0]} settles in. Topics: ${s.themes.map(themeName).join(', ')}.` : 'The red light is on.'}</p>}
            {s.turns.map((t, i) => (
              <div key={i} className="text-sm">
                <div className="font-medium text-accent2"><span aria-hidden>{Q_ICON[t.category] ?? '🎙️'} </span>You{t.category !== 'followup' && t.category !== 'letTalk' && t.category !== 'interrupt' && t.category !== 'changeTopic' ? ` (${CATEGORY_LABELS[t.category as keyof typeof CATEGORY_LABELS] ?? t.category})` : ''}: <span className="font-normal text-ink">{t.question}</span></div>
                {t.reply && <div className="mt-1 rounded-lg rounded-tl-none bg-panel2 px-3 py-1.5" data-testid="guest-reply">{t.mood && <span aria-label={`Reaction: ${t.mood}`} className="mr-1">{MOOD[t.mood]}</span>}<span className="font-semibold">{t.speaker ?? (guest ? name.split(' ')[0] : 'You (on air)')}:</span> “{t.reply}”</div>}
                <div className={cx('mt-0.5', t.reply ? 'text-xs text-muted' : 'text-ink/90', t.revelation && 'rounded border border-accent2/60 p-1.5')}>{t.mood && !t.reply && <span aria-label={`Reaction: ${t.mood}`} className="mr-1">{MOOD[t.mood]}</span>}{t.revelation && <span className="mr-1 font-semibold text-accent2">Revelation.</span>}{t.answer}{t.clip && <span className="ml-1 rounded bg-accent2/20 px-1 text-[10px] text-accent2">clip moment</span>}{t.claim && <span className="ml-1 rounded bg-warn/20 px-1 text-[10px] text-warn">claim</span>}{t.thread && <span className="ml-1 rounded bg-accent/20 px-1 text-[10px] text-accent">thread</span>}</div>
                {t.quote && <blockquote className="mt-1 rounded-lg border-l-4 border-accent2 bg-panel2 px-3 py-1.5"><span className="italic">“{t.quote}”</span> <span className="text-[11px] font-semibold text-accent2">Viral moment: this line will travel.</span></blockquote>}
                {t.read && i < s.turns.length - 1 && <div className="mt-0.5 text-[11px] italic text-muted"><span aria-hidden>👀 </span>{t.read}</div>}
                {t.note && <div role="status" className={cx('mt-1 text-xs font-semibold', t.mood === 'bad' ? 'text-warn' : 'text-good')}>{t.note}</div>}
                {!quick && <div className="mt-0.5 flex flex-wrap gap-1 text-[11px]">{Object.entries(t.deltas).filter(([, v]) => v && Math.abs(v) >= 1).map(([k, v]) => <span key={k} className={(k === 'controversy' ? -1 : 1) * (v ?? 0) > 0 ? 'text-good' : 'text-bad'}>{k} {v! > 0 ? '+' : ''}{Math.round(v!)}</span>)}</div>}
              </div>
            ))}
          </div>
          {!s.ended ? (
            <div className="mt-4 space-y-3 border-t border-line pt-3">
              {(() => {
                const c = guest ? claimById(guest, s.openClaim) : undefined
                if (!c) return null
                const known = contradictionKnown(g, s, c)
                return (
                  <div role="region" aria-label="Claim on the table" className="rounded-lg border border-warn/60 bg-panel2 p-2 text-sm">
                    <div className="font-semibold"><span aria-hidden>🧐 </span>{guest!.name.split(' ')[0]} {c.text}.</div>
                    <div className="mt-0.5 text-xs text-muted">{claimHint(g, s, c)} Test it now, or let it stand and move on (a false claim left unchallenged can hurt you).</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'evidence' } })} title="Ask them to back it up. Fair to true claims, and catches weak ones.">📑 Ask for evidence</Button>
                      <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'challengeClaim' } })} title="Push back hard. Great if they are wrong; unfair if they are right.">⚔️ Challenge it</Button>
                      {known && <Button size="sm" variant="primary" onClick={() => dispatch({ type: 'turn', action: { kind: 'contradiction' } })} title="Read out what they said before. Your research found it.">🗂️ Confront with the record</Button>}
                    </div>
                  </div>
                )
              })()}
              <PanelControls g={g} />
              <LegendInterviewPanel g={g} />
              {s.turns[s.turns.length - 1]?.read && <p role="status" data-testid="guest-read" className="rounded-lg border border-accent2/60 bg-panel2 p-2 text-sm"><span aria-hidden>👀 </span><span className="font-semibold">{guest ? 'Read the room: ' : 'Live chat: '}</span>{s.turns[s.turns.length - 1].read}</p>}
              {s.thread && <p className="rounded-lg border border-accent/60 bg-panel2 p-2 text-sm"><span aria-hidden>🧵 </span>{s.thread.text} <span className="text-xs text-muted">Follow up now to chase it; it fades after this turn.</span></p>}
              <div className="text-xs font-semibold text-muted">Suggested questions · current topic: {themeName(s.currentTheme)}</div>
              <div className={cx('grid gap-2 sm:grid-cols-2', momentPending(s) && 'pointer-events-none opacity-40')} aria-disabled={momentPending(s) || undefined}>
                {opts.map((o, i) => <button key={i} onClick={() => dispatch({ type: 'turn', action: { kind: 'question', category: o.category, text: o.text } })} className="flex gap-2 rounded-lg border border-line bg-panel2 p-2 text-left text-sm hover:border-accent"><span aria-hidden className="text-xl">{Q_ICON[o.category]}</span><span><span className="block text-[10px] uppercase text-muted">{CATEGORY_LABELS[o.category]}</span>{o.text}</span></button>)}
              </div>
              {!quick && <form onSubmit={(e) => { e.preventDefault(); if (custom.trim()) { dispatch({ type: 'turn', action: { kind: 'custom', text: custom } }); setCustom('') } }} className="flex gap-2">
                <input className={cx(inputCls, 'flex-1')} placeholder="Write your own question…" value={custom} maxLength={280} onChange={(e) => setCustom(e.target.value)} aria-label="Custom question" />
                <Button type="submit" disabled={!custom.trim()}>Ask</Button>
              </form>}
              {!quick && preview && <p className="text-[11px] text-muted">Reads as: {CATEGORY_LABELS[preview.category]} · phrasing quality {Math.round(preview.quality)}</p>}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'followup' } })} disabled={s.turns.length === 0} variant={s.thread ? 'primary' : undefined}>↪️ {s.thread ? 'Chase that' : 'Follow up'}</Button>
                {!quick && <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'callback' } })} disabled={!callbackAvailable(s)} title="Go back to an earlier strong answer. Once per interview.">🔁 Call back</Button>}
                {!quick && <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'evidence' } })}>📑 Request evidence</Button>}
                <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'letTalk' } })}>🤫 Let them talk</Button>
                {audienceQuestionAvailable(g, s) && <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'audienceQuestion' } })} title="Read out a question a listener sent in. Once per recording; guests usually enjoy it and listeners love being heard.">🙋 Listener question</Button>}
                {!quick && <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'interrupt' } })}>✋ Interrupt</Button>}
                {guest && <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'endorse' } })} title="Agree with them on air. Guests love it; you will be seen as sharing their views.">👍 Agree</Button>}
                {guest && !quick && <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'promote' } })} title="Actively promote their cause or project. Strong political signal; you look less independent.">📣 Promote</Button>}
                {guest && s.terms?.plug && !s.plugged && <Button size="sm" variant="primary" onClick={() => dispatch({ type: 'turn', action: { kind: 'plug' } })} title="Part of your agreement. Mentioning it is not the same as endorsing it.">📌 Mention {s.terms.plug}</Button>}
                {guest && !s.overtimeUsed && s.round >= s.maxRounds - 1 && <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'overtime' } })} title={s.terms?.maxRounds ? 'Ask to keep going. A happy guest agrees; otherwise it breaks the agreed length.' : 'Keep going a little longer.'}>⏱️ Keep going</Button>}
                {quick && !s.isLegend && <Button size="sm" variant="primary" onClick={autoHost} title="Your producer steers the rest of the conversation sensibly.">🤖 Finish it for me</Button>}
                {!quick && <select className={cx(inputCls, 'py-1 text-xs')} value="" onChange={(e) => e.target.value && dispatch({ type: 'turn', action: { kind: 'changeTopic', themeId: e.target.value } })} aria-label="Change topic">
                  <option value="">Change topic…</option>
                  {Array.from(new Set([...(guest?.interests ?? []), ...s.themes, ...g.player.interests])).filter((t) => t !== s.currentTheme).map((t) => <option key={t} value={t}>{themeName(t)}{s.terms?.bannedThemes.includes(t) ? ' (off-limits: breaks your agreement)' : ''}</option>)}
                </select>}
                <Button size="sm" variant="danger" onClick={() => setConfirmEnd(true)}>End early</Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 border-t border-line pt-3">
              <p className="mb-3 text-sm">{interviewOutcomeText(s)}</p>
              <Button variant="primary" onClick={() => go('publish')}>Edit & publish →</Button>
            </div>
          )}
        </Card>
        <div className="space-y-4">
          {quick ? (
            <Card title="Live read">
              <div className="grid grid-cols-3 gap-2">
                {guest && <Ring value={s.trust} label="😊 Comfort" />}
                <Ring value={s.metrics.engagement} label="🎧 Engaging" />
                <Ring value={s.metrics.quality} label="⭐ Quality" />
                {guest && <Ring value={s.metrics.guestSatisfaction} label="🤝 Guest happy" />}
                <Ring value={s.metrics.viral} label="🚀 Viral" color="var(--accent2)" />
              </div>
              {guest && <p className="mt-2 text-xs text-muted" role="status">{readTheRoom(g, s)}</p>}
              {guest && <div className="mt-2"><FramingRead stance={s.stance} /></div>}
              {guest && s.terms && <div className="mt-2"><TermsList terms={s.terms} week={g.week} compact /></div>}
            </Card>
          ) : <>
          {guest && <Card title="Your agreement">
            <TermsList terms={s.terms} week={g.week} />
            {(s.breaches?.length ?? 0) > 0 && <p className="mt-1 text-xs text-bad">Broken so far: {s.breaches!.map((b) => b.text).join(' ')}</p>}
            <div className="mt-2 border-t border-line pt-2"><FramingRead stance={s.stance} /></div>
          </Card>}
          <Card title="Live read">
            <div className="space-y-2">
              {guest && <Meter label={`${name.split(' ')[0]}’s comfort`} value={s.trust} />}
              {guest && <p className="text-xs text-muted" role="status">{readTheRoom(g, s)}</p>}
              {guest && <Meter label="Guest satisfaction" value={s.metrics.guestSatisfaction} />}
              <Meter label="Engagement" value={s.metrics.engagement} />
              <Meter label="Information" value={s.metrics.information} />
              <Meter label="Entertainment" value={s.metrics.entertainment} />
              <Meter label="Credibility" value={s.metrics.credibility} />
              <Meter label="Viral potential" value={s.metrics.viral} tone="var(--accent2)" />
              <Meter label="Controversy" value={s.metrics.controversy} tone="var(--warn)" />
            </div>
          </Card>
          <Card title="Your prep">
            <Meter label="Preparation" value={s.prep} />
            {(s.prepPacks?.length ?? 0) > 0 && <p className="mt-2 text-xs">Packs: {s.prepPacks!.map((f) => PREP_PACKS[f as PrepFocus]?.label ?? f).join(', ')}</p>}
            <p className="mt-1 text-xs">Clip moments so far: {s.turns.filter((t) => t.clip).length}</p>
            <p className="mt-2 text-xs text-muted">Preparation boosts investigative, technical and evidence questions. Research hours in the weeks before an interview build it up.</p>
          </Card>
          </>}
        </div>
      </div>
      <Confirm open={confirmEnd} onClose={() => setConfirmEnd(false)} title="End the interview early?" body={guest ? 'Ending early lowers episode quality and annoys your guest.' : 'Ending early lowers episode quality.'} confirmLabel="End now" danger onConfirm={() => dispatch({ type: 'turn', action: { kind: 'end' } })} />
    </div>
  )
}

export function PublishScreen() {
  const { game, dispatch, go, toast } = useGame()
  const g = game!
  const s = g.activeInterview
  const guest = s?.guestId ? guestById(g, s.guestId) : null
  const [title, setTitle] = useState(guest ? `${guest.name}: ${themeName(s!.themes[0])}` : s ? themeName(s.themes[0]) : '')
  const [editLevel, setEdit] = useState<Episode['editLevel']>('light')
  const [headline, setHeadline] = useState<Episode['headlineStyle']>('descriptive')
  const [clips, setClips] = useState(2)
  const [cut, setCut] = useState(false)
  const [factCheck, setFactCheck] = useState(false)
  const [confirmShelve, setConfirmShelve] = useState(false)
  const quick = g.config.playStyle === 'quick'
  const [custom, setCustomise] = useState(false)
  const publish = (options: Parameters<typeof dispatch>[0] & { type: 'publish' }) => {
    const r = dispatch(options)
    if (!r.ok) { toast(r.message ?? 'Could not publish', 'bad'); return }
    const ep = r.data as Episode
    toast(`Published! +${fmt(ep.newListeners)} new listeners.`, 'good')
    go(useGame.getState().game!.status === 'active' ? (quick ? 'dashboard' : 'episodes') : 'dashboard')
  }
  if (s && s.ended && quick && !custom) {
    return (
      <div className="mx-auto max-w-xl space-y-4 text-center">
        <ShowCover podcast={g.podcast} size={120} episode={g.episodes.length + 1} className="mx-auto" />
        <h1 className="text-2xl font-bold">{guest ? `${guest.name} is in the can!` : 'Recording done!'}</h1>
        <div className="flex justify-center gap-4">
          <Ring value={s.metrics.quality} label="⭐ Quality" size={72} />
          {guest && <Ring value={s.metrics.guestSatisfaction} label="🤝 Guest happy" size={72} />}
          <Ring value={s.metrics.viral} label="🚀 Viral" size={72} color="var(--accent2)" />
        </div>
        <p className="text-sm text-muted">{interviewOutcomeText(s)}</p>
        <CoveringNote themes={s.themes} />
        <div className="flex flex-col items-center gap-2">
          {mustHold(g, s)
            ? <Button variant="primary" onClick={() => { const r = dispatch({ type: 'holdRecording' }); if (r.ok) { toast(`Held until ${weekLabel(g, s.terms!.embargoUntil!)}, as agreed.`, 'info'); go('studio') } else toast(r.message ?? '', 'bad') }}>⏳ Hold until {weekLabel(g, s.terms!.embargoUntil!)}</Button>
            : <Button variant="primary" onClick={() => publish({ type: 'publish', options: { ...compliantOptions(s, QUICK_PUBLISH), title } })}>🚀 Publish episode</Button>}
          {guest && <div className="max-w-sm text-left"><FramingRead stance={s.stance} /></div>}
          <div className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => setCustomise(true)}>Customise packaging</Button><Button size="sm" variant="ghost" onClick={() => setConfirmShelve(true)}>Shelve it</Button></div>
        </div>
        <Confirm open={confirmShelve} onClose={() => setConfirmShelve(false)} title="Shelve this recording?" body={guest ? 'Your guest will be annoyed that their interview never aired.' : 'The recording will be discarded.'} confirmLabel="Shelve" danger onConfirm={() => { dispatch({ type: 'discardRecording' }); go('studio') }} />
      </div>
    )
  }
  const untested = s ? Math.max(0, (s.claimsMade?.length ?? 0) - (s.tested?.length ?? 0)) : 0
  if (!s || !s.ended) return <Card><Empty>Nothing to publish yet. <Button size="sm" onClick={() => go('studio')}>Go to the studio</Button></Empty></Card>
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3"><ShowCover podcast={g.podcast} size={56} episode={g.episodes.length + 1} /><h1 className="text-2xl font-bold">Edit & publish</h1></div>
      <CoveringNote themes={s.themes} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Packaging">
          <div className="space-y-3">
            <Field label="Episode title"><input className={inputCls} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label="Edit" hint="Tight edits raise quality; raw, unedited conversations read as more authentic.">
              <select className={inputCls} value={editLevel} onChange={(e) => setEdit(e.target.value as Episode['editLevel'])}><option value="raw">Raw / unedited</option><option value="light">Light edit</option><option value="tight">Tight edit</option></select>
            </Field>
            <Field label="Headline & thumbnail style" hint="Sensational packaging spreads further but erodes trust and credibility, and alienates sensitive listeners.">
              <select className={inputCls} value={headline} onChange={(e) => setHeadline(e.target.value as Episode['headlineStyle'])}><option value="descriptive">Descriptive</option><option value="curious">Curiosity hook</option><option value="sensational">Sensational</option></select>
            </Field>
            <Field label={`Short clips to cut: ${clips}`} hint={`You have ${s?.turns.filter((t) => t.clip).length ?? 0} clip-worthy moments. Clips beyond that are padding and do little. Each clip costs a little energy; works best on short-video platforms.`}><input type="range" min={0} max={6} value={clips} onChange={(e) => setClips(Number(e.target.value))} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} /> Cut the most controversial moments</label>
            {guest && <label className="flex items-center gap-2 text-sm" title="Claims you did not test on air go out with an editor's note instead of a free pass. Proud guests may not love it."><input type="checkbox" checked={factCheck} onChange={(e) => setFactCheck(e.target.checked)} /> Fact-check before release ({money(factCheckCost(g))}{untested > 0 ? `, ${untested} claim${untested === 1 ? '' : 's'} not tested on air` : ''})</label>}
          </div>
        </Card>
        {guest && <Card title="Agreement and framing">
          <TermsList terms={s.terms} week={g.week} />
          {publishBreaches(g, s, { editLevel, cutControversy: cut, headlineStyle: headline }).map((b) => <p key={b.text} role="alert" className="mt-1 text-xs font-semibold text-bad">⚠️ Publishing like this breaks your agreement: {b.text}</p>)}
          <div className="mt-2 border-t border-line pt-2"><FramingRead stance={s.stance} /></div>
        </Card>}
        <Card title="Recording quality">
          <div className="space-y-2">
            {guest && <Meter label="Guest satisfaction" value={s.metrics.guestSatisfaction} />}
            <Meter label="Overall quality" value={s.metrics.quality} />
            <Meter label="Engagement" value={s.metrics.engagement} />
            <Meter label="Viral potential" value={s.metrics.viral} tone="var(--accent2)" />
            <Meter label="Controversy" value={s.metrics.controversy} tone="var(--warn)" />
          </div>
          <p className="mt-3 text-xs text-muted">{interviewOutcomeText(s)} Different audience segments will react differently.</p>
        </Card>
      </div>
      <div className="flex gap-2">
        <Button variant="primary" onClick={() => publish({ type: 'publish', options: { title, editLevel, headlineStyle: headline, clips, cutControversy: cut, factCheck } })}>🚀 Publish episode</Button>
        {guest && <Button onClick={() => { const r = dispatch({ type: 'holdRecording' }); if (r.ok) go('studio'); else toast(r.message ?? '', 'bad') }} title="Keep it to publish in a later week (up to 8 weeks).">⏳ Hold for later</Button>}
        <Button variant="danger" onClick={() => setConfirmShelve(true)}>Shelve recording</Button>
      </div>
      <Confirm open={confirmShelve} onClose={() => setConfirmShelve(false)} title="Shelve this recording?" body={guest ? 'Your guest will be annoyed that their interview never aired.' : 'The recording will be discarded.'} confirmLabel="Shelve" danger onConfirm={() => { dispatch({ type: 'discardRecording' }); go('studio') }} />
    </div>
  )
}

export function Episodes() {
  const { game } = useGame()
  const g = game!
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'recent' | 'quality' | 'growth'>('recent')
  const list = g.episodes.filter((e) => !q || e.title.toLowerCase().includes(q.toLowerCase()))
  list.sort((a, b) => sort === 'quality' ? b.metrics.quality - a.metrics.quality : sort === 'growth' ? b.newListeners - a.newListeners : b.number - a.number)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Episodes</h1>
      <div className="flex flex-wrap gap-2">
        <input className={inputCls} placeholder="Search titles" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search episodes" />
        <select className={inputCls} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort episodes"><option value="recent">Most recent</option><option value="quality">Best quality</option><option value="growth">Most growth</option></select>
      </div>
      {list.length === 0 ? <Empty>No episodes yet. Record one in the studio.</Empty> : g.config.playStyle === 'quick' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.slice(0, 60).map((e) => { const guest = e.guestId ? guestById(g, e.guestId) : null; return (
            <div key={e.id} className="flex gap-3 rounded-xl border border-line bg-panel p-3">
              {guest ? <GuestFace g={g} guest={guest} size={56} /> : <ShowCover podcast={g.podcast} size={56} episode={e.number} />}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{e.isLegend ? '🏆 ' : ''}#{e.number} {e.title}</div>
                <div className="text-xs"><Stars value={e.metrics.quality} label="Quality" /></div>
                <div className="text-xs"><span className="text-good">▲ {fmt(e.newListeners)}</span>{e.lostListeners > 0 && <span className="ml-2 text-bad">▼ {fmt(e.lostListeners)}</span>}</div>
                {e.highlight?.kind === 'quote' && <div className="truncate text-[11px] italic text-accent2">“{e.highlight.text}”</div>}
                {e.highlight?.kind === 'revelation' && <div className="text-[11px] text-accent2">💥 Revelation</div>}
              </div>
            </div>
          ) })}
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-muted"><th>#</th><th>Title</th><th>Week</th><th className="text-right">Quality</th><th className="text-right">Guest sat.</th><th className="text-right">Controversy</th><th className="text-right">New</th><th className="text-right">Lost</th></tr></thead>
              <tbody>{list.slice(0, 200).map((e) => (
                <tr key={e.id} className="border-t border-line"><td className="py-1">{e.number}</td><td>{e.isLegend ? '🏆 ' : ''}{e.title}{e.highlight && <div className="text-[11px] text-accent2">{e.highlight.kind === 'quote' ? `“${e.highlight.text}”` : e.highlight.kind === 'revelation' ? 'Revelation: a story never told before' : 'Clip moment'}</div>}</td><td>{e.week + 1}</td><td className="whitespace-nowrap text-right"><Stars value={e.metrics.quality} label="Quality" /> {Math.round(e.metrics.quality)}</td><td className="text-right">{e.guestId ? Math.round(e.metrics.guestSatisfaction) : '—'}</td><td className="text-right">{Math.round(e.metrics.controversy)}</td><td className="text-right text-good">+{fmt(e.newListeners)}</td><td className="text-right text-bad">−{fmt(e.lostListeners)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
