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
