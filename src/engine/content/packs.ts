/**
 * Content packs (Phase 7): a local JSON file that adds guests to a new career.
 *
 * - Fictional guests are always allowed; that is how players add their own characters.
 * - Real people are refused unless the licensing gate allows them (build flag + approved data
 *   source + granted license). Even then their politics are neutral, their controversy is low,
 *   and protected-person rules apply (no feuds, endorsements, scandals or invented stories).
 * - Packs are data only: no code, no URLs fetched, no network. Text is length-capped and
 *   rendered by React (escaped).
 */
import { Rng, clamp, hashSeed } from '../rng'
import type { ContentPackInfo, Guest } from '../types'
import { GUEST_ARCHETYPES, bioFor, randomPolitics, themesFor } from './guests'
import { THEMES } from './themes'
import { type RealContentGate, defaultGate, realPersonBlocked } from '../licensing'
import { zeroVec } from '../systems/util'

export const PACK_FORMAT = 'mic-mogul-pack'
export const PACK_VERSION = 1
export const MAX_PACK_GUESTS = 100
export const MAX_PACK_BYTES = 200_000

export interface PackGuestSpec {
  name: string
  category: string
  title?: string
  bio?: string
  fame?: number
  interests?: string[]
  appearanceCost?: number
  isReal?: boolean
}

export interface ContentPack {
  format: typeof PACK_FORMAT
  version: number
  id: string
  name: string
  author: string
  sourceId?: string | null
  guests: PackGuestSpec[]
}

export interface PackCheck {
  ok: boolean
  errors: string[]
  warnings: string[]
  pack: ContentPack | null
  /** Guests that will load (refused real people removed). */
  accepted: PackGuestSpec[]
}

const str = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max
const THEME_IDS = new Set(THEMES.map((t) => t.id))
const CATS = new Set(GUEST_ARCHETYPES.map((a) => a.id))

/** Parse and validate a pack. Never throws. */
export function checkPack(raw: string | unknown, gate: RealContentGate = defaultGate()): PackCheck {
  const errors: string[] = []
  const warnings: string[] = []
  const fail = (e: string): PackCheck => ({ ok: false, errors: [...errors, e], warnings, pack: null, accepted: [] })
  let data: unknown = raw
  if (typeof raw === 'string') {
    if (raw.length > MAX_PACK_BYTES) return fail(`Pack is larger than ${MAX_PACK_BYTES / 1000} kB.`)
    try { data = JSON.parse(raw) } catch { return fail('Not valid JSON.') }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail('Pack must be a JSON object.')
  const o = data as Record<string, unknown>
  if (o.format !== PACK_FORMAT) return fail(`“format” must be “${PACK_FORMAT}”.`)
  if (o.version !== PACK_VERSION) return fail(`Unsupported pack version ${String(o.version)} (expected ${PACK_VERSION}).`)
  if (!str(o.id, 40) || !/^[a-z0-9-]+$/.test(o.id)) errors.push('“id” must be 1–40 lowercase letters, digits or dashes.')
  if (!str(o.name, 80)) errors.push('“name” is required (max 80 characters).')
  if (!str(o.author, 80)) errors.push('“author” is required (max 80 characters).')
  if (o.sourceId != null && !str(o.sourceId, 60)) errors.push('“sourceId” must be text.')
  if (!Array.isArray(o.guests) || o.guests.length === 0) errors.push('“guests” must be a non-empty list.')
  else if (o.guests.length > MAX_PACK_GUESTS) errors.push(`At most ${MAX_PACK_GUESTS} guests per pack.`)
  if (errors.length) return { ok: false, errors, warnings, pack: null, accepted: [] }

  const accepted: PackGuestSpec[] = []
  const names = new Set<string>()
  ;(o.guests as unknown[]).forEach((g, i) => {
    const at = `Guest ${i + 1}`
    if (!g || typeof g !== 'object') return errors.push(`${at}: must be an object.`)
    const x = g as Record<string, unknown>
    if (!str(x.name, 60)) return errors.push(`${at}: “name” is required (max 60 characters).`)
    if (names.has(x.name)) return errors.push(`${at}: duplicate name “${x.name}”.`)
    names.add(x.name)
    if (!str(x.category, 30) || !CATS.has(x.category)) return errors.push(`${at} (${x.name}): unknown category “${String(x.category)}”.`)
    if (x.title != null && !str(x.title, 60)) return errors.push(`${at} (${x.name}): “title” max 60 characters.`)
    if (x.bio != null && !str(x.bio, 300)) return errors.push(`${at} (${x.name}): “bio” max 300 characters.`)
    if (x.fame != null && (typeof x.fame !== 'number' || !Number.isFinite(x.fame) || x.fame < 0 || x.fame > 100)) return errors.push(`${at} (${x.name}): “fame” must be 0–100.`)
    if (x.appearanceCost != null && (typeof x.appearanceCost !== 'number' || !Number.isFinite(x.appearanceCost) || x.appearanceCost < 0 || x.appearanceCost > 1_000_000)) return errors.push(`${at} (${x.name}): “appearanceCost” must be 0–1,000,000.`)
    if (x.interests != null) {
      if (!Array.isArray(x.interests) || x.interests.length > 8) return errors.push(`${at} (${x.name}): “interests” must be a list of up to 8 theme ids.`)
      const bad = x.interests.filter((t) => typeof t !== 'string' || !THEME_IDS.has(t))
      if (bad.length) return errors.push(`${at} (${x.name}): unknown theme ids ${bad.map(String).join(', ')}.`)
    }
    for (const k of ['politics', 'controversy']) if (k in x) warnings.push(`${at} (${x.name}): “${k}” is ignored; it is always generated (and neutral for real people).`)
    if (x.isReal === true) {
      const why = realPersonBlocked(x.name, (o.sourceId as string | null) ?? null, gate)
      if (why) return warnings.push(`${at} (${x.name}) is marked as a real person and was skipped: ${why}`)
    }
    accepted.push({
      name: x.name.trim(), category: x.category, title: (x.title as string | undefined)?.trim(), bio: (x.bio as string | undefined)?.trim(),
      fame: x.fame as number | undefined, interests: x.interests as string[] | undefined, appearanceCost: x.appearanceCost as number | undefined, isReal: x.isReal === true,
    })
  })
  const pack: ContentPack = { format: PACK_FORMAT, version: PACK_VERSION, id: o.id as string, name: (o.name as string).trim(), author: (o.author as string).trim(), sourceId: (o.sourceId as string | null | undefined) ?? null, guests: accepted }
  return { ok: errors.length === 0, errors, warnings, pack: errors.length ? null : pack, accepted: errors.length ? [] : accepted }
}

/**
 * Add a validated pack's guests to a guest list. Deterministic: uses its own seeded stream,
 * so the main game RNG is unaffected. Pass a pack that came out of checkPack.
 */
export function addPackGuests(guests: Guest[], pack: ContentPack, seed: number): ContentPackInfo {
  const rng = new Rng(hashSeed(`pack:${seed}:${pack.id}`))
  const taken = new Set(guests.map((g) => g.name))
  let added = 0
  let real = 0
  pack.guests.forEach((spec, i) => {
    if (taken.has(spec.name)) return
    taken.add(spec.name)
    const arch = GUEST_ARCHETYPES.find((a) => a.id === spec.category)!
    const isReal = spec.isReal === true
    const fame = Math.round(clamp(spec.fame ?? arch.fame[0] + (arch.fame[1] - arch.fame[0]) * Math.pow(rng.next(), 1.8), 0, 100))
    const politics = isReal ? zeroVec() : randomPolitics(rng, arch.politicsBias)
    const controversy = isReal ? 10 : Math.round(clamp(rng.normal() * 18 + 25, 0, 100))
    const g: Guest = {
      id: `pack-${pack.id}-${i}`,
      name: spec.name,
      category: arch.id,
      title: spec.title ?? rng.pick(arch.titles),
      bio: '',
      fame,
      influence: Math.round(clamp(fame * 0.7 + rng.normal() * 12 + 10, 0, 100)),
      expertise: Math.round(clamp(rng.normal() * 15 + 60, 10, 100)),
      charisma: Math.round(clamp(rng.normal() * 18 + 55, 5, 100)),
      interviewAbility: Math.round(clamp(rng.normal() * 18 + 55, 5, 100)),
      politics,
      controversy,
      professionalReputation: isReal ? 70 : Math.round(clamp(rng.normal() * 15 + 62 - controversy * 0.2, 5, 100)),
      availability: clamp(0.85 - fame / 160 + rng.normal() * 0.1, 0.15, 0.95),
      appearanceCost: Math.round(spec.appearanceCost ?? 0),
      interests: spec.interests?.length ? [...spec.interests] : themesFor(rng, arch.themeCats),
      loyalty: rng.next(),
      riskTolerance: rng.next(),
      debateAppetite: rng.next() * 0.8,
      prefersFriendly: rng.next(),
      sensitiveTopics: [],
      connections: [],
      agentId: null,
      isLegendCircle: false,
      lastAppearanceWeek: null,
      timesOnPlayerShow: 0,
      dealbreakers: [],
      isReal,
    }
    g.bio = isReal
      ? `${spec.bio ? spec.bio + ' ' : ''}Real person shown under license. Everything they do in this game is fictional simulation, not their views or endorsement.`
      : spec.bio ? `${spec.bio} Fictional character (from the “${pack.name}” pack).` : bioFor(g).replace('Fictional character.', `Fictional character (from the “${pack.name}” pack).`)
    // light links into the existing graph so pack guests are reachable through mutual connections
    const same = guests.filter((x) => x.category === arch.id && x.id !== 'legend' && !x.isReal)
    if (!isReal && same.length) for (let k = 0; k < 2; k++) {
      const o = rng.pick(same)
      if (!g.connections.includes(o.id)) { g.connections.push(o.id); o.connections.push(g.id) }
    }
    guests.push(g)
    added++
    if (isReal) real++
  })
  return { id: pack.id, name: pack.name, author: pack.author, sourceId: pack.sourceId ?? null, guests: added, realGuests: real }
}
