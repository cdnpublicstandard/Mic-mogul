import { useMemo, useState } from 'react'
import { GuestFace } from '../art'
import { useGame } from '../../store/game'
import { Button, Card, Delta, Empty, Field, Modal, Pill, Stars, cx, fmt, inputCls, money, NumberInput } from '../components/kit'
import { inviteOdds, recommendedGuests } from '../../engine/systems/autopilot'
import { play } from '../sfx'
import { GUEST_ARCHETYPES } from '../../engine/content/guests'
import { guestById, themeName } from '../../engine/systems/util'
import { expectedFee, mutualConnections } from '../../engine/systems/booking'
import { travelCost } from '../../engine/systems/contracts'
import { TermsList, TopicBadge } from '../components/v2'
import { TIE_WINDOW, tiesOf } from '../../engine/systems/social'
import type { BookingResult, Guest, GameState } from '../../engine/types'
import { legendDisplay } from '../../engine/licensing'
import { PitchesCard } from '../components/market'
import { BiddingCard } from '../components/bidding'
import { GROUP_ICON, GROUP_LABEL, priorities } from '../../engine/systems/guestDecision'
import { GOAL_LABEL, NEGOTIATION_LABEL, STRATEGY_LABEL, personaTraits } from '../../engine/content/personas'
import { earlySupport, unavailableReason } from '../../engine/systems/guestLife'

const ARCH_LABEL: Record<string, string> = Object.fromEntries(GUEST_ARCHETYPES.map((a) => [a.id, a.label]))

export function leanLabel(v: number): string {
  return v < -0.45 ? 'strongly left' : v < -0.15 ? 'left-leaning' : v > 0.45 ? 'strongly right' : v > 0.15 ? 'right-leaning' : 'centrist'
}
function knownLevel(g: GameState, guest: Guest): number {
  const r = g.relationships[guest.id]
  return (g.researchBank[guest.id] ?? 0) + (r ? Math.max(0, r.trust) : 0) + guest.timesOnPlayerShow * 40
}

const ODDS: Record<ReturnType<typeof inviteOdds>, { label: string; cls: string }> = {
  likely: { label: '🟢 Likely yes', cls: 'text-good' }, maybe: { label: '🟡 Maybe', cls: 'text-warn' }, longShot: { label: '🔴 Long shot', cls: 'text-bad' },
}

/** Visual guest card. In Quick mode the button invites with sensible defaults in one tap. */
function GuestCard({ guest, quick, result, onInvite }: { guest: Guest; quick: boolean; result?: { ok: boolean; text: string }; onInvite: () => void }) {
  const { game, selectGuest } = useGame()
  const g = game!
  const booked = g.bookings.some((b) => b.guestId === guest.id && b.status === 'scheduled')
  const odds = ODDS[inviteOdds(g, guest)]
  const r = g.relationships[guest.id]
  return (
    <div className="flex flex-col rounded-xl border border-line bg-panel p-3">
      <div className="flex items-center gap-3">
        <GuestFace g={g} guest={guest} size={52} />
        <div className="min-w-0">
          <div className="truncate font-semibold">{guest.name}{guest.isLegendCircle && <span title={`Knows ${legendDisplay(g.config.realPersonContent).name}`}> 🏆</span>}</div>
          <div className="truncate text-xs text-muted">{guest.title}</div>
          <div className="text-xs"><Stars value={guest.fame} label="Fame" />{r && r.trust > 10 ? <span className="ml-1 text-good" title="You get on well">🤝</span> : null}</div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">{guest.interests.slice(0, 2).map((t) => <span key={t} className={cx('rounded-full px-2 py-0.5 text-[11px]', g.player.interests.includes(t) ? 'bg-accent/20 text-ink' : 'bg-panel2 text-muted')}>{themeName(t)}</span>)}</div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
        {booked ? <Pill tone="good">✓ Booked</Pill> : <span className={cx('text-xs font-semibold', odds.cls)}>{odds.label}</span>}
        {!booked && (quick
          ? <Button size="sm" variant="primary" disabled={!!result} onClick={onInvite}>Invite</Button>
          : <Button size="sm" onClick={() => selectGuest(guest.id)}>View</Button>)}
      </div>
      {result && <p role="status" className={cx('mt-1 text-xs', result.ok ? 'text-good' : 'text-muted')}>{result.text}</p>}
    </div>
  )
}

function useQuickInvite() {
  const { dispatch } = useGame()
  const [results, setResults] = useState<Record<string, { ok: boolean; text: string }>>({})
  const invite = (guestId: string) => {
    const r = dispatch({ type: 'quickInvite', guestId })
    const text = r.message ?? (r.ok ? 'Booked!' : 'No luck this time.')
    setResults((x) => ({ ...x, [guestId]: { ok: r.ok, text } }))
    if (r.ok) play('cash')
  }
  return { results, invite }
}

export function Guests() {
  const { game } = useGame()
  return game!.config.playStyle === 'quick' ? <QuickGuests /> : <DetailedGuests />
}

function QuickGuests() {
  const { game } = useGame()
  const g = game!
  const { results, invite } = useQuickInvite()
  const { selectedGuestId } = useGame()
  const [q, setQ] = useState(() => (selectedGuestId ? guestById(g, selectedGuestId)?.name ?? '' : ''))
  const [page, setPage] = useState(0)
  const recommended = useMemo(() => recommendedGuests(g, 6), [g.week]) // eslint-disable-line react-hooks/exhaustive-deps
  const needle = q.trim().toLowerCase()
  const found = needle ? g.guests.filter((x) => x.id !== g.endgame.legendGuestId && (x.name.toLowerCase().includes(needle) || x.title.toLowerCase().includes(needle) || x.interests.some((t) => themeName(t).toLowerCase().includes(needle)))).sort((a, b) => a.fame - b.fame) : []
  const per = 12
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Guests</h1>
      <p className="text-sm text-muted">Tap <b>Invite</b>: topics and fee are picked for you. 🏆 marks people who know {legendDisplay(g.config.realPersonContent).name}; befriending them opens doors.</p>
      <BiddingCard />
      <PitchesCard />
      <Card title="⭐ Good fits right now">
        {recommended.length === 0 ? <Empty>You have asked everyone within reach recently. Grow your audience, or try again in a few weeks.</Empty> : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{recommended.map((x) => <GuestCard key={x.id} guest={x} quick result={results[x.id]} onInvite={() => invite(x.id)} />)}</div>
        )}
      </Card>
      <Card title="🔎 Find someone">
        <input className={cx(inputCls, 'mb-3 w-full')} placeholder="Name, job or topic" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} aria-label="Search guests" />
        {needle && (found.length === 0 ? <Empty>Nobody matches.</Empty> : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{found.slice(page * per, page * per + per).map((x) => <GuestCard key={x.id} guest={x} quick result={results[x.id]} onInvite={() => invite(x.id)} />)}</div>
            {found.length > per && <div className="mt-3 flex items-center justify-between text-sm"><Button size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-muted">{page + 1} / {Math.ceil(found.length / per)}</span><Button size="sm" disabled={(page + 1) * per >= found.length} onClick={() => setPage(page + 1)}>Next</Button></div>}
          </>
        ))}
      </Card>
    </div>
  )
}

function DetailedGuests() {
  const { game, selectedGuestId, selectGuest } = useGame()
  const g = game!
  const recommended = useMemo(() => recommendedGuests(g, 4), [g.week]) // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [sort, setSort] = useState<'fame' | 'name' | 'relationship' | 'expertise'>('fame')
  const [onlyKnown, setOnlyKnown] = useState(false)
  const [maxFame, setMaxFame] = useState(100)
  const legend = legendDisplay(g.config.realPersonContent)
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return g.guests
      .filter((x) => x.id !== g.endgame.legendGuestId)
      .filter((x) => !cat || x.category === cat)
      .filter((x) => x.fame <= maxFame)
      .filter((x) => !onlyKnown || (g.relationships[x.id]?.trust ?? 0) > 0)
      .filter((x) => !needle || x.name.toLowerCase().includes(needle) || x.title.toLowerCase().includes(needle) || x.interests.some((t) => themeName(t).toLowerCase().includes(needle)))
      .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'relationship' ? (g.relationships[b.id]?.trust ?? 0) - (g.relationships[a.id]?.trust ?? 0) : sort === 'expertise' ? b.expertise - a.expertise : b.fame - a.fame)
  }, [g, q, cat, sort, onlyKnown, maxFame])
  const [page, setPage] = useState(0)
  const per = 40
  const selected = selectedGuestId ? guestById(g, selectedGuestId) : null
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Guest directory <span className="text-base font-normal text-muted">({g.guests.length - 1} fictional people)</span></h1>
      <BiddingCard />
      <PitchesCard />
      <Card>
        <div className="grid gap-2 sm:grid-cols-5">
          <Field label="Search"><input className={inputCls} placeholder="Name, title or topic" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} /></Field>
          <Field label="Category"><select className={inputCls} value={cat} onChange={(e) => { setCat(e.target.value); setPage(0) }}><option value="">All</option>{GUEST_ARCHETYPES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></Field>
          <Field label="Sort by"><select className={inputCls} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="fame">Fame</option><option value="name">Name</option><option value="relationship">Relationship</option><option value="expertise">Expertise</option></select></Field>
          <Field label={`Max fame: ${maxFame}`}><input type="range" min={5} max={100} value={maxFame} onChange={(e) => { setMaxFame(Number(e.target.value)); setPage(0) }} /></Field>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={onlyKnown} onChange={(e) => setOnlyKnown(e.target.checked)} /> People I know</label>
        </div>
      </Card>
      {recommended.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">⭐ Good fits right now</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{recommended.map((x) => <GuestCard key={x.id} guest={x} quick={false} onInvite={() => selectGuest(x.id)} />)}</div>
        </div>
      )}
      <p className="text-xs text-muted">{legend.name} is not in the directory: approach them through the objective screen once you have earned it.</p>
      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <Card title={`${list.length} results`}>
          {list.length === 0 ? <Empty>No guests match. Try widening the filters.</Empty> : (
            <>
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-muted"><th className="py-1">Name</th><th>Role</th><th className="text-right">Fame</th><th className="text-right">Relationship</th><th></th></tr></thead>
                  <tbody>
                    {list.slice(page * per, page * per + per).map((x) => {
                      const r = g.relationships[x.id]
                      const booked = g.bookings.some((b) => b.guestId === x.id && b.status === 'scheduled')
                      return (
                        <tr key={x.id} className={cx('border-t border-line', selectedGuestId === x.id && 'bg-panel2')}>
                          <td className="py-1.5"><button className="flex items-center gap-2 text-left font-medium hover:text-accent" onClick={() => selectGuest(x.id)}><span aria-hidden><GuestFace g={g} guest={x} size={28} /></span>{x.name}</button>{x.timesOnPlayerShow > 0 && <span className="ml-1 text-xs text-good">★{x.timesOnPlayerShow}</span>}</td>
                          <td className="text-muted">{x.title}</td>
                          <td className="text-right tabular-nums">{x.fame}</td>
                          <td className="text-right tabular-nums">{r ? <Delta v={Math.round(r.trust)} /> : <span className="text-muted">—</span>}</td>
                          <td className="text-right">{booked ? <Pill tone="good">booked</Pill> : <Button size="sm" onClick={() => selectGuest(x.id)}>View</Button>}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <Button size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
                <span className="text-muted">Page {page + 1} of {Math.max(1, Math.ceil(list.length / per))}</span>
                <Button size="sm" disabled={(page + 1) * per >= list.length} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </>
          )}
        </Card>
        <div>{selected ? <GuestProfile guest={selected} /> : <Card><Empty>Select a guest to see their profile and invite them.</Empty></Card>}</div>
      </div>
    </div>
  )
}

export function GuestProfile({ guest }: { guest: Guest }) {
  const { game, selectGuest } = useGame()
  const g = game!
  const r = g.relationships[guest.id]
  const known = knownLevel(g, guest)
  const mutual = mutualConnections(g, guest)
  const publicTies = tiesOf(g, guest.id).filter((x) => x.tie.public).sort((a, b) => b.tie.strength - a.tie.strength).slice(0, 8)
  const [inviting, setInviting] = useState(false)
  return (
    <Card title={ARCH_LABEL[guest.category]}>
      <div className="flex items-center gap-3"><GuestFace g={g} guest={guest} size={64} /><div><h2 className="text-xl font-bold">{guest.name}</h2>
      <p className="text-sm text-muted">{guest.title}</p></div></div>
      <p className="mt-2 text-sm">{guest.bio}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded bg-panel2 p-2"><div className="text-muted">Fame</div><div className="text-base font-semibold">{guest.fame}</div></div>
        <div className="rounded bg-panel2 p-2"><div className="text-muted">Expertise</div><div className="text-base font-semibold">{known > 20 ? guest.expertise : '?'}</div></div>
        <div className="rounded bg-panel2 p-2"><div className="text-muted">Charisma</div><div className="text-base font-semibold">{known > 20 ? guest.charisma : '?'}</div></div>
        <div className="rounded bg-panel2 p-2"><div className="text-muted">Controversy</div><div className="text-base font-semibold">{guest.controversy > 60 ? 'High' : guest.controversy > 35 ? 'Some' : 'Low'}</div></div>
        <div className="rounded bg-panel2 p-2"><div className="text-muted">Public lean</div><div className="font-semibold">{leanLabel(guest.politics.economic * 0.5 + guest.politics.social * 0.5)}</div></div>
        <div className="rounded bg-panel2 p-2"><div className="text-muted">Usual fee</div><div className="font-semibold">{guest.appearanceCost ? money(guest.appearanceCost) : 'None'}</div></div>
      </div>
      <div className="mt-3 text-sm"><span className="text-muted">Talks about:</span> {guest.interests.map((t) => <Pill key={t}>{themeName(t)}</Pill>)}</div>
      {known > 40 && guest.sensitiveTopics.length > 0 && <div className="mt-1 text-sm"><span className="text-muted">Avoids:</span> {guest.sensitiveTopics.map((t) => <Pill key={t} tone="bad">{themeName(t)}</Pill>)}</div>}
      {known > 60 && <div className="mt-1 text-xs text-muted">Your research suggests they {guest.debateAppetite > 0.6 ? 'enjoy a sparring match' : guest.prefersFriendly > 0.6 ? 'prefer a warm, friendly conversation' : 'like a balanced conversation'}.</div>}
      {guest.agentId && <p className="mt-1 text-xs text-muted">Represented by an agent.</p>}
      {unavailableReason(g, guest) && <p role="status" className="mt-2 rounded bg-panel2 p-2 text-sm text-warn"><span aria-hidden>⏸️ </span>{unavailableReason(g, guest)}</p>}
      {guest.persona && (
        <div className="mt-3">
          <h3 className="mb-1 text-sm font-semibold">Personality</h3>
          {known > 25 ? (
            <div className="flex flex-wrap gap-1 text-xs">
              <Pill>Now: {guest.persona.career}</Pill>
              <Pill tone="info">{GOAL_LABEL[guest.persona.goal].replace(/^./, (c) => c.toUpperCase())}</Pill>
              <Pill>{STRATEGY_LABEL[guest.persona.mediaStrategy]}</Pill>
              {known > 45 && <Pill>{NEGOTIATION_LABEL[guest.persona.negotiation]}</Pill>}
              {known > 45 && personaTraits(guest.persona).map((t) => <Pill key={t}>{t}</Pill>)}
            </div>
          ) : <p className="text-xs text-muted">Research them or have them on to learn what they are like.</p>}
          {known > 35 && <Priorities guest={guest} />}
          {earlySupport(guest) >= 15 && <p className="mt-1 text-xs text-good">You had them on before they were famous. They remember.</p>}
          {guest.persona.history.length > 0 && (
            <>
              <h3 className="mb-1 mt-3 text-sm font-semibold">In the news</h3>
              <ul className="max-h-28 space-y-0.5 overflow-auto text-xs text-muted">{[...guest.persona.history].reverse().slice(0, 10).map((h, i) => <li key={i}>wk {h.week % 52 + 1}, yr {Math.floor(h.week / 52) + 1}: {h.text}</li>)}</ul>
            </>
          )}
        </div>
      )}
      <h3 className="mb-1 mt-4 text-sm font-semibold">Your relationship</h3>
      {r ? (
        <div className="text-sm">
          <div className="flex gap-3"><span>Trust <Delta v={Math.round(r.trust)} /></span><span>Respect <Delta v={Math.round(r.respect)} /></span><span>Friendship <Delta v={Math.round(r.friendship)} /></span></div>
          <ul className="mt-1 max-h-28 overflow-auto text-xs text-muted">{[...r.memories].reverse().map((m, i) => <li key={i}>wk {m.week % 52 + 1}: {m.text}</li>)}</ul>
        </div>
      ) : <p className="text-sm text-muted">You have never interacted.</p>}
      {mutual.length > 0 && <p className="mt-2 text-sm">Mutual connections: {mutual.map((m) => <button key={m.id} className="mr-1 underline" onClick={() => selectGuest(m.id)}>{m.name}</button>)}</p>}
      <h3 className="mb-1 mt-3 text-sm font-semibold">Known associates</h3>
      <div className="flex flex-wrap gap-1 text-xs">{guest.connections.slice(0, 10).map((id) => { const c = guestById(g, id); if (!c) return null; return id === g.endgame.legendGuestId ? <Pill key={id} tone="warn">Knows {legendDisplay(g.config.realPersonContent).name}</Pill> : <button key={id} className="rounded border border-line px-1.5 py-0.5 hover:border-accent" onClick={() => selectGuest(id)}>{c.name}</button> })}</div>
      {publicTies.length > 0 && (
        <>
          <h3 className="mb-1 mt-3 text-sm font-semibold">Public allies and rivals</h3>
          <ul className="space-y-1 text-xs">{publicTies.map(({ other, tie }) => (
            <li key={other.id} className="flex flex-wrap items-center gap-1">
              <Pill tone={tie.kind === 'feud' ? 'bad' : 'good'}>{tie.kind === 'feud' ? 'Rival' : 'Ally'}</Pill>
              <button className="underline" onClick={() => selectGuest(other.id)}>{other.name}</button>
              <span className="text-muted">· {tie.cause}</span>
            </li>
          ))}</ul>
          <p className="mt-1 text-[11px] text-muted">Hosting someone affects how their allies and rivals see you for about {TIE_WINDOW} weeks. Some ties are private.</p>
        </>
      )}
      <div className="mt-4"><Button variant="primary" onClick={() => setInviting(true)} disabled={g.bookings.some((b) => b.guestId === guest.id && b.status === 'scheduled')}>Invite to the show</Button></div>
      {inviting && <InviteModal guest={guest} onClose={() => setInviting(false)} />}
    </Card>
  )
}

function InviteModal({ guest, onClose }: { guest: Guest; onClose: () => void }) {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const [themes, setThemes] = useState<string[]>(guest.interests.slice(0, 1))
  const [fee, setFee] = useState(guest.appearanceCost)
  const [weeksOut, setWeeksOut] = useState(2)
  const [sweet, setSweet] = useState<{ editApproval?: boolean; travel?: boolean; exclusive?: boolean }>({})
  const [result, setResult] = useState<BookingResult | null>(null)
  const pool = Array.from(new Set([...guest.interests, ...g.player.interests]))
  const input = { guestId: guest.id, themes, fee, weeksOut, sweeteners: sweet }
  const want = expectedFee(g, guest)
  const send = () => {
    const r = dispatch({ type: 'invite', input })
    setResult((r.data as BookingResult) ?? null)
    if (r.ok && (r.data as BookingResult)?.outcome === 'accepted') toast(r.message ?? 'Booked!', 'good')
  }
  return (
    <Modal open onClose={onClose} title={`Invite ${guest.name}`}>
      {!result ? (
        <div className="space-y-3">
          <div>
            <div className="mb-1 text-xs text-muted">Proposed topics (up to 3)</div>
            <div className="flex flex-wrap gap-1">{pool.map((t) => { const on = themes.includes(t); return <button key={t} aria-pressed={on} onClick={() => setThemes(on ? themes.filter((x) => x !== t) : [...themes, t].slice(-3))} className={cx('rounded-full border px-2 py-0.5 text-xs', on ? 'border-accent bg-accent text-on-accent' : 'border-line text-muted')}>{themeName(t)}<TopicBadge g={g} themeId={t} /></button> })}</div>
          </div>
          <fieldset className="space-y-1 text-sm">
            <legend className="mb-1 text-xs text-muted">Offer something (optional)</legend>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!sweet.editApproval} onChange={(e) => setSweet({ ...sweet, editApproval: e.target.checked })} /> Edit approval <span className="text-xs text-muted">(no sensational headline)</span></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!sweet.travel} onChange={(e) => setSweet({ ...sweet, travel: e.target.checked })} /> Come to them <span className="text-xs text-muted">(you pay about {money(travelCost(guest))} travel)</span></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!sweet.exclusive} onChange={(e) => setSweet({ ...sweet, exclusive: e.target.checked })} /> Ask for an exclusive <span className="text-xs text-muted">(harder yes; they skip rival shows; more buzz)</span></label>
          </fieldset>
          <Field label="Appearance fee / honorarium ($)" hint={want ? `They expect about ${money(want)} right now${want > guest.appearanceCost ? ' (more than usual: their field is in the news)' : ''}.` : 'Most guests appear for free.'}><NumberInput min={0} max={1_000_000} value={fee} onValue={setFee} /></Field>
          <Field label="Preferred recording week"><select className={inputCls} value={weeksOut} onChange={(e) => setWeeksOut(Number(e.target.value))}>{[1, 2, 3, 4, 6, 8].map((w) => <option key={w} value={w}>In {w} week{w > 1 ? 's' : ''}</option>)}</select></Field>
          {fee > g.finance.cash && <p className="text-sm text-bad">You can’t currently afford that fee.</p>}
          <p className="text-xs text-muted">Repeatedly inviting the same person, or blasting invitations to everyone, hurts your chances.</p>
          <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!themes.length || fee > g.finance.cash} onClick={send}>Send invitation</Button></div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className={cx('text-sm font-semibold', result.outcome === 'accepted' ? 'text-good' : result.outcome === 'declined' ? 'text-bad' : 'text-warn')}>{result.message}</p>
          <div className="rounded-lg bg-panel2 p-3 text-sm">
            <div className="mb-1 text-xs font-semibold text-muted">Why (visible factors)</div>
            <ul className="space-y-0.5">
              {result.factors.filter((f) => f.visible && f.impact !== 0).sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact)).map((f, i) => <li key={i} className="flex justify-between gap-2"><span>{f.label}</span><span className={f.impact > 0 ? 'text-good' : 'text-bad'}>{f.impact > 0 ? '▲' : '▼'}{Math.abs(f.impact) >= 15 ? '▲'.repeat(0) : ''} {Math.abs(f.impact) >= 15 ? 'major' : Math.abs(f.impact) >= 6 ? 'moderate' : 'minor'}</span></li>)}
              {result.factors.some((f) => !f.visible) && <li className="text-xs text-muted">…plus factors you can’t see (their private preferences and schedule).</li>}
            </ul>
          </div>
          {result.outcome === 'accepted' && (() => { const b = [...g.bookings].reverse().find((x) => x.guestId === guest.id && x.status === 'scheduled'); return b ? <div className="rounded-lg border border-line p-2"><div className="mb-1 text-xs font-semibold text-muted">Their terms</div><TermsList terms={b.terms} week={g.week} /></div> : null })()}
          {result.referralGuestId && <p className="text-sm">Referral: <span className="font-semibold">{guestById(g, result.referralGuestId)?.name}</span></p>}
          <div className="flex justify-end gap-2">
            {result.outcome === 'counter' && <Button variant="primary" disabled={(result.counterFee ?? 0) > g.finance.cash} onClick={() => { const r = dispatch({ type: 'acceptCounter', input, result }); toast(r.message ?? '', r.ok ? 'good' : 'bad'); onClose() }}>Accept their terms{result.counterFee ? ` (${money(result.counterFee)})` : ''}</Button>}
            <Button onClick={onClose}>Close</Button>
          </div>
          <p className="text-xs text-muted">Booking odds shown qualitatively. Exact numbers stay hidden: you learn people by working with them. ({fmt(g.audience.totalListeners)} listeners right now.)</p>
        </div>
      )}
    </Modal>
  )
}

/** What this guest weighs most and least when deciding on an invitation. */
function Priorities({ guest }: { guest: Guest }) {
  const p = priorities(guest)
  if (!p.most.length && !p.least.length) return null
  return (
    <div className="mt-2 text-xs" aria-label="What matters to them">
      {p.most.length > 0 && <p><span className="text-muted">Cares most about:</span> {p.most.map((k) => <Pill key={k} tone="good"><span aria-hidden>{GROUP_ICON[k]} </span>{GROUP_LABEL[k]}</Pill>)}</p>}
      {p.least.length > 0 && <p className="mt-1"><span className="text-muted">Cares less about:</span> {p.least.map((k) => <Pill key={k}><span aria-hidden>{GROUP_ICON[k]} </span>{GROUP_LABEL[k]}</Pill>)}</p>}
    </div>
  )
}
