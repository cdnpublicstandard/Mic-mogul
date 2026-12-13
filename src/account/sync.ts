import type { GameState } from '../engine/types'
import { SAVE_VERSION } from '../engine/types'
import type { AchievementRecord, CloudSaveInfo } from './backend'

/** Saves are 1–2 MB of JSON; gzip them for the cloud (about a tenth of the size). */
export async function packSave(text: string): Promise<string> {
  if (typeof CompressionStream === 'undefined') return text
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return 'gz:' + btoa(bin)
}

export async function unpackSave(stored: string): Promise<string> {
  if (!stored.startsWith('gz:')) return stored
  const bin = atob(stored.slice(3))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return await new Response(stream).text()
}

export function saveMeta(state: GameState, label: string): Omit<CloudSaveInfo, 'slot' | 'updatedAt'> & { saveVersion: number } {
  return { label, podcastName: state.podcast.name, week: state.week, status: state.status, saveVersion: SAVE_VERSION }
}

/** Achievements in this career that the account has not recorded yet. */
export function newAchievements(state: GameState, known: Iterable<string>): AchievementRecord[] {
  const have = new Set(known)
  return state.achievements.filter((a) => !have.has(a.id)).map((a) => ({ id: a.id, career: state.podcast.name, week: a.week }))
}

/** Autosaves go to the cloud at most this often (manual saves go straight away). */
export const AUTOSAVE_PUSH_MS = 120_000

export function shouldPushAutosave(lastPush: number, now: number): boolean {
  return now - lastPush >= AUTOSAVE_PUSH_MS
}

/** Cloud slot for this device's autosave, so two devices don't overwrite each other's autosave. */
export function cloudAutosaveSlot(careerId: string): string {
  return ('auto-' + careerId.replace(/[^A-Za-z0-9_-]/g, '')).slice(0, 64)
}
