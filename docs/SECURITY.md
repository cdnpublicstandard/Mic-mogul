# Security
- Fully client-side; no secrets, keys or backend. `.env*` files are git-ignored.
- Production build adds a Content-Security-Policy meta tag (Vite plugin in `vite.config.ts`).
- Imported saves are size-capped (20 MB), format-checked and validated before use.
- No outbound network calls from the game.
- Future cloud features: keys only on the server side, row-level security, owner approval first.
