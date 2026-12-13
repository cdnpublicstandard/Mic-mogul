import type { RegionId } from './regions'

/**
 * Simulated news (2.0 Phase 5). Every place, company, team and person here is invented, so a
 * simulated story can never be mistaken for a report about the real world. Stories are spread
 * evenly across regions and mix serious, light and odd topics.
 */
export const FICTIONAL_PLACES: Record<Exclude<RegionId, 'global'>, string[]> = {
  africa: ['Port Kesange', 'Mbaliro', 'Tessanou', 'Lake Ondiri', 'Karumba Heights', 'Sabeloville', 'Ouaddane', 'Nyakoro'],
  asiaPacific: ['Haruma Bay', 'New Calder', 'Sungrai', 'Tavua Point', 'Kowanshi', 'Linmore', 'Bayan Tala', 'Port Merrin'],
  europe: ['Valdmark', 'Ostrava Nova', 'Lindenhall', 'Porto Vellas', 'Kastelgrad', 'Saint-Arnaud-sur-Mer', 'Bremholt', 'Corvella'],
  latinAmerica: ['San Teodoro', 'Puerto Alcaraz', 'Villa Mirena', 'Cerro Azulado', 'Santa Lucerna', 'Isla Corvo', 'Quebrada Honda', 'Nuevo Ibarra'],
  middleEast: ['Qasr al-Nahra', 'Wadi Sameen', 'Port Hadira', 'Al-Rimal', 'Tel Marun', 'Bab Zahra', 'Jabal Noor', 'Ras Kahil'],
  northAmerica: ['Cedar Falls Junction', 'Port Wexley', 'Maple Hollow', 'Fort Arden', 'New Halcyon', 'Redstone Bay', 'Clearwater Ridge', 'Elkhorn City'],
  southAsia: ['Rajapur Nagar', 'Kalindi', 'Sarvapur', 'Tashkara', 'Port Devani', 'Nilgarh', 'Almaz-Ata', 'Chandrakot'],
}
const COMPANIES = ['Halvorsen Dynamics', 'Brightwell Foods', 'Quillon Systems', 'Marrowgate Bank', 'Peregrine Air', 'Tessellate AI', 'Okonkwo Mining', 'Sunvale Energy', 'Corvid Labs', 'Lumen & Rye', 'Atlas Freight', 'Northwind Pharma']
const TEAMS = ['the Harbour Kites', 'Valdmark United', 'the Desert Falcons', 'San Teodoro FC', 'the Red Cranes', 'the Northshore Wolves']
const ARTISTS = ['the band Paper Lanterns', 'singer Ama Sereno', 'the duo Glass Harbour', 'rapper K-Tide', 'the orchestra Nova Sinfonia']

export interface StoryTemplate {
  themeId: string
  title: string
  summary: string
  /** light, quirky or entertainment stories */
  light?: boolean
  /** scheduled ahead: appears as "upcoming" first */
  upcoming?: boolean
  /** base chance the first reports are fully accurate (else partly true or false) */
  reliability: number
}

export const STORY_TEMPLATES: StoryTemplate[] = [
  { themeId: 'elections', title: 'Snap election called in {place}', summary: 'Leaders in {place} have called an early vote after a coalition collapsed.', reliability: 0.9 },
  { themeId: 'elections', title: 'Disputed count delays result in {place}', summary: 'Both sides claim victory while officials recount ballots.', reliability: 0.6 },
  { themeId: 'immigration', title: 'Boat arrivals rise sharply near {place}', summary: 'Coastguards report more crossings this month than in all of last year.', reliability: 0.75 },
  { themeId: 'foreign-policy', title: 'Regional summit opens in {place}', summary: 'Neighbouring governments meet to discuss water rights and trade.', upcoming: true, reliability: 0.95 },
  { themeId: 'war-reporting', title: 'Border clashes reported near {place}', summary: 'Early reports describe fighting; casualty figures are unconfirmed.', reliability: 0.5 },
  { themeId: 'war-reporting', title: 'Ceasefire talks resume in {place}', summary: 'Negotiators return after a three-week pause.', reliability: 0.85 },
  { themeId: 'inflation', title: 'Food prices jump 9% in {place}', summary: 'Households report bread and cooking oil costs rising week on week.', reliability: 0.8 },
  { themeId: 'housing', title: 'Rent protest fills the streets of {place}', summary: 'Tenants demand a cap after rents doubled in five years.', reliability: 0.85 },
  { themeId: 'trade-wars', title: '{place} slaps tariffs on imported steel', summary: 'Trading partners threaten to respond in kind.', reliability: 0.85 },
  { themeId: 'corporate-scandals', title: 'Whistle-blower accuses {company} of hiding losses', summary: 'Leaked documents suggest the books were cooked. The company denies it.', reliability: 0.45 },
  { themeId: 'corporate-scandals', title: '{company} recalls a million products', summary: 'A fault could cause overheating, regulators say.', reliability: 0.9 },
  { themeId: 'startups', title: 'Garage start-up from {place} becomes a billion-dollar company', summary: 'Three friends and a delivery app; investors are queueing up.', reliability: 0.8 },
  { themeId: 'remote-work', title: '{company} orders staff back to the office five days a week', summary: 'Employees threaten to walk out.', reliability: 0.85 },
  { themeId: 'crypto', title: 'Crypto exchange in {place} freezes withdrawals', summary: 'Customers cannot reach their money; the founders have gone quiet.', reliability: 0.6 },
  { themeId: 'stock-picking', title: '{company} shares soar 40% on surprise results', summary: 'Analysts scramble to explain the jump.', reliability: 0.9 },
  { themeId: 'ai', title: '{company} unveils an AI that writes its own software', summary: 'Experts are split on whether the demo was real.', reliability: 0.5 },
  { themeId: 'ai', title: 'AI tutor trial in {place} schools shows big gains', summary: 'Early results look strong; critics want a larger study.', reliability: 0.65 },
  { themeId: 'tech-regulation', title: 'Regulators in {place} move to break up a tech giant', summary: 'The case could take years.', reliability: 0.8 },
  { themeId: 'cybersecurity', title: 'Ransomware attack shuts hospitals in {place}', summary: 'Patients are being diverted; officials blame criminal hackers.', reliability: 0.75 },
  { themeId: 'privacy-tech', title: 'Face-scanning cameras go up across {place}', summary: 'Supporters cite safety; privacy groups are alarmed.', reliability: 0.85 },
  { themeId: 'space', title: 'Private rocket launch scheduled from {place}', summary: 'A first crewed flight from the new spaceport.', upcoming: true, reliability: 0.95 },
  { themeId: 'space', title: 'Amateur astronomers in {place} spot a new comet', summary: 'It may be visible to the naked eye next month.', light: true, reliability: 0.85 },
  { themeId: 'climate-science', title: 'Record heatwave grips {place}', summary: 'Temperatures broke a hundred-year record for the third day running.', reliability: 0.9 },
  { themeId: 'climate-science', title: 'Floods force thousands from their homes in {place}', summary: 'Aid groups are struggling to reach villages.', reliability: 0.85 },
  { themeId: 'energy-future', title: 'Nationwide blackout hits {place}', summary: 'Power returned after 14 hours; nobody knows why it failed.', reliability: 0.7 },
  { themeId: 'nuclear-power', title: '{place} votes to build its first nuclear plant', summary: 'Opponents promise to fight it in court.', reliability: 0.9 },
  { themeId: 'public-health', title: 'Mystery illness reported in {place}', summary: 'Health officials say it is too early to know the cause.', reliability: 0.4 },
  { themeId: 'public-health', title: 'Vaccination drive in {place} reaches a million children', summary: 'A record campaign in remote areas.', reliability: 0.9 },
  { themeId: 'mental-health', title: 'Study: one in three young adults in {place} feels lonely every day', summary: 'Researchers call it a quiet epidemic.', reliability: 0.75 },
  { themeId: 'nutrition', title: '{company} accused of misleading health labels', summary: 'Campaigners say the "healthy" range is full of sugar.', reliability: 0.6 },
  { themeId: 'longevity', title: 'Village in {place} has the most centenarians per person', summary: 'Locals credit long walks, beans and gossip.', light: true, reliability: 0.7 },
  { themeId: 'pro-leagues', title: 'Underdogs {team} win the title', summary: 'A side tipped for relegation lifted the trophy.', light: true, reliability: 0.98 },
  { themeId: 'pro-leagues', title: 'Cup final set for {place}', summary: 'Tickets sold out in four minutes.', upcoming: true, light: true, reliability: 0.98 },
  { themeId: 'athlete-stories', title: 'Marathon runner from {place} finishes after a fall', summary: 'Her last mile is the clip everyone is sharing.', light: true, reliability: 0.9 },
  { themeId: 'combat-sports', title: 'Title fight in {place} ends in controversy', summary: 'Fans and pundits are arguing about the scoring.', light: true, reliability: 0.9 },
  { themeId: 'sports-business', title: '{team} sold to a sovereign wealth fund', summary: 'Supporters are split over the new owners.', reliability: 0.8 },
  { themeId: 'movies', title: 'Low-budget film from {place} tops the box office', summary: 'Shot on phones for less than a car costs.', light: true, reliability: 0.9 },
  { themeId: 'music-industry', title: '{artist} announces a surprise world tour', summary: 'First stop: {place}.', light: true, upcoming: true, reliability: 0.9 },
  { themeId: 'music-industry', title: 'Streaming row: {artist} pulls catalogue from platforms', summary: 'A fight over pay for musicians.', light: true, reliability: 0.8 },
  { themeId: 'celebrity-culture', title: 'Royal wedding planned in {place}', summary: 'The guest list is already a national argument.', light: true, upcoming: true, reliability: 0.9 },
  { themeId: 'video-games', title: 'Indie game made in {place} sells five million copies', summary: 'Two developers, four years, one cat.', light: true, reliability: 0.9 },
  { themeId: 'esports', title: 'Teen from {place} wins world esports title', summary: 'Prize money: more than his parents earn in a decade.', light: true, reliability: 0.9 },
  { themeId: 'absurd-news', title: 'Escaped goat elected honorary mayor of {place}', summary: 'Officials insist it is "symbolic".', light: true, reliability: 0.95 },
  { themeId: 'absurd-news', title: 'Town in {place} builds the world’s largest sandwich', summary: 'Two tonnes, and nobody can agree what is in it.', light: true, reliability: 0.95 },
  { themeId: 'animal-cognition', title: 'Crows in {place} learn to trade bottle caps for food', summary: 'Scientists are delighted; shopkeepers less so.', light: true, reliability: 0.75 },
  { themeId: 'aliens-uap', title: 'Pilots report strange lights over {place}', summary: 'The air force says it is looking into it.', light: true, reliability: 0.35 },
  { themeId: 'ancient-history', title: 'Archaeologists uncover a lost city near {place}', summary: 'Early dating suggests it is 3,000 years old.', reliability: 0.7 },
  { themeId: 'education-reform', title: '{place} scraps homework for under-12s', summary: 'Parents and teachers are divided.', reliability: 0.9 },
  { themeId: 'university-value', title: 'Universities in {place} cut tuition to zero', summary: 'Funded by a new tax on graduates.', reliability: 0.85 },
  { themeId: 'unsolved-cases', title: 'New lead in a 30-year-old disappearance in {place}', summary: 'Police have reopened the file after a tip.', reliability: 0.55 },
  { themeId: 'wrongful-convictions', title: 'Man freed after 22 years in {place} prison', summary: 'New evidence points to someone else.', reliability: 0.85 },
  { themeId: 'white-collar', title: 'Minister in {place} accused of taking bribes', summary: 'The minister calls it a smear.', reliability: 0.45 },
  { themeId: 'cults', title: 'Former members speak out about a commune near {place}', summary: 'Their stories do not all match.', reliability: 0.55 },
  { themeId: 'media-trust', title: 'Fake video of a leader spreads across {place}', summary: 'It was viewed millions of times before being flagged.', reliability: 0.8 },
  { themeId: 'free-speech', title: 'Comedian in {place} charged over a joke', summary: 'Free-speech groups protest the case.', reliability: 0.8 },
  { themeId: 'faith-modern', title: 'Record pilgrimage crowds expected in {place}', summary: 'Organisers prepare for two million visitors.', upcoming: true, reliability: 0.9 },
  { themeId: 'food-culture', title: 'Street-food stall in {place} wins a top culinary award', summary: 'The queue is now three hours long.', light: true, reliability: 0.9 },
  { themeId: 'travel', title: 'Tourists flood {place} after a viral video', summary: 'Locals want a visitor cap.', light: true, reliability: 0.85 },
  { themeId: 'philanthropy', title: 'Anonymous donor gives every family in {place} a year’s rent', summary: 'Nobody knows who it is.', light: true, reliability: 0.6 },
  { themeId: 'generations', title: 'Teenagers in {place} ditch smartphones for flip phones', summary: 'A trend, or just a few hundred kids?', light: true, reliability: 0.6 },
  { themeId: 'architecture', title: 'Wooden skyscraper opens in {place}', summary: 'The tallest timber building yet.', light: true, reliability: 0.9 },
  { themeId: 'books', title: 'Debut novelist from {place} wins a major prize', summary: 'The book was rejected 41 times.', light: true, reliability: 0.9 },
]

export function fillTemplate(s: string, place: string, pick: (n: number) => number): string {
  return s
    .replace(/\{place\}/g, place)
    .replace(/\{company\}/g, () => COMPANIES[pick(COMPANIES.length)])
    .replace(/\{team\}/g, () => TEAMS[pick(TEAMS.length)])
    .replace(/\{artist\}/g, () => ARTISTS[pick(ARTISTS.length)])
}

/** Simulated outlets that "report" simulated stories. */
export const SIM_OUTLETS = ['The Global Wire (simulated)', 'Newsdesk 24 (simulated)', 'The Courier Network (simulated)', 'Planet Report (simulated)', 'Open Feed (simulated)']
