/** The owner's four promotional photos (rights confirmed by the owner, 2026-12-13). Decorative headers only. */
const PROMOS = {
  cover: { file: '01-mic-mogul-cover', alt: 'Mic Mogul: start with one mic, build an empire. A studio microphone and mixing desk.' },
  newsroom: { file: '02-global-newsroom', alt: 'The world is your newsroom: choose the stories, beat the competition.' },
  interview: { file: '03-win-the-interview', alt: 'Win the interview: reputation, reach, money, timing.' },
  start: { file: '04-build-from-nothing', alt: 'Build from nothing: from borrowed gear to your own studio.' },
} as const

export type PromoId = keyof typeof PROMOS

export function promoPath(id: PromoId): string {
  return `assets/mic-mogul/visual-v2/promotional/${PROMOS[id].file}.webp`
}

export function PromoBanner({ id, className }: { id: PromoId; className?: string }) {
  return (
    <img src={promoPath(id)} alt={PROMOS[id].alt} width={1536} height={864} loading="lazy" decoding="async"
      className={`block aspect-[16/9] max-h-56 w-full rounded-xl border border-line object-cover ${className ?? ''}`} />
  )
}
