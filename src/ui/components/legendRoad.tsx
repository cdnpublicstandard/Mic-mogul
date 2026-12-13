import { useGame } from '../../store/game'
import type { GameState } from '../../engine/types'
import { Button, Card, cx } from './kit'
import { LEGEND_ANSWERS, legendRoad, legendSegment, momentPending } from '../../engine/systems/legendRoad'
import { careerDisplay } from '../../engine/content/careerTargets'

/** The twelve steps to the final interview (spec §27), as a timeline. */
export function LegendRoadCard({ g }: { g: GameState }) {
  const steps = legendRoad(g)
  const current = steps.find((s) => !s.done)?.n ?? 13
  return (
    <Card title={`🛣️ The road to ${careerDisplay(g).name}`}>
      <ol className="grid gap-1.5 sm:grid-cols-2" aria-label="Twelve steps to the final interview">
        {steps.map((s) => (
          <li key={s.n} className={cx('rounded-lg p-2 text-sm', s.done ? 'bg-panel2/70' : s.n === current ? 'border border-accent bg-panel2' : 'text-muted')} aria-current={s.n === current ? 'step' : undefined}>
            <div className="flex items-center gap-2">
              <span aria-hidden className={cx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold', s.done ? 'bg-good text-[var(--on-accent)]' : s.n === current ? 'bg-accent text-[var(--on-accent)]' : 'bg-panel2')}>{s.done ? '✓' : s.n}</span>
              <b>{s.title}</b><span className="sr-only">{s.done ? ' (done)' : s.n === current ? ' (current step)' : ''}</span>
            </div>
            <div className="mt-0.5 pl-8 text-xs">{s.detail}</div>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[11px] text-muted">Steps are a guide to the story; only the access gates below decide whether a request can be made. Everything said around the final interview is fictional narration, never a quotation.</p>
    </Card>
  )
}

/** Inside the final interview: segment, what shaped the room, and the moment it turns to you. */
export function LegendInterviewPanel({ g }: { g: GameState }) {
  const { dispatch } = useGame()
  const s = g.activeInterview
  if (!s || !s.isLegend) return null
  const pending = momentPending(s)
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-accent px-2 py-0.5 font-semibold text-[var(--on-accent)]">{legendSegment(s)}</span>{s.startNotes?.length ? <span className="text-muted">The room: {s.startNotes.join(' ')}</span> : null}</div>
      {pending && s.moment && (
        <div role="region" aria-label="The conversation turns to you" className="rounded-lg border-2 border-accent2 bg-panel2 p-3 text-sm">
          <div className="font-semibold">🔄 The conversation turns to you</div>
          <p className="mt-1">{s.moment.question}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {LEGEND_ANSWERS.map((a) => <Button key={a.id} size="sm" variant={a.id === 'honest' ? 'primary' : 'subtle'} title={a.hint} onClick={() => dispatch({ type: 'turn', action: { kind: 'legendAnswer', answer: a.id } })}>{a.label}</Button>)}
          </div>
          <p className="mt-1 text-[11px] text-muted">This question comes from your own career. Nothing else can happen until you answer.</p>
        </div>
      )}
    </div>
  )
}

export function LegendEpilogue({ g }: { g: GameState }) {
  const lines = g.endgame.road?.epilogue ?? []
  if (!lines.length) return null
  return (
    <div className="mt-4 rounded-lg bg-panel2 p-3 text-left text-sm">
      <h2 className="mb-1 text-sm font-semibold">What it changed</h2>
      <ul className="list-disc space-y-0.5 pl-5">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
    </div>
  )
}
