import { CAREER_TARGETS, STARTING_CASH, targetArt, targetsForLevel, type CareerLevel, type CareerTarget, type CareerTargetId } from '../../engine/content/careerTargets'
import { cx, fmt, money } from './kit'

const skillWord = (k: string) => k.replace(/([A-Z])/g, ' $1').toLowerCase()
const FOCUS: Record<CareerTarget['focus'], string> = {
  reach: 'a big audience', credibility: 'credibility', circle: 'their network', interviewing: 'great recent interviews', conduct: 'how you treat people', satisfaction: 'happy guests',
}

/** The emblem for a career (original artwork, no likeness). */
export function TargetArt({ id, size = 64, className }: { id: CareerTargetId; size?: number; className?: string }) {
  return <img src={targetArt(id)} alt="" width={size} height={size} className={cx('shrink-0 rounded-lg', className)} loading="lazy" />
}

/** One-line summary of what a career asks of you. */
export function targetNeeds(t: CareerTarget): string {
  return `${fmt(t.listeners)} listeners · ${t.episodes} strong ${t.profession.toLowerCase()} episodes · ${skillWord(t.skill)} ${t.skillMin}+ · credibility ${t.credibility}+${t.referrals ? ` · ${t.referrals} referral${t.referrals > 1 ? 's' : ''}` : ''}`
}

/** Beginner / Expert, then one of exactly five ultimate interviews. */
export function TargetPicker({ level, target, onChange, real = false }: { level: CareerLevel; target: CareerTargetId; onChange: (level: CareerLevel, target: CareerTargetId) => void; real?: boolean }) {
  const list = targetsForLevel(level, real)
  const pickLevel = (l: CareerLevel) => onChange(l, targetsForLevel(l).some((t) => t.id === target) ? target : targetsForLevel(l)[0].id)
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Career level">
        {(['beginner', 'expert'] as const).map((l) => (
          <button key={l} role="radio" aria-checked={level === l} onClick={() => pickLevel(l)}
            className={cx('rounded-xl border px-4 py-2 text-sm', level === l ? 'border-accent bg-accent font-semibold text-on-accent' : 'border-line text-muted hover:text-ink')}>
            {l === 'beginner' ? '🙂 Beginner' : '🔥 Expert'} · {money(STARTING_CASH[l])}
          </button>
        ))}
      </div>
      <p className="mb-2 text-xs text-muted">{level === 'beginner' ? 'More starting money, more forgiving rivals and guests, closer targets.' : 'Start with almost nothing. Tougher rivals and costs, higher bars, and a final interview that has to be exceptional.'} Starting money also depends on your background.</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Ultimate interview">
        {list.map((t) => {
          const on = t.id === target
          return (
            <button key={t.id} role="radio" aria-checked={on} onClick={() => onChange(level, t.id)}
              className={cx('flex gap-3 rounded-xl border p-3 text-left', on ? 'border-accent bg-panel2' : 'border-line hover:border-muted')}>
              <TargetArt id={t.id} size={56} />
              <span className="min-w-0">
                <span className="block font-semibold">{t.name}{on && <span className="ml-2 text-xs font-normal text-accent">Selected</span>}</span>
                <span className="block text-xs text-muted">{t.title} · {t.profession}</span>
                <span className="mt-1 block text-[11px] text-muted">Values {FOCUS[t.focus]}. Needs {targetNeeds(t)}.</span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-[11px] text-muted">{real ? 'Real people, simulated from their public persona: their lines are written for the game, not real quotes, and no endorsement. Events and venues are fictional, and nobody is contacted. Banksy appears only as a voice. Choose “Fictional cast only” to play against original characters instead.' : 'All ten are original fictional characters in a simulated world. No real person is portrayed, quoted or contacted.'}</p>
    </div>
  )
}

export const DEFAULT_TARGET: CareerTargetId = 'broadcast'
export const allTargets = CAREER_TARGETS
