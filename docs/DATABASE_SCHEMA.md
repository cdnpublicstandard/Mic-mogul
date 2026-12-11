# Data and save schema
No database is used today. The game state is one JSON object (`GameState` in `src/engine/types.ts`).

**Save file:** `{ format: 'mic-mogul-save', version: SAVE_VERSION, savedAt, state }`, max 20 MB, validated on load, migrated through `MIGRATIONS` in `save.ts`. Stored in localStorage under `mic-mogul/save/<slot>`; exportable as a file.

**Optional cloud saves (not built):** a future Supabase table would hold `(user_id, slot, version, saved_at, state jsonb)` with row-level security so users only see their own rows. Requires owner approval before any account is created.
