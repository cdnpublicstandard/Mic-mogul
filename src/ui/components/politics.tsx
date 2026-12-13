import { useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Empty, Pill, cx } from './kit'
import { BLOCS } from '../../engine/content/blocs'
import { CAMPAIGN_INFO, INFLUENCE_CAP, MAX_CAMPAIGNS, campaignTargets, canStart, weeklyInfluenceIncome } from '../../engine/systems/influence'
import type { CampaignKind } from '../../engine/types'

function standingWord(v: number): string {
  if (v >= 45) return 'Fans'
  if (v >= 15) return 'Warm'
  if (v > -15) return 'Neutral'
  if (v > -45) return 'Cool'
  return 'Hostile'
}

/** A centred bar from −100 to 100: how each audience bloc feels about your show. */
function BlocBar({ name, icon, value }: { name: string; icon: string; value: number }) {
  const pct = Math.min(50, Math.abs(value) / 2)
  return (
    <div className="grid grid-cols-[10rem_1fr_3.5rem] items-center gap-2 text-xs">
      <span className="truncate"><span aria-hidden>{icon} </span>{name}</span>
      <span className="relative h-2.5 rounded-full bg-panel2" role="meter" aria-label={`${name}: ${standingWord(value)}`} aria-valuenow={Math.round(value)} aria-valuemin={-100} aria-valuemax={100}>
        <span className="absolute left-1/2 top-0 h-2.5 w-px bg-line" />
        <span className={cx('absolute top-0 h-2.5 rounded-full', value >= 0 ? 'bg-good' : 'bg-bad')} style={value >= 0 ? { left: '50%', width: `${pct}%` } : { right: '50%', width: `${pct}%` }} />
      </span>
      <span className="text-right text-muted">{standingWord(value)}</span>
    </div>
  )
}

/** How the seven audience blocs feel about your show. `compact` shows only the ones that are not neutral. */
export function BlocsCard({ compact }: { compact?: boolean }) {
  const { game } = useGame()
  const g = game!
  const blocs = g.blocs
  if (!blocs) return null
  const list = compact ? BLOCS.filter((b) => Math.abs(blocs[b.id]) >= 15) : BLOCS
  if (compact && !list.length) return null
  return (
    <Card title="🗺️ Who likes your show">
      <div className="space-y-2">{list.map((b) => <BlocBar key={b.id} name={b.name} icon={b.icon} value={blocs[b.id]} />)}</div>
      {!compact && <p className="mt-3 text-xs text-muted">Each group judges what you publish. Partisan groups are mirror images of each other; centrists, independents and the non-political judge how you behave, never which side you are on. Standing fades slowly and shapes who listens and who agrees to come on.</p>}
    </Card>
  )
}

const KINDS = Object.keys(CAMPAIGN_INFO) as CampaignKind[]

/** Influence bank plus campaigns: start, follow and stop them. */
export function CampaignsCard() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const [kind, setKind] = useState<CampaignKind>('cause')
  const targets = campaignTargets(g, kind)
  const [target, setTarget] = useState('')
  const chosen = targets.some((t) => t.id === target) ? target : targets[0]?.id ?? ''
  const bank = g.influenceBank ?? 0
  const campaigns = g.campaigns ?? []
  const active = campaigns.filter((c) => c.status === 'active')
  const past = campaigns.filter((c) => c.status !== 'active').slice(-4).reverse()
  const why = chosen ? canStart(g, kind, chosen) : kind === 'candidate' ? 'There is no election campaign running right now.' : 'Choose a target.'
  const info = CAMPAIGN_INFO[kind]
  return (
    <Card title={`📣 Influence campaigns (${active.length}/${MAX_CAMPAIGNS})`}>
      <p className="text-sm">Influence banked: <strong>{Math.round(bank)}</strong> / {INFLUENCE_CAP} <span className="text-muted">(+{weeklyInfluenceIncome(g)} a week)</span></p>
      {active.length > 0 && (
        <ul className="mt-3 space-y-2">
          {active.map((c) => {
            const ci = CAMPAIGN_INFO[c.kind]
            const left = Math.max(0, c.startWeek + c.weeks - g.week)
            return (
              <li key={c.id} className="rounded-xl border border-line bg-panel2 p-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span><span aria-hidden>{ci.icon} </span>{ci.name}: <strong>{c.label}</strong></span>
                  <Button size="sm" variant="ghost" onClick={() => { dispatch({ type: 'stopCampaign', id: c.id }); toast('Campaign stopped.', 'info') }}>Stop</Button>
                </div>
                <div className="mt-1 h-2 rounded-full bg-line/40" role="progressbar" aria-label={`${ci.name} progress`} aria-valuenow={Math.round(c.progress)} aria-valuemin={0} aria-valuemax={100}><div className="h-2 rounded-full bg-accent" style={{ width: `${Math.min(100, c.progress)}%` }} /></div>
                <p className="mt-1 text-xs text-muted">{left} week{left === 1 ? '' : 's'} left · costs {ci.cost} influence a week{c.amount ? ` · $${c.amount.toLocaleString()} so far` : ''}</p>
              </li>
            )
          })}
        </ul>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-muted">Kind
          <select className="mt-1 w-full rounded-lg border border-line bg-panel2 p-2 text-sm text-text" value={kind} onChange={(e) => { setKind(e.target.value as CampaignKind); setTarget('') }}>
            {KINDS.map((k) => <option key={k} value={k}>{CAMPAIGN_INFO[k].icon} {CAMPAIGN_INFO[k].name}</option>)}
          </select>
        </label>
        <label className="text-xs text-muted">Target
          <select className="mt-1 w-full rounded-lg border border-line bg-panel2 p-2 text-sm text-text" value={chosen} onChange={(e) => setTarget(e.target.value)} disabled={!targets.length}>
            {targets.length ? targets.map((t) => <option key={t.id} value={t.id}>{t.label}</option>) : <option value="">None available</option>}
          </select>
        </label>
      </div>
      <p className="mt-2 text-xs text-muted">{info.blurb} {info.weeks} weeks, {info.cost} influence a week.</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="primary" disabled={!!why} onClick={() => { const r = dispatch({ type: 'startCampaign', kind, target: chosen }); toast(r.message || (r.ok ? 'Campaign started.' : 'Could not start.'), r.ok ? 'good' : 'bad') }}>Start campaign</Button>
        {why && <span className="text-xs text-warn">{why}</span>}
      </div>
      {past.length > 0 && (
        <div className="mt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Recent results</h3>
          <ul className="mt-1 space-y-1 text-xs">{past.map((c) => <li key={c.id}><Pill tone={c.status === 'done' ? 'good' : 'warn'}>{CAMPAIGN_INFO[c.kind].icon} {c.status === 'done' ? 'Finished' : 'Stopped'}</Pill> {c.result ?? c.label}</li>)}</ul>
        </div>
      )}
      {!active.length && !past.length && <div className="mt-3"><Empty>Campaigns spend influence to push something you care about. None is needed to win, and each one annoys somebody.</Empty></div>}
      <p className="mt-3 text-xs text-muted">Everything here is fictional and happens only inside the game.</p>
    </Card>
  )
}
