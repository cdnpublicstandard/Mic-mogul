// Guided first-week tour. Pure: reads game state and the screens the player has visited.
// It never changes the game; it only points at screens.
import type { GameState } from '../engine/types'
import type { Screen } from '../store/game'
import { HOURS_PER_EPISODE } from '../engine/config'
import { legendDisplay } from '../engine/licensing'

export interface CoachStep {
  id: string
  title: string
  body: string
  screen: Screen
  action: string
  done: boolean
}

export function coachSteps(g: GameState, visited: readonly Screen[]): CoachStep[] {
  const seen = (s: Screen) => visited.includes(s)
  const legend = legendDisplay(g.config.realPersonContent)
  const published = g.episodes.length > 0
  const guestEpisode = g.episodes.some((e) => e.guestId)
  const recording = !!g.activeInterview
  const weekPlayed = g.finance.weeklyLedger.length > 0
  const quick = g.config.playStyle === 'quick'
  const steps: CoachStep[] = [
    {
      id: 'goal', title: 'Know the goal', screen: 'objective', action: `Open ${legend.name}`,
      body: `You win the career by recording and publishing a great interview with ${legend.name}. Everything you do builds the reach, reputation and contacts to get that booking.`,
      done: seen('objective'),
    },
    {
      id: 'plan', title: 'Plan your hours', screen: 'planner', action: 'Open the planner',
      body: `Split your week between recording, prep, promotion and rest. Each episode needs ${HOURS_PER_EPISODE} recording hours. Too little rest drains energy and leads to burnout.`,
      done: seen('planner'),
    },
    {
      id: 'book', title: 'Invite your first guest', screen: 'guests', action: 'Browse guests',
      body: 'Pick someone near your level: low fame, or a contact you already know. Guests record at least a week out, so choose “In 1 week”. The invite panel shows your odds and the reasons behind them.',
      done: g.bookings.length > 0 || guestEpisode,
    },
    {
      id: 'solo', title: 'Record a solo episode', screen: 'studio', action: 'Go to Record',
      body: 'While your guest’s week comes round, record a solo episode on one to three topics. Topics marked 🔥 are trending and draw more listeners.',
      done: published || recording,
    },
    {
      id: 'talk', title: 'Run the conversation', screen: recording ? 'interview' : 'studio', action: recording ? 'Back to the recording' : 'Go to Record',
      body: 'Choose a suggested question or write your own. Follow up after a strong answer, let people talk when they are comfortable, and watch the live read. Finish every segment for the best episode.',
      done: published || !!g.activeInterview?.ended,
    },
    {
      id: 'publish', title: 'Edit and publish', screen: recording ? 'publish' : 'studio', action: 'Edit & publish',
      body: 'Pick the edit, the headline style and how many clips to cut. Sensational headlines spread further but cost trust. Nothing reaches listeners until you publish.',
      done: published,
    },
    {
      id: 'money', title: 'Check your money', screen: 'finance', action: 'Open finances',
      body: 'Finances shows what comes in (day job, ads, sponsors) and what goes out every week. Ten weeks in a row of being unable to pay ends the career, so watch the trend line.',
      done: seen('finance'),
    },
    {
      id: 'week', title: 'Finish the week', screen: 'dashboard', action: 'Show the dashboard',
      body: 'Press “Next week ▶” at the top. The recap explains why your listeners and cash changed.',
      done: weekPlayed,
    },
    {
      id: 'guest', title: 'Interview your guest', screen: 'studio', action: 'Go to Record',
      body: 'When the booked week arrives your guest appears under Record. Spend energy on prep packs first, then ask about the topics they care about. A happy guest becomes a contact who refers others.',
      done: guestEpisode,
    },
  ]
  if (!quick) return steps
  // Quick mode: the team plans hours and runs the money, and invites/publishing are one tap
  const QUICK_TEXT: Record<string, string> = {
    book: 'Tap Invite on a guest card. 🟢 means they will probably say yes. Guests come on a week or two later.',
    solo: 'While you wait for your guest, tap “Solo episode” to record on your favourite topics.',
    talk: 'Tap a question card. Watch the faces: 😀 means it landed. Short on time? “Finish it for me” lets your producer wrap up.',
    publish: 'Tap “Publish episode”. Your team picks a good edit, headline and clips.',
    week: 'Press “Next week ▶”. Your team handles your schedule, money and sponsors; the recap shows what changed.',
    guest: 'When the booked week arrives your guest appears under Record. Ask about the topics they care about.',
  }
  return steps.filter((s) => s.id !== 'plan' && s.id !== 'money').map((s) => (QUICK_TEXT[s.id] ? { ...s, body: QUICK_TEXT[s.id] } : s))
}

/** Older or advanced saves skip the tour unless the player asks for it. */
export const coachDefaultHidden = (g: GameState) => g.episodes.length >= 3 || g.week > 12
