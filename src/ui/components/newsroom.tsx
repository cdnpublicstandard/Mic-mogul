import { VisualArt } from './VisualArt'
import { useRef, useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Empty, Pill, cx, inputCls, money } from './kit'
import { GuestFace } from '../art'
import { REGIONS } from '../../engine/content/regions'
import { BUCKET_INFO, EMERGENCY_COST, canEmergency, classifyStory, commissionCost, coverableStories, coverageValue, storyFor, regionName, storyBrief, storyGuests, worldDateOf, worldMode } from '../../engine/systems/newsroom'
import { canRecord } from '../../engine/systems/episodes'
import { themeName } from '../../engine/systems/util'
import type { GameState, Story, TrendBucket, WorldMode } from '../../engine/types'
import { fetchLive } from '../../news/client'
import { SOURCES, SOURCE_BY_ID, attributionFor, fetchableSources } from '../../news/registry'
import { dataSourceApproved } from '../../engine/licensing'

const MODE_INFO: Record<WorldMode, { icon: string; name: string; text: string }> = {
  simulated: { icon: '🧪', name: 'Simulated world', text: 'Every story is invented for the game: fictional places, companies and people. Works offline.' },
  live: { icon: '📡', name: 'Live world', text: 'Real headlines from permitted free sources, with links and attribution. Your show’s effect on them happens only inside the game. If the source cannot be reached, simulated stories fill in.' },
  historical: { icon: '📚', name: 'Historical world', text: 'Replay a dated news snapshot file. Each week releases only stories dated up to that week, never later ones.' },
}

/** Trend artwork, shown on simulated stories only (real headlines never get illustrative art). */
const BUCKET_ART: Partial<Record<TrendBucket, string>> = { breaking: 'breaking-news', rising: 'rising-trend', declining: 'declining-story', established: 'established-story', oversaturated: 'oversaturated', worldwide: 'world-news', underreported: 'verification' }

const OUTCOME: Record<string, { label: string; tone: 'good' | 'bad' | 'warn' | 'info' }> = {
  scoop: { label: 'You were first', tone: 'good' }, early: { label: 'Early', tone: 'good' }, onTime: { label: 'On time', tone: 'info' }, late: { label: 'Late', tone: 'warn' }, correction: { label: 'Needs a correction', tone: 'bad' },
}

function when(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : ''
}

/** Provenance line: what kind of story this is and where it came from. */
function Provenance({ s }: { s: Story }) {
  const src = s.sources[0]
  if (s.provenance === 'simulated') return <p className="text-[11px] text-muted">🧪 Simulated story (fictional) · {src?.name}</p>
  return (
    <p className="text-[11px] text-muted">
      {s.provenance === 'live' ? '📡 Real headline' : '📚 Historical headline'} · {src?.name}{src?.publishedAt ? ` · seen ${when(src.publishedAt)}` : ''}{src?.retrievedAt ? ` · fetched ${when(src.retrievedAt)}` : ''}
      {src?.url && <> · <a className="underline" href={src.url} target="_blank" rel="noopener noreferrer nofollow">open source ↗</a></>}
      {attributionFor(src?.id ?? '') && <> · {attributionFor(src!.id)}</>}
    </p>
  )
}

export function StoryCard({ s, compact }: { s: Story; compact?: boolean }) {
  const { game, dispatch, toast, go, selectGuest } = useGame()
  const g = game!
  const [open, setOpen] = useState(false)
  const { bucket, reasons } = classifyStory(g, s)
  const b = BUCKET_INFO[bucket]
  const brief = open ? storyBrief(g, s) : null
  const guests = open ? storyGuests(g, s) : []
  const researchers = g.business.staff.filter((e) => e.role === 'researcher' || e.role === 'producer')
  const run = (a: Parameters<typeof dispatch>[0], ok?: string) => { const r = dispatch(a); toast(r.ok ? (ok ?? r.message ?? 'Done.') : (r.message ?? 'Could not do that.'), r.ok ? 'good' : 'bad'); return r.ok }
  const emergencyWhy = canEmergency(g, s)
  const recordWhy = canRecord(g)
  const coverNow = () => {
    if (!recordWhy) { dispatch({ type: 'focusStory', storyId: s.id }); if (run({ type: 'startSolo', themes: [s.themeId] }, 'Recording: you are covering this story.')) go('interview') }
    else if (!emergencyWhy) { if (run({ type: 'emergencyEpisode', storyId: s.id }, 'Emergency episode: you are on air.')) go('interview') }
    else toast(emergencyWhy, 'bad')
  }
  const real = s.provenance !== 'simulated'
  return (
    <article className="rounded-xl border border-line bg-panel2 p-3" aria-label={s.title}>
      {!real && !compact && BUCKET_ART[bucket] && <VisualArt category="templates" id={BUCKET_ART[bucket]!} className="mb-2 aspect-[16/5] w-full rounded-lg object-cover" />}
      <div className="flex flex-wrap items-center gap-1">
        <Pill tone={bucket === 'breaking' ? 'bad' : bucket === 'oversaturated' || bucket === 'declining' ? 'warn' : 'info'}><span aria-hidden>{b.icon} </span>{b.label}</Pill>
        {!s.confirmed && <Pill tone="warn">{real ? 'Unconfirmed' : s.revealed ? (s.truth === 'false' ? 'Does not hold up' : 'Partly right') : 'Unverified'}</Pill>}
        {s.confirmed && <Pill tone="good">{real ? 'Several outlets' : 'Verified'}</Pill>}
        {s.followed && !s.covered && <Pill>👁️ Following</Pill>}
        {g.newsroom.focus === s.id && <Pill tone="good">🎯 Next episode</Pill>}
        {s.covered && <Pill tone={OUTCOME[s.covered.outcome].tone}>{OUTCOME[s.covered.outcome].label}</Pill>}
      </div>
      <h3 className="mt-1 font-semibold leading-snug">{s.title}</h3>
      {s.summary && <p className="text-xs text-muted">{s.summary}</p>}
      <Provenance s={s} />
      <p className="mt-1 text-xs">{themeName(s.themeId)} · {regionName(s.region)} · {reasons.join(' ')}</p>
      {!compact && (
        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] sm:grid-cols-4">
          <span title={real ? 'Measured: counts reported by the source' : 'Simulated count'}>{fmtN(s.indicators.articles)} article{s.indicators.articles === 1 ? '' : 's'}</span>
          <span title={real ? 'Measured' : 'Simulated'}>{s.indicators.outlets} outlet{s.indicators.outlets === 1 ? '' : 's'}</span>
          <span title={real ? 'Measured' : 'Simulated'}>{s.indicators.regions} region{s.indicators.regions === 1 ? '' : 's'}</span>
          <span title={real ? 'Measured' : 'Simulated'}>{s.indicators.languages} language{s.indicators.languages === 1 ? '' : 's'}</span>
          <span className="col-span-2 text-muted sm:col-span-4">{real ? 'Counts above are measured by the source. ' : 'Counts above are simulated. '}Heat {Math.round(s.heat)}, deadlines, research and rival interest are gameplay scores.</span>
        </div>
      )}
      <div className="mt-2 h-1.5 rounded-full bg-line/40" role="meter" aria-label="Gameplay heat" aria-valuenow={Math.round(s.heat)} aria-valuemin={0} aria-valuemax={100}><div className="h-1.5 rounded-full bg-accent" style={{ width: `${Math.round(s.heat)}%` }} /></div>
      {s.followed && !s.covered && <p className="mt-1 text-[11px] text-muted">Research {Math.round(s.research)}%{s.research >= 60 ? ' (enough to stand behind it)' : ' (60% to stand behind it)'}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {!s.covered && <Button size="sm" variant="primary" disabled={!!recordWhy && !!emergencyWhy} onClick={coverNow} title={recordWhy ? (emergencyWhy ?? `Emergency episode: ${money(EMERGENCY_COST)} and extra energy`) : 'Record a solo episode on this story now'}>{recordWhy ? '🚨 Emergency episode' : '🎙️ Cover it now'}</Button>}
        {!s.covered && <Button size="sm" onClick={() => run({ type: 'followStory', storyId: s.id, follow: !s.followed }, s.followed ? 'Stopped following.' : 'Following: research builds each week.')}>{s.followed ? 'Unfollow' : '👁️ Follow'}</Button>}
        {!s.covered && g.newsroom.focus !== s.id && <Button size="sm" variant="ghost" onClick={() => run({ type: 'focusStory', storyId: s.id }, 'Your next episode on this topic covers this story.')}>🎯 Make it the next episode</Button>}
        {!s.covered && !s.commissioned && <Button size="sm" variant="ghost" onClick={() => run({ type: 'commissionResearch', storyId: s.id }, 'Research commissioned.')}>🔎 Commission research ({money(commissionCost(s))})</Button>}
        {s.covered?.outcome === 'correction' && !s.corrected && <Button size="sm" variant="primary" onClick={() => run({ type: 'issueCorrection', storyId: s.id }, 'Correction issued.')}>Issue a correction</Button>}
        {!compact && <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide brief' : '📋 Brief & guests'}</Button>}
      </div>
      {open && brief && (
        <div className="mt-3 space-y-2 border-t border-line pt-2 text-xs">
          <p><b>Window:</b> {brief.window}</p>
          <p><b>Business:</b> {brief.commercial}</p>
          {brief.risks.length > 0 && <p><b>Risks:</b> {brief.risks.join(' ')}</p>}
          <p><b>Rivals on it:</b> {brief.rivals.length ? brief.rivals.join(', ') : 'none yet'}</p>
          <div><b>Questions worth asking:</b><ul className="ml-4 list-disc">{brief.questions.map((q) => <li key={q}>{q}</li>)}</ul></div>
          {researchers.length > 0 && !s.covered && (
            <label className="block">Put a staff member on it:{' '}
              <select className={cx(inputCls, 'mt-1 py-1 text-xs')} value={s.assignedStaffId ?? ''} onChange={(e) => run({ type: 'assignResearcher', storyId: s.id, staffId: e.target.value || null }, e.target.value ? 'Assigned.' : 'Unassigned.')}>
                <option value="">Nobody</option>
                {researchers.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.role})</option>)}
              </select>
            </label>
          )}
          <div>
            <b>Guests who could talk about {themeName(s.themeId).toLowerCase()}</b> <span className="text-muted">(fictional commentators on the topic; nobody here is part of the story)</span>
            {guests.length ? (
              <ul className="mt-1 space-y-1">{guests.map((x) => (
                <li key={x.id} className="flex items-center gap-2"><GuestFace g={g} guest={x} size={28} /><button className="underline-offset-2 hover:underline" onClick={() => { selectGuest(x.id); go('guests') }}>{x.name}</button><span className="text-muted">{x.title}</span></li>
              ))}</ul>
            ) : <p className="text-muted">Nobody available right now.</p>}
          </div>
        </div>
      )}
    </article>
  )
}
const fmtN = (n: number) => n.toLocaleString('en-US')

/** World mode, live fetching, snapshot loading and the source registry. */
export function WorldModeCard() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const mode = worldMode(g)
  const info = MODE_INFO[mode]
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const lastImport = [...g.newsroom.imports].reverse().find((i) => i.count > 0)
  const fetchNow = async () => {
    setBusy(true)
    setStatus('Fetching headlines…')
    const r = await fetchLive('gdelt')
    setBusy(false)
    if (!r.ok) { setStatus(`${r.error} Simulated stories will fill in.`); return }
    const res = dispatch({ type: 'importStories', sourceId: r.sourceId, at: r.at, items: r.stories })
    setStatus(`${res.message}${r.cached ? ' (from the last 30 minutes’ cache)' : ''}`)
  }
  const onFile = async (f: File | undefined) => {
    if (!f) return
    if (f.size > 5_000_000) { toast('That file is too large (5 MB max).', 'bad'); return }
    try {
      const r = dispatch({ type: 'loadSnapshot', snapshot: JSON.parse(await f.text()) })
      toast(r.ok ? 'Snapshot loaded.' : (r.message ?? 'Could not load it.'), r.ok ? 'good' : 'bad')
    } catch { toast('That file is not valid JSON.', 'bad') }
  }
  const histDate = mode === 'historical' ? worldDateOf(g, g.week) : null
  return (
    <Card title={`${info.icon} ${info.name}`}>
      <p className="text-sm">{info.text}</p>
      <label className="mt-2 block text-xs text-muted">World
        <select className={cx(inputCls, 'mt-1')} value={mode} onChange={(e) => dispatch({ type: 'setWorldMode', mode: e.target.value as WorldMode })}>
          {(Object.keys(MODE_INFO) as WorldMode[]).map((m) => <option key={m} value={m}>{MODE_INFO[m].icon} {MODE_INFO[m].name}</option>)}
        </select>
      </label>
      {mode === 'live' && (
        <div className="mt-2 space-y-1">
          {fetchableSources().length === 0 && <p className="text-xs text-warn" role="status">No live source is switched on yet: GDELT is waiting for the owner’s approval (docs/DATA_SOURCES.md). Simulated stories fill in until then.</p>}
          <Button size="sm" variant="primary" disabled={busy || fetchableSources().length === 0} onClick={fetchNow}>📡 Fetch today’s headlines</Button>
          {status && <p className="text-xs" role="status">{status}</p>}
          {lastImport && <p className="text-xs text-muted">Last real stories: {lastImport.count} from {SOURCE_BY_ID[lastImport.sourceId]?.name ?? lastImport.sourceId}, in-game week {lastImport.week + 1} ({when(lastImport.at)}).</p>}
        </div>
      )}
      {mode === 'historical' && (
        <div className="mt-2 space-y-1 text-xs">
          {g.newsroom.snapshotName ? <p>Snapshot: <b>{g.newsroom.snapshotName}</b>{histDate ? ` · in-game date ${histDate.toISOString().slice(0, 10)}` : ''} · {g.newsroom.pending.length} stories still to come.</p> : <p className="text-muted">No snapshot loaded, so simulated stories fill in. No snapshot ships with the game: a real one needs dated stories from a permitted source.</p>}
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Snapshot file" />
          <Button size="sm" onClick={() => file.current?.click()}>📂 Load a snapshot file</Button>
        </div>
      )}
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-muted">News sources and permissions</summary>
        <ul className="mt-2 space-y-1">{SOURCES.map((s) => (
          <li key={s.id}><b>{s.name}</b>: {s.status === 'permitted' ? (dataSourceApproved(s.id) ? '✅ permitted, free, approved' : '⏳ permitted and free; awaiting owner approval (off)') : s.status === 'needsLicence' ? '🔒 needs a licence (off)' : s.status === 'needsKey' ? '🔑 needs a key on a server (off)' : '⏸️ terms not reviewed (off)'}. <span className="text-muted">{s.notes}</span></li>
        ))}</ul>
      </details>
    </Card>
  )
}

const BUCKETS = Object.keys(BUCKET_INFO) as TrendBucket[]

/** The trending dashboard: every story, filterable by trend bucket and region. */
export function TrendingStories() {
  const { game } = useGame()
  const g = game!
  const [bucket, setBucket] = useState<TrendBucket | 'all' | 'following'>('all')
  const [region, setRegion] = useState('')
  const all = g.newsroom.stories.filter((s) => g.week <= s.deadline + 2 || s.followed)
  const tagged = all.map((s) => ({ s, b: classifyStory(g, s).bucket }))
  const counts = Object.fromEntries(BUCKETS.map((b) => [b, tagged.filter((t) => t.b === b).length])) as Record<TrendBucket, number>
  const shown = tagged
    .filter((t) => bucket === 'all' || (bucket === 'following' ? t.s.followed : t.b === bucket))
    .filter((t) => !region || t.s.region === region)
    .sort((a, b) => Number(!!a.s.covered) - Number(!!b.s.covered) || b.s.heat - a.s.heat)
  return (
    <Card title={`📰 Newsroom (${all.length} stories)`}>
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Filter by trend">
        {(['all', 'following', ...BUCKETS] as const).map((b) => (
          <button key={b} className={cx('rounded-full border px-2 py-0.5 text-xs', bucket === b ? 'border-accent bg-accent/15' : 'border-line')} aria-pressed={bucket === b} onClick={() => setBucket(b)}>
            {b === 'all' ? `All ${all.length}` : b === 'following' ? `👁️ Following ${all.filter((s) => s.followed).length}` : `${BUCKET_INFO[b].icon} ${BUCKET_INFO[b].label} ${counts[b]}`}
          </button>
        ))}
        <select className={cx(inputCls, 'py-0.5 text-xs')} value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Filter by region">
          <option value="">All regions</option>
          {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>
      {bucket !== 'all' && bucket !== 'following' && <p className="mb-2 text-xs text-muted">{BUCKET_INFO[bucket].hint}</p>}
      {shown.length ? <div className="grid gap-3 xl:grid-cols-2">{shown.map((t) => <StoryCard key={t.s.id} s={t.s} />)}</div> : <Empty>No stories here right now.</Empty>}
    </Card>
  )
}

/** Quick mode: the one story worth your next episode. */
export function TopStoryCard() {
  const { game } = useGame()
  const g = game! as GameState
  const now = (x: Story) => !(x.upcomingWeek !== undefined && x.upcomingWeek > g.week)
  const all = coverableStories(g).filter(now)
  const mine = all.filter((x) => g.player.interests.includes(x.themeId))
  const s = all.find((x) => x.followed) ?? mine[0] ?? all[0]
  if (!s) return null
  return (
    <Card title="📰 Story to cover">
      <StoryCard s={s} compact />
    </Card>
  )
}

/** On the publish screen: which story this episode covers and what that is worth now. */
export function CoveringNote({ themes }: { themes: string[] }) {
  const { game } = useGame()
  const g = game!
  const s = storyFor(g, themes)
  if (!s) return null
  const c = coverageValue(g, s)
  return (
    <p role="status" className="rounded-lg border border-accent/50 bg-panel2 p-2 text-left text-xs">
      <span aria-hidden>📰 </span>This episode covers “{s.title}”. Timing: <b>{OUTCOME[c.outcome].label.toLowerCase()}</b>{s.rivals.length ? `, ${s.rivals.length} rival show${s.rivals.length === 1 ? '' : 's'} already on it` : ''}.
      {c.risk > 0.15 ? ' It is not verified yet: running it now risks a correction.' : s.research >= 60 ? ' Your research backs it up.' : ''}
    </p>
  )
}
