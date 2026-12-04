// Animated crests: higher-ranked crests move in the Barracks and on the title badge.
// Looks only. Drawn on a 24x24 canvas with the 16x16 shield in the middle, so sparkles,
// embers and glows have room around it. Ten frames a second, for a pixel-art feel.
import { ITEM_BY_ID, DEFAULTS, SHIELD, bannerColours } from './skins.js';

export const CREST_SIZE = 24;
const O = 4;

/** Which effects each crest has. Crests not listed stay still. */
export const CREST_FX = {
  'crest:tower': { shimmer: 1 },
  'crest:dragon': { eyes: 1, embers: 1 },
  'crest:crown': { sparkle: 1 },
  'crest:wolf': { eyes: 1, aura: '#9ab8ff' },
  'crest:oak': { rustle: 1, wave: 1 },
  'crest:star': { sparkle: 1, shimmer: 1 },
  'crest:sword': { pulse: 1, aura: '#ff2a2a' },
  'crest:moon': { aura: '#c8d2ff' },
  'crest:axe': { shimmer: 1 },
  'crest:skull': { aura: '#ff2a2a' },
  'crest:phoenix': { embers: 1 },
  'crest:serpent': { wave: 1 },
  'crest:stag': { sparkle: 1 },
};
/** The level at which every crest also gets the gold edge chase. */
export const PRESTIGE_LEVEL = 15;

// Eye pixels, in crest space, for crests that have a face.
const EYES = { 'crest:dragon': [[2, 2], [4, 2]], 'crest:wolf': [[1, 3], [5, 3]] };

const mix = (a, b, t) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const seeded = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const solid = (x, y) => SHIELD[y] && SHIELD[y][x] && SHIELD[y][x] !== '.';

// Outline pixels in order around the shield, for the gold edge chase.
const RIM = [];
for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (SHIELD[y][x] === '#') RIM.push([x, y]);
RIM.sort((a, b) => Math.atan2(a[1] - 7.5, a[0] - 7.5) - Math.atan2(b[1] - 7.5, b[0] - 7.5));

export function effectsFor(crestId, prestige) {
  const fx = { ...(CREST_FX[crestId] || {}) };
  if (prestige) fx.rim = 1;
  return fx;
}
export const isAnimated = (crestId, prestige) => Object.keys(effectsFor(crestId, prestige)).length > 0;

/** Draws the crest at time t (seconds). With no effects it matches the plain badge. */
export function drawCrestFx(g, crestId, bannerId, t = 0, prestige = false) {
  const crest = ITEM_BY_ID[crestId] || ITEM_BY_ID[DEFAULTS.crest];
  const ban = bannerColours(crest.id, bannerId);
  const fx = effectsFor(crest.id, prestige);
  const N = CREST_SIZE;
  g.clearRect(0, 0, N, N);
  const px = (x, y, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; };
  const step = Math.floor(t * 10);
  const wave = x => fx.wave ? Math.round(Math.sin(step * 0.55 + x * 0.6) * 0.9) : 0;

  if (fx.aura) {
    const a = 0.25 + 0.25 * Math.sin(t * 3);
    for (let y = -1; y < 17; y++) for (let x = -1; x < 17; x++) {
      if (solid(x, y)) continue;
      if (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1)) px(O + x, O + y, fx.aura, a);
    }
  }
  const band = ((step % 40) / 40) * 44 - 12;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const ch = SHIELD[y][x];
    if (ch === '.') continue;
    let c = ch === '#' ? '#1c1222' : ch === 'F' ? ban.field : ban.dark;
    const d = x + y - band;
    if (fx.shimmer && ch !== '#' && d >= 0 && d < 3) c = mix(c, '#ffffff', d === 1 ? 0.5 : 0.28);
    px(O + x, O + y + wave(x), c);
  }
  if (fx.rim) {
    const n = RIM.length, head = step % n;
    for (let k = 0; k < 6; k++) { const [x, y] = RIM[(head - k + n) % n]; px(O + x, O + y + wave(x), k < 2 ? '#fff0b0' : '#ffd84a', 1 - k * 0.14); }
  }
  crest.rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '#') return;
    let c = ban.ink, dx = 0;
    const x = 4 + i, y = 3 + j;
    if (fx.shimmer) { const d = x + y - band; if (d >= 0 && d < 3) c = '#ffffff'; }
    if (fx.pulse && i === 3 && j < 4) c = mix(ban.ink, '#ff2a2a', 0.5 + 0.5 * Math.sin(t * 3.2));
    if (fx.rustle && j < 5) dx = ((step >> 1) + j) % 4 === 0 ? (j % 2 ? 1 : -1) : 0;
    px(O + x + dx, O + y + wave(x), c);
  }));
  if (fx.eyes && EYES[crest.id]) {
    const p = 0.5 + 0.5 * Math.sin(t * 4);
    for (const [i, j] of EYES[crest.id]) {
      const x = O + 4 + i, y = O + 3 + j + wave(4 + i);
      px(x, y, mix('#ff3a20', '#fff6a0', p));
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) px(x + dx, y + dy, '#ff6a20', 0.25 * p);
    }
  }
  if (fx.embers) {
    const R = seeded(11);
    for (let k = 0; k < 7; k++) {
      const sx = O + 3 + Math.floor(R() * 10), speed = 0.6 + R() * 0.8, off = R() * 20;
      const life = (t * speed * 6 + off) % 16;
      const y = O + 2 - Math.floor(life), x = sx + Math.round(Math.sin((t + off) * 2));
      if (y >= 0) px(x, y, life < 6 ? '#ffd84a' : life < 11 ? '#ff8a20' : '#b8321c', 1 - life / 16);
    }
  }
  if (fx.sparkle) {
    const R = seeded(23);
    for (let k = 0; k < 6; k++) {
      const x0 = Math.floor(R() * N), y0 = Math.floor(R() * N), o = R() * 6;
      const inside = x0 >= O && x0 < O + 16 && y0 >= O && y0 < O + 16;
      const x = inside ? (x0 < N / 2 ? 2 + (x0 % 3) : N - 3 - (x0 % 3)) : x0, y = y0;
      const ph = (t * 1.6 + o) % 3;
      if (ph > 1) continue;
      const s = ph < 0.33 || ph > 0.66 ? 1 : 2;
      px(x, y, '#ffffff');
      for (let m = 1; m <= s; m++) for (const [dx, dy] of [[m, 0], [-m, 0], [0, m], [0, -m]]) px(x + dx, y + dy, '#fff0b0', m === s ? 0.55 : 0.9);
    }
  }
}

// One shared ticker redraws every animated crest on screen.
let ticking = false;
const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const START = performance.now();
function tick() {
  const live = [...document.querySelectorAll('canvas.crest-px[data-anim]')];
  if (!live.length) { ticking = false; return; }
  if (!document.hidden) {
    const t = (performance.now() - START) / 1000;
    for (const c of live) if (c.offsetParent !== null) drawCrestFx(c.getContext('2d'), c.dataset.crest, c.dataset.banner, t, c.dataset.prestige === '1');
  }
  setTimeout(tick, 100);
}
/** Marks a crest canvas as animated and makes sure the ticker is running. */
export function animateCrest(canvas, crestId, bannerId, prestige) {
  drawCrestFx(canvas.getContext('2d'), crestId, bannerId, 1.2, prestige);
  if (!isAnimated(crestId, prestige) || reduceMotion()) return;
  Object.assign(canvas.dataset, { anim: '1', crest: crestId, banner: bannerId, prestige: prestige ? '1' : '0' });
  if (!ticking) { ticking = true; setTimeout(tick, 100); }
}
