// More of them: who else stands with each group, and who comes running to a camp once the alarm is up.
import { CAMPS, STRAYS } from './camps.js';
export const CREW = {
  toys: [{ t: 'cub', p: [-1.5, 40.5], doze: true, yaw: -1.3 }],
  drip: [{ t: 'brawler', p: [-44, 25.5], y: 0.47, yaw: 4.1, turn: 0.8 }, { t: 'cub', p: [-45.5, 28.5], y: -0.4, yaw: 1.8, turn: 0.7 }],
  suds: [{ t: 'cub', p: [-49.5, 28.5], y: -0.4, yaw: 1.2, turn: 0.9 }, { t: 'brawler', p: [-50.5, 22], y: -0.4, yaw: -0.3, turn: 0.6 }],
  path: [{ t: 'brawler', p: [52, 35], y: -0.36, yaw: 0.8, turn: 0.9 }, { t: 'thrower', p: [46.5, 27], y: -0.03, yaw: 0.1, turn: 0.7 }],
  chat: [{ t: 'brawler', p: [70, 29], y: 0.03, yaw: 1.5, turn: 1 }, { t: 'brawler', p: [70.5, 31.5], yaw: -2.2, turn: 0.8 }],
  gift: [{ t: 'cub', p: [90.5, 34], y: 0.02, way: [[90.5, 34], [91, 30]] }, { t: 'cub', p: [89, 32], y: 0.07, doze: true, yaw: -0.6 }, { t: 'jest', p: [88, 36], box: true, yaw: 1.6 }],
  gate: [{ t: 'brawler', p: [69, -9.5], y: -0.08, yaw: 3.3, turn: 0.7 }, { t: 'shield', p: [71, -1.5], way: [[71, -1.5], [73, 2.5]] }],
  studs: [{ t: 'cub', p: [5.5, -16], yaw: -0.9, turn: 1 }],
  flue: [{ t: 'brawler', p: [25.5, -15], y: -1.98, yaw: -2.7, turn: 0.9 }],
  crumbs: [{ t: 'cub', p: [-67, -13.5], y: 5.2, doze: true, yaw: 2.7 }, { t: 'brawler', p: [-60, -13.5], y: 5.2, yaw: 0.9, turn: 0.7 }, { t: 'shield', p: [-68, -20.5], y: 5.2, yaw: 0.8, turn: 1.1 }],
  mop: [{ t: 'brawler', p: [-60.5, -4.5], way: [[-60.5, -4.5], [-63, -1.5]] }, { t: 'cub', p: [-56, -4], doze: true, yaw: -2.4 }],
  platform: [{ t: 'cub', p: [-37.5, -47], y: 0.95, doze: true, yaw: -1.1 }],
  hill: [{ t: 'brawler', p: [-26, -57], y: 5, yaw: -1.9, turn: 0.7 }, { t: 'blade', p: [-26, -55], y: 5, yaw: 0.7, turn: 0.8 }],
  dust: [{ t: 'brawler', p: [4, -42], y: 5, yaw: 5.6, turn: 1 }, { t: 'cub', p: [7.5, -52.5], y: 5, doze: true, yaw: -0.1 }],
  tub: [{ t: 'brawler', p: [-74.5, 78], y: 3.72, way: [[-74.5, 78], [-72, 75.5]] }],
  ridge: [{ t: 'cub', p: [5.5, -73.5], y: 10.19, yaw: -2.6, turn: 0.8 }],
  step: [{ t: 'brawler', p: [34.5, -69], y: 5, way: [[34.5, -69], [31, -67]] }, { t: 'cub', p: [31, -69], y: 5, doze: true, yaw: 1.2 }],
  shore: [{ t: 'shield', p: [-62.5, 90.5], yaw: 0.9, turn: 1 }],
  sofa: [{ t: 'brawler', p: [-2.5, 79.5], way: [[-2.5, 79.5], [1.5, 78.5]] }, { t: 'jest', p: [-8.5, 83.5], box: true, yaw: 5.3 }],
  road: [{ t: 'brawler', p: [165, 40], y: 4.95, yaw: 3.1, turn: 1 }, { t: 'cub', p: [168, 40], y: 6.07, yaw: 0.6, turn: 0.8 }, { t: 'gun', p: [167, 43], y: 5.75, yaw: 0.3, turn: 0.6 }],
  ford: [{ t: 'brawler', p: [157, 64.5], y: 0.41, yaw: 1.1, turn: 0.7 }, { t: 'blade', p: [155.5, 62], y: 0.28, yaw: 0.7, turn: 0.9 }],
  henge: [{ t: 'blade', p: [211, -8], y: 4.6, yaw: 0.5, turn: 0.6 }, { t: 'brawler', p: [208.5, -9], y: 4.6, yaw: 3, turn: 0.7 }],
  horse: [{ t: 'brawler', p: [208, 72.5], y: 4.2, yaw: -2.2, turn: 0.7 }, { t: 'shield', p: [204.5, 76.5], y: 4.2, yaw: 2.9, turn: 0.9 }, { t: 'thrower', p: [204.5, 73], y: 4.2, yaw: 2.5, turn: 0.9 }],
  needle: [{ t: 'brawler', p: [164, -46.5], y: 1.86, yaw: 1.3, turn: 0.9 }, { t: 'blade', p: [166.5, -47.5], y: 1.69, yaw: -0.3, turn: 0.6 }],
  bridge: [{ t: 'brawler', p: [156, -66], y: 1.38, yaw: -0.3, turn: 1 }, { t: 'cub', p: [155.5, -60], y: 1.37, yaw: 1.6, turn: 0.7 }],
  spools: [{ t: 'brawler', p: [175, -135], y: 2.56, yaw: -1.2, turn: 0.8 }, { t: 'cub', p: [174, -132], y: 2.93, doze: true, yaw: -1.8 }],
  lane: [{ t: 'crow', p: [163.5, 108.5], y: 0.04, pose: true, yaw: 2.4 }, { t: 'brawler', p: [165, 110.5], y: 0.99, yaw: 0.4, turn: 0.7 }],
  gourds: [{ t: 'brawler', p: [162.5, 145.5], y: 0.6, yaw: 0.4, turn: 0.9 }, { t: 'crow', p: [163.5, 154], y: 0.87, pose: true, yaw: 2.7 }, { t: 'cub', p: [166.5, 154], y: 1.97, doze: true, yaw: -2.7 }],
  stile: [{ t: 'lance', p: [193.5, 169], y: 1.49, yaw: 2.4, turn: 0.7 }, { t: 'cub', p: [190.5, 169], y: 1.87, yaw: 5.2, turn: 0.6 }],
  dunes: [{ t: 'brawler', p: [240.5, 59], y: 1.79, yaw: -2.7, turn: 1.1 }, { t: 'cub', p: [238.5, 53], y: 2.09, way: [[238.5, 53], [241.5, 53]] }],
  tide: [{ t: 'cub', p: [283, 38], y: 0.45, doze: true, yaw: 0.2 }, { t: 'gun', p: [281.5, 44], y: 0.56, yaw: 5.4, turn: 0.9 }, { t: 'brawler', p: [286.5, 41], y: 0.28, yaw: -1.2, turn: 0.7 }],
  pier: [{ t: 'brawler', p: [304.5, 51.5], y: 0.55, yaw: 1.2, turn: 0.8 }, { t: 'cub', p: [297.5, 50], y: 0.55, doze: true, yaw: 1.6 }],
  shelf: [{ t: 'brawler', p: [-25.5, 96.5], yaw: 2.9, turn: 0.9 }, { t: 'cub', p: [-20.5, 94], way: [[-20.5, 94], [-20, 98.5]] }, { t: 'gun', p: [-24, 98.5], yaw: 0.2, turn: 0.7 }],
  soap: [{ t: 'cub', p: [-53, 36], doze: true, yaw: 0.6 }, { t: 'brawler', p: [-53, 40], way: [[-53, 40], [-53, 44]] }],
  bench: [{ t: 'brawler', p: [50.5, 44.5], yaw: 0.5, turn: 1 }],
  yard: [{ t: 'brawler', p: [68, -21], way: [[68, -21], [68, -26]] }],
  counter: [{ t: 'brawler', p: [-70, -35.5], y: 7, yaw: 5.3, turn: 0.9 }],
  mat: [{ t: 'brawler', p: [-50, 74.5], yaw: 0, turn: 1 }]
};
/** Out on the road, past the first few lands: enough of them to stand round you. */
export const ROAD = {
  flue: [{ t: 'shield', p: [26, -19], y: -2.6, yaw: -0.8, turn: .8 }],
  crumbs: [{ t: 'thrower', p: [-63.5, -16.5], y: 5.2, yaw: -1.2, turn: .8 }],
  mop: [{ t: 'blade', p: [-56, -6.5], y: 0, yaw: -1.3, turn: .8 }],
  platform: [{ t: 'brawler', p: [-40, -41], y: 0, yaw: 1, turn: .8 }, { t: 'thrower', p: [-37.5, -41], y: 0, yaw: -1, turn: .8 }],
  hill: [{ t: 'shield', p: [-28, -57], y: 5, yaw: 1.4, turn: .8 }, { t: 'cub', p: [-27, -58.5], y: 5, yaw: 0.3, turn: .8 }],
  dust: [{ t: 'thrower', p: [10, -47], y: 5, yaw: 2.7, turn: .8 }],
  tub: [{ t: 'shield', p: [-71, 77], y: 3.72, yaw: -1, turn: .8 }],
  ridge: [{ t: 'brawler', p: [3.5, -76.5], y: 9.33, yaw: -2.9, turn: .8 }, { t: 'shield', p: [4.5, -78.5], y: 8.89, yaw: -1.1, turn: .8 }],
  step: [{ t: 'blade', p: [33, -70], y: 5, yaw: 0.3, turn: .8 }],
  shore: [{ t: 'brawler', p: [-63, 93], y: 0.3, yaw: 2.7, turn: .8 }, { t: 'thrower', p: [-61, 92], y: 0.3, yaw: -1.9, turn: .8 }],
  sofa: [{ t: 'blade', p: [-7, 81.5], y: 0, yaw: 2.6, turn: .8 }],
  road: [{ t: 'blade', p: [164.5, 37], y: 4.29, yaw: 0, turn: .8 }, { t: 'brawler', p: [166, 38], y: 5.03, yaw: -1.2, turn: .8 }],
  ford: [{ t: 'cub', p: [158.5, 65.5], y: 0.56, yaw: -2.7, turn: .8 }, { t: 'brawler', p: [160.5, 64], y: 0.67, yaw: -1.5, turn: .8 }],
  henge: [{ t: 'thrower', p: [207, -11.5], y: 4.6, yaw: 1, turn: .8 }, { t: 'brawler', p: [208, -6.5], y: 4.6, yaw: 2.9, turn: .8 }],
  horse: [{ t: 'blade', p: [204.5, 70.5], y: 4.19, yaw: 0.6, turn: .8 }, { t: 'cub', p: [206.5, 71], y: 4.2, yaw: -1, turn: .8 }],
  needle: [{ t: 'thrower', p: [167.5, -46], y: 1.33, yaw: -1.5, turn: .8 }, { t: 'brawler', p: [164.5, -44], y: 1.64, yaw: 2.5, turn: .8 }],
  bridge: [{ t: 'blade', p: [154, -62], y: 0.93, yaw: 1.6, turn: .8 }, { t: 'brawler', p: [155, -64], y: 1.23, yaw: 0.2, turn: .8 }],
  spools: [{ t: 'shield', p: [171, -132.5], y: 4.04, yaw: 1.4, turn: .8 }, { t: 'thrower', p: [169.5, -134.5], y: 4.12, yaw: 0.9, turn: .8 }],
  lane: [{ t: 'shield', p: [164.5, 107], y: 0.12, yaw: -0.1, turn: .8 }, { t: 'thrower', p: [167.5, 109], y: 0.22, yaw: -1.5, turn: .8 }],
  gourds: [{ t: 'thrower', p: [166, 149.5], y: 1.99, yaw: -0.6, turn: .8 }, { t: 'blade', p: [163.5, 152], y: 1.1, yaw: 2.2, turn: .8 }],
  stile: [{ t: 'shield', p: [196.5, 166.5], y: 1.35, yaw: -0.6, turn: .8 }],
  dunes: [{ t: 'shield', p: [240, 56.5], y: 1.91, yaw: -2.5, turn: .8 }, { t: 'blade', p: [238, 57], y: 1.84, yaw: 2.6, turn: .8 }],
  tide: [{ t: 'shield', p: [284, 42], y: 0.44, yaw: 3.1, turn: .8 }, { t: 'thrower', p: [282, 42], y: 0.54, yaw: 2.2, turn: .8 }],
  pier: [{ t: 'shield', p: [302, 49], y: 0.55, yaw: 0.1, turn: .8 }],
  shelf: [{ t: 'shield', p: [-23, 97], y: 0, yaw: -2.7, turn: .8 }]
};
/** These only come if somebody blows the horn. A camp taken quietly never meets them. */
export const HELP = {
  till: ['brawler', 'brawler'], loft: ['brawler', 'blade'], soap: ['shield', 'brawler', 'thrower'], bench: ['brawler', 'blade', 'cub'], ring: ['brawler', 'brawler', 'shield'], tree: ['brawler', 'brawler', 'blade'], counter: ['brawler', 'blade'], field: ['brawler', 'shield'],
  pots: ['brawler', 'sledger', 'brawler'], mat: ['brawler', 'shield'], picnic: ['brawler', 'lance', 'cub'], wheels: ['brawler', 'brawler', 'lance'], stock: ['brawler', 'blade', 'brawler'], mill: ['brawler', 'brawler', 'blade'], cradle: ['brawler', 'snare', 'brawler'],
  lookout: ['brawler', 'blade', 'shield'], crow: ['brawler', 'crow', 'brawler'], barn: ['brawler', 'lance', 'brawler'], sails: ['brawler', 'blade', 'shield'], castle: ['brawler', 'shield', 'blade', 'brawler'], chairs: ['brawler', 'blade', 'brawler'], ship: ['brawler', 'blade', 'shield']
};
for (const k in CREW) (CAMPS[k] || STRAYS[k]).squad.push(...CREW[k]);
for (const k in ROAD) STRAYS[k].squad.push(...ROAD[k]);
for (const k in HELP) CAMPS[k].help = HELP[k];
