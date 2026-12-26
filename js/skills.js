// What buttons buy, and what patches do. Gains are small on purpose: skill still decides a fight.
export const SKILLS = {
  soft: { b: 0, n: 'Soft paws', c: 6, s: 'You move faster while sneaking and make half the noise.' },
  tug: { b: 0, n: 'Long arms', c: 6, s: 'Pull bears down off a ledge from below, or out of the open from inside cover.' },
  bells: { b: 0, n: 'Rattle buttons', c: 5, s: 'Slingshot lures ring further, and bears search the spot for longer.' },
  strong: { b: 0, n: 'Strong arms', c: 8, s: 'Hug the big ones from behind too: mallets and shields.' },
  lav: { b: 0, n: 'Lavender shot', c: 8, s: 'Heavy attack while aiming fires lavender. Calm bears fall asleep where they stand.' },
  chain: { b: 0, n: 'Hug chain', c: 10, s: 'After a hug, press again to reach the next unaware bear.' },
  bomb: { b: 0, n: 'Fluff bomb', c: 10, s: 'Comfort Crush while sneaking throws up a cloud of fluff. Bears inside lose track of you.' },
  double: { b: 0, n: 'Group hug', c: 13, need: 'chain', s: 'Land on two bears at once, and chain one hug further.' },
  thread: { b: 1, n: 'Stronger thread', c: 6, s: 'Blocking costs a quarter less thread.' },
  plunge: { b: 1, n: 'Falling star', c: 8, s: 'Light attack in mid-air drives you straight down. Everyone under you feels it.' },
  quick: { b: 1, n: 'Quick paws', c: 8, s: 'A slightly longer window for perfect parries.' },
  stare: { b: 1, n: 'Stare down', c: 10, s: 'Win a standoff and the bears watching are stunned.' },
  heart: { b: 1, n: 'Full heart', c: 10, s: 'Comfort Crush and Seam Rip fill a third faster.' },
  follow: { b: 1, n: 'Follow-through', c: 12, s: 'Breaking a guard gives back thread and a little stuffing.' },
  hp1: { b: 2, n: 'Extra stuffing', c: 6, s: '15 more health.' }, hp2: { b: 2, n: 'More stuffing', c: 12, need: 'hp1', s: '15 more health.' }, hp3: { b: 2, n: 'Even more stuffing', c: 18, need: 'hp2', s: '15 more health.' },
  picnic: { b: 2, n: 'Picnic', c: 8, s: 'Out of a fight you recover twice as fast, all the way to full.' },
  spring: { b: 2, n: 'Spring heels', c: 8, s: 'Climb higher ledges and run a little faster.' },
  pocket: { b: 2, n: 'Patch pocket', c: 13, s: 'Wear a third patch.' },
  wind: { b: 2, n: 'Second wind', c: 15, need: 'hp1', s: 'Once per rest, get back up when you come undone.' }
};
/** Sashes are only for looks. ok: [have, need]. */
export const SASHES = { plain: { n: 'Plain sash', s: 'The one you woke up in.', c: '#e6dcc6' }, sky: { n: 'Sky sash', s: 'For 4 rosettes.', c: '#3f7fc0' }, leaf: { n: 'Leaf sash', s: 'For cutting every ribbon stand.', c: '#4d8f52' }, berry: { n: 'Berry sash', s: 'For giving Big Red a hug.', c: '#b02a3a' }, gold: { n: 'Gold sash', s: 'For every golden button in the house.', c: '#e2a733' }, ink: { n: 'Ink sash', s: 'For 24 rosettes.', c: '#1c1a24' }, plum: { n: 'Plum sash', s: 'From the dyer in the Hollow.', c: '#7a3f8f', buy: 14 }, rose: { n: 'Rose sash', s: 'From the dyer in the Hollow.', c: '#d56a9a', buy: 18 }, dawn: { n: 'Dawn sash', s: 'For seeing three night watches through.', c: '#e8935a' }, pearl: { n: 'Pearl sash', s: 'For telling the whole story twice.', c: '#dfe4f2' } };
export const BRANCH = ['Quiet', 'Blade', 'Stuffing'];
export const PATCHES = {
  quiet: { n: 'Quiet paws', s: 'Everything you do makes a third less noise.', c: '#5b6f9a' }, thorny: { n: 'Thorny', s: 'Bears that hit you get pricked.', c: '#4d7f4f' }, lucky: { n: 'Lucky button', s: 'Every second bear drops an extra button.', c: '#d9a83a' },
  steady: { n: 'Steady paws', s: 'Time slows while you aim the slingshot.', c: '#8a5831' }, magpie: { n: 'Magpie', s: 'Carry three more slingshot buttons.', c: '#2f2f3a' }, loose: { n: 'Loose seams', s: 'Deal a fifth more damage. Take a fifth more too.', c: '#a01019' },
  warm: { n: 'Warm heart', s: 'Every hug mends you.', c: '#d8607a' }, night: { n: 'Nightcap', s: 'Bears notice you a fifth more slowly.', c: '#3a2f6a' }, lantern: { n: 'Lantern heart', s: 'Below a third of your health, you hit a quarter harder.', c: '#d98a2a' },
  walnut: { n: 'Walnut shell', s: 'The first blow to land in every fight does half the harm.', c: '#8a5a30' }, maple: { n: 'Maple leaf', s: 'Stand still for a moment and your next hit does half as much again.', c: '#b8322c' }
};
