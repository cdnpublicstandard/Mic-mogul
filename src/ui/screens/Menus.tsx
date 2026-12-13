import { REAL_PEOPLE_NOTICE } from '../../engine/content/realPeople'
import { useMemo, useRef, useState } from 'react'
import { storageIsPersistent, useGame } from '../../store/game'
import { Button, Card, Field, Pill, Slider, cx, inputCls, NumberInput } from '../components/kit'
import { BACKGROUNDS, BACKGROUND_BY_ID } from '../../engine/content/backgrounds'
import { CATEGORIES, PLATFORMS, PODCAST_FORMATS } from '../../engine/content/categories'
import { THEMES } from '../../engine/content/themes'
import { randomPlayerInput, type NewGameInput } from '../../engine/systems/newGame'
import { hashSeed } from '../../engine/rng'
import type { PlayStyle, PoliticalAxis } from '../../engine/types'
import type { CareerLevel, CareerTargetId } from '../../engine/content/careerTargets'
import { DEFAULT_TARGET, TargetPicker } from '../components/targets'
import { legendDisplay } from '../../engine/licensing'
import { AccountBar, CloudSaves, ImportLocalPrompt } from './Account'
import { PromoBanner } from '../components/promo'
import { checkPack, type PackCheck } from '../../engine/content/packs'
import { resumeQuickRun, today, useQuickRun } from '../../store/quickRun'

export function MainMenu() {
  const { setMenu, load, slots, importSave } = useGame()
  const hasAuto = slots().some((s) => s.slot === 'autosave')
  const [err, setErr] = useState<string | null>(null)
  const [paste, setPaste] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const legend = legendDisplay(false)
  return (
    <div className="flex min-h-full items-center justify-center p-4" id="main">
      <div className="w-full max-w-md text-center">
        <div aria-hidden className="text-5xl">🎙️</div>
        <h1 className="text-4xl font-black tracking-tight">MIC MOGUL</h1>
        <p className="mx-auto mt-2 max-w-sm text-lg font-semibold leading-snug">You’re an unknown podcast host. Can you land the biggest interview in the world?</p>
        <AccountBar />
        <ImportLocalPrompt />
        <QuickRunHero />
        <div className="mt-4 rounded-3xl border border-line bg-panel p-4 text-left">
          <div className="flex items-center gap-3">
            <div aria-hidden className="text-3xl">🧠</div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-black">Career mode</h2>
              <p className="text-sm text-muted">The full game. Build a show, a business and a reputation over years of weekly choices.</p>
            </div>
          </div>
          <div className="mt-3 grid gap-2">
            {hasAuto && <Button onClick={() => { const e = load('autosave'); if (e) setErr(e) }}>Continue career</Button>}
            <Button onClick={() => setMenu('new')}>New career</Button>
          </div>
        </div>
        <details className="mt-4 text-left text-sm">
          <summary className="cursor-pointer text-center text-muted">Saved games and imports</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button onClick={() => setMenu('load')}>Load game</Button>
            <Button onClick={() => file.current?.click()}>Import save file</Button>
          </div>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Import save file" onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f) return
            const r = importSave(await f.text())
            if (r) setErr(r)
          }} />
          <label className="mt-3 block text-xs text-muted" htmlFor="save-code">Or paste a save code</label>
          <textarea id="save-code" className={cx(inputCls, 'mt-1 h-16 w-full font-mono text-xs')} value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Save code" />
          <Button className="mt-1" size="sm" disabled={!paste.trim()} onClick={() => { const r = importSave(paste.trim()); if (r) setErr(r) }}>Load this save</Button>
        </details>
        {!storageIsPersistent && <p className="mt-3 text-xs text-warn">This browser won’t keep saves after you close the page.</p>}
        {err && <p role="alert" className="mt-4 text-sm text-bad">{err}</p>}
        <p className="mt-8 text-[11px] leading-snug text-muted">A game. {legend.disclaimer} Shows, companies and the fictional cast are invented. Real people, where shown, are simulated from their public persona: not real quotes, no endorsement. Nothing here contacts anyone.</p>
      </div>
    </div>
  )
}

/** The front door: Quick Run, today's challenge, and a resume button for a run in progress. */
function QuickRunHero() {
  const setMenu = useGame((s) => s.setMenu)
  const { savedRun, stats } = useQuickRun()
  const saved = savedRun()
  const done = stats.daily[today()]
  const legend = legendDisplay(true).name
  return (
    <div className="mt-5 rounded-3xl border-2 border-accent bg-panel p-5 shadow-lg">
      <div className="flex items-center justify-center gap-2"><span aria-hidden className="text-2xl">⚡</span><h2 className="text-2xl font-black">Quick Run</h2><span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-bold text-accent">10 min</span></div>
      <p className="mb-4 mt-1 text-sm text-muted">Twelve weeks. Book guests, win them over on air, grow your audience, and get {legend} on your show.</p>
      <div className="flex flex-col gap-2">
        {saved && <Button variant="primary" className="py-3 text-base" onClick={() => { resumeQuickRun(); setMenu('quick') }}>▶ Continue run (week {saved.week})</Button>}
        <Button variant={saved ? 'subtle' : 'primary'} className="py-3 text-lg" onClick={() => { useQuickRun.getState().abandon(); setMenu('quick') }}>{saved ? 'New Quick Run' : '▶ Play Quick Run'}</Button>
      </div>
      <p className="mt-2 text-xs text-muted">{done ? <>📅 Today’s challenge: <b>{done.grade}</b> {done.row}{(stats.streak ?? 0) > 1 ? ` · 🔥 ${stats.streak} days` : ''}</> : '📅 New daily challenge every day: same guests for everyone.'}</p>
    </div>
  )
}

export function LoadMenu() {
  const { slots, load, setMenu, remove } = useGame()
  const [list, setList] = useState(slots())
  const [err, setErr] = useState<string | null>(null)
  return (
    <div className="mx-auto max-w-2xl p-4">
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Load game</h1><Button onClick={() => setMenu('main')}>Back</Button></div>
      <CloudSaves />
      {list.length === 0 && <Card><p className="text-sm text-muted">No saved games yet.</p></Card>}
      <div className="space-y-2">
        {list.map((s) => (
          <Card key={s.slot}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold">{s.name} <span className="text-muted">· {s.label}</span></div>
                <div className="text-xs text-muted">Week {s.week + 1} · {new Date(s.savedAt).toLocaleString()} · {s.status}</div>
              </div>
              <div className="flex gap-2">
                <Button variant="primary" onClick={() => { const e = load(s.slot); if (e) setErr(e) }}>Load</Button>
                <Button variant="danger" onClick={() => { remove(s.slot); setList(slots()) }} aria-label={`Delete save ${s.label}`}>Delete</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-bad">{err}</p>}
    </div>
  )
}

const AXES_UI: { key: PoliticalAxis; left: string; right: string }[] = [
  { key: 'economic', left: 'Redistribution', right: 'Free markets' },
  { key: 'social', left: 'Progressive', right: 'Traditional' },
  { key: 'cultural', left: 'Cosmopolitan', right: 'Heritage' },
  { key: 'institutionalTrust', left: 'Distrust institutions', right: 'Trust institutions' },
  { key: 'establishment', left: 'Anti-establishment', right: 'Establishment' },
  { key: 'civilLiberties', left: 'Security first', right: 'Liberty first' },
  { key: 'openness', left: 'Closed to opposing views', right: 'Seeks opposing views' },
]

const BG_ICON: Record<string, string> = {
  unemployed: '🛋️', student: '🎓', journalist: '📰', comedian: '🎤', athlete: '🏅', entrepreneur: '🚀', academic: '📚', tradesperson: '🔧', veteran: '🎖️', politician: '🏛️',
  radio: '📻', creator: '📱', corporate: '💼', professional: '🧑‍💻', lawyer: '⚖️', doctor: '🩺', musician: '🎸', activist: '📢', scientist: '🔬', heir: '💎', teacher: '🍎',
}

function StyleChoice({ onPick }: { onPick: (s: PlayStyle) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <button onClick={() => onPick('quick')} className="rounded-2xl border-2 border-accent bg-panel p-5 text-left hover:bg-panel2">
        <div aria-hidden className="mb-2 text-5xl">⚡</div>
        <div className="text-xl font-bold">Quick</div>
        <p className="mt-1 text-sm text-muted">Book guests, record, grow. Your team runs the money, schedule, sponsors and crises. One-tap invites and publishing. Set up in under a minute.</p>
        <div className="mt-3 flex flex-wrap gap-1 text-xs"><Pill tone="good">5 screens</Pill><Pill tone="good">Auto-management</Pill><Pill tone="good">Great on phones</Pill></div>
      </button>
      <button onClick={() => onPick('indepth')} className="rounded-2xl border-2 border-line bg-panel p-5 text-left hover:border-accent">
        <div aria-hidden className="mb-2 text-5xl">🧠</div>
        <div className="text-xl font-bold">In-depth</div>
        <p className="mt-1 text-sm text-muted">The full simulation. Plan every hour, prepare dossiers, write your own questions, run the finances, hire staff and handle every crisis yourself.</p>
        <div className="mt-3 flex flex-wrap gap-1 text-xs"><Pill>18 screens</Pill><Pill>Full control</Pill><Pill>Detailed character</Pill></div>
      </button>
      <p className="text-xs text-muted sm:col-span-2">You can switch at any time in Settings.</p>
    </div>
  )
}

export function NewCareer() {
  const { setMenu, start } = useGame()
  const [seedText, setSeedText] = useState(() => String(Math.floor(Math.random() * 1e6)))
  const seed = useMemo(() => (/^\d+$/.test(seedText) ? Number(seedText) : hashSeed(seedText)), [seedText])
  const [step, setStep] = useState(0)
  const [style, setStyle] = useState<PlayStyle | null>(null)
  const [full, setFull] = useState(false)
  const [form, setForm] = useState(() => randomPlayerInput(seed))
  const [level, setLevel] = useState<CareerLevel>('beginner')
  const [targetId, setTargetId] = useState<CareerTargetId>(DEFAULT_TARGET)
  const pickTarget = (l: CareerLevel, t: CareerTargetId) => { setLevel(l); setTargetId(t) }
  const [limit, setLimit] = useState<number | null>(20)
  const [realPeople, setRealPeople] = useState(true)
  const [pack, setPack] = useState<{ file: string; check: PackCheck } | null>(null)
  const packInput = useRef<HTMLInputElement>(null)
  const loadPack = async (f: File | undefined) => {
    if (!f) return
    const text = f.size > 400_000 ? '' : await f.text()
    setPack({ file: f.name, check: text ? checkPack(text) : { ok: false, errors: ['File is too large.'], warnings: [], pack: null, accepted: [] } })
  }
  const p = form.player
  const pc = form.podcast
  const bg = BACKGROUND_BY_ID[p.backgroundId]
  const setP = (patch: Partial<typeof p>) => setForm({ ...form, player: { ...p, ...patch } })
  const setPc = (patch: Partial<typeof pc>) => setForm({ ...form, podcast: { ...pc, ...patch } })
  const steps = ['Character', 'Personality & outlook', 'Podcast', 'Career settings']
  const valid = p.name.trim().length > 1 && pc.name.trim().length > 1 && p.interests.length > 0
  const begin = () => {
    const input: NewGameInput = { seed, difficulty: level, careerTargetId: targetId, playStyle: style ?? 'indepth', careerLimitYears: limit, player: { ...p, name: p.name.trim().slice(0, 40) }, podcast: { ...pc, name: pc.name.trim().slice(0, 60) }, contentPacks: pack?.check.pack ? [pack.check.pack] : [], realPeople }
    start(input)
  }
  return (
    <div className="mx-auto max-w-4xl p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">New career</h1>
        <div className="flex gap-2">
          <Button onClick={() => { const s = Math.floor(Math.random() * 1e6); setSeedText(String(s)); setForm(randomPlayerInput(s)) }}>🎲 Randomize</Button>
          <Button onClick={() => setMenu('main')}>Cancel</Button>
        </div>
      </div>
      {style === null && <PromoBanner id="start" className="mb-4" />}
      {style === null && <StyleChoice onPick={(st) => { setStyle(st); setFull(st === 'indepth') }} />}
      {style === 'quick' && !full && (
        <Card>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Your name"><input className={inputCls} value={p.name} maxLength={40} onChange={(e) => setP({ name: e.target.value })} /></Field>
            <Field label="Show name"><input className={inputCls} value={pc.name} maxLength={60} onChange={(e) => setPc({ name: e.target.value })} /></Field>
          </div>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Who were you before the mic?</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
            {BACKGROUNDS.map((b) => (
              <button key={b.id} onClick={() => setP({ backgroundId: b.id })} aria-pressed={b.id === p.backgroundId} title={b.description}
                className={cx('flex flex-col items-center gap-1 rounded-xl border p-2 text-center text-[11px]', b.id === p.backgroundId ? 'border-accent bg-panel2' : 'border-line hover:border-muted')}>
                <span aria-hidden className="text-2xl">{BG_ICON[b.id] ?? '🎙️'}</span>{b.name}
              </button>
            ))}
          </div>
          {bg && <div className="mt-2 flex flex-wrap gap-1">{bg.advantages.slice(0, 2).map((a) => <Pill key={a} tone="good">+ {a}</Pill>)}{bg.disadvantages.slice(0, 1).map((a) => <Pill key={a} tone="bad">− {a}</Pill>)}</div>}
          <h3 className="mb-2 mt-4 text-sm font-semibold">What do you love talking about? <span className="font-normal text-muted">(pick 1–5)</span></h3>
          <p className="mb-2 text-xs" aria-live="polite">Picked: {p.interests.length ? p.interests.map((id) => THEMES.find((t) => t.id === id)?.name ?? id).join(' · ') : <span className="text-bad">none yet</span>}</p>
          <div className="flex max-h-40 flex-wrap gap-1 overflow-auto">
            {THEMES.map((t) => { const on = p.interests.includes(t.id); return <button key={t.id} aria-pressed={on} onClick={() => setP({ interests: on ? p.interests.filter((x) => x !== t.id) : [...p.interests, t.id].slice(-5) })} className={cx('rounded-full border px-2 py-0.5 text-xs', on ? 'border-accent bg-accent text-on-accent' : 'border-line text-muted hover:text-ink')}>{t.name}</button> })}
          </div>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Who is your ultimate interview?</h3>
          <TargetPicker level={level} target={targetId} onChange={pickTarget} real={realPeople} />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2"><Button onClick={() => setStyle(null)}>Back</Button><Button variant="ghost" onClick={() => setFull(true)}>Customise everything…</Button></div>
            <Button variant="primary" disabled={!valid} onClick={begin}>🎙️ Launch the podcast</Button>
          </div>
          {!valid && <p className="mt-2 text-right text-xs text-bad">Give yourself and your show a name, and pick at least one interest.</p>}
        </Card>
      )}
      {style !== null && full && <>
      <ol className="mb-4 flex flex-wrap gap-2" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s}><button onClick={() => setStep(i)} className={cx('rounded-full px-3 py-1 text-xs', i === step ? 'bg-accent text-on-accent' : 'bg-panel2 text-muted')} aria-current={i === step ? 'step' : undefined}>{i + 1}. {s}</button></li>
        ))}
      </ol>
      {step === 0 && (
        <Card>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input className={inputCls} value={p.name} maxLength={40} onChange={(e) => setP({ name: e.target.value })} /></Field>
            <Field label="Age"><NumberInput min={18} max={80} value={p.age} onValue={(age) => setP({ age })} /></Field>
            <Field label="Gender"><input className={inputCls} value={p.gender} maxLength={30} onChange={(e) => setP({ gender: e.target.value })} /></Field>
            <Field label="Appearance"><select className={inputCls} value={p.appearance} onChange={(e) => setP({ appearance: e.target.value })}>{['Casual', 'Sharp-dressed', 'Rugged', 'Artsy', 'Sporty', 'Bookish'].map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Nationality"><input className={inputCls} value={p.nationality} maxLength={40} onChange={(e) => setP({ nationality: e.target.value })} /></Field>
            <Field label="Country"><input className={inputCls} value={p.country} maxLength={40} onChange={(e) => setP({ country: e.target.value })} /></Field>
            <Field label="City"><input className={inputCls} value={p.city} maxLength={40} onChange={(e) => setP({ city: e.target.value })} /></Field>
            <Field label="Education"><select className={inputCls} value={p.education} onChange={(e) => setP({ education: e.target.value })}>{['High school', 'Trade certificate', 'Bachelor’s degree', 'Master’s degree', 'PhD', 'Self-taught'].map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Family circumstances"><select className={inputCls} value={p.family} onChange={(e) => setP({ family: e.target.value })}>{['Single', 'Partnered', 'Married with kids', 'Single parent', 'Caring for a parent'].map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Personal ambition"><select className={inputCls} value={p.ambition} onChange={(e) => setP({ ambition: e.target.value })}>{['Fame', 'Truth', 'Wealth', 'Influence', 'Craft', 'Community'].map((x) => <option key={x}>{x}</option>)}</select></Field>
          </div>
          <h3 className="mb-2 mt-5 text-sm font-semibold">Background (employment history & finances)</h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {BACKGROUNDS.map((b) => (
              <button key={b.id} onClick={() => setP({ backgroundId: b.id })} aria-pressed={b.id === p.backgroundId}
                className={cx('rounded-lg border p-3 text-left text-sm', b.id === p.backgroundId ? 'border-accent bg-panel2' : 'border-line hover:border-muted')}>
                <div className="font-semibold">{b.name}</div>
                <div className="text-xs text-muted">${b.startingCash.toLocaleString()} savings{b.weeklyDayJobIncome ? ` · $${b.weeklyDayJobIncome}/wk job (${b.dayJobHours}h)` : ' · no job'}</div>
              </button>
            ))}
          </div>
          {bg && (
            <div className="mt-3 rounded-lg bg-panel2 p-3 text-sm">
              <p className="mb-2">{bg.description}</p>
              <div className="flex flex-wrap gap-1">{bg.advantages.map((a) => <Pill key={a} tone="good">+ {a}</Pill>)}{bg.disadvantages.map((a) => <Pill key={a} tone="bad">− {a}</Pill>)}</div>
              <p className="mt-2 text-xs text-muted">Starts with {bg.startingContacts} industry contact(s). Some of your past may resurface as you get famous.</p>
            </div>
          )}
        </Card>
      )}
      {step === 1 && (
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Personality</h3>
              {(['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'] as const).map((k) => (
                <Slider key={k} label={k[0].toUpperCase() + k.slice(1)} min={0} max={100} value={Math.round(p.personality[k] * 100)} onChange={(v) => setP({ personality: { ...p.personality, [k]: v / 100 } })} />
              ))}
              <Field label="Communication style">
                <select className={inputCls} value={p.communicationStyle} onChange={(e) => setP({ communicationStyle: e.target.value as typeof p.communicationStyle })}>
                  <option value="warm">Warm (emotional intelligence)</option><option value="analytical">Analytical (critical thinking)</option>
                  <option value="provocative">Provocative (debating)</option><option value="comedic">Comedic (humour)</option><option value="calm">Calm (listening)</option>
                </select>
              </Field>
            </div>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Political & social outlook <span className="font-normal text-muted">(private; your public identity will emerge from what you publish)</span></h3>
              {AXES_UI.map((a) => (
                <div key={a.key}>
                  <div className="flex justify-between text-[11px] text-muted"><span>{a.left}</span><span>{a.right}</span></div>
                  <input type="range" min={-100} max={100} value={Math.round(p.outlook[a.key] * 100)} aria-label={`${a.left} to ${a.right}`} className="w-full" onChange={(e) => setP({ outlook: { ...p.outlook, [a.key]: Number(e.target.value) / 100 } })} />
                </div>
              ))}
            </div>
          </div>
          <h3 className="mb-2 mt-5 text-sm font-semibold">Initial interests (pick up to 5)</h3>
          <div className="flex max-h-48 flex-wrap gap-1 overflow-auto">
            {THEMES.map((t) => {
              const on = p.interests.includes(t.id)
              return <button key={t.id} aria-pressed={on} onClick={() => setP({ interests: on ? p.interests.filter((x) => x !== t.id) : [...p.interests, t.id].slice(-5) })}
                className={cx('rounded-full border px-2 py-0.5 text-xs', on ? 'border-accent bg-accent text-on-accent' : 'border-line text-muted hover:text-ink')}>{t.name}</button>
            })}
          </div>
        </Card>
      )}
      {step === 2 && (
        <Card>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Podcast name"><input className={inputCls} value={pc.name} maxLength={60} onChange={(e) => setPc({ name: e.target.value })} /></Field>
            <div className="flex items-end gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl text-2xl font-black text-black" style={{ background: pc.logoColor }} aria-label="Logo preview">{pc.logoGlyph}</div>
              <Field label="Logo letter"><input className={inputCls} value={pc.logoGlyph} maxLength={2} onChange={(e) => setPc({ logoGlyph: e.target.value.toUpperCase() })} /></Field>
              <Field label="Brand colour"><input type="color" className="h-10 w-14 rounded" value={pc.logoColor} onChange={(e) => setPc({ logoColor: e.target.value })} /></Field>
            </div>
            <Field label="Description"><textarea className={inputCls} rows={2} maxLength={300} value={pc.description} onChange={(e) => setPc({ description: e.target.value })} /></Field>
            <Field label="Target audience"><input className={inputCls} value={pc.targetAudience} maxLength={80} onChange={(e) => setPc({ targetAudience: e.target.value })} /></Field>
            <Field label="Category"><select className={inputCls} value={pc.categoryId} onChange={(e) => setPc({ categoryId: e.target.value })}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Format"><select className={inputCls} value={pc.format} onChange={(e) => setPc({ format: e.target.value as typeof pc.format })}>{PODCAST_FORMATS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></Field>
            <Slider label="Episode length" min={15} max={240} step={15} value={pc.episodeMinutes} suffix=" min" onChange={(v) => setPc({ episodeMinutes: v })} />
            <Field label="Editorial philosophy"><select className={inputCls} value={pc.editorialPhilosophy} onChange={(e) => setPc({ editorialPhilosophy: e.target.value as typeof pc.editorialPhilosophy })}>
              <option value="neutral">Neutral & curious</option><option value="advocacy">Advocacy</option><option value="contrarian">Contrarian</option><option value="entertainment">Entertainment first</option><option value="investigative">Investigative</option></select></Field>
            <Field label="Interview style"><select className={inputCls} value={pc.interviewStyle} onChange={(e) => setPc({ interviewStyle: e.target.value as typeof pc.interviewStyle })}>
              <option value="friendly">Friendly</option><option value="balanced">Balanced</option><option value="hard-hitting">Hard-hitting</option></select></Field>
            <Field label="Content restrictions"><select className={inputCls} value={pc.contentRestrictions} onChange={(e) => setPc({ contentRestrictions: e.target.value as typeof pc.contentRestrictions })}>
              <option value="family">Family-friendly</option><option value="standard">Standard</option><option value="unrestricted">Unrestricted</option></select></Field>
          </div>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Distribution platforms (simulated equivalents)</h3>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((pl) => {
              const on = pc.platforms.includes(pl.id)
              return <button key={pl.id} aria-pressed={on} onClick={() => setPc({ platforms: on ? pc.platforms.filter((x) => x !== pl.id) : [...pc.platforms, pl.id] })}
                className={cx('rounded-lg border px-3 py-1.5 text-sm', on ? 'border-accent bg-panel2' : 'border-line text-muted')}>{pl.name}</button>
            })}
          </div>
        </Card>
      )}
      {step === 3 && (
        <Card>
          <h3 className="mb-2 text-sm font-semibold">Career level and ultimate interview</h3>
          <div className="mb-4"><TargetPicker level={level} target={targetId} onChange={pickTarget} real={realPeople} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Career time limit">
              <select className={inputCls} value={limit ?? 0} onChange={(e) => setLimit(Number(e.target.value) || null)}>
                <option value={10}>10 years</option><option value={20}>20 years (recommended)</option><option value={30}>30 years</option><option value={0}>No limit</option>
              </select>
            </Field>
            <Field label="World seed" hint="Same seed + same decisions = same career. Share seeds with friends."><input className={inputCls} value={seedText} maxLength={32} onChange={(e) => setSeedText(e.target.value)} /></Field>
            <Field label="Play style" hint="Quick hands money, schedule, sponsors and crises to your team. Switch any time in Settings.">
              <select className={inputCls} value={style ?? 'indepth'} onChange={(e) => setStyle(e.target.value as PlayStyle)}><option value="indepth">🧠 In-depth (full control)</option><option value="quick">⚡ Quick (core loop only)</option></select>
            </Field>
            <Field label="Guests" hint={REAL_PEOPLE_NOTICE}>
              <select className={inputCls} value={realPeople ? 'real' : 'fictional'} onChange={(e) => setRealPeople(e.target.value === 'real')} aria-label="Guest pool"><option value="real">🌍 Real people + fictional cast</option><option value="fictional">🎭 Fictional cast only</option></select>
            </Field>
            <Field label="Mode"><select className={inputCls} disabled value="career"><option value="career">Career (alternate-reality world)</option></select></Field>
          </div>
          <p className="mt-3 text-xs text-muted">Live-world and historical modes need licensed real-world data and are disabled in this build. See LICENSING.md.</p>
          <div className="mt-4 border-t border-line pt-3">
            <h3 className="text-sm font-semibold">Custom guest pack (optional)</h3>
            <p className="mt-1 text-xs text-muted">Add your own fictional guests from a local JSON file. Nothing is uploaded. Real people are only accepted under a license and are off in this build. See docs/CONTENT_PACKS.md.</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button onClick={() => packInput.current?.click()}>Choose pack file…</Button>
              {pack && <Button onClick={() => setPack(null)}>Remove</Button>}
              <input ref={packInput} type="file" accept="application/json,.json" className="hidden" aria-label="Custom guest pack file" onChange={(e) => { void loadPack(e.target.files?.[0]); e.target.value = '' }} />
            </div>
            {pack && (
              <div className="mt-2 text-xs" role="status">
                {pack.check.ok && pack.check.pack
                  ? <p className="text-good">“{pack.check.pack.name}” by {pack.check.pack.author}: {pack.check.accepted.length} guest{pack.check.accepted.length === 1 ? '' : 's'} will join this world.</p>
                  : <p className="text-bad">{pack.file} can’t be used:</p>}
                {pack.check.errors.slice(0, 6).map((e) => <p key={e} className="text-bad">• {e}</p>)}
                {pack.check.warnings.slice(0, 6).map((w) => <p key={w} className="text-muted">• {w}</p>)}
              </div>
            )}
          </div>
        </Card>
      )}
      <div className="mt-4 flex justify-between">
        <Button onClick={() => (step === 0 ? (style === 'quick' ? setFull(false) : setStyle(null)) : setStep(step - 1))}>Back</Button>
        {step < steps.length - 1 ? <Button variant="primary" onClick={() => setStep(step + 1)}>Next</Button> : <Button variant="primary" disabled={!valid} onClick={begin}>Launch the podcast</Button>}
      </div>
      {!valid && step === steps.length - 1 && <p className="mt-2 text-right text-xs text-bad">Give yourself and your show a name, and pick at least one interest.</p>}
      </>}
    </div>
  )
}
