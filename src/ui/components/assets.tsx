import { useState } from 'react'
import { useGame } from '../../store/game'
import type { GameState } from '../../engine/types'
import { Button, Card, Confirm, HBar, Pill, Stat, cx, fmt, money } from './kit'
import { VisualArt } from './VisualArt'
import { PROPERTIES, LEASE_WEEKS, LEASE_BREAK_WEEKS, DOWN_PAYMENT, MORTGAGE_RATE, MORTGAGE_YEARS, SUBLET_SHARE, type PropertyListing } from '../../engine/content/property'
import { PERKS } from '../../engine/content/perks'
import { EQUIPMENT_BY_ID } from '../../engine/content/economy'
import {
  ATTRIBUTE_LABEL, GEAR_ATTRIBUTES, availableCash, commitments, leaseRent, leaveValue, leasePayment, listing, mortgageWeekly, moveCost,
  perkCosts, propertyCosts, repairCost, reservedCash, resaleValue, studioAttributes, subletIncome, tenureLabel, tenuresFor, type Tenure, USED_CONDITION, USED_PRICE,
} from '../../engine/systems/assets'

const TENURE_BUTTON: Record<Tenure, string> = { home: 'Move in', rent: 'Rent', lease: 'Lease', own: 'Buy' }

/** The studio's measured attributes: gear, property and perks combined. */
export function StudioAttributesCard({ g }: { g: GameState }) {
  const a = studioAttributes(g)
  return (
    <Card title="What your studio is good at">
      <div className="space-y-1.5" aria-label="Studio attributes">
        {GEAR_ATTRIBUTES.map((k) => <HBar key={k} label={ATTRIBUTE_LABEL[k]} value={a[k]} max={100} tone={a[k] >= 60 ? 'good' : a[k] >= 30 ? 'accent' : 'bad'} text={`${a[k]}/100`} />)}
      </div>
      <p className="mt-2 text-xs text-muted">Only your best item of each kind counts in full; a second one adds a little and the rest add nothing. Worn gear performs worse until serviced. Good gear lifts production, but it can’t make up for a weak interview.</p>
    </Card>
  )
}

/** Buy, lease, repair or sell one item. */
export function GearActions({ g, id, locked }: { g: GameState; id: string; locked: boolean }) {
  const { dispatch, toast } = useGame()
  const e = EQUIPMENT_BY_ID[id]
  if (!e) return null
  const owned = g.equipment.includes(id)
  const avail = availableCash(g)
  const go = (a: Parameters<typeof dispatch>[0], ok: string) => { const r = dispatch(a); toast(r.ok ? ok : r.message ?? '', r.ok ? 'good' : 'bad') }
  if (owned) {
    const m = g.gear[id]
    if (e.cost <= 0) return <Pill>owned</Pill>
    const rc = repairCost(g, id)
    const val = resaleValue(g, id)
    return (
      <span className="flex flex-wrap justify-end gap-1">
        <Pill tone={(m?.condition ?? 100) < 50 ? 'bad' : (m?.condition ?? 100) < 75 ? 'warn' : 'good'}>{Math.round(m?.condition ?? 100)}% condition{m?.used ? ' · used' : ''}{m?.lease ? ` · leased ${money(m.lease)}/wk` : ''}</Pill>
        {rc > 0 && <Button size="sm" disabled={avail < rc} onClick={() => go({ type: 'repairGear', id }, `Serviced ${e.name}.`)}>Service {money(g.perks.includes('insurance') || m?.lease ? Math.min(50, rc) : rc)}</Button>}
        <Button size="sm" onClick={() => go({ type: 'sellEquipment', id }, m?.lease ? `Returned ${e.name}.` : `Sold ${e.name}.`)}>{m?.lease ? 'Return' : `Sell ${money(val)}`}</Button>
      </span>
    )
  }
  if (locked) return <Pill>needs studio level {e.minStudio}</Pill>
  const used = Math.round(e.cost * USED_PRICE)
  const lease = leasePayment(e)
  const alt = e.cost >= 100
  return (
    <span className="flex flex-wrap justify-end gap-1">
      <Button size="sm" variant="primary" disabled={avail < e.cost} onClick={() => go({ type: 'buyEquipment', id }, `Bought ${e.name}.`)}>Buy {money(e.cost)}</Button>
      {alt && <Button size="sm" disabled={avail < used} title={`Starts at ${USED_CONDITION}% condition, wears twice as fast and resells for less`} onClick={() => go({ type: 'buyEquipment', id, mode: 'used' }, `Bought a used ${e.name}.`)}>Used {money(used)}</Button>}
      {alt && <Button size="sm" disabled={avail < lease * 4} title="Four weeks up front, then weekly. Repairs cost the $50 excess. Return it any time; it never resells." onClick={() => go({ type: 'buyEquipment', id, mode: 'lease' }, `Leased ${e.name}.`)}>Lease {money(lease)}/wk</Button>}
    </span>
  )
}

function weeklyFor(p: PropertyListing, t: Tenure): number {
  const base = p.utilities
  if (t === 'rent') return base + p.rent
  if (t === 'lease') return base + leaseRent(p)
  if (t === 'own') return base + p.maintenance + mortgageWeekly(p.price - Math.round(p.price * DOWN_PAYMENT))
  return base
}

/** Where you record: current terms and the market. */
export function PropertyCard({ g }: { g: GameState }) {
  const { dispatch, toast } = useGame()
  const [pick, setPick] = useState<{ p: PropertyListing; t: Tenure } | null>(null)
  const cur = listing(g)
  const ps = g.property
  const costs = propertyCosts(g)
  const weekly = Object.values(costs).reduce((s, v) => s + v, 0)
  const back = leaveValue(g)
  const avail = availableCash(g)
  const L = g.audience.totalListeners
  return (
    <Card title="Where you record">
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
        <VisualArt category="property" id={cur.art} alt={cur.name} className="w-full rounded-lg bg-panel2" />
        <div className="space-y-2 text-sm">
          <p><b>{cur.name}</b> · {tenureLabel(ps.tenure)}{ps.tenure === 'lease' && ps.leaseEnd !== undefined ? ` (renews week ${ps.leaseEnd + 1})` : ''}</p>
          <p className="text-xs text-muted">{cur.description}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Running costs" value={`${money(weekly)}/wk`} />
            <Stat label={ps.tenure === 'own' ? 'Market value' : 'Deposit held'} value={money(ps.tenure === 'own' ? ps.value ?? 0 : ps.deposit)} />
            {ps.tenure === 'own' && <Stat label="Mortgage left" value={money(ps.mortgage?.balance ?? 0)} />}
            <Stat label="Back if you leave" value={money(back)} tone={back < 0 ? 'bad' : undefined} tip={ps.tenure === 'lease' ? `Breaking the lease early costs ${LEASE_BREAK_WEEKS} weeks’ rent.` : undefined} />
          </div>
          {(ps.tenure === 'lease' || ps.tenure === 'own') && cur.capacity >= 2 && (
            <Button size="sm" aria-pressed={!!ps.sublet} variant={ps.sublet ? 'primary' : 'subtle'} onClick={() => { const r = dispatch({ type: 'toggleSublet' }); if (!r.ok) toast(r.message ?? '', 'bad') }}>
              {ps.sublet ? `Subletting: +${money(subletIncome(g))}/wk` : `Sublet a room (+${money(Math.round(cur.rent * SUBLET_SHARE))}/wk)`}
            </Button>
          )}
        </div>
      </div>
      <h3 className="mb-1 mt-4 text-sm font-semibold">Property market</h3>
      <p className="mb-2 text-xs text-muted">Renting is flexible: leave any time and get the deposit back. A {LEASE_WEEKS}-week lease is 15% cheaper but costs {LEASE_BREAK_WEEKS} weeks’ rent to break. Buying needs {Math.round(DOWN_PAYMENT * 100)}% down and a {MORTGAGE_YEARS}-year mortgage at {Math.round(MORTGAGE_RATE * 100)}%; you build equity, but pay upkeep and 5% to sell.</p>
      <ul className="grid gap-2 md:grid-cols-2" aria-label="Property listings">
        {PROPERTIES.map((p) => {
          const here = p.id === ps.id
          const locked = L < p.minListeners
          return (
            <li key={p.id} className={cx('rounded-lg border p-2 text-xs', here ? 'border-accent' : 'border-line')}>
              <div className="flex gap-2">
                <VisualArt category="property" id={p.art} className="h-16 w-24 shrink-0 rounded bg-panel2" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{p.name} {here && <Pill tone="good">you are here</Pill>}</p>
                  <p className="text-muted">Studio level {p.level} · sound {p.sound} · comfort {p.comfort} · prestige {p.appeal}{p.capacity > 1 ? ` · ${p.capacity} rooms` : ''}</p>
                  <p className="text-muted">{p.rent ? `${money(p.rent)}/wk rent · ` : 'No rent · '}{p.fitOut && !ps.fitted.includes(p.id) ? `fit-out ${money(p.fitOut)}` : 'already fitted'}{p.price ? ` · buy ${money(p.price)}` : ''}</p>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {locked ? <Pill>needs {fmt(p.minListeners)} listeners</Pill> : tenuresFor(p).map((t) => {
                  const cost = moveCost(g, p, t)
                  const same = here && ps.tenure === t
                  return <Button key={t} size="sm" variant={same ? 'primary' : 'subtle'} disabled={same || avail + Math.max(0, here ? 0 : back) < cost} onClick={() => setPick({ p, t })}>{TENURE_BUTTON[t]} · {money(cost)} up front</Button>
                })}
              </div>
            </li>
          )
        })}
      </ul>
      <Confirm
        open={!!pick}
        onClose={() => setPick(null)}
        title={pick ? `${TENURE_BUTTON[pick.t]} ${pick.p.name}?` : ''}
        body={pick ? (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Up front now: {money(moveCost(g, pick.p, pick.t))}{pick.t === 'own' ? ` (down payment${pick.p.fitOut && !ps.fitted.includes(pick.p.id) ? ' + fit-out' : ''})` : pick.t !== 'home' ? ' (4-week deposit + fit-out)' : ''}</li>
            <li>Then about {money(weeklyFor(pick.p, pick.t))} a week{pick.t === 'own' ? ' (mortgage, upkeep and utilities)' : ''}</li>
            {pick.p.id !== ps.id && back !== 0 && <li>{back >= 0 ? `You get ${money(back)} back from where you are now.` : `Leaving now costs ${money(-back)}.`}</li>}
            {pick.p.level !== g.studioLevel && <li>Studio level {g.studioLevel} → {pick.p.level}{pick.p.level > g.studioLevel ? ': a higher production ceiling and room for more staff.' : ': a lower production ceiling.'}</li>}
          </ul>
        ) : null}
        confirmLabel="Confirm"
        onConfirm={() => { if (!pick) return; const r = dispatch({ type: 'moveProperty', id: pick.p.id, tenure: pick.t }); toast(r.ok ? `Moved into ${pick.p.name}.` : r.message ?? '', r.ok ? 'good' : 'bad') }}
      />
    </Card>
  )
}

/** Optional services: each costs money every week and does one measurable thing. */
export function PerksCard({ g }: { g: GameState }) {
  const { dispatch, toast } = useGame()
  const avail = availableCash(g)
  return (
    <Card title="Services and perks" actions={<span className="text-xs text-muted">{money(perkCosts(g))}/wk</span>}>
      <ul className="grid gap-2 sm:grid-cols-2" aria-label="Services and perks">
        {PERKS.map((p) => {
          const on = g.perks.includes(p.id)
          const locked = g.audience.totalListeners < p.minListeners
          return (
            <li key={p.id} className={cx('flex items-start gap-2 rounded-lg border p-2 text-xs', on ? 'border-accent' : 'border-line')}>
              <span aria-hidden className="text-xl">{p.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{p.name} <span className="font-normal text-muted">{money(p.weekly)}/wk</span></p>
                <p>{p.effect}</p>
                <p className="text-muted">{p.bestFor}</p>
              </div>
              {locked ? <Pill>{fmt(p.minListeners)} listeners</Pill> : <Button size="sm" aria-pressed={on} variant={on ? 'primary' : 'subtle'} disabled={!on && avail < p.weekly * 4} onClick={() => { const r = dispatch({ type: 'togglePerk', id: p.id }); toast(r.ok ? (on ? `Cancelled ${p.name}.` : `Signed up for ${p.name}.`) : r.message ?? '', r.ok ? 'info' : 'bad') }}>{on ? 'Cancel' : 'Sign up'}</Button>}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-muted">Signing up needs four weeks of the fee uncommitted. None of these will get you the Legend.</p>
    </Card>
  )
}

/** Cash you can actually spend, and what is already promised. */
export function CommitmentsCard({ g }: { g: GameState }) {
  const list = commitments(g)
  const reserved = reservedCash(g)
  const avail = availableCash(g)
  const upcoming = list.filter((c) => !c.reserved).reduce((s, c) => s + c.amount, 0)
  return (
    <Card title="Available cash and commitments">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Cash" value={money(g.finance.cash)} />
        <Stat label="Promised to guests" value={money(reserved)} tone={reserved > 0 ? 'warn' : undefined} />
        <Stat label="Available to spend" value={money(avail)} tone={avail < 0 ? 'bad' : 'good'} />
      </div>
      <p className="mt-2 text-xs text-muted">Booked guest fees are held back so the same money can’t be spent twice. Next four weeks of running costs: about {money(upcoming)}.</p>
      <ul className="mt-2 divide-y divide-line text-xs" aria-label="Commitments">
        {list.map((c, i) => <li key={i} className="flex justify-between gap-2 py-1"><span>{c.label} {c.reserved && <Pill tone="warn">held</Pill>}</span><span className="tabular-nums text-muted">{money(c.amount)} · {c.when}</span></li>)}
      </ul>
    </Card>
  )
}
