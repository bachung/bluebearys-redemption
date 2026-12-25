// What buttons buy, and what patches do. Gains are small on purpose: skill still decides a fight.
export const SKILLS = {
  soft: { b: 0, n: 'Soft paws', c: 4, s: 'You move faster while sneaking and make half the noise.' },
  tug: { b: 0, n: 'Long arms', c: 4, s: 'Pull bears down off a ledge from below, or out of the open from inside cover.' },
  bells: { b: 0, n: 'Rattle buttons', c: 3, s: 'Slingshot lures ring further, and bears search the spot for longer.' },
  strong: { b: 0, n: 'Strong arms', c: 5, s: 'Hug the big ones from behind too: mallets and shields.' },
  lav: { b: 0, n: 'Lavender shot', c: 5, s: 'Heavy attack while aiming fires lavender. Calm bears fall asleep where they stand.' },
  chain: { b: 0, n: 'Hug chain', c: 6, s: 'After a hug, press again to reach the next unaware bear.' },
  bomb: { b: 0, n: 'Fluff bomb', c: 6, s: 'Comfort Crush while sneaking throws up a cloud of fluff. Bears inside lose track of you.' },
  double: { b: 0, n: 'Group hug', c: 8, need: 'chain', s: 'Land on two bears at once, and chain one hug further.' },
  thread: { b: 1, n: 'Stronger thread', c: 4, s: 'Blocking costs a quarter less thread.' },
  plunge: { b: 1, n: 'Falling star', c: 5, s: 'Light attack in mid-air drives you straight down. Everyone under you feels it.' },
  quick: { b: 1, n: 'Quick paws', c: 5, s: 'A slightly longer window for perfect parries.' },
  stare: { b: 1, n: 'Stare down', c: 6, s: 'Win a standoff and the bears watching are stunned.' },
  heart: { b: 1, n: 'Full heart', c: 6, s: 'Comfort Crush and Seam Rip fill a third faster.' },
  follow: { b: 1, n: 'Follow-through', c: 7, s: 'Breaking a guard gives back thread and a little stuffing.' },
  hp1: { b: 2, n: 'Extra stuffing', c: 4, s: '15 more health.' }, hp2: { b: 2, n: 'More stuffing', c: 7, need: 'hp1', s: '15 more health.' }, hp3: { b: 2, n: 'Even more stuffing', c: 11, need: 'hp2', s: '15 more health.' },
  picnic: { b: 2, n: 'Picnic', c: 5, s: 'Out of a fight you recover twice as fast, all the way to full.' },
  spring: { b: 2, n: 'Spring heels', c: 5, s: 'Climb higher ledges and run a little faster.' },
  pocket: { b: 2, n: 'Patch pocket', c: 8, s: 'Wear a third patch.' },
  wind: { b: 2, n: 'Second wind', c: 9, need: 'hp1', s: 'Once per rest, get back up when you come undone.' }
};
export const BRANCH = ['Quiet', 'Blade', 'Stuffing'];
export const PATCHES = {
  quiet: { n: 'Quiet paws', s: 'Everything you do makes a third less noise.', c: '#5b6f9a' }, thorny: { n: 'Thorny', s: 'Bears that hit you get pricked.', c: '#4d7f4f' }, lucky: { n: 'Lucky button', s: 'Every second bear drops an extra button.', c: '#d9a83a' },
  steady: { n: 'Steady paws', s: 'Time slows while you aim the slingshot.', c: '#8a5831' }, magpie: { n: 'Magpie', s: 'Carry three more slingshot buttons.', c: '#2f2f3a' }, loose: { n: 'Loose seams', s: 'Deal a fifth more damage. Take a fifth more too.', c: '#a01019' },
  warm: { n: 'Warm heart', s: 'Every hug mends you.', c: '#d8607a' }, night: { n: 'Nightcap', s: 'Bears notice you a fifth more slowly.', c: '#3a2f6a' }
};
