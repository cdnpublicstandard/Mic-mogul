import type { DecisionTemplate, HistoryTemplate, WorldEventTemplate } from './events'

/**
 * Phase 6 content expansion: more fictional career events. All events are invented;
 * political events are written so no side is favoured.
 */

type W = [id: string, headline: string, body: string, themes: string[], boost: number, extra?: Partial<WorldEventTemplate>]
const W_ROWS: W[] = [
  ['sleep-study', 'Viral sleep study sparks debate', 'A widely shared study on sleep habits divides experts.', ['sleep', 'longevity', 'public-health'], 20],
  ['gym-craze', 'New fitness craze sweeps the country', 'Everyone is suddenly lifting, running or arguing about both.', ['strength-training', 'endurance', 'discipline'], 20],
  ['nutrition-fight', 'Food-guideline fight goes public', 'Two panels of experts publish opposing dietary advice.', ['nutrition', 'public-health', 'media-trust'], 25],
  ['mental-health-week', 'Mental-health awareness week', 'Personal stories dominate the conversation.', ['mental-health', 'overcoming-adversity', 'friendship'], 20],
  ['housing-protest', 'Rent protests spread', 'Housing costs become the story of the month.', ['housing', 'inflation', 'urban-rural'], 20],
  ['trade-standoff', 'Trade standoff rattles markets', 'Tariff threats fly between two simulated economies.', ['trade-wars', 'free-markets', 'stock-picking'], 20, { adRateMult: 0.9, durationWeeks: 8 }],
  ['ipo-frenzy', 'IPO frenzy', 'A string of blockbuster listings has everyone talking money.', ['startups', 'venture-capital', 'stock-picking'], 25, { adRateMult: 1.1, durationWeeks: 8 }],
  ['layoff-wave', 'Tech layoff wave', 'Thousands lose jobs; career anxiety spikes.', ['remote-work', 'ai', 'money-mindset'], 20],
  ['data-breach', 'Massive data breach', 'Millions of records leak from a fictional retailer.', ['cybersecurity', 'privacy-tech', 'tech-regulation'], 30],
  ['social-ban', 'Lawmakers debate social-media age limits', 'Parents, platforms and free-speech advocates clash.', ['social-media-effects', 'parenting', 'free-speech'], 25],
  ['robotaxi', 'Robotaxis hit city streets', 'Self-driving cars arrive, with excitement and fear.', ['ai', 'gadgets', 'urban-rural'], 20],
  ['quantum-claim', 'Quantum computing milestone claimed', 'Physicists argue about whether it is real.', ['physics', 'ai', 'cybersecurity'], 20],
  ['comet', 'Bright comet visible for weeks', 'Stargazing becomes a national pastime.', ['space', 'physics', 'aliens-uap'], 20],
  ['wildfire-season', 'Severe wildfire season', 'Smoke and evacuations dominate the news.', ['climate-science', 'energy-future', 'hunting-outdoors'], 20],
  ['grid-failure', 'Regional power-grid failure', 'A blackout sparks an energy debate.', ['energy-future', 'nuclear-power', 'local-government'], 25],
  ['trade-deadline', 'Blockbuster league trade', 'A superstar changes teams and fans lose their minds.', ['pro-leagues', 'sports-business'], 25],
  ['esports-final', 'Esports final breaks viewing records', 'Gaming goes mainstream again.', ['esports', 'video-games', 'game-design'], 30],
  ['awards-night', 'Awards-night controversy', 'A speech at a fictional awards show goes viral.', ['movies', 'celebrity-culture', 'cancel-culture'], 25],
  ['museum-find', 'Archaeologists announce a major find', 'An ancient site rewrites a chapter of history.', ['ancient-history', 'empires'], 25],
  ['anniversary', 'Major historical anniversary', 'A centenary brings history back into the spotlight.', ['modern-history', 'military-history'], 20],
  ['philosophy-book', 'Philosophy book tops the charts', 'Unexpectedly, everyone is reading about meaning.', ['meaning-of-life', 'stoicism', 'books'], 20],
  ['meditation-app', 'Meditation app boom', 'Mindfulness goes mass-market.', ['meditation', 'mental-health', 'productivity'], 15],
  ['faith-survey', 'Survey on belief makes waves', 'A fictional survey on religion and meaning sparks discussion.', ['faith-modern', 'religion-history', 'generations'], 20],
  ['campus-debate', 'Campus speech dispute', 'A cancelled talk starts a national argument.', ['free-speech', 'university-value', 'cancel-culture'], 25],
  ['school-reform', 'School reform bill introduced', 'Parents and teachers argue over the changes.', ['education-reform', 'parenting'], 20],
  ['dating-app', 'Dating app scandal', 'A popular app’s algorithm is exposed.', ['dating', 'privacy-tech', 'social-media-effects'], 25],
  ['birth-rate', 'Birth-rate report released', 'Family, work and the future get debated.', ['parenting', 'marriage', 'generations'], 20],
  ['scam-ring', 'Huge investment-scam ring busted', 'Victims tell their stories.', ['white-collar', 'crypto', 'corporate-scandals'], 25],
  ['cold-case', 'Decades-old cold case solved', 'New forensic tools crack a famous mystery.', ['unsolved-cases', 'wrongful-convictions'], 30],
  ['cult-doc', 'Cult survivors speak out', 'A fictional exposé goes viral.', ['cults', 'psychology'], 25],
  ['charity-scandal', 'Charity misuse scandal', 'A big fictional charity is accused of waste.', ['philanthropy', 'media-trust'], 20],
  ['food-trend', 'Strange food trend goes viral', 'Everyone is trying it, nobody agrees if it is good.', ['food-culture', 'nutrition'], 15],
  ['travel-chaos', 'Summer travel chaos', 'Cancelled flights and lost luggage everywhere.', ['travel', 'absurd-news'], 15],
  ['platform-algo', 'Major platform changes its recommendation algorithm', 'Creators scramble to adapt.', ['social-media-effects', 'marketing-growth'], 15, { platformShift: 'video' }],
  ['volcano', 'Volcanic eruption disrupts flights', 'Ash clouds ground planes for days.', ['travel', 'climate-science', 'physics'], 20],
  ['deepfake-scandal', 'Deepfake fools millions', 'A fabricated video of a fictional official spreads before being debunked.', ['ai', 'media-trust', 'tech-regulation'], 30],
  ['longevity-claim', 'Billionaire longevity regimen goes viral', 'A fictional founder’s anti-aging routine divides doctors.', ['longevity', 'nutrition', 'alt-medicine'], 20],
  ['union-drive', 'Wave of union drives', 'Workers at several fictional companies vote to organise.', ['remote-work', 'inequality', 'small-business'], 20],
  ['chess-boom', 'Chess boom', 'A streaming chess rivalry captures the public.', ['learning-skills', 'esports'], 15],
  ['animal-study', 'Animal-intelligence study astonishes', 'Researchers report surprising problem-solving in crows.', ['animal-cognition', 'biology', 'consciousness'], 20],
  ['debate-night', 'Televised debate night', 'Both sides claim victory. Political talk surges.', ['elections', 'political-polarization', 'comedy-politics'], 30],
  ['policy-gridlock', 'Budget gridlock', 'Government shutdown talk dominates.', ['tax-policy', 'local-government', 'inflation'], 20],
]

export const WORLD_EVENTS_2: WorldEventTemplate[] = W_ROWS.map(([id, headline, body, boostThemes, boost, extra]) => ({ id, headline, body, boostThemes, boost, ...extra }))

export const HISTORY_TEMPLATES_2: HistoryTemplate[] = [
  { id: 'ghostwriter', title: 'Ghostwritten articles', description: 'Op-eds under your name were mostly written by someone else.', valence: 'negative', severity: [10, 40], truthWeights: { verified: 4, disputed: 3, misleading: 3 }, sources: ['Former colleagues', 'Investigative journalism'], backgrounds: ['academic', 'politician', 'corporate'] },
  { id: 'fake-followers', title: 'Bought followers', description: 'Claims you once bought social-media followers.', valence: 'negative', severity: [10, 35], truthWeights: { verified: 4, misleading: 3, fabricated: 3 }, sources: ['Online communities', 'Rival podcasters'], backgrounds: ['creator', 'musician'] },
  { id: 'broken-contract', title: 'Walked out on a contract', description: 'A producer says you left a project mid-way.', valence: 'negative', severity: [10, 35], truthWeights: { verified: 3, disputed: 5, misleading: 2 }, sources: ['Former partners', 'Legal proceedings'] },
  { id: 'gambling', title: 'Gambling debts', description: 'Stories of a gambling habit in your twenties.', valence: 'negative', severity: [15, 50], truthWeights: { verified: 3, disputed: 3, misleading: 2, fabricated: 3 }, sources: ['Former partners', 'Investigative journalism'] },
  { id: 'prank-gone-wrong', title: 'Prank gone wrong', description: 'An old prank video where someone got hurt.', valence: 'negative', severity: [15, 50], truthWeights: { verified: 5, misleading: 4, fabricated: 1 }, sources: ['Online communities'], backgrounds: ['creator', 'comedian', 'student'] },
  { id: 'misquoted-source', title: 'Misquoted a source', description: 'A former interviewee says you twisted their words years ago.', valence: 'negative', severity: [15, 45], truthWeights: { verified: 3, disputed: 4, misleading: 3, fabricated: 2 }, sources: ['Former colleagues', 'Investigative journalism'], backgrounds: ['journalist'] },
  { id: 'tax-trouble', title: 'Tax dispute', description: 'An old dispute with the tax office over unpaid tax.', valence: 'negative', severity: [10, 40], truthWeights: { verified: 5, disputed: 3, misleading: 2 }, sources: ['Legal proceedings'], backgrounds: ['entrepreneur', 'heir', 'athlete'] },
  { id: 'cheating-scandal', title: 'Competition cheating claim', description: 'A rival says you cheated in an amateur competition.', valence: 'negative', severity: [10, 40], truthWeights: { verified: 2, disputed: 4, fabricated: 4 }, sources: ['Former colleagues', 'Online communities'], backgrounds: ['athlete', 'student'] },
  { id: 'ex-cult', title: 'Former group membership', description: 'You were once part of a controversial self-help group.', valence: 'negative', severity: [15, 45], truthWeights: { verified: 6, misleading: 4 }, sources: ['Investigative journalism', 'Former partners'] },
  { id: 'friend-falling-out', title: 'Falling-out with a famous friend', description: 'A fictional celebrity says you used them for attention.', valence: 'negative', severity: [10, 40], truthWeights: { disputed: 6, misleading: 3, fabricated: 2 }, sources: ['Public attention', 'Former partners'] },
  { id: 'volunteer-medic', title: 'Volunteer medic', description: 'You spent a summer volunteering at a field clinic.', valence: 'positive', severity: [15, 45], truthWeights: { verified: 10 }, sources: ['Former colleagues', 'Public attention'], backgrounds: ['doctor', 'student'] },
  { id: 'scholarship-fund', title: 'Scholarship fund', description: 'You quietly fund scholarships at your old school.', valence: 'positive', severity: [15, 45], truthWeights: { verified: 10 }, sources: ['Public attention'] },
  { id: 'veteran', title: 'Military service', description: 'Your years of service come to light.', valence: 'positive', severity: [10, 40], truthWeights: { verified: 10 }, sources: ['Public attention', 'Former colleagues'], backgrounds: ['veteran'] },
  { id: 'rescued-animals', title: 'Animal rescue', description: 'You have fostered dozens of rescue animals.', valence: 'positive', severity: [5, 25], truthWeights: { verified: 10 }, sources: ['Online communities'] },
  { id: 'teacher-praise', title: 'Former students speak up', description: 'Former students credit you with changing their lives.', valence: 'positive', severity: [10, 35], truthWeights: { verified: 10 }, sources: ['Former colleagues'], backgrounds: ['teacher', 'academic'] },
  { id: 'early-predictor', title: 'Called it early', description: 'An old video shows you predicting a big trend years ahead.', valence: 'positive', severity: [10, 35], truthWeights: { verified: 10 }, sources: ['Online communities'] },
  { id: 'chess-prodigy', title: 'Childhood prodigy', description: 'You were a junior chess champion.', valence: 'neutral', severity: [0, 10], truthWeights: { verified: 10 }, sources: ['Online communities'] },
  { id: 'failed-pilot', title: 'Failed TV pilot', description: 'An awkward TV pilot you starred in resurfaces.', valence: 'neutral', severity: [0, 15], truthWeights: { verified: 10 }, sources: ['Online communities'] },
  { id: 'twin', title: 'Secret twin', description: 'People discover you have an identical twin.', valence: 'neutral', severity: [0, 10], truthWeights: { verified: 10 }, sources: ['Public attention'] },
  { id: 'old-blog', title: 'Old poetry blog', description: 'Your teenage poetry blog is still online.', valence: 'neutral', severity: [0, 10], truthWeights: { verified: 10 }, sources: ['Online communities'] },
]

export const DECISIONS_2: DecisionTemplate[] = [
  { id: 'wedding-invite', title: 'Friend’s wedding abroad', body: 'A close friend is getting married overseas during a busy week.', weight: 2, options: [
    { id: 'go', label: 'Go to the wedding', hint: 'Costly, but it matters.', effect: { cash: -1500, relStability: 8, satisfaction: 8, stress: -8, listenersPct: -0.01, text: 'You went. Unforgettable.' } },
    { id: 'stay', label: 'Send a gift and stay', hint: 'Keep working.', effect: { cash: -200, relStability: -5, text: 'You sent a gift. They understood, mostly.' } },
  ] },
  { id: 'burnout-friend', title: 'A friend is struggling', body: 'A friend calls late at night needing help.', weight: 2, options: [
    { id: 'help', label: 'Drop everything', hint: 'Lose sleep, keep a friend.', effect: { energy: -12, relStability: 6, satisfaction: 6, text: 'You were there for them.' } },
    { id: 'later', label: 'Call them tomorrow', hint: 'Protect your schedule.', effect: { relStability: -4, text: 'You called the next day.' } },
  ] },
  { id: 'vacation', title: 'Take a real vacation?', body: 'You haven’t had a break in a long time.', minWeek: 26, weight: 2, options: [
    { id: 'go', label: 'Take a week off', hint: 'Recharge; small audience dip.', effect: { cash: -2000, stress: -25, energy: 25, satisfaction: 10, listenersPct: -0.02, text: 'You came back refreshed.' } },
    { id: 'skip', label: 'Keep going', hint: 'Momentum over rest.', effect: { stress: 5, text: 'You kept grinding.' } },
  ] },
  { id: 'book-deal', title: 'Book deal offer', body: 'A publisher wants a book based on your show.', minListeners: 25_000, weight: 2, options: [
    { id: 'accept', label: 'Write the book', hint: 'Advance now, months of extra work.', effect: { cash: 25_000, stress: 12, energy: -10, fame: 2, text: 'You signed. The advance is in the bank; the deadline looms.' } },
    { id: 'ghost', label: 'Use a ghostwriter', hint: 'Less work, some risk.', effect: { cash: 15_000, fame: 1, text: 'A ghostwriter will help.' }, risk: { p: 0.2, fail: { trait: { honesty: -5, transparency: -5 }, rep: { journalists: -4 }, text: 'Reviewers noticed the book doesn’t sound like you.' } } },
    { id: 'decline', label: 'Decline', hint: 'Focus on the show.', effect: { text: 'You declined.' } },
  ] },
  { id: 'tv-pilot', title: 'TV pilot offer', body: 'A streaming service wants to film a pilot of your show.', minListeners: 100_000, weight: 1, options: [
    { id: 'yes', label: 'Film it', hint: 'Exposure; exhausting.', effect: { cash: 40_000, fame: 4, stress: 15, energy: -15, text: 'You filmed a pilot. Fingers crossed.' } },
    { id: 'no', label: 'Stay audio-first', hint: 'Keep control.', effect: { trait: { independence: 2 }, text: 'You stayed independent.' } },
  ] },
  { id: 'brand-collab', title: 'Brand collaboration', body: 'A clothing brand wants a co-branded line.', minListeners: 15_000, weight: 2, options: [
    { id: 'yes', label: 'Do it', hint: 'Money, mild sell-out risk.', effect: { cash: 8_000, trait: { commercialReliability: 2, independence: -1 }, text: 'The collab sold well.' } },
    { id: 'no', label: 'Pass', hint: 'Protect your brand.', effect: { trait: { independence: 1 }, text: 'You passed.' } },
  ] },
  { id: 'speaking-gig', title: 'Keynote invitation', body: 'A conference invites you to give a keynote.', minListeners: 10_000, weight: 2, options: [
    { id: 'yes', label: 'Accept ($5,000 fee)', hint: 'Money and contacts; a lost week of prep.', effect: { cash: 5_000, skill: { charisma: 1, networking: 2 }, energy: -8, text: 'Your keynote went well.' } },
    { id: 'no', label: 'Decline', hint: 'Stay focused.', effect: { text: 'You declined.' } },
  ] },
  { id: 'leak-offer', title: 'Leaked document offered', body: 'Someone offers you a leaked internal memo from a fictional company.', minListeners: 8_000, weight: 1, options: [
    { id: 'verify', label: 'Verify it first ($800)', hint: 'Slow and careful.', effect: { cash: -800, trait: { accuracy: 3 }, rep: { journalists: 4 }, text: 'You verified it and broke a real story.' } },
    { id: 'run', label: 'Run it now', hint: 'Fast and risky.', effect: { listenersPct: 0.02, fame: 1, text: 'You ran it.' }, risk: { p: 0.4, fail: { trait: { accuracy: -8 }, rep: { journalists: -8 }, listenersPct: -0.02, text: 'The memo was fake. Embarrassing.' } } },
    { id: 'pass', label: 'Pass', hint: 'Not worth the risk.', effect: { text: 'You passed.' } },
  ] },
  { id: 'live-heckler', title: 'Heckler at a live event', body: 'Someone heckles you during a live taping.', minListeners: 3_000, weight: 2, options: [
    { id: 'roast', label: 'Roast them', hint: 'Funny or mean?', effect: { fame: 1, skill: { humour: 1 }, text: 'The crowd loved it.' }, risk: { p: 0.25, fail: { trait: { professionalism: -3 }, text: 'Clips made you look like a bully.' } } },
    { id: 'engage', label: 'Hand them the mic', hint: 'Generous.', effect: { trait: { fairness: 2 }, text: 'It turned into a great moment.' } },
  ] },
  { id: 'audio-glitch', title: 'Corrupted recording', body: 'Half of yesterday’s recording is corrupted.', weight: 2, options: [
    { id: 'rerecord', label: 'Re-record your parts', hint: 'Tiring.', effect: { energy: -10, text: 'You re-recorded. Crisis averted.' } },
    { id: 'repair', label: 'Pay for repair ($600)', hint: 'Costly.', effect: { cash: -600, text: 'An engineer saved most of it.' } },
    { id: 'ship', label: 'Publish it rough', hint: 'Listeners might notice.', effect: { rep: { listeners: -2 }, text: 'Some listeners complained about the audio.' } },
  ] },
  { id: 'fan-mail', title: 'A moving letter', body: 'A listener writes that your show helped them through a hard year.', weight: 2, options: [
    { id: 'read', label: 'Read it on air (with permission)', hint: 'Heartfelt.', effect: { motivation: 10, rep: { listeners: 2 }, text: 'Listeners were touched.' } },
    { id: 'reply', label: 'Reply privately', hint: 'Personal.', effect: { motivation: 8, satisfaction: 4, text: 'You wrote back. It made your week.' } },
  ] },
  { id: 'troll-campaign', title: 'Coordinated troll campaign', body: 'Hundreds of fake accounts flood your reviews.', minListeners: 10_000, weight: 1, options: [
    { id: 'report', label: 'Report and ignore', hint: 'Slow but safe.', effect: { stress: 4, text: 'Platforms removed most of it.' } },
    { id: 'address', label: 'Address it on air', hint: 'Rally your fans.', effect: { rep: { listeners: 2 }, fame: 0.5, text: 'Your fans rallied.' } },
  ] },
  { id: 'exclusive-deal', title: 'Exclusive platform offer', body: 'A fictional platform offers money to make your show exclusive.', minListeners: 150_000, weight: 1, options: [
    { id: 'accept', label: 'Go exclusive', hint: 'Big money, smaller reach.', effect: { cash: 120_000, listenersPct: -0.12, trait: { independence: -3 }, text: 'You signed an exclusive deal.' } },
    { id: 'decline', label: 'Stay everywhere', hint: 'Reach over money.', effect: { trait: { independence: 2 }, text: 'You stayed on every platform.' } },
  ] },
  { id: 'intern', title: 'Unpaid intern request', body: 'A student offers to work for free.', weight: 2, options: [
    { id: 'pay', label: 'Hire them paid ($300/week for a month)', hint: 'Fair.', effect: { cash: -1200, energy: 6, rep: { employees: 3 }, text: 'Your paid intern was a big help.' } },
    { id: 'free', label: 'Take them unpaid', hint: 'Cheap; looks bad if it gets out.', effect: { energy: 6, text: 'They helped out.' }, risk: { p: 0.25, fail: { rep: { employees: -5, journalists: -3 }, text: 'A post about unpaid labour went viral.' } } },
    { id: 'no', label: 'Decline', hint: 'Not now.', effect: { text: 'You declined.' } },
  ] },
  { id: 'guest-cancel', title: 'Guest cancels last-minute', body: 'This week’s guest pulled out an hour before recording.', weight: 2, options: [
    { id: 'solo', label: 'Do a solo episode', hint: 'Show must go on.', effect: { skill: { charisma: 1 }, text: 'You winged a solo show.' } },
    { id: 'rerun', label: 'Air a best-of', hint: 'Easy, but listeners notice.', effect: { rep: { listeners: -1 }, text: 'You aired a best-of.' } },
  ] },
  { id: 'misinformation-guest', title: 'Guest made a false claim', body: 'Listeners point out a guest’s claim was false after publishing.', weight: 2, options: [
    { id: 'note', label: 'Add a correction note', hint: 'Responsible.', effect: { trait: { accuracy: 3 }, rep: { journalists: 2 }, text: 'You added a correction.' } },
    { id: 'leave', label: 'Leave it', hint: 'Their words, not yours.', effect: { text: 'You left it.' }, risk: { p: 0.35, fail: { trait: { accuracy: -4 }, rep: { journalists: -4 }, text: 'Critics said you spread misinformation.' } } },
  ] },
  { id: 'political-ad', title: 'Political ad buy', body: 'A fictional campaign wants to buy ads on your show.', minListeners: 20_000, weight: 1, options: [
    { id: 'accept', label: 'Accept (and accept the other side’s too)', hint: 'Even-handed policy.', effect: { cash: 6_000, trait: { fairness: 1 }, text: 'You ran ads from both campaigns.' } },
    { id: 'decline', label: 'No political ads', hint: 'Stay neutral.', effect: { trait: { independence: 2 }, text: 'You declined political advertising.' } },
  ] },
  { id: 'charity-stream', title: 'Charity marathon', body: 'Do a 12-hour charity livestream?', minListeners: 5_000, weight: 1, options: [
    { id: 'yes', label: 'Go for it', hint: 'Exhausting and good.', effect: { energy: -20, fame: 1.5, rep: { generalPublic: 3 }, text: 'You raised a lot for charity.' } },
    { id: 'no', label: 'Donate instead ($1,000)', hint: 'Quiet help.', effect: { cash: -1000, satisfaction: 4, text: 'You donated quietly.' } },
  ] },
  { id: 'competitor-poach', title: 'A rival poaches your guest', body: 'A bigger show grabbed a guest you were courting.', minListeners: 2_000, weight: 2, options: [
    { id: 'shrug', label: 'Move on', hint: 'There are other guests.', effect: { text: 'You moved on.' } },
    { id: 'callout', label: 'Call it out publicly', hint: 'Petty?', effect: { fame: 0.5, trait: { professionalism: -2 }, text: 'You called it out.' } },
  ] },
  { id: 'studio-noise', title: 'Noisy neighbour', body: 'Construction next door is ruining your audio.', weight: 2, options: [
    { id: 'treat', label: 'Buy soundproofing ($900)', hint: 'Permanent fix.', effect: { cash: -900, text: 'Your studio is quiet again.' } },
    { id: 'night', label: 'Record at night', hint: 'Tiring.', effect: { energy: -8, stress: 4, text: 'Late nights it is.' } },
  ] },
  { id: 'side-hustle', title: 'Consulting gig', body: 'A company wants you to consult on their audio strategy.', minWeek: 20, weight: 2, options: [
    { id: 'yes', label: 'Take it ($3,000)', hint: 'Money for time.', effect: { cash: 3000, energy: -10, stress: 5, text: 'Easy money, tiring weeks.' } },
    { id: 'no', label: 'Decline', hint: 'Protect your energy.', effect: { text: 'You declined.' } },
  ] },
  { id: 'award-nom', title: 'Award nomination', body: 'Your show is nominated for a fictional podcast award.', minListeners: 30_000, weight: 1, options: [
    { id: 'campaign', label: 'Campaign for it', hint: 'Time and money.', effect: { cash: -2000, fame: 1, text: 'You campaigned.' }, risk: { p: 0.5, fail: { motivation: -6, text: 'You lost to a rival. Stings.' } } },
    { id: 'relax', label: 'Just show up', hint: 'Let the work speak.', effect: { rep: { podcastIndustry: 2 }, text: 'You enjoyed the night.' } },
  ] },
  { id: 'sleep-trouble', title: 'Insomnia', body: 'You haven’t slept properly in a week.', weight: 2, options: [
    { id: 'doctor', label: 'See a doctor ($200)', hint: 'Sensible.', effect: { cash: -200, health: 6, energy: 8, text: 'A few changes helped.' } },
    { id: 'coffee', label: 'More coffee', hint: 'Short-term fix.', effect: { energy: 4, health: -4, stress: 4, text: 'You powered through.' } },
  ] },
  { id: 'parent-health', title: 'Family health news', body: 'A parent needs help after surgery.', weight: 1, options: [
    { id: 'help', label: 'Spend two weeks helping', hint: 'Family first.', effect: { relStability: 10, satisfaction: 5, listenersPct: -0.02, cash: -800, text: 'You were there.' } },
    { id: 'pay', label: 'Pay for care ($3,000)', hint: 'Keep working.', effect: { cash: -3000, relStability: 2, text: 'You arranged care.' } },
  ] },
  { id: 'cohost-tryout', title: 'Guest-host request', body: 'A rising comic asks to guest-host an episode.', weight: 1, options: [
    { id: 'yes', label: 'Let them', hint: 'Fresh energy.', effect: { listenersPct: 0.005, energy: 6, text: 'It was a fun change of pace.' } },
    { id: 'no', label: 'Decline', hint: 'Keep your voice.', effect: { text: 'You declined.' } },
  ] },
  { id: 'piracy', title: 'Your episodes are being re-uploaded', body: 'A channel is reposting your episodes with ads.', minListeners: 20_000, weight: 1, options: [
    { id: 'takedown', label: 'File takedowns', hint: 'Protect revenue.', effect: { stress: 2, text: 'The channel was taken down.' } },
    { id: 'ignore', label: 'Free exposure', hint: 'Shrug.', effect: { listenersPct: 0.005, text: 'Some new listeners found you through it.' } },
  ] },
  { id: 'new-format-idea', title: 'Format experiment', body: 'You have an idea for a call-in segment.', weight: 2, options: [
    { id: 'try', label: 'Try it', hint: 'Could flop.', effect: { listenersPct: 0.01, text: 'Listeners loved calling in.' }, risk: { p: 0.35, fail: { listenersPct: -0.01, text: 'The segment fell flat.' } } },
    { id: 'skip', label: 'Stick to what works', hint: 'Safe.', effect: { text: 'You kept the format.' } },
  ] },
  { id: 'industry-mixer', title: 'Industry mixer', body: 'Invitation to a podcasting industry party.', weight: 2, options: [
    { id: 'go', label: 'Go and network', hint: 'Contacts.', effect: { skill: { networking: 2 }, energy: -5, rep: { podcastIndustry: 2 }, text: 'You met useful people.' } },
    { id: 'stay', label: 'Stay home', hint: 'Rest.', effect: { energy: 5, text: 'You rested.' } },
  ] },
  { id: 'equipment-theft', title: 'Studio break-in', body: 'Someone stole a microphone from your studio.', weight: 1, options: [
    { id: 'insure', label: 'Claim insurance (keep $300 deductible)', hint: 'Slow but cheap.', effect: { cash: -300, stress: 3, text: 'Insurance covered most of it.' } },
    { id: 'replace', label: 'Replace it today ($900)', hint: 'No downtime.', effect: { cash: -900, text: 'You replaced it the same day.' } },
  ] },
  { id: 'podcast-festival', title: 'Invitation to a podcast festival', body: 'A fictional audio festival wants you on a panel.', minListeners: 15_000, weight: 1, options: [
    { id: 'go', label: 'Go', hint: 'Exposure and contacts.', effect: { cash: -600, fame: 1, skill: { networking: 1 }, rep: { podcastIndustry: 2 }, text: 'Your panel was a hit.' } },
    { id: 'no', label: 'Skip it', hint: 'Save the trip.', effect: { text: 'You skipped it.' } },
  ] },
  { id: 'language-edition', title: 'Translated edition offer', body: 'A company offers to produce a dubbed edition of your show for another market.', minListeners: 60_000, weight: 1, options: [
    { id: 'yes', label: 'License it ($10,000)', hint: 'New audience, less control.', effect: { cash: 10_000, listenersPct: 0.01, text: 'Your show now has an overseas edition.' } },
    { id: 'no', label: 'Decline', hint: 'Keep control.', effect: { text: 'You declined.' } },
  ] },
  { id: 'listener-meetup', title: 'Listener meetup', body: 'Fans want to organise a meetup in your city.', minListeners: 2_000, weight: 2, options: [
    { id: 'attend', label: 'Show up', hint: 'Loyalty.', effect: { energy: -5, rep: { listeners: 3 }, motivation: 6, text: 'Meeting listeners was energising.' } },
    { id: 'skip', label: 'Send a voice note', hint: 'Low effort.', effect: { rep: { listeners: 1 }, text: 'They played your voice note.' } },
  ] },
  { id: 'pay-for-play', title: 'Pay-to-appear request', body: 'A wealthy fictional founder offers $5,000 to be a guest.', minListeners: 5_000, weight: 1, options: [
    { id: 'disclose', label: 'Accept and disclose it as sponsored', hint: 'Honest money.', effect: { cash: 5000, trait: { transparency: 2 }, rep: { listeners: -1 }, text: 'You ran it as a sponsored episode.' } },
    { id: 'hide', label: 'Accept quietly', hint: 'Risky.', effect: { cash: 5000 }as never, risk: { p: 0.35, fail: { trait: { honesty: -8, transparency: -8 }, rep: { journalists: -6, listeners: -4 }, text: 'It came out that the episode was paid for.' } } },
    { id: 'decline', label: 'Decline', hint: 'Integrity.', effect: { trait: { independence: 2 }, text: 'You declined.' } },
  ] },
  { id: 'tech-upgrade-sale', title: 'Gear sale', body: 'A big sale on studio gear this week.', weight: 2, options: [
    { id: 'buy', label: 'Upgrade now ($1,500)', hint: 'Better sound.', effect: { cash: -1500, rep: { listeners: 1 }, text: 'Your audio sounds noticeably better.' } },
    { id: 'skip', label: 'Skip it', hint: 'Save money.', effect: { text: 'You skipped the sale.' } },
  ] },
]
