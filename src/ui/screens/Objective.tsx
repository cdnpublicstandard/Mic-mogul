import { useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Field, Meter, Pill, cx, inputCls } from '../components/kit'
import { legendAccess, type LegendTerms } from '../../engine/systems/endgame'
import { legendDisplay } from '../../engine/licensing'
import { guestById, themeName } from '../../engine/systems/util'
import { weekLabel } from '../../engine/systems/booking'

export function ObjectiveScreen() {
  const { game, dispatch, toast, go, selectGuest } = useGame()
  const g = game!
  const legend = legendDisplay(g.config.realPersonContent)
  const lg = guestById(g, g.endgame.legendGuestId)!
  const acc = legendAccess(g)
  const booking = g.bookings.find((b) => b.isLegend && b.status === 'scheduled')
  const [terms, setTerms] = useState<LegendTerms>({ location: 'theirStudio', length: 'three', topics: lg.interests.slice(0, 2), editorial: 'standard' })
  const circle = g.guests.filter((x) => x.isLegendCircle)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">The objective: interview {legend.name}</h1>
      <p className="rounded-lg border border-line bg-panel p-3 text-xs text-muted">{legend.disclaimer}</p>
      <Card>
        <p className="text-sm">The only way to win: <b>secure, record, complete and publish</b> a successful interview with {legend.name} on <i>your</i> show. Appearing on {legend.show}, topping the charts or getting rich don’t count, though they can help.</p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Access score: ${acc.score}`}>
          <div className="space-y-2">{acc.components.map((c) => <Meter key={c.key} label={`${c.label} (weight ${Math.round(c.weight * 100)}%)`} value={c.value} />)}</div>
        </Card>
        <Card title="Requirements">
          <ul className="space-y-1 text-sm">{acc.gates.map((gt, i) => <li key={i} className={cx(gt.met ? 'text-good' : 'text-muted')}>{gt.met ? '✓' : '○'} {gt.label}</li>)}</ul>
          <p className="mt-2 text-xs text-muted">You need the first six requirements, plus at least one of the four paths.</p>
          {g.endgame.lastResponse && <p className="mt-3 rounded bg-panel2 p-2 text-sm">Last response: {g.endgame.lastResponse}</p>}
          {g.endgame.failedInterviews > 0 && <p className="mt-2 text-sm text-warn">Previous interviews that didn’t land: {g.endgame.failedInterviews}. Recovery is possible.</p>}
        </Card>
      </div>
      <Card title="The inner circle (people the Legend trusts)">
        <p className="mb-2 text-sm text-muted">Great interviews with these people may earn a referral. Referrals so far: {g.endgame.referralsFromCircle.map((id) => guestById(g, id)?.name).join(', ') || 'none'}.</p>
        <div className="flex flex-wrap gap-2">{circle.map((c) => {
          const tr = g.relationships[c.id]?.trust ?? 0
          return <button key={c.id} onClick={() => { selectGuest(c.id); go('guests') }} className="rounded-lg border border-line bg-panel2 px-3 py-2 text-left text-sm hover:border-accent"><div className="font-medium">{c.name}</div><div className="text-xs text-muted">{c.title} · fame {c.fame} · trust {Math.round(tr)}</div></button>
        })}</div>
      </Card>
      {booking ? (
        <Card title="Booked!">
          <p className="text-sm">Recording {booking.week <= g.week ? <b>this week. Go to the studio.</b> : weekLabel(g, booking.week)}. Topics: {booking.agreedThemes.map(themeName).join(', ')}. Conditions: {booking.conditions.join(', ')}.</p>
          <p className="mt-1 text-xs text-muted">Bookings can be rescheduled or cancelled, especially if a scandal breaks. Use the weeks to research (research hours build prep for guests booked within 3 weeks).</p>
          {booking.week <= g.week && <Button className="mt-2" variant="primary" onClick={() => go('studio')}>Go to the studio</Button>}
        </Card>
      ) : (
        <Card title="Make your request">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Location"><select className={inputCls} value={terms.location} onChange={(e) => setTerms({ ...terms, location: e.target.value as LegendTerms['location'] })}><option value="theirStudio">I’ll come to their studio</option><option value="yourStudio">Ask them to come to mine</option></select></Field>
            <Field label="Length"><select className={inputCls} value={terms.length} onChange={(e) => setTerms({ ...terms, length: e.target.value as LegendTerms['length'] })}><option value="three">Long-form (three hours)</option><option value="one">One hour</option></select></Field>
            <Field label="Editorial"><select className={inputCls} value={terms.editorial} onChange={(e) => setTerms({ ...terms, editorial: e.target.value as LegendTerms['editorial'] })}><option value="standard">Standard edit</option><option value="noEdits">Promise no edits</option></select></Field>
          </div>
          <div className="mt-3">
            <div className="mb-1 text-xs text-muted">Topics (publicly known interests: pick up to 3)</div>
            <div className="flex flex-wrap gap-1">{Array.from(new Set([...lg.interests, ...g.player.interests])).map((t) => { const on = terms.topics.includes(t); return <button key={t} aria-pressed={on} onClick={() => setTerms({ ...terms, topics: on ? terms.topics.filter((x) => x !== t) : [...terms.topics, t].slice(-3) })} className={cx('rounded-full border px-2 py-0.5 text-xs', on ? 'border-accent bg-accent text-black' : 'border-line text-muted')}>{themeName(t)}</button> })}</div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Button variant="primary" disabled={!acc.eligible || terms.topics.length === 0} onClick={() => { const r = dispatch({ type: 'legendRequest', terms }); toast(r.message ?? '', r.ok ? 'good' : 'bad') }}>Send the request</Button>
            {!acc.eligible && <Pill>Not yet eligible</Pill>}
            {g.week < g.endgame.cooldownUntil && <Pill tone="warn">Cooldown until {weekLabel(g, g.endgame.cooldownUntil)}</Pill>}
          </div>
          <p className="mt-2 text-xs text-muted">A declined request starts a cooldown. Don’t ask until you’re ready.</p>
        </Card>
      )}
    </div>
  )
}
