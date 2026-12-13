/**
 * News source permission registry (2.0 Phase 5). A source can only be fetched when its status is
 * 'permitted' AND it needs no key AND it costs nothing. Everything else is listed so the owner can
 * see what would need a licence, a key (kept on a server, never in the browser or a save file),
 * or payment. Changing a status here is an owner decision: see docs/NEWS_ENGINE.md and
 * docs/DATA_SOURCES.md. Terms were checked on the date given; re-check before relying on them.
 */
import { dataSourceApproved } from '../engine/licensing'

export type SourceStatus = 'permitted' | 'needsLicence' | 'needsKey' | 'notChecked'
export interface SourceInfo {
  id: string
  name: string
  homepage: string
  terms: string
  status: SourceStatus
  cost: 'free' | 'paid' | 'unknown'
  /** what attribution the terms require, shown wherever its stories appear */
  attribution?: string
  checked?: string
  notes: string
}

export const SOURCES: SourceInfo[] = [
  {
    id: 'gdelt', name: 'The GDELT Project (DOC 2.0 API)', homepage: 'https://www.gdeltproject.org/', terms: 'https://www.gdeltproject.org/about.html',
    status: 'permitted', cost: 'free', attribution: 'Headlines via the GDELT Project (gdeltproject.org)', checked: '2026-12-12',
    notes: 'Terms: datasets "available for unlimited and unrestricted use for any academic, commercial, or governmental use of any kind without fee"; redistribution must cite GDELT and link to its site. No key. Monitors news worldwide in many languages. We show headline, outlet, link and counts only; article text is never copied.',
  },
  { id: 'reuters', name: 'Reuters', homepage: 'https://www.reuters.com/', terms: 'https://www.reuters.com/info-pages/terms-of-use/', status: 'needsLicence', cost: 'paid', notes: 'Content licensing required for reuse in a product.' },
  { id: 'ap', name: 'Associated Press', homepage: 'https://apnews.com/', terms: 'https://apnews.com/termsofservice', status: 'needsLicence', cost: 'paid', notes: 'AP content requires a licence.' },
  { id: 'bbc', name: 'BBC News', homepage: 'https://www.bbc.com/news', terms: 'https://www.bbc.co.uk/usingthebbc/terms', status: 'notChecked', cost: 'unknown', notes: 'RSS feeds exist; terms for use inside a commercial game not yet reviewed.' },
  { id: 'guardian', name: 'The Guardian Open Platform', homepage: 'https://open-platform.theguardian.com/', terms: 'https://www.theguardian.com/open-platform/terms-and-conditions', status: 'needsKey', cost: 'unknown', notes: 'Free developer key for non-commercial use; commercial use needs an agreement. A key must live on a server.' },
  { id: 'aljazeera', name: 'Al Jazeera', homepage: 'https://www.aljazeera.com/', terms: 'https://www.aljazeera.com/terms-and-conditions', status: 'notChecked', cost: 'unknown', notes: 'Terms not yet reviewed.' },
  { id: 'cnn', name: 'CNN International', homepage: 'https://edition.cnn.com/', terms: 'https://edition.cnn.com/terms', status: 'notChecked', cost: 'unknown', notes: 'Terms not yet reviewed.' },
  { id: 'variety', name: 'Variety', homepage: 'https://variety.com/', terms: 'https://pmc.com/terms-of-use/', status: 'notChecked', cost: 'unknown', notes: 'Terms not yet reviewed.' },
  { id: 'billboard', name: 'Billboard', homepage: 'https://www.billboard.com/', terms: 'https://pmc.com/terms-of-use/', status: 'notChecked', cost: 'unknown', notes: 'Terms not yet reviewed.' },
  { id: 'espn', name: 'ESPN', homepage: 'https://www.espn.com/', terms: 'https://disneytermsofuse.com/', status: 'notChecked', cost: 'unknown', notes: 'Terms not yet reviewed.' },
  { id: 'google-trends', name: 'Google Trends', homepage: 'https://trends.google.com/', terms: 'https://policies.google.com/terms', status: 'notChecked', cost: 'unknown', notes: 'No official public API for this use; not wired in.' },
  { id: 'cnbc', name: 'CNBC', homepage: 'https://www.cnbc.com/', terms: 'https://www.cnbc.com/nbcuniversal-terms-of-service/', status: 'notChecked', cost: 'unknown', notes: 'Terms not yet reviewed.' },
  { id: 'bloomberg', name: 'Bloomberg', homepage: 'https://www.bloomberg.com/', terms: 'https://www.bloomberg.com/notices/tos/', status: 'needsLicence', cost: 'paid', notes: 'Data and content require a licence.' },
]
export const SOURCE_BY_ID: Record<string, SourceInfo> = Object.fromEntries(SOURCES.map((s) => [s.id, s]))

/** Only these may be fetched. */
export function fetchableSources(): SourceInfo[] {
  return SOURCES.filter((s) => s.status === 'permitted' && s.cost === 'free' && dataSourceApproved(s.id))
}
export function attributionFor(id: string): string | undefined {
  return SOURCE_BY_ID[id]?.attribution
}
