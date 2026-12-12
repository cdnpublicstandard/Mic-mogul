import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(' ')
}

export function fmt(n: number, digits = 0): string {
  if (!Number.isFinite(n)) return '—'
  const a = Math.abs(n)
  if (a >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M'
  if (a >= 1e4) return (n / 1e3).toFixed(1) + 'K'
  return n.toLocaleString(undefined, { maximumFractionDigits: digits })
}
export function money(n: number): string {
  const s = fmt(Math.abs(n))
  return (n < 0 ? '−$' : '$') + s
}

export function Card({ title, children, className, actions, id }: { title?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode; id?: string }) {
  return (
    <section id={id} className={cx('rounded-xl border border-line bg-panel p-4', className)} aria-label={typeof title === 'string' ? title : undefined}>
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, sub, tone, tip }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'good' | 'bad' | 'warn'; tip?: string }) {
  return (
    <div className="rounded-lg border border-line bg-panel2 px-3 py-2" title={tip}>
      <div className="text-[11px] uppercase tracking-wide text-muted">{label}</div>
      <div className={cx('text-lg font-semibold tabular-nums', tone === 'good' && 'text-good', tone === 'bad' && 'text-bad', tone === 'warn' && 'text-warn')}>{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  )
}

export function Meter({ label, value, max = 100, tone, tip, invert }: { label: string; value: number; max?: number; tone?: string; tip?: string; invert?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  const good = invert ? pct < 40 : pct >= 60
  const bad = invert ? pct >= 70 : pct < 30
  const color = tone ?? (good ? 'var(--good)' : bad ? 'var(--bad)' : 'var(--accent)')
  return (
    <div title={tip}>
      <div className="mb-1 flex justify-between text-xs"><span className="text-muted">{label}</span><span className="tabular-nums">{Math.round(value)}</span></div>
      <div className="h-2 rounded-full bg-panel2" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}>
        <div className="h-2 rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'subtle'; size?: 'sm' | 'md' }
export function Button({ variant = 'subtle', size = 'md', className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-1 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-40',
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-sm',
        variant === 'primary' && 'bg-accent text-on-accent hover:brightness-110',
        variant === 'subtle' && 'border border-line bg-panel2 text-ink hover:border-accent',
        variant === 'ghost' && 'text-muted hover:text-ink',
        variant === 'danger' && 'bg-bad text-on-accent hover:brightness-110',
        className,
      )}
    />
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      <span className="block [&>input]:w-full [&>select]:w-full [&>textarea]:w-full">{children}</span>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

/** Number field that lets you type freely (even clear it) and only clamps when you leave the field. */
export function NumberInput({ value, onValue, min, max, className, ...rest }: { value: number; onValue: (n: number) => void; min: number; max: number } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'min' | 'max' | 'type'>) {
  const [text, setText] = useState(String(value))
  const [editing, setEditing] = useState(false)
  const commit = () => {
    const n = Number(text)
    const v = text.trim() === '' || !Number.isFinite(n) ? value : Math.max(min, Math.min(max, Math.round(n)))
    setText(String(v)); setEditing(false)
    if (v !== value) onValue(v)
  }
  return (
    <input {...rest} className={className ?? inputCls} type="number" inputMode="numeric" min={min} max={max} value={editing ? text : String(value)}
      onFocus={(e) => { setText(String(value)); setEditing(true); rest.onFocus?.(e) }}
      onChange={(e) => { setEditing(true); setText(e.target.value); const n = Number(e.target.value); if (e.target.value.trim() !== '' && Number.isFinite(n) && n >= min && n <= max) onValue(Math.round(n)) }}
      onBlur={(e) => { commit(); rest.onBlur?.(e) }}
      onKeyDown={(e) => { if (e.key === 'Enter') commit(); rest.onKeyDown?.(e) }} />
  )
}

export const inputCls = 'rounded-lg border border-line bg-panel2 px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none'

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); prev?.focus() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-2 sm:items-center" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={cx('max-h-[92vh] w-full overflow-auto rounded-xl border border-line bg-panel p-4 shadow-2xl', wide ? 'max-w-4xl' : 'max-w-xl')}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close dialog">✕</Button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Confirm({ open, title, body, confirmLabel = 'Confirm', onConfirm, onClose, danger }: { open: boolean; title: string; body: ReactNode; confirmLabel?: string; onConfirm: () => void; onClose: () => void; danger?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="mb-4 text-sm text-muted">{body}</div>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">{children}</div>
}

export function Pill({ children, tone }: { children: ReactNode; tone?: 'good' | 'bad' | 'warn' | 'info' }) {
  return (
    <span className={cx('inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium',
      tone === 'good' && 'border-good/40 text-good', tone === 'bad' && 'border-bad/40 text-bad', tone === 'warn' && 'border-warn/40 text-warn',
      tone === 'info' && 'border-accent2/40 text-accent2', !tone && 'border-line text-muted')}>{children}</span>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="mb-3 flex flex-wrap gap-1">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cx('rounded-lg px-3 py-1.5 text-sm', value === t.id ? 'bg-accent text-on-accent' : 'bg-panel2 text-muted hover:text-ink')}>{t.label}</button>
      ))}
    </div>
  )
}

export function Delta({ v, suffix = '' }: { v: number; suffix?: string }) {
  if (!v) return <span className="text-muted">±0{suffix}</span>
  return <span className={v > 0 ? 'text-good' : 'text-bad'}>{v > 0 ? '+' : ''}{Math.round(v * 10) / 10}{suffix}</span>
}

export function Slider({ label, value, min, max, step = 1, onChange, suffix, hint }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; suffix?: string; hint?: string }) {
  const id = useId()
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs"><label htmlFor={id} className="text-muted">{label}</label><span className="tabular-nums">{value}{suffix}</span></div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full" aria-valuetext={`${value}${suffix ?? ''}`} />
      {hint && <div className="text-[11px] text-muted">{hint}</div>}
    </div>
  )
}

/** Big glanceable number with an icon and an optional trend. */
export function Tile({ icon, label, value, delta, deltaText, tone, onClick, tip }: { icon: string; label: string; value: ReactNode; delta?: number; deltaText?: string; tone?: 'good' | 'bad' | 'warn'; onClick?: () => void; tip?: string }) {
  const body = (
    <>
      <span aria-hidden className="text-2xl leading-none sm:text-3xl">{icon}</span>
      <span className="min-w-0 text-left">
        <span className="block text-[11px] uppercase tracking-wide text-muted">{label}</span>
        <span className={cx('block truncate text-lg font-bold tabular-nums sm:text-xl', tone === 'good' && 'text-good', tone === 'bad' && 'text-bad', tone === 'warn' && 'text-warn')}>{value}</span>
        {delta !== undefined && delta !== 0 && <span className={cx('block text-xs font-semibold tabular-nums', delta > 0 ? 'text-good' : 'text-bad')}>{delta > 0 ? '▲' : '▼'} {deltaText}</span>}
      </span>
    </>
  )
  const cls = 'flex items-center gap-3 rounded-xl border border-line bg-panel px-3 py-3'
  return onClick
    ? <button type="button" onClick={onClick} title={tip} className={cx(cls, 'hover:border-accent')}>{body}</button>
    : <div title={tip} className={cls}>{body}</div>
}

/** Circular gauge. */
export function Ring({ value, max = 100, size = 64, label, color, children, invert, hideLabel }: { value: number; max?: number; size?: number; label: string; color?: string; children?: ReactNode; invert?: boolean; hideLabel?: boolean }) {
  const pct = Math.max(0, Math.min(1, value / max))
  const good = invert ? pct < 0.4 : pct >= 0.6
  const bad = invert ? pct >= 0.7 : pct < 0.3
  const stroke = color ?? (good ? 'var(--good)' : bad ? 'var(--bad)' : 'var(--accent)')
  const r = size / 2 - 5
  const c = 2 * Math.PI * r
  return (
    <div className="flex flex-col items-center gap-1" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--panel2)" strokeWidth={7} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={stroke} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums">{children ?? Math.round(value)}</div>
      </div>
      {!hideLabel && <div className="text-center text-[11px] leading-tight text-muted">{label}</div>}
    </div>
  )
}

/** 0–100 shown as five stars. */
export function Stars({ value, label }: { value: number; label?: string }) {
  const n = Math.max(0, Math.min(5, Math.round(value / 20)))
  return <span aria-label={`${label ?? 'Rating'}: ${n} of 5`} title={`${label ?? 'Rating'}: ${Math.round(value)}`} className="tracking-tight text-warn">{'★'.repeat(n)}<span className="text-line">{'★'.repeat(5 - n)}</span></span>
}

/** Horizontal bar scaled against a maximum. */
export function HBar({ label, value, max, tone, text }: { label: ReactNode; value: number; max: number; tone: 'good' | 'bad' | 'accent'; text: string }) {
  const pct = max > 0 ? Math.max(2, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className="grid grid-cols-[7rem_1fr_4.5rem] items-center gap-2 text-xs">
      <span className="truncate text-muted">{label}</span>
      <span className="h-2.5 rounded-full bg-panel2"><span className={cx('block h-2.5 rounded-full', tone === 'good' ? 'bg-good' : tone === 'bad' ? 'bg-bad' : 'bg-accent')} style={{ width: `${pct}%` }} /></span>
      <span className="text-right tabular-nums">{text}</span>
    </div>
  )
}
