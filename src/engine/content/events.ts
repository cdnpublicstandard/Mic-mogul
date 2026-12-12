import { DECISIONS_2, HISTORY_TEMPLATES_2, WORLD_EVENTS_2 } from './events2'
import type { HistoryTruth, ReputationGroup, ReputationTrait, Skill } from '../types'

export interface Effect {
  cash?: number
  stress?: number
  energy?: number
  health?: number
  satisfaction?: number
  relStability?: number
  motivation?: number
  rep?: Partial<Record<ReputationGroup, number>>
  trait?: Partial<Record<ReputationTrait, number>>
  listenersPct?: number
  fame?: number
  skill?: Partial<Record<Skill, number>>
  quitDayJob?: boolean
  debt?: number
  text: string
}

// ---------------------------------------------------------------- Personal history
export interface HistoryTemplate {
  id: string
  title: string
  description: string
  valence: 'positive' | 'negative' | 'neutral'
  severity: [number, number]
  truthWeights: Partial<Record<HistoryTruth, number>>
  sources: string[]
  backgrounds?: string[] // more likely for these backgrounds
}

const HISTORY_BASE: HistoryTemplate[] = [
  // negative
  { id: 'old-posts', title: 'Offensive old social media posts', description: 'A batch of crude jokes and insults posted years ago.', valence: 'negative', severity: [25, 70], truthWeights: { verified: 5, misleading: 3, fabricated: 1 }, sources: ['Online communities', 'Rival podcasters', 'Investigative journalism'], backgrounds: ['creator', 'comedian', 'student'] },
  { id: 'bankruptcy', title: 'Previous bankruptcy', description: 'A personal bankruptcy filing after a failed venture.', valence: 'negative', severity: [10, 35], truthWeights: { verified: 8, misleading: 2 }, sources: ['Legal proceedings', 'Investigative journalism'], backgrounds: ['entrepreneur', 'unemployed'] },
  { id: 'failed-partnership', title: 'Failed business partnership', description: 'A former partner says you walked away and left them with the debts.', valence: 'negative', severity: [15, 50], truthWeights: { verified: 3, disputed: 5, misleading: 3, fabricated: 1 }, sources: ['Former partners', 'Legal proceedings'], backgrounds: ['entrepreneur', 'heir'] },
  { id: 'workplace-dispute', title: 'Workplace dispute', description: 'A heated dispute with a colleague that ended in an HR complaint.', valence: 'negative', severity: [10, 40], truthWeights: { verified: 3, disputed: 5, misleading: 2, fabricated: 2 }, sources: ['Former colleagues'], backgrounds: ['corporate', 'professional', 'journalist'] },
  { id: 'academic-misconduct', title: 'Academic misconduct allegation', description: 'A claim that parts of your thesis were plagiarised.', valence: 'negative', severity: [20, 60], truthWeights: { verified: 3, disputed: 4, misleading: 2, fabricated: 3 }, sources: ['Former colleagues', 'Investigative journalism'], backgrounds: ['academic', 'student', 'scientist'] },
  { id: 'contradictory-statements', title: 'Contradictory public statements', description: 'Old interviews where you argued the opposite of what you say now.', valence: 'negative', severity: [10, 35], truthWeights: { verified: 6, misleading: 4 }, sources: ['Rival podcasters', 'Online communities'], backgrounds: ['politician', 'activist'] },
  { id: 'unpaid-debts', title: 'Unpaid debts', description: 'A former landlord says you skipped out on rent.', valence: 'negative', severity: [5, 30], truthWeights: { verified: 4, disputed: 4, fabricated: 2 }, sources: ['Former partners', 'Legal proceedings'] },
  { id: 'damaged-relationship', title: 'Bitter breakup', description: 'An ex-partner has unflattering stories they are keen to share.', valence: 'negative', severity: [10, 55], truthWeights: { verified: 2, disputed: 5, misleading: 3, fabricated: 3 }, sources: ['Former partners'] },
  { id: 'legal-dispute', title: 'Old legal dispute', description: 'A lawsuit over a contract that was settled out of court.', valence: 'negative', severity: [15, 45], truthWeights: { verified: 6, disputed: 3, misleading: 2 }, sources: ['Legal proceedings', 'Investigative journalism'] },
  { id: 'professional-misconduct', title: 'Professional misconduct claim', description: 'A complaint to your professional body years ago.', valence: 'negative', severity: [25, 75], truthWeights: { verified: 2, disputed: 4, misleading: 2, fabricated: 3 }, sources: ['Former colleagues', 'Investigative journalism'], backgrounds: ['doctor', 'lawyer', 'teacher', 'politician'] },
  { id: 'party-photos', title: 'Embarrassing party photos', description: 'Wild photos from your twenties that show poor judgement.', valence: 'negative', severity: [5, 30], truthWeights: { verified: 7, misleading: 3 }, sources: ['Online communities', 'Former partners'], backgrounds: ['musician', 'athlete', 'heir', 'student'] },
  { id: 'plagiarised-joke', title: 'Joke theft accusation', description: 'Another comic claims you stole a signature bit.', valence: 'negative', severity: [10, 40], truthWeights: { verified: 3, disputed: 5, fabricated: 2 }, sources: ['Rival podcasters', 'Online communities'], backgrounds: ['comedian'] },
  { id: 'doping', title: 'Doping rumour', description: 'An old rumour that you failed a drug test that was quietly buried.', valence: 'negative', severity: [20, 65], truthWeights: { verified: 2, disputed: 4, misleading: 2, fabricated: 4 }, sources: ['Investigative journalism', 'Former colleagues'], backgrounds: ['athlete'] },
  { id: 'voting-record', title: 'Unpopular voting record', description: 'A vote you cast years ago looks terrible in hindsight.', valence: 'negative', severity: [15, 50], truthWeights: { verified: 8, misleading: 4 }, sources: ['Investigative journalism', 'Rival podcasters'], backgrounds: ['politician'] },
  { id: 'fake-credentials', title: 'Inflated résumé claim', description: 'Someone alleges you overstated a past job title.', valence: 'negative', severity: [15, 55], truthWeights: { verified: 3, disputed: 3, misleading: 3, fabricated: 3 }, sources: ['Former colleagues', 'Online communities'] },
  { id: 'family-feud', title: 'Public family feud', description: 'A relative has publicly criticised you before.', valence: 'negative', severity: [5, 30], truthWeights: { disputed: 6, misleading: 3, verified: 2 }, sources: ['Public attention'], backgrounds: ['heir'] },
  { id: 'dui', title: 'Old driving offence', description: 'A driving conviction from your early twenties.', valence: 'negative', severity: [15, 45], truthWeights: { verified: 9, misleading: 1 }, sources: ['Legal proceedings', 'Investigative journalism'] },
  { id: 'harsh-boss', title: 'Harsh-manager stories', description: 'Former employees say you were a nightmare to work for.', valence: 'negative', severity: [15, 50], truthWeights: { verified: 3, disputed: 4, misleading: 3, fabricated: 2 }, sources: ['Former colleagues'], backgrounds: ['entrepreneur', 'corporate'] },
  { id: 'astroturf', title: 'Paid-promotion allegation', description: 'Claims you took undisclosed money to promote a product.', valence: 'negative', severity: [20, 60], truthWeights: { verified: 3, disputed: 3, misleading: 2, fabricated: 3 }, sources: ['Investigative journalism', 'Online communities'], backgrounds: ['creator'] },
  { id: 'leaked-texts', title: 'Leaked private messages', description: 'Private messages that read badly out of context.', valence: 'negative', severity: [15, 60], truthWeights: { verified: 3, misleading: 5, fabricated: 2 }, sources: ['Former partners', 'Former colleagues'] },
  // positive
  { id: 'charity', title: 'Quiet charity work', description: 'Years of volunteering you never talked about.', valence: 'positive', severity: [10, 40], truthWeights: { verified: 10 }, sources: ['Public attention', 'Former colleagues'] },
  { id: 'academic-award', title: 'Academic achievement', description: 'A top prize for your undergraduate research.', valence: 'positive', severity: [5, 30], truthWeights: { verified: 10 }, sources: ['Public attention'] },
  { id: 'community', title: 'Community leader', description: 'You ran a youth sports program for years.', valence: 'positive', severity: [10, 35], truthWeights: { verified: 10 }, sources: ['Former colleagues', 'Public attention'] },
  { id: 'pro-award', title: 'Professional award', description: 'An industry award from your previous career.', valence: 'positive', severity: [10, 35], truthWeights: { verified: 10 }, sources: ['Public attention'] },
  { id: 'successful-venture', title: 'Successful small business', description: 'You built a profitable local business from scratch.', valence: 'positive', severity: [10, 35], truthWeights: { verified: 10 }, sources: ['Public attention'] },
  { id: 'generosity', title: 'Act of generosity', description: 'You paid a stranger’s medical bills years ago.', valence: 'positive', severity: [15, 50], truthWeights: { verified: 10 }, sources: ['Former partners', 'Public attention'] },
  { id: 'hardship', title: 'Overcame hardship', description: 'You grew up with very little and worked your way through.', valence: 'positive', severity: [10, 40], truthWeights: { verified: 10 }, sources: ['Public attention'] },
  { id: 'mentor', title: 'Beloved mentor', description: 'Former colleagues credit you with launching their careers.', valence: 'positive', severity: [10, 40], truthWeights: { verified: 10 }, sources: ['Former colleagues'] },
  { id: 'rescue', title: 'Heroic rescue', description: 'You once pulled a stranger from a river.', valence: 'positive', severity: [20, 60], truthWeights: { verified: 10 }, sources: ['Investigative journalism', 'Public attention'] },
  { id: 'whistleblower', title: 'Past whistleblower', description: 'You exposed wrongdoing at a former employer at personal cost.', valence: 'positive', severity: [20, 55], truthWeights: { verified: 10 }, sources: ['Investigative journalism'], backgrounds: ['corporate', 'journalist', 'professional'] },
  // neutral
  { id: 'odd-job', title: 'Strange former job', description: 'You once worked as a professional mascot.', valence: 'neutral', severity: [0, 10], truthWeights: { verified: 10 }, sources: ['Online communities'] },
  { id: 'reality-tv', title: 'Reality TV cameo', description: 'You appeared on a forgotten reality show.', valence: 'neutral', severity: [0, 15], truthWeights: { verified: 10 }, sources: ['Online communities'] },
  { id: 'band', title: 'Teenage band', description: 'Your teenage band’s album is still online.', valence: 'neutral', severity: [0, 10], truthWeights: { verified: 10 }, sources: ['Online communities'] },
  { id: 'moved-countries', title: 'Lived abroad', description: 'You spent several years living overseas.', valence: 'neutral', severity: [0, 10], truthWeights: { verified: 10 }, sources: ['Public attention'] },
  { id: 'changed-views', title: 'Changed political views', description: 'You once campaigned for the other side.', valence: 'neutral', severity: [5, 25], truthWeights: { verified: 10 }, sources: ['Rival podcasters', 'Investigative journalism'] },
]

// ---------------------------------------------------------------- World events
export interface WorldEventTemplate {
  id: string
  headline: string
  body: string
  boostThemes: string[]
  boost: number
  adRateMult?: number // temporary multiplier on ad revenue (weeks)
  durationWeeks?: number
  platformShift?: string // platform id that gains/loses reach
  minWeek?: number
}

const WORLD_BASE: WorldEventTemplate[] = [
  { id: 'election-season', headline: 'Election season heats up', body: 'Campaigns dominate the news cycle. Political content surges, and so does polarization.', boostThemes: ['elections', 'political-polarization', 'comedy-politics', 'populist-movements'], boost: 25 },
  { id: 'recession', headline: 'Simulated economy tips into recession', body: 'Advertisers trim budgets. Money and job-security topics surge.', boostThemes: ['inflation', 'small-business', 'money-mindset', 'housing'], boost: 20, adRateMult: 0.75, durationWeeks: 26 },
  { id: 'boom', headline: 'Ad market booms', body: 'Brands are spending freely on podcasts this quarter.', boostThemes: ['startups', 'marketing-growth'], boost: 10, adRateMult: 1.25, durationWeeks: 13 },
  { id: 'ai-breakthrough', headline: 'Major AI breakthrough announced', body: 'A new model stuns researchers. Everyone wants to talk about AI.', boostThemes: ['ai', 'tech-regulation', 'remote-work', 'consciousness'], boost: 30 },
  { id: 'space-landing', headline: 'Crewed lunar landing succeeds', body: 'Space fever grips the public.', boostThemes: ['space', 'physics', 'aliens-uap'], boost: 25 },
  { id: 'uap-hearing', headline: 'Government hearing on unexplained aerial phenomena', body: 'Testimony sparks wild speculation online.', boostThemes: ['aliens-uap', 'conspiracy-claims', 'media-trust'], boost: 30 },
  { id: 'championship', headline: 'Historic championship upset', body: 'An underdog team wins it all. Sports talk explodes.', boostThemes: ['pro-leagues', 'athlete-stories', 'sports-business'], boost: 25 },
  { id: 'title-fight', headline: 'Fight of the century announced', body: 'Combat-sports fans are buzzing.', boostThemes: ['combat-sports', 'martial-arts'], boost: 30 },
  { id: 'pandemic-scare', headline: 'New virus scare', body: 'Health officials issue warnings; debate follows.', boostThemes: ['public-health', 'nutrition', 'alt-medicine', 'media-trust'], boost: 25 },
  { id: 'crypto-crash', headline: 'Crypto markets crash', body: 'Fortunes vanish overnight. Crypto sponsors get nervous.', boostThemes: ['crypto', 'stock-picking', 'money-mindset'], boost: 20 },
  { id: 'crypto-rally', headline: 'Crypto rally', body: 'Digital assets soar to new highs.', boostThemes: ['crypto', 'venture-capital'], boost: 25 },
  { id: 'heatwave', headline: 'Record heatwave', body: 'Extreme weather pushes climate back to the top of the agenda.', boostThemes: ['climate-science', 'energy-future', 'nuclear-power'], boost: 20 },
  { id: 'true-crime-doc', headline: 'Hit true-crime documentary drops', body: 'A streaming documentary reignites interest in an old case.', boostThemes: ['unsolved-cases', 'wrongful-convictions', 'cults'], boost: 30 },
  { id: 'comedy-special', headline: 'Controversial comedy special', body: 'A comedian’s special sparks a fight about what’s off-limits.', boostThemes: ['cancel-culture', 'standup', 'free-speech'], boost: 30 },
  { id: 'platform-algo-video', headline: 'VidTube changes its algorithm', body: 'Long-form video gets more reach this season.', boostThemes: [], boost: 0, platformShift: 'video', durationWeeks: 20 },
  { id: 'platform-algo-shorts', headline: 'ClipTok pushes podcast clips', body: 'Short clips of podcasts are going viral more than ever.', boostThemes: [], boost: 0, platformShift: 'shorts', durationWeeks: 20 },
  { id: 'platform-crackdown', headline: 'Platforms crack down on misinformation', body: 'Stricter moderation rules hit controversial health and political content.', boostThemes: ['media-trust', 'free-speech'], boost: 15 },
  { id: 'industry-consolidation', headline: 'Podcast network mega-merger', body: 'Two big networks merge and start courting independent shows.', boostThemes: [], boost: 0 },
  { id: 'housing-crisis', headline: 'Housing prices hit record high', body: 'Young people are priced out; anger grows.', boostThemes: ['housing', 'generations', 'inequality'], boost: 25 },
  { id: 'tariffs', headline: 'New tariffs announced', body: 'A trade fight escalates between major economies.', boostThemes: ['trade-wars', 'foreign-policy', 'inflation'], boost: 20 },
  { id: 'conflict', headline: 'Overseas conflict escalates', body: 'International news dominates the headlines.', boostThemes: ['war-reporting', 'foreign-policy', 'military-history'], boost: 25 },
  { id: 'scandal-politics', headline: 'Political corruption scandal breaks', body: 'Leaked documents implicate a fictional senator.', boostThemes: ['investigations', 'media-trust', 'local-government'], boost: 25 },
  { id: 'corporate-fraud', headline: 'Major corporate fraud exposed', body: 'A fictional fintech collapses amid fraud claims.', boostThemes: ['corporate-scandals', 'white-collar', 'crypto'], boost: 30 },
  { id: 'longevity-study', headline: 'Landmark longevity study published', body: 'A new study on ageing goes viral.', boostThemes: ['longevity', 'nutrition', 'sleep'], boost: 25 },
  { id: 'psychedelic-trial', headline: 'Psychedelic therapy trial results', body: 'Promising results reignite the debate.', boostThemes: ['psychedelics', 'mental-health', 'consciousness'], boost: 25 },
  { id: 'olympics', headline: 'Summer Games begin', body: 'The world is watching athletics.', boostThemes: ['athlete-stories', 'endurance', 'strength-training'], boost: 25 },
  { id: 'game-launch', headline: 'Blockbuster game launch', body: 'A long-awaited game breaks sales records.', boostThemes: ['video-games', 'esports', 'game-design'], boost: 30 },
  { id: 'movie-strike', headline: 'Hollywood strike', body: 'Writers and actors walk out.', boostThemes: ['movies', 'celebrity-culture', 'remote-work'], boost: 20 },
  { id: 'loneliness-report', headline: 'Report declares loneliness epidemic', body: 'A new report says friendships are in decline.', boostThemes: ['friendship', 'mental-health', 'masculinity'], boost: 20 },
  { id: 'dating-app-scandal', headline: 'Dating app data scandal', body: 'A dating app leaks user data.', boostThemes: ['dating', 'privacy-tech', 'cybersecurity'], boost: 25 },
  { id: 'school-debate', headline: 'National debate over schools', body: 'Curriculum fights go national.', boostThemes: ['education-reform', 'parenting', 'identity'], boost: 20 },
  { id: 'student-debt', headline: 'Student debt relief fight', body: 'Is university worth it? The debate rages.', boostThemes: ['university-value', 'inequality', 'generations'], boost: 20 },
  { id: 'religious-revival', headline: 'Surprising rise in church attendance', body: 'Pollsters note a spiritual revival among young people.', boostThemes: ['faith-modern', 'meditation', 'meaning-of-life'], boost: 20 },
  { id: 'stoic-trend', headline: 'Ancient philosophy trends online', body: 'Stoicism memes are everywhere.', boostThemes: ['stoicism', 'discipline', 'ancient-history'], boost: 20 },
  { id: 'archaeology', headline: 'Major archaeological find', body: 'A lost city is uncovered.', boostThemes: ['ancient-history', 'empires', 'religion-history'], boost: 25 },
  { id: 'cyberattack', headline: 'Massive cyberattack', body: 'Infrastructure is hit by hackers.', boostThemes: ['cybersecurity', 'privacy-tech', 'foreign-policy'], boost: 25 },
  { id: 'social-media-ban', headline: 'Calls to ban social media for teens', body: 'Lawmakers debate restrictions.', boostThemes: ['social-media-effects', 'parenting', 'tech-regulation'], boost: 25 },
  { id: 'nutrition-fad', headline: 'New diet craze', body: 'Everyone is suddenly an expert in nutrition.', boostThemes: ['nutrition', 'alt-medicine', 'strength-training'], boost: 20 },
  { id: 'rate-hike', headline: 'Interest rates jump', body: 'Borrowing gets more expensive.', boostThemes: ['inflation', 'real-estate', 'retirement'], boost: 20 },
  { id: 'billionaire-feud', headline: 'Billionaire feud goes public', body: 'Two fictional tycoons trade insults online.', boostThemes: ['celebrity-culture', 'startups', 'philanthropy'], boost: 20 },
  { id: 'podcast-awards', headline: 'Annual podcast awards announced', body: 'The industry gathers for its big night.', boostThemes: [], boost: 0 },
  { id: 'nuclear-plant', headline: 'New nuclear plant approved', body: 'Energy debates flare.', boostThemes: ['nuclear-power', 'energy-future', 'climate-science'], boost: 20 },
  { id: 'free-speech-case', headline: 'Landmark free-speech case', body: 'A high court hears a major speech case.', boostThemes: ['free-speech', 'cancel-culture'], boost: 25 },
  { id: 'immigration-surge', headline: 'Immigration debate intensifies', body: 'Border policy dominates headlines.', boostThemes: ['immigration', 'populist-movements', 'urban-rural'], boost: 25 },
  { id: 'gun-debate', headline: 'Gun policy debate reignites', body: 'A tragedy sparks fierce disagreement.', boostThemes: ['gun-policy', 'political-polarization'], boost: 25 },
  { id: 'healthcare-bill', headline: 'Healthcare bill advances', body: 'The fight over healthcare policy heats up.', boostThemes: ['healthcare-policy', 'public-health'], boost: 20 },
  { id: 'cult-exposed', headline: 'Secretive group exposed', body: 'Former members speak out about a fictional cult.', boostThemes: ['cults', 'investigations'], boost: 25 },
  { id: 'travel-boom', headline: 'Travel boom', body: 'Everyone is booking trips again.', boostThemes: ['travel', 'food-culture'], boost: 20 },
  { id: 'chess-craze', headline: 'Strategy games craze', body: 'A chess-like show makes strategy cool.', boostThemes: ['game-design', 'learning-skills'], boost: 15 },
  { id: 'music-festival', headline: 'Festival season', body: 'Music festivals draw record crowds.', boostThemes: ['music-industry', 'celebrity-culture'], boost: 20 },
]

// ---------------------------------------------------------------- Personal & professional decisions
export interface DecisionTemplate {
  id: string
  title: string
  body: string
  minWeek?: number
  minListeners?: number
  requiresDayJob?: boolean
  weight: number
  options: { id: string; label: string; hint: string; effect: Effect; risk?: { p: number; fail: Effect } }[]
}

const DECISIONS_BASE: DecisionTemplate[] = [
  { id: 'family-birthday', title: 'Family birthday vs recording', body: 'A close family member’s birthday falls on your recording day.', weight: 3, options: [
    { id: 'family', label: 'Go to the party', hint: 'Lose a little momentum, gain stability.', effect: { relStability: 10, satisfaction: 6, stress: -6, listenersPct: -0.01, text: 'You went to the party. Family appreciated it.' } },
    { id: 'record', label: 'Record anyway', hint: 'Keep the schedule, strain relationships.', effect: { relStability: -12, stress: 5, text: 'You recorded. Someone at home is upset.' } },
  ] },
  { id: 'boss-podcast', title: 'Your boss heard the podcast', body: 'Your manager is unhappy you discussed work-adjacent topics on air.', requiresDayJob: true, weight: 2, options: [
    { id: 'apologize', label: 'Apologize and tone it down', hint: 'Keep the job; feel muzzled.', effect: { motivation: -8, stress: 4, text: 'You kept the job but feel muzzled.' } },
    { id: 'quit', label: 'Quit the day job', hint: 'All-in on podcasting. No more salary.', effect: { quitDayJob: true, motivation: 15, stress: 8, text: 'You quit. It is all podcast now.' } },
    { id: 'ignore', label: 'Ignore it', hint: 'Might blow over…', effect: { text: 'You ignored it.' }, risk: { p: 0.4, fail: { quitDayJob: true, stress: 15, satisfaction: -10, text: 'You were let go from your day job.' } } },
  ] },
  { id: 'health-scare', title: 'Health warning', body: 'Your doctor says your blood pressure is too high.', weight: 2, options: [
    { id: 'slow', label: 'Take a lighter week', hint: 'Health first.', effect: { health: 12, stress: -12, energy: 10, listenersPct: -0.01, text: 'You eased off. Your body thanks you.' } },
    { id: 'push', label: 'Push through', hint: 'Risky.', effect: { stress: 6, text: 'You pushed through.' }, risk: { p: 0.35, fail: { health: -20, energy: -20, text: 'You collapsed from exhaustion and lost a week.' } } },
  ] },
  { id: 'free-gear', title: 'Gear giveaway', body: 'An audio company offers free equipment in exchange for an unlabeled shout-out.', weight: 2, options: [
    { id: 'disclose', label: 'Accept, but disclose it', hint: 'Honest and better audio.', effect: { cash: 300, trait: { transparency: 3 }, text: 'You disclosed the gift on air.' } },
    { id: 'hide', label: 'Accept without disclosure', hint: 'Better audio; risky.', effect: { cash: 300, text: 'You took the free gear quietly.' }, risk: { p: 0.3, fail: { trait: { honesty: -8, transparency: -10 }, rep: { listeners: -6, journalists: -5 }, text: 'Listeners found out the plug was paid. Trust dropped.' } } },
    { id: 'decline', label: 'Decline', hint: 'Keep your independence.', effect: { trait: { independence: 3 }, text: 'You declined the offer.' } },
  ] },
  { id: 'rival-diss', title: 'A rival mocks you', body: 'A competing host made fun of your show on air.', minListeners: 500, weight: 2, options: [
    { id: 'respond', label: 'Fire back on your show', hint: 'Entertaining, but petty.', effect: { listenersPct: 0.03, rep: { podcastIndustry: -4 }, trait: { professionalism: -3, entertainment: 3 }, text: 'Your comeback clip did numbers. Some peers found it petty.' } },
    { id: 'invite', label: 'Invite them on', hint: 'Turn conflict into content.', effect: { rep: { podcastIndustry: 4 }, trait: { professionalism: 3 }, text: 'You extended an olive branch. People noticed.' } },
    { id: 'ignore', label: 'Ignore it', hint: 'Stay classy.', effect: { trait: { professionalism: 2 }, text: 'You ignored it.' } },
  ] },
  { id: 'burnout-signs', title: 'You are running on fumes', body: 'Friends notice you seem exhausted and short-tempered.', weight: 2, options: [
    { id: 'vacation', label: 'Take a week off', hint: 'Skip a week, recover strongly.', effect: { stress: -25, energy: 25, listenersPct: -0.02, satisfaction: 8, text: 'You took a real break.' } },
    { id: 'therapy', label: 'See a therapist ($150)', hint: 'Steady improvement.', effect: { cash: -150, stress: -12, motivation: 5, text: 'Therapy helped.' } },
    { id: 'ignore', label: 'Ignore it', hint: 'Burnout risk rises.', effect: { stress: 8, text: 'You kept grinding.' } },
  ] },
  { id: 'fan-meetup', title: 'Fans want a meetup', body: 'Listeners are asking for a live meetup in your city.', minListeners: 1_000, weight: 2, options: [
    { id: 'host', label: 'Host it ($400)', hint: 'Deepen loyalty.', effect: { cash: -400, rep: { listeners: 6 }, listenersPct: 0.02, energy: -8, text: 'The meetup was a hit. Loyal fans became evangelists.' } },
    { id: 'skip', label: 'Not yet', hint: 'Save money and energy.', effect: { text: 'You passed on a meetup for now.' } },
  ] },
  { id: 'partner-move', title: 'Partner’s job offer', body: 'Your partner has a job offer in another city and wants you to come.', weight: 1, options: [
    { id: 'move', label: 'Move together ($2,000)', hint: 'Relationship strong, network weaker.', effect: { cash: -2000, relStability: 15, rep: { podcastIndustry: -3 }, stress: 8, text: 'You moved. New city, same love.' } },
    { id: 'stay', label: 'Stay for your career', hint: 'Relationship strains.', effect: { relStability: -20, satisfaction: -6, text: 'You stayed. Long-distance is hard.' } },
  ] },
  { id: 'leaked-guest-list', title: 'Upcoming guest list leaked', body: 'Someone leaked your upcoming bookings to a gossip account.', minListeners: 2_000, weight: 1, options: [
    { id: 'lean', label: 'Lean into the hype', hint: 'Buzz, but guests may be annoyed.', effect: { listenersPct: 0.02, rep: { guests: -4 }, text: 'Buzz grew; a few guests felt exposed.' } },
    { id: 'apologize', label: 'Apologize to guests', hint: 'Protect relationships.', effect: { rep: { guests: 3 }, trait: { professionalism: 2 }, text: 'Guests appreciated your apology.' } },
  ] },
  { id: 'course-offer', title: 'Interviewing masterclass', body: 'A respected broadcaster runs a weekend interviewing workshop for $500.', weight: 2, options: [
    { id: 'attend', label: 'Attend ($500)', hint: '+Interviewing, +Listening.', effect: { cash: -500, skill: { interviewing: 4, listening: 3 }, energy: -5, text: 'You learned a lot at the workshop.' } },
    { id: 'skip', label: 'Skip it', hint: 'Save money.', effect: { text: 'You skipped the workshop.' } },
  ] },
  { id: 'debate-challenge', title: 'Debate challenge', body: 'A firebrand commentator challenges you to a public debate.', minListeners: 3_000, weight: 1, options: [
    { id: 'accept', label: 'Accept', hint: 'High risk, high reward.', effect: { fame: 2, energy: -6, text: 'You accepted the debate.' }, risk: { p: 0.45, fail: { rep: { generalPublic: -5 }, listenersPct: -0.02, text: 'You lost the debate badly. The clip went around.' } } },
    { id: 'decline', label: 'Decline', hint: 'Safe.', effect: { text: 'You declined the debate.' } },
  ] },
  { id: 'tax-bill', title: 'Unexpected tax bill', body: 'Your accountant says you owe more than expected.', minWeek: 26, weight: 2, options: [
    { id: 'pay', label: 'Pay it now', hint: 'Lose cash, stay clean.', effect: { cash: -1200, trait: { commercialReliability: 2 }, text: 'You paid the tax bill.' } },
    { id: 'plan', label: 'Set up a payment plan', hint: 'Smaller hit, some interest.', effect: { cash: -400, stress: 4, text: 'You arranged a payment plan.' } },
  ] },
  { id: 'old-friend-guest', title: 'Old friend wants to be a guest', body: 'A childhood friend with a mediocre story wants to come on.', weight: 2, options: [
    { id: 'yes', label: 'Have them on', hint: 'Loyalty over ratings.', effect: { satisfaction: 6, listenersPct: -0.01, text: 'Your friend was thrilled. Ratings dipped a bit.' } },
    { id: 'no', label: 'Politely decline', hint: 'Protect the show.', effect: { relStability: -3, text: 'You declined. A little awkward.' } },
  ] },
  { id: 'viral-misquote', title: 'Viral misquote', body: 'A clip edited out of context makes it seem you said something outrageous.', minListeners: 1_500, weight: 1, options: [
    { id: 'full-clip', label: 'Post the full clip', hint: 'Facts over noise.', effect: { trait: { transparency: 4 }, rep: { journalists: 2 }, text: 'You posted the full context. Most people moved on.' } },
    { id: 'rant', label: 'Rant about it', hint: 'Fans rally; others roll eyes.', effect: { rep: { listeners: 3, generalPublic: -4 }, trait: { professionalism: -2 }, text: 'Your rant energized fans and annoyed everyone else.' } },
    { id: 'ignore', label: 'Ignore it', hint: 'It may fade… or not.', effect: { text: 'You ignored it.' }, risk: { p: 0.35, fail: { rep: { generalPublic: -6 }, listenersPct: -0.02, text: 'The misquote stuck.' } } },
  ] },
  { id: 'gym-habit', title: 'New year, new habits', body: 'You could commit to a fitness routine.', weight: 2, options: [
    { id: 'commit', label: 'Commit to training', hint: 'Better health, less time.', effect: { health: 8, energy: 6, stress: -4, text: 'You started training. You feel sharper.' } },
    { id: 'skip', label: 'Not now', hint: 'Status quo.', effect: { text: 'You skipped the resolution.' } },
  ] },
  { id: 'network-offer', title: 'Podcast network interest', body: 'A small network offers promotion in exchange for 20% of ad revenue for a year.', minListeners: 2_500, weight: 1, options: [
    { id: 'accept', label: 'Join the network', hint: '+Growth, -revenue share.', effect: { listenersPct: 0.08, cash: -500, rep: { podcastIndustry: 4 }, trait: { independence: -4 }, text: 'You joined the network. Cross-promotion kicked in.' } },
    { id: 'decline', label: 'Stay independent', hint: 'Full control.', effect: { trait: { independence: 4 }, text: 'You stayed independent.' } },
  ] },
  { id: 'equipment-failure', title: 'Recording disaster', body: 'Your audio corrupted halfway through an episode.', weight: 2, options: [
    { id: 'rerecord', label: 'Re-record (extra hours)', hint: 'Tiring but professional.', effect: { energy: -10, trait: { reliability: 2 }, text: 'You re-recorded the episode.' } },
    { id: 'post-anyway', label: 'Publish the rough version', hint: 'Listeners notice.', effect: { rep: { listeners: -3 }, trait: { professionalism: -2 }, text: 'You published rough audio. Comments noticed.' } },
  ] },
  { id: 'charity-ask', title: 'Charity fundraiser', body: 'A local charity asks you to host a fundraising episode.', minListeners: 300, weight: 2, options: [
    { id: 'host', label: 'Host it', hint: 'Goodwill.', effect: { rep: { generalPublic: 5, listeners: 3 }, energy: -4, text: 'You raised money for charity. People noticed.' } },
    { id: 'decline', label: 'Decline', hint: 'No time.', effect: { text: 'You declined the fundraiser.' } },
  ] },
  { id: 'sick-kid', title: 'Family emergency', body: 'A family member is in hospital this week.', weight: 1, options: [
    { id: 'be-there', label: 'Be there', hint: 'Skip work this week.', effect: { relStability: 15, satisfaction: 4, stress: 6, listenersPct: -0.015, text: 'You were there when it mattered.' } },
    { id: 'work', label: 'Keep working', hint: 'Career over family.', effect: { relStability: -20, stress: 12, satisfaction: -12, text: 'You kept working. It weighs on you.' } },
  ] },
  { id: 'paid-takedown', title: 'Paid hit piece offer', body: 'Someone offers $3,000 to trash a rival on air with unverified claims.', minListeners: 1_000, weight: 1, options: [
    { id: 'refuse', label: 'Refuse', hint: 'Integrity.', effect: { trait: { honesty: 4, independence: 3 }, text: 'You refused the bribe.' } },
    { id: 'accept', label: 'Take the money', hint: 'Unethical and risky.', effect: { cash: 3000, trait: { honesty: -10, accuracy: -8 }, text: 'You took the money.' }, risk: { p: 0.6, fail: { rep: { journalists: -15, podcastIndustry: -12, listeners: -8 }, trait: { honesty: -10 }, text: 'The payment was exposed. Your credibility cratered.' } } },
  ] },
  { id: 'mentor-offer', title: 'A veteran host offers mentorship', body: 'An established host offers monthly coaching calls.', minListeners: 800, weight: 1, options: [
    { id: 'accept', label: 'Accept gratefully', hint: '+Skills, +industry rep.', effect: { skill: { interviewing: 3, networking: 3 }, rep: { podcastIndustry: 4 }, text: 'Your new mentor is generous with advice.' } },
    { id: 'decline', label: 'Go it alone', hint: 'Independence.', effect: { trait: { independence: 2 }, text: 'You declined the mentorship.' } },
  ] },
  { id: 'loan-shark', title: 'Too-good-to-be-true loan', body: 'A lender offers $5,000 instantly at a high rate.', weight: 1, options: [
    { id: 'take', label: 'Take it', hint: '+$5,000 cash, +$7,000 debt.', effect: { cash: 5000, debt: 7000, text: 'You took the loan. (Debt +$7,000.)' } },
    { id: 'decline', label: 'Decline', hint: 'Avoid debt.', effect: { text: 'You declined the loan.' } },
  ] },
]


export const HISTORY_TEMPLATES: HistoryTemplate[] = [...HISTORY_BASE, ...HISTORY_TEMPLATES_2]
export const WORLD_EVENTS: WorldEventTemplate[] = [...WORLD_BASE, ...WORLD_EVENTS_2]
export const DECISIONS: DecisionTemplate[] = [...DECISIONS_BASE, ...DECISIONS_2]
