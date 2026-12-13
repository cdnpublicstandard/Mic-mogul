import { VisualArt } from './VisualArt'
import { useGame } from '../../store/game'
import { GuestFace } from '../art'
import { Button, Card, Pill, money } from './kit'
import { guestById, themeName } from '../../engine/systems/util'
import { weekLabel } from '../../engine/systems/booking'
import type { GameState, PitchReason } from '../../engine/types'

const REASON: Record<PitchReason, { icon: string; label: string }> = {
  promo: { icon: '📣', label: 'Promoting a project' },
  grateful: { icon: '🤝', label: 'Remembers you' },
  rising: { icon: '📈', label: 'Rising star' },
  comeback: { icon: '🔄', label: 'Wants to tell their side' },
  agent: { icon: '💼', label: 'Agent pitch' },
  standIn: { icon: '🆘', label: 'Last-minute stand-in' },
}

/** Guests and agents pitching themselves to your show. */
export function PitchesCard() {
  const { game, dispatch, toast, selectGuest } = useGame()
  const g = game!
  const pitches = g.market?.pitches ?? []
  if (!pitches.length) return null
  return (
    <Card title={`📨 Pitches (${pitches.length})`}>
      <div className="grid gap-3 md:grid-cols-2">
        {pitches.map((p) => {
          const guest = guestById(g, p.guestId)
          if (!guest) return null
          const r = REASON[p.reason]
          return (
            <div key={p.id} className="flex gap-3 rounded-xl border border-line bg-panel2 p-3">
              <GuestFace g={g} guest={guest} size={44} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1"><button className="font-semibold underline-offset-2 hover:underline" onClick={() => selectGuest(guest.id)}>{guest.name}</button><Pill tone={p.reason === 'standIn' ? 'warn' : 'info'}><span aria-hidden>{r.icon} </span>{r.label}</Pill></div>
                <p className="text-xs text-muted">{p.text}</p>
                <p className="mt-1 text-xs">Records {weekLabel(g, p.recordWeek)} · {p.themes.map(themeName).join(', ') || 'their topics'} · {p.fee ? `fee ${money(p.fee)}` : 'no fee'} · answer {p.expires <= g.week ? 'this week' : `by ${weekLabel(g, p.expires)}`}</p>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="primary" onClick={() => { const res = dispatch({ type: 'acceptPitch', pitchId: p.id }); toast(res.message || (res.ok ? `Booked ${guest.name}.` : 'Could not book.'), res.ok ? 'good' : 'bad') }}>Book them</Button>
                  <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'declinePitch', pitchId: p.id })}>No thanks</Button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

/** A rival show calling you out. */
export function FeudCard() {
  const { game, dispatch, toast } = useGame()
  const g = game!
  const f = g.market?.feud
  if (!f) return null
  const say = (response: 'ignore' | 'fireBack' | 'truce') => { const r = dispatch({ type: 'feudResponse', response }); if (r.message) toast(r.message, 'info') }
  return (
    <Card title="🥊 A rival is calling you out">
      <div className="flex gap-3"><VisualArt category="environments" id="rival-studio" className="hidden h-16 w-28 shrink-0 rounded-lg sm:block" /><p className="text-sm">{f.text}</p></div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => say('fireBack')} title="Listeners love a feud: this week's episode gets extra attention. The industry thinks less of you, and the rivalry deepens.">🔥 Fire back</Button>
        <Button size="sm" onClick={() => say('truce')} title="Offer to bury the hatchet. The industry respects it, and they may become an ally who sends listeners your way.">🕊️ Offer a truce</Button>
        <Button size="sm" variant="ghost" onClick={() => say('ignore')} title="Rise above it. A little more professional; nothing else changes.">Ignore it</Button>
      </div>
    </Card>
  )
}

/** Rival big releases this week, by topic. */
export function rivalDropsThisWeek(g: GameState) {
  return (g.market?.drops ?? []).filter((d) => d.week === g.week).map((d) => ({ ...d, rival: g.competitors.find((c) => c.id === d.rivalId)?.name ?? 'A rival' }))
}
export function DropsNote({ g }: { g: GameState }) {
  const drops = rivalDropsThisWeek(g)
  if (!drops.length) return null
  return <p role="status" className="rounded-lg border border-warn/50 bg-panel2 p-2 text-xs"><span aria-hidden>📢 </span>{drops.map((d) => `${d.rival} releases a big ${themeName(d.themeId).toLowerCase()} episode this week`).join('; ')}. Episodes on the same topic will compete for attention.</p>
}
