# Licensing and real-person content

**Default: everything is fictional.** The career target is "the Legend", played by the fictional **Rex Calloway** of **"The Calloway Sessions."** All 500 guests, 100 competitor shows and 8 platforms are invented.

## How real-person content would be enabled
`src/engine/licensing.ts` holds `LICENSE_RECORDS`. Real names (e.g. Joe Rogan / The Joe Rogan Experience) are shown only when **both**:
1. the record's `status` is `'granted'` (it is `'none'` today), and
2. the build sets `VITE_ENABLE_LICENSED_REAL_PERSON_CONTENT=true`.

Even then the engine changes only display names. Rules that always apply:
- No scandals, negative history or allegations are ever generated for real people or real shows.
- No implied endorsement; no cloned voices; no real likeness art without a license.
- Behaviour of any real person in the game is fiction and labelled as such.
- No license is purchased or requested without the owner's explicit approval.

## Real people mode (owner decision, 2026-12-13)
The owner asked for real, living people across every level of fame, with replies based on their public personalities, on both the private and public builds, and accepted the name/likeness question for now. Implementation: `content/realPeople.ts` re-skins one fictional guest per person (same category, nearest fame) at career start when "Real people + fictional cast" is chosen (default in the UI; engine default off, so sims and tests are fictional-only). Guardrails: simulation notice in game; no invented biography, admissions, health, crime, scandal or private-life claims; politics neutral and contested questions deflected; no elected officials or candidates; no drawn faces; scandals and false claims only for fictional guests. The ten career targets follow the same rules in real mode (`REAL_TARGETS` in content/careerTargets.ts); Banksy is voice-only and no identity is ever shown or guessed. The private roster file in project files is no longer needed for display. To remove: set the default to "Fictional cast only" in `NewCareer` (Menus.tsx).

## Career Expansion v3 targets
The ten ultimate interview targets (`content/careerTargets.ts`) are fictional gameplay profiles. The owner supplied a reference list pairing them with real public figures; that list, and the Canva design export that names them, are kept **outside this public repository** (in the owner's private project files). A unit test fails if any of those reference names appears in game content. Enabling a real-person version of any target would need its own license record and the flag above; none exists, so every player sees the fictional profile.

## Protected people (Phase 7)
`isProtected(guest)` in `systems/util.ts` is true for the Legend and for any guest with `isReal: true`. For protected people the engine never creates feuds or alliances, public praise or criticism, hidden "revelation" stories, guest-driven scandals, rival poaching, or co-host offers. A unit test (`packs.test.ts`) runs a 300-week career with a test-only real guest and checks all of these.

## Real people in content packs
Content packs (see `CONTENT_PACKS.md`) may mark a guest `isReal: true`. Such a guest loads only when all three hold:
1. the build flag above is on,
2. the pack's `sourceId` matches an `approved` entry in `DATA_SOURCE_RECORDS` (and `DATA_SOURCES.md`), and
3. the person has a `granted` entry in `LICENSE_RECORDS`.
Otherwise the guest is skipped with a warning and the rest of the pack still loads. Loaded real people always get neutral politics, low controversy, no hidden dealbreakers or sensitive topics, and a bio line saying their in-game behaviour is fictional and not an endorsement. Packs cannot set politics or controversy for anyone.
