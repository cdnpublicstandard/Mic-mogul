/**
 * Quick Run content: host styles, the five interview moves, question prompts, fictional guests'
 * names and drama, and weekly news flashes. Everything here is invented. Real people come only from
 * content/realPeople.ts (public-persona lines, deflections on anything contested), and never get
 * bombshells, scandals or claims: those belong to the fictional cast.
 */
import type { Approach } from './guestVoice'

/** The five moves a host can make in a Quick Run interview ('listen' is a Career-mode move). */
export type QRMove = Exclude<Approach, 'listen'>
export const QR_MOVES: QRMove[] = ['warm', 'tough', 'play', 'ideas', 'digging']

export const MOVE_INFO: Record<QRMove, { icon: string; label: string }> = {
  warm: { icon: '❤️', label: 'Get personal' },
  tough: { icon: '🔥', label: 'Push back' },
  play: { icon: '😂', label: 'Have fun' },
  ideas: { icon: '🌌', label: 'Go big picture' },
  digging: { icon: '🔍', label: 'Dig into details' },
}

/** What you actually ask. {t} = topic (lower case), {first} = guest's first name. */
export const MOVE_QUESTIONS: Record<QRMove, string[]> = {
  warm: ['What did {t} cost you personally?', 'Who believed in you before anyone else did?', 'When did the work stop being a job and start being your life?', 'What’s the moment you almost quit?'],
  tough: ['Be honest: what do people get wrong about {t}?', 'Your critics say you got lucky. What do you say to them?', 'What’s the worst take you’ve ever had about {t}?', 'Why should anyone listen to you on {t}?'],
  play: ['Quick-fire round: {t}, best and worst thing, go.', 'What’s the dumbest thing that ever happened to you on the job?', 'If {t} were an animal, what animal would it be?', 'Settle a bet for me, {first}. Who’s the funniest person you know?'],
  ideas: ['What happens to {t} in twenty years?', 'What’s the big thing about {t} nobody gets?', 'Does any of this matter in a hundred years?', 'What would you change about {t} if you ran the world for a day?'],
  digging: ['Walk me through {t}, step by step. How does it actually work?', 'What’s a number about {t} that would surprise people?', 'What does a normal Tuesday look like for you?', 'What’s the one skill in {t} that took you longest to learn?'],
}

/** The situational moves (they appear as a fourth card when the moment is right). */
export const SPECIAL_INFO: Record<'follow' | 'recover' | 'story' | 'callback', { icon: string; label: string; hint: string }> = {
  follow: { icon: '🔁', label: 'Follow up', hint: 'Ride the last answer' },
  recover: { icon: '🩹', label: 'Steady it', hint: 'Safe, rebuilds trust' },
  story: { icon: '🔓', label: 'Ask about it', hint: 'They hinted at a story' },
  callback: { icon: '📼', label: 'Bring up your best episode', hint: 'Your track record' },
}

export interface HostStyle {
  id: 'comic' | 'heart' | 'nerd' | 'firebrand'
  icon: string
  name: string
  blurb: string
  bonus: Partial<Record<QRMove, number>>
  /** How often what you notice points at the move that will land best (0..1). */
  readAccuracy: number
  clipBonus: number
}

export const HOST_STYLES: HostStyle[] = [
  { id: 'comic', icon: '😂', name: 'The Comic', blurb: 'Jokes land better and clips go viral more often.', bonus: { play: 0.22 }, readAccuracy: 0.64, clipBonus: 0.08 },
  { id: 'heart', icon: '❤️', name: 'The Heart', blurb: 'Personal questions land better, you read the room best, and guests open up.', bonus: { warm: 0.22 }, readAccuracy: 0.8, clipBonus: 0 },
  { id: 'nerd', icon: '🧠', name: 'The Nerd', blurb: 'Big-picture and detail questions land better.', bonus: { ideas: 0.17, digging: 0.17 }, readAccuracy: 0.68, clipBonus: 0 },
  { id: 'firebrand', icon: '🔥', name: 'The Firebrand', blurb: 'Pushing back lands better, and drama pays off more.', bonus: { tough: 0.22 }, readAccuracy: 0.64, clipBonus: 0.04 },
]
export const HOST_BY_ID = new Map(HOST_STYLES.map((h) => [h.id, h]))

export const SHOW_ADJ = ['Late', 'Loud', 'Honest', 'Midnight', 'Open', 'Golden', 'Raw', 'Static', 'Wild', 'Deep', 'Long', 'Basement']
export const SHOW_NOUN = ['Mic', 'Hour', 'Room', 'Signal', 'Table', 'Hang', 'Frequency', 'Couch', 'Tape', 'Booth', 'Session', 'Hotline']

/** Fictional guests: job titles by category. Names come from content/guests.ts. */
export const FICTION_TITLES: Record<string, string[]> = {
  comedian: ['Stand-up comic', 'Sketch comedian', 'Late-night writer'],
  podcaster: ['True-crime podcaster', 'Morning-show host', 'Sports-talk host'],
  athlete: ['Retired boxer', 'Pro surfer', 'Marathon champion', 'Hockey enforcer'],
  actor: ['Action-movie star', 'Soap-opera legend', 'Indie film actor'],
  musician: ['Country singer', 'Rap producer', 'Punk drummer'],
  scientist: ['Marine biologist', 'Volcano researcher', 'Sleep scientist'],
  entrepreneur: ['Energy-drink founder', 'Sneaker reseller', 'Food-truck tycoon'],
  author: ['Thriller novelist', 'Memoirist', 'Self-help author'],
  influencer: ['Fitness influencer', 'Prank creator', 'Van-life vlogger'],
  tech: ['Crypto founder', 'Robot builder', 'Game designer'],
  journalist: ['War correspondent', 'Gossip columnist', 'Investigative reporter'],
}
export const FICTION_TOPICS: Record<string, string[]> = {
  comedian: ['standup', 'friendship', 'absurd-news'], podcaster: ['social-media-effects', 'marketing-growth', 'celebrity-culture'],
  athlete: ['athlete-stories', 'discipline', 'pro-leagues'], actor: ['movies', 'celebrity-culture', 'art-creativity'],
  musician: ['music-industry', 'art-creativity', 'travel'], scientist: ['biology', 'space', 'climate-science'],
  entrepreneur: ['small-business', 'startups', 'money-mindset'], author: ['books', 'psychology', 'meaning-of-life'],
  influencer: ['social-media-effects', 'generations', 'productivity'], tech: ['ai', 'gadgets', 'game-design'],
  journalist: ['modern-history', 'ethics', 'military-history'],
}

/** Fictional bombshells (fictional guests only). {name} = guest, {rival} = a fictional show. */
export const BOMBSHELLS = [
  '{name} leans into the mic: “I’ll say it. {rival} buys its listeners. I’ve seen the invoices.”',
  '{name} suddenly claims they ghost-wrote the biggest hit of the year, and that the credited writer “can’t even read music”.',
  '{name} says {rival} faked its famous live episode, and offers to “prove it after the show”.',
  '{name} announces, live, that they’re quitting their job, then asks if you’re hiring.',
  '{name} says their old business partner stole the idea that made them famous.',
]
export const FICTION_RIVALS = ['The Morning Stack', 'Overcast Radio', 'The Hot Seat', 'Talkback Tonight', 'The Pocket Hour']

/** The fictional Legend's on-air style (no real person's catchphrases). */
export const FICTION_LEGEND_LINES = [
  'That’s wild, man. Genuinely wild.',
  'See, that’s what I love. Nobody talks about {t} like that.',
  'I’ve been doing this a long time, and that’s a new one.',
  'Okay, now we’re having a conversation.',
]
export const FICTION_LEGEND_DEFLECT = ['Nah, I’m not taking the bait on that one.', 'I just talk to people, man. I don’t do lectures.']

/** Weekly news flashes: fictional, small listener effects (fraction of listeners). */
export const NEWS_FLASHES: { text: string; effect: number }[] = [
  { text: '📱 A fan account clips your best moment. It does numbers.', effect: 0.08 },
  { text: '🎧 A podcast app features your show on its front page.', effect: 0.12 },
  { text: '🎙️ Your mic cuts out mid-episode. Some listeners bail.', effect: -0.05 },
  { text: '📰 A columnist calls your show “the one to watch”.', effect: 0.06 },
  { text: '😬 The Morning Stack copies your format. Annoying.', effect: -0.03 },
  { text: '🔥 Your guest posts the episode to their followers.', effect: 0.1 },
  { text: '🧃 A fictional energy drink wants to sponsor you. The ads are terrible.', effect: -0.02 },
  { text: '🚌 Commuters discover you. Download numbers spike on Monday.', effect: 0.07 },
  { text: '🎧 A rival show’s host admits on air that they listen to you.', effect: 0.05 },
  { text: '🌧️ Rainy week. Everyone stays in and binges podcasts.', effect: 0.06 },
  { text: '🏟️ A big sports final eats the whole weekend. Quiet downloads.', effect: -0.04 },
  { text: '💬 A listener writes in: your show got them through a hard week.', effect: 0.03 },
  { text: '🎙️ Your guest’s fans make a meme of your intro music.', effect: 0.05 },
]

/** Result grade by landing week (12-week season). */
export function gradeFor(week: number | null): 'S' | 'A' | 'B' | 'C' | 'D' {
  if (week == null) return 'D'
  return week <= 7 ? 'S' : week <= 9 ? 'A' : week <= 11 ? 'B' : 'C'
}
