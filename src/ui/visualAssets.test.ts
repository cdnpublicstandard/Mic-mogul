/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { EQUIPMENT, SPONSORS, STUDIO_LEVELS } from '../engine/content/economy'
import { ACHIEVEMENTS } from '../engine/systems/achievements'
import { portraitId, portraitPath, podcastMark, studioLayers, visualPath, NAV_ART } from './visualAssets'
import { careerMoments } from './careerEvents'
import { newGame, randomPlayerInput } from '../engine/systems/newGame'

const manifest = JSON.parse(readFileSync(resolve('public/assets/mic-mogul/visual-v2/manifest.json'), 'utf8')) as { assets: { id: string; category: string; path: string; sha256: string }[] }
const exists = (c: string, id: string) => { const path = visualPath(c, id); expect(path, `${c}/${id}`).toBeDefined(); expect(existsSync(resolve('public', path!.replace(/^\//, '')))).toBe(true) }

describe('visual library v2', () => {
  it('every shipped asset matches its manifest hash, IDs are unique, and SVGs carry no scripts or outside links', () => {
    expect(manifest.assets.length).toBe(493)
    expect(new Set(manifest.assets.map((x) => `${x.category}/${x.id}`)).size).toBe(493)
    for (const x of manifest.assets) {
      const b = readFileSync(resolve('public', x.path))
      expect(createHash('sha256').update(b).digest('hex'), x.path).toBe(x.sha256)
      expect(b.toString('utf8')).not.toMatch(/<script|\son[a-z]+\s*=|javascript:|<foreignObject|href="(?!#)/i)
      exists(x.category, x.id)
    }
  })
  it('covers every equipment item, sponsor, studio level and achievement in the game', () => {
    for (const e of EQUIPMENT) exists('equipment', e.id)
    for (const s of SPONSORS) exists('logos', `sponsor-${s.id}`)
    for (const l of STUDIO_LEVELS) exists('studios', `level-${l.level}`)
    for (const a of ACHIEVEMENTS) exists('badges', a.id)
  })
  it('fictional guests get a stable portrait; real people and the Legend never get a drawn likeness', () => {
    const g = { id: 'g-123', isReal: false }
    expect(portraitId(g)).toBe(portraitId({ ...g }))
    exists('portraits', portraitId(g)!)
    expect(portraitPath({ id: 'g-123', isReal: true })).toBeUndefined()
    expect(portraitPath({ id: 'legend', isReal: false })).toBeUndefined()
  })
  it('the studio shows only owned gear, the best piece of each kind, and no duplicate built-in mic', () => {
    expect(studioLayers([])).toEqual([])
    expect(studioLayers(['laptop-mic-built-in-'])).toEqual([])
    const a = studioLayers(['old-laptop', 'usb-starter-mic', 'dynamic-broadcast-mic', 'unknown-id'])
    expect(a.map((x) => x.id).sort()).toEqual(['dynamic-broadcast-mic', 'old-laptop'])
  })
  it('navigation icons and rival marks resolve; unknown or hostile keys never become paths', () => {
    Object.values(NAV_ART).forEach((x) => exists('icons', x))
    for (let i = 0; i < 100; i++) exists('logos', podcastMark(`c${i}`))
    expect(visualPath('equipment', '__proto__')).toBeUndefined()
    expect(visualPath('equipment', '../../x')).toBeUndefined()
  })
  it('career moments come only from real state changes', () => {
    const base = randomPlayerInput(3)
    const before = newGame({ seed: 3, difficulty: 'normal', player: base.player, podcast: base.podcast })
    expect(careerMoments(before, structuredClone(before))).toEqual([])
    const after = structuredClone(before)
    after.audience.totalListeners = 1_200
    after.business.staff.push({ id: 's', name: 'Sam', role: 'editor', skill: 50, salary: 100, morale: 60, hiredWeek: 0 })
    const arts = careerMoments(before, after).map((m) => m.art)
    expect(arts).toEqual(expect.arrayContaining(['listeners-1k', 'staff-hired']))
    for (const m of careerMoments(before, after)) exists('career-events', m.art)
  })
})
