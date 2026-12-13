# Social media (2.0 Phase 9)

Code: `src/engine/systems/socialMedia.ts`, UI `src/ui/components/social.tsx`, bot/autopilot chores `src/engine/sim/socialBot.ts`.

## Rules that never change
- **Every account is fictional.** Posts come from invented fans, critics, trolls, fan communities, fictional rival shows, fictional sponsor brands and fictional guests. Nothing is posted as, or attributed to, a real person, the Legend, the Legend's circle or any licensed guest (`mayPost`). The Legend's own show never posts. A test checks every post in two full careers.
- Posts are generated from what actually happened (episode metrics, unchallenged false claims, sensational headlines, crises, cancellations, rivals) on their own random stream, so feed text does not shift the rest of the simulation.
- The feed is simulated and says so on screen. No real platform is contacted.

## State (`GameState.social`, save v17)
followers, sentiment (−100..100), community (0..100), feed (max 30 posts), replies this week, clipped episodes, promoted bookings, poll, poll theme, last statement week.

## Player actions
| Action | Cost / limit | Effect |
|---|---|---|
| Reply to a post (thank, join in, clarify, apologize, ignore, accept/decline a DM) | 1 energy, 5 a week, once per post | Fans: community and mood. Fair critics: clarify or apologize helps accuracy/honesty and mood; arguing costs. Unfair critics and trolls: engaging buys followers but costs mood and professionalism; apologizing to them looks weak. Guests: thank or apologize improves the relationship; arguing hurts it. Rivals: a public debate brings followers and makes the rival more aggressive. Sponsors: clarify or apologize steadies sponsor reputation. |
| Post a clip of an episode from the last 3 weeks | 3 energy, once per episode | Views scale with audience, followers, viral/entertainment and clip-worthy moments; adds followers and a little audience. Controversial episodes can be shared out of context (a critic appears, mood drops). |
| Announce an upcoming guest | once per booking | Followers now, +6 viral when it airs. If they cancel, fans notice (mood −3). |
| Audience poll (2–4 topics) | every 4 weeks | Closes at the weekly update with the topic most of your listeners' segments care about. Covering it within 5 weeks lifts community and mood; ignoring it costs a little. |
| Correction | every 3 weeks; needs an episode with an unchallenged false claim | Accuracy, honesty, journalists, mood; softens a related active crisis. |
| Address the criticism | every 3 weeks; mood −15 or worse | Mood and transparency. |
| DM offers | meetup, collab, panel, research tip | Community/loyalty, followers/audience, industry reputation and fame, or research on upcoming guests. |

## Weekly
Followers drift toward a target set by audience, fame, community and mood. Followers who don't listen yet slowly become listeners (more when the mood is good). Mood relaxes toward what your public and listener reputation implies; an active crisis brings a pile-on. Ignored fair criticism and unanswered angry guests cost a little when the post expires. Mood nudges sponsor and public reputation. A sustained hostile mood (−60 or worse with 20k+ listeners) can open a crisis (at most once every 20 weeks).

## Booking
Ordinary guests notice: real buzz (mood 30+, 500+ followers) +3; a backlash (mood −30 or worse) −4. Never applies to the Legend or the circle.
