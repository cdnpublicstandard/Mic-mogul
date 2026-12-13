import { InvestorsCard } from '../components/empire'
import { useState } from 'react'
import { StudioScene } from '../art'
import { VisualArt, VisualIcon } from '../components/VisualArt'
import { STUDIO_SLOTS } from '../visualAssets'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useGame } from '../../store/game'
import { Button, Card, Confirm, Empty, Field, Pill, Stat, cx, fmt, inputCls, money, NumberInput } from '../components/kit'
import { companyValuation, creditLimit, equipmentUpkeep, lastLedgerTotals } from '../../engine/systems/finance'
import { EQUIPMENT, EQUIPMENT_BY_ID, SPONSOR_BY_ID, STUDIO_LEVELS } from '../../engine/content/economy'
import { weekLabel } from '../../engine/systems/booking'
import { CommitmentsCard, GearActions, PerksCard, PropertyCard, StudioAttributesCard } from '../components/assets'
import { itemAdds, listing, nextStudioListing, propertyCosts, tenureLabel } from '../../engine/systems/assets'
import { upgradeStudioCost } from '../../engine/systems/finance'

export function FinanceScreen() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const f = g.finance
  const [amt, setAmt] = useState(1000)
  const t4 = lastLedgerTotals(g, 4)
  const t13 = lastLedgerTotals(g, 13)
  const data = f.weeklyLedger.slice(-26).map((r) => ({ w: r.week + 1, income: Object.values(r.income).reduce((s, v) => s + v, 0), expenses: Object.values(r.expenses).reduce((s, v) => s + v, 0) }))
  const last = f.weeklyLedger[f.weeklyLedger.length - 1]
  const runway = t4.profit < 0 ? Math.max(0, Math.floor(f.cash / (-t4.profit / 4))) : null
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Financial statements</h1>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        <Stat label="Cash" value={money(f.cash)} tone={f.cash < 0 ? 'bad' : undefined} />
        <Stat label="Debt" value={money(f.debt)} />
        <Stat label="Credit available" value={money(Math.max(0, creditLimit(g) - f.debt))} />
        <Stat label="4-wk revenue" value={money(t4.revenue)} />
        <Stat label="4-wk profit" value={money(t4.profit)} tone={t4.profit >= 0 ? 'good' : 'bad'} />
        <Stat label="Quarter profit" value={money(t13.profit)} />
        <Stat label="Valuation" value={money(companyValuation(g))} />
        <Stat label="Runway" value={runway === null ? '∞' : `${runway} wks`} tone={runway !== null && runway < 8 ? 'bad' : undefined} />
      </div>
      {f.weeksInsolvent > 0 && <p role="alert" className="rounded-lg border border-bad/50 p-3 text-sm text-bad">You have been insolvent for {f.weeksInsolvent} week(s). At 10 weeks, creditors force bankruptcy. Cut costs, take a day job, sell gear or borrow.</p>}
      <CommitmentsCard g={g} />
      <InvestorsCard g={g} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Income vs expenses (26 weeks)">
          {data.length < 2 ? <Empty>Advance a few weeks.</Empty> : (
            <div className="h-56" role="img" aria-label="Weekly income and expenses"><ResponsiveContainer><BarChart data={data}><CartesianGrid stroke="var(--line)" strokeDasharray="3 3" /><XAxis dataKey="w" stroke="var(--muted)" fontSize={11} /><YAxis stroke="var(--muted)" fontSize={11} tickFormatter={(v) => fmt(v)} width={48} /><Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)' }} formatter={(v) => money(Number(v))} /><Legend /><Bar dataKey="income" fill="var(--good)" /><Bar dataKey="expenses" fill="var(--bad)" /></BarChart></ResponsiveContainer></div>
          )}
        </Card>
        <Card title="Last week’s statement">
          {!last ? <Empty>No statements yet.</Empty> : (
            <table className="w-full text-sm"><tbody>
              {Object.entries(last.income).map(([k, v]) => <tr key={k}><td className="py-0.5">{k}</td><td className="text-right text-good">+{money(v)}</td></tr>)}
              {Object.entries(last.expenses).map(([k, v]) => <tr key={k}><td className="py-0.5">{k}</td><td className="text-right text-bad">−{money(v)}</td></tr>)}
            </tbody></table>
          )}
          <p className="mt-2 text-xs text-muted">Simulated ad market: {Math.round(((g.flags.adMarket as number | undefined) ?? 1) * 100)}% of normal rates. Rates (ad CPM, living costs, interest) are configurable gameplay assumptions, not real industry figures.</p>
        </Card>
      </div>
      <Card title="Loans">
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Amount ($)"><NumberInput min={0} max={100_000_000} step={500} value={amt} onValue={setAmt} /></Field>
          <Button onClick={() => { const r = dispatch({ type: 'borrow', amount: amt }); toast(r.ok ? `Borrowed ${money(amt)}.` : r.message ?? '', r.ok ? 'good' : 'bad') }}>Borrow</Button>
          <Button onClick={() => { const r = dispatch({ type: 'repay', amount: amt }); toast(r.ok ? 'Repaid.' : r.message ?? '', r.ok ? 'good' : 'bad') }} disabled={f.debt <= 0}>Repay</Button>
          <span className="text-xs text-muted">Interest {Math.round(f.loanRate * 100)}% a year. Your credit limit grows with reputation, audience and sponsors.</span>
        </div>
      </Card>
    </div>
  )
}

export function SponsorsScreen() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const [drop, setDrop] = useState<string | null>(null)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Sponsorships & contracts</h1>
      <Card title="Offers">
        {g.sponsorOffers.length === 0 ? <Empty>No offers right now. Sponsors look at audience size, demographics, brand safety and your reputation with advertisers. Business hours help.</Empty> : (
          <ul className="space-y-2">{g.sponsorOffers.map((o) => {
            const s = SPONSOR_BY_ID[o.sponsorId]
            return (
              <li key={o.sponsorId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-panel2 p-3">
                <div>
                  <div className="flex items-center gap-2 font-semibold"><VisualArt category="logos" id={`sponsor-${s.id}`} className="h-12 w-12 shrink-0 rounded-lg" /><span>{s.name} <span className="text-sm font-normal text-muted">· {s.industry} (fictional)</span></span></div>
                  <div className="text-xs text-muted">{money(o.weeklyPay)}/week · {s.durationWeeks} weeks · 1 ad read per week · exclusive in {s.exclusivityCategory} · offer expires {weekLabel(g, o.expiresWeek)}</div>
                  {s.trustCost > 3 && <Pill tone="warn">Some listeners distrust this kind of product</Pill>}
                </div>
                <div className="flex gap-2">
                  <Button variant="primary" onClick={() => { const r = dispatch({ type: 'acceptSponsor', sponsorId: o.sponsorId }); toast(r.ok ? `Signed ${s.name}.` : r.message ?? '', r.ok ? 'good' : 'bad') }}>Accept</Button>
                  <Button onClick={() => dispatch({ type: 'declineSponsor', sponsorId: o.sponsorId })}>Decline</Button>
                </div>
              </li>
            )
          })}</ul>
        )}
      </Card>
      <Card title="Active contracts">
        {g.sponsors.length === 0 ? <Empty>No active sponsors.</Empty> : (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted"><th>Sponsor</th><th>Pay</th><th>Ends</th><th>Missed reads</th><th></th></tr></thead>
            <tbody>{g.sponsors.map((c) => (
              <tr key={c.sponsorId} className="border-t border-line"><td className="py-1"><span className="flex items-center gap-2"><VisualArt category="logos" id={`sponsor-${c.sponsorId}`} className="h-8 w-8 shrink-0 rounded-md" />{SPONSOR_BY_ID[c.sponsorId]?.name}</span></td><td>{money(c.weeklyPay)}/wk</td><td>{weekLabel(g, c.endWeek)}</td><td className={cx(c.strikes > 1 && 'text-bad')}>{c.strikes}</td><td className="text-right"><Button size="sm" variant="danger" onClick={() => setDrop(c.sponsorId)}>Terminate</Button></td></tr>
            ))}</tbody>
          </table>
        )}
        <p className="mt-2 text-xs text-muted">Publish at least one episode a week to deliver ad reads. Missed reads count as strikes and hurt renewals.</p>
      </Card>
      <Confirm open={!!drop} onClose={() => setDrop(null)} title="Terminate this sponsorship?" body="Ending a contract early hurts your reputation with sponsors and your commercial reliability." confirmLabel="Terminate" danger onConfirm={() => drop && dispatch({ type: 'dropSponsor', sponsorId: drop })} />
    </div>
  )
}

export function EquipmentScreen() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const [kind, setKind] = useState('')
  const next = nextStudioListing(g)
  const upCost = upgradeStudioCost(g)
  const home = listing(g)
  const [confirm, setConfirm] = useState<string | null>(null)
  const items = EQUIPMENT.filter((e) => !kind || e.kind === kind)
  const kinds = Array.from(new Set(EQUIPMENT.map((e) => e.kind)))
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Studio & equipment</h1>
      <div className="overflow-hidden rounded-xl border border-line"><StudioScene g={g} className="block aspect-video w-full" /></div>
      <p className="text-xs text-muted">Everything you buy shows up in the room: mics, lights, cameras, acoustic panels, furniture and, at bigger studios, your branded set.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Studio" value={home.name} sub={`level ${g.studioLevel} · ${tenureLabel(g.property.tenure)}`} />
        <Stat label="Production quality" value={g.productionQuality} sub={`cap ${STUDIO_LEVELS[g.studioLevel - 1].qualityCap} at this studio`} />
        <Stat label="Equipment upkeep" value={`${money(equipmentUpkeep(g))}/wk`} />
        <Stat label="Property costs" value={`${money(Object.values(propertyCosts(g)).reduce((s, v) => s + v, 0))}/wk`} />
      </div>
      <Card title="Studio progression">
        <ol className="mb-3 flex flex-wrap gap-1 text-xs">{STUDIO_LEVELS.map((s) => <li key={s.level} className={cx('rounded px-2 py-1', s.level <= g.studioLevel ? 'bg-accent text-on-accent' : 'bg-panel2 text-muted')}>{s.level}. {s.name}</li>)}</ol>
        {next ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>Quick move: <b>{next.name}</b> · {money(upCost)} up front · {next.rent ? `rent ${money(next.rent)}/wk` : 'no rent'} · needs {fmt(next.minListeners)} listeners</span>
            <Button variant="primary" disabled={g.finance.cash < upCost || g.audience.totalListeners < next.minListeners} onClick={() => setConfirm('studio')}>Upgrade studio</Button>
          </div>
        ) : <p className="text-sm">You run an international media network.</p>}
        <p className="mt-2 text-xs text-muted">Or pick any listing below to rent, lease or buy.</p>
      </Card>
      <PropertyCard g={g} />
      <StudioAttributesCard g={g} />
      <Card title="Inspect your studio">
        <p className="mb-2 text-xs text-muted">Pick an area of the room to filter the store. Only gear you own appears in the room (the best piece of each kind).</p>
        <div className="flex flex-wrap gap-2">{STUDIO_SLOTS.map((slot) => <Button key={slot.kind} size="sm" variant={kind === slot.kind ? 'primary' : 'subtle'} aria-pressed={kind === slot.kind} onClick={() => setKind(slot.kind)}><VisualIcon id={slot.kind === 'microphone' ? 'mic' : slot.kind === 'interface' ? 'mixer' : slot.kind === 'lighting' ? 'light' : slot.kind === 'furniture' ? 'desk' : slot.kind === 'acoustics' ? 'shield' : slot.kind} size={16} />Inspect {slot.kind}</Button>)}<Button size="sm" variant={kind === '' ? 'primary' : 'subtle'} aria-pressed={kind === ''} onClick={() => setKind('')}>All equipment</Button></div>
      </Card>
      <Card title="Equipment store" actions={<select className={cx(inputCls, 'py-1 text-xs')} value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter equipment"><option value="">All kinds</option>{kinds.map((k) => <option key={k}>{k}</option>)}</select>}>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted"><th>Item</th><th>Improves</th><th className="text-right">Quality</th><th className="text-right">Reliability</th><th className="text-right">Upkeep</th><th></th></tr></thead>
            <tbody>{items.map((e) => {
              const owned = g.equipment.includes(e.id)
              const locked = e.minStudio > g.studioLevel
              return (
                <tr key={e.id} className={cx("border-t border-line", owned && "bg-panel2/40")}>
                  <td className="min-w-[11rem] py-1"><span className="flex items-center gap-2"><VisualArt category="equipment" id={e.id} className="h-11 w-11 shrink-0 rounded-md bg-panel2" />{e.name}</span></td><td className="min-w-[8rem] text-xs text-muted">{itemAdds(e.kind)}</td><td className="text-right">+{e.quality}</td><td className="text-right">{Math.round(e.reliability * 100)}%</td><td className="text-right">{e.upkeep ? money(e.upkeep) : '—'}</td>
                  <td className="min-w-[13rem] py-1 text-right"><GearActions g={g} id={e.id} locked={locked} /></td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Used gear costs 60% of new but starts worn and wears faster. Leasing costs a little each week, repairs cost only the $50 excess, and it never resells. Everything wears; service it before it fails.</p>
      </Card>
      <PerksCard g={g} />
      <Confirm open={confirm === 'studio'} onClose={() => setConfirm(null)} title={`Move to ${next?.name}?`} body={`This costs ${money(upCost)} up front (fit-out and deposit) and ${money(next?.rent ?? 0)} every week in rent. Any deposit on your current place comes back.`} confirmLabel="Upgrade" onConfirm={() => { const r = dispatch({ type: 'upgradeStudio' }); toast(r.ok ? 'Studio upgraded!' : r.message ?? '', r.ok ? 'good' : 'bad') }} />
      <p className="text-xs text-muted">{g.equipment.map((id) => EQUIPMENT_BY_ID[id]?.name).filter(Boolean).length} items owned.</p>
    </div>
  )
}
