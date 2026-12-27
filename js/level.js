import { DRESS } from './dress.js';
import { beach } from './beach.js';
// The second pass over the map, made for sneaking: crates to climb, planks to cross above a camp, and loose yarn to hide in.
// Pieces come from the same kit as the baked rooms and read the same baked light, so they can be moved without baking anything again.
const TAU = Math.PI * 2;
/** Solid shape of each piece at scale 1: [half x, half z, height] for boxes, [radius, height] for round ones. */
const SOLID = { block: [.56, .56, 1.13], bigblock: [1.12, 1.12, 2.26], crate: [.68, .68, 1.33], book: [.97, 1.28, .42], thinbook: [.97, 1.28, .28], gift: [.62, .62, 1.18], giftflat: [1.22, .92, .62], drum: [.86, 1.09], spool: [.42, .92], bigspool: [1.02, 2.10], towels: [1.18, .88, 1.24], soap: [.92, .60, .62], basket: [1.35, 1.34], sockball: [.5, .95], flowerpot: [1.36, 2.24], smallpot: [.78, 1.34], bucket: [1.0, 2.1], domino: [.40, .12, 1.62], bookup: [.22, 1.28, 1.92], chair: [.58, .58, 1.2], peg: [.2, 1.9] };
const WOOD = [.86, .80, .72], RED = [.95, .62, .58], BLUE = [.66, .80, .98], GOLD = [1, .86, .60];
/** Every piece: kit name, x, y, z, turn, size, tint. */
function pieces(P) {
  const { put, plank } = P;
  // ---- the Till: steps up to the counter, and a high road over the rug
  P.at('shop'); put('crate', 10.35, 0, 44.6, .2); put('bigblock', 10.6, 0, 46.9, 0, 1, GOLD); put('crate', 10.75, 2.26, 47.3, .12); put('bigspool', 15.0, 0, 29.5, 0, 1, BLUE); put('bigspool', 21.0, 0, 29.7, 0, 1, RED); plank(15.3, 2.10, 29.5, 20.7, 2.10, 29.7); plank(21.4, 2.10, 30.0, 25.2, 2.26, 33.1); put('bigblock', 26.2, 0, 39.4, .1, 1, BLUE); plank(25.7, 2.26, 34.0, 26.2, 2.26, 38.9); put('drum', 26.2, 0, 42.3, 0, 1); put('book', 8.6, 0, 37.0, .3, 1, RED); put('gift', 13.9, 0, 45.2, .1); put('crate', 24.0, 0, 44.9, .1); put('crate', 24.0, 1.33, 44.9, .3); put('bigblock', 26.0, 0, 44.4, 0, 1, GOLD); put('crate', 26.0, 2.26, 44.7, .3);
  P.show('till', 17, 4.5, 47.3, Math.PI);
  P.show('sale', 20.2, 2.35, 45.62, Math.PI + .04, 1, [1, 1, 1], Math.PI / 2);
  P.wall(0, 56.6, 31, .5, -1, 15);   // the far wall is only baked solid up to the skirting
  // ---- the High Shelf
  put('bigblock', -17.3, 7, 47.2, .05, 1, BLUE); put('bigblock', -22.6, 7, 54.2, 0, 1, RED); plank(-19.9, 9.10, 54.4, -22.2, 9.26, 54.3); plank(-23.2, 9.26, 54.2, -27.7, 8.65, 54.2); put('drum', -28.3, 7, 50.7, 0);
  put('crate', -6.2, 0, 34.5, .3); put('bigblock', -4.3, 0, 35.2, .1, 1, GOLD); put('drum', 1.6, 0, 40.2, 0); put('crate', 3.0, 0, 41.2, .2); put('gift', -9.4, 0, 47.2, .3);
  // ---- the Soap Works
  P.at('laundry'); put('crate', -57.6, -.4, 43.4, .1); put('crate', -56.2, -.4, 43.6, 0); put('crate', -56.8, .93, 43.5, .2); plank(-56.4, 2.26, 43.9, -50.7, 2.14, 45.8); put('bigspool', -50.2, 0.02, 46.0, 0, 1, BLUE); plank(-49.7, 2.14, 46.0, -45.9, 2.18, 45.4); put('basket', -40.0, -.4, 33.4, 0); put('towels', -38.6, -.4, 26.0, .4);
  // ---- the Potting Bench
  P.at('garden'); put('crate', 48.6, null, 54.4, .3); put('flowerpot', 50.4, null, 55.8, 0); put('bigspool', 55.2, null, 57.2, 0, 1, GOLD); plank(50.9, 2.24, 55.9, 54.8, 2.12, 57.1); plank(55.7, 2.12, 57.3, 58.4, 3.16, 57.8); put('crate', 60.4, null, 53.2, .4); put('crate', 61.6, null, 52.4, .1); put('crate', 61.0, 1.33, 52.8, .3); put('smallpot', 45.0, null, 47.8, 0); put('crate', 53.0, null, 46.0, .2); put('smallpot', 54.4, null, 45.6, 0); put('flowerpot', 56.2, null, 46.0, 0);
  // ---- Toadstool Ring
  put('flowerpot', 88.6, null, 12.4, 0); put('smallpot', 88.2, null, 14.6, 0); put('flowerpot', 94.6, null, 7.4, 0); plank(89.2, 'top', 12.0, 94.1, 'top', 7.7); put('crate', 101.9, null, 21.6, .3); put('bigspool', 100.2, null, 21.9, 0, 1, RED); put('crate', 96.2, null, 7.0, .4);
  // ---- the Courtyard
  P.at('fort'); for (const s of [-1, 1]) { const X = 72 + s * 12.2; put('crate', X + s * 1.8, 0, -17.6, .2 * s); put('bigblock', X, 0, -18.2, 0, 1, RED); put('bigblock', X, 0, -28.6, 0, 1, s > 0 ? GOLD : BLUE); plank(X, 2.26, -18.9, X, 2.26, -23.4); put('bigspool', X, 0, -23.4, 0, 1, GOLD); plank(X, 2.12, -23.6, X, 2.26, -28.0); plank(X - s * .4, 2.26, -28.4, X - s * 5.0, 2.12, -30.4); put('bigspool', X - s * 5.4, 0, -30.5, 0, 1, RED); put('drum', X - s * 5.6, 0, -20.6, 0); } put('crate', 69.2, 0, -27.8, .2); put('crate', 75.4, 0, -20.2, -.3); put('gift', 66.4, 0, -25.4, .5); put('gift', 78.4, 0, -26.4, .2);
  // ---- the vent in the laundry, and what lies about inside the walls
  P.at('walls'); put('crate', -39.4, 0, -2.6, .2); put('sockball', -42.0, 0, 1.4, .4, 1, [.5, .46, .42]); put('soap', -43.4, 0, 3.4, 1.2, .9, [.5, .44, .36]); put('crate', -35.0, 0, -3.6, -.2);
}
/** Baked pieces that turned out to be in the way of a fight: [kit name, where it is, where it goes (nothing: away with it), turn]. The middle of a camp is for fighting in; everything else keeps to the edge. */
const RESET = {
  shop: [['giftflat', 13.6, 30.2, 9.9, 32.6], ['basket', 19.5, 30.2, 26.7, 29.9], ['basket', -25.4, 46.6, -27.9, 47.5], ['basket', -20.6, 52.6, -17.4, 50.0], ['yarn', -22.2, 54.6, -17.1, 52.3]],
  laundry: [['soap', -50.2, 45.9, -61.7, 39.4, .7, -.5], ['soap', -50.4, 46.0, -59.4, 46.8, .3, -.5], ['towels', -52.0, 46.2, -52.6, 46.4], ['basket', -56.0, 42.2, -56.9, 41.3], ['crate', -56.2, 37.8, -56.8, 37.6], ['basket', -48.4, 35.4, -53.6, 33.0], ['basket', -43.6, 38.4, -46.2, 33.6]],
  garden: [['brazier', 91.4, 8.2, 89.6, 10.4], ['rock', 95.4, 20.2, 103.2, 18.6], ['basket', 89.6, 18.2, 86.5, 17.3], ['crate', 98.6, 10.4, 102.7, 12.5]],
  kitchen: [['crate', -73.6, -40.4, -75.5, -42.0]],
  roof: [['gift', 36.4, -86.6, 27.0, -96.0], ['gift', 36.8, -88.0, 30.1, -95.9], ['giftflat', 37.6, -87.2, 28.5, -95.8, .4], ['bigspool', 24.0, -92.6, 19.9, -95.6]],
  bath: [['bigspool', -50.8, 77.6, -43.4, 78.0], ['basket', -43.9, 76.4, -43.9, 74.2], ['soap', -46.8, 74.0, -48.2, 84.5, .5]]
};
/** Moves them before the room is built, drawing and solid shape together. */
export function resettle(bin, floor) {
  if (bin.head.name === 'roof') { const C = bin.head.col, n = C.length; for (let i = n - 1; i >= 0; i--) if (!C[i][0] && Math.hypot(C[i][1] - 28.6, C[i][2] + 89.6) < .05) C.splice(i, 1); C.push([1, 28.6, -90.4, 3.2, .8, 0, 6, 6.68, 7.5], [1, 28.6, -88.8, 3.2, .8, 0, 6, 7.5, 6.68]); }   // the skylight is a roof to run over, not a kerb to stub a toe on
  if (bin.head.name === 'shop') {   // the old till was two boxes: folded away, the new one stands in its place
    const g = bin.geo.struct, P = g.attributes.position, I = g.index.array, hit = i => Math.abs(P.getX(i) - 17) < 1.72 && Math.abs(P.getZ(i) - 47.3) < 1.25 && P.getY(i) > 4.49 && P.getY(i) < 8.05; for (let t = 0; t < I.length; t += 3) if (hit(I[t]) && hit(I[t + 1]) && hit(I[t + 2])) I[t + 1] = I[t + 2] = I[t];
  }
  for (const [k, x, z, u, w, t = 0, sink = 0] of RESET[bin.head.name] || []) {
    const g = bin.geo['i:' + k], M = g?.attributes.m.array; if (!M) continue; let i = -1, b = .35; for (let q = 0; q < M.length; q += 12) { const d = Math.hypot(M[q + 3] - x, M[q + 11] - z); if (d < b) { b = d; i = q; } } if (i < 0) continue;
    const X = M[i + 3], Y = M[i + 7], Z = M[i + 11], dy = bin.head.name === 'garden' || bin.head.name === 'meadow' ? floor(u, w) - floor(X, Z) : sink, c = Math.cos(t), n = Math.sin(t); for (let q = 0; q < 3; q++) { const a = M[i + q], e = M[i + 8 + q]; M[i + q] = a * c + e * n; M[i + 8 + q] = -a * n + e * c; } M[i + 3] = u; M[i + 7] = Y + dy; M[i + 11] = w;
    for (const o of bin.head.col) { if (o.gone || Math.hypot(o[1] - X, o[2] - Z) > .3) continue; const cy = o[0] === 2, y0 = o[cy ? 4 : 6]; if (Math.abs(y0 - Y) > .75 || Math.max(o[3], cy ? 0 : o[4]) > 1.8) continue; o[1] += u - X; o[2] += w - Z; if (cy) { o[4] += dy; o[5] += dy; } else { o[5] += t; for (let q = 6; q < o.length; q++) o[q] += dy; } o.gone = true; }
  }
}
const FERN = ['#33452a', '#46552f', '#24341f'], WEED = ['#5c6b3e', '#7d8450', '#3f4c30'], FOAM = ['#c6d2dc', '#b2c0cc', '#d8e2ea'], TOWEL = ['#3f7f7a', '#8a5258', '#2f6462'], WOOL = ['#b46a72', '#d08a90', '#8f4f58'], YARN = ['#3f6f9a', '#5b8bb0', '#2f5479'], SHAG = ['#c9a45c', '#a98248', '#dcc489'], LINT = ['#b9b3c4', '#d6cfda', '#8f8aa4'], MOSS = ['#4f6f3a', '#7a8f4a', '#35522c'], TISSUE = ['#7d6b48', '#6f2229', '#9c8f72'], REDWOOL = ['#7a1a20', '#93242a', '#561014'], OCHRE = ['#c08a3a', '#8f5f28', '#d8a858'];
/** Hiding places. y is the floor they grow on; null asks the ground. */
export const COVER = [
  // shop and Till
  [2.6, 0, 20.4, 1.8, YARN], [7.4, 0, 34.6, 1.7, YARN], [88.2, null, 17.6, 1.6, MOSS], [-3.4, 0, 27.4, 1.7, YARN], [9.4, 0, 30.6, 1.9, OCHRE], [13.0, 0, 37.6, 1.6, OCHRE], [17.0, 0, 30.6, 1.7, OCHRE], [12.8, 0, 42.2, 1.8, OCHRE], [18.6, 0, 43.4, 1.6, OCHRE], [22.6, 0, 40.6, 1.7, OCHRE], [25.2, 0, 34.0, 1.6, OCHRE], [24.4, 0, 29.2, 1.7, OCHRE], [-8.6, 0, 38.8, 1.8, YARN], [1.4, 0, 47.6, 1.8, YARN], [-13.6, 0, 40.0, 1.5, YARN], [-24.6, 0, 33.6, 1.7, YARN],
  [-17.8, 7, 50.4, 1.5, SHAG], [-20.6, 7, 48.8, 1.5, SHAG], [-24.2, 7, 48.0, 1.4, SHAG], [-28.2, 7, 49.2, 1.5, SHAG], [-24.6, 7, 52.6, 1.5, SHAG], [-22.0, 7, 43.9, 1.3, SHAG],
  // laundry
  [-42.4, null, 41.6, 1.7, LINT], [-42.2, null, 35.6, 1.7, LINT], [-48.4, null, 47.4, 1.7, LINT], [-53.8, null, 47.8, 1.6, LINT], [-58.6, null, 40.4, 1.8, LINT], [-54.6, null, 34.6, 1.6, LINT], [-48.2, null, 41.4, 1.5, LINT], [-52.4, null, 40.6, 1.5, LINT], [-40.4, null, 22.4, 1.7, LINT],
  // garden: the long grass is there already, these fill the bare paths
  [51.6, null, 48.0, 1.8, MOSS], [52.4, null, 50.8, 1.5, MOSS], [56.8, null, 47.8, 1.5, MOSS], [57.2, null, 50.0, 1.7, MOSS], [50.0, null, 52.4, 1.6, MOSS], [58.8, null, 55.0, 1.6, MOSS], [48.6, null, 44.8, 1.9, MOSS], [62.6, null, 49.0, 1.9, MOSS], [55.0, null, 57.6, 1.6, MOSS],
  [90.6, null, 9.6, 1.7, MOSS], [97.6, null, 9.2, 1.7, MOSS], [91.0, null, 17.6, 1.7, MOSS], [95.8, null, 16.6, 1.6, MOSS], [100.4, null, 13.2, 1.7, MOSS], [86.0, null, 9.8, 1.9, MOSS], [92.4, null, 23.2, 1.9, MOSS], [101.6, null, 20.0, 1.9, MOSS], [92.0, null, 14.2, 1.5, MOSS], [88.6, null, 13.6, 1.6, MOSS],
  // fort
  [66.2, 0, -16.6, 1.7, SHAG], [77.8, 0, -16.6, 1.7, SHAG], [63.0, 0, -21.4, 1.6, SHAG], [81.0, 0, -21.4, 1.6, SHAG], [64.0, 0, -26.8, 1.6, SHAG], [80.0, 0, -26.8, 1.6, SHAG], [71.6, 0, -19.2, 1.6, SHAG], [68.4, 0, -31.0, 1.6, SHAG], [75.6, 0, -31.0, 1.6, SHAG], [72.2, 0, -26.8, 1.4, SHAG], [76.6, 0, -20.6, 1.4, SHAG], [68.0, 0, -24.4, 1.4, SHAG], [65.6, 0, -33.2, 1.5, SHAG], [78.4, 0, -33.4, 1.5, SHAG], [73.4, 0, -29.6, 1.3, SHAG],
  // inside the walls: lint and loose wool
  [-40.4, 0, -1.4, 1.5, LINT], [-35.4, 0, -1.0, 1.4, LINT], [-29.6, 0, -.4, 1.6, WOOL], [-26.2, 0, 5.4, 1.6, WOOL], [-20.8, 0, 1.0, 1.5, WOOL], [-26.6, 0, -7.6, 1.5, LINT], [-19.4, 0, -10.6, 1.6, LINT], [-14.6, 0, -11.2, 1.5, WOOL], [-15.2, 0, 3.2, 1.5, LINT], [-6.0, 0, -12.6, 1.4, WOOL], [1.8, 0, -13.2, 1.3, LINT], [7.0, 0, -13.6, 1.3, WOOL], [16.0, 0, -13.4, 1.5, LINT], [16.0, 0, -24.0, 1.5, LINT], [22.0, -2.6, -24.8, 1.6, LINT], [25.6, -2.6, -18.2, 1.4, LINT], [30.0, 0, -18.6, 1.4, LINT], [38.6, 0, -23.4, 1.4, WOOL],
  // kitchen: spilt oats up on the worktop and the table, fluff on the floor
  [-66.4, 7, -36.9, 1.4, OCHRE], [-59.8, 7, -36.6, 1.4, OCHRE], [-72.0, 7, -41.0, 1.5, OCHRE], [-60.2, 7, -44.4, 1.4, OCHRE], [-56.0, 7, -39.6, 1.5, OCHRE], [-76.2, 7, -30.4, 1.4, OCHRE], [-75.0, 7, -35.6, 1.3, OCHRE], [-65.6, 5.2, -16.4, 1.4, OCHRE], [-54.6, 0, -14.6, 1.6, LINT], [-61.6, 0, -2.6, 1.6, LINT], [-52.2, 0, -26.6, 1.5, LINT], [-67.4, 0, -28.8, 1.6, LINT],
  // railway: tufts between the houses
  [-34.6, 0, -24.4, 1.6, MOSS], [-33.0, 0, -36.2, 1.6, MOSS], [-21.4, 0, -29.4, 1.6, MOSS], [-32.4, 0, -46.6, 1.5, MOSS], [-20.8, 0, -47.6, 1.6, MOSS], [-31.6, 5, -57.4, 1.4, MOSS],
  // attic: blankets of dust and old wool
  [5.4, 5, -43.8, 1.6, LINT], [6.4, 5, -56.4, 1.6, LINT], [16.0, 5, -49.0, 1.6, WOOL], [22.6, 5, -44.6, 1.6, LINT], [23.4, 5, -56.4, 1.6, WOOL], [29.4, 5, -43.4, 1.5, LINT], [33.6, 5, -45.0, 1.5, WOOL], [28.4, 5, -51.6, 1.5, LINT], [33.2, 5, -52.6, 1.4, WOOL], [39.6, 5, -47.4, 1.6, LINT], [40.4, 5, -54.8, 1.6, WOOL],
  // bathroom: foam in the tub, damp towels everywhere else
  [-74.6, 3.72, 68.0, 1.6, FOAM, .01], [-69.4, 3.72, 72.4, 1.6, FOAM, .01], [-73.8, 3.72, 77.0, 1.7, FOAM, .01], [-69.2, 3.72, 81.6, 1.6, FOAM, .01], [-74.2, 3.72, 85.4, 1.6, FOAM, .01], [-56.2, .12, 79.4, 1.3, TOWEL], [-48.4, .12, 76.4, 1.4, TOWEL], [-48.2, .12, 82.0, 1.3, TOWEL], [-64.4, 0, 57.4, 1.5, TOWEL], [-62.6, .3, 92.0, 1.3, TOWEL], [-52.6, .3, 92.4, 1.3, TOWEL],
  // living room: crumpled tissue paper, and wool that got away
  [22.6, 0, 79.4, 1.6, TISSUE], [17.0, 0, 79.6, 1.4, TISSUE], [6.6, 0, 82.4, 1.6, TISSUE], [1.4, 0, 85.6, 1.6, TISSUE], [-3.4, 0, 95.0, 1.6, TISSUE], [2.8, 0, 94.6, 1.5, TISSUE], [18.0, 0, 86.4, 1.5, TISSUE], [18.8, 0, 98.2, 1.6, TISSUE], [5.4, 0, 96.2, 1.4, TISSUE], [12.0, 0, 98.8, 1.5, TISSUE], [23.4, 0, 92.4, 1.5, TISSUE], [-20.6, 0, 84.4, 1.4, REDWOOL], [-12.6, 0, 80.0, 1.5, REDWOOL], [-24.6, 0, 91.6, 1.4, REDWOOL], [-20.0, 0, 98.6, 1.4, REDWOOL],
  // out in the wood, the fields and the shore: leaves, straw and washed-up weed, near where somebody walks
  [136.4, 1.7, -66.2, 1.5, FERN], [128.7, 1.7, -74.7, 1.6, FERN], [129.4, 1.7, -63, 1.4, FERN], [187.3, 3.4, -77.2, 1.5, FERN], [180.6, 3.4, -71.3, 1.6, FERN], [187.7, 3.4, -66.9, 1.4, FERN], [200.2, 4.8, -115.1, 1.5, FERN], [204, 4.8, -123.3, 1.6, FERN], [187.6, 4.8, -118.9, 1.4, FERN],
  [130.3, 1.6, 126.3, 1.5, OCHRE], [143.2, 1.6, 123, 1.6, OCHRE], [134.6, 1.6, 130.1, 1.4, OCHRE], [199, 2.6, 128.8, 1.5, OCHRE], [186.3, 2.6, 130.2, 1.6, OCHRE], [187.4, 2.6, 118.8, 1.4, OCHRE], [133.4, 6.4, 167.6, 1.5, OCHRE], [138.9, 6.4, 179.5, 1.6, OCHRE],
  [263, 1.6, 5.9, 1.5, WEED], [259.6, 1.6, 10.3, 1.6, WEED], [248.3, 1.6, -0.3, 1.4, WEED], [244.9, 1.6, 5, 1.5, WEED], [257.2, 1.1, 82, 1.6, WEED], [258.2, 1.1, 77, 1.4, WEED], [272.1, 1.1, 69.2, 1.5, WEED], [266.4, 1.1, 70, 1.6, WEED], [300.2, -0.04, 8.5, 1.4, WEED], [288.4, 0.35, 17.9, 1.5, WEED], [287.1, 0.22, 22.8, 1.6, WEED], [297.3, 0.01, 19.6, 1.4, WEED], [294, 2.65, 14.4, 1.3, WOOL]
];
/** Collects the pieces for the rooms. floor(x, z) gives the ground where a piece asks for it. */
export function lay(region, floor, field) {
  const out = []; let cur = ''; const P = {
    at(n) { cur = n; },
    put(k, x, y, z, yaw = 0, s = 1, tint = [1, 1, 1]) { if (cur !== region) return; const S = SOLID[k]; if (y === null) { const R = S.length === 3 ? Math.max(S[0], S[1]) : S[0]; y = Infinity; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) y = Math.min(y, floor(x + a * R * .7, z + b * R * .7)); y -= .03; } const h = S[S.length - 1] * s; if (S.length === 3) field.box(x, z, S[0] * s, S[1] * s, y, y + h, yaw); else field.cyl(x, z, S[0] * s, y, y + h); P.tops.push([x, z, y + h]); const c = Math.cos(yaw) * s, i = Math.sin(yaw) * s; out.push([k, [c, 0, i, x, 0, s, 0, y, -i, 0, c, z], tint]); },
    /** Something to look at: no solid shape of its own. rx leans it back. */
    show(k, x, y, z, yaw = 0, s = 1, tint = [1, 1, 1], rx = 0) { if (cur !== region) return; const c = Math.cos(yaw) * s, n = Math.sin(yaw) * s, u = Math.cos(rx), v = Math.sin(rx); out.push([k, [c, n * v, n * u, x, 0, s * u, -s * v, y, -n, c * v, c * u, z], tint]); },
    /** A ruler laid between two points. 'top' rests it on whatever was put there. */
    plank(x0, y0, z0, x1, y1, z1) { if (cur !== region) return; const T = (x, z) => P.tops.filter(t => Math.hypot(t[0] - x, t[1] - z) < 1.6).reduce((a, t) => Math.max(a, t[2]), 0); if (y0 === 'top') y0 = T(x0, z0); if (y1 === 'top') y1 = T(x1, z1); const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) + .5, yaw = Math.atan2(dx, dz), dy = (y1 - y0) * L / (L - .5), D = Math.hypot(L, dy), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = (y0 + y1) / 2, w = .58; field.ramp(mx, mz, w, L / 2, yaw, Math.min(y0, y1) - .12, my - dy / 2 + .10, my + dy / 2 + .10); const c = Math.cos(yaw), s = Math.sin(yaw), cp = L / D, sp = dy / D, k = D / 6, q = w / .45; out.push(['ruler', [c * q, -s * sp, s * cp * k, mx, 0, cp, sp * k, my, -s * q, -c * sp, c * cp * k, mz], WOOD]); },
    wall(x, z, hx, hz, y0, y1) { if (cur === region) field.box(x, z, hx, hz, y0, y1); }, tops: []
  }; pieces(P); cur = region; for (const [k, x, y, z, a, s] of DRESS[region] || []) P.show(k, x, y, z, a, s); if (region === 'lounge') for (const [r, y] of [[4.35, .10], [3.95, .20], [3.55, .30], [3.15, .41], [2.75, .52]]) field.cyl(10.5, 90, r, 0, y);   // the tree's cloth climbs towards the trunk
  if (region === 'kitchen') P.wall(-72.3, -44.9, 1.05, .45, 7, 9.8); if (region === 'laundry') { P.wall(-74.4, 18.6, .6, 1.2, 11.6, 14.8); P.wall(-73.6, 37.4, .6, 1.2, 11.6, 14.8); } if (region === 'shore') beach((k, m, t) => out.push([k, m, t]), (x, z) => field.hill(x, z), field); return out;
}
/** Adds the pieces to a room's instance lists before it is built. */
export function furnish(bin, field) {
  const list = lay(bin.head.name, (x, z) => { const g = field.ground(x, z, 6); return g === -Infinity ? 0 : g; }, field), by = {}; for (const [k, m, t] of list) (by[k] ??= []).push([m, t]);
  for (const k in by) { const g = bin.geo['i:' + k], n = g ? g.attributes.m.array.length / 12 : 0, M = new Float32Array((n + by[k].length) * 12), T = new Uint8Array((n + by[k].length) * 4).fill(255), mk = (a, s) => ({ array: a, itemSize: s, count: a.length / s }); if (g) { M.set(g.attributes.m.array); T.set(g.attributes.tint.array); } by[k].forEach(([m, t], i) => { M.set(m, (n + i) * 12); T.set(t.map(v => v * 255 | 0), (n + i) * 4); }); bin.geo['i:' + k] = { attributes: { m: mk(M, 12), tint: mk(T, 4) } }; }
}
