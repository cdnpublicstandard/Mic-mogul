import { EventsCard, StageLadderCard, VenturesCard } from '../components/empire'
import { useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Empty, Field, Meter, Pill, Stat, inputCls, money } from '../components/kit'
import { FOUND_NETWORK, MERCH_LEVELS, STAFF_ROLES, TOUR_MIN_LISTENERS, cohostEligible, maxStaff, networkValuation, signingCost } from '../../engine/systems/business'
import { guestById } from '../../engine/systems/util'

export function CompanyScreen() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const b = g.business
  const [netName, setNetName] = useState(`${g.podcast.name} Network`)
  const say = (r: { ok: boolean; message?: string | null }, okText = 'Done.') => toast(r.message ?? (r.ok ? okText : 'Not possible.'), r.ok ? 'good' : 'bad')
  const L = g.audience.totalListeners
  const cohostCands = g.guests.filter((x) => !cohostEligible(g, x.id)).sort((x, y) => (g.relationships[y.id]?.trust ?? 0) - (g.relationships[x.id]?.trust ?? 0)).slice(0, 6)
  const promoPeers = g.competitors.filter((c) => c.status === 'active' && !c.isLegendShow && c.listeners < Math.max(L, 1) * 4).sort((x, y) => Math.abs(Math.log((x.listeners + 1) / (L + 1))) - Math.abs(Math.log((y.listeners + 1) / (L + 1)))).slice(0, 6)
  const signable = g.competitors.filter((c) => c.status === 'active' && !c.isLegendShow && c.listeners <= L * 0.6 && !b.network.signedShows.includes(c.id)).sort((x, y) => y.listeners - x.listeners).slice(0, 6)
  const activePromos = b.partnerships.filter((p) => p.untilWeek > g.week)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Company</h1>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Staff" value={`${b.staff.length} / ${maxStaff(g)}`} />
        <Stat label="Weekly payroll" value={money(b.staff.reduce((s, e) => s + e.salary, 0))} />
        <Stat label="Network" value={b.network.kind === 'none' ? 'Independent' : b.network.name} />
        <Stat label="Network value" value={money(networkValuation(g))} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <VenturesCard g={g} />
        <div className="space-y-4"><StageLadderCard g={g} /><EventsCard g={g} /></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Your team">
          {b.staff.length === 0 ? <Empty>It’s just you. Hire help when the show can pay for it.</Empty> : (
            <ul className="space-y-2">{b.staff.map((e) => (
              <li key={e.id} className="rounded-lg bg-panel2 p-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2"><span><b>{e.name}</b> · {STAFF_ROLES[e.role].label}</span><span className="text-xs text-muted">{money(e.salary)}/wk</span></div>
                <div className="mt-1 grid grid-cols-2 gap-2"><Meter label="Skill" value={e.skill} /><Meter label="Morale" value={e.morale} /></div>
                <div className="mt-1 flex gap-2"><Button size="sm" onClick={() => say(dispatch({ type: 'raise', employeeId: e.id }), 'Raise given.')}>Give a 10% raise</Button><Button size="sm" variant="danger" onClick={() => say(dispatch({ type: 'fire', employeeId: e.id }), 'Let go.')}>Let go (2 weeks severance)</Button></div>
              </li>
            ))}</ul>
          )}
          <p className="mt-2 text-xs text-muted">Studio level {g.studioLevel} has room for {maxStaff(g)} staff. Overwork (more than 3 episodes a week), crises and missed pay lower morale; unhappy staff quit.</p>
        </Card>
        <Card title="Candidates">
          {b.candidates.length === 0 ? <Empty>No candidates right now. New ones appear every few weeks.</Empty> : (
            <ul className="space-y-2">{b.candidates.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-panel2 p-2 text-sm">
                <div><b>{c.name}</b> · {STAFF_ROLES[c.role].label} <span className="text-xs text-muted">skill {Math.round(c.skill)} · {money(c.salary)}/wk · {STAFF_ROLES[c.role].desc}</span></div>
                <Button size="sm" variant="primary" onClick={() => say(dispatch({ type: 'hire', candidateId: c.id }), `Hired ${c.name}.`)}>Hire</Button>
              </li>
            ))}</ul>
          )}
        </Card>
        <Card title="Co-host">
          {b.cohost ? (() => { const cg = guestById(g, b.cohost.guestId); return (
            <div className="space-y-2 text-sm">
              <div><b>{cg?.name}</b> co-hosts with you (since week {b.cohost.sinceWeek + 1}). They take {Math.round(b.cohost.share * 100)}% of show income.</div>
              <Meter label="On-air chemistry" value={b.cohost.chemistry} />
              <Button size="sm" variant="danger" onClick={() => say(dispatch({ type: 'partCohost' }), 'Partnership ended.')}>Part ways</Button>
            </div>
          ) })() : cohostCands.length === 0 ? <Empty>A guest who has been on your show and trusts you (40+) could become your co-host.</Empty> : (
            <ul className="space-y-1 text-sm">{cohostCands.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2"><span>{c.name} <span className="text-xs text-muted">trust {Math.round(g.relationships[c.id]?.trust ?? 0)}</span></span><Button size="sm" onClick={() => say(dispatch({ type: 'inviteCohost', guestId: c.id }))}>Ask to co-host</Button></li>
            ))}</ul>
          )}
          <p className="mt-2 text-xs text-muted">Good chemistry lifts every episode’s entertainment and engagement. Bad chemistry ends badly.</p>
        </Card>
        <Card title="Cross-promotion">
          {activePromos.length > 0 && <ul className="mb-2 text-sm">{activePromos.map((p) => <li key={p.competitorId}><Pill tone="good">Active</Pill> {g.competitors.find((c) => c.id === p.competitorId)?.name} until week {p.untilWeek + 1}</li>)}</ul>}
          {promoPeers.length === 0 ? <Empty>No suitable partners yet.</Empty> : (
            <ul className="space-y-1 text-sm">{promoPeers.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2"><span>{c.name} <span className="text-xs text-muted">{Math.round(c.listeners).toLocaleString()} listeners</span></span><Button size="sm" onClick={() => say(dispatch({ type: 'crossPromo', competitorId: c.id }))}>Propose swap</Button></li>
            ))}</ul>
          )}
          <p className="mt-2 text-xs text-muted">8-week promo swaps send some of their listeners your way. Up to three at once. All shows are fictional.</p>
        </Card>
        <Card title="Network">
          {b.networkOffer && b.network.kind === 'none' && (
            <div className="mb-3 rounded-lg border border-accent/50 p-2 text-sm">
              <b>{b.networkOffer.name}</b> offers {money(b.networkOffer.guarantee)}/week guaranteed for a year, in exchange for 30% of your ad and sponsor income and a 10% boost to your reach.
              <div className="mt-2 flex gap-2"><Button size="sm" variant="primary" onClick={() => say(dispatch({ type: 'acceptNetwork' }), 'Signed.')}>Sign</Button><Button size="sm" onClick={() => dispatch({ type: 'declineNetwork' })}>Decline</Button></div>
            </div>
          )}
          {b.network.kind === 'member' && <div className="space-y-2 text-sm"><p>You are part of <b>{b.network.name}</b> (contract to week {b.network.contractUntil + 1}).</p><Button size="sm" variant="danger" onClick={() => say(dispatch({ type: 'leaveNetwork' }), 'You left the network.')}>Leave{g.week < b.network.contractUntil ? ` (exit fee ${money(b.network.guarantee * 8)})` : ''}</Button></div>}
          {b.network.kind === 'owner' && (
            <div className="space-y-2 text-sm">
              <p>You run <b>{b.network.name}</b> with {b.network.signedShows.length} signed show(s).</p>
              <ul className="space-y-1">{signable.map((c) => <li key={c.id} className="flex items-center justify-between gap-2"><span>{c.name} <span className="text-xs text-muted">{Math.round(c.listeners).toLocaleString()} listeners</span></span><Button size="sm" onClick={() => say(dispatch({ type: 'signShow', competitorId: c.id }))}>Sign ({money(signingCost(c.listeners))})</Button></li>)}</ul>
            </div>
          )}
          {b.network.kind === 'none' && (
            <div className="mt-2 flex flex-wrap items-end gap-2 text-sm">
              <Field label="Launch your own network"><input className={inputCls} value={netName} maxLength={40} onChange={(e) => setNetName(e.target.value)} /></Field>
              <Button size="sm" disabled={L < FOUND_NETWORK.listeners || g.finance.cash < FOUND_NETWORK.cost} onClick={() => say(dispatch({ type: 'foundNetwork', name: netName }), 'Network launched.')}>Launch ({money(FOUND_NETWORK.cost)})</Button>
              <span className="text-xs text-muted">Needs {FOUND_NETWORK.listeners.toLocaleString()} listeners.</span>
            </div>
          )}
        </Card>
        <Card title="Merch and live shows">
          <p className="text-sm">Store: <b>{MERCH_LEVELS[b.merchLevel].label}</b></p>
          {b.merchLevel + 1 < MERCH_LEVELS.length && <Button size="sm" className="mt-1" onClick={() => say(dispatch({ type: 'upgradeMerch' }), 'Store upgraded.')}>Upgrade to {MERCH_LEVELS[b.merchLevel + 1].label} ({money(MERCH_LEVELS[b.merchLevel + 1].cost)}, needs {((b.merchLevel + 1) * 10_000).toLocaleString()} listeners)</Button>}
          <div className="mt-3 text-sm">
            {b.tour ? <p>On tour: {b.tour.weeksLeft} of {b.tour.weeks} weeks left. Tiring, but fans love it.</p> : (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={L < TOUR_MIN_LISTENERS} onClick={() => say(dispatch({ type: 'startTour', weeks: 4 }), 'Tour booked.')}>Book a 4-week tour ({money(48_000)})</Button>
                <Button size="sm" disabled={L < TOUR_MIN_LISTENERS} onClick={() => say(dispatch({ type: 'startTour', weeks: 8 }), 'Tour booked.')}>Book an 8-week tour ({money(96_000)})</Button>
              </div>
            )}
            <p className="mt-1 text-xs text-muted">Tours need {TOUR_MIN_LISTENERS.toLocaleString()} listeners. Revenue depends on loyal fans; each week costs energy and raises stress.</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
