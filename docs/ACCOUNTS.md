# Player accounts, Google sign-in and cloud saves

**Status: on hold (owner, 2026-12-13: "Lets wait on the login part").** The code is in the game but switched off: no Supabase project exists, nothing is hosted, and builds without the settings below play exactly as before.

Owner decision (2026-12-13): accounts would use **Supabase** (free tier). Players sign in with email and password or with Google. Saves and achievements are copied to the account so a career can continue on any device.

## How it switches on
| Build setting | Result |
|---|---|
| `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` set | Accounts on. **Sign-in is required to play.** |
| Neither set, `?accounts=test` in the address | In-browser test accounts (development and browser tests only; nothing leaves the browser). |
| Neither set | Accounts off: the game plays and saves locally as in 1.x (the private play link works this way). |

Only the **publishable** key goes in the browser. The service-role/secret key is never used by the game; a unit test fails if one appears in the account code.

## What is stored (`supabase/migrations/0001_accounts.sql`)
- `profiles`: display name (from Google or the email's first part).
- `cloud_saves`: one row per save slot (max 25 per player): the save file gzip-compressed (`gz:` + base64, ~10× smaller than the 1–2 MB JSON), label, podcast name, week, status, save version.
- `player_achievements`: each achievement once, with the career and week it was first unlocked.

Row level security is on for every table and every policy is "the signed-in player's own rows". A player can delete their account (`delete_my_account()`), which removes all of it.

## Sync rules (`src/store/account.ts`, `src/account/sync.ts`)
- The local save is always written first; the cloud copy is best effort, so a network problem never loses progress (the main menu shows the error).
- Manual saves, starting a career, finishing a career, quitting and signing out upload immediately. Weekly autosaves upload at most every 2 minutes.
- Each career's autosave has its own cloud slot (`auto-<career id>`), so two devices don't overwrite each other's careers.
- First sign-in on a device with saves from before: the player is offered "Add to my account" or "Not now" (asked once per account per device).
- Cloud saves load through the same migration as local saves, so old saves keep working.

## Setup steps that need the owner
1. A Supabase project for Mic Mogul (create_project asked a cost question that is still open; the org already has two projects, the free plan's limit).
2. Apply `supabase/migrations/0001_accounts.sql`.
3. Google sign-in: create an OAuth client (Web application) in Google Cloud Console, add the Supabase callback URL as an authorised redirect URI, and paste the client ID and secret into Supabase → Authentication → Providers → Google. The secret stays in Supabase, never in the game.
4. In Supabase → Authentication → URL configuration, set the site URL to where the game is hosted. Google sign-in cannot run inside the private Claude play link, so this needs a public host, which needs owner approval.
5. Build with the two `VITE_SUPABASE_*` values (see `.env.example`).
