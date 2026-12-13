/**
 * 2.0 Phase 7: optional services and business perks. Each costs money every week and has a
 * specific, measurable effect described in `effect`. All providers are fictional.
 */
export interface Perk {
  id: string
  name: string
  icon: string
  weekly: number
  minListeners: number
  effect: string
  /** When it is worth it. */
  bestFor: string
}

export const PERKS: Perk[] = [
  { id: 'insurance', name: 'Equipment insurance', icon: '🛡️', weekly: 60, minListeners: 0, effect: 'Pays for equipment repairs (you pay a $50 excess).', bestFor: 'Lots of expensive gear.' },
  { id: 'catering', name: 'Guest catering', icon: '🍽️', weekly: 120, minListeners: 1_000, effect: 'Guest comfort +15.', bestFor: 'Guests who care about your reputation or avoiding risk.' },
  { id: 'analytics', name: 'Audience analytics service', icon: '📊', weekly: 150, minListeners: 1_000, effect: 'Shows the hidden reasons in guest decisions.', bestFor: 'Working out why guests say no.' },
  { id: 'transport', name: 'Guest transport', icon: '🚗', weekly: 250, minListeners: 5_000, effect: 'Better odds with well-known guests (fame 60+).', bestFor: 'Booking busy, famous guests.' },
  { id: 'research', name: 'Dedicated research service', icon: '🔎', weekly: 400, minListeners: 5_000, effect: 'Newsroom research +6 a week on every followed story.', bestFor: 'Covering news accurately.' },
  { id: 'social', name: 'Social media manager', icon: '📱', weekly: 350, minListeners: 5_000, effect: 'Clip reach +10% on every episode.', bestFor: 'Growing through clips.' },
  { id: 'conference', name: 'Industry conference pass', icon: '🎟️', weekly: 200, minListeners: 10_000, effect: 'Industry reputation +0.3 a week.', bestFor: 'Getting known in the business.' },
  { id: 'legal', name: 'Legal retainer', icon: '⚖️', weekly: 500, minListeners: 20_000, effect: 'Halves the cost of contract disputes and lawsuits.', bestFor: 'Tough interviews and strict contracts.' },
  { id: 'pr', name: 'Public relations firm', icon: '📣', weekly: 800, minListeners: 20_000, effect: 'Crisis damage −25%.', bestFor: 'Controversial shows.' },
  { id: 'agent', name: 'Booking agency', icon: '📇', weekly: 700, minListeners: 20_000, effect: 'Every invitation +5.', bestFor: 'Booking without a staff booker.' },
  { id: 'security', name: 'Security team', icon: '🕶️', weekly: 900, minListeners: 100_000, effect: 'Privacy for very famous guests (fame 75+): invitations +6.', bestFor: 'Celebrity guests.' },
  { id: 'vip', name: 'VIP hospitality', icon: '🥂', weekly: 1_800, minListeners: 250_000, effect: 'Guest comfort +25 and better odds with guests who care about prestige.', bestFor: 'A-list guests. Never affects the Legend.' },
]
export const PERK_BY_ID: Record<string, Perk> = Object.fromEntries(PERKS.map((p) => [p.id, p]))

/** Starting capital before background, by difficulty (Brendan's proposed values; rebalanced by testing). */
export const STARTING_CAPITAL: Record<string, number> = { beginner: 15_000, normal: 5_000, professional: 2_000, expert: 1_000, legendary: 500 }
