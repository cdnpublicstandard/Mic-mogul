# UI design
Dark theme by default, light theme in Settings; Tailwind v4 with CSS variables (`src/index.css`). Grouped left navigation with badges, header with week, cash, listeners and a Next week button (Alt+N). Component kit in `src/ui/components/kit.tsx` (Card, Stat, Meter, Modal with focus trap and Esc, Tabs, Slider). Charts with Recharts. Mobile and tablet: collapsible nav below 1024 px; browser tests run on a desktop, a Pixel 7 phone and an iPad (gen 7) viewport.
Screens are lazy-loaded (`React.lazy` in `Shell.tsx`); React and Recharts are separate chunks (`vite.config.ts`). Accessibility: automated axe WCAG 2 A/AA scans of all screens in both themes run in `tests/e2e/contrast.spec.ts`. Text on accent and danger fills uses `--on-accent` (black in dark theme, white in light) to keep 4.5:1 contrast.

Artwork: the v2 visual library and how it follows game state are described in `docs/VISUAL_ASSETS.md`.

## Screen map for the 2.0 interface (spec section 28)
Where each required view lives. "Quick" means it also shows in Quick mode.

| Required view | Where | Component |
|---|---|---|
| Equipment marketplace | Studio & gear | `components/assets.tsx` (buy, lease, condition) |
| Property listings | Studio & gear | `components/assets.tsx` |
| Guest recruitment dashboard | Guests (Quick: Guests tab) | `screens/Guests.tsx` (good fits, filters, odds) |
| Live bidding screens, contract negotiation | Guests, invitation dialog | `components/bidding.tsx`, `components/v2.tsx` (terms) |
| Global trending dashboard | News & trends | `components/newsroom.tsx` (buckets, world modes, sources) |
| Breaking news alerts | Under the header, every screen (In-depth) | `components/maps.tsx` `BreakingAlert` (says whether simulated or from a listed source) |
| Interactive relationship map | Guests (In-depth) | `components/maps.tsx` `RelationshipMap` (SVG; keyboard focusable people; a plain list beside it) |
| Competitor comparisons | Rankings | rankings table and `RivalIntelCard` (`components/bidding.tsx`) |
| Guest profiles | Guests | profile pane (persona, history, claims) |
| Studio visualisation | Studio & gear (Quick: Record) | `VisualArt` studio scene that shows owned gear |
| Financial dashboards | Finances | charts, ledger, commitments, investors |
| Career timeline | Career log | `components/maps.tsx` `CareerTimeline` |
| Social feed | Social media (pulse on Dashboard) | `components/social.tsx` (fictional feed only) |
| Booking calendar | Record (In-depth) | `components/maps.tsx` `BookingCalendar` (8 weeks; panels and the final interview marked) |
| Interactive interviews | Interview | question grid, panel controls, final-interview panel |
| Milestone celebrations | dialogs | stage-up celebration, week recap, end screen |

Accessibility rules the new views follow: no information by colour alone (the map shows the trust number and a text list; the calendar uses icons and words), every interactive SVG node is a focusable button with a label, scroll areas are focusable, and every screen passes the axe WCAG 2 A/AA scan in both themes on desktop, phone and tablet.
