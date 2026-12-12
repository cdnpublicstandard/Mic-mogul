# Deployment
Not deployed. Public deployment needs the owner's approval first.

`npm run build` produces a static site in `dist/` that any static host can serve (no server code, no environment secrets). The build adds a strict Content-Security-Policy meta tag. `VITE_ENABLE_LICENSED_REAL_PERSON_CONTENT` must stay unset (or `false`) unless the owner has a granted license on record (see LICENSING.md).

Release checklist:
1. `npm run build && npm test && npm run test:e2e` all pass.
2. `docs/PROGRESS.md` records the run results and date.
3. `docs/KNOWN_ISSUES.md` is current.
4. Owner approves the host and the visibility of the release.
