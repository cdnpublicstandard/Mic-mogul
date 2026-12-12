# Simulation engine
- Entry: `apply(state, action)` returns a new state (structuredClone + mutate); `applyMut` mutates in place for bots.
- RNG: mulberry32 in `rng.ts`; its state is `state.rngState`, so saving and loading keeps the random stream.
- Weekly order (`advanceWeekMut`): audience → finance → personal → bookings → endgame → competitors → world → personal history → crises → decisions → sponsor offers → fame/influence drift → stats → week++ → achievements → failure checks.
- IDs come from `state.flags.idSeq` (no random UUIDs) so runs are reproducible.
- Bots: `src/engine/sim/bot.ts` (7 strategies plus idle); `scripts/simulate.ts` runs batches and writes JSON reports. Career i always uses seed 1000+i, strategy i mod 7, difficulty (i div 7) mod 5, background (i div 35) mod 21, so shards (`scripts/sim-shards.sh`) merge into the same result as one long run.
- Speed: about 1 s per 20-year bot career; 10,000 careers take about 30 minutes on 4 cores.
