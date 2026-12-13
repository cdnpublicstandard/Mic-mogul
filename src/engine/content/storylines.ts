/**
 * Connected world storylines (2.0). Every name, company and event here is fictional.
 * A storyline moves through stages over weeks; stages can branch on the economy or on how
 * much the player's show covered the story. Placeholders: {g} = an involved fictional guest,
 * {co} = a fictional company, {place} = a fictional place.
 */

export interface StageEffect {
  /** Popularity added to the storyline's themes. */
  boost?: number
  /** Saturation added to the storyline's themes (rivals piling in). */
  sat?: number
  /** Shock to the economy index (-1..1 scale). */
  econ?: number
  /** Multiplies the ad market for 12 weeks. */
  adMarket?: number
  /** A platform gets a temporary reach boost. */
  platformShift?: string
  /** Fame change for involved guests. */
  guestFame?: number
  /** Involved guests start promoting something (more available, want a plug). */
  guestPromo?: boolean
  /** Involved guest retires from public life. */
  guestRetire?: boolean
  /** Trend change for rival shows in the storyline's category. */
  rivalTrend?: number
}

export interface StoryStage {
  headline: string
  body: string
  /** Weeks until the next stage. */
  gap: [number, number]
  effect: StageEffect
  /** First matching branch decides the next stage; otherwise the next stage in order. */
  branch?: { ifCoverageAtLeast?: number; ifEconBelow?: number; ifEconAbove?: number; goto: number }[]
  end?: boolean
}

export interface StoryTemplate {
  id: string
  title: string
  categoryId: string
  themes: string[]
  /** Guest archetypes that can be pulled into the story. */
  guestCats: string[]
  trigger: 'random' | 'recession' | 'boom' | 'season'
  weight: number
  stages: StoryStage[]
}

export const FICTIONAL_COMPANIES = ['Halvorsen Dynamics', 'Brightwater Foods', 'Corvane Systems', 'Mirelle Bank', 'Ostrander Motors', 'Pellucid Health', 'Quillfeather Media', 'Tamsin Logistics', 'Verdance Energy', 'Wexley Pharma', 'Northcott Air', 'Galloway Retail']
export const FICTIONAL_PLACES = ['Port Ardent', 'New Hallow', 'Kestrel Bay', 'Ironvale', 'Saltmere', 'Lowmarch', 'Brightford']

export const STORY_TEMPLATES: StoryTemplate[] = [
  {
    id: 'tech-layoffs', title: 'The layoff wave', categoryId: 'technology', themes: ['remote-work', 'ai', 'startups'], guestCats: ['tech', 'executive'], trigger: 'recession', weight: 3,
    stages: [
      { headline: 'Rumours of deep cuts at {co}', body: 'Insiders say a big round of layoffs is coming at {co}. (Fictional.)', gap: [2, 3], effect: { boost: 10, sat: 2 } },
      { headline: 'Layoff wave spreads across the tech sector', body: 'Thousands of fictional workers lose their jobs. Everyone is talking about the future of work.', gap: [3, 5], effect: { boost: 18, econ: -0.05, adMarket: 0.95 } },
      { headline: 'Laid-off engineers start their own companies', body: 'A wave of small startups follows the cuts.', gap: [4, 6], effect: { boost: 8, sat: 6 }, branch: [{ ifEconBelow: -0.3, goto: 3 }], end: true },
      { headline: 'Second round of cuts as the slump deepens', body: 'The fictional economy keeps sliding; more firms cut staff.', gap: [4, 6], effect: { boost: 10, econ: -0.05 }, end: true },
    ],
  },
  {
    id: 'ai-breakthrough', title: 'The thinking machine', categoryId: 'technology', themes: ['ai', 'tech-regulation', 'consciousness'], guestCats: ['tech', 'scientist', 'academic'], trigger: 'random', weight: 3,
    stages: [
      { headline: '{co} unveils an AI system that stuns researchers', body: 'A fictional lab shows a model with abilities nobody expected.', gap: [2, 3], effect: { boost: 22, guestFame: 6 } },
      { headline: 'Public debate erupts over the new AI', body: 'Is it safe? Who controls it? Every show wants an expert.', gap: [3, 4], effect: { boost: 10, sat: 10, guestPromo: true } },
      { headline: 'Lawmakers call hearings on AI rules', body: 'A fictional committee summons executives and researchers.', gap: [4, 6], effect: { boost: 8, sat: 4 }, branch: [{ ifCoverageAtLeast: 3, goto: 3 }], end: true },
      { headline: 'Hearing cites podcast interviews as shaping the debate', body: 'Committee members quote long-form interviews, including yours, during the hearing.', gap: [4, 6], effect: { boost: 6 }, end: true },
    ],
  },
  {
    id: 'corporate-scandal', title: 'The {co} papers', categoryId: 'business', themes: ['corporate-scandals', 'white-collar', 'investigations'], guestCats: ['journalist', 'executive', 'economist'], trigger: 'random', weight: 3,
    stages: [
      { headline: 'Whistleblower hints at wrongdoing inside {co}', body: 'A former employee says the books do not add up. Nothing is proven. (Fictional.)', gap: [2, 4], effect: { boost: 14 } },
      { headline: 'Leaked documents raise new questions about {co}', body: 'Reporters pore over the fictional documents.', gap: [3, 4], effect: { boost: 12, sat: 6 } },
      { headline: '{co} denies everything', body: 'The company calls the claims baseless. The story could go either way.', gap: [3, 5], effect: { boost: 4 }, branch: [{ ifCoverageAtLeast: 2, goto: 3 }, { goto: 4 }] },
      { headline: 'Regulators open an investigation into {co}', body: 'Sustained coverage, including your reporting, pushed regulators to act.', gap: [6, 8], effect: { boost: 10, econ: -0.02 }, end: true },
      { headline: 'The {co} story fades without answers', body: 'With little follow-up the story slips out of the news.', gap: [6, 8], effect: { boost: -6 }, end: true },
    ],
  },
  {
    id: 'championship', title: 'Championship season', categoryId: 'sports', themes: ['pro-leagues', 'athlete-stories', 'sports-business'], guestCats: ['athlete'], trigger: 'season', weight: 1,
    stages: [
      { headline: 'Playoff race heats up', body: 'The fictional league’s best teams fight for the last spots.', gap: [3, 4], effect: { boost: 14, rivalTrend: 0.002 } },
      { headline: 'Underdog {place} reaches the final', body: 'Nobody expected them here. Sports shows are everywhere.', gap: [2, 3], effect: { boost: 16, sat: 8, guestFame: 4 } },
      { headline: 'Final decided in overtime; a veteran star hints at retirement', body: '{g} says this may have been their last season.', gap: [3, 5], effect: { boost: 8, guestFame: 6, guestPromo: true } },
      { headline: '{g} confirms retirement', body: 'A farewell tour of interviews begins.', gap: [6, 8], effect: { boost: 4, guestRetire: true }, end: true },
    ],
  },
  {
    id: 'energy-breakthrough', title: 'A cleaner grid', categoryId: 'science', themes: ['energy-future', 'nuclear-power', 'climate-science'], guestCats: ['scientist', 'tech', 'economist'], trigger: 'random', weight: 2,
    stages: [
      { headline: 'Researchers report a breakthrough in energy storage', body: 'A fictional lab claims a battery that changes the maths of the grid.', gap: [2, 4], effect: { boost: 18, guestFame: 5 } },
      { headline: 'Sceptics question the energy claims', body: 'Other fictional researchers cannot reproduce the result yet.', gap: [3, 5], effect: { boost: 6, sat: 8 } },
      { headline: 'Independent test confirms part of the result', body: 'The truth is in between: promising, but slower than the hype.', gap: [6, 8], effect: { boost: 6, econ: 0.03 }, end: true },
    ],
  },
  {
    id: 'housing-squeeze', title: 'The rent squeeze', categoryId: 'economics', themes: ['housing', 'inflation', 'inequality'], guestCats: ['economist', 'politician', 'activist'], trigger: 'recession', weight: 2,
    stages: [
      { headline: 'Rents jump again in {place}', body: 'Fictional families struggle as prices rise faster than pay.', gap: [3, 4], effect: { boost: 16 } },
      { headline: 'Protests over housing costs spread', body: 'Activists and economists argue over the cause and the cure.', gap: [3, 5], effect: { boost: 12, sat: 6, guestFame: 4 } },
      { headline: 'Housing becomes a campaign issue', body: 'Every fictional politician now has a housing plan.', gap: [6, 8], effect: { boost: 6, sat: 4 }, end: true },
    ],
  },
  {
    id: 'platform-policy', title: 'The platform shake-up', categoryId: 'technology', themes: ['social-media-effects', 'free-speech', 'tech-regulation'], guestCats: ['tech', 'podcaster', 'influencer'], trigger: 'random', weight: 2,
    stages: [
      { headline: 'Major video platform changes its recommendation rules', body: 'Creators scramble to understand what the fictional platform now rewards.', gap: [2, 3], effect: { boost: 14, platformShift: 'video' } },
      { headline: 'Demonetisation wave hits creators', body: 'Advertisers pull back from anything edgy while the rules settle.', gap: [3, 5], effect: { boost: 10, adMarket: 0.92, sat: 6 } },
      { headline: 'Platform reverses part of the change', body: 'After a backlash the fictional platform softens the rules.', gap: [6, 8], effect: { boost: 4, adMarket: 1.04 }, end: true },
    ],
  },
  {
    id: 'loneliness-movement', title: 'The friendship movement', categoryId: 'culture', themes: ['friendship', 'generations', 'mental-health'], guestCats: ['author', 'academic', 'influencer'], trigger: 'random', weight: 2,
    stages: [
      { headline: 'A viral essay on loneliness strikes a nerve', body: 'Millions share a fictional author’s essay about having no close friends.', gap: [2, 4], effect: { boost: 16, guestFame: 8, guestPromo: true } },
      { headline: '“Phone-free dinners” become a movement', body: 'Brands and creators jump on the trend.', gap: [4, 6], effect: { boost: 8, sat: 10 } },
      { headline: 'Backlash: is the movement just marketing?', body: 'The trend is everywhere and people are tired of it.', gap: [6, 8], effect: { boost: -6, sat: 8 }, end: true },
    ],
  },
  {
    id: 'trade-standoff', title: 'The trade standoff', categoryId: 'economics', themes: ['trade-wars', 'foreign-policy', 'inflation'], guestCats: ['economist', 'formerLeader', 'politician'], trigger: 'random', weight: 2,
    stages: [
      { headline: 'Two fictional trade blocs trade threats', body: 'Tariffs are on the table.', gap: [3, 4], effect: { boost: 12, econ: -0.03 } },
      { headline: 'Tariffs take effect; prices rise', body: 'Shoppers notice. Economists disagree loudly.', gap: [4, 6], effect: { boost: 12, econ: -0.05, adMarket: 0.96 }, branch: [{ ifEconAbove: 0, goto: 3 }] },
      { headline: 'Standoff drags on', body: 'No deal in sight.', gap: [6, 8], effect: { boost: 4, econ: -0.03 }, end: true },
      { headline: 'Surprise deal ends the standoff', body: 'Both sides claim victory.', gap: [6, 8], effect: { boost: 6, econ: 0.05 }, end: true },
    ],
  },
  {
    id: 'star-breakup', title: 'The farewell tour', categoryId: 'entertainment', themes: ['celebrity-culture', 'music-industry', 'movies'], guestCats: ['musician', 'actor'], trigger: 'random', weight: 2,
    stages: [
      { headline: '{g} announces one last tour', body: 'Fans of the fictional star rush for tickets.', gap: [3, 4], effect: { boost: 12, guestFame: 8, guestPromo: true } },
      { headline: 'The tour becomes the cultural event of the year', body: 'Every entertainment show is talking about it.', gap: [4, 6], effect: { boost: 8, sat: 10 } },
      { headline: '{g} steps away from public life', body: 'The final show ends with a quiet goodbye.', gap: [6, 8], effect: { guestRetire: true }, end: true },
    ],
  },
  {
    id: 'comic-controversy', title: 'The joke that went too far', categoryId: 'comedy', themes: ['cancel-culture', 'standup', 'free-speech'], guestCats: ['comedian'], trigger: 'random', weight: 2,
    stages: [
      { headline: 'A comedy special sparks an uproar', body: 'A joke by the fictional comic {g} divides audiences.', gap: [2, 3], effect: { boost: 14, guestFame: 6 } },
      { headline: 'Venues cancel shows; others sell out', body: 'Both sides dig in. Every comedy podcast weighs in.', gap: [3, 5], effect: { boost: 8, sat: 10 } },
      { headline: '{g} returns with a new special', body: 'The comeback is either brave or tone-deaf, depending on who you ask.', gap: [6, 8], effect: { boost: 6, guestPromo: true }, end: true },
    ],
  },
  {
    id: 'health-scare', title: 'The miracle supplement', categoryId: 'health', themes: ['nutrition', 'alt-medicine', 'public-health'], guestCats: ['medical', 'influencer', 'scientist'], trigger: 'random', weight: 2,
    stages: [
      { headline: 'A supplement goes viral with big health claims', body: 'Influencers swear by it. Doctors are not convinced. (Fictional product.)', gap: [2, 3], effect: { boost: 14 } },
      { headline: 'Doctors warn about the viral supplement', body: 'Some users report side effects. Shows that promoted it face questions.', gap: [3, 5], effect: { boost: 10, sat: 6 } },
      { headline: 'Large study finds the supplement does nothing', body: 'The evidence is in. Careful shows look good; credulous ones do not.', gap: [6, 8], effect: { boost: 6 }, end: true },
    ],
  },
  {
    id: 'space-mission', title: 'The mission to the outer moons', categoryId: 'science', themes: ['space', 'physics', 'aliens-uap'], guestCats: ['scientist', 'tech'], trigger: 'random', weight: 2,
    stages: [
      { headline: 'A fictional space agency launches a deep-space probe', body: 'The launch draws a huge audience.', gap: [4, 6], effect: { boost: 12 } },
      { headline: 'Probe sends back strange readings', body: 'Scientists urge patience; the internet does not.', gap: [3, 5], effect: { boost: 16, sat: 6, guestFame: 4 } },
      { headline: 'Readings explained: rare ice chemistry', body: 'Not aliens, but still a major discovery.', gap: [6, 8], effect: { boost: 6 }, end: true },
    ],
  },
  {
    id: 'crypto-swing', title: 'The token frenzy', categoryId: 'investing', themes: ['crypto', 'stock-picking', 'money-mindset'], guestCats: ['investor', 'influencer', 'economist'], trigger: 'boom', weight: 2,
    stages: [
      { headline: 'A fictional digital token soars tenfold', body: 'Everyone suddenly has an opinion on investing.', gap: [2, 4], effect: { boost: 18, adMarket: 1.04 } },
      { headline: 'Token frenzy peaks; sponsors pile in', body: 'Investing shows are flooded with ad offers.', gap: [3, 5], effect: { boost: 6, sat: 12 } },
      { headline: 'The token crashes', body: 'Late buyers lose savings. Shows that hyped it face angry listeners.', gap: [6, 8], effect: { boost: 8, econ: -0.03 }, end: true },
    ],
  },
  {
    id: 'cold-case', title: 'The reopened case', categoryId: 'truecrime', themes: ['unsolved-cases', 'wrongful-convictions', 'investigations'], guestCats: ['journalist'], trigger: 'random', weight: 2,
    stages: [
      { headline: 'New evidence surfaces in a decades-old fictional case', body: 'A family says the wrong person went to prison.', gap: [3, 4], effect: { boost: 12 } },
      { headline: 'Prosecutors refuse to reopen the case', body: 'Without public pressure, nothing will move.', gap: [4, 6], effect: { boost: 4 }, branch: [{ ifCoverageAtLeast: 2, goto: 2 }, { goto: 3 }] },
      { headline: 'Case reopened after podcast coverage', body: 'Coverage, including yours, brought new witnesses forward. A conviction is overturned.', gap: [6, 8], effect: { boost: 12 }, end: true },
      { headline: 'The reopened-case campaign stalls', body: 'With little attention, the appeal quietly fails.', gap: [6, 8], effect: { boost: -4 }, end: true },
    ],
  },
  {
    id: 'startup-boom', title: 'The founder gold rush', categoryId: 'business', themes: ['startups', 'venture-capital', 'leadership'], guestCats: ['entrepreneur', 'investor'], trigger: 'boom', weight: 3,
    stages: [
      { headline: 'Investors pour money into young companies', body: 'Fictional founders raise record rounds.', gap: [3, 5], effect: { boost: 14, adMarket: 1.05, guestFame: 4 } },
      { headline: '{g} launches a much-hyped company', body: 'The launch tour hits every business show.', gap: [4, 6], effect: { boost: 6, sat: 8, guestPromo: true } },
      { headline: 'Some hyped startups quietly fold', body: 'The gold rush cools.', gap: [6, 8], effect: { boost: -4, econ: -0.02 }, end: true },
    ],
  },
  {
    id: 'podcast-wars', title: 'The exclusive-rights war', categoryId: 'culture', themes: ['media-trust', 'celebrity-culture'], guestCats: ['podcaster'], trigger: 'random', weight: 1,
    stages: [
      { headline: 'A streaming giant pays a fortune for podcast exclusives', body: 'Fictional deals reshape the industry. Ad rates jump.', gap: [3, 5], effect: { boost: 8, adMarket: 1.08, rivalTrend: 0.002 } },
      { headline: 'Exclusive shows lose listeners behind the paywall', body: 'Open shows pick up the audience.', gap: [6, 8], effect: { boost: 4, rivalTrend: -0.002 }, end: true },
    ],
  },
]
