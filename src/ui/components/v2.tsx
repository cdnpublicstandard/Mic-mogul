import type { GameState, GuestTerms, StanceTally, TopicPhase } from '../../engine/types'
import { PHASE_HINT, PHASE_LABEL, readTopic } from '../../engine/systems/topics'
import { termsSummary } from '../../engine/systems/contracts'
import { FRAMING_HINT, FRAMING_LABEL, framingOf } from '../../engine/systems/framing'
import { cx } from './kit'

export const PHASE_ICON: Record<TopicPhase, string> = { breaking: '🚨', hot: '🔥', steady: '', saturated: '🥱', cold: '🧊' }
const PHASE_CLS: Record<TopicPhase, string> = { breaking: 'text-accent2', hot: 'text-warn', steady: 'text-muted', saturated: 'text-muted', cold: 'text-muted' }

/** Small "Breaking / Hot / Oversaturated / Cold" tag for a topic. Nothing for steady topics. */
export function TopicBadge({ g, themeId, always = false }: { g: GameState; themeId: string; always?: boolean }) {
  const r = readTopic(g, themeId)
  if (r.phase === 'steady' && !always) return null
  return <span title={PHASE_HINT[r.phase]} className={cx('ml-1 whitespace-nowrap text-[10px] font-semibold', PHASE_CLS[r.phase])}>{PHASE_ICON[r.phase]} {PHASE_LABEL[r.phase]}</span>
}

export function topicIcon(g: GameState, themeId: string): string {
  return PHASE_ICON[readTopic(g, themeId).phase]
}

/** The negotiated agreement for a booking. */
export function TermsList({ terms, week, compact = false }: { terms?: GuestTerms; week: number; compact?: boolean }) {
  const lines = termsSummary(terms, week)
  if (!lines.length) return compact ? null : <p className="text-xs text-muted">No special conditions.</p>
  return (
    <ul className={cx('text-xs', compact ? 'flex flex-wrap gap-1' : 'space-y-0.5')} aria-label="Agreed terms">
      {lines.map((l) => <li key={l} className={compact ? 'rounded-full bg-panel2 px-2 py-0.5' : ''}>📝 {l}</li>)}
    </ul>
  )
}

/** How the conversation will read politically, from what the host actually did. */
export function FramingRead({ stance }: { stance?: StanceTally }) {
  const f = framingOf(stance)
  return (
    <div className="text-xs">
      <div className="font-semibold">How it reads: {FRAMING_LABEL[f]}</div>
      <p className="text-muted">{FRAMING_HINT[f]}</p>
    </div>
  )
}
