/**
 * Keyword map that files an imported headline under one of the game's topics (2.0 Phase 5).
 * This only decides which in-game topic a real story feeds; it never adds facts to the story.
 * Unmatched headlines go to "Breaking news analysis".
 */
export const NEWS_KEYWORDS: Record<string, string[]> = {
  'tax-policy': ['tax', 'taxes', 'budget', 'treasury'],
  immigration: ['immigration', 'migrant', 'migrants', 'asylum', 'refugee', 'refugees', 'border', 'deportation'],
  elections: ['election', 'elections', 'vote', 'voters', 'poll', 'polls', 'ballot', 'campaign', 'candidate', 'referendum', 'parliament'],
  'free-speech': ['censorship', 'free speech', 'press freedom'],
  'healthcare-policy': ['healthcare', 'hospital', 'hospitals', 'insurance', 'medicare', 'nhs'],
  'foreign-policy': ['summit', 'diplomat', 'diplomatic', 'sanctions', 'treaty', 'embassy', 'foreign minister', 'un security council', 'nato'],
  'local-government': ['mayor', 'city council', 'municipal', 'governor'],
  'war-reporting': ['war', 'airstrike', 'airstrikes', 'missile', 'troops', 'ceasefire', 'conflict', 'military', 'shelling', 'invasion'],
  'media-trust': ['journalist', 'journalists', 'newspaper', 'broadcaster', 'misinformation', 'disinformation'],
  investigations: ['investigation', 'probe', 'leaked', 'inquiry'],
  startups: ['startup', 'startups', 'founder', 'unicorn'],
  'remote-work': ['layoffs', 'jobs report', 'workers', 'strike', 'union', 'unemployment', 'hiring'],
  'corporate-scandals': ['fraud', 'scandal', 'lawsuit', 'fined', 'antitrust', 'recall'],
  'small-business': ['small business', 'small businesses', 'retailer', 'retailers'],
  inflation: ['inflation', 'prices', 'cost of living', 'interest rate', 'interest rates', 'central bank', 'fuel prices'],
  housing: ['housing', 'rent', 'rents', 'mortgage', 'mortgages', 'homelessness'],
  inequality: ['poverty', 'inequality', 'wages', 'minimum wage'],
  'trade-wars': ['tariff', 'tariffs', 'trade deal', 'exports', 'imports', 'trade war'],
  'stock-picking': ['stocks', 'shares', 'stock market', 'earnings', 'nasdaq', 'dow', 'ipo'],
  crypto: ['bitcoin', 'crypto', 'cryptocurrency', 'blockchain', 'ethereum', 'stablecoin'],
  'real-estate': ['property market', 'real estate', 'home sales'],
  ai: ['ai', 'artificial intelligence', 'chatbot', 'machine learning', 'openai', 'robot', 'robots'],
  'social-media-effects': ['social media', 'tiktok', 'instagram', 'influencer', 'influencers', 'youtube'],
  'privacy-tech': ['privacy', 'surveillance', 'data breach', 'spyware'],
  space: ['nasa', 'rocket', 'satellite', 'moon', 'mars', 'astronaut', 'spacecraft', 'launch pad', 'esa', 'isro', 'spacex'],
  gadgets: ['smartphone', 'iphone', 'gadget', 'laptop', 'console', 'headset'],
  cybersecurity: ['hack', 'hackers', 'hacked', 'cyberattack', 'ransomware', 'malware', 'outage'],
  physics: ['physics', 'particle', 'quantum', 'telescope', 'black hole', 'galaxy'],
  'climate-science': ['climate', 'heatwave', 'flood', 'floods', 'drought', 'wildfire', 'wildfires', 'emissions', 'cyclone', 'hurricane', 'typhoon', 'glacier'],
  biology: ['species', 'fossil', 'dna', 'genome', 'dinosaur', 'evolution'],
  psychology: ['psychology', 'behaviour', 'behavior', 'study finds'],
  neuroscience: ['brain', 'neuroscience', 'dementia', 'alzheimer'],
  nutrition: ['diet', 'nutrition', 'obesity', 'food safety'],
  longevity: ['ageing', 'aging', 'life expectancy', 'centenarian'],
  'mental-health': ['mental health', 'depression', 'anxiety', 'suicide prevention', 'loneliness'],
  'public-health': ['outbreak', 'vaccine', 'vaccines', 'virus', 'pandemic', 'epidemic', 'cholera', 'measles', 'malaria', 'who'],
  sleep: ['sleep', 'insomnia'],
  'pro-leagues': ['league', 'championship', 'cup', 'final', 'match', 'season', 'playoffs', 'tournament', 'olympic', 'olympics', 'world cup', 'cricket', 'football', 'soccer', 'basketball', 'rugby', 'tennis', 'baseball'],
  'athlete-stories': ['athlete', 'retires', 'comeback', 'record-breaking'],
  'sports-business': ['transfer', 'sponsorship deal', 'broadcast rights'],
  'combat-sports': ['boxing', 'ufc', 'mma', 'wrestling', 'title fight'],
  'absurd-news': ['bizarre', 'weird', 'odd', 'viral video', 'escaped', 'mystery'],
  movies: ['film', 'movie', 'box office', 'series', 'netflix', 'oscars', 'festival', 'premiere', 'trailer'],
  'music-industry': ['album', 'concert', 'tour', 'singer', 'rapper', 'band', 'grammy', 'chart', 'streaming'],
  'celebrity-culture': ['celebrity', 'star', 'royal', 'royals', 'wedding', 'red carpet'],
  'video-games': ['video game', 'gaming', 'nintendo', 'playstation', 'xbox'],
  esports: ['esports'],
  'ancient-history': ['archaeologists', 'archaeological', 'ancient', 'tomb', 'ruins'],
  'modern-history': ['anniversary', 'memorial'],
  'faith-modern': ['pope', 'church', 'mosque', 'temple', 'religious', 'pilgrimage'],
  'education-reform': ['school', 'schools', 'teachers', 'exam', 'exams', 'curriculum'],
  'university-value': ['university', 'universities', 'tuition', 'students'],
  'unsolved-cases': ['missing', 'murder', 'cold case', 'manhunt'],
  'wrongful-convictions': ['exonerated', 'wrongful conviction', 'acquitted', 'appeal court'],
  'white-collar': ['embezzlement', 'money laundering', 'bribery', 'corruption'],
  architecture: ['skyscraper', 'architecture', 'bridge', 'city plan'],
  books: ['novel', 'author', 'book prize', 'literary'],
  'energy-future': ['energy', 'electricity', 'power grid', 'blackout', 'solar', 'wind farm', 'oil', 'gas', 'opec'],
  'nuclear-power': ['nuclear plant', 'reactor', 'nuclear power'],
  'animal-cognition': ['whale', 'whales', 'dolphin', 'dolphins', 'octopus', 'crow', 'primate', 'chimpanzee', 'elephant', 'wildlife', 'zoo'],
  'aliens-uap': ['ufo', 'uap', 'alien', 'extraterrestrial'],
  philanthropy: ['charity', 'donation', 'donates', 'aid', 'humanitarian'],
  'food-culture': ['restaurant', 'chef', 'cuisine', 'food festival', 'recipe'],
  travel: ['tourism', 'tourists', 'airline', 'airport', 'flights', 'travel'],
  'tech-regulation': ['regulator', 'regulators', 'big tech', 'competition authority', 'digital markets'],
  'comedy-politics': ['satire', 'comedian'],
}

const ENTRIES = Object.entries(NEWS_KEYWORDS)

/** The game topic a headline best fits, by keyword hits (multi-word phrases count double). */
export function classifyHeadline(text: string): string {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ')} `
  let best = 'breaking-news'
  let bestScore = 0
  for (const [theme, words] of ENTRIES) {
    let s = 0
    for (const w of words) if (t.includes(` ${w} `)) s += w.includes(' ') ? 2 : 1
    if (s > bestScore) { bestScore = s; best = theme }
  }
  return best
}
