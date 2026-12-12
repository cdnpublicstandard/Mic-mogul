import type { Background } from '../types'

export const BACKGROUNDS: Background[] = [
  {
    id: 'unemployed', name: 'Unemployed individual', description: 'Nothing to lose and all week to record. Money is the problem.',
    startingCash: 1500, weeklyDayJobIncome: 0, dayJobHours: 0,
    skillBonuses: { emotionalIntelligence: 5 }, reputationBonuses: {}, startingContacts: 1, contactCategories: ['emerging'],
    advantages: ['Maximum free time', 'Relatable underdog story'], disadvantages: ['Very little cash', 'No industry contacts'], historyBias: 0,
  },
  {
    id: 'student', name: 'University student', description: 'Campus access to academics and cheap labour, but exams compete for time.',
    startingCash: 2500, weeklyDayJobIncome: 180, dayJobHours: 15,
    skillBonuses: { research: 10, technicalProduction: 5 }, reputationBonuses: { academic: 5 }, startingContacts: 3, contactCategories: ['academic', 'scientist', 'emerging'],
    advantages: ['Access to academics', 'Fast learner'], disadvantages: ['Low credibility with executives', 'Study commitments'], historyBias: 0.1,
  },
  {
    id: 'journalist', name: 'Journalist', description: 'Trained to research and verify. Some newsroom friends, some newsroom enemies.',
    startingCash: 8000, weeklyDayJobIncome: 900, dayJobHours: 30,
    skillBonuses: { research: 20, factChecking: 20, interviewing: 12, storytelling: 8, networking: 8 }, reputationBonuses: { journalists: 15, political: 5 }, startingContacts: 5, contactCategories: ['journalist', 'politician', 'author'],
    advantages: ['Strong research and fact-checking', 'Press contacts'], disadvantages: ['Past reporting may have made enemies', 'Demanding day job'], historyBias: 0,
  },
  {
    id: 'comedian', name: 'Comedian', description: 'Club circuit veteran. Funny, fearless, and occasionally regrets old jokes.',
    startingCash: 3000, weeklyDayJobIncome: 400, dayJobHours: 20,
    skillBonuses: { humour: 25, charisma: 12, publicSpeaking: 15 }, reputationBonuses: { entertainment: 12 }, startingContacts: 5, contactCategories: ['comedian', 'actor', 'podcaster'],
    advantages: ['Great entertainer', 'Comedy scene contacts'], disadvantages: ['Old material can resurface', 'Lower credibility on serious topics'], historyBias: -0.25,
  },
  {
    id: 'athlete', name: 'Former athlete', description: 'Name recognition among fans and discipline to spare. Media-trained, not media-savvy.',
    startingCash: 20000, weeklyDayJobIncome: 300, dayJobHours: 10,
    skillBonuses: { charisma: 10, leadership: 10 }, reputationBonuses: { generalPublic: 10, entertainment: 5 }, startingContacts: 4, contactCategories: ['athlete', 'entrepreneur'],
    advantages: ['Small existing fame', 'Savings'], disadvantages: ['Weak research skills', 'Typecast as a sports voice'], historyBias: -0.05,
  },
  {
    id: 'entrepreneur', name: 'Entrepreneur', description: 'Built and sold a small company. Knows money, not microphones.',
    startingCash: 45000, weeklyDayJobIncome: 0, dayJobHours: 0,
    skillBonuses: { businessManagement: 20, negotiation: 15, financialManagement: 15, networking: 8 }, reputationBonuses: { business: 15, sponsors: 10 }, startingContacts: 4, contactCategories: ['entrepreneur', 'investor', 'tech'],
    advantages: ['Capital', 'Business network'], disadvantages: ['Failed ventures may resurface', 'Seen as self-promotional'], historyBias: -0.1,
  },
  {
    id: 'academic', name: 'Academic', description: 'Tenured expertise and rigorous thinking. Rigid schedule, modest pay.',
    startingCash: 12000, weeklyDayJobIncome: 1100, dayJobHours: 35,
    skillBonuses: { research: 25, criticalThinking: 20, factChecking: 10 }, reputationBonuses: { academic: 20, journalists: 5 }, startingContacts: 5, contactCategories: ['academic', 'scientist', 'historian', 'economist'],
    advantages: ['Expert credibility', 'Academic network'], disadvantages: ['Dry delivery at first', 'Limited free time'], historyBias: 0.1,
  },
  {
    id: 'tradesperson', name: 'Tradesperson', description: 'Practical, plain-spoken and handy with gear. Good savings, long hours.',
    startingCash: 14000, weeklyDayJobIncome: 900, dayJobHours: 35,
    skillBonuses: { technicalProduction: 15, emotionalIntelligence: 8, storytelling: 6 }, reputationBonuses: { generalPublic: 10 }, startingContacts: 4, contactCategories: ['emerging', 'athlete'],
    advantages: ['Authentic everyman appeal', 'Can build own studio cheaply'], disadvantages: ['Few media contacts', 'Heavy day job'], historyBias: 0.05,
  },
  {
    id: 'veteran', name: 'Military veteran', description: 'Disciplined, calm under pressure, and connected to a loyal community.',
    startingCash: 10000, weeklyDayJobIncome: 500, dayJobHours: 20,
    skillBonuses: { leadership: 15, crisisManagement: 12 }, reputationBonuses: { political: 5, generalPublic: 5 }, startingContacts: 3, contactCategories: ['veteran', 'politician', 'author'],
    advantages: ['Composure in crises', 'Veteran community'], disadvantages: ['Assumed political slant', 'Less comfortable with comedy'], historyBias: 0.05,
  },
  {
    id: 'politician', name: 'Former politician', description: 'A rolodex of power players and a voting record everyone can read.',
    startingCash: 25000, weeklyDayJobIncome: 600, dayJobHours: 15,
    skillBonuses: { publicSpeaking: 20, networking: 20, negotiation: 10, debating: 15, interviewing: 8 }, reputationBonuses: { political: 25, podcastIndustry: 5, generalPublic: 5 }, startingContacts: 8, contactCategories: ['politician', 'journalist', 'activist'],
    advantages: ['Political access', 'Polished speaker'], disadvantages: ['Polarizing from day one', 'Old statements can be dug up'], historyBias: -0.2,
  },
  {
    id: 'radio', name: 'Radio broadcaster', description: 'Smooth voice, tight segments, and an agent who still takes calls.',
    startingCash: 9000, weeklyDayJobIncome: 700, dayJobHours: 25,
    skillBonuses: { publicSpeaking: 20, interviewing: 15, technicalProduction: 15, listening: 10 }, reputationBonuses: { podcastIndustry: 10, entertainment: 5 }, startingContacts: 4, contactCategories: ['musician', 'actor', 'journalist'],
    advantages: ['Broadcast-ready from week one', 'Industry contacts'], disadvantages: ['Format habits from radio', 'Non-compete with former station'], historyBias: 0,
  },
  {
    id: 'creator', name: 'Social media creator', description: 'Knows the algorithm, has a small following, and a long trail of old posts.',
    startingCash: 5000, weeklyDayJobIncome: 250, dayJobHours: 10,
    skillBonuses: { marketing: 18, charisma: 10, technicalProduction: 10 }, reputationBonuses: { platforms: 15 }, startingContacts: 3, contactCategories: ['influencer', 'podcaster', 'musician'],
    advantages: ['Clip and promotion skills', 'Platform savvy'], disadvantages: ['Extensive post history', 'Credibility questioned'], historyBias: -0.3,
  },
  {
    id: 'corporate', name: 'Corporate employee', description: 'Steady salary, decent network, and a boss who might not love a side hustle.',
    startingCash: 18000, weeklyDayJobIncome: 1300, dayJobHours: 40,
    skillBonuses: { businessManagement: 10, financialManagement: 10, networking: 10, marketing: 8 }, reputationBonuses: { business: 10, sponsors: 5 }, startingContacts: 4, contactCategories: ['executive', 'entrepreneur'],
    advantages: ['Highest steady income', 'Corporate contacts'], disadvantages: ['Least free time', 'Workplace disputes on record'], historyBias: 0,
  },
  {
    id: 'professional', name: 'Ordinary working professional', description: 'A nurse, accountant or teacher with a story and a microphone.',
    startingCash: 11000, weeklyDayJobIncome: 950, dayJobHours: 36,
    skillBonuses: { emotionalIntelligence: 10, listening: 10, interviewing: 8, storytelling: 8 }, reputationBonuses: { generalPublic: 5 }, startingContacts: 2, contactCategories: ['medical', 'academic', 'emerging'],
    advantages: ['Trusted by ordinary listeners', 'Stable income'], disadvantages: ['No media experience', 'Limited time'], historyBias: 0.1,
  },
  {
    id: 'lawyer', name: 'Lawyer', description: 'Cross-examination is just interviewing with higher stakes.',
    startingCash: 22000, weeklyDayJobIncome: 1400, dayJobHours: 38,
    skillBonuses: { debating: 20, criticalThinking: 15, negotiation: 15, crisisManagement: 10, interviewing: 10 }, reputationBonuses: { political: 5, business: 5 }, startingContacts: 5, contactCategories: ['politician', 'executive', 'journalist'],
    advantages: ['Legal savvy in crises', 'Strong debater'], disadvantages: ['Very little free time', 'Perceived as adversarial'], historyBias: 0,
  },
  {
    id: 'doctor', name: 'Medical doctor', description: 'Instant authority on health topics, and no time to sleep.',
    startingCash: 26000, weeklyDayJobIncome: 1900, dayJobHours: 45,
    skillBonuses: { research: 15, factChecking: 15, emotionalIntelligence: 10 }, reputationBonuses: { academic: 15, generalPublic: 10 }, startingContacts: 4, contactCategories: ['medical', 'scientist'],
    advantages: ['Health credibility', 'High income'], disadvantages: ['Barely any free time', 'Professional body scrutiny'], historyBias: 0.1,
  },
  {
    id: 'musician', name: 'Touring musician', description: 'Knows audio inside out and half the green rooms in the country.',
    startingCash: 4000, weeklyDayJobIncome: 350, dayJobHours: 20,
    skillBonuses: { technicalProduction: 15, storytelling: 8, charisma: 8 }, reputationBonuses: { entertainment: 12 }, startingContacts: 4, contactCategories: ['musician', 'actor', 'comedian'],
    advantages: ['Excellent audio', 'Entertainment contacts'], disadvantages: ['Irregular income', 'Party-era stories exist'], historyBias: -0.15,
  },
  {
    id: 'activist', name: 'Community activist', description: 'Organizer with a cause, a crowd and plenty of opponents.',
    startingCash: 3500, weeklyDayJobIncome: 400, dayJobHours: 20,
    skillBonuses: { publicSpeaking: 12, networking: 12, emotionalIntelligence: 8 }, reputationBonuses: { political: 10, generalPublic: 5, business: -5 }, startingContacts: 5, contactCategories: ['activist', 'politician', 'author'],
    advantages: ['Motivated base', 'Grassroots network'], disadvantages: ['Typecast as partisan', 'Sponsors wary'], historyBias: -0.1,
  },
  {
    id: 'scientist', name: 'Research scientist', description: 'Lab coat credibility and colleagues who love to explain their work.',
    startingCash: 13000, weeklyDayJobIncome: 1150, dayJobHours: 40,
    skillBonuses: { research: 20, criticalThinking: 20, factChecking: 15 }, reputationBonuses: { academic: 20 }, startingContacts: 5, contactCategories: ['scientist', 'academic', 'tech'],
    advantages: ['Scientific credibility', 'Research network'], disadvantages: ['Struggles with entertainment value early', 'Lab demands'], historyBias: 0.1,
  },
  {
    id: 'heir', name: 'Wealthy heir', description: 'Money is no object. Respect, however, cannot be inherited.',
    startingCash: 150000, weeklyDayJobIncome: 0, dayJobHours: 0,
    skillBonuses: { networking: 10, businessManagement: 8, marketing: 8 }, reputationBonuses: { generalPublic: -5, journalists: -3, podcastIndustry: -3 }, startingContacts: 4, contactCategories: ['investor', 'executive', 'influencer'],
    advantages: ['Huge budget', 'Elite contacts'], disadvantages: ['Seen as a dilettante', 'Family controversies'], historyBias: -0.2,
  },
  {
    id: 'teacher', name: 'Schoolteacher', description: 'Explains anything to anyone. Summers off, weekends marking.',
    startingCash: 9000, weeklyDayJobIncome: 850, dayJobHours: 38,
    skillBonuses: { storytelling: 15, listening: 10, publicSpeaking: 10, interviewing: 8 }, reputationBonuses: { generalPublic: 8, academic: 5 }, startingContacts: 2, contactCategories: ['academic', 'author'],
    advantages: ['Clear explainer', 'Trusted voice'], disadvantages: ['Limited funds', 'Limited time'], historyBias: 0.1,
  },
]

export const BACKGROUND_BY_ID: Record<string, Background> = Object.fromEntries(BACKGROUNDS.map((b) => [b.id, b]))
