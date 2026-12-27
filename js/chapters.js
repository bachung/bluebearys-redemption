// Places to start from, for anyone who would rather not walk there again. Each is a save somebody could have had.
import { FRESH } from './quest.js';
import { CAMPS, BOSSES } from './camps.js';
const on = s => Object.fromEntries(s.split(' ').map(k => [k, 1])), HINTS = 'door move thr snk tcr clm trp tmd tlk yarn yarnC sewn camp tmap train board', MAIN1 = 'first toys till loft drip soap suds wringer bench path ring snow', SIDE = 'counter mop express field dust pots ridge tree nut sofa mat lamp picnic wheels stock way log road ford henge horse mill cradle lookout crow barn sails castle chairs ship hunt straw cap needle bridge spools lane gourds stile dunes tide pier', SEEN = ' west east kitchen bath roof lounge gate inw in_kitchen in_rail in_attic in_bath in_roof in_lounge meadow in_meadow in_wood in_fields in_shore', UP = ['soft', 'strong', 'chain', 'tug', 'plunge', 'picnic', 'spring', 'bells', 'stare', 'double', 'lav', 'bomb', 'pocket', 'wind'];
export const CHAPTERS = [
  { n: 'The shop is open', s: 'The Till is free. The laundry and the garden are next, there is a slingshot in your paw, and a notice board in the workshop.', d: 'first toys till', f: HINTS, up: 1, btn: 14, rest: 'till' },
  { n: 'The rest of the house', s: 'Kitchen, railway, attic, snowy rooftops, a flooded bathroom and a very large Christmas tree. Wake by the way up to the kitchen.', d: MAIN1, f: HINTS + ' west east', up: 5, btn: 50, rest: 'soap' },
  { n: 'Before Big Red', s: 'Everywhere else is free. The Courtyard is not, and somebody is sitting on his own behind it.', d: MAIN1 + ' gift gate ' + SIDE, f: HINTS + SEEN, up: 10, btn: 70, rest: 'gate' },
  { n: 'The morning after', s: 'The story is done. Bears at home everywhere, nine posters on the board, night watches, ribbons, and the whole tale to tell again.', d: MAIN1 + ' gift gate yard red ' + SIDE, f: HINTS + SEEN + ' end', up: 14, btn: 90, rest: 'home' }
];
export function chapter(i) {
  const c = CHAPTERS[i], v = FRESH(), B = { ...CAMPS, ...BOSSES }; v.done = on(c.d); v.flags = { ...v.flags, ...on(c.f) }; v.up = on(UP.slice(0, c.up).join(' ')); v.btn = c.btn; v.rest = c.rest;
  for (const k in v.done) { const g = B[k]?.gain; if (BOSSES[k]) v.flags[k] = 1; v.freed += B[k]?.squad?.length || 1; if (g?.arms && !v.arms.includes(g.arms)) v.arms.push(g.arms); if (g?.patch) v.got['p:' + g.patch] = 1; if (g?.stance && !v.st.includes(g.stance)) v.st.push(g.stance); if (g?.spool) v.spools.push(g.spool); } return v;
}
