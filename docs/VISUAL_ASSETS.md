# Visual library (v2)

The owner's visual library v2 (`Mic_Mogul_Visual_Library_v2.zip`, 2026-12-12) is integrated into the game. The art is original SVG and lives in `public/assets/mic-mogul/visual-v2/<category>/`, with `manifest.json` (id, path, size, SHA-256 for every file).

## How it was merged
- The package shipped two patches (`apply-from-v1.2.0.patch`, `apply-from-v1.2.1.patch`). `git apply --check` failed for **both** against this codebase (the 2.0 phases changed `engine.ts`, `bot.ts`, `audience.ts`, `World.tsx`, and `StudioKit.tsx` does not exist here). Neither was force-applied.
- The visual layer was merged by hand from the reviewed patch: `src/ui/visualAssets.ts` (id → path maps), `src/ui/components/VisualArt.tsx` (`VisualArt` lazy image, `VisualIcon` CSS mask), plus wiring in the screens below.
- The patches' **Studio Kit gameplay** (studio-kit challenges, story packs) belongs to a different build of the game and was **not** merged. Nothing in this game depends on it.
- **4 owner promotional photos** (`01-mic-mogul-cover`, `02-global-newsroom`, `03-win-the-interview`, `04-build-from-nothing`): first left out because their rights weren't verified; added on 2026-12-13 after the owner confirmed the rights. Shown as headers on the main menu, New career, News & trends and the interview objective (before you're eligible). They show studio gear only, no people. All 497 package files are now in the repo.
- Every file was checked: hashes match the package manifest, no scripts, event handlers or external references (enforced by `src/ui/visualAssets.test.ts`).

## Where the art follows the game state
| Art | Driven by | Where |
|---|---|---|
| Studio room (7 levels) | `business.studioLevel` | Studio & gear (`StudioScene` in `art.tsx`) |
| Gear in the room (52 items) | gear you own; the best owned item per slot (mic, camera, computer, lighting, interface, furniture, acoustics) is drawn in place | Studio & gear; buying or selling changes the room at once |
| Equipment thumbnails | the store list | Studio & gear store; "Inspect your studio" slot buttons filter it |
| Guest portraits (100 illustrated archetypes) | each fictional guest's stable id | Guests, profiles, bookings. **Never** for real people, licensed people or the Legend (`isProtected`); they keep the initials/classic face |
| Sponsor logos (56, fictional) | offers and active contracts | Sponsors |
| Rival show marks (20) | rival shows in the rankings | Rankings table and rival profile |
| Achievement badges (31) | unlocked achievements; locked ones are greyed out | Achievements |
| Career moments (19) | real changes during the week: first episode, 1k and 1M listeners, number one, viral episode, scoop, guest walk-out, first/new/lost sponsor, hire, co-host, network, tour, new crisis, the Legend saying yes, victory, bankruptcy, retirement | Week recap (`src/ui/careerEvents.ts`), compared against the state at the start of the week |
| News art (templates) | the story's trend bucket and the feed item kind | News & trends (simulated stories only; real headlines never get illustrations) |
| End screen | victory, bankruptcy or retirement | End of career |
| Legend invitation | eligibility or a booked Legend interview | The Legend screen |
| Feud art | an active rival feud | Feud card |
| Navigation icons (21) | — | Main navigation |
| Career target emblems (10, v3) | the chosen ultimate interview target | Career picker, Objective, Dashboard goal, target's guest face |

`careers-v3/` holds ten geometric emblem SVGs from the Career Expansion v3 package (no photos, no likenesses, no embedded scripts or images) plus its manifest. The package's Canva HTML export is not in the repo because it names real people. Files under `public/assets`: 509 = the 494 earlier files, the 4 owner photos, 10 emblems and the manifest.

Art never creates events, stats or headlines: images appear only when the matching state exists.

## Art not used yet
Future-concept art stays in the folder but is not shown, so the game does not promise features it lacks: 28 concept equipment items, the 8th studio, 15 property images (Phase 7), most environments (events, Phase 10), 9 badges with no matching achievement, 11 career events with no matching system, the 11 promotional SVGs (marketing, not in-game), and template and icon variants.

## Screenshots
`docs/screenshots/visual-v2/` (studio on desktop and phone, achievements).
