// What guests actually say on air (text only). All lines are invented and generic.
// {t} = topic in lower case, {career} = the guest's line of work, {first} = host-facing first name.
// Fictional guests get the full range below. Protected guests (licensed real people and the Legend)
// only ever get SAFE lines: gracious, non-committal, no opinions put in their mouth, no admissions.

export type Mood = 'good' | 'ok' | 'bad'
export type VoiceKey =
  | 'warm' | 'tough' | 'political' | 'digging' | 'facts' | 'ideas' | 'play' | 'flow' | 'letTalk' | 'interrupt'
  | 'changeTopic' | 'audience' | 'endorse' | 'promote' | 'plug' | 'clash' | 'moderate'

export const VOICE_KEY: Record<string, VoiceKey> = {
  friendly: 'warm', personal: 'warm', emotional: 'warm',
  challenging: 'tough', adversarial: 'tough', controversial: 'tough',
  political: 'political',
  investigative: 'digging', evidence: 'facts', technical: 'facts',
  philosophical: 'ideas',
  humorous: 'play',
  followup: 'flow', letTalk: 'letTalk', interrupt: 'interrupt', changeTopic: 'changeTopic',
  audience: 'audience', endorse: 'endorse', promote: 'promote', plug: 'plug', clash: 'clash', moderate: 'moderate',
}

export const VOICE: Record<VoiceKey, Record<Mood, string[]>> = {
  warm: {
    good: [
      'You know, nobody asks me that. When I started out in {t} I had no idea what I was doing, and I think that was the best thing that ever happened to me.',
      'Honestly? There was a year where I almost walked away from all of it. What kept me going was one person who believed in me before I did.',
      'I’ve never really said this on a show, but the part of {t} I love most is the people nobody sees.',
      'I still remember the night it clicked. I was sitting in my car in a parking lot, just laughing, because it finally made sense.',
      'My mother used to say I argued with the radio. I guess I never stopped.',
    ],
    ok: [
      'It’s been a long road. Lots of ups and downs, like anyone, I suppose.',
      'I got into {t} kind of by accident, and it just stuck.',
      'I’m grateful, really. I’ve been lucky with the people around me.',
      'That’s a nice question. I think it was a mix of stubbornness and good timing.',
    ],
    bad: [
      'I’d rather keep that part of my life off the air, if that’s okay.',
      'That’s… a bit personal. Can we talk about the work instead?',
      'I don’t really know you well enough for that one.',
      'Next question.',
    ],
  },
  tough: {
    good: [
      'Good. I like that you went there. Here’s my answer, and I’ll stand behind every word of it.',
      'Fair challenge. I got some of {t} wrong early on, and I’ll say so. But the core of it I’d defend anywhere.',
      'Look, my critics have a point on one thing, and only one thing. Let me tell you which, and why the rest doesn’t hold up.',
      'I’ve been waiting for someone to ask me that properly. Most people just shout it.',
    ],
    ok: [
      'I’ve answered that one before. My position on {t} hasn’t really changed.',
      'People are entitled to their view. I just see it differently.',
      'It’s more complicated than a one-line answer, but I take the point.',
      'I hear that a lot. I think the work speaks for itself.',
    ],
    bad: [
      'I didn’t come here to be ambushed.',
      'That’s not a question, that’s an accusation. I’m not going to dignify it.',
      'Wow. Okay. I thought this was going to be a conversation.',
      'You’ve clearly made up your mind about me, so what’s the point?',
    ],
  },
  political: {
    good: [
      'I’ll be honest, I split with my own side on {t} more than people think. Both camps get one thing badly wrong.',
      'The real fight over {t} isn’t left versus right. It’s people who have to live with the policy versus people who write it.',
      'Here’s where I land on {t}, and I know half your listeners will hate it. That’s fine. Let me explain.',
    ],
    ok: [
      'Policy on {t} is a balancing act. I don’t think anyone has it fully right.',
      'I try not to make {t} a team sport. There are reasonable people on every side.',
      'I have views, sure, but I’m more interested in what actually works.',
    ],
    bad: [
      'I’m not going to let you turn this into a political brawl.',
      'Every time {t} comes up, someone wants a soundbite. I’m not giving you one.',
      'That framing is exactly what’s wrong with how {t} gets discussed.',
    ],
  },
  digging: {
    good: [
      'Okay. Here’s what actually happened behind the scenes, and it’s not the version you read.',
      'Follow the money on {t} and it gets interesting fast. I’ll give you one example nobody has printed.',
      'You did your homework. Fine. There was a meeting nobody talks about, and it changed everything.',
    ],
    ok: [
      'There’s more to it than the headlines, but I can’t go into all of it.',
      'A lot of people benefit from {t} staying the way it is. I’ll leave it there.',
      'The full story is boring, honestly. Lots of paperwork and phone calls.',
    ],
    bad: [
      'Where are you getting this from? That’s not how it happened.',
      'I’m not going to speculate about people who aren’t here to answer for themselves.',
      'You’re fishing. There’s nothing there.',
    ],
  },
  facts: {
    good: [
      'Great question, because most people get this backwards. Here’s the one detail about {t} that changes the whole picture.',
      'Let me give you the honest version, including what we still don’t know about {t}.',
      'Think of it like plumbing. Once you see where the pressure comes from, the rest of {t} makes sense.',
    ],
    ok: [
      'The research on {t} is mixed, but the broad strokes are fairly clear.',
      'It’s technical, but basically there are three moving parts, and they interact in messy ways.',
      'I’d point people to the long-run trend rather than any single study.',
    ],
    bad: [
      'I don’t have the numbers in front of me, and I’m not going to guess on air.',
      'You’re asking me to prove a negative. That’s not how this works.',
      'I think we’re getting a bit lost in the weeds here.',
    ],
  },
  ideas: {
    good: [
      'I think {t} is really a mirror. It shows us what we value when nobody’s watching.',
      'A hundred years from now, I think people will look at how we handle {t} and wonder what took us so long.',
      'There’s a line I wouldn’t cross, and I found it the hard way. Let me tell you where it is.',
    ],
    ok: [
      'That’s a big question. I think about it, but I don’t have a neat answer.',
      'Every generation thinks it’s the one that finally gets {t} right.',
      'Human nature doesn’t change much. The tools do.',
    ],
    bad: [
      'That’s a bit abstract for me. I deal with what’s in front of me.',
      'I’m not a philosopher. I just do the job.',
      'Honestly, I think that question is above my pay grade.',
    ],
  },
  play: {
    good: [
      'Oh, the dumbest thing? Someone once told me, to my face, that {t} was invented by a marketing team. I almost believed them.',
      'If {t} were a person, it would be the guy at the party who explains your own job to you.',
      'My most embarrassing moment? I once gave a whole speech with my mic muted. Twelve minutes. Nobody stopped me.',
    ],
    ok: [
      'Ha. That’s a good one. I’ll have to think about it.',
      'I’ve got stories, but most of them aren’t safe for your show.',
      'You’re funnier than your last guest said you were.',
    ],
    bad: [
      'Was that supposed to be a joke?',
      'I don’t really find {t} funny, to be honest.',
      'Let’s keep it serious, if you don’t mind.',
    ],
  },
  flow: {
    good: [
      'Right, so going deeper on that: the part I skipped is actually the most important bit.',
      'Since you asked, here’s what I didn’t say the first time.',
      'I’m glad you came back to that. There’s a story there.',
    ],
    ok: [
      'There’s not much more to it than what I said, really.',
      'Sure. I mean, it’s about what I described.',
      'I could go on, but I think that covers it.',
    ],
    bad: [
      'I think I already answered that.',
      'We’re going in circles.',
      'I’ve said what I wanted to say on that.',
    ],
  },
  letTalk: {
    good: [
      'And the thing is, once I saw it from the inside, I couldn’t unsee it. Let me walk you through the whole arc.',
      'Sorry, I’m on a roll now. But this matters, so bear with me.',
      'You know what I’ve never told anyone? How close it all came to falling apart.',
    ],
    ok: [
      'So yeah, that’s basically where things are with {t}. Lots going on.',
      'Anyway, I could talk about this all day.',
      'It’s a long story, but the short version is: it worked out.',
    ],
    bad: [
      '…Anyway. Where was I.',
      'Sorry, I lost my train of thought there.',
      'I think I’ve talked enough.',
    ],
  },
  interrupt: {
    good: ['Ha, fair, I was rambling. Go ahead.', 'Yes, sorry, you’re right. Short version:'],
    ok: ['Okay, sure.', 'Go on, then.'],
    bad: ['Can I finish? I was getting to the point.', 'Please don’t cut me off.', 'Wow. Okay. I’ll stop, then.'],
  },
  changeTopic: {
    good: ['Oh, I love talking about {t}. Where do you want to start?', 'Now we’re talking. {t} is close to my heart.'],
    ok: ['Sure, happy to talk about {t}.', '{t}? Okay, I can do that.'],
    bad: ['{t}? That’s not what we agreed to talk about.', 'I’m not really the right person for {t}.'],
  },
  audience: {
    good: ['Oh, that’s a great question. Tell them I said thank you for asking it.', 'Your listeners are sharper than most journalists I talk to.'],
    ok: ['That’s a fair question from your listener. Short answer: it depends.', 'I get asked that a lot. Here’s the honest version.'],
    bad: ['I’m not sure that question’s for me.', 'That’s a bit of a loaded one, but okay.'],
  },
  endorse: {
    good: ['Thank you. That means a lot coming from you.', 'See? You get it. Not everyone does.'],
    ok: ['Well, I appreciate that.', 'Glad we’re on the same page.'],
    bad: ['You don’t have to just agree with me, you know.', 'Hm. That felt a little rehearsed.'],
  },
  promote: {
    good: ['Thank you! Anyone listening: it’s the best thing I’ve worked on. Go check it out.', 'That’s generous. Here’s how people can get involved.'],
    ok: ['Appreciate the shout-out.', 'Sure, people can find it online.'],
    bad: ['Let’s not make this an advert.', 'You don’t need to sell it for me.'],
  },
  plug: {
    good: ['Thank you for remembering! It comes out soon, and I’m really proud of it.', 'Yes! Quick version: it’s out soon, and it’s the work I’m proudest of.'],
    ok: ['Right, yes, the new project. It’s out soon.', 'Thanks for the mention.'],
    bad: ['Oh, right, that. Sure.', 'I guess we have to do the plug.'],
  },
  clash: {
    good: ['With respect, that’s just wrong, and here’s why.', 'No, no, let me answer that, because you’ve got it backwards.'],
    ok: ['We see it differently. That’s fine.', 'I don’t agree, but I’ll let it go.'],
    bad: ['I’m not doing this. You’re talking over me.', 'This is exactly why I don’t do panels.'],
  },
  moderate: {
    good: ['Thank you. Okay, one point: here it is.', 'Fair enough. I’ll keep it short.'],
    ok: ['Sure.', 'Fine, one point.'],
    bad: ['I was in the middle of something.', 'You’re protecting them.'],
  },
}

/** Personality flourishes added to a fictional guest's line. */
export const STRATEGY_TAG: Record<'open' | 'guarded' | 'provocative' | 'promotional', Partial<Record<Mood, string[]>>> = {
  open: {
    good: ['I’ll just tell you how it is.', 'I don’t really do media training.', 'I’ve got nothing to hide on this.'],
    ok: ['That’s the honest answer.', 'For what it’s worth.', 'That’s where I am, anyway.'],
  },
  guarded: {
    ok: ['I’ll leave it at that.', 'That’s all I’ll say on it.', 'Let’s keep it there.'],
    bad: ['I think my publicist would kill me if I said more.', 'I’m being careful here, for good reason.'],
  },
  provocative: {
    good: ['And yes, you can clip that.', 'People will be angry about that one. Good.', 'Somebody had to say it.'],
    ok: ['But that’s the polite version.', 'I’m being nice today.'],
  },
  promotional: {
    good: ['It’s all in the new project, actually.', 'There’s a whole chapter on it in my new thing.'],
    ok: ['I actually get into this in my new project.', 'Which is partly why I made the new project.'],
  },
}
export const HUMOUR_TAG = ['(laughs)', 'Ha!', 'I’m kidding. Mostly.']
export const EGO_TAG = ['Not many people could have pulled that off, frankly.', 'I was right, by the way. I usually am.']
export const CURT_TAG = ['Anyway.', 'Moving on.']

/** For protected guests: gracious and generic. No opinions, no admissions, no claims. */
export const SAFE: Record<Mood, string[]> = {
  good: ['That’s a great question. I’m happy to get into it.', 'I really appreciate you asking that. It’s something I care about.', 'Thanks for having me. This is the kind of conversation I enjoy.'],
  ok: ['That’s a fair question. Let me think about how to put it.', 'There’s a lot to say on that. I’ll keep it short.', 'Sure. I’ll give you the short version.'],
  bad: ['I’d rather not get into that one.', 'I think I’ll pass on that question.', 'Let’s move on, if that’s all right.'],
}

/** Your own line on a solo episode. */
export const SOLO_VOICE: Record<Mood, string[]> = {
  good: ['Here’s the thing nobody says about {t}, and I think it explains everything.', 'Let me tell you a story about {t} that changed how I see it.', 'Okay, hot take on {t}, and I’ve got the receipts.'],
  ok: ['So, {t}. There are a few ways to look at this.', 'My take on {t} is pretty simple, actually.', 'Let’s walk through {t} step by step.'],
  bad: ['So, um, {t}… where was I going with this.', 'I had a point about {t}, I swear.', 'Okay, scratch that. Let me start over.'],
}

/** Body-language read of what would land next (best approach), and what to avoid. */
export type Approach = 'warm' | 'tough' | 'digging' | 'play' | 'ideas' | 'listen'
export const APPROACH_CATEGORIES: Record<Approach, string[]> = {
  warm: ['friendly', 'personal', 'emotional'],
  tough: ['challenging', 'political', 'controversial', 'adversarial'],
  digging: ['investigative', 'evidence', 'technical'],
  play: ['humorous'],
  ideas: ['philosophical'],
  listen: ['followup', 'letTalk'],
}
export const READ_BEST: Record<Approach, string> = {
  warm: 'A personal or heartfelt question would probably land now.',
  tough: 'They seem up for a debate: they can take a harder question.',
  digging: 'They’re in detail mode: ask for specifics, numbers or evidence.',
  play: 'Something lighter or funny would play well.',
  ideas: 'A big-picture question would suit them.',
  listen: 'Follow up, or just let them talk.',
}
export const READ_WORST: Record<Approach, string> = {
  warm: 'Personal questions would feel intrusive right now.',
  tough: 'Pushing harder now would likely make them shut down.',
  digging: 'Grilling them on details would annoy them.',
  play: 'Jokes would fall flat.',
  ideas: 'Abstract questions would lose them.',
  listen: 'Sitting back won’t get much out of them.',
}
export const SOLO_READ_BEST: Record<Approach, string> = {
  warm: 'Live chat loves the personal stuff. A story from your own life would land.',
  tough: 'Chat wants you to take a side. A bold, challenging take would spark it.',
  digging: 'Chat is asking for sources. Dig into the details.',
  play: 'Chat is in a silly mood. A lighter segment would play well.',
  ideas: 'Chat is getting thoughtful. Zoom out to the big picture.',
  listen: 'Chat wants more of this. Stay on it.',
}
