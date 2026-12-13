import type { QRGuest, QRTurn } from '../engine/quickRun'

export type Expr = 'neutral' | 'happy' | 'laugh' | 'think' | 'annoyed' | 'shocked' | 'nervous'

/** How a guest looks right now, from the last thing that happened on air. */
export function exprFor(g: Pick<QRGuest, 'quirk'>, last: QRTurn | undefined, bombshell: boolean): Expr {
  if (bombshell) return 'shocked'
  if (!last) return g.quirk === 'nervous' ? 'nervous' : g.quirk === 'deadpan' ? 'neutral' : 'happy'
  if (last.bombshell === 'rode-bad') return 'annoyed'
  if (last.mood === 'bad') return 'annoyed'
  if (last.mood === 'good') return last.clip || last.move === 'play' || last.story ? 'laugh' : 'happy'
  return last.move === 'ideas' || last.move === 'digging' ? 'think' : 'neutral'
}

