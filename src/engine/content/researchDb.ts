import type { ResearchProfile } from '../research'

/**
 * The shipped research database. It is empty on purpose: no real public figure has yet been
 * researched from licensed sources and verified by the owner, and the project rules forbid
 * padding it with guessed or invented facts. Profiles are added by importing a validated
 * research file (see docs/RESEARCH_DATABASE.md); they only become guests through the licensing gate.
 */
export const RESEARCH_PROFILES: ResearchProfile[] = []
