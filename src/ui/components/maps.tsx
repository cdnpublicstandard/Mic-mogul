import { useState } from 'react'
import { useGame } from '../../store/game'
import type { GameState } from '../../engine/types'
import { Card, Empty, Pill, cx } from './kit'
import { STAGES } from '../../engine/systems/stages'
import { VENTURE_BY_ID } from '../../engine/content/ventures'
import { upcomingBookings } from '../../engine/systems/booking'
import { classifyStory } from '../../engine/systems/newsroom'
import { careerDisplay } from '../../engine/content/careerTargets'
import { guestById } from '../../engine/systems/util'

const wk = (w: number) => `Y${Math.floor(w / 52) + 1} W${(w % 52) + 1}`

// ---------- relationship map (spec §28) ----------

/** You in the middle; the people you know around you, closer the more they trust you. */
export function RelationshipMap({ g, limit = 24 }: { g: GameState; limit?: number }) {
  const { selectGuest, go } = useGame()
  const [focus, setFocus] = useState<string | null>(null)
  const known = Object.values(g.relationships)
    .filter((r) => r.targetId !== g.endgame.legendGuestId && guestById(g, r.targetId) && (r.memories.length > 0 || Math.abs(r.trust) >= 5))
    .sort((a, b) => Math.abs(b.trust) + b.friendship / 2 - (Math.abs(a.trust) + a.friendship / 2))
    .slice(0, limit)
  if (!known.length) return <Card title="🕸️ Relationship map"><Empty>Interview guests and talk to people: they will appear here, closer the more they trust you.</Empty></Card>
  const C = 170
  const nodes = known.map((r, i) => {
    const guest = guestById(g, r.targetId)!
    const t = Math.max(-100, Math.min(100, r.trust))
    const dist = 150 - ((t + 100) / 200) * 105
    const a = (i / known.length) * Math.PI * 2 - Math.PI / 2
    return { r, guest, x: C + Math.cos(a) * dist, y: C + Math.sin(a) * dist, tone: t > 30 ? 'var(--good)' : t < -10 ? 'var(--bad)' : 'var(--muted)' }
  })
  const f = nodes.find((n) => n.guest.id === focus)
  const open = (id: string) => { selectGuest(id); go('guests') }
  return (
    <Card title="🕸️ Relationship map">
      <div className="grid gap-3 md:grid-cols-[minmax(0,360px)_1fr]">
        <svg viewBox="0 0 340 340" className="w-full max-w-[360px]" role="group" aria-label="Relationship map: people closer to the centre trust you more">
          {[45, 90, 135].map((rad) => <circle key={rad} cx={C} cy={C} r={rad} fill="none" stroke="var(--line)" strokeDasharray="3 4" />)}
          {nodes.map((n) => <line key={`l${n.guest.id}`} x1={C} y1={C} x2={n.x} y2={n.y} stroke={n.tone} strokeOpacity={n.guest.id === focus ? 0.9 : 0.25} strokeWidth={1 + Math.max(0, n.r.friendship) / 40} />)}
          <circle cx={C} cy={C} r={20} fill="var(--accent)" />
          <text x={C} y={C + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--on-accent)">You</text>
          {nodes.map((n) => (
            <g key={n.guest.id} role="button" tabIndex={0} aria-label={`${n.guest.name}, trust ${Math.round(n.r.trust)}${n.guest.isLegendCircle ? `, close to ${careerDisplay(g).name}` : ''}`}
              onMouseEnter={() => setFocus(n.guest.id)} onFocus={() => setFocus(n.guest.id)} onClick={() => open(n.guest.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(n.guest.id) } }} className="cursor-pointer">
              <circle cx={n.x} cy={n.y} r={n.guest.id === focus ? 15 : 12} fill="var(--panel2)" stroke={n.guest.isLegendCircle ? 'var(--accent2)' : n.tone} strokeWidth={n.guest.isLegendCircle ? 3 : 2} />
              <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--ink)">{n.guest.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</text>
            </g>
          ))}
        </svg>
        <div className="text-sm">
          {f ? (
            <div className="rounded-lg bg-panel2 p-2">
              <b>{f.guest.name}</b> <span className="text-xs text-muted">{f.guest.title}</span>
              <div className="mt-1 flex flex-wrap gap-1 text-xs"><Pill tone={f.r.trust > 30 ? 'good' : f.r.trust < -10 ? 'bad' : undefined}>trust {Math.round(f.r.trust)}</Pill><Pill>respect {Math.round(f.r.respect)}</Pill><Pill>friendship {Math.round(f.r.friendship)}</Pill>{f.guest.isLegendCircle && <Pill tone="info">close to {careerDisplay(g).name}</Pill>}</div>
              {f.r.memories.length > 0 && <p className="mt-1 text-xs text-muted">Remembers: {f.r.memories[f.r.memories.length - 1].text}</p>}
            </div>
          ) : <p className="text-xs text-muted">Hover or tab to a person to see how they feel about you; select them to open their profile.</p>}
          <ul className="mt-2 grid grid-cols-1 gap-x-3 text-xs sm:grid-cols-2" aria-label="People on the map">
            {nodes.map((n) => <li key={n.guest.id}><button className={cx('text-left hover:underline', n.guest.id === focus && 'font-semibold')} onClick={() => open(n.guest.id)} onFocus={() => setFocus(n.guest.id)}>{n.guest.name}</button> <span className={n.r.trust > 30 ? 'text-good' : n.r.trust < -10 ? 'text-bad' : 'text-muted'}>{Math.round(n.r.trust)}</span></li>)}
          </ul>
          <p className="mt-2 text-[11px] text-muted">Green: trusts you (30+). Red: distrusts you. Gold ring: close to {careerDisplay(g).name}. Line thickness: friendship.</p>
        </div>
      </div>
    </Card>
  )
}

// ---------- career timeline ----------

export interface TimelineItem { week: number; icon: string; text: string; tone?: 'good' | 'bad' | 'accent' }

export function timelineItems(g: GameState): TimelineItem[] {
  const items: TimelineItem[] = []
  if (g.episodes[0]) items.push({ week: g.episodes[0].week, icon: '🎙️', text: `First episode: “${g.episodes[0].title}”` })
  g.career?.reached.forEach((w, i) => { if (i > 0 && w !== null && w !== undefined) items.push({ week: w, icon: STAGES[i].icon, text: `Became a ${STAGES[i].name.toLowerCase()}`, tone: 'accent' }) })
  for (const v of g.ventures ?? []) items.push({ week: v.since, icon: VENTURE_BY_ID[v.id]?.icon ?? '🏗️', text: `Launched the ${VENTURE_BY_ID[v.id]?.name.toLowerCase() ?? 'venture'}` })
  const best = [...g.episodes].sort((a, b) => b.metrics.quality - a.metrics.quality)[0]
  if (best && g.episodes.length > 3) items.push({ week: best.week, icon: '⭐', text: `Best episode so far: “${best.title}” (quality ${Math.round(best.metrics.quality)})`, tone: 'good' })
  const seen = new Set<string>()
  for (const l of g.log) {
    if (l.kind !== 'milestone') continue
    const key = l.text.slice(0, 40)
    if (seen.has(key)) continue
    seen.add(key)
    items.push({ week: l.week, icon: '🌟', text: l.text, tone: 'accent' })
  }
  for (const c of g.crises.filter((x) => x.status !== 'active').slice(-5)) items.push({ week: (c as { week?: number }).week ?? 0, icon: '🔥', text: `Crisis: ${c.title}`, tone: 'bad' })
  return items.sort((a, b) => a.week - b.week)
}

export function CareerTimeline({ g }: { g: GameState }) {
  const [all, setAll] = useState(false)
  const items = timelineItems(g)
  const shown = all ? items : items.slice(-12)
  return (
    <Card title="🧭 Career timeline" actions={items.length > 12 ? <button className="text-xs underline" onClick={() => setAll(!all)}>{all ? 'Latest only' : `Show all ${items.length}`}</button> : undefined}>
      {items.length === 0 ? <Empty>Your story starts with your first episode.</Empty> : (
        <ol className="relative ml-3 space-y-2 border-l-2 border-line pl-4" aria-label="Career timeline">
          {shown.map((it, i) => (
            <li key={i} className="relative text-sm">
              <span aria-hidden className="absolute -left-[27px] top-0 flex h-5 w-5 items-center justify-center rounded-full bg-panel2 text-xs">{it.icon}</span>
              <span className="mr-2 text-xs text-muted">{wk(it.week)}</span>
              <span className={cx(it.tone === 'good' && 'text-good', it.tone === 'bad' && 'text-bad', it.tone === 'accent' && 'font-semibold')}>{it.text}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

// ---------- booking calendar ----------

export function BookingCalendar({ g, weeks = 8 }: { g: GameState; weeks?: number }) {
  const { selectGuest, go } = useGame()
  const books = upcomingBookings(g)
  const events = (g.events ?? []).filter((e) => e.stage === 'accepted' && e.eventWeek >= g.week)
  const cols = Array.from({ length: weeks }, (_, i) => g.week + i)
  const legend = careerDisplay(g)
  return (
    <Card title="📅 Booking calendar">
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-8" role="list" aria-label={`The next ${weeks} weeks`}>
        {cols.map((w) => {
          const bs = books.filter((b) => (w === g.week ? b.week <= w : b.week === w))
          const es = events.filter((e) => e.eventWeek === w)
          return (
            <div key={w} role="listitem" className={cx('min-h-20 rounded-lg border p-1.5 text-xs', w === g.week ? 'border-accent bg-panel2' : 'border-line')}>
              <div className="mb-1 font-semibold">{w === g.week ? 'This week' : wk(w)}</div>
              {bs.length === 0 && es.length === 0 && <div className="text-muted">Free</div>}
              {bs.map((b) => {
                const gu = guestById(g, b.guestId)
                const name = b.isLegend ? legend.name : gu?.name ?? 'Guest'
                return <button key={b.id} className={cx('mb-0.5 block w-full truncate rounded px-1 text-left', b.isLegend ? 'bg-accent text-[var(--on-accent)]' : 'bg-panel2 hover:underline')} onClick={() => { if (!b.isLegend && gu) { selectGuest(gu.id); go('guests') } else go('objective') }} title={name}>{b.isLegend ? '🏆 ' : b.coGuestIds?.length ? '👥 ' : '🎤 '}{name}</button>
              })}
              {es.map((e) => <div key={e.id} className="mb-0.5 truncate rounded bg-panel2 px-1" title={e.title}>📅 {e.title}</div>)}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

// ---------- breaking news alert ----------

export function BreakingAlert({ g }: { g: GameState }) {
  const { go } = useGame()
  const [dismissed, setDismissed] = useState<number | null>(null)
  if (dismissed === g.week || g.config.playStyle === 'quick') return null
  const s = g.newsroom?.stories.find((x) => x.week === g.week && classifyStory(g, x).bucket === 'breaking')
  if (!s) return null
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 border-b border-line bg-panel2 px-3 py-1 text-xs">
      <span className="rounded bg-bad px-1.5 py-0.5 font-bold text-[var(--on-accent)]">🚨 Breaking</span>
      <span className="min-w-0 flex-1 truncate">{s.title} <span className="text-muted">({s.provenance === 'simulated' ? 'simulated story' : 'from a listed source'})</span></span>
      <button className="underline" onClick={() => go('news')}>Open the newsroom</button>
      <button aria-label="Dismiss breaking news" onClick={() => setDismissed(g.week)}>✕</button>
    </div>
  )
}
