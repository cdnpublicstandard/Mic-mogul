# UI design
Dark theme by default, light theme in Settings; Tailwind v4 with CSS variables (`src/index.css`). Grouped left navigation with badges, header with week, cash, listeners and a Next week button (Alt+N). Component kit in `src/ui/components/kit.tsx` (Card, Stat, Meter, Modal with focus trap and Esc, Tabs, Slider). Charts with Recharts. Mobile: collapsible nav, tested on Pixel 7 viewport.
Screens are lazy-loaded (`React.lazy` in `Shell.tsx`); React and Recharts are separate chunks (`vite.config.ts`). Accessibility: automated axe WCAG 2 A/AA scans of all screens in both themes run in `tests/e2e/contrast.spec.ts`. Text on accent and danger fills uses `--on-accent` (black in dark theme, white in light) to keep 4.5:1 contrast.

Artwork: the v2 visual library and how it follows game state are described in `docs/VISUAL_ASSETS.md`.
