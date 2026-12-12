import { describe, expect, it } from 'vitest'
import example from '../../examples/custom-guests.pack.json?raw'
import { Rng } from './rng'
import { newGame, randomPlayerInput } from './systems/newGame'
import { checkPack, MAX_PACK_GUESTS } from './content/packs'
import { realPersonBlocked, type RealContentGate } from './licensing'
import { botWeek } from './sim/bot'
import { hiddenStory } from './systems/prep'
import { cohostEligible } from './systems/business'
import { weeklySocial } from './systems/social'
import { isProtected, rel } from './systems/util'
import { serialize, deserialize } from './save'

const closed: RealContentGate = { flag: false, sources: [], licenses: [] }
// A test-only gate. Production records are empty; nothing here grants real rights.
const open: RealContentGate = {
  flag: true,
  sources: [{ id: 'test-src', name: 'Test fixture', license: 'n/a', terms: 'test only', approvedBy: 'test', approvedOn: '2026-01-01', status: 'approved' }],
  licenses: [{ subject: 'Test Realperson', status: 'granted', scope: 'test', reference: 'fixture' }],
}

function game(seed: number, packs: ReturnType<typeof checkPack>['pack'][]) {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast, contentPacks: packs.filter((p) => p !== null) })
}

describe('content packs', () => {
  it('the shipped example pack validates and loads fictional guests deterministically', () => {
    const r = checkPack(example, closed)
    expect(r.errors).toEqual([])
    expect(r.ok).toBe(true)
    const a = game(7, [r.pack])
    const b = game(7, [r.pack])
    expect(a.contentPacks[0]).toMatchObject({ id: 'harbour-town-locals', guests: 4, realGuests: 0 })
    const added = a.guests.filter((g) => g.id.startsWith('pack-'))
    expect(added.map((g) => g.name)).toContain('Marguerite Fogg')
    expect(added.every((g) => !g.isReal && g.bio.includes('Fictional character'))).toBe(true)
    const strip = (x: typeof a) => JSON.stringify({ ...x, id: '', createdAt: '' })
    expect(strip(a) === strip(b)).toBe(true)
    // adding a pack must not change the rest of the generated world
    const plain = game(7, [])
    expect(a.guests.filter((g) => !g.id.startsWith('pack-')).map((g) => g.name)).toEqual(plain.guests.map((g) => g.name))
  })

  it('rejects malformed packs with readable errors', () => {
    expect(checkPack('{nope').errors[0]).toMatch(/JSON/)
    expect(checkPack({ format: 'other' }).errors[0]).toMatch(/format/)
    const base = { format: 'mic-mogul-pack', version: 1, id: 'x', name: 'X', author: 'Me' }
    expect(checkPack({ ...base, guests: [] }).ok).toBe(false)
    expect(checkPack({ ...base, guests: [{ name: 'A', category: 'wizard' }] }).errors[0]).toMatch(/unknown category/)
    expect(checkPack({ ...base, guests: [{ name: 'A', category: 'author', fame: 400 }] }).errors[0]).toMatch(/fame/)
    expect(checkPack({ ...base, guests: [{ name: 'A', category: 'author', interests: ['nope'] }] }).errors[0]).toMatch(/theme/)
    expect(checkPack({ ...base, guests: [{ name: 'A', category: 'author' }, { name: 'A', category: 'author' }] }).errors[0]).toMatch(/duplicate/)
    expect(checkPack({ ...base, guests: Array.from({ length: MAX_PACK_GUESTS + 1 }, (_, i) => ({ name: `G${i}`, category: 'author' })) }).ok).toBe(false)
    expect(checkPack({ ...base, id: 'Bad Id!', guests: [{ name: 'A', category: 'author' }] }).ok).toBe(false)
  })

  it('refuses real people unless flag, approved source and granted license all line up', () => {
    const pack = { format: 'mic-mogul-pack', version: 1, id: 'r', name: 'R', author: 'Me', sourceId: 'test-src', guests: [{ name: 'Test Realperson', category: 'podcaster', isReal: true }, { name: 'Made Up', category: 'author' }] }
    const shut = checkPack(pack, closed)
    expect(shut.ok).toBe(true)
    expect(shut.accepted.map((g) => g.name)).toEqual(['Made Up'])
    expect(shut.warnings.join(' ')).toMatch(/skipped/)
    expect(realPersonBlocked('Test Realperson', 'test-src', { ...open, flag: false })).toMatch(/turned off/)
    expect(realPersonBlocked('Test Realperson', 'other', open)).toMatch(/data source/)
    expect(realPersonBlocked('Someone Else', 'test-src', open)).toMatch(/license/)
    expect(realPersonBlocked('Test Realperson', 'test-src', open)).toBeNull()
    // production defaults: no sources, nothing granted
    expect(realPersonBlocked('Joe Rogan', null)).not.toBeNull()
  })

  it('protected people never get feuds, endorsements, invented stories, scandals or a co-host offer', () => {
    const pack = checkPack({ format: 'mic-mogul-pack', version: 1, id: 'r', name: 'R', author: 'Me', sourceId: 'test-src', guests: [{ name: 'Test Realperson', category: 'podcaster', fame: 70, isReal: true, politics: { economic: 1 } }] }, open)
    expect(pack.ok).toBe(true)
    const s = game(11, [pack.pack])
    const real = s.guests.find((g) => g.isReal)!
    expect(real).toBeDefined()
    expect(Object.values(real.politics).every((v) => v === 0)).toBe(true)
    expect(real.controversy).toBeLessThanOrEqual(10)
    expect(real.bio).toMatch(/fictional simulation/)
    const rng = new Rng(3)
    for (let i = 0; i < 300 && s.status === 'active'; i++) { botWeek(s, 'sensational', rng); weeklySocial(s, rng) }
    const prot = new Set(s.guests.filter(isProtected).map((g) => g.id))
    expect(prot.has('legend')).toBe(true)
    expect(s.ties.some((t) => prot.has(t.a) || prot.has(t.b))).toBe(false)
    expect(s.endorsements.some((e) => prot.has(e.guestId))).toBe(false)
    for (const id of prot) expect(hiddenStory(s, id)).toBeNull()
    const names = s.guests.filter(isProtected).map((g) => g.name)
    expect(s.crises.some((c) => names.some((n) => c.title.includes(n) || c.description.includes(n)))).toBe(false)
    real.timesOnPlayerShow = 2
    rel(s, real.id).trust = 90
    s.business.cohost = null
    expect(cohostEligible(s, real.id)).toBe('Not available.')
  })

  it('packs survive save export and import', () => {
    const s = game(5, [checkPack(example, closed).pack])
    const back = deserialize(serialize(s))
    expect(back.contentPacks).toEqual(s.contentPacks)
    expect(back.guests.length).toBe(s.guests.length)
  })
})
