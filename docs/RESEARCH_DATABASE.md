# Real-person research database

Code: `src/engine/research.ts` (validator and coverage), `src/engine/content/researchDb.ts` (the shipped database), `src/ui/components/research.tsx` (Settings card).

## Status
**The shipped database holds 0 profiles.** No real public figure has been researched from licensed sources and verified by the owner yet, and project rules forbid padding the database with guessed or invented facts to reach a target number. The Settings screen and this file report the real count.

## Format (`mic-mogul-research`, version 1)
```json
{ "format": "mic-mogul-research", "version": 1, "name": "Batch name",
  "profiles": [
    { "name": "Full public name", "category": "author", "verifiedBy": "Owner", "verifiedOn": "2026-12-12",
      "facts": [
        { "field": "occupation", "value": "Novelist",
          "source": { "url": "https://…", "publisher": "…", "retrievedAt": "2026-12-01", "licence": "CC BY-SA 4.0" } }
      ] }
  ] }
```

## Rules enforced by the validator
- Allowed fields only: occupation, knownFor, notableWork, field, countryOfActivity, activeSince, officialWebsite, publicRole.
- Every fact needs an https source URL, a publisher, a retrieval date and a licence. Facts without them are dropped.
- A profile needs at least two facts from at least two different sites.
- Refused whatever the source: allegations, scandals, health, family, relationships, religion, sexuality, beliefs, political views, quotations (values with quote marks), addresses, contact details, criminal records, net worth.
- Text is cleaned (markup and control characters removed) and capped; the file is untrusted data and nothing in it is executed. Files over 5 MB or 2,000 profiles are refused or cut.
- Category must be one of the game's guest archetypes.

## When a profile can be used
Only when it is verified (verifiedBy and verifiedOn), the build flag `VITE_ENABLE_LICENSED_REAL_PERSON_CONTENT=true` is set, a `research-db` data source is approved in `licensing.ts`, **and** a license for that person is `granted`. In this build none of these hold, so no profile can appear in the game. Even then, everything a person "does" in the simulation stays fictional and labelled as such; the database only supplies neutral public facts for display.

## Checking a file
Settings → "Real-person research database" → "Check a research file" reports how many profiles pass, which were rejected and why, and how many facts were dropped. It does not add anything to the career.
