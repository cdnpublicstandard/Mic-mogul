import { useState } from 'react'
import { useGame } from '../../store/game'
import type { Booking, Delegation, GameState, VentureId } from '../../engine/types'
import { Button, Card, Confirm, Empty, HBar, Modal, Pill, Stat, cx, money } from './kit'
import { STAGES, careerStage } from '../../engine/systems/stages'
import { VENTURES } from '../../engine/content/ventures'
import { canStartVenture, upgradeCost, ventureHoursNeeded, ventureValue } from '../../engine/systems/ventures'
import { buyBackCost, investorOffer, refinanceRate, TAX_BRACKETS } from '../../engine/systems/finance'
import { DELEGATION_STAGE, NO_DELEGATION, delegationAllowed } from '../../engine/systems/autopilot'
import { PANEL_STAGE, coGuestCandidates, coGuestFee } from '../../engine/systems/industryEvents'
import { panelBalance } from '../../engine/systems/interview'
import { guestById } from '../../engine/systems/util'

type Say = (r: { ok: boolean; message?: string | null }, okText?: string) => void
function useSay(): Say {
  const { toast } = useGame()
  return (r, okText = 'Done.') => toast(r.ok ? okText : r.message ?? 'Not possible.', r.ok ? 'good' : 'bad')
}

// ---------- career stages ----------

export function StageBadge({ g }: { g: GameState }) {
  const i = careerStage(g)
  const st = STAGES[i]
  const next = STAGES[i + 1]
  return (
    <span className="hidden rounded-full border border-line bg-panel2 px-2 py-0.5 text-[11px] md:inline" title={next ? `Next stage: ${next.name} at ${next.min.toLocaleString('en-US')} listeners` : 'The top stage'}>
      <span aria-hidden>{st.icon} </span>{st.name}
    </span>
  )
}

/** Shown once when the show reaches a new stage (spec §25). */
export function StageCelebration() {
  const { game, dispatch } = useGame()
  const c = game?.career?.celebrate
  if (c === null || c === undefined || !game || game.activeInterview) return null
  const st = STAGES[c]
  return (
    <Modal open onClose={() => dispatch({ type: 'ackStage' })} title={`${st.icon} New career stage: ${st.name}`}>
      <p className="text-sm">{game.podcast.name} has passed {st.min.toLocaleString('en-US')} listeners. The industry has noticed.</p>
      <div className="mt-3 text-xs font-semibold uppercase text-muted">Now open to you</div>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{st.unlocks.map((u) => <li key={u}>{u}</li>)}</ul>
      <ol className="mt-4 flex flex-wrap gap-1" aria-label="Career stages">
        {STAGES.map((s, k) => <li key={s.id} className={cx('rounded-full px-2 py-0.5 text-[11px]', k <= c ? 'bg-accent/30' : 'bg-panel2 text-muted')}>{s.icon} {s.name}</li>)}
      </ol>
      <div className="mt-4 text-right"><Button variant="primary" onClick={() => dispatch({ type: 'ackStage' })}>Onward</Button></div>
    </Modal>
  )
}

export function StageLadderCard({ g }: { g: GameState }) {
  const i = careerStage(g)
  return (
    <Card title="Career stage">
      <ol className="space-y-1.5" aria-label="Career stages">
        {STAGES.map((s, k) => (
          <li key={s.id} className={cx('rounded-lg p-2 text-sm', k === i ? 'border border-accent bg-panel2' : k < i ? 'bg-panel2/60' : 'text-muted')}>
            <div className="flex items-center justify-between gap-2"><span><span aria-hidden>{s.icon} </span><b>{s.name}</b></span><span className="text-xs">{k <= i ? (g.career.reached[k] ? `reached week ${(g.career.reached[k] ?? 0) + 1}` : 'reached') : `${s.min.toLocaleString('en-US')} listeners`}</span></div>
            {k >= i && <div className="mt-0.5 text-xs text-muted">{s.unlocks.join(' · ')}</div>}
          </li>
        ))}
      </ol>
    </Card>
  )
}

// ---------- business ventures ----------

export function VenturesCard({ g }: { g: GameState }) {
  const { dispatch } = useGame()
  const say = useSay()
  const [selling, setSelling] = useState<VentureId | null>(null)
  const need = ventureHoursNeeded(g)
  const producers = g.business.staff.filter((e) => e.role === 'producer').length
  return (
    <Card title="🏗️ Business ventures">
      <p className="mb-2 text-xs text-muted">Grow beyond the show. Each venture costs money up front and every week, needs business hours (or a producer) to stay healthy, and gives one lasting effect. Figures are gameplay values, not real business data.</p>
      {g.ventures.length > 0 && <p className="mb-2 text-xs">Running them needs <b>{need} business hours</b> a week; you plan {g.timePlan.business}{producers ? ` plus ${producers} producer${producers > 1 ? 's' : ''}` : ''}.</p>}
      <ul className="space-y-2">
        {VENTURES.map((d) => {
          const v = g.ventures.find((x) => x.id === d.id)
          const why = canStartVenture(g, d.id)
          const locked = careerStage(g) < d.stage
          const up = v ? upgradeCost(v) : null
          return (
            <li key={d.id} className={cx('rounded-lg bg-panel2 p-2 text-sm', locked && 'border border-dashed border-line')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span><span aria-hidden className="text-lg">{d.icon} </span><b>{d.name}</b>{v && <Pill tone="info">level {v.level}</Pill>}</span>
                {!v ? (
                  <Button size="sm" variant={why ? 'subtle' : 'primary'} disabled={!!why} title={why ?? undefined} onClick={() => say(dispatch({ type: 'startVenture', id: d.id }), `${d.name} launched.`)}>{locked ? `🔒 ${STAGES[d.stage].name}` : `Start (${money(d.buyIn)})`}</Button>
                ) : (
                  <span className="flex flex-wrap gap-1">
                    {up !== null && <Button size="sm" onClick={() => say(dispatch({ type: 'upgradeVenture', id: d.id }), 'Expanded.')}>Expand ({money(up)})</Button>}
                    <Button size="sm" variant="danger" onClick={() => setSelling(d.id)}>Sell</Button>
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-muted">{d.description} <b className="text-ink">Effect:</b> {d.effect}</div>
              {v ? (
                <div className="mt-1 grid gap-1 sm:grid-cols-2">
                  <HBar label="Health" value={v.health} max={100} tone={v.health >= 60 ? 'good' : v.health >= 30 ? 'accent' : 'bad'} text={`${Math.round(v.health)}/100`} />
                  <div className="text-xs">Last week <span className={v.lastProfit >= 0 ? 'text-good' : 'text-bad'}>{v.lastProfit >= 0 ? '+' : '−'}{money(Math.abs(v.lastProfit))}</span> · total {v.totalProfit >= 0 ? '+' : '−'}{money(Math.abs(v.totalProfit))} · worth about {money(ventureValue(v))}</div>
                </div>
              ) : <div className="mt-0.5 text-[11px] text-muted">Running cost {money(d.weeklyCost)}/wk · needs {d.hours} business hr/wk{d.risk ? ` · risk ${Math.round(d.risk * 100)}% a week of a bad stretch` : ''}</div>}
            </li>
          )
        })}
      </ul>
      <Confirm open={!!selling} title="Sell this venture?" body={selling ? <>A buyer offers about <b>{money(ventureValue(g.ventures.find((x) => x.id === selling)!))}</b>, based on recent profit, what you put in and how healthy it is.</> : null} confirmLabel="Sell it" danger onClose={() => setSelling(null)} onConfirm={() => { if (selling) say(dispatch({ type: 'sellVenture', id: selling }), 'Sold.'); setSelling(null) }} />
    </Card>
  )
}

export function InvestorsCard({ g }: { g: GameState }) {
  const { dispatch } = useGame()
  const say = useSay()
  const f = g.finance
  const share = f.investorShare ?? 0
  const rate = refinanceRate(g)
  const canRefi = f.debt >= 1000 && g.week - (f.lastRefinanceWeek ?? -999) >= 52 && rate < f.loanRate - 0.005
  return (
    <Card title="🏦 Investors, refinancing and tax">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Investors own" value={`${Math.round(share * 100)}%`} tip="Share of after-tax show profit paid to investors each week" />
        <Stat label="Raised so far" value={money(f.investorRaised ?? 0)} />
        <Stat label="Tax paid" value={money(f.taxPaid ?? 0)} />
        <Stat label="Living costs" value={`${money(f.livingCost)}/wk`} tip="Grows slowly as you get richer" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {[0.1, 0.2].map((p) => <Button key={p} size="sm" disabled={careerStage(g) < 3 || share + p > 0.49} title={careerStage(g) < 3 ? 'Investors only talk to major broadcasters (100,000 listeners) and up.' : undefined} onClick={() => say(dispatch({ type: 'raiseInvestment', pct: p }), 'Investment raised.')}>Sell {p * 100}% ({money(investorOffer(g, p))})</Button>)}
        {share > 0 && <Button size="sm" onClick={() => say(dispatch({ type: 'buyBackInvestors' }), 'Investors bought out.')}>Buy them out ({money(buyBackCost(g))})</Button>}
        <Button size="sm" disabled={!canRefi} title={f.debt < 1000 ? 'No debt worth refinancing.' : undefined} onClick={() => say(dispatch({ type: 'refinance' }), 'Refinanced.')}>Refinance debt at {(rate * 100).toFixed(1)}% (now {(f.loanRate * 100).toFixed(1)}%)</Button>
      </div>
      <p className="mt-2 text-xs text-muted">Simulated tax on weekly show profit: {TAX_BRACKETS.map((b, i) => `${Math.round(b.rate * 100)}% ${i === 0 ? 'up to' : b.upTo === Infinity ? 'above' : 'up to'} ${money(b.upTo === Infinity ? TAX_BRACKETS[i - 1].upTo : b.upTo)}`).join(', ')}. Investors take their share after tax and can be bought back later. Refinancing is allowed once a year for a 2% fee. These are game rules, not real tax advice.</p>
    </Card>
  )
}

// ---------- delegation ----------

const DELEGATION_LABEL: Record<keyof Delegation, { label: string; hint: string }> = {
  routineEpisodes: { label: 'Routine episodes', hint: 'Your producer records and publishes one ordinary booked guest a week if you haven’t. Never the final interview, panels or debates.' },
  social: { label: 'Social media', hint: 'Your team posts, replies and runs polls in a balanced voice.' },
  sponsors: { label: 'Sponsor offers', hint: 'Accept offers that cost little listener trust; decline the rest.' },
  staff: { label: 'Team upkeep', hint: 'Raises for unhappy staff and answers to poaching attempts.' },
}

export function DelegationCard({ g }: { g: GameState }) {
  const { dispatch } = useGame()
  const d = g.config.delegation ?? NO_DELEGATION
  if (g.config.playStyle === 'quick') return <Card title="🤝 Delegation"><p className="text-sm text-muted">In Quick mode your team already handles all of this.</p></Card>
  return (
    <Card title="🤝 Delegation">
      <p className="mb-2 text-xs text-muted">Hand routine work to your team. They act at the start of each week you advance, using only what you can see. You can take any of it back at any time.</p>
      <ul className="space-y-2">
        {(Object.keys(DELEGATION_LABEL) as (keyof Delegation)[]).map((k) => {
          const ok = delegationAllowed(g, k)
          return (
            <li key={k} className="flex items-start gap-2 text-sm">
              <input id={`del-${k}`} type="checkbox" className="mt-1" checked={!!d[k] && ok} disabled={!ok} onChange={(e) => dispatch({ type: 'setDelegation', delegation: { ...d, [k]: e.target.checked } })} />
              <label htmlFor={`del-${k}`}><b>{DELEGATION_LABEL[k].label}</b>{!ok && <span className="text-xs text-muted"> (opens at {STAGES[DELEGATION_STAGE[k]].name.toLowerCase()})</span>}<span className="block text-xs text-muted">{DELEGATION_LABEL[k].hint}</span></label>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

// ---------- panels and debates ----------

/** Pick a second guest for a booked episode (stage 2+). */
export function CoGuestPicker({ g, b }: { g: GameState; b: Booking }) {
  const { dispatch } = useGame()
  const say = useSay()
  const [open, setOpen] = useState(false)
  if (b.isLegend) return null
  if (b.coGuestIds?.length) return <Pill tone="info">👥 with {b.coGuestIds.map((id) => guestById(g, id)?.name).join(', ')}{b.live ? ' · live' : ''}</Pill>
  if (careerStage(g) < PANEL_STAGE) return null
  const cands = coGuestCandidates(g, b)
  if (!cands.length) return null
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)} title="Turn this into a two-guest panel">👥 Add a guest</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add a second guest">
        <p className="mb-2 text-sm text-muted">Two guests make a livelier episode, but you have to share the floor fairly. Only guests who know your show can join. They charge {Math.round(0.6 * 100)}% of their usual fee.</p>
        <ul className="space-y-1">{cands.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg bg-panel2 p-2 text-sm">
            <span><b>{c.name}</b> <span className="text-xs text-muted">{c.title} · trust {Math.round(g.relationships[c.id]?.trust ?? 0)}</span></span>
            <Button size="sm" variant="primary" onClick={() => { say(dispatch({ type: 'addCoGuest', bookingId: b.id, guestId: c.id }), `${c.name} will join.`); setOpen(false) }}>Add ({money(coGuestFee(c))})</Button>
          </li>
        ))}</ul>
      </Modal>
    </>
  )
}

/** Controls for a two-guest panel or debate inside the interview screen. */
export function PanelControls({ g }: { g: GameState }) {
  const { dispatch } = useGame()
  const s = g.activeInterview
  const p = s?.panel
  if (!s || !p || p.guestIds.length < 2) return null
  const total = Math.max(1, p.airtime.reduce((a, b) => a + b, 0))
  const bal = panelBalance(p)
  return (
    <div role="region" aria-label="Panel" className="rounded-lg border border-accent/50 bg-panel2 p-2 text-sm">
      <div className="mb-1 flex flex-wrap items-center gap-2 font-semibold">👥 {p.live ? 'Live debate' : 'Panel'}{p.live && <Pill tone="warn">🔴 live audience</Pill>}<span className="text-xs font-normal text-muted">Balance {Math.round(bal * 100)}% · clashes {p.clashes} · moderated {p.moderations}</span></div>
      <div className="grid gap-1 sm:grid-cols-2">
        {p.guestIds.map((id, i) => {
          const gu = guestById(g, id)
          return (
            <button key={id} onClick={() => dispatch({ type: 'turn', action: { kind: 'address', index: i } })} aria-pressed={p.addressing === i} className={cx('rounded-lg border p-1.5 text-left', p.addressing === i ? 'border-accent' : 'border-line hover:border-accent/60')}>
              <div className="text-xs"><b>{p.addressing === i ? '🎤 ' : ''}{gu?.name}</b> <span className="text-muted">trust {Math.round(p.trusts[i])} · mood {Math.round(p.sats[i])}</span></div>
              <HBar label="Airtime" value={p.airtime[i]} max={total} tone={p.airtime[i] / total < 0.3 ? 'bad' : 'accent'} text={`${Math.round((p.airtime[i] / total) * 100)}%`} />
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'clash' } })} title="Let them argue it out. Gripping and clip-worthy, but it strains both guests and invites controversy if you never step in.">🔥 Let them clash</Button>
        <Button size="sm" onClick={() => dispatch({ type: 'turn', action: { kind: 'moderate' } })} title="Slow things down and give each side a turn. Builds trust and credibility.">⚖️ Moderate</Button>
      </div>
      <p className="mt-1 text-[11px] text-muted">Tap a guest to direct your next question to them (free). A guest left out grows restless; uneven airtime costs credibility. Featuring someone is not endorsing their views.</p>
    </div>
  )
}

// ---------- events and life ----------

const EVENT_ICON: Record<string, string> = { conference: '🎤', awards: '🏆', charity: '💝', debate: '⚔️', mediaOffer: '🏢' }

export function EventsCard({ g }: { g: GameState }) {
  const list = [...g.events].reverse().slice(0, 8)
  return (
    <Card title="📅 Industry events">
      {list.length === 0 ? <Empty>Invitations to conferences, awards, charity nights, debates and media deals arrive as your show grows. They show up as decisions.</Empty> : (
        <ul className="space-y-1 text-sm">{list.map((e) => (
          <li key={e.id} className="rounded-lg bg-panel2 p-2"><span aria-hidden>{EVENT_ICON[e.kind] ?? '📅'} </span><b>{e.title}</b> <Pill tone={e.stage === 'done' ? 'good' : e.stage === 'declined' || e.stage === 'expired' ? undefined : 'info'}>{e.stage}</Pill>{e.outcome && <span className="block text-xs text-muted">{e.outcome}</span>}</li>
        ))}</ul>
      )}
      <p className="mt-2 text-[11px] text-muted">All events, awards, companies and charities are fictional. Money raised for charity is simulated.</p>
    </Card>
  )
}

export function LifeStoryCard({ g }: { g: GameState }) {
  const done = [...g.life.done].reverse().slice(0, 8)
  return (
    <Card title="📖 Life story">
      {g.life.active.length === 0 && done.length === 0 ? <Empty>Life outside the show will throw up stories: family, health, friends, second chances. Your choices are remembered.</Empty> : (
        <>
          {g.life.active.length > 0 && <p className="mb-2 text-sm">{g.life.active.length} storyline{g.life.active.length > 1 ? 's are' : ' is'} still unfolding. Watch your decisions.</p>}
          <ul className="space-y-1 text-sm">{done.map((d, i) => <li key={i} className="rounded-lg bg-panel2 p-2">Week {d.week + 1}: <b>{d.id.replace(/-/g, ' ')}</b> <span className="text-muted">({d.outcome.replace(/-/g, ' ')})</span></li>)}</ul>
        </>
      )}
    </Card>
  )
}

