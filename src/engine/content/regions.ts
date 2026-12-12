/**
 * World regions for the news engine (2.0 Phase 5). Simulated stories are spread evenly across
 * regions (no home-country bias; a test checks this). Live stories get a region from the
 * source country the news provider reports; unknown countries count as "global".
 */
export type RegionId = 'africa' | 'asiaPacific' | 'europe' | 'latinAmerica' | 'middleEast' | 'northAmerica' | 'southAsia' | 'global'

export const REGIONS: { id: RegionId; name: string; icon: string }[] = [
  { id: 'africa', name: 'Africa', icon: '🌍' },
  { id: 'asiaPacific', name: 'East Asia & Pacific', icon: '🌏' },
  { id: 'europe', name: 'Europe', icon: '🌍' },
  { id: 'latinAmerica', name: 'Latin America & Caribbean', icon: '🌎' },
  { id: 'middleEast', name: 'Middle East', icon: '🌍' },
  { id: 'northAmerica', name: 'North America', icon: '🌎' },
  { id: 'southAsia', name: 'South & Central Asia', icon: '🌏' },
  { id: 'global', name: 'Global', icon: '🌐' },
]
export const REGION_BY_ID: Record<RegionId, { id: RegionId; name: string; icon: string }> = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as never
/** Regions that simulated stories are drawn from, evenly. */
export const PLACE_REGIONS: RegionId[] = REGIONS.filter((r) => r.id !== 'global').map((r) => r.id)

const C: Record<RegionId, string[]> = {
  africa: ['Algeria', 'Angola', 'Benin', 'Botswana', 'Burkina Faso', 'Cameroon', 'Cote d\'Ivoire', 'DR Congo', 'Egypt', 'Ethiopia', 'Ghana', 'Kenya', 'Libya', 'Madagascar', 'Malawi', 'Mali', 'Morocco', 'Mozambique', 'Namibia', 'Niger', 'Nigeria', 'Rwanda', 'Senegal', 'Somalia', 'South Africa', 'South Sudan', 'Sudan', 'Tanzania', 'Tunisia', 'Uganda', 'Zambia', 'Zimbabwe'],
  asiaPacific: ['Australia', 'Brunei', 'Cambodia', 'China', 'Fiji', 'Hong Kong', 'Indonesia', 'Japan', 'Laos', 'Malaysia', 'Mongolia', 'Myanmar', 'New Zealand', 'North Korea', 'Papua New Guinea', 'Philippines', 'Singapore', 'South Korea', 'Taiwan', 'Thailand', 'Vietnam'],
  europe: ['Albania', 'Austria', 'Belarus', 'Belgium', 'Bosnia', 'Bulgaria', 'Croatia', 'Cyprus', 'Czech Republic', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland', 'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Moldova', 'Netherlands', 'Norway', 'Poland', 'Portugal', 'Romania', 'Russia', 'Serbia', 'Slovakia', 'Slovenia', 'Spain', 'Sweden', 'Switzerland', 'Turkey', 'Ukraine', 'United Kingdom'],
  latinAmerica: ['Argentina', 'Bahamas', 'Barbados', 'Bolivia', 'Brazil', 'Chile', 'Colombia', 'Costa Rica', 'Cuba', 'Dominican Republic', 'Ecuador', 'El Salvador', 'Guatemala', 'Haiti', 'Honduras', 'Jamaica', 'Mexico', 'Nicaragua', 'Panama', 'Paraguay', 'Peru', 'Puerto Rico', 'Trinidad and Tobago', 'Uruguay', 'Venezuela'],
  middleEast: ['Bahrain', 'Iran', 'Iraq', 'Israel', 'Jordan', 'Kuwait', 'Lebanon', 'Oman', 'Palestine', 'Qatar', 'Saudi Arabia', 'Syria', 'United Arab Emirates', 'Yemen'],
  northAmerica: ['Canada', 'United States'],
  southAsia: ['Afghanistan', 'Bangladesh', 'Bhutan', 'India', 'Kazakhstan', 'Kyrgyzstan', 'Maldives', 'Nepal', 'Pakistan', 'Sri Lanka', 'Tajikistan', 'Turkmenistan', 'Uzbekistan'],
  global: [],
}
const COUNTRY_TO_REGION: Record<string, RegionId> = {}
for (const [r, list] of Object.entries(C)) for (const c of list) COUNTRY_TO_REGION[c.toLowerCase()] = r as RegionId
COUNTRY_TO_REGION['us'] = 'northAmerica'
COUNTRY_TO_REGION['usa'] = 'northAmerica'
COUNTRY_TO_REGION['uk'] = 'europe'
COUNTRY_TO_REGION['ivory coast'] = 'africa'
COUNTRY_TO_REGION['democratic republic of the congo'] = 'africa'
COUNTRY_TO_REGION['czechia'] = 'europe'

/** Region of a country name as a provider reports it; unknown → global. */
export function regionOfCountry(country: string | undefined): RegionId {
  if (!country) return 'global'
  return COUNTRY_TO_REGION[country.trim().toLowerCase()] ?? 'global'
}
