# Mic Mogul: Podcast Empire

An original single-player management sim about building a podcast career from a spare-room mic to a media empire. The one career victory is booking, recording and publishing a successful long-form interview with the medium's biggest host on your own show.

By default that host is a **fictional stand-in, Rex Calloway of "The Calloway Sessions."** Real-person content (for example Joe Rogan) is behind a licensing flag that is off by default and stays off until a license record says `granted`. See [docs/LICENSING.md](docs/LICENSING.md).

Everything runs locally in the browser. No account, server or paid service is needed to play.

## What's in the game
- A weekly career loop: plan 168 hours, record solo or guest episodes, publish, grow 20 audience segments, manage money, health and reputation.
- 500 fictional guests with politics, relationships, feuds and alliances; round-based interviews with prep, revelations and clip moments.
- 100 rival shows that grow, poach guests, copy your hits and sometimes collapse.
- Scandals, press cycles, corrections and lawsuits; 203 career events; a company layer (staff, co-host, networks, merch, tours).
- The road to the Legend: get noticed, maybe appear on their show, earn the booking, and nail the interview. After winning, keep playing in legacy mode.
- Custom guest packs: add your own fictional guests from a JSON file ([docs/CONTENT_PACKS.md](docs/CONTENT_PACKS.md)).
- Five difficulties, 20 backgrounds, seeded worlds you can share, dark and light themes, keyboard and mobile support.

## Requirements

- Node.js 22+ and npm 10+
- For browser tests: Chrome at `/usr/bin/google-chrome`, a path in `PLAYWRIGHT_CHROME`, or Playwright's own Chromium (`npx playwright install chromium`)

## Commands

```bash
npm install                 # install dependencies
npm run dev                 # dev server at http://localhost:5173
npm run build               # type-check (tsc -b) + production build to dist/
npm run preview             # serve the production build
npm run typecheck           # TypeScript only
npm run lint                # oxlint
npm test                    # Vitest unit tests (engine)
npm run test:e2e            # Playwright browser tests, desktop + mobile (builds first)
npm run simulate -- 200 1040 reports/sim.json   # batch bot careers: count, max weeks, output file
scripts/sim-shards.sh 10000 250 reports/sim10k 4 # large batch in parallel shards (resumable)
npx tsx scripts/merge-sims.ts reports/sim10k.json reports/sim10k/shard-*.json   # merge shards
npm run lean-check -- 40 0                      # paired left/right political symmetry check
```

## Layout

```
src/engine/        pure, deterministic simulation (no React, no DOM)
  content/         fictional data: guests, competitors, themes, sponsors, equipment, events
  systems/         one module per engine (audience, booking, interview, finance, crisis, endgame...)
  sim/bot.ts       strategy bots used for balancing
  engine.ts        Action union and apply()/advanceWeek
  save.ts          versioned save format, migrations, validation
src/store/         zustand store (UI state, autosave, save slots)
src/ui/            React screens and component kit
tests/e2e/         Playwright specs
scripts/           batch simulation runner
docs/              design and engine docs, progress, known issues
```

Start with [CLAUDE.md](CLAUDE.md) for working rules and [docs/PROGRESS.md](docs/PROGRESS.md) for current status.
