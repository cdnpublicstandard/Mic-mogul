export interface Category {
  id: string
  name: string
  /** Relative size of the simulated addressable audience for this category (1 = average). */
  marketSize: number
  /** How much advertisers pay relative to average. */
  adValue: number
}

export const CATEGORIES: Category[] = [
  { id: 'politics', name: 'Politics', marketSize: 1.2, adValue: 0.85 },
  { id: 'news', name: 'News', marketSize: 1.3, adValue: 0.95 },
  { id: 'business', name: 'Business', marketSize: 1.0, adValue: 1.4 },
  { id: 'economics', name: 'Economics', marketSize: 0.6, adValue: 1.3 },
  { id: 'investing', name: 'Investing', marketSize: 0.7, adValue: 1.6 },
  { id: 'technology', name: 'Technology', marketSize: 1.0, adValue: 1.35 },
  { id: 'science', name: 'Science', marketSize: 0.8, adValue: 1.0 },
  { id: 'health', name: 'Health', marketSize: 1.1, adValue: 1.15 },
  { id: 'fitness', name: 'Fitness', marketSize: 0.9, adValue: 1.1 },
  { id: 'sports', name: 'Sports', marketSize: 1.3, adValue: 1.0 },
  { id: 'comedy', name: 'Comedy', marketSize: 1.4, adValue: 0.9 },
  { id: 'entertainment', name: 'Entertainment', marketSize: 1.3, adValue: 0.9 },
  { id: 'history', name: 'History', marketSize: 0.8, adValue: 0.9 },
  { id: 'philosophy', name: 'Philosophy', marketSize: 0.5, adValue: 0.85 },
  { id: 'religion', name: 'Religion & Spirituality', marketSize: 0.7, adValue: 0.8 },
  { id: 'culture', name: 'Society & Culture', marketSize: 1.1, adValue: 0.9 },
  { id: 'relationships', name: 'Relationships', marketSize: 1.0, adValue: 1.0 },
  { id: 'truecrime', name: 'True Crime', marketSize: 1.2, adValue: 0.95 },
  { id: 'education', name: 'Education', marketSize: 0.7, adValue: 0.9 },
  { id: 'selfdev', name: 'Personal Development', marketSize: 1.1, adValue: 1.2 },
  { id: 'gaming', name: 'Gaming', marketSize: 0.9, adValue: 0.95 },
  { id: 'arts', name: 'Arts & Design', marketSize: 0.5, adValue: 0.85 },
]

export const CATEGORY_BY_ID: Record<string, Category> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

export const PODCAST_FORMATS = [
  { id: 'solo', name: 'Solo commentary', needsGuest: false },
  { id: 'interview', name: 'One-on-one interviews', needsGuest: true },
  { id: 'cohosted', name: 'Co-hosted discussion', needsGuest: false },
  { id: 'panel', name: 'Panel discussion', needsGuest: true },
  { id: 'debate', name: 'Debates', needsGuest: true },
  { id: 'investigative', name: 'Investigative journalism', needsGuest: false },
  { id: 'storytelling', name: 'Storytelling', needsGuest: false },
  { id: 'documentary', name: 'Documentary', needsGuest: false },
  { id: 'educational', name: 'Educational', needsGuest: false },
  { id: 'comedy', name: 'Comedy', needsGuest: false },
  { id: 'live', name: 'Live broadcasts', needsGuest: true },
] as const

export const PLATFORMS = [
  { id: 'podapps', name: 'Podcast apps', reach: 1.0 },
  { id: 'video', name: 'VidTube (video)', reach: 1.25 },
  { id: 'shorts', name: 'ClipTok (short video)', reach: 0.6 },
  { id: 'photo', name: 'Snapgram', reach: 0.35 },
  { id: 'social', name: 'Chirp (microblog)', reach: 0.3 },
  { id: 'friends', name: 'FaceSpace', reach: 0.3 },
  { id: 'newsletter', name: 'Email newsletter', reach: 0.15 },
  { id: 'website', name: 'Independent website', reach: 0.1 },
] as const
