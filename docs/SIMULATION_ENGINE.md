# Simulation engine
- Entry: `apply(state, action)` returns a new state (structuredClone + mutate); `applyMut` mutates in place for bots.
- RNG: mulberry32 in `rng.ts`; its state is `state.rngState`, so saving and loading keeps the random stream.
- Weekly order (`advanceWeekMut`): audience → finance → personal → bookings → endgame → competitors → world → personal history → crises → decisions → sponsor offers → fame/influence drift → stats → week++ → achievements → failure checks.
- IDs come from `state.flags.idSeq` (no random UUIDs) so runs are reproducible.
- Bots: `src/engine/sim/bot.ts` (8 strategies); `scripts/simulate.ts` runs batches and writes JSON reports.
