// The second telling: the same house with everything Bluebeary has learned, just before sunrise, against bears who have learned things too.
import * as THREE from 'three';
import { FRESH } from './quest.js';
import { CAMPS, BOSSES } from './camps.js';
/** What the story itself has to go through again. Friends, side stories, finds, trials and watches stay as they were. */
const STORY = ['door', 'west', 'east', 'gate', 'camp', 'end', 'sewn', 'bo', 'breach', ...Object.keys(BOSSES)];
export function again(sv) {
  const f = FRESH(), v = JSON.parse(JSON.stringify({ ...f, ...sv })), told = Math.max(1, v.told | 0); for (const k of STORY) delete v.flags[k]; return { ...v, told, ng: (v.ng | 0) + 1, rest: 'home', done: {}, paid: {} };
}
const dawn = [1.09, .985, .915], one = [1, 1, 1], hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
export const Again = {
  /** Who stands where this time. Anybody whose place depends on what they are stays who they are. */
  recast(d, id, i) { if (!this.sv.ng || d.fly !== undefined || d.dive !== undefined || d.dig !== undefined || d.box || d.pose || d.doze) return d; const h = hash(id + i) % 6, t = d.t === 'brawler' ? ['shield', 'blade', 'blade', 'shield', 'brawler', 'brawler'][h] : d.t === 'cub' ? ['brawler', 'cub', 'blade', 'cub', 'brawler', 'cub'][h] : d.t; return t === d.t ? d : { ...d, t }; },
  /** The light everything else is laid over, and the glow over the rooftops. */
  baseLight() { return this.story && this.sv.ng ? dawn : one; },
  skyLight() { const S = this.open?.sky; if (S) S.material.uniforms.uDk.value = this.story && this.sv.ng ? .30 : 0; },
  /** What Patches has to say about it. */
  opening() { return this.sv.ng ? [['Patches', 'You are up. Good. You will not believe this. The jar tipped again.'], ['Patches', 'It is nearly morning, and they have been practising. The bears, I mean. Not the jar.'], ['Patches', 'Go and bring them home. You know the way. The door still sticks.']] : [['Patches', 'You are up. Good. The dye got out in the night, and it went everywhere.'], ['Patches', 'They are still our friends under all that red. Go and bring them home.'], ['Patches', 'It started with Big Red, up in the dollhouse. He used to sit by the window.'], ['Patches', 'The door sticks. Give it a proper push.']]; }
};
