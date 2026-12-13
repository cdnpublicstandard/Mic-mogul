# Changelog

## 2.4.1 — 2026-12-13 (choose your final interview first)
- Quick Run now opens on "Who's your final interview?": all ten dream guests as big tiles. You must pick one before the run starts; the start screen shows your pick and ✏️ changes it.
- The daily challenge uses your pick too. The ten dream guests never appear as ordinary weekly bookings, so everyone still gets the same weekly guests on the daily. Daily challenge links carry the pick.

## 2.4.0 — 2026-12-13 (Quick Run: tension and reasons to come back)
Owner asked for all five "tension and return" ideas plus three more. Each is one tap or one card.
- **🎲 Bold question.** Most episodes offer one gamble: it lands (+5 and a guaranteed viral clip) or the interview ends on the spot. Fictional guests storm out; real people and the final guest just wrap it up politely.
- **🔥 Viral clip cards.** Every clip has a view count, shown as a phone-video style card in the interview, the recap and on the result screen (top clip).
- **🎁 Unlocks between runs.** Every finished run earns stars (1, plus hits, stories, clips, +5 for landing). Stars unlock cosmetic mics (shown on your host badge), studio looks (colour overlays) and host titles. Nothing changes the rules.
- **🏅 Score and personal best.** Each run has a score (interview points, audience size, a bonus for landing early). The start screen shows ⭐ stars, 🔥 daily streak and 🏅 best; beating it shows "NEW PERSONAL BEST!". Daily results remember their score.
- **⚡ One surprise per run** (week 3–9): mic dies, power cut, last-minute cancellation, and for fictional guests only: shows up tipsy, brings a camera crew, brings a barking dog. Two big choices, one safe and one risky.
- **🎯 Dream guest.** The final interview can be any of the ten ultimate guests (real people, or their fictional counterparts in fictional mode). Tap the dream-guest chip to choose; the daily rotates one for everyone. The top bar shows who you're aiming for. Challenge links carry the choice.
- **🎙️ Be the guest.** Every 3 weeks you can skip hosting and appear on another (fictional) show instead: their audience hears you; two spots also count toward the final's head start.
- **🛒 Gear.** Episodes earn money; buy a Pro mic (+10% new listeners), Guest headphones (+1 💛 at the start), Video camera (more clips), Soundproofing (fewer flops). To keep balance, the final now needs 12 points (was 11).
- Quick Run saves are now v3 (v2 runs upgrade: no gear, the Legend as final guest). Challenge links are rules 3.

## 2.3.1 — 2026-12-13 (Quick Run: fewer words, more pictures)
Owner feedback: Quick Run still felt busy and wordy. No rule or balance changes (engine untouched), only the screens:
- **Start:** title, "Land the Legend in 12 weeks", a five-icon path (🎟️ › 🎤 › 📈 › 📞 › 🏆) and one big "Start today's challenge" button. Daily/Random and Real/Fiction are two small toggles; host styles are big icon tiles. The real-people notice is one short line with the full wording a tap away.
- **Picking a guest:** big face with a tier badge (🌱 📈 ⭐ 🤝 🔁), name, stars, +listeners and one personality icon. Explanatory paragraphs replaced by a one-line icon key.
- **Interview:** points and trust hearts moved onto the studio picture; only the latest question and answer are shown, with a points badge; "You notice" cues are chips; questions are big icon tiles (the exact wording appears once you ask it).
- **Recap and result:** a big emoji, a big listener count and icon chips instead of tables and sentences; referrals and studio upgrades as cards; the challenge link is a tap-to-open link instead of printed text.

## 2.3.0 — 2026-12-13 (make Quick Run worth coming back to; hardening)
No new systems: this release makes the existing 10-minute Quick Run more entertaining and memorable, and fixes the save and safety findings of the independent v2.2.0 audit.

**Interviews with a shape.** Fictional guests now have one of ten personalities (Storyteller, Deadpan, Hype machine, First-timer nerves, Professor, Scrapper, Dreamer, Gossip, Mentor, Grinder) that colours their opening line and answers and tilts what they love and hate, plus one of sixteen held-back stories. Every episode has one topic. Good answers build trust (💛); a good answer can be 🔁 followed up, a flop can be 🩹 steadied, and a guest who trusts you lets something slip, so you can 🔓 ask about it for a big moment. Real people get no personality or invented story: only a neutral "passion" thread about a topic from their public work.

**Hints are observations, not answers.** "Read the room" is now "👀 You notice…": body language that usually points at the move that will land, sometimes at the runner-up, and sometimes a warning about what they dislike. Follow-ups and stories are never hinted. Host styles differ in how clear the cues are.

**Small guests are worth booking.** Guests are 🌱 Rising, 📈 Mid-size or ⭐ Star. Casual listeners drift away each week (5%), loyal fans stay and bring friends; rising guests build the most loyal fans. A hit with a smaller guest often gets you 🤝 introduced to a bigger name next week, who needs no listener minimum. Favourites 🔁 come back. A flop with a star costs more.

**A final that looks at your season.** The Legend's interview can open with your best episode (📼), and you start with a head start for a viral clip, a loyal audience and past guests who vouch for you. The bar is 11 points.

**The studio.** A studio scene sits above the action: the room grows through seven levels with your audience (spare bedroom to flagship studio, with an upgrade moment), the ON AIR light glows when you're recording, fictional guests have expressive faces that react to each answer (happy, laughing, thinking, annoyed, shocked, nervous), a reaction pops up, live-chat comments float by, clips flash and stories get confetti. New synthesised sounds (laugh, gasp, studio upgrade). 🔊 mute and ✨ reduce-motion switches are on every Quick Run screen; reduced motion also follows the system setting.

**Fair daily challenge and real challenge links.** One daily challenge worldwide, changing at 00:00 UTC, with the same guests and the same host style for everyone (the fictional-cast daily is its own challenge). Sharing now includes a link (`#qr=…`) that replays the exact season, daily or random; opening it shows "You've been challenged!". Numbers in shared text are signed properly (no more "+-"). Closing the share sheet no longer dumps the text on screen. Playing the daily on consecutive days shows a streak (missing a day has no penalty).

**Home page.** A one-line pitch ("You're an unknown podcast host. Can you land the biggest interview in the world?"), one clear Quick Run button, Career mode in a single card, and saves and imports folded away.

**Hardening (audit A02–A05, A07, A13).** Real people can no longer cancel "because of illness" or "after a family emergency": they only get neutral reasons, and a real ultimate-interview guest is marked as a real person. The engine reports a failure (and changes nothing) when you try to advance the week with an unfinished recording. Counter-offers are kept by the game and can be accepted once, that week, on their own terms (replayed or forged offers are refused; the Legend never comes through this route). Saves are validated much more strictly before and after migration. Storage-full and blocked-storage errors now say so, keep the previous save, and checkpoint after more decisions (bookings, purchases, sponsors) and when you quit. A damaged Quick Run save is refused with a message instead of crashing, and a warning shows if the browser isn't keeping Quick Run progress.

Save version 21 (stored counter-offers). Quick Run's own save format v2 (v1 runs upgrade, even mid-interview).

## 2.2.0 — 2026-12-13 (Quick Run: the 10-minute front door)
- **Quick Run** is now the first thing on the main menu. Twelve weeks, about 5–10 minutes: each week book one of three guests (a safe small name, a mid-size one, a big name that may need more listeners), then ask three questions by picking one of three moves (❤️ personal, 🔥 push back, 😂 have fun, 🌌 big picture, 🔍 details). A 👀 read-the-room hint before each question is right most of the time. Guests answer in their own words; fictional guests can drop a 💣 bombshell (fact-check it, or let it ride for a viral hit or a backlash). Real people never get bombshells and deflect contested pushes in character.
- Reach 500K listeners and the Legend's producer calls: five questions, 9 points to land him. Miss, and you can try again two weeks later.
- **Four hosting styles** (Comic, Heart, Nerd, Firebrand), each with a small edge.
- **Daily challenge:** the same guests, weeks and rolls for everyone on a date. Your first daily result is kept.
- **Result card and sharing:** grade (S–D by landing week), win–loss record, listeners, a week-by-week emoji row and your best moment. Share uses the phone's share sheet or copies text. The text never quotes a guest and says the interviews are simulated.
- A run in progress survives a reload ("Continue run"). Quick Run is separate from Career saves: Career mode, its saves and save version (20) are unchanged.

## 2.1.0 — 2026-12-13 (guests talk back; real people)
- **Guests answer in their own words.** Every interview turn now shows what the guest actually says, as a quoted reply, shaped by the kind of question, how it landed, the topic and their personality (open, guarded, provocative or always selling; funny, proud or prickly). The old one-line verdict stays underneath as narration. Solo episodes show your own line on air.
- **Read the room before your next question.** After each answer a 👀 read says how the guest took it and which tone would land next (personal, tougher, detail, lighter, big-picture, or a follow-up), and what to avoid. It is computed from the same numbers the next turn uses, so it is honest; hosts with low emotional intelligence get less detail. Solo episodes get a live-chat read.
- **Real people (owner decision).** New careers can mix 44 real, living public figures, from rising creators to household names, into the fictional cast, with Joe Rogan as the final guest on the original objective. They speak in their public on-air style; on political or contested questions they deflect in character. Scandals, false claims and private stories stay with fictional guests. An in-game notice says their lines are simulation, not real quotes. Choose "Fictional cast only" on the new-career screen to turn it off.
- **Real ultimate interviews.** With real people on, the ten final interviews are the people the owner picked: Beginner Mark Cuban, Gordon Ramsay, Neil deGrasse Tyson, Tony Hawk, Joe Rogan; Expert Bill Murray, Michael Jordan, Banksy (a voice only, never an identity), Jack Nicholson, Bob Dylan. Same requirements and rules as before; events and venues stay fictional; emblems, not faces. Fictional-cast careers keep the original characters.
- Simulation results are unchanged (replies and reads use their own seed stream; bots play fictional-only).
- Save version 20 (turns gained optional reply/read/speaker text; nothing to convert).

## 2.0.0 — 2026-12-13 (2.0 Phase 13: balance, testing and release documents)
- **A harder final interview.** The final guest has heard every question before, so good moves earn less; the bar is higher (satisfaction 75, quality 79 on Normal); a miss means a 39-week wait and a higher access bar next time. In bot runs about half of first attempts now miss (before: none).
- **Less runaway money.** A top tax bracket above $100,000 weekly profit, adviser and admin costs on cash above $1M, and side businesses earn less per listener past 500,000. In the 80-career run the top 10% of careers ended with $18.5M instead of $24.6M, and the richest with $52.9M instead of $160M.
- **Faster simulation.** Rival shows pick guests without rescanning every booking, so a 20-year bot career runs about 3× faster with identical results.
- 10,000-career balance report (`docs/BALANCE_REPORT.md`), save migration guide (`docs/SAVE_MIGRATIONS.md`), human playtest plan (`docs/PLAYTEST_PLAN.md`) and release readiness assessment (`docs/RELEASE_READINESS.md`).
- No save change (version 19).

## 2.0.0-alpha.15 — 2026-12-13 (2.0 Phase 12: interface pass)
- **Relationship map** on the Guests screen: you in the middle, the people you know around you, closer the more they trust you, with a gold ring for people close to the final guest. Works with mouse, keyboard and touch, with a plain list beside it.
- **Career timeline** at the top of the career log: first episode, stage-ups, ventures, best episode, milestones and crises.
- **Booking calendar** on the Record screen: the next eight weeks of guests, panels, the final interview and accepted events.
- **Breaking news alert** under the header when a hot story arrives this week, clearly marked as simulated or from a listed source (In-depth mode).
- Browser tests now also run on a tablet (iPad) viewport, including the full accessibility and contrast scan in both themes.
- No save change (version 19).

## 2.0.0-alpha.14 — 2026-12-13 (2.0 Phase 11: the road to the Legend)
- **A twelve-step road** to the final interview on the Objective screen, from being noticed to living with the consequences.
- **Pitch meeting.** Once you are eligible, a rival show also wants the interview. Lead with your audience, your interviews or your relationships; the strongest case wins the edge.
- **Prepare more.** Up to four preparation sessions for the final interview.
- **A final interview like no other.** Named segments, an opening built from your own career, a room that remembers who vouched for you, and one moment where the conversation turns to you with a question from your own record.
- **Consequences.** Winning (or missing) now changes your standing, your relationships and your rivals, and the end screen says what changed.
- Accessibility: the interview transcript can now be scrolled with the keyboard.
- Save version 19.

## 2.0.0-alpha.13 — 2026-12-13 (2.0 Phase 10: business empire, life, events, career stages)
- **Six career stages** (Unknown creator → Industry leader, 0 to 2M listeners). Each stage-up is celebrated once and opens new opportunities. Stages are never victory requirements.
- **Business ventures.** Seven ventures beyond the show (research department, video production, live events, publishing, ad sales, international studio, documentary unit). Each costs a buy-in and weekly running costs, needs business hours (or a producer) to stay healthy, can be expanded twice or sold, and has one lasting effect.
- **Late-game money.** Simulated tax on show profit (0% / 20% / 32%), living costs that creep up with wealth, outside investors (sell 10% or 20% of profit, buy them back later) and yearly refinancing. In the 80-career balance run the median end-of-career cash fell from $7.2M to $3.4M.
- **Life storylines.** Nine multi-step personal arcs (strain and reconciliation, health, classes, a friend's wedding, a family emergency, reinventing the show, mentoring) that remember your earlier choices.
- **Industry events.** Conferences, award nominations, charity fundraisers, two-guest panels and live debates, and exclusive offers from big (fictional) media companies, each offered as a decision and resolved weeks later.
- **Two-guest panels and live debates.** Address either guest, let them clash or moderate. Fair airtime and moderation are rewarded; ignoring a guest or letting a debate run wild costs credibility. Debates only ever feature fictional guests. From 10,000 listeners you can add a second guest to an ordinary booking.
- **Delegation and multi-week play.** In-depth players can hand routine episodes, social media, sponsor offers and team upkeep to staff, and simulate a month (1,000+ listeners) or a quarter (10,000+) at once. The run stops early when something needs you.
- Fixed: life storylines used a value (Infinity) that does not survive saving.
- Save version 18.

## 2.0.0-alpha.12 — 2026-12-13 (player accounts, switched off)
- Account sign-in (email or Google), cloud saves, achievement records and a one-time "add this device's saves to my account" offer, built against Supabase. **Off by default and on hold:** with no Supabase settings the game plays and saves locally exactly as before. See docs/ACCOUNTS.md.
- Fixed a flaky accessibility check on the social media screen (axe measured a button mid colour fade).

## 2.0.0-alpha.11 — 2026-12-12 (Career Expansion v3)
- **Two career levels, ten ultimate interviews.** New careers choose Beginner ($5,000 start) or Expert ($500 start) and one of five targets per level, each a fictional gameplay profile with its own emblem, three-part story, professional network, requirements (audience, relevant episodes, credibility, a key skill, referrals), preferred terms, dealbreakers, lead time and final-interview bar.
- The Objective screen shows the target's story so far, requirements, preferences once noticed and the final-interview bar. The Dashboard goal button shows the target's emblem.
- Older saves keep the classic Legend path and their difficulty.
- The supplied code patches did not apply to the current game, so the package was merged by hand. Real names from the package are kept out of the game and this repository.


## 2.0.0-alpha.10 — 2026-12-12 (2.0 Phase 9: social media and interview extras)
- **Social media.** A simulated feed of fictional fans, critics, trolls, fan communities, rival shows, sponsors and guests reacting to what you actually do. Reply, post clips, announce guests, run audience polls, post corrections or address criticism. Followers, online mood and your fan community feed back into listeners, sponsors, booking and crises. No post ever comes from or speaks for a real person.
- **Listener questions.** Once per recording, read out a question a (fictional) listener sent in.
- **Fact-check before release.** Pay for a check before publishing: claims you didn't test on air go out with an editor's note instead of a free pass.
- **No dominant interview move.** Fatigue now keeps growing each time you reuse a move, and an interview of nothing but soft questions turns into a puff piece. A varied interview beats any single move or soft pair (quality 68 vs 53 or less in a 200-interview check).
- Save version 17.

## 2.0.0-alpha.9 — 2026-12-12 (2.0 Phase 8: bidding wars and rival intelligence)
- **Bidding wars.** When a bigger show wants the same well-known guest, you compete for them over a week or two. Rivals raise their offers, add exclusives, travel or promotion, and sometimes give up. The guest's team asks for a better fee or better terms. You can raise, sweeten or withdraw. The guest decides on what *they* care about, so the biggest cheque doesn't automatically win and a smaller show can come out ahead.
- **Know your rivals.** A rival intelligence table on Rankings shows the shows closest to you: audience, revenue, cash, staff, studio, sponsors and approach. Better contacts give sharper estimates.
- **Rivals act like businesses.** They struggle, find investors, buy each other and try to hire your staff away (match the offer or let them go).
- Save version 16.

## 2.0.0-alpha.8 — 2026-12-12 (2.0 Phase 7: money, gear, property and perks)
- **Start with what your situation allows.** Starting cash now depends on difficulty ($15,000 Beginner down to $500 Legendary) and your background.
- **Gear wears out.** Buy new, buy used for 60%, or lease by the week. Everything wears; service it before it breaks. Only your best item of each kind counts fully, so stacking gear doesn't help. Each item says what it improves, and your studio shows ten attribute bars.
- **Property market.** Ten studios from your bedroom to a broadcast campus. Rent, lease or buy with a mortgage; sublet spare rooms; get your deposit back when you leave. Confirmations show the up-front cost, weekly cost and what you get back.
- **Services and perks.** Twelve weekly services from insurance to a VIP green room, each with one measurable effect. They help a little with famous guests and never with the Legend.
- **Money you've promised is held back.** Booked guest fees are reserved, so you can't spend the same money twice. New "Available cash and commitments" card on Finance.
- Save version 15 (older saves get gear condition, a studio matching their level, and no perks).

## 2.0.0-alpha.7 — 2026-12-12 (2.0 Phase 6: how guests decide, research database)
- **Guests weigh offers their own way.** Every reason a guest gives is about money, your audience, your reputation, relationships, the topics, values, risk or timing, and each fictional guest weighs these differently depending on their goal, negotiation style, ego and appetite for controversy. Their profile shows what they care about most and least once you know them.
- **Money is not everything.** Paying above a guest's asking fee helps only a little, so a lavish offer from a small show still gets a no. The Legend cannot be paid at all.
- **Research database (empty by design).** A validated format for real public figures where every fact must be sourced and licensed, sensitive and private topics are refused, and profiles become guests only with a license. The shipped database has 0 profiles rather than invented ones. Settings can check a research file without adding it to your career.
- No save change (weights come from existing guest data).

## 2.0.0-alpha.6 — 2026-12-12 (visual library v2)
- **Illustrated studio.** Your studio is drawn as a room for its level, and the gear you own appears in it (best piece per slot). Buy or sell gear and the room changes. "Inspect your studio" buttons filter the store by area; store rows show the gear.
- **Art across the game.** Illustrated portraits for fictional guests (real and licensed people, and the Legend, keep their initials), fictional sponsor logos, rival show marks in the rankings, achievement badges, news art for simulated stories, navigation icons, feud art, the Legend invitation and end-of-career art.
- **Big moments in the week recap.** Your first episode, listener milestones, reaching number one, a viral episode, a scoop, a walk-out, sponsors signing or leaving, hires, co-hosts, networks, tours, crises and the Legend saying yes each get an illustration when they really happen.
- Details and what was left out: `docs/VISUAL_ASSETS.md`.

## 2.0.0-alpha.5 — 2026-12-12 (2.0 Phase 5: the newsroom)
- **Newsroom.** A trending dashboard of stories (Breaking, Rising, Worldwide, Established, Declining, Oversaturated, Emerging, Underreported, Upcoming), each with the reason for its trend, region, sources, timestamps and clear labels for what is measured and what is a gameplay score. Follow stories, commission research, put staff on them, make one your next episode, cover it now or go on air with an emergency episode, and issue corrections. Speed pays, but running unverified stories risks a correction.
- **News to guests.** Each story has a brief: questions worth asking, the coverage window, business appeal, risks, rival shows on it, and fictional guests who could talk about the topic.
- **World modes.** Simulated (default, fully fictional and offline, evenly spread across world regions), Live (real headlines from a permitted free source, with attribution and links; GDELT, approved by the owner) and Historical (replay a dated snapshot file with no future information).
- Light theme: the amber warning colour is a little darker for contrast.
- Save version 14.

## 2.0.0-alpha.4 — 2026-12-12 (2.0 Phase 4: audience blocs and influence)
- **Audience blocs.** Seven fictional groups (Progressives, Conservatives, Libertarians, Populists, Centrists, Independent sceptics, Not into politics) each decide how they feel about your show from what you publish and how you treat guests. Partisan groups are exact mirror pairs; the others judge behaviour, never direction. Standing shifts how much each audience segment enjoys your show and how guests from each side answer invitations. New "Who likes your show" card on Reputation & politics, and on Home in Quick mode.
- **Influence campaigns.** Bank influence each week and spend it on up to two campaigns: back a candidate in the fictional election, champion a cause, run a charity fundraiser, promote a product, or investigate a fictional company (which may end in a scoop). Every campaign meets resistance, repeats get weaker, and none is needed to win.
- Save version 13.

## 2.0.0-alpha.3 — 2026-12-12 (2.0 Phase 3: booking market and rival shows)
- **Booking market.** Guests weigh competing offers from bigger shows, rival shows sign guests to exclusives, guests on promo tours get overexposed, and guests and agents pitch themselves to you (📨 Pitches on the Dashboard and Guests screens). Cancellations give reasons, and late ones offer last-minute stand-ins.
- **Rival shows as businesses.** Rivals of your size in your category become hostile over time, may call you out (🥊 fire back, offer a truce, or ignore it), or become allies who send listeners your way. Big rivals announce major releases on hot topics, and publishing on the same topic that week competes for attention. Rankings show rivals and allies.
- Save version 12.

## 2.0.0-alpha.2 — 2026-12-12 (2.0 Phase 2: guests and conversations)
- **Guest personalities.** Every fictional guest now has a personality, a goal, a media strategy, a negotiation style, a career and public claims. Their profile shows what you have learned about them.
- **Guests have lives.** Fame rises and falls, awards, new projects, fictional controversies (which reflect on shows that championed them), career changes, runs for office, feuds and reconciliations, time away, retirement, and guests starting rival podcasts. Away and retired guests cannot be booked. Guests you hosted early remember it once they are famous.
- **Conversational interviews.** Guests make claims that may be true, exaggerated or false. Ask for evidence, challenge it, confront them with the record (if your research found it), or let it pass, with real consequences for accuracy, fairness, journalists and possible misinformation crises. Good answers open threads worth chasing. Personality changes how each question lands. Returning guests remember last time.
- Save version 11 (older careers' guests get personalities on load).

## 2.0.0-alpha.1 — 2026-12-12 (2.0 Phase 1: audit fixes and a living world)
- **Audit** of v1.2.0 with baseline results and a roadmap: `docs/AUDIT_2.0.md`. Rollback tag `v1.2.0`.
- **Trending topics now matter.** Topics are Breaking, Hot, Steady, Oversaturated or Cold. Heat changes listener appeal, reach, virality, crowding by rivals, guest demand and fees, sponsor odds, pay and mix, and rival growth. Badges on topic pickers, booking cards and the News screen.
- **Interview framing.** Your political identity now follows what you do: neutral interviewing, challenging, endorsing (👍 Agree), investigating, or promoting (📣 Promote). The same guest handled differently sends different signals and changes independence, fairness and accuracy differently. A live "How it reads" panel shows the framing.
- **Guest contracts.** Accepted bookings carry terms: off-limits topics, length, edit rights (no cuts / edit approval), embargo and deadline, a plug for their project, exclusivity, location and fee. You can offer edit approval, travel, or ask for an exclusive. Breaking terms (raising a banned topic, overrunning, cutting, sensational packaging, early or late release, no plug) hurts the guest relationship, their agent and friends, your reliability and industry standing, and can lead to a lawsuit. Embargoed recordings are held; hold up to three recordings for later. Quick mode and bots follow the terms automatically.
- **Living world.** An economy cycle that drives the ad market and sponsors, a fictional election every four years whose candidates are guests (and whose race your interviews can move), and 17 connected multi-stage storylines that heat topics, change guests' careers and fame, move rivals, and sometimes end differently depending on your coverage. News screen shows the economy, the race and the stories in motion.
- Save version 10 (older saves get a fresh living world; old bookings keep no terms).

## 1.2.0 — 2026-12-12 (more visual, Quick mode)
- **Play styles.** A new career starts by picking ⚡ Quick or 🧠 In-depth (switch any time in Settings). Quick has a one-minute setup (name, show, background, interests, challenge), five tabs (Home, Guests, Record, Episodes, The Legend), one-tap invites with topics and fee picked for you and a likely/maybe/long-shot badge from the visible factors, one-tap solo and hot-topic episodes, "Finish it for me" during interviews (not the Legend interview, which you always host), and one-tap publishing with recommended packaging. A deterministic autopilot (`systems/autopilot.ts`) runs the weekly plan, training, day job, memberships, crises, lawsuits, news tips, sponsors (at most four, low trust cost), staff, merch, gear, studio, debt and marketing, and the week recap lists what it did. Save version 9 (older saves load as In-depth).
- **More visual, fewer words** in both styles: icon tiles with 4-week trends, ring gauges for wellbeing, the live interview read and the Legend goal, question cards with icons, reaction faces on answers, guest cards with portraits, fame stars and odds, episode cards with quality stars, a picture-based recap (deltas, episode covers, money bars, team actions, key events with "show everything"), icon backgrounds in setup, and a visual Legend road.
- **Bug fix (economy):** sponsor renewals raised pay 10% every time without a ceiling, so long careers compounded into billions of dollars. Renewals are now capped at the best fresh offer for the current audience. Bot win rate over 4,410 careers is unchanged (49.3%).

## 1.1.1 — 2026-12-12 (bug sweep)
- Number boxes (age, loan amount, guest fee) can be cleared and retyped; they only clamp when you leave the field.
- New careers start with a weekly plan that fits the hour budget and keeps energy rising (the old default drained energy to zero within about five weeks for anyone with a day job, and was over the hour budget on most difficulties). The planner now shows energy per week. Bots keep the old starting plan so batch results are unchanged.
- Phones: cash, listeners, energy and episodes now show under the top bar; tapping outside the menu closes it.
- "Next week" with an unfinished recording takes you to it with an explanation instead of silently doing nothing.

## 1.1.0 — 2026-12-12 (Phase 11: polish)
- Fair starting backgrounds: batch runner no longer ties each background to one strategy; seven backgrounds retuned, all 21 now win 44–54% for bots.
- Playable from a single private link: relative asset paths, in-memory save fallback when browser storage is blocked, copy/paste save codes on the main menu and Saves screen.
- First-week guide: a 9-step coach (goal, planner, booking, solo episode, interviewing, publishing, money, end of week, first guest) that ticks off from real play; skip or restore it any time.
- Art and sound: seeded guest portraits (licensed real people get initials only), show and episode cover art, a studio room that fills with the gear you buy, short synthesised sound effects with an on/off setting. All original.
- Livelier interviews: ~90 reaction lines by question type and outcome, persona asides for 23 guest types, invented pull quotes on viral moments, hot and cold streak notes, guest faces that react, and an episode highlight shown in the episode list and as Moment of the week. Text only; simulation results unchanged. Save version 8.

## 1.0.0 — 2026-12-12
- Phase 10: 10,000-career balancing (48.6% wins; 86/69/45/27/17% by difficulty; no lean bias), difficulty and background retuning, sharded batch runner and merge script, release docs (README, TESTING, DEPLOYMENT).

## 0.9.0 — 2026-12-12
- Phase 9: lazy-loaded screens and vendor chunks, colour-contrast fixes (WCAG AA in both themes), focusable scroll regions, 4x faster simulation with identical results.

## 0.8.0 — 2026-12-12
- Phase 8: road to the Legend (noticed, optional guest spot on the Legend's show), legacy mode after victory with 8 legacy goals, retire, legacy score. Save version 7.

## 0.7.0 — 2026-12-12
- Phase 7: custom guest packs (local JSON), licensed-data registry (empty), protected-person rules for the Legend and real people. Save version 6.

## 0.6.0 — 2026-12-12
- Phase 6: 203 career events, ad market cycle, rival booking poaching, copycat shows, single cash ledger for every operating cash movement, paired political-symmetry script.

## 0.5.0 — 2026-12-12
- Phase 5: Company screen with staff, co-host, cross-promotion, networks, merch and tours. Weekly production-quality update. Access threshold 74; legendary offset +11. Save version 5.

## 0.4.0 — 2026-12-12
- Phase 4: fictional outlets, crisis phases, episode-driven scandals, corrections, lawsuits, sponsor ultimatums. Save version 4.

## 0.3.0 — 2026-12-12
- Phase 3: interview prep packs, hidden-story revelations, call backs, clip moments, room reading. Harder difficulties' access offsets raised to +7/+10/+13. Save version 3.

## 0.2.0 — 2026-12-11
- Phase 2: guest feuds and alliances, right of reply, endorsements and criticism, stance moments, viewpoint diversity, whiplash. Save version 2.

## 0.1.0 — 2026-12-11
- First playable build: deterministic simulation engine, 22-screen UI, save/load, fictional content set, endgame with the fictional Legend stand-in, unit + browser tests, batch balance runner.
- Balance pass: logistic competitor growth, long-tail ranking, access gates (score 72 + difficulty offset, 250k listeners), difficulty access offsets.
