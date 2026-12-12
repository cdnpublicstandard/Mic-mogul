import { useState } from 'react'
import { useGame } from '../../store/game'
import { Button, Card, Field, Pill, Slider, inputCls } from '../components/kit'
import { ACTIVITY_LABELS, plannedHours, validatePlan, weeklyEnergyChange, WORK_ACTIVITIES } from '../../engine/systems/personal'
import { HOURS_PER_EPISODE } from '../../engine/config'
import { dayJobIncome } from '../../engine/systems/finance'
import { SKILLS, type Skill, type TimeActivity, type TimeAllocation } from '../../engine/types'
import { PLATFORMS } from '../../engine/content/categories'

const HINTS: Record<TimeActivity, string> = {
  dayJob: 'Steady income, but eats your week.',
  recording: `${HOURS_PER_EPISODE} hours per episode you can publish this week.`,
  research: 'Preparation for guests booked in the next 3 weeks; builds research & fact-checking.',
  networking: 'Meet guests and agents; improves booking odds and industry reputation.',
  marketing: 'More people hear about each episode.',
  business: 'Trims expenses and attracts sponsors.',
  training: 'Improves your chosen focus skill.',
  family: 'Keeps relationships stable and reduces stress.',
  health: 'Exercise: health up, stress down.',
  rest: 'Recover energy. Too little rest leads to burnout.',
}

export function Planner() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const [plan, setPlan] = useState<TimeAllocation>({ ...g.timePlan })
  const total = plannedHours(plan)
  const err = validatePlan(g, plan)
  const work = WORK_ACTIVITIES.reduce((s, a) => s + plan[a], 0)
  const set = (k: TimeActivity, v: number) => setPlan({ ...plan, [k]: v })
  const changed = JSON.stringify(plan) !== JSON.stringify(g.timePlan)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Weekly planner</h1>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={`Time budget: ${total} / ${g.config.weeklyHours} hours`} className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(ACTIVITY_LABELS) as TimeActivity[]).filter((k) => k !== 'dayJob' || g.player.hasDayJob).map((k) => (
              <Slider key={k} label={ACTIVITY_LABELS[k]} min={0} max={k === 'dayJob' ? 50 : 40} value={plan[k]} suffix="h" onChange={(v) => set(k, v)} hint={HINTS[k]} />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Pill tone={work > 55 ? 'bad' : work > 45 ? 'warn' : 'good'}>Work hours: {work}</Pill>
            <Pill>Episodes possible: {Math.floor(plan.recording / HOURS_PER_EPISODE)}</Pill>
            {(() => { const e = Math.round(weeklyEnergyChange(plan) - 8 * Math.floor(plan.recording / HOURS_PER_EPISODE)); return <Pill tone={e < 0 ? 'bad' : 'good'}>Energy per week: {e >= 0 ? '+' : ''}{e} (after publishing)</Pill> })()}
            {plan.rest < 6 && <Pill tone="bad">Very little rest</Pill>}
            {g.player.hasDayJob && <Pill>Day job pays ~${Math.round((dayJobIncome(g) / Math.max(1, g.timePlan.dayJob)) * plan.dayJob)}/wk</Pill>}
          </div>
          {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
          <div className="mt-4 flex gap-2">
            <Button variant="primary" disabled={!!err || !changed} onClick={() => { const r = dispatch({ type: 'setPlan', plan }); toast(r.ok ? 'Plan saved.' : r.message ?? 'Error', r.ok ? 'good' : 'bad') }}>Save plan</Button>
            <Button onClick={() => setPlan({ ...g.timePlan })} disabled={!changed}>Reset</Button>
          </div>
          <p className="mt-3 text-xs text-muted">Over 45 hours of work raises stress. Sustained stress causes burnout, which forces you to stop working for two weeks.</p>
        </Card>
        <div className="space-y-4">
          <Card title="Training focus">
            <Field label="Skill to train">
              <select className={inputCls} value={String(g.flags.trainingFocus)} onChange={(e) => dispatch({ type: 'setTrainingFocus', skill: e.target.value as Skill })}>
                {SKILLS.map((s) => <option key={s} value={s}>{s.replace(/([A-Z])/g, ' $1').toLowerCase()} ({g.player.skills[s]})</option>)}
              </select>
            </Field>
          </Card>
          <Card title="Paid marketing">
            <Slider label="Weekly ad budget" min={0} max={Math.max(2000, Math.round(g.finance.marketingBudget * 2))} step={50} value={g.finance.marketingBudget} suffix="$" onChange={(v) => dispatch({ type: 'setMarketingBudget', amount: v })} hint="Diminishing returns: reach grows with the square root of spend." />
          </Card>
          <Card title="Employment">
            {g.player.hasDayJob ? (
              <Button variant="danger" onClick={() => { const r = dispatch({ type: 'quitDayJob' }); toast(r.message ?? 'You quit your day job.', 'info'); setPlan({ ...useGame.getState().game!.timePlan }) }}>Quit day job</Button>
            ) : (
              <Button onClick={() => { dispatch({ type: 'findDayJob' }); setPlan({ ...useGame.getState().game!.timePlan }) }}>Take a day job</Button>
            )}
          </Card>
          <Card title="Distribution & memberships">
            <div className="mb-2 flex flex-wrap gap-1">
              {PLATFORMS.map((p) => <button key={p.id} aria-pressed={g.podcast.platforms.includes(p.id)} onClick={() => dispatch({ type: 'togglePlatform', platform: p.id })} className={`rounded-md border px-2 py-1 text-xs ${g.podcast.platforms.includes(p.id) ? 'border-accent' : 'border-line text-muted'}`}>{p.name}</button>)}
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!g.flags.membershipsEnabled} onChange={() => dispatch({ type: 'toggleMemberships' })} /> Paid memberships ($5/mo, loyal fans only)</label>
          </Card>
        </div>
      </div>
    </div>
  )
}
