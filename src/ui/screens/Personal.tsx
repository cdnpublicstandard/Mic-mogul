import { LifeStoryCard } from '../components/empire'
import { useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Confirm, Empty, Meter, Pill, cx } from '../components/kit'
import { SKILLS } from '../../engine/types'
import { CRISIS_RESPONSES, truthLabel } from '../../engine/systems/crisis'
import { crisisPhase, LEGAL_FEE_WEEKLY, OUTLETS, settlementCost } from '../../engine/systems/press'
import { weekLabel } from '../../engine/systems/booking'
import { BACKGROUND_BY_ID } from '../../engine/content/backgrounds'

export function PersonalScreen() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const p = g.player
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Personal life</h1>
      <LifeStoryCard g={g} />
      <Card title="Decisions waiting on you">
        {g.decisions.length === 0 ? <Empty>No personal decisions right now.</Empty> : (
          <div className="space-y-3">{g.decisions.map((d) => (
            <div key={d.id} className="rounded-lg bg-panel2 p-3">
              <div className="font-semibold">{d.title}</div>
              <p className="mb-2 text-sm text-muted">{d.body} <span className="text-xs">(decide {weekLabel(g, d.expiresWeek)} or the last option is chosen for you)</span></p>
              <div className="flex flex-wrap gap-2">{d.options.map((o) => <Button key={o.id} onClick={() => { const r = dispatch({ type: 'resolveDecision', decisionId: d.id, optionId: o.id }); toast(r.message ?? '', 'info') }} title={o.hint}>{o.label}<span className="ml-1 text-[11px] text-muted">— {o.hint}</span></Button>)}</div>
            </div>
          ))}</div>
        )}
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={`${p.name}, ${p.age}`}>
          <p className="mb-3 text-sm text-muted">{BACKGROUND_BY_ID[p.backgroundId]?.name} · {p.city}, {p.country} · {p.family} · {p.education}</p>
          <div className="space-y-2">
            <Meter label="Energy" value={p.energy} />
            <Meter label="Stress" value={p.stress} invert />
            <Meter label="Burnout" value={p.burnout} invert />
            <Meter label="Health" value={p.health} />
            <Meter label="Personal satisfaction" value={p.satisfaction} />
            <Meter label="Relationship stability" value={p.relationshipStability} />
            <Meter label="Motivation" value={p.motivation} />
          </div>
        </Card>
        <Card title="Skills" className="lg:col-span-2">
          <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">{SKILLS.map((s) => <Meter key={s} label={s.replace(/([A-Z])/g, ' $1').toLowerCase()} value={p.skills[s]} />)}</div>
          <p className="mt-3 text-xs text-muted">Skills grow through practice (recording, research, networking), training hours and experience. Each point costs more than the last.</p>
        </Card>
      </div>
    </div>
  )
}

export function CrisisScreen() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const [disclose, setDisclose] = useState<string | null>(null)
  const active = g.crises.filter((c) => c.status === 'active' || c.status === 'escalated')
  const known = g.history.filter((h) => !h.hidden || h.discoveredWeek !== null)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Crises & personal history</h1>
      <Card title="Active crises">
        {active.length === 0 ? <Empty>No active crises. Enjoy it.</Empty> : active.map((c) => (
          <div key={c.id} className="mb-3 rounded-lg border border-bad/40 bg-panel2 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-semibold text-bad">🔥 {c.title}</div><div className="flex gap-1"><Pill tone="warn">{crisisPhase(c) === 'breaking' ? 'Breaking: respond now for the most effect' : crisisPhase(c) === 'peak' ? 'Peak coverage' : 'Fading'}</Pill><Pill tone="bad">Severity {Math.round(c.severity)}</Pill></div></div>
            <p className="my-1 text-sm">{c.description}</p>
            <p className="mb-2 text-xs text-muted">{c.truthKnown ? `Investigation: the story is ${truthLabel(c.truth)}.` : 'You don’t yet know how accurate this story is.'} Active for {c.weeksActive} week(s).{c.status === 'escalated' ? ' A platform has restricted your show.' : ''}</p>
            <div className="flex flex-wrap gap-2">{CRISIS_RESPONSES.map((r) => (
              <Button key={r.id} size="sm" disabled={c.responses.includes(r.id) || g.finance.cash < r.cost || c.status !== 'active'} title={r.description}
                onClick={() => { const res = dispatch({ type: 'crisisResponse', crisisId: c.id, response: r.id }); toast(res.message ?? '', 'info') }}>{r.label}</Button>
            ))}</div>
            {c.responses.length > 0 && <p className="mt-2 text-xs text-muted">Tried: {c.responses.join(', ')}</p>}
            {(c.coverage?.length ?? 0) > 0 && <p className="mt-1 text-xs text-muted">Covered by: {Array.from(new Set(c.coverage)).map((id) => OUTLETS.find((o) => o.id === id)?.name ?? id).join(', ')}</p>}
          </div>
        ))}
        <p className="text-xs text-muted">Some allegations are true, some are disputed, some are misleading and some are fabricated. The right response depends on which.</p>
      </Card>
      <Card title="Legal">
        {g.lawsuits.filter((l) => l.status === 'active').length === 0 ? <Empty>No active cases.</Empty> : (
          <ul className="space-y-2">{g.lawsuits.filter((l) => l.status === 'active').map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-panel2 p-3 text-sm">
              <div>
                <div className="font-semibold">{l.title}</div>
                <div className="text-xs text-muted">{l.againstPlayer ? 'Against you' : 'Filed by you'} · claim ${l.claim.toLocaleString()} · {l.weeksLeft} week(s) to a verdict · fees ${LEGAL_FEE_WEEKLY}/week (${l.feesPaid.toLocaleString()} so far) · your lawyer rates the case {l.againstPlayer ? (l.merit > 0.6 ? 'weak for you' : l.merit > 0.35 ? 'a toss-up' : 'strong for you') : (l.merit > 0.6 ? 'strong' : l.merit > 0.35 ? 'a toss-up' : 'weak')}</div>
              </div>
              <Button size="sm" disabled={l.againstPlayer && g.finance.cash < settlementCost(l)} onClick={() => { const r = dispatch({ type: 'settleLawsuit', id: l.id }); toast(r.ok ? (l.againstPlayer ? 'Settled.' : 'Dropped.') : r.message ?? '', r.ok ? 'good' : 'bad') }}>{l.againstPlayer ? `Settle for $${settlementCost(l).toLocaleString()}` : 'Drop the case'}</Button>
            </li>
          ))}</ul>
        )}
      </Card>
      <Card title="Your past (what you know about it)">
        {known.length === 0 ? <Empty>Nothing notable you know of… yet.</Empty> : (
          <ul className="space-y-2">{known.map((h) => (
            <li key={h.id} className={cx('rounded-lg bg-panel2 p-3 text-sm')}>
              <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{h.title}</span><Pill tone={h.valence === 'positive' ? 'good' : h.valence === 'negative' ? 'bad' : undefined}>{h.valence}</Pill>{h.discoveredWeek !== null ? <Pill tone="warn">public since week {h.discoveredWeek + 1}</Pill> : <Pill>private</Pill>}{h.resolved && <Pill tone="good">dealt with</Pill>}</div>
              <p className="text-muted">{h.description}</p>
              {h.valence === 'negative' && h.discoveredWeek === null && !h.resolved && <Button size="sm" className="mt-2" onClick={() => setDisclose(h.id)}>Disclose it proactively</Button>}
            </li>
          ))}</ul>
        )}
        <p className="mt-2 text-xs text-muted">{g.history.filter((h) => h.hidden && h.discoveredWeek === null).length > 0 ? 'There may be things in your past you don’t know about. Fame brings scrutiny.' : ''}</p>
      </Card>
      <Confirm open={!!disclose} onClose={() => setDisclose(null)} title="Disclose this on air?" body="Getting ahead of a story costs a little now, but it can no longer blow up later. It also builds transparency." confirmLabel="Disclose" onConfirm={() => { if (disclose) toast(String(dispatch({ type: 'disclose', historyId: disclose }).message), 'info') }} />
    </div>
  )
}
