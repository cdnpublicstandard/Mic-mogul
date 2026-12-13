import { LegendRoadCard } from '../components/legendRoad'
import { PromoBanner } from '../components/promo'
import { VisualArt } from '../components/VisualArt'
import { useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Confirm, Field, Meter, Pill, Ring, cx, inputCls } from '../components/kit'
import { finalRequirements, legendAccess, legendProgressPct, type LegendTerms } from '../../engine/systems/endgame'
import { careerDisplay, targetEpisodes, targetFor } from '../../engine/content/careerTargets'
import { TargetArt } from '../components/targets'
import { guestById, themeName } from '../../engine/systems/util'
import { weekLabel } from '../../engine/systems/booking'
import { LEGACY_GOALS } from '../../engine/systems/legacy'

export function ObjectiveScreen() {
  const { game, dispatch, toast, go, selectGuest } = useGame()
  const g = game!
  const legend = careerDisplay(g)
  const t = targetFor(g)
  const known = g.endgame.arc.noticedWeek !== null
  const pref = t?.prefers ?? { location: 'theirStudio' as const, length: 'three' as const, editorial: 'noEdits' as const }
  const lg = guestById(g, g.endgame.legendGuestId)!
  const acc = legendAccess(g)
  const booking = g.bookings.find((b) => b.isLegend && b.status === 'scheduled')
  const [terms, setTerms] = useState<LegendTerms>({ location: 'theirStudio', length: 'three', topics: lg.interests.slice(0, 2), editorial: 'standard' })
  const circle = g.guests.filter((x) => x.isLegendCircle)
  const [confirmRetire, setConfirmRetire] = useState(false)
  const pv = g.postVictory
  const quick = g.config.playStyle === 'quick'
  const COMP_ICON: Record<string, string> = { reach: '🎧', interviewing: '🎙️', reputation: '⭐', credibility: '🎓', circle: '🕸️', relevance: '🌟', satisfaction: '🤝', conduct: '🧭', legend: '🏆' }
  const weakest = [...acc.components].sort((a, b) => a.value * a.weight - b.value * b.weight || a.value - b.value).slice(0, 3)
  const arc = g.endgame.arc
  const spot = { great: 'went really well', fine: 'went fine', rough: 'was rough', declined: 'declined' } as const
  const arcSteps: [string, boolean, string][] = [
    ['Noticed', arc.noticedWeek !== null, arc.noticedWeek !== null ? `${legend.name} noticed your show (${weekLabel(g, arc.noticedWeek)}).` : `Reach ${(t ? Math.max(2_000, Math.round(t.listeners * 0.4)) : 100_000).toLocaleString('en-US')} listeners and an access score within 14 of the threshold.`],
    ['Invitation', arc.guestSpotResult !== null, arc.guestSpotResult ? `${t && t.id !== 'broadcast' ? t.event : 'Invitation to their show'}: ${spot[arc.guestSpotResult]}.` : `After being noticed, with fame 40+, ${t && t.id !== 'broadcast' ? t.event.toLowerCase() : 'an invitation to appear on their show'} may come. Optional.`],
    ['Booked', !!booking || g.endgame.completed, booking ? `Recording ${weekLabel(g, booking.week)}.` : 'Meet the requirements and send a request.'],
    ['The interview', g.endgame.completed, g.endgame.completed ? 'Done. Career victory.' : 'Complete it, keep them happy, publish it.'],
  ]
  return (
    <div className="space-y-4">
      {!acc.eligible && <PromoBanner id="interview" className="max-h-40" />}
      <div className="flex flex-wrap items-center gap-4">
        <Ring value={legendProgressPct(g)} size={84} label="Progress toward the interview" hideLabel color="var(--accent)">{legendProgressPct(g)}%</Ring>
        {t && <TargetArt id={t.id} size={84} />}
        <div><h1 className="text-2xl font-bold">🏆 Interview {legend.name}</h1>{t && <p className="text-sm font-semibold text-accent">{t.title} · {t.profession} · {t.level === 'beginner' ? 'Beginner' : 'Expert'} career</p>}<p className="text-sm text-muted">{acc.eligible ? 'You can send your request now!' : 'Grow these to earn the booking.'}</p></div>
      </div>
      {(acc.eligible || !!g.endgame.bookingId) && <VisualArt category="career-events" id={g.endgame.completed ? 'victory' : 'legend-invite'} className="aspect-video w-full max-w-xl rounded-xl" />}
      <p className="rounded-lg border border-line bg-panel p-3 text-xs text-muted">{legend.disclaimer}</p>
      {!pv && <LegendRoadCard g={g} />}
      {t && !pv && (
        <Card title={`${t.name}’s story`}>
          <p className="mb-2 text-sm">{t.description}</p>
          <ol className="space-y-1 text-sm" aria-label="Story so far">
            {t.story.map((beat, i) => { const wk = g.flags[`story-${i}`]; return <li key={i} className={cx(wk !== undefined ? 'text-good' : 'text-muted')}>{wk !== undefined ? `✓ ${beat}` : `○ ${['Your first strong episode in their field', 'Halfway to the episodes they look for', 'All the episodes they look for'][i]} (${Math.min(targetEpisodes(g, t), [1, Math.ceil(t.episodes / 2), t.episodes][i])}/${[1, Math.ceil(t.episodes / 2), t.episodes][i]})`}</li> })}
          </ol>
        </Card>
      )}
      {pv && (
        <Card title="Legacy mode">
          <p className="text-sm">You already won ({weekLabel(g, pv.victoryWeek)}). Keep building, or retire whenever you like. A second great interview with {legend.name} counts as a legacy goal.</p>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{LEGACY_GOALS.map((x) => { const wk = pv.legacy[x.id]; return <li key={x.id} className={cx(wk !== undefined ? 'text-good' : 'text-muted')}>{wk !== undefined ? '✓' : '○'} <b>{x.name}</b>: {x.description}</li> })}</ul>
          <Button className="mt-3" variant="danger" onClick={() => setConfirmRetire(true)}>Retire</Button>
          <Confirm open={confirmRetire} onClose={() => setConfirmRetire(false)} title="Retire now?" body="Your career ends here as a winner, with your legacy score." confirmLabel="Retire" onConfirm={() => dispatch({ type: 'retire' })} />
        </Card>
      )}
      {!pv && <Card title="The road to the Legend">
        <ol className="grid gap-2 sm:grid-cols-4">{arcSteps.map(([label, done, text], i) => <li key={label} className={cx('rounded-lg border p-2 text-xs', done ? 'border-good bg-good/10' : 'border-line')}><div className="text-2xl" aria-hidden>{['👀', '🎟️', '📅', '🎙️'][i]}</div><div className={cx('text-sm font-semibold', done ? 'text-good' : 'text-ink')}>{done ? '✓' : i + 1}. {label}</div>{!quick && <p className="mt-1 text-muted">{text}</p>}</li>)}</ol>
      </Card>}
      <Card>
        <p className="text-sm">The only way to win: <b>secure, record, complete and publish</b> a successful interview with {legend.name} on <i>your</i> show. Appearing on {legend.show}, topping the charts or getting rich don’t count, though they can help.</p>
      </Card>
      {quick && !pv && (
        <Card title="What to work on">
          <div className="grid grid-cols-3 gap-2">{weakest.map((c) => <Ring key={c.key} value={c.value} label={`${COMP_ICON[c.key] ?? ''} ${c.label.replace(/ \(.*\)/, '')}`} />)}</div>
          <p className="mt-3 text-xs text-muted">Tip: great interviews with 🏆 guests (people {legend.name} trusts) can earn a referral, the fastest way in.</p>
        </Card>
      )}
      {!quick && <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Access score: ${acc.score}`}>
          <div className="space-y-2">{acc.components.map((c) => <Meter key={c.key} label={`${c.label} (weight ${Math.round(c.weight * 100)}%)`} value={c.value} />)}</div>
        </Card>
        <Card title="Requirements">
          <ul className="space-y-1 text-sm">{acc.gates.map((gt, i) => <li key={i} className={cx(gt.met ? 'text-good' : 'text-muted')}>{gt.met ? '✓' : '○'} {gt.label}</li>)}</ul>
          <p className="mt-2 text-xs text-muted">You need every requirement above the paths, plus at least one path.</p>
          <p className="mt-1 text-xs text-muted">Final interview: satisfaction {finalRequirements(g).satisfaction}+ and quality {finalRequirements(g).quality}+{t ? `, and it has to cover ${t.profession.toLowerCase()}` : ''}.</p>
          {g.endgame.lastResponse && <p className="mt-3 rounded bg-panel2 p-2 text-sm">Last response: {g.endgame.lastResponse}</p>}
          {g.endgame.failedInterviews > 0 && <p className="mt-2 text-sm text-warn">Previous interviews that didn’t land: {g.endgame.failedInterviews}. Recovery is possible.</p>}
        </Card>
      </div>}
      <Card title={t && t.id !== 'broadcast' ? `${legend.name}’s network (people they trust)` : 'The inner circle (people the Legend trusts)'}>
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
        quick ? (
          <Card title="Make your request">
            {g.endgame.lastResponse && <p className="mb-2 rounded bg-panel2 p-2 text-sm">Last response: {g.endgame.lastResponse}</p>}
            <p className="mb-3 text-sm text-muted">Your producer drafts {known ? 'the terms their team hinted at' : 'respectful terms'}: {(known ? pref.location : 'theirStudio') === 'theirStudio' ? 'you travel to them' : 'they come to your studio'}, {(known ? pref.length : 'three') === 'three' ? 'a long-form conversation' : 'one focused hour'} on topics they love{(known ? pref.editorial : 'noEdits') === 'noEdits' ? ', no edits' : ', properly edited'}.</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" disabled={!acc.eligible} onClick={() => { const p = known ? pref : { location: 'theirStudio' as const, length: 'three' as const, editorial: 'noEdits' as const }; const r = dispatch({ type: 'legendRequest', terms: { location: p.location, length: p.length, topics: lg.interests.slice(0, 3), editorial: p.editorial } }); toast(r.message ?? '', r.ok ? 'good' : 'bad') }}>📨 Send the request</Button>
              {!acc.eligible && <Pill>Not yet eligible</Pill>}
              {g.week < g.endgame.cooldownUntil && <Pill tone="warn">Cooldown until {weekLabel(g, g.endgame.cooldownUntil)}</Pill>}
            </div>
            <p className="mt-2 text-xs text-muted">The big interview is the one you host yourself.</p>
          </Card>
        ) : <Card title="Make your request">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Location"><select className={inputCls} value={terms.location} onChange={(e) => setTerms({ ...terms, location: e.target.value as LegendTerms['location'] })}><option value="theirStudio">I’ll come to their studio</option><option value="yourStudio">Ask them to come to mine</option></select></Field>
            <Field label="Length"><select className={inputCls} value={terms.length} onChange={(e) => setTerms({ ...terms, length: e.target.value as LegendTerms['length'] })}><option value="three">Long-form (three hours)</option><option value="one">One hour</option></select></Field>
            <Field label="Editorial"><select className={inputCls} value={terms.editorial} onChange={(e) => setTerms({ ...terms, editorial: e.target.value as LegendTerms['editorial'] })}><option value="standard">Standard edit</option><option value="noEdits">Promise no edits</option></select></Field>
          </div>
          <p className="mt-2 text-xs text-muted">{known ? `Their team has hinted: ${pref.location === 'theirStudio' ? 'come to them' : 'they’d rather come to you'}, ${pref.length === 'three' ? 'long-form' : 'one hour'}, ${pref.editorial === 'noEdits' ? 'no edits' : 'a proper edit'}.` : 'Once they notice your show, their team will hint at what they prefer.'}</p>
          <div className="mt-3">
            <div className="mb-1 text-xs text-muted">Topics (publicly known interests: pick up to 3)</div>
            <div className="flex flex-wrap gap-1">{Array.from(new Set([...lg.interests, ...g.player.interests])).map((t) => { const on = terms.topics.includes(t); return <button key={t} aria-pressed={on} onClick={() => setTerms({ ...terms, topics: on ? terms.topics.filter((x) => x !== t) : [...terms.topics, t].slice(-3) })} className={cx('rounded-full border px-2 py-0.5 text-xs', on ? 'border-accent bg-accent text-on-accent' : 'border-line text-muted')}>{themeName(t)}</button> })}</div>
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
