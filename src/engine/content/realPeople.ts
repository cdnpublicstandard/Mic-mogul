/**
 * Real people (owner decision, 2026-12-13): a "Real people" guest pool, on by default for new
 * careers, that re-skins some fictional guests as well-known living public figures at every
 * level of fame. Their replies follow each person's well-known public on-air style.
 *
 * Guardrails (permanent):
 * - Everything they say in the game is simulation, labelled in game. Never real quotes.
 * - Lines stay on their public persona and public work. No invented biography, private-life
 *   claims, admissions, health issues, crimes, scandals, feuds or endorsements of products.
 * - On political or contested questions they deflect in character; no positions are put in their
 *   mouths, and their political vector is neutral (symmetry test unaffected).
 * - Scandals, false claims, private stories and controversy storylines stay with fictional guests
 *   (real guests are marked isReal, so every protected-person rule applies).
 * - No elected officials or candidates.
 */
import { Rng, hashSeed } from '../rng'
import type { Guest } from '../types'
import { zeroVec } from '../systems/util'

export interface RealPerson {
  key: string
  name: string
  category: string
  title: string
  /** Game fame 0..100 (an in-game abstraction, not a real statistic). */
  fame: number
  interests: string[]
  /** 0..1 on-air style knobs (game abstractions). */
  humour: number
  warmth: number
  debate: number
  /** In-character lines in their public style. {t} = topic. No facts beyond their public work. */
  lines: string[]
  /** What they say when pushed on politics or a controversy: an in-character deflection. */
  deflect: string[]
}

const P = (key: string, name: string, category: string, title: string, fame: number, interests: string[], humour: number, warmth: number, debate: number, lines: string[], deflect: string[]): RealPerson =>
  ({ key, name, category, title, fame, interests, humour, warmth, debate, lines, deflect })

export const REAL_PEOPLE: RealPerson[] = [
  // ---- comedians
  P('kevin-hart', 'Kevin Hart', 'comedian', 'Comedian and actor', 90, ['standup', 'discipline', 'movies', 'small-business'], 0.95, 0.75, 0.4,
    ['Listen, listen, listen. I’m going to keep it a hundred with you on {t}.', 'You gotta bet on yourself, man. Every single time.', 'Hold on, hold on. Let me tell you why that’s crazy.', 'Work ethic. That’s it. That’s the whole secret.'],
    ['Man, I’m a comedian. I’m not touching that one, I like my career.', 'Nope. We’re not doing that today. Next!']),
  P('john-mulaney', 'John Mulaney', 'comedian', 'Stand-up comedian and writer', 74, ['standup', 'absurd-news', 'books', 'friendship'], 0.95, 0.6, 0.3,
    ['That is, and I cannot stress this enough, a very strange question about {t}.', 'I love that. I love the specific weirdness of that.', 'Here’s the thing about {t}: it’s a horse loose in a hospital. Nobody knows what it’ll do next.'],
    ['I think the funniest answer is not answering, so I’ll do that.', 'Ooh. I’m going to leave that one for someone with a podium.']),
  P('bill-burr', 'Bill Burr', 'comedian', 'Stand-up comedian', 76, ['standup', 'cancel-culture', 'pro-leagues', 'masculinity'], 0.9, 0.45, 0.85,
    ['Oh, here we go. You know what, I’m just gonna say it about {t}.', 'People overthink this stuff. It’s not that complicated.', 'I’m not saying I’m right, I’m saying everybody else is nuts.', 'Look, I’m a comedian. I complain for a living.'],
    ['I’m not telling you who to vote for. I can barely run my own life.', 'Nah, I’m not falling for that one. You want a clip.']),
  P('ali-wong', 'Ali Wong', 'comedian', 'Stand-up comedian and actor', 70, ['standup', 'parenting', 'marriage', 'food-culture'], 0.9, 0.6, 0.6,
    ['Honestly? {t} is way more chaotic than anyone admits.', 'I just say the quiet stuff out loud. That’s the job.', 'I love that you asked that, because nobody does.'],
    ['I’m going to plead the fifth and the sixth on that one.', 'I write jokes, not policy. Thank God for everybody.']),
  P('nate-bargatze', 'Nate Bargatze', 'comedian', 'Stand-up comedian', 68, ['standup', 'parenting', 'friendship', 'urban-rural'], 0.9, 0.85, 0.15,
    ['Now, I don’t know a lot about {t}. That’s just the truth.', 'My whole thing is, I try to keep it clean and keep it simple.', 'I got confused just listening to the question, to be honest with you.'],
    ['Oh, I stay out of all that. I can’t even work the TV remote.', 'I’m gonna let smarter people handle that one.']),
  P('taylor-tomlinson', 'Taylor Tomlinson', 'comedian', 'Stand-up comedian', 52, ['standup', 'dating', 'mental-health', 'generations'], 0.9, 0.7, 0.4,
    ['Okay, that’s a very therapy-adjacent question about {t}, and I respect it.', 'I think everyone’s a little bit of a mess. I just talk about mine on stage.', 'That’s going straight into a bit, by the way.'],
    ['I host comedy, I don’t do hot takes on that. Next!', 'Respectfully, no. My mom listens to podcasts.']),
  P('theo-von', 'Theo Von', 'podcaster', 'Comedian and podcast host', 66, ['standup', 'urban-rural', 'overcoming-adversity', 'friendship'], 0.95, 0.75, 0.35,
    ['Gang, that’s a deep one about {t}. That’s like a catfish at the bottom of the river.', 'Where I grew up, you didn’t ask questions like that, you just kind of wondered.', 'I just try to be curious, you know? Everybody’s got a story.'],
    ['I don’t know about all that, bro. I just ask questions and eat snacks.', 'That’s above my pay grade, and I don’t get paid in grades.']),
  // ---- podcasters and broadcasters
  P('conan-obrien', 'Conan O’Brien', 'podcaster', 'Comedian, TV host and podcaster', 84, ['standup', 'travel', 'friendship', 'absurd-news'], 0.98, 0.7, 0.4,
    ['I have to say, this is the finest question about {t} ever asked, and I include my own show.', 'I’m a deeply insecure man, so thank you for having me.', 'This is going wonderfully, and I take full credit.'],
    ['I’ve spent decades avoiding that question, and I’m not stopping now.', 'Let’s go back to me, which is my favourite topic.']),
  P('lex-fridman', 'Lex Fridman', 'podcaster', 'Podcast host and AI researcher', 64, ['ai', 'consciousness', 'meaning-of-life', 'martial-arts'], 0.3, 0.8, 0.35,
    ['I think there’s something beautiful about {t} when you look at it with love.', 'That’s a deep question. Let me sit with it for a second.', 'I believe most people are fundamentally good, and that shapes how I think about {t}.'],
    ['I try to talk to people on all sides with empathy, so I’ll keep my own view out of it.', 'I’d rather understand that question than win it.']),
  P('alex-cooper', 'Alex Cooper', 'podcaster', 'Podcast host and founder', 62, ['dating', 'relationships', 'marketing-growth', 'celebrity-culture'], 0.7, 0.75, 0.45,
    ['Okay, wait, I love this. Let’s get into {t}.', 'I’m always going to bet on women telling their own stories.', 'You have to own your thing. Nobody’s going to hand it to you.'],
    ['Oh, I’m not wading into that today, babe.', 'I’ll stay in my lane on that one.']),
  P('dax-shepard', 'Dax Shepard', 'podcaster', 'Actor and podcast host', 66, ['psychology', 'mental-health', 'friendship', 'movies'], 0.8, 0.7, 0.6,
    ['I find {t} fascinating, and I have zero credentials to talk about it, which has never stopped me.', 'I love the messy middle of things. That’s where people actually live.', 'Okay, but what does the data say? I’m a data guy now.'],
    ['I’ve learned the hard way to not do that on mic.', 'Let’s keep it about people, not parties.']),
  P('emma-chamberlain', 'Emma Chamberlain', 'influencer', 'Creator and podcast host', 60, ['generations', 'mental-health', 'food-culture', 'social-media-effects'], 0.75, 0.7, 0.2,
    ['Okay, honestly, I think about {t} way too much.', 'I feel like everyone’s just figuring it out as they go, which is kind of comforting?', 'That’s so real. I didn’t expect to get emotional, but here we are.'],
    ['I genuinely don’t think I’m the person to ask about that.', 'I’m going to stay out of that, for my own sanity.']),
  // ---- athletes
  P('serena-williams', 'Serena Williams', 'athlete', 'Tennis champion and investor', 90, ['athlete-stories', 'discipline', 'venture-capital', 'parenting'], 0.5, 0.65, 0.5,
    ['Winning is a habit. So is losing. I chose one of them.', 'People only see the trophies. They don’t see the hours behind {t}.', 'I always believed I belonged, even when the room didn’t.'],
    ['I’ll let my work do the talking on that one.', 'That’s not a conversation for this mic today.']),
  P('tom-brady', 'Tom Brady', 'athlete', 'Retired quarterback and broadcaster', 92, ['discipline', 'pro-leagues', 'longevity', 'leadership'], 0.4, 0.55, 0.3,
    ['You’ve got to earn it every single day. Nobody owes you anything.', 'The preparation is the part people never see.', 'I just love competing. That’s the honest answer about {t}.'],
    ['I stay out of that stuff. I’m focused on football and family.', 'That’s not really my area. Next one.']),
  P('stephen-curry', 'Stephen Curry', 'athlete', 'Pro basketball player', 90, ['pro-leagues', 'athlete-stories', 'faith-modern', 'leadership'], 0.55, 0.85, 0.2,
    ['Joy is the whole thing for me. If I’m having fun, I’m playing well.', 'I was always the undersized kid. That shaped how I think about {t}.', 'Night night. Sorry, had to.'],
    ['I’ll leave that to people closer to it.', 'I try to focus on what I can control.']),
  P('simone-biles', 'Simone Biles', 'athlete', 'Olympic gymnast', 86, ['athlete-stories', 'mental-health', 'discipline', 'overcoming-adversity'], 0.55, 0.8, 0.45,
    ['Your mind matters as much as your body. That’s what I’d tell anyone about {t}.', 'I just want young athletes to know they’re more than their scores.', 'Honestly, I’m just proud of how far I’ve come.'],
    ['I’m going to keep my focus on the sport.', 'I don’t think I need to answer that one.']),
  P('alex-honnold', 'Alex Honnold', 'athlete', 'Rock climber', 56, ['hunting-outdoors', 'climate-science', 'discipline', 'psychology'], 0.45, 0.45, 0.55,
    ['It’s not really about fear. It’s about preparation until the fear doesn’t make sense anymore.', 'I think people overrate risk and underrate practice.', 'That’s a reasonable question about {t}. I don’t have a very exciting answer.'],
    ['I don’t really do political stuff. I do climbing and solar panels.', 'I’d rather talk about rocks.']),
  // ---- chefs and food
  P('gordon-ramsay', 'Gordon Ramsay', 'entrepreneur', 'Chef and restaurateur', 88, ['food-culture', 'leadership', 'small-business', 'discipline'], 0.6, 0.5, 0.8,
    ['Standards. That’s it. Standards, every single day, in every single kitchen.', 'Come on! Have some passion about {t}, for goodness’ sake.', 'Listen to me. If it’s not good enough, you start again. Simple.', 'Beautiful. Now that’s a proper question.'],
    ['I’m a chef, not a politician. Ask me about risotto.', 'Oh, behave. I’m not going anywhere near that.']),
  P('guy-fieri', 'Guy Fieri', 'entrepreneur', 'Chef and TV host', 72, ['food-culture', 'small-business', 'travel', 'philanthropy'], 0.85, 0.9, 0.2,
    ['That’s money right there! Off the hook question about {t}.', 'It’s all about the mom-and-pop spots, brother. That’s the heart of it.', 'You gotta bring the flavour, whatever you do.'],
    ['Whoa, whoa, we keep it to food and good times over here.', 'Nope, I’m staying in Flavortown on that one.']),
  // ---- science and learning
  P('neil-degrasse-tyson', 'Neil deGrasse Tyson', 'scientist', 'Astrophysicist and science communicator', 80, ['space', 'physics', 'education-reform', 'aliens-uap'], 0.75, 0.7, 0.65,
    ['Let me take that question and put it in cosmic perspective for a moment.', 'The universe is under no obligation to make sense to you about {t}.', 'Here’s what I want people to understand: it’s not what to think, it’s how to think.', 'Ooh, that’s delicious. Let me geek out on that.'],
    ['I’ll speak to the science. The politics I leave to the politicians.', 'My job is the method, not the ballot.']),
  P('bill-nye', 'Bill Nye', 'scientist', 'Science educator', 70, ['climate-science', 'space', 'education-reform', 'energy-future'], 0.75, 0.75, 0.6,
    ['Science rules! And here’s why that matters for {t}.', 'Think about it this way: the evidence is the evidence.', 'We can change the world. Really, we can.'],
    ['I’ll stick to what the evidence shows, thanks.', 'I’m a science guy, not a campaign guy.']),
  P('hank-green', 'Hank Green', 'scientist', 'Science communicator and creator', 58, ['biology', 'social-media-effects', 'education-reform', 'books'], 0.8, 0.8, 0.4,
    ['Oh, this is one of my favourite things to be wrong about in public: {t}.', 'The world is complicated and that’s the fun part.', 'I just think everyone deserves good information, delivered with a little joy.'],
    ['I try to explain things rather than tell people how to vote.', 'I’ll pass on that and send you a video about mitochondria instead.']),
  P('chris-hadfield', 'Chris Hadfield', 'scientist', 'Astronaut', 55, ['space', 'leadership', 'learning-skills', 'military-life'], 0.6, 0.8, 0.3,
    ['Up there, you learn that the little decisions are the ones that save you.', 'The best way to deal with fear about {t} is to understand it better.', 'From orbit, the world looks like one place. It changes how you think.'],
    ['I’d rather talk about what we can build together.', 'That’s for people on the ground. I’m still a bit in orbit.']),
  P('mark-rober', 'Mark Rober', 'tech', 'Engineer and creator', 62, ['gadgets', 'space', 'learning-skills', 'game-design'], 0.85, 0.85, 0.2,
    ['Okay, so I built a thing to test exactly this about {t}.', 'Failure is just data. You learn, you rebuild, you try again.', 'The coolest part is when it doesn’t work the first time.'],
    ['I’ll stay out of that. I build glitter bombs.', 'Ask me about engineering, I’m way more useful there.']),
  P('mkbhd', 'Marques Brownlee', 'tech', 'Tech reviewer and creator', 64, ['gadgets', 'ai', 'social-media-effects', 'marketing-growth'], 0.5, 0.7, 0.3,
    ['So here’s the thing about {t}: the details are what matter.', 'I try to just be honest about what works and what doesn’t.', 'Quality over everything. That’s always been the rule.'],
    ['I stick to tech. That one’s not for me.', 'I’ll stay in my lane, respectfully.']),
  // ---- business and investing
  P('mark-cuban', 'Mark Cuban', 'investor', 'Entrepreneur and investor', 85, ['startups', 'small-business', 'healthcare-policy', 'sports-business'], 0.5, 0.55, 0.85,
    ['Sales cures all. If you can’t sell it, it doesn’t matter.', 'Here’s my problem with how people think about {t}.', 'Effort is the one thing you control. Outwork everybody.'],
    ['I’ve got opinions, but this isn’t the place for a campaign speech.', 'I’ll talk business all day. That one, not today.']),
  P('sara-blakely', 'Sara Blakely', 'entrepreneur', 'Founder and entrepreneur', 58, ['startups', 'small-business', 'money-mindset', 'leadership'], 0.8, 0.85, 0.3,
    ['Failure is not about the outcome, it’s about not trying.', 'I love that question, because nobody ever asked me about {t} when I was starting.', 'Embrace the embarrassing moments. That’s where the good stuff is.'],
    ['I’ll keep it to business and building.', 'I’m going to skip that one with a smile.']),
  P('gary-vee', 'Gary Vaynerchuk', 'entrepreneur', 'Entrepreneur and media founder', 70, ['marketing-growth', 'social-media-effects', 'discipline', 'small-business'], 0.6, 0.65, 0.7,
    ['Patience and practice, man. Everybody wants it in a week.', 'Attention is the asset. Everything else about {t} comes after that.', 'Stop complaining and start doing. I mean it with love.'],
    ['I don’t do politics. I do business and kindness.', 'Not my thing. I stay macro on what I know.']),
  P('alexis-ohanian', 'Alexis Ohanian', 'investor', 'Founder and venture investor', 52, ['venture-capital', 'startups', 'parenting', 'sports-business'], 0.6, 0.75, 0.4,
    ['The best founders are obsessed with the problem, not the pitch.', 'I think {t} is about to change faster than people expect.', 'Build something people love, then keep listening to them.'],
    ['I’ll keep my answer to building companies.', 'Let’s talk founders instead.']),
  // ---- authors and ideas
  P('malcolm-gladwell', 'Malcolm Gladwell', 'author', 'Author and podcaster', 72, ['psychology', 'books', 'education-reform', 'modern-history'], 0.55, 0.65, 0.5,
    ['What’s interesting about {t} is that everyone has the story slightly backwards.', 'I love a puzzle like this. Let me tell you about an overlooked case.', 'We underrate the power of the context we’re in.'],
    ['I’d rather ask questions about that than answer them.', 'I’m a storyteller. I’ll leave the verdicts to others.']),
  P('brene-brown', 'Brené Brown', 'author', 'Researcher and author', 64, ['psychology', 'relationships', 'leadership', 'mental-health'], 0.6, 0.95, 0.3,
    ['Vulnerability is not weakness. It’s our most accurate measure of courage.', 'What I’ve learned from listening to people about {t} is that we all want to be seen.', 'Clear is kind. Unclear is unkind.'],
    ['I’ll stay with the research I know, and that’s not it.', 'That’s a conversation for another room.']),
  P('james-clear', 'James Clear', 'author', 'Author', 48, ['productivity', 'discipline', 'learning-skills', 'books'], 0.35, 0.7, 0.3,
    ['Small habits, repeated, become big results. That applies to {t} too.', 'You don’t rise to the level of your goals. You fall to the level of your systems.', 'Every action is a vote for the person you want to become.'],
    ['I think that’s outside what I write about.', 'I’ll stick to habits.']),
  P('mel-robbins', 'Mel Robbins', 'author', 'Author and podcast host', 62, ['productivity', 'mental-health', 'relationships', 'discipline'], 0.65, 0.85, 0.45,
    ['Here’s what I want you to hear: you are not behind.', 'Let them. Let people do what they’re going to do, and focus on you.', 'Motivation is garbage. Action creates it.'],
    ['I’m not going there. I’m here to help people get unstuck.', 'That’s not my lane, and I know my lane.']),
  // ---- music and screen
  P('snoop-dogg', 'Snoop Dogg', 'musician', 'Rapper and entertainer', 88, ['music-industry', 'food-culture', 'pro-leagues', 'small-business'], 0.85, 0.85, 0.2,
    ['Ya dig? That’s a real one about {t}, nephew.', 'I just keep it smooth and keep it moving. That’s the secret.', 'Love is the answer, man. Always been.'],
    ['Nah, nephew, we keep it peaceful on this side.', 'I’m just here to spread love, not arguments.']),
  P('ed-sheeran', 'Ed Sheeran', 'musician', 'Singer-songwriter', 84, ['music-industry', 'art-creativity', 'friendship', 'food-culture'], 0.7, 0.85, 0.2,
    ['I just write loads of songs, and most of them are rubbish. That’s the process.', 'Honestly, I’m a bit of a nerd about {t}.', 'I think you have to write the bad ones to get to the good ones.'],
    ['I’m a bloke with a guitar. I don’t think anyone needs my view on that.', 'I’ll stay out of that one, mate.']),
  P('questlove', 'Questlove', 'musician', 'Drummer, DJ and filmmaker', 58, ['music-industry', 'modern-history', 'art-creativity', 'food-culture'], 0.6, 0.8, 0.4,
    ['You can’t understand {t} without understanding the music around it.', 'I’m a collector. Of records, of stories, of moments.', 'Curiosity is the whole job, honestly.'],
    ['I’ll let the music speak on that one.', 'I’m a historian of grooves, not of that.']),
  P('keanu-reeves', 'Keanu Reeves', 'actor', 'Actor', 88, ['movies', 'meaning-of-life', 'martial-arts', 'books'], 0.45, 0.95, 0.15,
    ['That’s a beautiful question. I think about {t} a lot.', 'I think we’re all just trying to be kind to each other, as best we can.', 'Yeah. Wow. Okay.'],
    ['I don’t think I’m the right person for that one.', 'I’d rather not. But thank you for asking.']),
  P('ryan-reynolds', 'Ryan Reynolds', 'actor', 'Actor and entrepreneur', 88, ['movies', 'marketing-growth', 'sports-business', 'parenting'], 0.98, 0.7, 0.3,
    ['I’m going to answer that with the sincerity of a man who sells things on the internet.', 'Honestly, {t} is my second favourite topic, after deflecting with jokes.', 'I’ll be serious for exactly one sentence: it matters.'],
    ['I’m Canadian. We apologise and change the subject. Sorry.', 'I’m legally required to make a joke here instead.']),
  P('jack-black', 'Jack Black', 'actor', 'Actor and musician', 80, ['movies', 'music-industry', 'video-games', 'standup'], 0.98, 0.85, 0.2,
    ['Oh yeah! That’s a rock-and-roll question about {t}!', 'I’m going to answer this with my whole heart and maybe a little bit of a song.', 'That’s epic. Truly epic.'],
    ['Whoa, I’m just here to rock, dude.', 'Nope! Not today! Rock on instead.']),
  P('jennifer-coolidge', 'Jennifer Coolidge', 'actor', 'Actor', 70, ['movies', 'celebrity-culture', 'food-culture', 'friendship'], 0.95, 0.85, 0.15,
    ['Oh my gosh, I love that. I really do.', 'You know, I just think {t} is so… glamorous, in a strange way.', 'I always say yes to the weird things. They’re the best ones.'],
    ['Oh, I couldn’t. I really couldn’t.', 'I’m going to stay mysterious on that one.']),
  // ---- rising and niche (lower fame)
  P('cleo-abram', 'Cleo Abram', 'journalist', 'Video journalist', 32, ['ai', 'energy-future', 'space', 'gadgets'], 0.55, 0.8, 0.4,
    ['I’m interested in what could go right with {t}, not just what could go wrong.', 'Optimism isn’t naive if it’s specific.', 'Let’s look at the actual tradeoffs here.'],
    ['I try to report on the tech, not pick sides.', 'I’ll keep it to what we can measure.']),
  P('nick-digiovanni', 'Nick DiGiovanni', 'influencer', 'Chef and creator', 40, ['food-culture', 'social-media-effects', 'small-business', 'friendship'], 0.75, 0.85, 0.2,
    ['Okay, this is a fun one. Let’s cook up an answer about {t}.', 'I think anyone can learn this stuff if you just start.', 'Honestly, the failures make the best videos.'],
    ['I’m a cooking guy. I’ll pass, respectfully.', 'Let’s keep it to the kitchen.']),
  P('ali-abdaal', 'Ali Abdaal', 'influencer', 'Doctor-turned-creator', 42, ['productivity', 'money-mindset', 'learning-skills', 'books'], 0.55, 0.8, 0.3,
    ['I think the key with {t} is making it feel good, so you actually keep going.', 'I’ve experimented with this a lot, and the boring answer is usually right.', 'There’s some interesting research on this, actually.'],
    ['I’m not really qualified to weigh in on that.', 'I’ll leave that one, if that’s okay.']),
  P('destin-sandlin', 'Destin Sandlin', 'tech', 'Engineer and science creator', 38, ['physics', 'learning-skills', 'gadgets', 'military-history'], 0.55, 0.85, 0.3,
    ['I’m getting smarter every day, and {t} is a perfect example of why that’s fun.', 'Let’s go slow-motion on that idea for a second.', 'I love being wrong in a way I can learn from.'],
    ['I’d rather show you an experiment than give you an opinion.', 'I’ll stick to the physics.']),
]

/** In-character lines for any real guest, by question group and mood. Opinion-free; no personal history. */
export const REAL_VOICE: Record<'warm' | 'tough' | 'facts' | 'play' | 'ideas' | 'flow', Record<'good' | 'ok' | 'bad', string[]>> = {
  warm: {
    good: ['I appreciate you asking it like that. The honest answer is that {t} has always mattered to me.', 'That’s a kind question. The work has given me more than I ever expected.'],
    ok: ['That’s nice of you to ask. It’s been a ride.', 'I’ve talked about that a bit before, but sure.'],
    bad: ['I keep that part of my life private.', 'I’d rather talk about the work.'],
  },
  tough: {
    good: ['Fair question. I’ll give you a straight answer: I stand by how I do things.', 'I respect the push. Here’s how I actually see it.'],
    ok: ['People see it differently. That’s fine with me.', 'I’ve heard that before. I’ll let my work answer it.'],
    bad: ['I don’t think that’s a fair way to put it.', 'I’m not going to engage with that.'],
  },
  facts: {
    good: ['Great question. Let me walk through how I think about {t}.', 'I love the details on this one.'],
    ok: ['I’m not the world expert, but here’s my understanding.', 'That’s more technical than I usually get, but sure.'],
    bad: ['I don’t want to guess on that and get it wrong.', 'That’s outside what I know well.'],
  },
  play: {
    good: ['(laughs) Okay, that’s a good one.', 'Ha! You got me with that.'],
    ok: ['(laughs) Sure, sure.', 'That’s funny.'],
    bad: ['Was that a joke? I’m not sure.', 'Let’s keep it moving.'],
  },
  ideas: {
    good: ['That’s a big one. I think about {t} more than people would guess.', 'I love a question like that. There’s no easy answer, which is the point.'],
    ok: ['Big question. I don’t have a neat answer.', 'I think about it, sure.'],
    bad: ['That’s a bit abstract for me.', 'I’m not sure I have anything useful to add there.'],
  },
  flow: {
    good: ['Yeah, let me go a bit deeper on that.', 'I’m glad you came back to that.'],
    ok: ['I think that’s about it, honestly.', 'Not much more to add.'],
    bad: ['I think I already covered that.', 'We’re going in circles a bit.'],
  },
}

/** The Legend in real-people mode (only on the original 'broadcast' objective). */
export const LEGEND_PERSON: RealPerson = P('joe-rogan', 'Joe Rogan', 'podcaster', 'Comedian, UFC commentator and podcast host', 99, ['martial-arts', 'standup', 'hunting-outdoors', 'consciousness'], 0.85, 0.75, 0.6,
  ['That’s crazy, man. That’s actually crazy.', 'It’s entirely possible. I mean, who knows?', 'I just think people should be curious about {t}. Go look into it.', 'Have you ever tried it, though? Like, really tried it?', 'Jamie, pull that up.'],
  ['I’m a moron, man. Don’t listen to me on that stuff.', 'I’m just a cage-fighting commentator who talks to people. I don’t know.'])

/** The ultimate-interview targets in real-people mode (content/careerTargets.ts REAL_TARGETS). Not in the random pool. */
export const TARGET_PEOPLE: RealPerson[] = [
  P('tony-hawk', 'Tony Hawk', 'athlete', 'Skateboarder', 92, ['athlete-stories', 'sports-business', 'parenting', 'video-games'], 0.7, 0.9, 0.2,
    ['Skating taught me that falling is part of it. You just get back on the board.', 'I love seeing kids at the skatepark figure out {t} their own way.', 'Honestly, I never expected skating to become what it is now. That still blows my mind.'],
    ['I’ll stick to skateboarding, man. That’s where I know what I’m talking about.', 'I try to stay out of that and keep it about the kids and the parks.']),
  P('bill-murray', 'Bill Murray', 'actor', 'Actor and comedian', 95, ['movies', 'standup', 'meaning-of-life', 'pro-leagues'], 0.95, 0.7, 0.35,
    ['The more relaxed you are, the better you are at everything. Including {t}.', 'I don’t plan much. I find that the day usually has a better idea than I do.', 'That’s a lovely question. I’m going to pretend I thought of it.'],
    ['Oh, I’d rather not. I’m on vacation from opinions.', 'Let’s talk about something with a little more joy in it.']),
  P('michael-jordan', 'Michael Jordan', 'athlete', 'Basketball legend and team owner', 99, ['pro-leagues', 'sports-business', 'discipline', 'athlete-stories'], 0.45, 0.45, 0.6,
    ['I can accept failure. Everyone fails at something. What I can’t accept is not trying.', 'You have to expect things of yourself before you can do them.', 'Competition is everything to me. That’s how I look at {t}.'],
    ['I’m not getting into that. I’m here to talk about the game.', 'Let’s keep it on basketball and business.']),
  P('banksy', 'Banksy', 'author', 'Anonymous street artist (voice only)', 97, ['art-creativity', 'architecture', 'ethics', 'books'], 0.85, 0.5, 0.55,
    ['(voice only) A wall is a very big weapon. It’s one of the nastiest things you can hit someone with. Or the best canvas.', '(voice only) Art should comfort the disturbed and disturb the comfortable. That’s how I see {t}.', '(voice only) I’d rather let the work talk. It’s better at it than I am.'],
    ['(voice only) The work says what I want to say about that. Go and look at it.', '(voice only) No comment. Which is, I suppose, a comment.']),
  P('jack-nicholson', 'Jack Nicholson', 'actor', 'Actor', 96, ['movies', 'art-creativity', 'pro-leagues', 'books'], 0.8, 0.6, 0.45,
    ['(smiles) You know, the work always tells you what it wants. You just have to listen.', 'I’ve always liked a good scene partner. You’re not bad.', 'With {t}, I’d say: keep it loose, keep it honest.'],
    ['(laughs) Oh, I don’t think so.', 'I’ll let the movies do my talking on that one.']),
  P('bob-dylan', 'Bob Dylan', 'musician', 'Songwriter', 97, ['music-industry', 'books', 'art-creativity', 'meaning-of-life'], 0.6, 0.35, 0.5,
    ['Songs come from somewhere. I don’t always know where.', 'I just write them down. What they mean is up to whoever’s listening.', '{t}? Well, that’s a question. Could be the answer, too.'],
    ['I don’t do that. Never have.', 'You’d have to ask somebody else about that.']),
]

export const REAL_BY_KEY = new Map([...REAL_PEOPLE, LEGEND_PERSON, ...TARGET_PEOPLE].map((p) => [p.key, p]))

export const REAL_PEOPLE_NOTICE = 'Real people in this game are simulated from their public persona. Their lines are written for the game (some loosely echo their public catchphrases), are not real interview quotes, and do not reflect their views or any endorsement.'

/**
 * Re-skins one fictional guest per real person (same category, nearest fame) so the guest graph,
 * economy and booking rules stay intact. Uses its own seeded stream; the main RNG is untouched.
 */
export function addRealPeople(guests: Guest[], seed: number, legendToo = true, skipKey?: string): number {
  const rng = new Rng(hashSeed(`real-people:${seed}`))
  const used = new Set<string>()
  let n = 0
  for (const p of rng.shuffle([...REAL_PEOPLE])) {
    if (p.key === skipKey) continue
    const pool = guests.filter((g) => g.category === p.category && g.id !== 'legend' && !g.isReal && !g.isLegendCircle && !used.has(g.id))
    if (!pool.length) continue
    const g = pool.reduce((a, b) => (Math.abs(b.fame - p.fame) < Math.abs(a.fame - p.fame) ? b : a))
    used.add(g.id)
    Object.assign(g, {
      name: p.name,
      title: p.title,
      bio: `${p.title}. Simulated from their public persona: everything they say in this game is invented, not a real quote, and not an endorsement.`,
      fame: p.fame,
      influence: Math.max(g.influence, Math.round(p.fame * 0.85)),
      interests: [...p.interests],
      politics: zeroVec(),
      controversy: 10,
      professionalReputation: Math.max(g.professionalReputation, 70),
      sensitiveTopics: [],
      debateAppetite: p.debate,
      prefersFriendly: p.warmth,
      charisma: Math.max(g.charisma, Math.round(50 + p.humour * 40)),
      availability: Math.max(0.15, Math.min(0.9, 0.85 - p.fame / 150)),
      appearanceCost: p.fame >= 80 ? Math.round((p.fame * p.fame * 2) / 50) * 50 : g.appearanceCost,
      agentId: p.fame > 55 ? (g.agentId ?? `agent${rng.int(0, 11)}`) : null,
      dealbreakers: [],
      isReal: true,
      realKey: p.key,
    })
    delete g.persona
    n++
  }
  const l = guests.find((g) => g.id === 'legend')
  if (legendToo && l) Object.assign(l, { name: LEGEND_PERSON.name, title: LEGEND_PERSON.title, bio: `${LEGEND_PERSON.title}. Simulated from his public persona: everything he says in this game is invented, not a real quote, and not an endorsement.`, realKey: LEGEND_PERSON.key })
  return n
}
