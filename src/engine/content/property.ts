/**
 * 2.0 Phase 7: studio property market. All places are fictional. Each listing sits at one of
 * the seven studio levels; moving there sets your studio level. Money values are gameplay
 * numbers, not real-world prices.
 */
export interface PropertyListing {
  id: string
  level: number // studio level 1..7
  name: string
  art: string // visual-v2/property id
  description: string
  /** Weekly rent on a flexible (month-to-month) agreement. 0 = your own home. */
  rent: number
  /** One-off cost to fit out the space for recording (first move to this listing). */
  fitOut: number
  /** Purchase price if you buy (0 = cannot be bought). */
  price: number
  /** Weekly utilities and running costs, paid whatever the tenure. */
  utilities: number
  /** Weekly maintenance when you own it. */
  maintenance: number
  sound: number // 0..100
  privacy: number
  comfort: number
  appeal: number // professional appeal to guests and sponsors
  capacity: number // recording rooms
  minListeners: number
}

type Row = [string, number, string, string, number, number, number, number, number, number, number, number, number, number, number, string]
// id, level, name, art, rent, fitOut, price, utilities, maintenance, sound, privacy, comfort, appeal, capacity, minListeners, description
const R: Row[] = [
  ['bedroom', 1, 'Your bedroom', 'bedroom', 0, 0, 0, 0, 0, 30, 40, 30, 10, 1, 0, 'Free, cramped and echoey. Guests sit on the bed.'],
  ['spare-room', 2, 'Spare room studio at home', 'basement', 0, 2_400, 0, 15, 0, 50, 55, 45, 25, 1, 0, 'Convert a spare room at home. No rent, a modest fit-out.'],
  ['garage', 2, 'Converted garage', 'home-garage', 0, 3_200, 0, 25, 0, 45, 70, 40, 30, 1, 0, 'More space and a private entrance, but street noise gets in.'],
  ['shared-floor', 3, 'Shared creator floor', 'shared-office', 300, 2_000, 0, 20, 0, 55, 35, 55, 45, 1, 2_000, 'Book rooms in a shared space. Cheap, flexible, other creators everywhere.'],
  ['storefront', 3, 'Small storefront studio', 'storefront', 650, 9_000, 420_000, 60, 250, 65, 50, 60, 55, 1, 5_000, 'Your own little studio with a window on the street.'],
  ['office-suite', 4, 'Downtown office suite', 'office-suite', 2_200, 36_000, 1_400_000, 150, 700, 75, 75, 75, 75, 2, 50_000, 'A polished address that impresses guests and sponsors.'],
  ['industrial-unit', 4, 'Industrial unit', 'industrial-unit', 1_300, 42_000, 900_000, 120, 500, 82, 80, 60, 60, 2, 40_000, 'Lots of room and great sound once treated; a long way from anywhere.'],
  ['warehouse', 5, 'Warehouse production facility', 'warehouse', 5_000, 150_000, 4_500_000, 400, 1_800, 88, 85, 75, 80, 4, 300_000, 'Several studios under one roof.'],
  ['media-building', 6, 'Media headquarters building', 'media-building', 17_000, 700_000, 16_000_000, 1_200, 6_000, 94, 90, 90, 92, 8, 1_500_000, 'A building with your name on it.'],
  ['broadcast-campus', 7, 'International broadcast campus', 'broadcast-campus', 48_000, 3_000_000, 60_000_000, 3_500, 18_000, 98, 95, 95, 98, 16, 5_000_000, 'Studios on several continents, linked live.'],
]

export const PROPERTIES: PropertyListing[] = R.map(([id, level, name, art, rent, fitOut, price, utilities, maintenance, sound, privacy, comfort, appeal, capacity, minListeners, description]) => ({ id, level, name, art, rent, fitOut, price, utilities, maintenance, sound, privacy, comfort, appeal, capacity, minListeners, description }))
export const PROPERTY_BY_ID: Record<string, PropertyListing> = Object.fromEntries(PROPERTIES.map((p) => [p.id, p]))

/** The listing used when an older save or a bot moves to a studio level. */
export const DEFAULT_LISTING: Record<number, string> = { 1: 'bedroom', 2: 'spare-room', 3: 'storefront', 4: 'office-suite', 5: 'warehouse', 6: 'media-building', 7: 'broadcast-campus' }

export const LEASE_WEEKS = 52
export const LEASE_DISCOUNT = 0.85 // a 52-week lease costs 85% of flexible rent
export const LEASE_BREAK_WEEKS = 8 // breaking a lease early costs 8 weeks of lease rent
export const DEPOSIT_WEEKS = 4
export const DOWN_PAYMENT = 0.2
export const MORTGAGE_RATE = 0.06 // annual
export const MORTGAGE_YEARS = 15
export const SELL_COST = 0.05 // agent and legal costs when selling
export const SUBLET_SHARE = 0.18 // weekly income from subletting spare time, as a share of the listing's rent value
