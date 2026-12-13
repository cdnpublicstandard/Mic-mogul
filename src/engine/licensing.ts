/**
 * Licensing & real-person content gate.
 *
 * The design target for career victory is an interview with Joe Rogan. Using a real
 * person's name, likeness or persona commercially requires rights we do not hold, so
 * default builds use a FICTIONAL stand-in ("the Legend"). Real-person display content is
 * enabled only when BOTH:
 *   1. the build flag VITE_ENABLE_LICENSED_REAL_PERSON_CONTENT === 'true', and
 *   2. a license record for that person exists in LICENSE_RECORDS with status 'granted'.
 * Even when enabled, all simulated behaviour, dialogue and preferences are fictional
 * and are labelled as such. Never add voice clones, images or implied endorsements.
 */

export interface LicenseRecord {
  subject: string
  status: 'none' | 'pending' | 'granted'
  scope: string
  reference: string // contract reference, never a secret
}

export const LICENSE_RECORDS: LicenseRecord[] = [
  { subject: 'Joe Rogan', status: 'none', scope: 'Name and show title display only', reference: '' },
]

export const LEGEND = {
  fictionalName: 'Rex Calloway',
  fictionalShow: 'The Calloway Sessions',
  fictionalTitle: 'Host of the most popular podcast in the (simulated) world',
  fictionalBio:
    'Fictional character. Comedian, fight commentator and the most influential long-form podcaster in this simulated world. Famously hard to book: he cares about genuine curiosity, good conversation and how a host treats people.',
  realName: 'Joe Rogan',
  realShow: 'The Joe Rogan Experience',
}

function envFlag(): boolean {
  try {
    // import.meta.env is defined under Vite; undefined under plain node scripts
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    return env?.VITE_ENABLE_LICENSED_REAL_PERSON_CONTENT === 'true'
  } catch {
    return false
  }
}

export function realPersonContentAvailable(): boolean {
  const rec = LICENSE_RECORDS.find((r) => r.subject === LEGEND.realName)
  return envFlag() && rec?.status === 'granted'
}

/** Display name for the endgame guest, respecting the license gate. */
export function legendDisplay(realPersonContent: boolean): { name: string; show: string; disclaimer: string } {
  // Owner decision 2026-12-13: real-people mode shows the real name, simulated from public persona.
  if (realPersonContent || realPersonContentAvailable()) {
    return {
      name: LEGEND.realName,
      show: LEGEND.realShow,
      disclaimer: 'Real person, simulated from his public persona. Everything he says and does in this game is invented: not real quotes, not his views, and no endorsement.',
    }
  }
  return {
    name: LEGEND.fictionalName,
    show: LEGEND.fictionalShow,
    disclaimer: 'Fictional stand-in for the design target. Start a career with real people switched on to meet the real one (simulated).',
  }
}

// ---------------------------------------------------------------- licensed data sources (Phase 7)

/**
 * Every real-world data source must be listed here AND in docs/DATA_SOURCES.md, with the
 * owner's approval recorded, before any of its data can load. The list is empty: this build
 * ships no real-world data. Content packs that contain real people are refused unless their
 * sourceId names an `approved` record here, the person has a `granted` LICENSE_RECORDS entry,
 * and the build flag is on.
 */
export interface DataSourceRecord {
  id: string
  name: string
  license: string
  terms: string
  approvedBy: string // the owner's name, never an email or secret
  approvedOn: string // ISO date
  status: 'proposed' | 'approved' | 'revoked'
}

export const DATA_SOURCE_RECORDS: DataSourceRecord[] = [
  // Live news mode: headlines only (title, outlet, link, counts). Free; terms require citation and a link.
  // Approved by the owner on 2026-12-12 (decision in the project thread).
  { id: 'gdelt', name: 'The GDELT Project (DOC 2.0 API)', license: 'Unlimited and unrestricted use without fee; citation and link required', terms: 'https://www.gdeltproject.org/about.html', approvedBy: 'Brendan', approvedOn: '2026-12-12', status: 'approved' },
]

/** True when a data source has an approved record. Live news fetching checks this as well as the news registry. */
export function dataSourceApproved(id: string, sources: DataSourceRecord[] = DATA_SOURCE_RECORDS): boolean {
  return sources.some((s) => s.id === id && s.status === 'approved' && !!s.approvedBy && !!s.approvedOn)
}

export interface RealContentGate {
  flag: boolean
  sources: DataSourceRecord[]
  licenses: LicenseRecord[]
}

export function defaultGate(): RealContentGate {
  return { flag: envFlag(), sources: DATA_SOURCE_RECORDS, licenses: LICENSE_RECORDS }
}

/** Why a real person from a given source may not be loaded, or null when allowed. */
export function realPersonBlocked(subject: string, sourceId: string | null, gate: RealContentGate = defaultGate()): string | null {
  if (!gate.flag) return 'Real-person content is turned off in this build.'
  const src = gate.sources.find((s) => s.id === sourceId)
  if (!src || src.status !== 'approved') return `No approved data source “${sourceId ?? 'none'}” (see DATA_SOURCES.md).`
  const lic = gate.licenses.find((l) => l.subject === subject)
  if (!lic || lic.status !== 'granted') return `No granted license for ${subject}.`
  return null
}
