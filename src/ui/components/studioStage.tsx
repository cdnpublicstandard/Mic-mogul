// Quick Run studio (v2.3.0): the room you broadcast from, the on-air light, and the guests' faces.
// Original procedural art. Fictional guests get an expressive cartoon face; real people and the
// Legend never get a drawn likeness (a name disc only). Everything here is cosmetic.
import { useEffect, useMemo, useState } from 'react'
import { hash, initials, shade } from '../art'
import { visualPath } from '../visualAssets'
import { cx } from './kit'
import { CHAT, STUDIO_LEVELS } from '../../engine/content/quickRunStories'
import { unlockState } from '../../engine/quickRun'
import { useQuickRun } from '../../store/quickRun'
import type { QRGuest } from '../../engine/quickRun'

import type { Expr } from '../studioMood'

const SKIN = ['#f6d7c3', '#eec1a0', '#d9a27c', '#b97d56', '#8d5a3b', '#5e3b27']
const HAIR = ['#1f1a17', '#3b2a20', '#6b4a2f', '#a8743f', '#d9b26f', '#b9b4ad', '#7a2e1f', '#2f3b52']
const SHIRT = ['#2563eb', '#0f766e', '#9333ea', '#be123c', '#ca8a04', '#334155', '#059669', '#c2410c', '#0369a1', '#4d7c0f']
const BG = ['#3b1d5c', '#1e3a5f', '#14532d', '#5b1f4a', '#3f2d14', '#27303f', '#4a2a12', '#134e4a']

type FaceGuest = Pick<QRGuest, 'id' | 'name' | 'real' | 'legend'>

/** Expressive cartoon face for fictional guests; a name disc for real people and the Legend. */
export function GuestFace({ guest, expr = 'neutral', size = 64, ring }: { guest: FaceGuest; expr?: Expr; size?: number; ring?: string }) {
  const h = hash(guest.id)
  const bg = BG[h % BG.length]!
  const id = `f${h.toString(36)}`
  if (guest.real || guest.legend) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={guest.name} className="shrink-0">
        <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={shade(bg, 0.25)} /><stop offset="1" stopColor={shade(bg, -0.35)} /></linearGradient></defs>
        <circle cx="32" cy="32" r="31" fill={`url(#${id}g)`} stroke={ring ?? (guest.legend ? '#f5b301' : 'rgba(255,255,255,0.25)')} strokeWidth="2.5" />
        <text x="32" y="38" textAnchor="middle" fontSize="19" fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif">{initials(guest.name)}</text>
        <text x="32" y="52" textAnchor="middle" fontSize="7" fontWeight="700" fill="rgba(255,255,255,0.7)" fontFamily="system-ui, sans-serif">{guest.legend ? 'LEGEND' : 'SIMULATED'}</text>
      </svg>
    )
  }
  const skin = SKIN[h % SKIN.length]!
  const hair = HAIR[(h >>> 4) % HAIR.length]!
  const shirt = SHIRT[(h >>> 8) % SHIRT.length]!
  const style = (h >>> 12) % 6
  const glasses = (h >>> 15) % 4 === 0
  const beard = (h >>> 17) % 5 === 0
  const ink = '#1b1b1b'
  const lip = '#7a3b2e'
  // brows: [left y1, left y2, right y1, right y2] (inner/outer ends)
  const brow = { neutral: [24, 24, 24, 24], happy: [23, 24, 24, 23], laugh: [22, 23.5, 23.5, 22], think: [23, 22, 25, 25], annoyed: [22, 25, 25, 22], shocked: [20.5, 20.5, 20.5, 20.5], nervous: [25, 23, 23, 25] }[expr]
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={`${guest.name}, looking ${expr}`} className="shrink-0">
      <defs><clipPath id={id}><circle cx="32" cy="32" r="31" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect width="64" height="64" fill={bg} />
        <circle cx="50" cy="12" r="16" fill={shade(bg, 0.15)} />
        {style === 1 && <path d="M15 30 Q14 54 22 60 L42 60 Q50 54 49 30 Z" fill={hair} />}
        <path d="M10 64 Q12 46 32 45 Q52 46 54 64 Z" fill={shirt} />
        <path d="M27 45 L32 52 L37 45 Z" fill={shade(shirt, 0.35)} />
        <rect x="28" y="36" width="8" height="10" rx="3" fill={shade(skin, -0.12)} />
        <ellipse cx="32" cy="29" rx="12.5" ry="14" fill={skin} />
        {style === 0 && <path d="M19.5 26 Q20 12.5 32 12.5 Q44 12.5 44.5 26 Q40 18.5 32 18.5 Q24 18.5 19.5 26 Z" fill={hair} />}
        {style === 1 && <path d="M19 30 Q17 12 32 12 Q47 12 45 30 Q42 18 32 18 Q22 18 19 30 Z" fill={hair} />}
        {style === 2 && <><circle cx="32" cy="10.5" r="6" fill={hair} /><path d="M20 25 Q21 14 32 14 Q43 14 44 25 Q38 18 32 18 Q26 18 20 25 Z" fill={hair} /></>}
        {style === 3 && [20, 25, 31, 37, 43, 22, 42].map((x, i) => <circle key={i} cx={x} cy={i < 5 ? 17 + (i % 2) * 2 : 24} r="5.5" fill={hair} />)}
        {style === 4 && <path d="M20 25 Q19 13 33 13 Q45 14 44 24 L36 19 Q28 22 20 25 Z" fill={hair} />}
        {beard && <path d="M20.5 31 Q22 44.5 32 44.5 Q42 44.5 43.5 31 Q40 39.5 32 39.5 Q24 39.5 20.5 31 Z" fill={hair} />}
        {/* brows */}
        <path d={`M23 ${brow[1]} L29 ${brow[0]} M35 ${brow[2]} L41 ${brow[3]}`} stroke={shade(hair, -0.25)} strokeWidth="1.6" strokeLinecap="round" />
        {/* eyes */}
        {expr === 'laugh'
          ? <path d="M24.5 29 Q27 26.5 29.5 29 M34.5 29 Q37 26.5 39.5 29" stroke={ink} strokeWidth="1.5" fill="none" strokeLinecap="round" />
          : expr === 'shocked'
            ? <><circle cx="27" cy="28.5" r="2.4" fill="#fff" stroke={ink} strokeWidth="0.8" /><circle cx="37" cy="28.5" r="2.4" fill="#fff" stroke={ink} strokeWidth="0.8" /><circle cx="27" cy="28.5" r="1" fill={ink} /><circle cx="37" cy="28.5" r="1" fill={ink} /></>
            : expr === 'think'
              ? <><circle cx="27.6" cy="28" r="1.5" fill={ink} /><circle cx="37.6" cy="28" r="1.5" fill={ink} /></>
              : expr === 'annoyed'
                ? <path d="M25 29.5 h4 M35 29.5 h4" stroke={ink} strokeWidth="1.7" strokeLinecap="round" />
                : <><circle cx="27" cy="29" r="1.6" fill={ink} /><circle cx="37" cy="29" r="1.6" fill={ink} /></>}
        {glasses && <g fill="none" stroke={ink} strokeWidth="1.1"><circle cx="27" cy="29" r="4.2" /><circle cx="37" cy="29" r="4.2" /><path d="M31.2 29 h1.6" /></g>}
        {(expr === 'laugh' || expr === 'happy') && <><ellipse cx="23" cy="34" rx="2.4" ry="1.4" fill="#f87171" opacity="0.35" /><ellipse cx="41" cy="34" rx="2.4" ry="1.4" fill="#f87171" opacity="0.35" /></>}
        {/* mouth */}
        {expr === 'laugh' && <path d="M26.5 35 Q32 42.5 37.5 35 Z" fill={lip} />}
        {expr === 'laugh' && <path d="M28 35.6 Q32 37 36 35.6" stroke="#fff" strokeWidth="1.2" fill="none" />}
        {expr === 'happy' && <path d="M27.5 35.5 Q32 39.5 36.5 35.5" stroke={lip} strokeWidth="1.6" fill="none" strokeLinecap="round" />}
        {expr === 'neutral' && <path d="M28.5 36.5 Q32 37.5 35.5 36.5" stroke={lip} strokeWidth="1.5" fill="none" strokeLinecap="round" />}
        {expr === 'think' && <path d="M29 37 Q32 36 35.5 37.8" stroke={lip} strokeWidth="1.5" fill="none" strokeLinecap="round" />}
        {expr === 'annoyed' && <path d="M28 38 Q32 34.8 36 38" stroke={lip} strokeWidth="1.6" fill="none" strokeLinecap="round" />}
        {expr === 'shocked' && <ellipse cx="32" cy="37.5" rx="2.6" ry="3.2" fill={lip} />}
        {expr === 'nervous' && <path d="M28 37 q1 -1 2 0 t2 0 t2 0 t2 0" stroke={lip} strokeWidth="1.3" fill="none" strokeLinecap="round" />}
        {(expr === 'nervous' || expr === 'annoyed') && <path d="M44 20 q2 3 0 5 q-2 -2 0 -5 Z" fill="#7dd3fc" opacity="0.9" />}
        {expr === 'think' && <circle cx="47" cy="22" r="1.4" fill="#fff" opacity="0.7" />}
      </g>
      <circle cx="32" cy="32" r="31" fill="none" stroke={ring ?? 'transparent'} strokeWidth="2.5" />
    </svg>
  )
}

const MIC = ({ x, flip }: { x: number; flip?: boolean }) => (
  <g transform={`translate(${x} 0) ${flip ? 'scale(-1 1)' : ''}`}>
    <path d="M0 150 L0 118 L14 104" stroke="#9ca3af" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <rect x="10" y="88" width="11" height="20" rx="5.5" fill="#374151" stroke="#d1d5db" strokeWidth="1.2" transform="rotate(35 15 98)" />
  </g>
)

/** Unlockable studio looks (cosmetic overlays). */
const LOOKS: Record<string, string> = {
  'look-neon': 'bg-gradient-to-tr from-fuchsia-600/35 via-transparent to-cyan-400/35',
  'look-sunset': 'bg-gradient-to-b from-orange-400/35 via-pink-500/15 to-transparent',
  'look-space': 'bg-gradient-to-b from-indigo-950/70 via-violet-900/30 to-transparent',
}

export interface StageProps {
  listeners: number
  live: boolean
  host: { icon: string; name: string }
  guest?: QRGuest | null
  expr?: Expr
  /** Changes on every new answer, to replay reactions. */
  beat?: number
  reaction?: { emoji: string; tone: 'good' | 'ok' | 'bad' } | null
  chat?: keyof typeof CHAT | null
  flash?: boolean
  shake?: boolean
  final?: boolean
  /** Interview score shown on the stage. */
  score?: { points: number; need: number | null }
  /** Guest trust, 0–5 hearts under the guest. */
  trust?: number
}

/** The studio: grows with the show, glows when you're live. */
export function StudioStage({ listeners, live, host, guest, expr = 'neutral', beat = 0, reaction, chat, flash, shake, final, score, trust }: StageProps) {
  const level = STUDIO_LEVELS.reduce((lv, s, i) => (listeners >= s.at ? i + 1 : lv), 1)
  const bg = visualPath('studios', `level-${level}`)
  const stars = useQuickRun((st) => st.stats.stars ?? 0)
  const un = unlockState(stars)
  const chips = useMemo(() => {
    if (!chat) return []
    const pool = CHAT[chat]
    return [0, 1].map((i) => ({ text: pool[(beat * 7 + i * 3) % pool.length]!, left: 28 + ((beat * 13 + i * 17) % 14), delay: i * 0.45 }))
  }, [chat, beat])
  return (
    <div className={cx('relative mb-3 h-44 w-full overflow-hidden rounded-2xl border-2 bg-panel2 sm:h-52', final ? 'border-[#f5b301]' : live ? 'border-bad/60' : 'border-line', shake && 'qr-shake')} key={shake ? `s${beat}` : undefined}>
      {bg && <img src={bg} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-90" />}
      {un.look && <div aria-hidden data-look={un.look.id} className={cx('absolute inset-0', LOOKS[un.look.id])} />}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/60" />
      {/* on-air light */}
      <div className={cx('absolute left-1/2 top-2 -translate-x-1/2 rounded-md border px-2.5 py-0.5 text-[11px] font-black tracking-[0.2em]', live ? 'qr-onair border-red-300 bg-red-600 text-white' : 'border-white/20 bg-black/50 text-white/40')} aria-label={live ? 'On air' : 'Off air'}>
        ON AIR
      </div>
      {!score && <div className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white/90">🏠 {STUDIO_LEVELS[level - 1]!.name}</div>}
      {/* desk and mics */}
      <svg aria-hidden viewBox="0 0 320 150" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[46%] w-full">
        <MIC x={92} />
        <MIC x={228} flip />
        <path d="M0 128 L320 128 L320 150 L0 150 Z" fill="#1f2937" />
        <path d="M0 124 L320 124 L320 130 L0 130 Z" fill={final ? '#b8860b' : '#4b5563'} />
      </svg>
      {/* host */}
      <div className="absolute bottom-[22%] left-[9%] flex flex-col items-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-accent bg-black/60 text-3xl shadow-lg sm:h-16 sm:w-16" aria-label={`You, ${host.name}`}>{host.icon}</div>
        {un.mic && <span className="absolute -right-2 top-8 text-lg" title={un.mic.name} aria-label={un.mic.name}>{un.mic.icon}</span>}
        <span className="mt-0.5 rounded bg-black/60 px-1.5 text-[10px] font-bold text-white">YOU</span>
      </div>
      {/* guest */}
      {guest ? (
        <div className={cx('absolute bottom-[20%] right-[8%] flex flex-col items-center', live && 'qr-bob')}>
          <GuestFace guest={guest} expr={expr} size={76} ring={final ? '#f5b301' : 'rgba(255,255,255,0.6)'} />
          <span className="mt-0.5 max-w-[7rem] truncate rounded bg-black/60 px-1.5 text-[10px] font-bold text-white">{guest.name}</span>
          {trust !== undefined && <span className="mt-0.5 rounded bg-black/60 px-1 text-[10px] leading-tight" aria-label={`Trust ${Math.max(0, Math.min(5, trust))} of 5`} title="Trust: good answers build it">{'💛'.repeat(Math.max(0, Math.min(5, trust)))}{'🤍'.repeat(5 - Math.max(0, Math.min(5, trust)))}</span>}
        </div>
      ) : (
        <div className="absolute bottom-[24%] right-[10%] flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-white/40 bg-black/40 text-xl text-white/70" aria-label="Empty guest chair">?</div>
      )}
      {score && (
        <div key={`p${score.points}`} className={cx('qr-pop absolute left-2 top-2 rounded-xl border-2 bg-black/70 px-2 py-0.5 text-center text-white', score.need !== null && score.points >= score.need ? 'border-good' : 'border-white/30')} aria-label={`${score.points} points${score.need !== null ? ` of ${score.need} needed` : ''}`}>
          <div className="text-2xl font-black leading-none tabular-nums">{score.points}{score.need !== null && <span className="text-xs text-white/60">/{score.need}</span>}</div>
          <div className="text-[9px] font-bold uppercase tracking-wide text-white/70">points</div>
        </div>
      )}
      {reaction && (
        <div key={`r${beat}`} className={cx('qr-pop absolute right-[30%] top-[12%] rounded-full border-2 px-2 py-0.5 text-2xl shadow-lg', reaction.tone === 'good' ? 'border-good bg-black/70' : reaction.tone === 'bad' ? 'border-bad bg-black/70' : 'border-white/40 bg-black/60')} aria-hidden>{reaction.emoji}</div>
      )}
      {chips.map((c, i) => (
        <span key={`c${beat}-${i}`} aria-hidden className="qr-rise pointer-events-none absolute bottom-6 whitespace-nowrap rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white" style={{ left: `${c.left}%`, animationDelay: `${c.delay}s` }}>{c.text}</span>
      ))}
      {flash && <div key={`fl${beat}`} aria-hidden className="qr-flash pointer-events-none absolute inset-0 bg-white" />}
    </div>
  )
}

/** A burst of confetti for big moments (decorative; CSS-only, off with reduced motion). Re-key it to replay. */
export function Confetti({ beat }: { beat: number }) {
  const colors = ['#f59e0b', '#34d399', '#22d3ee', '#f87171', '#a78bfa', '#fde047']
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0 overflow-visible">
      {Array.from({ length: 28 }, (_, i) => (
        <span key={`${beat}-${i}`} className="qr-confetti absolute block h-2.5 w-1.5 rounded-sm" style={{ left: `${(i * 37 + beat * 11) % 100}%`, top: 0, background: colors[i % colors.length], animationDelay: `${(i % 7) * 0.06}s` }} />
      ))}
    </div>
  )
}

const prefersReduced = () => typeof document !== 'undefined' && (document.documentElement.classList.contains('reduce-motion') || (!document.documentElement.classList.contains('motion-full') && typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches))

/** Counts up to a number (shows it straight away with reduced motion). */
export function CountUp({ to, format, ms = 900 }: { to: number; format: (n: number) => string; ms?: number }) {
  const [shown, setShown] = useState<{ to: number; v: number } | null>(null)
  const reduce = prefersReduced()
  useEffect(() => {
    if (reduce || typeof requestAnimationFrame === 'undefined') return
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      setShown({ to, v: Math.round(to * (1 - Math.pow(1 - p, 3))) })
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to, ms, reduce])
  return <>{format(reduce || !shown || shown.to !== to ? (reduce ? to : 0) : shown.v)}</>
}
