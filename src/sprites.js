// Original pixel art: 16x16 terrain and buildings drawn here, 24x24 units from unit-art.js.
import { PLAYER_COLORS } from './data.js';
import { UNIT_PX, unitGrid, paintUnit } from './unit-art.js';
import { skinGrid } from './skins.js';
export { UNIT_PX };

export const PX = 16;

const OUTLINE = '#1c1222';

// Unit art lives in unit-art.js.

function greyed(src) {
  const n = src.width;
  const c = document.createElement('canvas');
  c.width = n; c.height = n;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, n, n);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 30 + (img.data[i] * 0.3 + img.data[i + 1] * 0.59 + img.data[i + 2] * 0.11) * 0.75;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  g.putImageData(img, 0, 0);
  return c;
}

const NEUTRAL_TEAM = { main: '#e8e8f0', dark: '#a8a8b8', light: '#ffffff' };

const unitCache = new Map();
// Decides which skin a player's units wear (null for Classic). Set by the game; skins are looks only.
let skinSource = () => null;
export function setSkinSource(fn) { skinSource = fn; }

/** A unit's 24x24 sprite canvas in its owner's colours (greyed out when it has acted). */
export function unitSprite(type, player, done = false, skin = skinSource(type, player)) {
  const sk = skin || '';
  const k = `${type}:${player}:${sk}:${done}`;
  if (!unitCache.has(k)) {
    const base = paintUnit(skinGrid(unitGrid(type), sk), PLAYER_COLORS[player] || NEUTRAL_TEAM, OUTLINE);
    unitCache.set(`${type}:${player}:${sk}:false`, base);
    unitCache.set(`${type}:${player}:${sk}:true`, greyed(base));
  }
  return unitCache.get(k);
}

// ---------- Terrain ----------

const T_PAL = {
  grass: '#5ec634', grassD: '#3e9a22', grassL: '#8ee852', grassEdge: '#2e7a18',
  dirt: '#b27a44', dirtD: '#8a5a2e', dirtL: '#cc9660',
  water: '#2f7ae8', waterL: '#6cb4ff', waterD: '#1f5cc0', foam: '#d8f0ff',
  plank: '#d8a050', plankD: '#9a6428', plankL: '#f0c070',
  pine: '#2ea036', pineL: '#5cd04a', pineD: '#1a6e22', trunk: '#7a4a1e',
  rock: '#e6dcb4', rockD: '#b8a878', rockL: '#fff8dc',
  mtn: '#9a948c', mtnD: '#6a645e', mtnL: '#c4beb4', snow: '#ffffff',
  wall: '#f4ecd8', wallD: '#c8b890', door: '#7a4a1e',
  stone: '#c4c0b8', stoneD: '#8a8680', stoneL: '#e8e4dc',
};

function rng(seed) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const GRASSY = new Set(['plain', 'forest', 'hill', 'mountain', 'village', 'castle']);

/** Draws one 16x16 terrain tile into g at pixel offset (ox, oy). frame (0-7) animates water and trees. */
export function drawTerrainTile(g, s, x, y, ox, oy, frame = 0) {
  const t = s.tiles[y][x];
  const R = rng((x + 1) * 7919 + (y + 1) * 104729);
  const variant = ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const sway = frame >= 4 ? 1 : 0;
  const px = (cx, cy, col) => { g.fillStyle = col; g.fillRect(ox + cx, oy + cy, 1, 1); };
  const at = (dx, dy) => (x + dx >= 0 && y + dy >= 0 && x + dx < s.width && y + dy < s.height ? s.tiles[y + dy][x + dx] : null);

  const grassBase = () => {
    g.fillStyle = T_PAL.grass; g.fillRect(ox, oy, PX, PX);
    for (let i = 0; i < 14; i++) px(Math.floor(R() * PX), Math.floor(R() * PX), T_PAL.grassD);
    for (let i = 0; i < 4; i++) {
      const cx = Math.floor(R() * 13) + 1, cy = Math.floor(R() * 13) + 2;
      px(cx, cy, T_PAL.grassL); px(cx + 2, cy, T_PAL.grassL); px(cx + 1, cy - 1, T_PAL.grassL);
      px(cx, cy + 1, T_PAL.grassD); px(cx + 2, cy + 1, T_PAL.grassD);
    }
  };

  // Small details that make open grass less repetitive.
  const grassDetail = () => {
    const kind = variant % 7;
    const spot = () => [2 + Math.floor(R() * 11), 2 + Math.floor(R() * 11)];
    if (kind === 1 || kind === 2) {
      const petal = kind === 1 ? '#fff4a0' : '#ffb0d8';
      for (let i = 0; i < 3; i++) {
        const [fx, fy] = spot();
        px(fx, fy - 1, petal); px(fx - 1, fy, petal); px(fx + 1, fy, petal); px(fx, fy + 1, petal);
        px(fx, fy, kind === 1 ? '#f08a20' : '#fff4a0');
      }
    } else if (kind === 3) {
      const [sx, sy] = spot();
      px(sx, sy, T_PAL.rockD); px(sx + 1, sy, T_PAL.rock); px(sx, sy - 1, T_PAL.rockL); px(sx + 1, sy - 1, T_PAL.rock);
      px(sx - 1, sy + 1, T_PAL.grassEdge); px(sx, sy + 1, T_PAL.grassEdge); px(sx + 1, sy + 1, T_PAL.grassEdge);
    } else if (kind === 4) {
      for (let i = 0; i < 3; i++) {
        const [bx, by] = spot();
        px(bx, by, T_PAL.grassL); px(bx, by - 1, T_PAL.grassL); px(bx - 1, by - 1, T_PAL.grassD); px(bx + 1, by - 2, T_PAL.grassL);
      }
    }
  };

  // Grass tufts overhanging a non-grass tile's edges, as on classic hand-made tilesets.
  const fringe = () => {
    const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const [dx, dy] of sides) {
      const n = at(dx, dy);
      if (!n || !GRASSY.has(n)) continue;
      for (let i = 0; i < PX; i++) {
        const depth = 1 + (R() < 0.45 ? 1 : 0) + (R() < 0.12 ? 1 : 0);
        for (let d = 0; d < depth; d++) {
          const col = d === depth - 1 ? T_PAL.grassEdge : T_PAL.grass;
          if (dy === -1) px(i, d, col);
          if (dy === 1) px(i, PX - 1 - d, col);
          if (dx === -1) px(d, i, col);
          if (dx === 1) px(PX - 1 - d, i, col);
        }
      }
    }
  };

  if (t === 'water' || t === 'bridge') {
    g.fillStyle = T_PAL.water; g.fillRect(ox, oy, PX, PX);
    // Cell-like ripple pattern that tiles seamlessly between neighbours.
    const net = ['L.......L.......', '.L.....L.L.....L', '..L...L...L...L.', '...LLL.....LLL..', '................', '................'];
    for (let cy = 0; cy < PX; cy++) {
      const half = cy >= 8 ? 4 : 0;
      const row = net[cy % 8] || '';
      for (let cx = 0; cx < PX; cx++) if (row[(cx + half + frame * 2) % 16] === 'L') px(cx, cy, T_PAL.waterL);
    }
    for (let i = 0; i < 6; i++) px(Math.floor(R() * PX), Math.floor(R() * PX), T_PAL.waterD);
    // darker water under the bank
    if (at(0, -1) && at(0, -1) !== 'water' && at(0, -1) !== 'bridge') { g.fillStyle = T_PAL.waterD; g.fillRect(ox, oy, PX, 2); }
    if (t === 'water') {
      // Foam where the water meets the bank, rippling with the frame.
      const land = n => n && n !== 'water' && n !== 'bridge';
      for (let i = 0; i < PX; i++) {
        if ((i + frame) % 4 > 1) continue;
        if (land(at(0, -1))) px(i, 3, T_PAL.foam);
        if (land(at(0, 1))) px(i, PX - 4, T_PAL.foam);
        if (land(at(-1, 0))) px(3, i, T_PAL.foam);
        if (land(at(1, 0))) px(PX - 4, i, T_PAL.foam);
      }
      fringe();
      // Round off inner corners where land touches water diagonally.
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const d = at(dx, dy);
        if (!d || !GRASSY.has(d) || land(at(dx, 0)) || land(at(0, dy))) continue;
        const cx0 = dx < 0 ? 0 : PX - 3, cy0 = dy < 0 ? 0 : PX - 3;
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
          const ii = dx < 0 ? i : 2 - i, jj = dy < 0 ? j : 2 - j;
          if (ii + jj > 2) continue;
          px(cx0 + i, cy0 + j, ii + jj === 2 ? T_PAL.grassEdge : T_PAL.grass);
        }
      }
    }
    if (t === 'bridge') {
      const vertical = (at(0, -1) && at(0, -1) !== 'water') || (at(0, 1) && at(0, 1) !== 'water');
      for (let i = 0; i < PX; i++) {
        for (let j = 2; j < 14; j++) {
          const plankRow = i % 4 === 3;
          const col = plankRow ? T_PAL.plankD : j === 2 || j === 13 ? T_PAL.plankD : i % 4 === 0 ? T_PAL.plankL : T_PAL.plank;
          if (vertical) px(j, i, col); else px(i, j, col);
        }
        if (vertical) { px(1, i, T_PAL.trunk); px(14, i, T_PAL.trunk); }
        else { px(i, 1, T_PAL.trunk); px(i, 14, T_PAL.trunk); }
      }
    }
    return;
  }

  if (t === 'road') {
    g.fillStyle = T_PAL.dirt; g.fillRect(ox, oy, PX, PX);
    for (let i = 0; i < 26; i++) px(Math.floor(R() * PX), Math.floor(R() * PX), R() < 0.6 ? T_PAL.dirtD : T_PAL.dirtL);
    fringe();
    return;
  }

  grassBase();
  if (t === 'plain') grassDetail();

  if (t === 'forest') {
    const pine = (cx, cy, lean) => {
      const tiers = [[0, 1], [1, 3], [2, 5], [3, 3], [4, 5], [5, 7], [6, 7]];
      for (const [dy, w] of tiers) {
        const half = (w - 1) / 2;
        const sx = cx + (dy < 3 ? lean : 0); // treetops sway in the wind
        px(sx - half - 1, cy + dy, T_PAL.pineD); px(sx + half + 1, cy + dy, T_PAL.pineD);
        for (let k = -half; k <= half; k++) px(sx + k, cy + dy, k < 0 ? T_PAL.pineL : T_PAL.pine);
      }
      px(cx + lean, cy - 1, T_PAL.pineD);
      for (let k = -3; k <= 3; k++) px(cx + k, cy + 7, T_PAL.pineD);
      px(cx, cy + 8, T_PAL.trunk); px(cx - 1, cy + 8, T_PAL.trunk);
    };
    const layouts = [[[4, 1], [11, 3], [6, 7]], [[11, 1], [4, 3], [10, 7]], [[7, 0], [3, 6], [12, 6]]];
    layouts[variant % 3].forEach(([cx, cy], i) => pine(cx, cy, (i % 2 ? -sway : sway)));
  } else if (t === 'hill') {
    const rock = (cx, cy, r) => {
      for (let dy = -r; dy <= 0; dy++) {
        const w = Math.round(Math.sqrt(r * r - dy * dy) * 1.25);
        for (let dx = -w; dx <= w; dx++) {
          const edge = dx === -w || dx === w || dy === -r;
          px(cx + dx, cy + dy, edge ? T_PAL.rockD : dx < -1 && dy < -1 ? T_PAL.rockL : T_PAL.rock);
        }
      }
      for (let dx = -Math.round(r * 1.25); dx <= Math.round(r * 1.25); dx++) px(cx + dx, cy + 1, T_PAL.grassEdge);
    };
    if (variant % 2) { rock(6, 11, 5); rock(11, 13, 3); } else { rock(9, 12, 5); rock(4, 13, 3); }
  } else if (t === 'mountain') {
    const peak = (cx, base, h, w) => {
      for (let dy = 0; dy < h; dy++) {
        const half = Math.round((dy / h) * w);
        for (let dx = -half; dx <= half; dx++) {
          const yy = base - h + dy;
          let col = dx < 0 ? T_PAL.mtnL : T_PAL.mtn;
          if (dx === -half || dx === half) col = T_PAL.mtnD;
          if (dy < h * 0.3) col = dx < 1 ? T_PAL.snow : T_PAL.stoneL;
          px(cx + dx, yy, col);
        }
      }
    };
    if (variant % 2) { peak(10, 15, 13, 6); peak(5, 15, 10, 5); } else { peak(6, 15, 14, 6); peak(12, 15, 9, 4); }
    // pebbles at the foot blend the mountain into the grass
    px(1, 15, T_PAL.mtnD); px(2, 15, T_PAL.mtn); px(14, 15, T_PAL.mtnD);
  } else if (t === 'village' || t === 'castle') {
    // drawn on top per frame, since the owner colour changes
  }
}

/** House sprite for a village, roof in the owner's colour. */
export function drawVillage(g, ox, oy, col) {
  const roof = col.main, roofD = col.dark, roofL = col.light;
  const px = (cx, cy, c) => { g.fillStyle = c; g.fillRect(ox + cx, oy + cy, 1, 1); };
  const house = (hx, hy, w) => {
    // roof
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < w + 2; i++) px(hx - 1 + i, hy + r, r === 3 ? roofD : i % 2 ? roof : roofL);
    }
    for (let i = 0; i < w + 2; i++) px(hx - 1 + i, hy - 1, OUTLINE);
    // walls
    for (let r = 4; r < 8; r++) for (let i = 0; i < w; i++) px(hx + i, hy + r, i === 0 || i === w - 1 ? T_PAL.wallD : T_PAL.wall);
    px(hx + Math.floor(w / 2), hy + 6, T_PAL.door); px(hx + Math.floor(w / 2), hy + 7, T_PAL.door);
    px(hx + 1, hy + 5, '#6ab4ff');
    for (let i = -1; i <= w; i++) px(hx + i, hy + 8, OUTLINE);
    for (let r = -1; r <= 8; r++) { px(hx - 2, hy + r, r < 4 ? OUTLINE : 'rgba(0,0,0,0)'); px(hx + w + 1, hy + r, r < 4 ? OUTLINE : 'rgba(0,0,0,0)'); }
    for (let r = 4; r <= 8; r++) { px(hx - 1, hy + r, OUTLINE); px(hx + w, hy + r, OUTLINE); }
  };
  // chimney (smoke is animated by the renderer)
  for (let r = -2; r <= 0; r++) { px(6, 2 + r - 1, OUTLINE); px(7, 2 + r - 1, '#9a5a3a'); px(8, 2 + r - 1, OUTLINE); }
  px(7, -1 + 0, '#9a5a3a');
  house(3, 2, 6);
  house(9, 7, 5);
}

/** Where a village tile's chimney top is, in 16x16 art pixels. */
export const CHIMNEY = { x: 7, y: -2 };

/** Castle sprite with owner-coloured roofs and flag. */
export function drawCastle(g, ox, oy, col) {
  const px = (cx, cy, c) => { g.fillStyle = c; g.fillRect(ox + cx, oy + cy, 1, 1); };
  const rect = (x0, y0, w, h, c) => { g.fillStyle = c; g.fillRect(ox + x0, oy + y0, w, h); };
  // outline block
  rect(0, 5, 16, 11, OUTLINE);
  rect(1, 6, 14, 9, T_PAL.stone);
  // towers
  for (const tx of [0, 11]) {
    rect(tx, 2, 5, 14, OUTLINE);
    rect(tx + 1, 3, 3, 12, T_PAL.stoneL);
    rect(tx + 1, 3, 3, 2, col.main);
    rect(tx + 1, 4, 3, 1, col.dark);
    px(tx + 2, 7, OUTLINE);
  }
  // keep
  rect(5, 1, 6, 6, OUTLINE);
  rect(6, 2, 4, 4, T_PAL.stoneL);
  rect(6, 2, 4, 1, col.main);
  // brick texture
  for (let yy = 8; yy < 15; yy += 2) for (let xx = 5 + (yy % 4 === 0 ? 1 : 0); xx < 11; xx += 3) px(xx, yy, T_PAL.stoneD);
  // gate
  rect(6, 10, 4, 6, OUTLINE);
  rect(7, 11, 2, 5, T_PAL.door);
  // flag
  rect(8, 0, 1, 2, OUTLINE);
  rect(9, 0, 3, 1, col.main);
  px(9, 1, col.main);
}

export { T_PAL, OUTLINE };

/** A small headstone left where a unit fell (drawn over terrain, 16x16 art space). */
export function drawGrave(g, ox, oy, s = 1) {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(ox + x * s, oy + y * s, w * s, h * s); };
  r(3, 12, 10, 3, OUTLINE); r(4, 12, 8, 2, '#6e4a2a');
  r(5, 4, 6, 9, OUTLINE); r(6, 3, 4, 1, OUTLINE);
  r(6, 4, 4, 8, '#b8b4ac'); r(6, 4, 1, 8, '#e0dcd4'); r(9, 5, 1, 7, '#8a8680');
  r(7, 6, 2, 1, '#6a6660'); r(7, 5, 1, 4, '#6a6660'); r(7, 6, 2, 1, '#6a6660');
}

/** Tiny status badges: green drop for poison, blue chevrons for slow. */
export function drawStatusBadge(g, kind, x, y, p) {
  const shapes = {
    poison: ['..k..', '.kgk.', 'kgggk', 'kgGgk', '.kkk.'],
    slow: ['kk.kk', 'kbkkb', '.kbkb', 'kbkkb', 'kk.kk'],
    shield: ['kkkkk', 'kyYyk', 'kyyyk', '.kyk.', '..k..'],
  };
  const col = { k: OUTLINE, g: '#7ae83a', G: '#d4ff9a', b: '#7ad0ff', y: '#ffd84a', Y: '#fff3a0' };
  shapes[kind].forEach((row, j) => {
    for (let i = 0; i < 5; i++) {
      if (row[i] === '.') continue;
      g.fillStyle = col[row[i]];
      g.fillRect(x + i * p, y + j * p, p + 0.5, p + 0.5);
    }
  });
}
