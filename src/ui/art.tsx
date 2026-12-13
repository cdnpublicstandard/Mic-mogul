// Original procedural artwork: guest portraits, show covers and the studio room.
// Everything is drawn from shapes and seeded by ids, so the same guest always looks the same.
// Licensed real people never get a drawn face (initials only), so nothing implies a likeness.
import type { GameState, Guest, Podcast } from '../engine/types'
import { EQUIPMENT_BY_ID } from '../engine/content/economy'
import { LEGEND, legendDisplay } from '../engine/licensing'
import { targetArt, targetFor } from '../engine/content/careerTargets'
import { portraitPath, studioLayers, visualPath } from './visualAssets'

export function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

export function shade(hex: string, amt: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))))
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

const SKIN = ['#f6d7c3', '#eec1a0', '#d9a27c', '#b97d56', '#8d5a3b', '#5e3b27']
const HAIR = ['#1f1a17', '#3b2a20', '#6b4a2f', '#a8743f', '#d9b26f', '#b9b4ad', '#7a2e1f', '#2f3b52']
const SHIRT = ['#2563eb', '#0f766e', '#9333ea', '#be123c', '#ca8a04', '#334155', '#059669', '#c2410c', '#0369a1', '#4d7c0f']
const CATEGORY_BG: Record<string, string> = {
  scientist: '#1e3a5f', academic: '#283b5c', medical: '#134e4a', tech: '#1e293b', entrepreneur: '#3f2d14', investor: '#3a3216',
  comedian: '#5b1f4a', actor: '#4a1d3f', musician: '#3b1d5c', athlete: '#14532d', politician: '#3f1d1d', activist: '#4a2a12',
  journalist: '#27303f', author: '#3d2f22', podcaster: '#2d2350', influencer: '#4c1d55', veteran: '#2c3a22', executive: '#1f2937',
}

export function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') }

/** Seeded cartoon portrait. `legend` adds a gold ring. Real (licensed) people get initials only. */
export function GuestPortrait({ guest, size = 48, legend = false, label, mood }: { guest: Pick<Guest, 'id' | 'name' | 'category' | 'isReal'>; size?: number; legend?: boolean; label?: string; mood?: 'good' | 'ok' | 'bad' }) {
  const h = hash(guest.id)
  const bg = CATEGORY_BG[guest.category] ?? shade(SHIRT[h % SHIRT.length], -0.6)
  const ring = legend ? '#f5b301' : 'transparent'
  const title = label ?? guest.name
  if (guest.isReal) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title} className="shrink-0">
        <circle cx="32" cy="32" r="31" fill={bg} stroke={ring} strokeWidth="2" />
        <text x="32" y="39" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif">{initials(guest.name)}</text>
      </svg>
    )
  }
  // original illustrated portrait (fictional guests only; never real people or the Legend)
  const illustration = portraitPath(guest)
  if (illustration) {
    const outline = legend ? '#f5b301' : mood === 'good' ? 'var(--good)' : mood === 'bad' ? 'var(--bad)' : undefined
    return <span className="inline-flex shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size, outline: outline ? `2px solid ${outline}` : undefined, background: bg }}><img alt={title} src={illustration} width={size} height={size} className="h-full w-full object-cover" loading="lazy" decoding="async" /></span>
  }
  const skin = SKIN[h % SKIN.length]
  const hair = HAIR[(h >>> 4) % HAIR.length]
  const shirt = SHIRT[(h >>> 8) % SHIRT.length]
  const style = (h >>> 12) % 7
  const glasses = (h >>> 15) % 4 === 0
  const beard = (h >>> 17) % 5 === 0
  const mouth = mood === 'good' ? 1 : mood === 'bad' ? 3 : (h >>> 19) % 3
  const earrings = (h >>> 21) % 6 === 0
  const id = `p${h.toString(36)}`
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title} className="shrink-0">
      <defs><clipPath id={id}><circle cx="32" cy="32" r="31" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect width="64" height="64" fill={bg} />
        <circle cx="50" cy="14" r="16" fill={shade(bg, 0.12)} />
        {style === 1 && <path d="M15 30 Q14 54 22 60 L42 60 Q50 54 49 30 Z" fill={hair} />}
        <path d="M10 64 Q12 46 32 45 Q52 46 54 64 Z" fill={shirt} />
        <path d="M27 45 L32 52 L37 45 Z" fill={shade(shirt, 0.35)} />
        <rect x="28" y="36" width="8" height="10" rx="3" fill={shade(skin, -0.12)} />
        <ellipse cx="32" cy="29" rx="12" ry="14" fill={skin} />
        {earrings && <><circle cx="20" cy="33" r="1.6" fill="#f5c542" /><circle cx="44" cy="33" r="1.6" fill="#f5c542" /></>}
        {style === 0 && <path d="M20 26 Q20 13 32 13 Q44 13 44 26 Q40 19 32 19 Q24 19 20 26 Z" fill={hair} />}
        {style === 1 && <path d="M19 30 Q17 12 32 12 Q47 12 45 30 Q42 18 32 18 Q22 18 19 30 Z" fill={hair} />}
        {style === 2 && <><circle cx="32" cy="11" r="6" fill={hair} /><path d="M20 25 Q21 14 32 14 Q43 14 44 25 Q38 18 32 18 Q26 18 20 25 Z" fill={hair} /></>}
        {style === 3 && [20, 25, 31, 37, 43, 22, 42].map((x, i) => <circle key={i} cx={x} cy={i < 5 ? 17 + (i % 2) * 2 : 24} r="5.5" fill={hair} />)}
        {style === 5 && <path d="M20 25 Q19 13 33 13 Q45 14 44 24 L36 19 Q28 22 20 25 Z" fill={hair} />}
        {style === 6 && <path d="M21 22 Q22 15 32 15 Q42 15 43 22 Q38 19 32 19 Q26 19 21 22 Z" fill={hair} opacity="0.75" />}
        {beard && <path d="M21 31 Q22 44 32 44 Q42 44 43 31 Q40 39 32 39 Q24 39 21 31 Z" fill={hair} />}
        <path d="M24 25 h5 M35 25 h5" stroke={shade(hair, -0.2)} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="27" cy="29" r="1.5" fill="#1b1b1b" /><circle cx="37" cy="29" r="1.5" fill="#1b1b1b" />
        {glasses && <g fill="none" stroke="#1b1b1b" strokeWidth="1.2"><circle cx="27" cy="29" r="4" /><circle cx="37" cy="29" r="4" /><path d="M31 29 h2" /></g>}
        {mouth === 0 && <path d="M28 36 Q32 39 36 36" stroke="#7a3b2e" strokeWidth="1.4" fill="none" strokeLinecap="round" />}
        {mouth === 1 && <path d="M28 35.5 Q32 40 36 35.5 Z" fill="#7a3b2e" />}
        {mouth === 2 && <path d="M29 36.5 h6" stroke="#7a3b2e" strokeWidth="1.4" strokeLinecap="round" />}
        {mouth === 3 && <path d="M28 38 Q32 34.5 36 38" stroke="#7a3b2e" strokeWidth="1.4" fill="none" strokeLinecap="round" />}
      </g>
      <circle cx="32" cy="32" r="31" fill="none" stroke={ring} strokeWidth="2.5" />
    </svg>
  )
}

/** Square cover art for the show (or one episode of it). */
export function ShowCover({ podcast, size = 96, episode, className }: { podcast: Pick<Podcast, 'name' | 'logoColor' | 'logoGlyph' | 'format'>; size?: number; episode?: number; className?: string }) {
  const h = hash(podcast.name + (episode ?? ''))
  const base = /^#[0-9a-f]{6}$/i.test(podcast.logoColor) ? podcast.logoColor : '#f59e0b'
  const dark = shade(base, -0.72)
  const mid = shade(base, -0.35)
  const pattern = hash(podcast.name) % 4
  const words = podcast.name.toUpperCase().split(/\s+/)
  const lines: string[] = []
  for (const w of words) { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= 14) lines[lines.length - 1] = last + ' ' + w; else lines.push(w) }
  const shown = lines.slice(0, 2)
  const id = `c${h.toString(36)}`
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${podcast.name} cover${episode ? `, episode ${episode}` : ''}`} className={className}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={mid} /><stop offset="1" stopColor={dark} /></linearGradient></defs>
      <rect width="100" height="100" rx="10" fill={`url(#${id})`} />
      {pattern === 0 && [18, 28, 38, 48].map((r) => <circle key={r} cx="74" cy="30" r={r} fill="none" stroke={base} strokeOpacity="0.28" strokeWidth="3" />)}
      {pattern === 1 && Array.from({ length: 16 }, (_, i) => { const hh = 6 + ((h >>> (i % 24)) % 26); return <rect key={i} x={8 + i * 5.4} y={42 - hh / 2} width="3" height={hh} rx="1.5" fill={base} opacity="0.45" /> })}
      {pattern === 2 && Array.from({ length: 6 }, (_, i) => <path key={i} d={`M-10 ${20 + i * 12} L110 ${-20 + i * 12}`} stroke={base} strokeOpacity="0.22" strokeWidth="5" />)}
      {pattern === 3 && Array.from({ length: 25 }, (_, i) => <circle key={i} cx={12 + (i % 5) * 19} cy={10 + Math.floor(i / 5) * 12} r={1.5 + ((h >>> i) % 3)} fill={base} opacity="0.35" />)}
      <circle cx="26" cy="34" r="17" fill={base} />
      <text x="26" y="41" textAnchor="middle" fontSize={podcast.logoGlyph.length > 1 ? 15 : 20} fontWeight="900" fill="#111" fontFamily="system-ui, sans-serif">{podcast.logoGlyph}</text>
      {shown.map((l, i) => <text key={i} x="8" y={72 + i * 12 - (shown.length - 1) * 6} fontSize={l.length > 11 ? 8.5 : 10.5} fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif" letterSpacing="0.3">{l}</text>)}
      <rect x="8" y="86" width="22" height="2" rx="1" fill={base} />
      {episode != null && <g><rect x="66" y="8" width="28" height="14" rx="7" fill="#fff" opacity="0.92" /><text x="80" y="18" textAnchor="middle" fontSize="8" fontWeight="800" fill={dark} fontFamily="system-ui, sans-serif">EP {episode}</text></g>}
    </svg>
  )
}

type Kind = 'microphone' | 'camera' | 'computer' | 'lighting' | 'interface' | 'software' | 'acoustics' | 'furniture' | 'remote' | 'broadcast' | 'facility'
function bestOf(owned: string[], kind: Kind) {
  let best: { id: string; quality: number } | null = null
  for (const id of owned) { const e = EQUIPMENT_BY_ID[id]; if (e && e.kind === kind && (!best || e.quality > best.quality)) best = { id, quality: e.quality } }
  return best?.id ?? null
}

/** The player's studio as a room: what you own appears in it. */
function ClassicStudioScene({ g, className }: { g: Pick<GameState, 'studioLevel' | 'equipment' | 'podcast'>; className?: string }) {
  const own = new Set(g.equipment)
  const lvl = g.studioLevel
  const accent = /^#[0-9a-f]{6}$/i.test(g.podcast.logoColor) ? g.podcast.logoColor : '#f59e0b'
  const wall = ['#d8c9b0', '#9fb0bf', '#2b3240', '#262b36', '#1f2430', '#1a1f2b', '#151a24'][lvl - 1] ?? '#262b36'
  const floor = lvl <= 2 ? '#8a6a4a' : '#3a3f4b'
  const mic = bestOf(g.equipment, 'microphone')
  const micCount = Math.min(4, Math.max(1, [...own].filter((id) => EQUIPMENT_BY_ID[id]?.kind === 'microphone').length))
  const cam = bestOf(g.equipment, 'camera')
  const light = bestOf(g.equipment, 'lighting')
  const comp = bestOf(g.equipment, 'computer')
  const acoustic = bestOf(g.equipment, 'acoustics')
  const desk = own.has('signature-set-branding-wall') || own.has('designer-set-build') ? 'set' : own.has('studio-desk-chairs') ? 'desk' : 'table'
  const onAir = lvl >= 3 || own.has('streaming-encoder')
  const micBig = mic && mic !== 'laptop-mic-built-in-'
  return (
    <svg viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Your studio: level ${lvl}, ${g.equipment.length} pieces of gear`} className={className}>
      <rect width="320" height="170" fill={wall} />
      <rect y="128" width="320" height="42" fill={floor} />
      {lvl <= 2 && <g><rect x="22" y="22" width="62" height="48" rx="3" fill="#bfe3f5" stroke="#f4efe6" strokeWidth="4" /><path d="M53 22 v48 M22 46 h62" stroke="#f4efe6" strokeWidth="3" /></g>}
      {lvl === 1 && <g><rect x="232" y="96" width="80" height="34" rx="6" fill="#6b7fa8" /><rect x="236" y="88" width="30" height="14" rx="5" fill="#eef" /></g>}
      {acoustic === 'blankets-pillows' && <path d="M100 18 h120 v6 q-10 30 0 60 h-120 q10 -30 0 -60 Z" fill="#7c5a8a" opacity="0.8" />}
      {acoustic && acoustic !== 'blankets-pillows' && Array.from({ length: acoustic === 'foam-panels' ? 6 : 10 }, (_, i) => (
        <g key={i} transform={`translate(${104 + (i % 5) * 23} ${18 + Math.floor(i / 5) * 30})`}><rect width="20" height="26" rx="2" fill={shade(accent, -0.55)} />{[4, 10, 16, 22].map((y) => <path key={y} d={`M2 ${y} h16`} stroke={shade(accent, -0.35)} strokeWidth="2" />)}</g>
      ))}
      {lvl >= 4 && <g><rect x="232" y="18" width="70" height="44" rx="4" fill="#0b1220" stroke="#475569" strokeWidth="2" /><path d="M240 50 l10 -14 l10 9 l12 -18 l14 23" stroke={accent} strokeWidth="2.5" fill="none" /></g>}
      {lvl >= 5 && <g><rect x="8" y="18" width="80" height="64" rx="3" fill="#7dd3fc" opacity="0.18" stroke="#94a3b8" strokeWidth="2" /><text x="48" y="76" textAnchor="middle" fontSize="7" fill="#cbd5e1" fontFamily="system-ui">STUDIO B</text></g>}
      {lvl >= 7 && <g transform="translate(286 96)"><circle r="14" fill="none" stroke={accent} strokeWidth="2" /><ellipse rx="6" ry="14" fill="none" stroke={accent} strokeWidth="1.5" /><path d="M-14 0 h28" stroke={accent} strokeWidth="1.5" /></g>}
      {onAir && <g><rect x="140" y="4" width="40" height="11" rx="2" fill="#dc2626" /><text x="160" y="12.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#fff" fontFamily="system-ui">ON AIR</text></g>}
      {light === 'ring-light' && <circle cx="40" cy="96" r="12" fill="none" stroke="#fff8d6" strokeWidth="4" />}
      {(light === 'softbox-pair' || light === 'three-point-led-kit') && [22, 278].map((x) => <g key={x}><path d={`M${x} 84 l14 -16 h-28 Z`} fill="#fff8d6" opacity="0.9" /><path d={`M${x} 84 v44`} stroke="#94a3b8" strokeWidth="2" /></g>)}
      {light === 'studio-lighting-grid' && <g>{[60, 120, 200, 260].map((x) => <g key={x}><path d={`M${x} 0 v8`} stroke="#94a3b8" strokeWidth="2" /><path d={`M${x - 6} 8 h12 l-3 7 h-6 Z`} fill="#e2e8f0" /><path d={`M${x - 3} 15 L${x - 22} 128 h44 L${x + 3} 15 Z`} fill="#fff8d6" opacity="0.06" /></g>)}</g>}
      {light === 'desk-lamp' && <g><path d="M100 110 l6 -14 l8 4" stroke="#475569" strokeWidth="2" fill="none" /><path d="M110 98 l10 2 l-4 8 Z" fill="#facc15" /></g>}
      {desk === 'table' && <g><rect x="92" y="110" width="140" height="5" fill="#a3a3a3" /><path d="M100 115 l-6 18 M224 115 l6 18" stroke="#737373" strokeWidth="3" /></g>}
      {desk === 'desk' && <g><rect x="86" y="108" width="150" height="8" rx="2" fill="#5b4636" /><rect x="94" y="116" width="134" height="16" fill="#46362a" /></g>}
      {desk === 'set' && <g><path d="M80 108 Q160 96 240 108 L232 134 Q160 124 88 134 Z" fill={shade(accent, -0.4)} /><path d="M80 108 Q160 96 240 108" stroke={accent} strokeWidth="2" fill="none" /></g>}
      {desk === 'set' && (own.has('signature-set-branding-wall') || lvl >= 6) && <text x="160" y="124" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff" fontFamily="system-ui" letterSpacing="1">{g.podcast.name.slice(0, 22).toUpperCase()}</text>}
      {comp === 'old-laptop' || comp === 'mid-range-laptop' ? <g><rect x="196" y="96" width="28" height="13" rx="1.5" fill="#cbd5e1" /><rect x="192" y="108" width="36" height="3" rx="1" fill="#94a3b8" /></g> : comp ? <g><rect x="192" y="82" width="36" height="24" rx="2" fill="#0f172a" stroke="#64748b" /><path d="M198 98 h8 M198 94 h18 M198 90 h12" stroke={accent} strokeWidth="1.5" /><rect x="206" y="106" width="8" height="4" fill="#64748b" /></g> : null}
      {Array.from({ length: micCount }, (_, i) => {
        const x = micCount === 1 ? 140 : 112 + (i * 76) / (micCount - 1)
        return micBig ? (
          <g key={i}><path d={`M${x} 108 v-14 l10 -10`} stroke="#334155" strokeWidth="2.5" fill="none" /><rect x={x + 6} y="72" width="9" height="16" rx="4.5" fill={mic === 'flagship-broadcast-mic' ? '#111827' : '#475569'} transform={`rotate(35 ${x + 10} 80)`} /></g>
        ) : <g key={i}><rect x={x} y="100" width="6" height="9" rx="3" fill="#64748b" /></g>
      })}
      {cam && cam !== 'phone-camera' && <g><path d="M262 130 l8 -34 l8 34 M270 96 v34" stroke="#475569" strokeWidth="2" fill="none" /><rect x="258" y="82" width="24" height="15" rx="2" fill="#111827" /><circle cx="270" cy="89.5" r="4.5" fill="#334155" stroke="#94a3b8" /></g>}
      {cam === 'phone-camera' && <rect x="182" y="96" width="7" height="12" rx="1.5" fill="#111827" />}
      {(own.has('green-room') || lvl >= 4) && <g><path d="M300 128 q-4 -16 4 -24 q4 10 0 24 Z M296 128 q-10 -12 -6 -22 q8 8 6 22 Z" fill="#16a34a" /><rect x="292" y="126" width="14" height="8" rx="2" fill="#78350f" /></g>}
    </svg>
  )
}

/** The player's studio: the illustrated room for their tier, with the best owned piece of each kind of gear layered in. */
export function StudioScene({ g, className }: { g: Pick<GameState, 'studioLevel' | 'equipment' | 'podcast'>; className?: string }) {
  const room = visualPath('studios', `level-${g.studioLevel}`)
  if (!room) return <ClassicStudioScene g={g} className={className} />
  const layers = studioLayers(g.equipment)
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Your studio: level ${g.studioLevel}, ${g.equipment.length} piece${g.equipment.length === 1 ? '' : 's'} of gear${layers.length ? `, showing ${layers.map((l) => EQUIPMENT_BY_ID[l.id]?.name ?? l.id).join(', ')}` : ''}`} className={className} data-studio-art={g.studioLevel}>
      <image href={room} width="1600" height="900" />
      {layers.map((l) => <image data-owned-gear={l.id} key={l.id} href={l.path} x={l.x} y={l.y} width={l.size} height={l.size} />)}
    </svg>
  )
}

/** Portrait for a guest in the current game, handling the Legend and licensed display names. */
export function GuestFace({ g, guest, size = 40, mood }: { g: Pick<GameState, 'config'>; guest: Guest; size?: number; mood?: 'good' | 'ok' | 'bad' }) {
  const isLegend = guest.id === 'legend'
  const t = isLegend ? targetFor(g) : undefined
  // v3 careers: the chosen character is shown by their career emblem, never a face
  if (t && t.id !== 'broadcast') return <span className="inline-flex shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size, outline: '2px solid #f5b301' }}><img alt={t.name} src={targetArt(t.id)} width={size} height={size} className="h-full w-full object-cover" /></span>
  const shown = isLegend ? legendDisplay(g.config.realPersonContent) : null
  const licensed = isLegend && shown!.name !== LEGEND.fictionalName
  return <GuestPortrait guest={{ ...guest, name: shown?.name ?? guest.name, isReal: guest.isReal || licensed }} size={size} legend={isLegend} mood={mood} />
}
