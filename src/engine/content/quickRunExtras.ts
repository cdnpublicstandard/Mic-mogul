/**
 * Quick Run extras: the bold question, surprise events and between-run unlocks.
 * All fictional. Real people never get embarrassing events: they only see the
 * studio-side ones (tech trouble), and a bold question that misses ends the
 * interview with a neutral "let's wrap it there", never a walk-out.
 */

/** The bold question: a gamble. Lands → guaranteed clip; misses → the interview ends. */
export const BOLD_INFO = { icon: '🎲', label: 'Bold question', hint: 'Viral… or they leave' }

export const BOLD_ASK = [
  'Okay {first}, the question nobody dares ask you about {t}…',
  'Let’s do the one your publicist told me not to ask.',
  'Hot seat, {first}: what’s the thing about {t} you’ve never said on a podcast?',
  'I’m going there. What do you really think of your own early work?',
]
export const BOLD_GOOD = [
  '(long pause) …you know what? Nobody’s ever asked me that. Here goes.',
  'Oh, you went there. Fine. The honest answer is going to surprise people.',
  '(laughs) That’s the best question I’ve had all year. Okay, buckle up.',
]
/** Fictional guests storm off. */
export const BOLD_WALKOUT = [
  'Wow. We’re done here. (unclips mic)',
  'I didn’t come here for this. (walks out)',
  'Turn that off. Seriously. I’m leaving.',
]
/** Real people (and the Legend): a neutral, polite end. Nothing put in their mouth. */
export const BOLD_WRAP = [
  'Ha. I think that’s a good place to wrap it up.',
  'Let’s leave it there for today. Thanks for having me.',
]

/** One surprise per run, with a one-tap response. `fictionalOnly` events never happen with real people or the Legend. */
export interface QREventDef {
  id: string
  icon: string
  title: string
  fictionalOnly?: boolean
  choices: [QREventChoice, QREventChoice]
}
export interface QREventChoice {
  icon: string
  label: string
  /** Short result line shown in the interview. */
  good: string
  bad?: string
  /** Chance the choice works out (1 = always). */
  odds: number
  /** Effects when it works / when it doesn't. */
  win: QREventEffect
  lose?: QREventEffect
}
export interface QREventEffect { pts?: number; trust?: number; questions?: number; clipBoost?: number; swap?: 'friend' }

export const QR_EVENTS: QREventDef[] = [
  {
    id: 'mic', icon: '🎧', title: 'Your mic just died!',
    choices: [
      { icon: '📱', label: 'Record on your phone', good: 'Phone audio. One question cut.', odds: 1, win: { questions: -1, pts: 1 } },
      { icon: '🔧', label: 'Fix it live', good: 'Fixed! The chat loved it.', bad: 'Ten awkward minutes of silence.', odds: 0.55, win: { pts: 2, trust: 1 }, lose: { pts: -1 } },
    ],
  },
  {
    id: 'power', icon: '💡', title: 'The power just went out!',
    choices: [
      { icon: '🕯️', label: 'Candlelight session', good: 'Moody. Intimate. They open up.', bad: 'Nobody can see a thing.', odds: 0.6, win: { trust: 2 }, lose: { pts: -1 } },
      { icon: '🔋', label: 'Battery backup', good: 'Back on air in a minute.', odds: 1, win: { pts: 1 } },
    ],
  },
  {
    id: 'cancel', icon: '📵', title: 'Your guest cancelled last minute!',
    choices: [
      { icon: '📞', label: 'Call a friend', good: 'A friend steps in. Easy chat.', odds: 1, win: { swap: 'friend', trust: 2 } },
      { icon: '🎲', label: 'Walk-in guest', good: 'A stranger with a story! Wild card.', odds: 1, win: { swap: 'friend', clipBoost: 0.25 } },
    ],
  },
  {
    id: 'tipsy', icon: '🍷', title: '{name} showed up tipsy!', fictionalOnly: true,
    choices: [
      { icon: '🎉', label: 'Roll with it', good: 'Chaos. Glorious, clippable chaos.', bad: 'It’s a mess.', odds: 0.5, win: { pts: 2, clipBoost: 0.35 }, lose: { pts: -2 } },
      { icon: '☕', label: 'Coffee first', good: 'Sobered up. Back on track.', odds: 1, win: { questions: -1, trust: 1 } },
    ],
  },
  {
    id: 'crew', icon: '📸', title: '{name} brought a whole camera crew!', fictionalOnly: true,
    choices: [
      { icon: '🎬', label: 'Let them film', good: 'Their crew posts it everywhere.', bad: 'They hog the spotlight.', odds: 0.55, win: { clipBoost: 0.3, pts: 1 }, lose: { trust: -1 } },
      { icon: '🚪', label: 'Ask them to wait outside', good: 'Just the two of you. Respect.', odds: 1, win: { trust: 1 } },
    ],
  },
  {
    id: 'pet', icon: '🐶', title: '{name} brought their dog. It’s barking.', fictionalOnly: true,
    choices: [
      { icon: '🎙️', label: 'Interview the dog', good: 'The dog is a star. Huge laughs.', bad: 'The dog bites the mic.', odds: 0.5, win: { pts: 2, clipBoost: 0.2 }, lose: { pts: -1 } },
      { icon: '🦴', label: 'Bribe it with a treat', good: 'Peace restored.', odds: 1, win: { trust: 1 } },
    ],
  },
]
export const QR_EVENT_BY_ID = new Map(QR_EVENTS.map((e) => [e.id, e]))

/** Between-run unlocks. Stars come from finished runs; each unlock is cosmetic only (never changes the game). */
export type UnlockKind = 'mic' | 'look' | 'title'
export interface Unlock { id: string; at: number; kind: UnlockKind; icon: string; name: string }
export const UNLOCKS: Unlock[] = [
  { id: 'title-rookie', at: 0, kind: 'title', icon: '🎙️', name: 'Rookie Host' },
  { id: 'mic-silver', at: 4, kind: 'mic', icon: '🥈', name: 'Silver mic' },
  { id: 'look-neon', at: 10, kind: 'look', icon: '🌈', name: 'Neon studio' },
  { id: 'title-voice', at: 16, kind: 'title', icon: '🗣️', name: 'Rising Voice' },
  { id: 'mic-gold', at: 24, kind: 'mic', icon: '🥇', name: 'Gold mic' },
  { id: 'look-sunset', at: 34, kind: 'look', icon: '🌅', name: 'Sunset studio' },
  { id: 'title-ears', at: 45, kind: 'title', icon: '🎧', name: 'Everyone’s Earbuds' },
  { id: 'mic-diamond', at: 60, kind: 'mic', icon: '💎', name: 'Diamond mic' },
  { id: 'look-space', at: 78, kind: 'look', icon: '🚀', name: 'Space station studio' },
  { id: 'title-mogul', at: 100, kind: 'title', icon: '👑', name: 'Mic Mogul' },
]

/** Quick Run gear: bought with the show's earnings, kept for the rest of the run. Small, visible effects. */
export interface QRGear { id: 'mic' | 'headphones' | 'camera' | 'soundproof'; icon: string; name: string; price: number; effect: string }
export const QR_GEAR: QRGear[] = [
  { id: 'mic', icon: '🎤', name: 'Pro mic', price: 800, effect: '+10% new listeners' },
  { id: 'headphones', icon: '🎧', name: 'Guest headphones', price: 2_500, effect: 'Guests start with +1 💛' },
  { id: 'camera', icon: '📹', name: 'Video camera', price: 6_000, effect: 'More viral clips' },
  { id: 'soundproof', icon: '🧱', name: 'Soundproofing', price: 15_000, effect: 'Fewer flops' },
]
export const QR_GEAR_BY_ID = new Map(QR_GEAR.map((g) => [g.id, g]))

/** Shows that invite you on as a guest (fictional). */
export const GUEST_SHOWS = ['Late Night Static', 'The Morning Grind', 'Two Mics One Couch', 'Deep Dive Daily', 'The Hot Seat', 'Coffee With Strangers', 'The Long Table', 'Overheard Radio']
