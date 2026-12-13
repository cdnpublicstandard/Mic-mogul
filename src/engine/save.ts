import { emptyRoad } from './systems/legendRoad'
import { DEFAULT_LISTING } from './content/property'
import type { GearMeta, PropertyState } from './types'
import { emptyArc } from './systems/legacy'
import { initWorld } from './systems/livingWorld'
import { addPersonas } from './content/personas'
import { emptyMarket } from './systems/market'
import { emptyBlocs } from './systems/blocs'
import { emptyNewsroom } from './systems/newsroom'
import { emptyBusiness } from './systems/business'
import { generateTies } from './systems/social'
import { emptyCareer } from './systems/stages'
import { emptyLife } from './systems/lifeStories'
import { emptySocial } from './systems/socialMedia'
import type { Guest } from './types'
import type { GameState } from './types'
import { SAVE_VERSION } from './types'

/**
 * Versioned saves. Each migration upgrades a save from version N to N+1.
 * Saves are plain JSON; imports are validated structurally before use.
 */
export interface SaveFile {
  format: 'mic-mogul-save'
  version: number
  savedAt: string
  label: string
  state: GameState
}

type Migration = (s: Record<string, unknown>) => Record<string, unknown>
export const MIGRATIONS: Record<number, Migration> = {
  // 1 -> 2: Phase 2 guest feuds/alliances and endorsements
  1: (s) => ({ ...s, ties: generateTies(s.guests as Guest[], s.seed as number), endorsements: [] }),
  // 2 -> 3: Phase 3 interview prep fields are optional; nothing to fill in
  2: (s) => s,
  // 3 -> 4: Phase 4 lawsuits
  3: (s) => ({ ...s, lawsuits: [] }),
  // 4 -> 5: Phase 5 business
  4: (s) => ({ ...s, business: emptyBusiness() }),
  // 5 -> 6: Phase 7 content packs (older saves never had any)
  5: (s) => ({ ...s, contentPacks: [] }),
  // 6 -> 7: Phase 8 Legend arc and post-victory sandbox
  6: (s) => ({ ...s, endgame: { ...(s.endgame as object), arc: emptyArc() }, postVictory: null }),
  // 7 -> 8: Phase 11 interview flavour fields are optional; nothing to fill in
  7: (s) => s,
  // 8 -> 9: play style (In-depth or Quick); older careers are In-depth
  8: (s) => ({ ...s, config: { ...(s.config as object), playStyle: 'indepth' } }),
  // 9 -> 10: 2.0 living world, held recordings. Bookings made before 2.0 keep no terms.
  9: (s) => ({ ...s, world: initWorld(s.seed as number), held: [] }),
  // 10 -> 11: guest personalities (claims, goals, life history). Existing guests get one.
  10: (s) => {
    const guests = (s.guests as Guest[]).map((g) => ({ ...g }))
    addPersonas(guests, s.seed as number)
    return { ...s, guests }
  },
  // 11 -> 12: the booking market (pitches, rival exclusives, rival moves)
  11: (s) => ({ ...s, market: emptyMarket() }),
  // 12 -> 13: audience blocs and influence campaigns (standing starts neutral)
  12: (s) => ({ ...s, blocs: emptyBlocs(), influenceBank: 0, campaigns: [] }),
  13: (s) => ({ ...s, newsroom: emptyNewsroom(), config: { ...(s.config as object), worldMode: 'simulated' } }),
  14: (s) => {
    const level = (s.studioLevel as number) ?? 1
    const id = DEFAULT_LISTING[level] ?? 'bedroom'
    const gear: Record<string, GearMeta> = {}
    for (const e of (s.equipment as string[]) ?? []) gear[e] = { bought: 0, condition: 85 }
    const property: PropertyState = { id, tenure: level <= 2 ? 'home' : 'rent', since: (s.week as number) ?? 0, deposit: 0, fitted: [id] }
    return { ...s, gear, property, perks: [] }
  },
  // 15 -> 16: bidding wars and staff poaching start empty
  15: (s) => ({ ...s, bids: [], poach: null }),
  // 16 -> 17: social media starts with followers in line with the audience
  // v20: interview turns gained optional reply/read text; nothing to convert
  19: (s) => s,
  // 20 -> 21: counter-offers are stored in the game so each can be accepted once (none pending in old saves)
  20: (s) => ({ ...s, pendingCounters: [] }),
  18: (s) => ({ ...s, endgame: { ...(s.endgame as object), road: emptyRoad() } }),
  17: (s) => ({ ...s, career: emptyCareer(((s.audience as { totalListeners?: number })?.totalListeners) ?? 0), ventures: [], life: emptyLife(), events: [] }),
  16: (s) => ({ ...s, social: emptySocial(Math.round((((s.audience as { totalListeners?: number })?.totalListeners) ?? 0) * 0.3)) }),
}

export function migrate(raw: Record<string, unknown>): GameState {
  let s = raw
  let v = typeof s.saveVersion === 'number' ? s.saveVersion : 0
  if (v > SAVE_VERSION) throw new Error(`Save is from a newer version (${v}) of the game.`)
  while (v < SAVE_VERSION) {
    const m = MIGRATIONS[v]
    if (!m) throw new Error(`No migration from save version ${v}.`)
    s = m(s)
    v++
    s.saveVersion = v
  }
  return s as unknown as GameState
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const isNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x)
const STATUSES = new Set(['active', 'won', 'lost'])

/**
 * Structural check of a save before it is migrated and used. It checks the parts every system reads
 * (config, player, podcast, audience, finance, the world lists and their ids), so a damaged or
 * hand-edited save is refused with a reason instead of crashing the game later.
 */
export function validateState(s: unknown): string | null {
  if (!isObj(s)) return 'Save is not an object.'
  const o = s
  const required = ['saveVersion', 'seed', 'rngState', 'week', 'config', 'player', 'podcast', 'audience', 'finance', 'guests', 'competitors', 'status']
  for (const k of required) if (!(k in o)) return `Save is missing “${k}”.`
  if (!isNum(o.saveVersion) || (o.saveVersion as number) < 0) return 'Invalid save version.'
  if (!isNum(o.seed)) return 'Invalid seed.'
  if (!isNum(o.week) || (o.week as number) < 0 || !Number.isInteger(o.week)) return 'Invalid week.'
  if (typeof o.status !== 'string' || !STATUSES.has(o.status)) return 'Invalid career status.'
  const cfg = o.config
  if (!isObj(cfg) || typeof cfg.difficulty !== 'string') return 'Invalid game settings.'
  const player = o.player
  if (!isObj(player) || typeof player.name !== 'string' || !isObj(player.skills)) return 'Invalid player data.'
  const pod = o.podcast
  if (!isObj(pod) || typeof pod.name !== 'string') return 'Invalid show data.'
  const aud = o.audience
  if (!isObj(aud) || !isNum(aud.totalListeners) || (aud.totalListeners as number) < 0 || !Array.isArray(aud.segments)) return 'Invalid audience data.'
  const fin = o.finance
  if (!isObj(fin) || !isNum(fin.cash)) return 'Invalid finances.'
  if (!Array.isArray(o.guests) || !Array.isArray(o.competitors)) return 'Corrupt world data.'
  const ids = new Set<string>()
  for (const g of o.guests) {
    if (!isObj(g) || typeof g.id !== 'string' || typeof g.name !== 'string' || !isNum(g.fame)) return 'Corrupt guest data.'
    if (ids.has(g.id)) return `Duplicate guest “${g.id}”.`
    ids.add(g.id)
  }
  for (const k of ['bookings', 'episodes'] as const) if (k in o && !Array.isArray(o[k])) return `Corrupt ${k}.`
  if (Array.isArray(o.bookings)) for (const b of o.bookings) if (!isObj(b) || typeof b.guestId !== 'string' || !isNum(b.week)) return 'Corrupt bookings.'
  return null
}

export function serialize(state: GameState, label = ''): string {
  const file: SaveFile = { format: 'mic-mogul-save', version: SAVE_VERSION, savedAt: new Date().toISOString(), label, state }
  return JSON.stringify(file)
}

export function deserialize(text: string): GameState {
  if (text.length > 20_000_000) throw new Error('Save file too large.')
  let parsed: unknown
  try { parsed = JSON.parse(text) } catch { throw new Error('Save file is not valid JSON.') }
  const file = parsed as Partial<SaveFile>
  if (file.format !== 'mic-mogul-save' || !file.state) throw new Error('Not a Mic Mogul save file.')
  const err = validateState(file.state)
  if (err) throw new Error(err)
  const state = migrate(file.state as unknown as Record<string, unknown>)
  const after = validateState(state)
  if (after) throw new Error(`Save could not be upgraded: ${after}`)
  return state
}

// ---- localStorage slots (browser only)
const PREFIX = 'mic-mogul/save/'
export interface SlotInfo { slot: string; label: string; savedAt: string; week: number; name: string; status: string }

export function listSlots(storage: Storage): SlotInfo[] {
  const out: SlotInfo[] = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (!k?.startsWith(PREFIX)) continue
    try {
      const f = JSON.parse(storage.getItem(k) ?? '') as SaveFile
      out.push({ slot: k.slice(PREFIX.length), label: f.label, savedAt: f.savedAt, week: f.state.week, name: f.state.podcast.name, status: f.state.status })
    } catch { /* skip corrupt */ }
  }
  return out.sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}
export function saveSlot(storage: Storage, slot: string, state: GameState, label: string): void {
  storage.setItem(PREFIX + slot, serialize(state, label))
}
export function loadSlot(storage: Storage, slot: string): GameState {
  const t = storage.getItem(PREFIX + slot)
  if (!t) throw new Error('Empty slot.')
  return deserialize(t)
}
/** The raw save file text in a slot (for copying to the cloud). */
export function readSlotText(storage: Storage, slot: string): string | null {
  return storage.getItem(PREFIX + slot)
}
export function deleteSlot(storage: Storage, slot: string): void {
  storage.removeItem(PREFIX + slot)
}
