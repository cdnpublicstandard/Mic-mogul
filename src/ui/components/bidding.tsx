import { useGame } from '../../store/game'
import type { BidWar, GameState } from '../../engine/types'
import { Button, Card, Pill, cx, money } from './kit'
import { intelLevel } from '../../engine/systems/bidding'
import { expectedFee } from '../../engine/systems/booking'
import { availableCash } from '../../engine/systems/assets'
import { rivalIntel, watchList } from '../../engine/systems/rivalry'

const INTEL = ['Rumours only', 'You know who you are up against', 'You can read the room', 'Full picture']

function WarRow({ g, w }: { g: GameState; w: BidWar }) {
  const { dispatch, toast } = useGame()
  const guest = g.guests.find((x) => x.id === w.guestId)
  const intel = intelLevel(g)
  if (!guest) return null
  const left = w.deadline - g.week
  const want = expectedFee(g, guest)
  const avail = availableCash(g)
  const p = w.player
  const raiseTo = p ? Math.round(Math.max(p.fee * 1.25, want, p.fee + 250)) : 0
  const run = (a: Parameters<typeof dispatch>[0], ok: string) => { const r = dispatch(a); toast(r.ok ? ok : r.message ?? '', r.ok ? 'info' : 'bad') }
  const rivals = w.rivals.filter((r) => !r.withdrawn)
  return (
    <li className="rounded-lg border border-line p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <b>{guest.name}</b>
        {w.status === 'open' ? <Pill tone="warn">decides {left <= 1 ? 'at the end of this week' : `in ${left} weeks`}</Pill> : <Pill tone={w.status === 'won' ? 'good' : w.status === 'lost' ? 'bad' : 'info'}>{w.status === 'won' ? 'chose you' : w.status === 'lost' ? `chose ${g.competitors.find((c) => c.id === w.winnerId)?.name ?? 'a rival'}` : w.status === 'withdrawn' ? 'you withdrew' : 'said no to everyone'}</Pill>}
        {w.request && w.status === 'open' && <Pill tone="info">asked for {w.request === 'fee' ? 'a better fee' : 'better terms'}</Pill>}
      </div>
      {p && w.status === 'open' && (
        <p className="mt-1 text-xs text-muted">Your offer: {p.fee ? money(p.fee) : 'no fee'}{p.travel ? ' · you travel to them' : ''}{p.editApproval ? ' · edit approval' : ''}{p.exclusive ? ' · exclusive' : ''}. Their usual fee: {want ? money(want) : 'none'}.</p>
      )}
      {w.status === 'open' && (
        <p className="text-xs text-muted">
          {rivals.length === 0 ? 'No rival offers left on the table.' : intel === 0 ? `${rivals.length} other show${rivals.length === 1 ? '' : 's'} in the running.` : rivals.map((r) => {
            const c = g.competitors.find((x) => x.id === r.rivalId)
            const extras = [r.exclusive && 'exclusive', r.travel && 'travel', r.promo && 'network promotion'].filter(Boolean).join(', ')
            return `${c?.name ?? 'A rival'}${intel >= 3 ? ` (about ${money(Math.round(r.fee / 100) * 100)}${extras ? `, ${extras}` : ''})` : extras ? ` (${extras})` : ''}`
          }).join('; ')}
        </p>
      )}
      <ul className="mt-1 space-y-0.5 text-xs" aria-label={`Negotiation with ${guest.name}`}>
        {w.log.slice(-4).map((l, i) => <li key={i} className={cx(l.tone === 'good' && 'text-good', l.tone === 'bad' && 'text-bad')}>· {l.text}</li>)}
      </ul>
      {w.status === 'open' && p && (
        <div className="mt-2 flex flex-wrap gap-1">
          <Button size="sm" variant="primary" disabled={raiseTo - p.fee > avail} onClick={() => run({ type: 'improveBid', bidId: w.id, fee: raiseTo }, `Offer raised to ${money(raiseTo)}.`)}>Raise fee to {money(raiseTo)}</Button>
          {!p.travel && <Button size="sm" onClick={() => run({ type: 'improveBid', bidId: w.id, travel: true }, 'You offered to travel to them.')}>Offer to travel</Button>}
          {!p.editApproval && <Button size="sm" onClick={() => run({ type: 'improveBid', bidId: w.id, editApproval: true }, 'You offered edit approval.')}>Offer edit approval</Button>}
          <Button size="sm" variant="ghost" onClick={() => run({ type: 'withdrawBid', bidId: w.id }, 'Offer withdrawn.')}>Withdraw</Button>
        </div>
      )}
    </li>
  )
}

/** Open bidding wars and the last few results. */
export function BiddingCard() {
  const { game } = useGame()
  const g = game!
  const open = (g.bids ?? []).filter((w) => w.status === 'open')
  const recent = (g.bids ?? []).filter((w) => w.status !== 'open' && g.week - w.deadline <= 4)
  if (!open.length && !recent.length) return null
  const intel = intelLevel(g)
  return (
    <Card title={`⚖️ Bidding wars${open.length ? ` (${open.length} open)` : ''}`} actions={<span className="text-xs text-muted" title="Better networking and negotiation skills, a booker, a booking agency or analytics tell you more.">Intel: {INTEL[intel]}</span>}>
      <p className="mb-2 text-xs text-muted">Another show wants the same guest. They weigh audience, reputation, fit, relationships and money their own way: the biggest cheque doesn’t automatically win. Offers you make are held back from your available cash.</p>
      <ul className="space-y-2">{[...open, ...recent.slice(-3)].map((w) => <WarRow key={w.id} g={g} w={w} />)}</ul>
    </Card>
  )
}

/** A rival trying to hire one of your staff. */
export function PoachCard() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const p = g.poach
  if (!p) return null
  const e = g.business.staff.find((x) => x.id === p.employeeId)
  const c = g.competitors.find((x) => x.id === p.rivalId)
  if (!e) return null
  const say = (match: boolean) => { const r = dispatch({ type: 'poachResponse', match }); if (r.message) toast(r.message, 'info') }
  return (
    <Card title="🧲 A rival wants your staff">
      <p className="text-sm">{c?.name ?? 'A rival show'} offered your {e.role} <b>{e.name}</b> {money(p.salary)}/week (you pay {money(e.salary)}). If you do nothing this week, they leave.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" variant="primary" onClick={() => say(true)}>Match {money(p.salary)}/wk</Button>
        <Button size="sm" variant="ghost" onClick={() => say(false)}>Let them go</Button>
      </div>
    </Card>
  )
}

/** What you know about the rivals closest to you. */
export function RivalIntelCard() {
  const { game } = useGame()
  const g = game!
  const intel = intelLevel(g)
  const rows = watchList(g).map((c) => rivalIntel(g, c))
  return (
    <Card title="🔎 Rival intelligence" actions={<span className="text-xs text-muted">Intel: {INTEL[intel]}</span>}>
      <p className="mb-2 text-xs text-muted">The shows closest to you in size and subject. Better contacts (networking, a booker, a booking agency, analytics) make these estimates sharper. All figures are simulated.</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Rival intelligence table">
        <table className="w-full text-xs [&_td]:px-1.5 [&_th]:px-1.5 [&_td]:whitespace-nowrap">
          <thead><tr className="text-left text-muted"><th>Show</th><th>Listeners</th><th>Revenue</th><th>Cash</th><th>Staff</th><th>Studio</th><th>Sponsors</th><th>Approach</th><th>Politics</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-t border-line align-top">
              <td className="min-w-[9rem] !whitespace-normal py-1"><b>{r.name}</b>{r.rivalry > 40 && <span className="ml-1 text-bad">· rival</span>}{r.rivalry < -30 && <span className="ml-1 text-good">· ally</span>}{r.struggling && <span className="ml-1 text-warn">· struggling</span>}<div className="text-muted">{r.trend}{r.recentGuests.length ? ` · had ${r.recentGuests.join(', ')}` : ''}</div></td>
              <td>{r.listeners}</td><td>{r.revenue}</td><td>{r.cash}</td><td>{r.staff}</td><td className="min-w-[7rem]">{r.studio}</td><td>{r.sponsors}</td><td className="min-w-[7rem]">{r.strategy}</td><td>{r.lean}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </Card>
  )
}
