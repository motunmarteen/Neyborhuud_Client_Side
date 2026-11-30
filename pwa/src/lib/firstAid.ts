/**
 * "Save a life" first-aid lessons (owner 2026-11-28/30).
 *
 * Written from the public international first-aid guidelines (IFRC / Red Cross, American Heart
 * Association, European Resuscitation Council) in plain English for Nigeria. 112 is the only
 * number shown (owner rule). Every lesson must be checked by a Nigerian doctor or Red Cross
 * trainer before launch: set REVIEWED_BY once that is done.
 *
 * Kept in the app bundle (no server call) so a lesson works offline once the page has loaded.
 */

export const REVIEWED_BY: string | null = null; // e.g. "Dr A. Bello, MBBS (reviewed 2027-01-10)"

export type Visual =
  | 'cpr-adult'
  | 'cpr-child'
  | 'cpr-infant'
  | 'recovery'
  | 'choking-adult'
  | 'choking-infant'
  | 'bleeding'
  | 'burn'
  | 'snake'
  | 'seizure'
  | 'shock'
  | 'heat'
  | 'poison'
  | 'road'
  | 'fire'
  | 'flood'
  | 'robbery';

export type Lesson = {
  slug: string;
  title: string;
  /** One line shown in the list. */
  summary: string;
  visual: Visual;
  /** Call 112 first, or after a quick check? */
  call112: string;
  steps: { title: string; detail?: string; visual?: Visual }[];
  doNot: string[];
  group: 'Save a life now' | 'Injuries' | 'Stay safe';
  /** Open the CPR coach from this lesson. */
  coach?: 'adult' | 'child' | 'infant';
};

export const LESSONS: Lesson[] = [
  {
    slug: 'cpr-adult',
    title: 'CPR: adult or teenager',
    summary: 'Not responding and not breathing normally? Push hard and fast in the middle of the chest.',
    visual: 'cpr-adult',
    group: 'Save a life now',
    coach: 'adult',
    call112: 'Call 112 straight away and put the phone on speaker. If someone else is there, send them to find help.',
    steps: [
      { title: 'Make sure it is safe', detail: 'Watch for traffic, fire, live wires or anyone still fighting before you go close.' },
      { title: 'Check for a response', detail: 'Tap their shoulders and shout "Are you OK?". No answer: call 112 on speaker.' },
      { title: 'Check breathing for no more than 10 seconds', detail: 'Tilt the head back, lift the chin, look at the chest. Gasping is NOT normal breathing.' },
      { title: 'Hands in the middle of the chest', detail: 'Heel of one hand on the lower half of the breastbone, other hand on top, fingers off the ribs, arms straight.', visual: 'cpr-adult' },
      { title: 'Push hard and fast', detail: 'Press down 5 to 6 cm, about 110 times a minute (the coach keeps the beat). Let the chest come all the way up each time.' },
      { title: 'Rescue breaths only if trained', detail: 'Trained and willing: 30 pushes, then 2 breaths. Not trained: just keep pushing. Hands-only CPR still saves lives.' },
      { title: "Don't stop", detail: 'Keep going until help takes over, they start breathing normally, or you are too exhausted. Swap with someone every 2 minutes if you can.' },
    ],
    doNot: ['Don\'t stop to check for a pulse.', 'Don\'t pour water on them or put anything in their mouth.', 'Don\'t worry about hurting them: pushing too softly is the bigger danger.'],
  },
  {
    slug: 'cpr-child',
    title: 'CPR: child (1 year to puberty)',
    summary: 'One or two hands, about a third of the chest depth, 5 breaths first if you can.',
    visual: 'cpr-child',
    group: 'Save a life now',
    coach: 'child',
    call112: 'Shout for help. If you are alone with no phone, give about 1 minute of CPR, then call 112.',
    steps: [
      { title: 'Check safety and response', detail: 'Tap and call their name. No response: shout for help, get someone to call 112.' },
      { title: 'Open the airway and check breathing', detail: 'Tilt the head back gently, lift the chin, look and listen for up to 10 seconds.' },
      { title: 'Give 5 rescue breaths if you can', detail: 'Pinch the nose, seal your mouth over theirs, breathe until the chest rises.' },
      { title: 'Push in the middle of the chest', detail: 'One hand (two for a bigger child) on the lower half of the breastbone. Press about 5 cm, a third of the chest depth, about 110 a minute.', visual: 'cpr-child' },
      { title: '30 pushes, then 2 breaths', detail: 'Keep repeating. If you can\'t give breaths, keep pushing without stopping.' },
    ],
    doNot: ['Don\'t shake the child.', 'Don\'t give up while waiting for help.'],
  },
  {
    slug: 'cpr-infant',
    title: 'CPR: baby (under 1 year)',
    summary: 'Two fingers on the middle of the chest, 4 cm deep, breaths over the mouth AND nose.',
    visual: 'cpr-infant',
    group: 'Save a life now',
    coach: 'infant',
    call112: 'Shout for help. If alone with no phone, give about 1 minute of CPR, then call 112, carrying the baby with you.',
    steps: [
      { title: 'Check response', detail: 'Flick the sole of the foot and call. Never shake a baby.' },
      { title: 'Open the airway gently', detail: 'Head in a neutral position (not tilted far back), lift the chin.' },
      { title: '5 gentle rescue breaths', detail: 'Cover the baby\'s mouth AND nose with your mouth. Small puffs, just enough for the chest to rise.' },
      { title: 'Two fingers, middle of the chest', detail: 'Just below the line between the nipples. Press about 4 cm, a third of the chest depth, about 110 a minute.', visual: 'cpr-infant' },
      { title: '30 pushes, then 2 breaths', detail: 'Keep going until help arrives or the baby breathes normally.' },
    ],
    doNot: ['Don\'t press with your whole hand.', 'Don\'t hold the baby upside down or shake them.'],
  },
  {
    slug: 'recovery-position',
    title: 'Recovery position',
    summary: 'Unconscious but breathing? Roll them on their side so they don\'t choke.',
    visual: 'recovery',
    group: 'Save a life now',
    call112: 'Call 112 once they are on their side. Keep checking their breathing until help comes.',
    steps: [
      { title: 'Arm nearest you at a right angle', detail: 'Palm up, like they are waving.', visual: 'recovery' },
      { title: 'Far hand against their cheek', detail: 'Back of their hand against the cheek nearest you, and hold it there.' },
      { title: 'Bend the far knee and roll them towards you', detail: 'Pull on the bent knee. They roll onto their side, head resting on their hand.' },
      { title: 'Tilt the head back', detail: 'So the airway stays open and anything in the mouth can drain out.' },
      { title: 'Keep watching their breathing', detail: 'If it stops, roll them on their back and start CPR.' },
    ],
    doNot: ['Don\'t leave them on their back.', 'Don\'t give food or water.', 'If you think the neck is hurt (a crash or fall), keep the head in line as you roll.'],
  },
  {
    slug: 'choking-adult',
    title: 'Choking: adult or child',
    summary: 'Can\'t cough, speak or breathe? 5 back blows, then 5 tummy thrusts.',
    visual: 'choking-adult',
    group: 'Save a life now',
    call112: 'If the blockage won\'t clear, or they become unresponsive, call 112 and start CPR.',
    steps: [
      { title: 'Ask "Are you choking?"', detail: 'If they can cough loudly, tell them to keep coughing. Stay with them.' },
      { title: '5 back blows', detail: 'Lean them forward and strike firmly between the shoulder blades with the heel of your hand.', visual: 'choking-adult' },
      { title: '5 tummy (abdominal) thrusts', detail: 'Stand behind, fist just above the belly button, other hand over it, pull sharply in and up.' },
      { title: 'Repeat', detail: 'Keep alternating 5 back blows and 5 thrusts until it comes out.' },
      { title: 'If they collapse', detail: 'Lower them to the ground, call 112, start CPR. Look in the mouth before breaths and remove anything you can see.' },
    ],
    doNot: ['Don\'t put your fingers blindly down the throat.', 'Anyone who had tummy thrusts should see a doctor afterwards.'],
  },
  {
    slug: 'choking-infant',
    title: 'Choking: baby',
    summary: 'Face down on your forearm: 5 back blows, then 5 chest thrusts with two fingers.',
    visual: 'choking-infant',
    group: 'Save a life now',
    call112: 'If it doesn\'t clear quickly, call 112. If the baby stops responding, start baby CPR.',
    steps: [
      { title: 'Face down along your forearm', detail: 'Support the head and jaw with your hand, head lower than the body.', visual: 'choking-infant' },
      { title: '5 back blows', detail: 'Firm blows between the shoulder blades with the heel of your hand.' },
      { title: 'Turn face up, 5 chest thrusts', detail: 'Two fingers in the middle of the chest, just below the nipple line, push sharply.' },
      { title: 'Repeat', detail: 'Alternate until the object comes out or the baby becomes unresponsive.' },
    ],
    doNot: ['Never give tummy thrusts to a baby.', 'Don\'t hold the baby upside down by the feet.', 'Don\'t sweep the mouth with your finger unless you can see the object.'],
  },
  {
    slug: 'bleeding',
    title: 'Heavy bleeding',
    summary: 'Press hard on the wound with a clean cloth and don\'t let go.',
    visual: 'bleeding',
    group: 'Injuries',
    call112: 'Call 112 for heavy bleeding that won\'t stop, or blood spurting.',
    steps: [
      { title: 'Protect yourself', detail: 'Use gloves or a plastic bag over your hand if you have one.' },
      { title: 'Press hard on the wound', detail: 'Clean cloth or clothing, press firmly and keep pressing for at least 10 minutes.', visual: 'bleeding' },
      { title: 'Add more cloth on top', detail: 'If blood soaks through, add more on top. Don\'t lift the first one.' },
      { title: 'Lay them down', detail: 'Raise their legs if there is no leg injury. Keep them warm.' },
      { title: 'Tourniquet only for life-threatening limb bleeding', detail: 'Only if pressure isn\'t stopping it and you know how: a wide band 5–7 cm above the wound, tightened until bleeding stops. Note the time.' },
    ],
    doNot: ['Don\'t pull out objects stuck in the wound: press around them.', 'Don\'t put powder, ash or herbs on the wound.'],
  },
  {
    slug: 'burns',
    title: 'Burns',
    summary: 'Cool running water for 20 minutes. Never oil, toothpaste or butter.',
    visual: 'burn',
    group: 'Injuries',
    call112: 'Call 112 for large burns, burns on the face, hands, feet or private parts, chemical or electrical burns, or any burn on a child.',
    steps: [
      { title: 'Stop the burning', detail: 'Get away from the heat. Burning clothes: stop, drop and roll.' },
      { title: 'Cool with running water for 20 minutes', detail: 'Cool or lukewarm water, not ice. Even late cooling helps.', visual: 'burn' },
      { title: 'Remove rings and loose clothing', detail: 'Unless it is stuck to the skin.' },
      { title: 'Cover loosely', detail: 'Cling film laid on top (not wrapped tight) or a clean, non-fluffy cloth.' },
      { title: 'Keep them warm', detail: 'Cool the burn, not the whole person.' },
    ],
    doNot: ['No oil, butter, toothpaste, eggs, palm oil or herbs.', 'Don\'t burst blisters.', 'Don\'t use ice.'],
  },
  {
    slug: 'road-crash',
    title: 'Road crash',
    summary: 'Make the scene safe, call 112, don\'t move them unless there\'s fire.',
    visual: 'road',
    group: 'Injuries',
    call112: 'Call 112 and say exactly where: road name, landmark, direction of travel.',
    steps: [
      { title: 'Protect the scene', detail: 'Park well away, hazard lights on, warning triangle or branches far behind the crash.', visual: 'road' },
      { title: 'Engines off, no smoking', detail: 'Leaking fuel can catch fire.' },
      { title: 'Check every person', detail: 'Not breathing: CPR. Breathing but unconscious: keep the head and neck in line; recovery position only if they may choke.' },
      { title: 'Stop heavy bleeding', detail: 'Firm pressure with clean cloth.' },
      { title: 'Keep them still and warm', detail: 'Talk to them, cover them, wait for help.' },
    ],
    doNot: ['Don\'t move anyone unless there is fire or other danger.', 'Don\'t remove a motorcyclist\'s helmet unless they aren\'t breathing.', 'Don\'t give food or drink.'],
  },
  {
    slug: 'seizure',
    title: 'Seizure (fit)',
    summary: 'Protect the head, clear the space, never put anything in the mouth.',
    visual: 'seizure',
    group: 'Injuries',
    call112: 'Call 112 if it lasts over 5 minutes, another starts, they are hurt, pregnant, in water, or it is their first seizure.',
    steps: [
      { title: 'Time it', detail: 'Note when it started.' },
      { title: 'Protect them', detail: 'Move hard or sharp things away, cushion the head with something soft.', visual: 'seizure' },
      { title: 'Don\'t hold them down', detail: 'Let the movements happen.' },
      { title: 'When it stops, recovery position', detail: 'Roll them on their side, check breathing, stay until they are fully awake.' },
    ],
    doNot: ['Nothing in the mouth: no spoon, finger or cloth.', 'Don\'t pour water or use smoke, ash or anointing to "wake" them.', 'Don\'t give drink until fully alert.'],
  },
  {
    slug: 'snake-bite',
    title: 'Snake bite',
    summary: 'Keep calm and still, keep the limb still, get to hospital fast.',
    visual: 'snake',
    group: 'Injuries',
    call112: 'Call 112 or go straight to the nearest hospital: antivenom is the treatment.',
    steps: [
      { title: 'Move away from the snake', detail: 'Don\'t try to catch or kill it. A photo from a safe distance helps the hospital.' },
      { title: 'Keep the person calm and still', detail: 'Moving spreads the venom faster.', visual: 'snake' },
      { title: 'Keep the bitten limb still', detail: 'Splint it loosely, about at heart level. Remove rings, watches and tight clothes.' },
      { title: 'Carry them to transport if you can', detail: 'Get to a hospital as fast as possible.' },
    ],
    doNot: ['Don\'t cut, suck, burn or apply herbs or "black stone".', 'Don\'t tie a tight tourniquet.', 'Don\'t put ice on the bite.'],
  },
  {
    slug: 'electric-shock',
    title: 'Electric shock',
    summary: 'Switch off the power before you touch them. Then check breathing.',
    visual: 'shock',
    group: 'Injuries',
    call112: 'Call 112 for any shock from a high-voltage line, or if they were unconscious, burned or have chest pain.',
    steps: [
      { title: "Don't touch them yet", detail: 'Switch off at the meter or switch. A fallen high-voltage line: stay at least 20 metres away and call 112.' },
      { title: 'Use something dry that doesn\'t conduct', detail: 'Low-voltage house current: stand on dry wood or paper and push the wire away with a dry wooden stick.', visual: 'shock' },
      { title: 'Check breathing', detail: 'Not breathing: start CPR. Breathing: recovery position.' },
      { title: 'Treat burns', detail: 'Cool with running water for 20 minutes once the power is off.' },
    ],
    doNot: ['Don\'t use anything metal or wet.', 'Don\'t go near water touching a fallen wire.'],
  },
  {
    slug: 'poison',
    title: 'Poison: kerosene, chemicals, medicines',
    summary: 'Don\'t make them vomit. No palm oil or milk. Get help fast.',
    visual: 'poison',
    group: 'Injuries',
    call112: 'Call 112 or go to hospital now. Take the bottle or packet with you.',
    steps: [
      { title: 'Find out what and how much', detail: 'Keep the container. Note the time.' },
      { title: 'Swallowed kerosene, petrol or bleach', detail: 'Don\'t make them vomit: it can burn the throat again or enter the lungs.', visual: 'poison' },
      { title: 'On the skin or in the eyes', detail: 'Rinse with lots of clean running water for 15–20 minutes.' },
      { title: 'Unconscious', detail: 'Check breathing; recovery position or CPR.' },
    ],
    doNot: ['No palm oil, milk, salt water or herbs as "antidotes".', 'Don\'t make them vomit.', 'Keep kerosene and medicines out of children\'s reach, never in drink bottles.'],
  },
  {
    slug: 'heat-and-fainting',
    title: 'Fainting and heat illness',
    summary: 'Lay them down, raise the legs, get them cool. Confusion means emergency.',
    visual: 'heat',
    group: 'Injuries',
    call112: 'Call 112 if they are confused, very hot and not sweating, have a seizure, or don\'t wake up quickly.',
    steps: [
      { title: 'Fainted: lay them flat, raise the legs', detail: 'Most people wake within a minute.', visual: 'heat' },
      { title: 'Move to shade, loosen clothing', detail: 'Fan them and wet the skin with cool water.' },
      { title: 'Small sips of water if fully awake', detail: 'Never give drink to someone drowsy.' },
      { title: 'Heat stroke is an emergency', detail: 'Hot skin, confusion or collapse: cool them fast (wet cloths, fanning, cool water) while waiting for help.' },
    ],
    doNot: ['Don\'t give drink to someone not fully awake.', 'Don\'t let them stand up quickly.'],
  },
  {
    slug: 'fire-escape',
    title: 'Fire at home',
    summary: 'Get out, stay low, close doors behind you. Never go back in.',
    visual: 'fire',
    group: 'Stay safe',
    call112: 'Call 112 once you are outside.',
    steps: [
      { title: 'Shout "Fire!" and get everyone out', detail: 'Don\'t stop for belongings.', visual: 'fire' },
      { title: 'Stay low under smoke', detail: 'Crawl if you must; the cleaner air is near the floor.' },
      { title: 'Feel doors before opening', detail: 'Hot door: use another way out. Close doors behind you to slow the fire.' },
      { title: 'Gas cylinder leak or fire', detail: 'Turn off the valve if safe. Don\'t switch lights on or off. Get out.' },
      { title: 'Clothes on fire', detail: 'Stop, drop to the ground, cover your face, roll.' },
    ],
    doNot: ['Never go back inside.', 'Don\'t use water on an oil or electrical fire.', 'Don\'t use a lift.'],
  },
  {
    slug: 'flood',
    title: 'Flood',
    summary: 'Never walk or drive into moving water. Get to high ground.',
    visual: 'flood',
    group: 'Stay safe',
    call112: 'Call 112 if someone is trapped or swept away. Don\'t go in after them.',
    steps: [
      { title: 'Move to high ground early', detail: 'Take documents, phone, medicines, water.', visual: 'flood' },
      { title: 'Switch off power at the meter', detail: 'If it is safe and dry to reach.' },
      { title: 'Avoid flood water', detail: 'Ankle-deep moving water can knock you down; 30 cm can float a car. It can hide holes and live wires.' },
      { title: 'Help from the bank', detail: 'Throw a rope, pole or something that floats. Don\'t jump in.' },
    ],
    doNot: ['Don\'t drive through flooded roads.', 'Don\'t drink flood water or eat food it touched.'],
  },
  {
    slug: 'robbery-kidnap',
    title: 'Robbery or kidnapping',
    summary: 'Your life matters more than things. Comply, stay calm, use silent SOS.',
    visual: 'robbery',
    group: 'Stay safe',
    call112: 'When it is safe, call 112. If you can do it secretly, use silent SOS or your panic PIN.',
    steps: [
      { title: 'Don\'t resist', detail: 'Hand over what they ask for. Things can be replaced.', visual: 'robbery' },
      { title: 'Stay calm, move slowly', detail: 'Tell them before you move: "I\'m taking my phone out now."' },
      { title: 'Silent SOS if you safely can', detail: 'Hold the Sentinel tab, or enter your panic PIN. It looks like nothing happened on your screen.' },
      { title: 'Notice details', detail: 'Faces, voices, words, tattoos, vehicle, plate, direction. Write them down after.' },
      { title: 'If taken', detail: 'Stay calm, cooperate, eat and drink when offered, don\'t try to escape unless you are sure you can get away safely.' },
    ],
    doNot: ['Don\'t argue or make sudden moves.', 'Don\'t chase them.', 'Don\'t post details online until the police say it is safe.'],
  },
];

export const LESSON_GROUPS: Lesson['group'][] = ['Save a life now', 'Injuries', 'Stay safe'];

export function lessonBySlug(slug: string): Lesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}

/** CPR coach settings per age (beats per minute in the guideline range 100–120). */
export const COACH = {
  adult: { bpm: 110, pushes: 30, breaths: 2, depth: '5–6 cm', hands: 'Both hands, middle of the chest', handsOnlyDefault: true },
  child: { bpm: 110, pushes: 30, breaths: 2, depth: 'about 5 cm', hands: 'One or two hands', handsOnlyDefault: false },
  infant: { bpm: 110, pushes: 30, breaths: 2, depth: 'about 4 cm', hands: 'Two fingers, just below the nipple line', handsOnlyDefault: false },
} as const;

export type CoachAge = keyof typeof COACH;

/** Milliseconds between beats for a beats-per-minute rate. */
export function beatMs(bpm: number): number {
  return Math.round(60000 / bpm);
}
