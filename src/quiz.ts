// "Who are you at Christmas?" Six random questions. Every answer pulls toward one or two characters,
// and the character knows which gift, which movie and which song belong to you, or to the person you are
// shopping for.
import type { Tint } from './brand';

export type Who = 'grinch' | 'snoopy' | 'harry' | 'elsa' | 'kevin' | 'buddy' | 'jack' | 'mcclane';

export interface Persona {
  name: string;
  you: string;
  they: string;
  gifts: string[];
  movie: string;
  song: string;
  tint: Tint;
}

export const PERSONAS: Record<Who, Persona> = {
  grinch: {
    name: 'The Grinch',
    you: 'You hate the noise, the traffic and the carols. You also bought everyone’s gift in October and will deny it.',
    they: 'They hate the noise, the traffic and the carols. They also cry at the first commercial.',
    gifts: ['movie-grinch', 'grump-apology', 'tiny-violin'],
    movie: 'grinch',
    song: 'grinch',
    tint: 'green',
  },
  snoopy: {
    name: 'Snoopy',
    you: 'You nap through the stress, dance through dinner and decorate one thing, beautifully, on the roof.',
    they: 'They nap through the stress, dance through dinner and somehow everybody loves them for it.',
    gifts: ['movie-snoopy', 'nap-license', 'dance-button', 'pet-rock'],
    movie: 'snoopy',
    song: 'linus',
    tint: 'blue',
  },
  harry: {
    name: 'Harry Potter',
    you: 'You believe in letters, scarves and second helpings. You still check the mail for an owl.',
    they: 'They believe in letters, scarves and second helpings. They still check the mail for an owl.',
    gifts: ['movie-potter', 'wizard-sweater', 'questionable-wand', 'invisible-cloak'],
    movie: 'potter',
    song: 'hedwig',
    tint: 'gold',
  },
  elsa: {
    name: 'Elsa',
    you: 'You leave the party without saying goodbye, and it is the best part of the party.',
    they: 'They leave the party without saying goodbye. They do love you. From a distance. With the heating off.',
    gifts: ['movie-frozen', 'personal-cloud', 'yeti-slippers'],
    movie: 'frozen',
    song: 'frozen',
    tint: 'blue',
  },
  kevin: {
    name: 'Kevin McCallister',
    you: 'You want the house empty, a cheese pizza just for you, and for somebody to try the front door.',
    they: 'They want the house empty, a cheese pizza just for them, and for somebody to try the front door.',
    gifts: ['movie-home-alone', 'fridge-map', 'robot-butler'],
    movie: 'home-alone',
    song: 'home',
    tint: 'pink',
  },
  buddy: {
    name: 'Buddy the Elf',
    you: 'You have been singing since November 1st. You put syrup on things. You hug the delivery guy.',
    they: 'They have been singing since November 1st. They put syrup on things. They hug the delivery guy.',
    gifts: ['movie-elf', 'confetti-umbrella', 'proud-toaster', 'singing-plant'],
    movie: 'elf',
    song: 'mariah',
    tint: 'green',
  },
  jack: {
    name: 'Jack Skellington',
    you: 'You mean well. You wrapped something that moves. It is still Halloween in your living room.',
    they: 'They mean well. They will wrap something that moves. It is still Halloween in their living room.',
    gifts: ['movie-nightmare', 'retired-monster', 'dragon-egg'],
    movie: 'nightmare',
    song: 'whats',
    tint: 'pink',
  },
  mcclane: {
    name: 'John McClane',
    you: 'You came to the office party for the snacks. Something always explodes. It is a Christmas movie.',
    they: 'They came to the office party for the snacks. Something always explodes. It is a Christmas movie.',
    gifts: ['movie-die-hard', 'courage-potion', 'lone-sock'],
    movie: 'die-hard',
    song: 'bellrock',
    tint: 'gold',
  },
};
export const WHO = Object.keys(PERSONAS) as Who[];

/** Each answer counts 2 for its first character and 1 for the second. */
export type Answer = [text: string, first: Who, second: Who];
export interface Question {
  me: string;
  them: string;
  answers: Answer[];
}

export const QUESTIONS: Question[] = [
  {
    me: 'It’s December 24th, 6 pm. Where are you?',
    them: 'It’s December 24th, 6 pm. Where are they?',
    answers: [
      ['At the mall. Crawling through a vent.', 'mcclane', 'kevin'],
      ['On the roof, with the lights', 'snoopy', 'grinch'],
      ['In costume since breakfast', 'buddy', 'jack'],
      ['Home. Door locked. Phone off.', 'kevin', 'elsa'],
    ],
  },
  {
    me: 'What’s playing in your kitchen?',
    them: 'What’s playing in their kitchen?',
    answers: [
      ['Mariah. Since November.', 'buddy', 'elsa'],
      ['Jazz, and somebody’s bare feet', 'snoopy', 'kevin'],
      ['A movie score, dramatically', 'harry', 'jack'],
      ['The sound of nobody talking', 'grinch', 'elsa'],
    ],
  },
  {
    me: 'Pick the joke you’d actually laugh at.',
    them: 'Pick the joke they’d actually laugh at.',
    answers: [
      ['What do snowmen eat for breakfast? Frosted flakes.', 'buddy', 'elsa'],
      ['What do you call an elf who sings? A wrapper.', 'snoopy', 'harry'],
      ['Why is Santa so jolly? He knows where all the bad ones live.', 'jack', 'mcclane'],
      ['None. A short breath through the nose.', 'grinch', 'kevin'],
    ],
  },
  {
    me: 'Somebody gives you socks. Your face?',
    them: 'Somebody gives them socks. Their face?',
    answers: [
      ['A free elf’s face. Tears of joy.', 'harry', 'buddy'],
      ['They go on the hands', 'jack', 'snoopy'],
      ['“Wow. Socks.”', 'grinch', 'mcclane'],
      ['Finally. Everything is cold.', 'elsa', 'kevin'],
    ],
  },
  {
    me: 'What do you bring to dinner?',
    them: 'What do they bring to dinner?',
    answers: [
      ['Spaghetti with maple syrup', 'buddy', 'jack'],
      ['Ice', 'elsa', 'mcclane'],
      ['Appetite', 'snoopy', 'kevin'],
      ['An exit strategy', 'grinch', 'mcclane'],
    ],
  },
  {
    me: 'Your movie for tonight?',
    them: 'Their movie for tonight?',
    answers: [
      ['One with a wand', 'harry', 'elsa'],
      ['One with an explosion', 'mcclane', 'kevin'],
      ['One with a skeleton who sings', 'jack', 'grinch'],
      ['The same one as every year', 'kevin', 'buddy'],
    ],
  },
  {
    me: 'Best kind of present?',
    them: 'Best kind of present for them?',
    answers: [
      ['Handmade, with visible glue', 'buddy', 'snoopy'],
      ['Something with a secret compartment', 'harry', 'kevin'],
      ['Cancelled plans', 'elsa', 'grinch'],
      ['Nobody knows, but it ticks', 'mcclane', 'jack'],
    ],
  },
  {
    me: 'The tree is on fire. What do you do?',
    them: 'The tree is on fire. What do they do?',
    answers: [
      ['Freeze it', 'elsa', 'harry'],
      ['Say “yippee” something', 'mcclane', 'kevin'],
      ['Admire it', 'jack', 'grinch'],
      ['Hug it. It just needs love.', 'snoopy', 'buddy'],
    ],
  },
  {
    me: 'An unexpected guest rings your bell.',
    them: 'An unexpected guest rings their bell.',
    answers: [
      ['Swing the paint can', 'kevin', 'mcclane'],
      ['Hug first, ask later', 'buddy', 'snoopy'],
      ['Lights off. Nobody move.', 'grinch', 'elsa'],
      ['It must be the letter', 'harry', 'jack'],
    ],
  },
  {
    me: 'How do you wrap a gift?',
    them: 'How do they wrap a gift?',
    answers: [
      ['Perfect corners, zero tape showing', 'elsa', 'harry'],
      ['In newspaper, on the way there', 'mcclane', 'grinch'],
      ['Four layers, and a trap', 'kevin', 'jack'],
      ['By hiding inside and jumping out', 'buddy', 'snoopy'],
    ],
  },
  {
    me: 'What ruins Christmas for you?',
    them: 'What ruins Christmas for them?',
    answers: [
      ['Other people', 'grinch', 'elsa'],
      ['Nothing. NOTHING.', 'buddy', 'snoopy'],
      ['Somebody took the last slice', 'kevin', 'snoopy'],
      ['“That’s not really a Christmas movie”', 'mcclane', 'jack'],
    ],
  },
  {
    me: 'Choose your pet.',
    them: 'Choose a pet for them.',
    answers: [
      ['An owl with a job', 'harry', 'elsa'],
      ['A ghost dog with a glowing nose', 'jack', 'snoopy'],
      ['A dog who does all the work', 'grinch', 'snoopy'],
      ['A tarantula, loose in the house', 'kevin', 'mcclane'],
    ],
  },
  {
    me: 'What’s on your ugly sweater?',
    them: 'What’s on their ugly sweater?',
    answers: [
      ['One letter. Somebody’s mom made it.', 'harry', 'kevin'],
      ['Soot, and the words HO HO HO', 'mcclane', 'grinch'],
      ['Bells. Working bells.', 'buddy', 'jack'],
      ['It’s not a sweater. It’s a cape.', 'elsa', 'harry'],
    ],
  },
  {
    me: 'When does your tree come down?',
    them: 'When does their tree come down?',
    answers: [
      ['When it falls', 'snoopy', 'mcclane'],
      ['December 26th, at dawn', 'grinch', 'elsa'],
      ['Never. It has seasons.', 'buddy', 'jack'],
      ['It’s enchanted. It decides.', 'harry', 'jack'],
    ],
  },
];

export const ROUNDS = 6;

export function pickQuestions(rand: () => number, n = ROUNDS): Question[] {
  const left = [...QUESTIONS];
  return Array.from({ length: n }, () => left.splice(Math.floor(rand() * left.length), 1)[0]!);
}

export interface Result {
  who: Who;
  /** Up to three characters that add up to 100. */
  mix: [who: Who, percent: number][];
}

export function score(answers: Answer[]): Result {
  const tally = new Map<Who, number>();
  for (const [, first, second] of answers) {
    tally.set(first, (tally.get(first) ?? 0) + 2);
    tally.set(second, (tally.get(second) ?? 0) + 1);
  }
  const top = [...tally].sort((a, b) => b[1] - a[1]).slice(0, 3);
  // squared, so the winner really wins
  const total = top.reduce((n, [, v]) => n + v * v, 0);
  const mix = top.map(([w, v]): [Who, number] => [w, Math.round((v * v * 100) / total)]);
  mix[0]![1] += 100 - mix.reduce((n, [, v]) => n + v, 0);
  return { who: mix[0]![0], mix };
}
