// Who is where, what they are doing, and what there is to find.
const PI = Math.PI;
/** Every camp: middle, size, who keeps it, and what comes back with it. p: [x, z], y: floor to look for. way: patrol points, with an optional way to face. */
export const CAMPS = {
  till: { name: 'The Till', at: [18, 0, 38], r: 10, rest: [9.7, 0, 27.6, 0], gain: { arms: 'sling', stance: 'ribbon', buttons: 6 }, say: 'Free the bears at the Till', back: 'The shop is open again.', tell: ['Shopkeeper', 'It was all over Big Red’s paws. He only wanted to come in and sit down.'], squad: [
    { t: 'brawler', p: [11.4, 36.0], way: [[11.4, 36.0, 0], [16.6, 36.9], [20.6, 32.4, -.6], [15.4, 28.6]] }, { t: 'brawler', p: [17.4, 40.6], yaw: PI, turn: .7 }, { t: 'brawler', p: [21.2, 42.6], doze: true, yaw: 2.4 }, { t: 'thrower', p: [12.6, 47.4], y: 5, yaw: PI, turn: .5 } ] },
  loft: { name: 'The High Shelf', at: [-23.2, 7, 49], r: 8.5, rest: [-28, 7, 45, 2.2], gain: { arms: 'twin', buttons: 8 }, say: 'Climb to the High Shelf', back: 'Books in order. Mostly.', tell: ['Shelf bear', 'The girl upstairs was knitting him a scarf, you know. Red wool. She had not finished it.'], squad: [
    { t: 'blade', p: [-22.8, 49.4], y: 7, yaw: .4, turn: 1.1 }, { t: 'brawler', p: [-20, 50.0], y: 7, way: [[-19.6, 49.0, 1.5], [-25.8, 49.9], [-26.0, 47.6, -2.6]] }, { t: 'gun', p: [-21.0, 51.0], y: 7, yaw: -2.1, turn: .5 }, { t: 'cub', p: [-20.3, 47.6], y: 7, way: [[-20.8, 47.0], [-24.6, 47.2]] }, { t: 'cub', p: [-20.9, 46.6], y: 7, way: [[-21.6, 47.4], [-25.2, 48.4]] }, { t: 'cub', p: [-26.0, 52.9], y: 7, doze: true },
    { t: 'brawler', p: [-16.2, 40.8], y: 0, way: [[-16.2, 40.8, PI], [-19.0, 41.0, PI]] }, { t: 'thrower', p: [-21.6, 40.4], y: 0, yaw: PI, turn: .8 } ] },
  soap: { name: 'The Soap Works', at: [-50.3, .1, 40.4], r: 9.5, rest: [-43.6, -.4, 47.6, 2.6], gain: { buttons: 9 }, say: 'Quiet the Soap Works', back: 'The water runs nearly clear.', tell: ['Laundry bear', 'We tried to wash it out of him. It got in the water. Then it got in us.'], squad: [
    { t: 'shield', p: [-50.3, 38.4], yaw: PI, turn: .8 }, { t: 'thrower', p: [-54.8, 38.2], way: [[-54.8, 38.2], [-47.2, 38.4], [-46.8, 42.4, 0]] }, { t: 'shield', p: [-44.2, 40.6], way: [[-44.0, 40.4, 1.2], [-42.8, 38.2], [-46.6, 38.2]] }, { t: 'thrower', p: [-51.2, 42.8], doze: true, yaw: 1.1 }, { t: 'brawler', p: [-59.0, 45.6], way: [[-59.2, 46.0], [-59.4, 37.4, 1.2]] } ] },
  bench: { name: 'The Potting Bench', at: [54, 0, 51.4], r: 10, rest: [46.6, 0, 52.4, 1.6], gain: { buttons: 9 }, say: 'Clear the Potting Bench', back: 'Something might grow here now.', tell: ['Gardener', 'Big Red used to have the seat by the window. Then everybody moved down one.'], squad: [
    { t: 'hammer', p: [54.6, 50.6], yaw: PI, turn: 1 }, { t: 'shield', p: [50.4, 47.4], way: [[50.4, 47.2, PI], [57.6, 48.2], [59.4, 51.6, 1.4]] }, { t: 'brawler', p: [49.0, 57.1], way: [[48.8, 57.1], [57.2, 56.6, 0]] }, { t: 'jest', p: [57.4, 53.4], box: true, yaw: 2.6 }, { t: 'thrower', p: [52.6, 58.1], y: 3.4, yaw: 2.3, turn: .4 } ] },
  ring: { name: 'Toadstool Ring', at: [94, 1.1, 14], r: 9.5, rest: [86.8, .8, 21.0, 1.9], gain: { buttons: 10 }, say: 'Break up the Toadstool Ring', back: 'Every stool has a sitter.', tell: ['Toadstool bear', 'He asked who would sit next to him. We all looked at the floor. I think about that.'], squad: [
    { t: 'blade', p: [94.6, 13.0], yaw: 1.7, turn: 1.1 }, { t: 'blade', p: [97.0, 21.2], way: [[95.0, 21.5], [97.0, 21.2, 0], [100.4, 15.8]] }, { t: 'gun', p: [93.0, 9.6], yaw: PI, turn: .7 }, { t: 'jest', p: [98.6, 12.0], box: true, yaw: -1.6 }, { t: 'cub', p: [97.2, 14.6], way: [[97.2, 14.6], [92.6, 11.6]] }, { t: 'cub', p: [94.6, 18.4], way: [[94.6, 18.4], [96.8, 16.4]] }, { t: 'cub', p: [97.2, 18.6], doze: true } ] },
  yard: { name: 'The Courtyard', at: [72, 0, -24], r: 13, rest: [72, 0, -15.4, PI], gain: { buttons: 14 }, say: 'Take the Courtyard', back: 'The gate stays open.', tell: ['Sentry', 'It is only him in there. That is the whole fort. One bear on his own.'], squad: [
    { t: 'brawler', p: [67.6, -23.4], way: [[67.4, -23.2], [76.6, -23.4], [76.8, -28.8, PI]] }, { t: 'gun', p: [59.8, -28.6], y: 2.4, yaw: 2.5, turn: .5 }, { t: 'gun', p: [84.2, -18.2], y: 2.4, yaw: -.7, turn: .5 }, { t: 'shield', p: [72, -32.4], way: [[72, -32.4, 0], [67.7, -32.6, .3], [72, -32.4, 0], [76.4, -32.6, -.3]] }, { t: 'blade', p: [62.0, -24.4], way: [[61.6, -24.0], [66.0, -29.0], [70.6, -28.6, 0]] }, { t: 'hammer', p: [79.0, -28.9], yaw: 2.4, turn: .9 } ], next: ['jest', 'brawler', 'thrower'] },
  // further out, and not asked for: the story goes on without these three
  counter: { name: 'The Worktop', side: true, at: [-64, 7, -39.5], r: 11, rest: [-50.0, 7, -37.0, -1.6], gain: { buttons: 12 }, say: 'Clear the Worktop', back: 'Somebody has put the kettle on. Properly, this time.', tell: ['Kitchen bear', 'It whistles and we all look. Every time. We are not proud of it.'], squad: [
    { t: 'shield', p: [-63.6, -37.6], y: 7, way: [[-63.6, -37.6, 0], [-60.4, -39.6], [-60.8, -43.6, PI]] }, { t: 'hammer', p: [-71.6, -38.6], y: 7, yaw: 1.5, turn: .8 }, { t: 'thrower', p: [-77.4, -32.8], y: 7, yaw: .6, turn: .8 }, { t: 'cub', p: [-73.6, -43.4], y: 7, way: [[-73.6, -43.4], [-73.4, -38.4]] }, { t: 'cub', p: [-60.4, -41.6], y: 7, doze: true, yaw: -2 }, { t: 'brawler', p: [-54.0, -37.0], y: 7, doze: true, yaw: -1.2 } ] },
  express: { name: 'The Night Express', side: true, at: [-27, 0, -42], r: 17, rest: [-42.9, 1.2, -39.0, 1.6], gain: { buttons: 14 }, say: 'Board the Night Express', back: 'All change. Mind the gap.', tell: ['Guard', 'We could not work out how to get off, so we said it was a camp.'], squad: [   // places on a wagon are counted from its middle, with the engine ahead
    { t: 'brawler', car: 1, p: [-1.0, 1.5], yaw: PI, turn: .9 }, { t: 'shield', car: 2, p: [.9, 1.9], way: [[1.2, 1.9], [-1.3, -1.7]] }, { t: 'brawler', car: 2, p: [-1.3, -.2], doze: true, yaw: 1.2 }, { t: 'jest', car: 3, p: [1.35, -1.7], box: true, yaw: 2.4 }, { t: 'cub', car: 3, p: [-1.5, -1.9], way: [[-1.5, -2.0], [-1.5, .4]] }, { t: 'thrower', car: 4, p: [-.7, 1.95], yaw: .3, turn: .8 }, { t: 'gun', car: 4, p: [0, -.35], y: 3.55, yaw: 0, turn: .7 } ] },
  field: { name: 'The Paper Airfield', side: true, at: [31, 5, -48], r: 10.5, rest: [27.4, 5, -36.6, 2.6], gain: { buttons: 14 }, say: 'Ground the Paper Airfield', back: 'All planes down. Homework handed in.', tell: ['Pilot', 'From up there you all looked so small. Then I remembered we are all small.'], squad: [
    { t: 'pilot', p: [31, -48], y: 5, fly: 0 }, { t: 'pilot', p: [31, -48], y: 5, fly: 1 }, { t: 'gun', p: [36, -53.4], y: 8.05, yaw: -.5, turn: .7 }, { t: 'brawler', p: [27.0, -46.4], y: 5, way: [[26.6, -46.4], [36.4, -46.8, .4], [35.2, -50.2]] }, { t: 'blade', p: [24.4, -51.4], y: 5, yaw: -1.4, turn: 1 }, { t: 'thrower', p: [37.4, -49.4], y: 5, yaw: -1.2, turn: .9 }, { t: 'cub', p: [30.6, -41.4], y: 5, way: [[30.6, -41.4], [34.6, -40.6]] } ] },
  pots: { name: 'The Chimney Pots', side: true, at: [29, 6.2, -87], r: 11, rest: [16.6, 6.2, -92.4, 1.2], gain: { buttons: 14 }, say: 'Clear the Chimney Pots', back: 'Somebody has started a snowbear with everybody’s scarf on it.', tell: ['Tray', 'We only came up to see the snow. Then he handed us trays and pointed at things.'], squad: [
    { t: 'sledger', p: [20.4, -82.6], y: 6.2, way: [[20.4, -82.4, 0], [27.0, -83.0], [21.4, -87.4, -1.6]] }, { t: 'sledger', p: [37.0, -90.6], y: 6.2, way: [[37.0, -91.4, PI], [40.6, -86.4], [34.0, -88.4, 1.6]] }, { t: 'shield', p: [30.0, -82.0], y: 6.2, yaw: 0, turn: 1.3 }, { t: 'gun', p: [42.4, -94.6], y: 6.2, yaw: -.8, turn: .9 }, { t: 'cub', p: [24.6, -85.4], y: 6.2, doze: true, yaw: 1 }, { t: 'cub', p: [32.8, -92.8], y: 6.2, way: [[32.8, -93.2], [25.6, -93.8], [23.6, -90.4]] }, { t: 'jest', p: [16.4, -84.6], y: 6.2, box: true, yaw: 1.4 }] },
  mat: { name: 'The Bath Mat', side: true, at: [-50, .12, 79], r: 9, rest: [-54.4, .12, 82.2, 2.4], gain: { buttons: 14 }, say: 'Clear the Bath Mat', back: 'Somebody has turned the taps off. Mostly.', tell: ['Deckhand', 'We thought if we stayed in the middle it could not get us. It is a bath, it turns out.'], squad: [
    { t: 'shield', p: [-50.2, 79.4], yaw: PI, turn: 1.2 }, { t: 'brawler', p: [-55.6, 77.0], way: [[-55.6, 76.8, -1.6], [-54.6, 79.4], [-49.4, 81.8, 0], [-46.0, 81.4]] }, { t: 'thrower', p: [-46.0, 76.0], way: [[-46.0, 76.0, PI], [-47.6, 78.6], [-44.8, 78.8, 1.6]] }, { t: 'cub', p: [-51.6, 82.6], doze: true, yaw: 2.4 }, { t: 'diver', p: [-60.4, 73.6], y: -1.2, dive: 0, yaw: 0, way: [[-60.6, 72.8], [-60.6, 80.0], [-54.0, 88.0], [-60.6, 80.0]] }, { t: 'diver', p: [-44, 69.4], y: -1.2, dive: 1, yaw: 0, way: [[-44.4, 69.6], [-54.6, 67.0], [-49, 65.4]] } ] }
};
/** The six the story asks for. */
export const MAIN = Object.keys(CAMPS).filter(k => !CAMPS[k].side);
/** Bears between the camps, on their own or in pairs. */
export const STRAYS = {
  first: { at: [-.8, 0, 22.4], squad: [{ t: 'brawler', p: [-.8, 22.4], yaw: .1 }] },
  toys: { at: [-6.4, 0, 37.4], squad: [{ t: 'thrower', p: [-6.0, 37.0], yaw: 2.6, turn: .8 }, { t: 'brawler', p: [-9.6, 41.4], way: [[-9.6, 41.2], [-2.6, 42.8], [-3.6, 38.0]] }] },
  drip: { at: [-41, -.4, 27.6], squad: [{ t: 'brawler', p: [-41, 27.4], way: [[-41.0, 27.4], [-41.2, 34.0, -1.5]] }] },
  suds: { at: [-52, -.4, 27.4], squad: [{ t: 'cub', p: [-52, 27.4], way: [[-51.8, 27.2], [-47.0, 24.6]] }, { t: 'cub', p: [-53, 26.4], way: [[-52.8, 26.4], [-48.2, 26.1]] }, { t: 'thrower', p: [-55.6, 28.6], yaw: 1.6, turn: .6 }] },
  path: { at: [47, 0, 30.6], squad: [{ t: 'brawler', p: [47, 30.6], way: [[47, 30.8], [55.6, 35.6, .4]] }] },
  chat: { at: [66.6, 0, 28.8], squad: [{ t: 'brawler', p: [66.0, 28.8], yaw: 1.5 }, { t: 'shield', p: [67.3, 28.8], yaw: -1.6 }] },
  gift: { at: [86, 0, 36], squad: [{ t: 'jest', p: [86, 36], box: true, yaw: -2 }, { t: 'cub', p: [88, 33.6], yaw: 1 }] },
  gate: { at: [70, 0, -3], squad: [{ t: 'gun', p: [70.4, -4.2], yaw: .2, turn: .8 }, { t: 'brawler', p: [77.0, -1.6], way: [[77, -1.6], [69.6, -3.2, 0]] }] },
  hollow: { at: [-22, 0, -4], squad: [{ t: 'gun', p: [-17.6, -6.0], y: 4.75, yaw: -1.6, turn: .5 }, { t: 'brawler', p: [-28.6, -1.0], way: [[-28.6, -1.0], [-25.4, 3.6], [-17, 2, 1.5]] }, { t: 'thrower', p: [-19.6, -4.4], yaw: 2.6, turn: .8 }, { t: 'cub', p: [-24.4, -9.0], doze: true }, { t: 'cub', p: [-16.4, -11.2], way: [[-16.2, -11.0], [-28.0, -9.4]] }] },
  studs: { at: [3, 0, -14], squad: [{ t: 'shield', p: [-4, -14], way: [[-4.2, -14.0], [11.4, -14.0]] }, { t: 'brawler', p: [6.6, -13.8], yaw: 1.6, turn: .8 }] },
  flue: { at: [23, -2.6, -20], squad: [{ t: 'hammer', p: [23.2, -17.6], y: -2.6, yaw: PI, turn: .9 }, { t: 'cub', p: [21.2, -20.8], y: -2.6, doze: true, yaw: 1.5 }, { t: 'cub', p: [25.0, -21.6], y: -2.6, doze: true, yaw: -1 }, { t: 'thrower', p: [30, -15], way: [[30, -15.0], [30, -22.6, -1.6]] }] },
  crumbs: { at: [-65, 5.2, -17.6], squad: [{ t: 'brawler', p: [-69.4, -17.5], y: 5.2, way: [[-69.4, -17.5], [-61.6, -17.4]] }, { t: 'cub', p: [-61, -16.0], y: 5.2, doze: true }] },
  mop: { at: [-58, 0, -6], squad: [{ t: 'thrower', p: [-58.4, -5.6], yaw: .4, turn: .9 }, { t: 'shield', p: [-54.0, -10.4], way: [[-54.0, -10.4], [-54.6, -22.0], [-61.0, -26.6]] }] },
  platform: { at: [-43.4, 1.2, -44], squad: [{ t: 'brawler', p: [-42.5, -46.6], y: 1.2, way: [[-42.5, -46.6], [-42.6, -40.4, 1.6]] }, { t: 'blade', p: [-36.4, -27.0], yaw: 2.6, turn: 1 }] },
  hill: { at: [-28, 5, -57.6], squad: [{ t: 'gun', p: [-29.6, -58.4], y: 5, yaw: .4, turn: .9 }, { t: 'cub', p: [-24.0, -56.4], y: 5, way: [[-24.0, -56.4], [-31.6, -55.8]] }] },
  dust: { at: [7, 5, -46], squad: [{ t: 'blade', p: [9.4, -44.2], y: 5, way: [[9.6, -44.0], [3.0, -45.0, -1.5], [8.6, -55.6]] }, { t: 'jest', p: [16.5, -57.8], y: 5, box: true, yaw: .4 }, { t: 'cub', p: [16.6, -47.4], y: 5, doze: true }] },
  tub: { at: [-71.6, 3.72, 76], squad: [{ t: 'cub', p: [-71.0, 69.6], y: 3.72, way: [[-71.0, 69.6], [-74.6, 74.0], [-71.0, 79.0]] }, { t: 'cub', p: [-73.4, 80.4], y: 3.72, doze: true }, { t: 'thrower', p: [-71.4, 84.2], y: 3.72, yaw: PI, turn: .9 }] },
  ridge: { at: [2, 10, -80], squad: [{ t: 'sledger', p: [2, -72.4], y: 10.1, way: [[2, -72.6], [2, -78.8]] }, { t: 'thrower', p: [2, -87.4], y: 10.1, yaw: 0, turn: .8 }] },
  step: { at: [36, 5, -67], squad: [{ t: 'cub', p: [35.6, -67.4], y: 5, yaw: 3 }, { t: 'cub', p: [33.6, -67.0], y: 5, yaw: 1.4 }] },
  shore: { at: [-60, .3, 92.4], squad: [{ t: 'brawler', p: [-58.4, 92.2], y: .3, way: [[-58.4, 92.2], [-49.6, 91.8, PI], [-54, 92.0]] }, { t: 'gun', p: [-66.0, 92.0], y: .3, yaw: 2.4, turn: .8 }] }
};
export const BOSSES = {
  wringer: { t: 'wringer', name: 'Old Wringer', at: [-60, -.4, 19.5], r: 9, need: 'soap', gain: { arms: 'snip', spool: 'teal', buttons: 12 }, say: 'Find Old Wringer in the deep end', intro: ['Old Wringer', 'He has been scrubbing the same red sock for a week.'] },
  lamp: { t: 'lamp', name: 'The Lamplighter', side: true, at: [2, 9, -103], r: 8.4, need: 'pots', gain: { patch: 'lantern', buttons: 16 }, say: 'Climb to the Lamplighter', intro: ['The Lamplighter', 'Every light in this town is mine to look after. All of them. Mine.'] },
  snow: { t: 'snow', name: 'Snowdrop', at: [97, 2.3, 56], r: 8.4, need: 'ring', gain: { spool: 'white', buttons: 12 }, say: 'Meet Snowdrop at the sundial', intro: ['Snowdrop', 'Swords first. Hugs later, maybe.'] },
  red: { t: 'boss', name: 'Big Red', at: [72, 0, -47], r: 11, need: 'yard', gain: { buttons: 20 }, say: 'Go in to Big Red', intro: ['Big Red', 'The first toy'] }
};
/** Knots of red yarn: what they close, and what lets you undo them. */
export const TANGLES = [
  { id: 'west', x: -30.6, z: 30, w: 4.4, h: 4.2, yaw: PI / 2, need: ['till'], why: 'Free the Till first' }, { id: 'east', x: 30.6, z: 24.5, w: 5.4, h: 5.6, yaw: PI / 2, need: ['till'], why: 'Free the Till first' }, { id: 'kitchen', x: -64.6, z: 9.8, w: 4, h: 4.2, yaw: 0, need: ['soap'], why: 'Quiet the Soap Works first' }, { id: 'bath', x: -59.5, z: 49.6, w: 3.6, h: 3.6, yaw: 0, need: ['soap'], why: 'Quiet the Soap Works first' }, { id: 'roof', x: 30, z: -62.6, w: 2.8, h: 2.8, yaw: 0, need: ['field'], why: 'Ground the Paper Airfield first' },
  { id: 'gate', x: 72, z: -12.6, w: 5.2, h: 5.2, yaw: 0, need: ['wringer', 'snow'], knots: 2, why: 'Two knots. Each needs its own spool' }
];
/** Golden buttons: [x, y, z]. */
export const GOLD = [[13.6, 2.2, 34.2], [26, 3.7, 44.7], [6.5, 3, 53.5], [25.6, 5, 48.4], [-12.6, 7, 37.0], [-17, 8.6, 55], [-27.3, 8.4, 46.2], [-24.8, 0, 28.0], [-71.6, 2.8, 28.6], [-56.8, 2.3, 43.5], [-38.4, 1, 26.0], [-42.4, -.4, 47.0], [58.4, 3.3, 57.8], [66, -.26, 61], [103.0, 0, 27.0], [94.4, 2.8, 7.4], [106.3, 2.1, 60], [38.6, 0, 58.4], [84.2, 2.4, -28.6], [59.8, 2.4, -18.6], [90.4, 0, -29.4], [54.5, 0, -14.4], [72, 1, -56.4], [103, 0, -6], [-22, 7.6, -16.2], [-17.6, 4.8, 8.2], [26.8, -1.1, -28.6], [30.6, 5, -28.4],
  [-55.6, 10.2, -43.4], [-79.0, 6.0, -11.5], [-60.0, 5.3, -21.2], [-14.4, 0, -60.4], [-23.4, 7.1, -61.2], [-43.3, 1.3, -52.4], [4.5, 9.0, -60.0], [26, 11.5, -44], [43.6, 5.1, -57.6],
  [-37.6, 6.4, 68.0], [-35.0, 9.1, 80.4], [-75.6, 3.8, 73.4], [-76.4, .4, 92.4],
  [15.6, 6.1, -69.6], [41.8, 11.5, -81.4], [2, 10.2, -67.0], [10.2, 9.1, -111.2], [44.4, 5.1, -64.8]];
/** Ribbon stands: [x, y, z, yaw]. */
export const STANDS = [[18.5, 0, 22.5, .4], [-16, 0, 33.5, 1.2], [-64.5, -.4, 40.5, 1.9], [50, 0, 23, 1.0], [93.5, .2, 36, -.5], [54.5, 0, -20, 1.3]];
/** Patches and keepsakes lying about. */
export const FINDS = [
  { id: 'p:quiet', p: [-24.6, 7, 54.2] }, { id: 'p:thorny', p: [102.4, .5, 9.2] }, { id: 'p:lucky', p: [28.9, 0, 14.5] }, { id: 'p:steady', p: [-74.4, -.4, 47.4] }, { id: 'p:magpie', p: [61.2, 0, 14.2] }, { id: 'p:loose', p: [87, 0, -57] },
  { id: 'eye', p: [77.6, 0, 46.6] }, { id: 'key1', p: [-6.2, 1.5, 34.5] }, { id: 'key2', p: [-69.8, -.4, 14] }, { id: 'key3', p: [46.6, 0, 6.4] }
];
/** Friends. */
export const PALS = {
  patches: { name: 'Patches', p: [3.6, 0, 4.7], yaw: -2.6 }, pip: { name: 'Pip', p: [6.9, 0, 19.8], yaw: -2.0 }, dot: { name: 'Dot', p: [-71.2, 2.6, 30.0], yaw: 1.5 }, bosun: { name: 'Bosun', p: [-52.6, 0, 57.6], yaw: 0 }, wick: { name: 'Wick', p: [28.2, 5, -67.6], yaw: .4 }
};
export const HOME = { gate: [72, 0, -9.6, PI], rest: [3.5, 0, 1.4, -1.9], door: [.4, 0, 6.0], box: [-20.2, 0, 18.6] };
