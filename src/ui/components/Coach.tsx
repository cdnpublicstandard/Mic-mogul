import { useState } from 'react'
import { useGame } from '../../store/game'
import { coachSteps } from '../coach'
import { Button, cx } from './kit'

/** Guided first-week tour, pinned above the current screen until finished or hidden. */
export function Coach() {
  const { game, coachVisited, coachHidden, setCoachHidden, go, screen } = useGame()
  const [open, setOpen] = useState(false)
  if (!game || coachHidden) return null
  const steps = coachSteps(game, coachVisited)
  const doneCount = steps.filter((s) => s.done).length
  const current = steps.find((s) => !s.done)
  if (!current) {
    return (
      <section aria-label="Guided tour" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-good/60 bg-panel p-3 text-sm">
        <span aria-hidden className="text-xl">🎉</span>
        <p className="flex-1"><b>Tour complete.</b> You have booked, recorded, published and survived a week. From here, climb the guest ladder and build toward the big interview.</p>
        <Button size="sm" variant="primary" onClick={() => setCoachHidden(true)}>Close tour</Button>
      </section>
    )
  }
  const n = steps.indexOf(current) + 1
  return (
    <section aria-label="Guided tour" className="mb-4 rounded-xl border border-accent/60 bg-panel p-3">
      <div className="flex flex-wrap items-start gap-3">
        <div aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-on-accent">{n}</div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] text-muted">First week guide · step {n} of {steps.length} · {doneCount} done</div>
          <h2 className="text-base font-semibold">{current.title}</h2>
          <p className="mt-0.5 text-sm text-ink/90">{current.body}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {screen !== current.screen && <Button size="sm" variant="primary" onClick={() => go(current.screen)}>{current.action} →</Button>}
            <Button size="sm" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide steps' : 'All steps'}</Button>
            <Button size="sm" variant="ghost" onClick={() => setCoachHidden(true)}>Skip tour</Button>
          </div>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-panel2" aria-hidden><div className="h-full bg-accent transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
      {open && (
        <ol className="mt-3 space-y-1 text-sm">
          {steps.map((s, i) => (
            <li key={s.id} className={cx('flex items-center gap-2', s.done ? 'text-good' : s === current ? 'text-ink' : 'text-muted')}>
              <span aria-hidden className="w-5 text-center">{s.done ? '✓' : i + 1}</span>
              <button className="text-left underline-offset-2 hover:underline" onClick={() => go(s.screen)}>{s.title}</button>
              <span className="sr-only">{s.done ? '(done)' : '(to do)'}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
