// Original 16x16 pixel-art sprites. Each sprite is a list of 16-character rows; '.' is transparent.
// Outlines are added automatically around every filled pixel, which keeps the art chunky and readable.
import { PLAYER_COLORS } from './data.js';

export const PX = 16;

const BASE_PAL = {
  h: '#f4b43a', H: '#c27a1a',           // hair
  s: '#ffd2a8', S: '#e09a6c',           // skin
  e: '#2a1a30',                          // eyes
  m: '#eef2f8', M: '#9aa6b8',           // metal
  b: '#b0702e', B: '#6e4418',           // wood / leather
  y: '#ffe04a', Y: '#d8981a',           // gold
  w: '#ffffff', W: '#c8ccd8',           // cloth white
  g: '#b4b0a8', G: '#76726c',           // stone
  n: '#c88a50', N: '#8a5426',           // horse
  k: '#2a1a30',                          // dark detail
  r: '#e8483a',                          // red detail
  l: '#7ee0ff',                          // magic glow
};
const OUTLINE = '#1c1222';

// ---------- Unit parts (layered; later layers overwrite) ----------

const BODY = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '....ssssssss....',
  '.....SssssS.....',
  '....TTTTTTTT....',
  '...sTTTuuTTTs...',
  '...sTTTTTTTTs...',
  '....tTTTTTTt....',
  '....BbbbybbB....',
  '....tTt..tTt....',
  '....BBB..BBB....',
  '................',
];

const HAIR = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '...hhhhhhhhhh...',
  '...hhssssssHh...',
  '...hsesssses....',
];

const HELMET = [
  '.......m........',
  '.....mmmmmm.....',
  '....mmmmmmmm....',
  '...mmmmmmmmmM...',
  '...mMssssssMM...',
  '...msesssseM....',
];

const HOOD = [
  '................',
  '.....uuuuuu.....',
  '....uTTTTTTu....',
  '...uTTTTTTTTt...',
  '...TTssssssTt...',
  '...Tsesssset....',
];

const WHITE_HOOD = [
  '.......y........',
  '.....wwwwww.....',
  '....wwwwwwwW....',
  '...wwwwwwwwwW...',
  '...wWssssssWW...',
  '...wsesssseW....',
];

const CROWN = [
  '....y.y..y.y....',
  '....yyyyyyyy....',
  '....YyrYYryY....',
  '...hhhhhhhhhh...',
  '...hhssssssHh...',
  '...hsesssses....',
];

const CAPE = [
  '', '', '', '', '', '', '', '',
  '...t........t...',
  '..tt........tt..',
  '..tt........tt..',
  '..t..........t..',
];

const SWORD = [
  '', '',
  '.m..............',
  '.m..............',
  '.m..............',
  '.m..............',
  '.m..............',
  'YYY.............',
  '.b..............',
  '.ss.............',
];

const SHIELD = [
  '', '', '', '', '', '', '',
  '............uuu.',
  '............uyu.',
  '...........suyu.',
  '............uyu.',
  '.............u..',
];

const BOW = [
  '', '', '',
  '..b.............',
  '.b.w............',
  '.b..w...........',
  'b...w...........',
  'b...w...........',
  'b...w...........',
  'bss.w...........',
  '.b..w...........',
  '.b.w............',
  '..b.............',
];

const QUIVER = [
  '', '', '', '', '', '',
  '............ym..',
  '............ym..',
  '............b...',
  '............b...',
];

const SPEAR = [
  '.............m..',
  '............mmm.',
  '.............m..',
  '.............b..',
  '.............b..',
  '.............b..',
  '.............b..',
  '.............b..',
  '.............b..',
  '............sb..',
  '.............b..',
  '.............b..',
  '.............b..',
  '.............b..',
];

const STAFF = [
  '............l...',
  '...........lyl..',
  '............y...',
  '............b...',
  '............b...',
  '............b...',
  '............b...',
  '............b...',
  '............b...',
  '...........sb...',
  '............b...',
  '............b...',
  '............b...',
  '............b...',
];

const ROBE = [
  '', '', '', '', '', '', '', '',
  '....WwwwwwwW....',
  '...sWwTTTTwWs...',
  '...sWwwTTwwW....',
  '....WwwwwwwW....',
  '....WwwwwwwW....',
  '....WWWWWWWW....',
  '....BBB..BBB....',
];

const OUTRIDER = [
  '................',
  '.......hhhh.....',
  '......hhhhhh....',
  '......hseseh..m.',
  '.......ssss..m..',
  '......TTTTTTm...',
  '.....sTTuuTs....',
  '..nn..TTTTTT....',
  '.nnnn.tTTTTt....',
  'nenNnnnnnnnnnnn.',
  'nnn.nTTTTTTTnnnN',
  '....nTyTTyTTnn.N',
  '....nn.nn.nn.n..',
  '....n..n..n..n..',
  '....N..N..N..N..',
  '................',
];

const BULWARK = [
  '................',
  '.....gggggg.....',
  '....gggggggg....',
  '....gglggglg....',
  '....gggGGggg....',
  '..ggg.gggg.ggg..',
  '.ggggTTTTTTgggg.',
  '.ggGgTTuuTTgGgg.',
  '.gggggggggggggg.',
  '.ggg.gGggGg.ggg.',
  '..gg.gggggg.gg..',
  '.....ggg.ggg....',
  '....gggg.gggg...',
  '....GGGG.GGGG...',
  '................',
  '................',
];

const TREBUCHET = [
  '.TT.............',
  '.TTTb...........',
  '.T...b..........',
  '......b.........',
  '.......b.....kk.',
  '........b...kkk.',
  '.......BbB...k..',
  '......B.b.B..k..',
  '.....B..b..B.k..',
  '....B...b...Bkk.',
  '...bbbbbbbbbbbbb',
  '...BBBBBBBBBBBBB',
  '...bTTb....bTTb.',
  '..bkkkb...bkkkb.',
  '...bbb.....bbb..',
  '................',
];

const DRAGON = [
  '................',
  '...........Tt...',
  '..........TTTt..',
  '.tT......TuTuTt.',
  'tTTT....TuTuTuTt',
  'TeTTT..TuTuTuTt.',
  'TTTTTTTTTTTTt...',
  '.wyTTTTTTTTTt...',
  '..yyyTTTTTTTTTt.',
  '...yyyyyTTTTTTTt',
  '....yyyyyTTt..Tt',
  '....TT...TT....T',
  '....Tt...Tt.....',
  '...kk...kk......',
  '................',
  '................',
];

function layer(...parts) {
  const grid = Array.from({ length: PX }, () => Array(PX).fill('.'));
  for (const part of parts) {
    part.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] !== '.') grid[y][x] = row[x];
    });
  }
  return grid.map(r => r.join(''));
}

export const UNIT_ART = {
  warden: layer(CAPE, BODY, CROWN, SWORD, SHIELD),
  footman: layer(BODY, HAIR, SWORD, SHIELD),
  bowman: layer(BODY, HOOD, QUIVER, BOW),
  pikeman: layer(BODY, HELMET, SPEAR),
  outrider: OUTRIDER,
  mender: layer(ROBE, BODY.slice(0, 8), WHITE_HOOD, STAFF),
  bulwark: BULWARK,
  trebuchet: TREBUCHET,
  dragon: DRAGON,
};

// ---------- Rendering helpers ----------

function paint(rows, pal, outline = OUTLINE) {
  const c = document.createElement('canvas');
  c.width = PX; c.height = PX;
  const g = c.getContext('2d');
  const filled = (x, y) => y >= 0 && y < PX && x >= 0 && x < PX && rows[y][x] && rows[y][x] !== '.';
  if (outline) {
    g.fillStyle = outline;
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      if (filled(x, y)) continue;
      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) g.fillRect(x, y, 1, 1);
    }
  }
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const ch = rows[y][x];
    if (!ch || ch === '.') continue;
    g.fillStyle = pal[ch] || '#ff00ff';
    g.fillRect(x, y, 1, 1);
  }
  return c;
}

function greyed(src) {
  const c = document.createElement('canvas');
  c.width = PX; c.height = PX;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, PX, PX);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 30 + (img.data[i] * 0.3 + img.data[i + 1] * 0.59 + img.data[i + 2] * 0.11) * 0.75;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  g.putImageData(img, 0, 0);
  return c;
}

const NEUTRAL_TEAM = { main: '#e8e8f0', dark: '#a8a8b8', light: '#ffffff' };
const teamPal = col => ({ ...BASE_PAL, T: col.main, t: col.dark, u: col.light });

const unitCache = new Map();
export function unitSprite(type, player, done = false) {
  const k = `${type}:${player}:${done}`;
  if (!unitCache.has(k)) {
    const base = paint(UNIT_ART[type], teamPal(PLAYER_COLORS[player] || NEUTRAL_TEAM));
    unitCache.set(`${type}:${player}:false`, base);
    unitCache.set(`${type}:${player}:true`, greyed(base));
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

/** Draws one 16x16 terrain tile into g at pixel offset (ox, oy). */
export function drawTerrainTile(g, s, x, y, ox, oy) {
  const t = s.tiles[y][x];
  const R = rng((x + 1) * 7919 + (y + 1) * 104729);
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
      for (let cx = 0; cx < PX; cx++) if (row[(cx + half) % 16] === 'L') px(cx, cy, T_PAL.waterL);
    }
    for (let i = 0; i < 6; i++) px(Math.floor(R() * PX), Math.floor(R() * PX), T_PAL.waterD);
    // darker water under the bank
    if (at(0, -1) && at(0, -1) !== 'water' && at(0, -1) !== 'bridge') { g.fillStyle = T_PAL.waterD; g.fillRect(ox, oy, PX, 2); }
    if (t === 'water') fringe();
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

  if (t === 'forest') {
    const pine = (cx, cy) => {
      const tiers = [[0, 1], [1, 3], [2, 5], [3, 3], [4, 5], [5, 7], [6, 7]];
      for (const [dy, w] of tiers) {
        const half = (w - 1) / 2;
        px(cx - half - 1, cy + dy, T_PAL.pineD); px(cx + half + 1, cy + dy, T_PAL.pineD);
        for (let k = -half; k <= half; k++) px(cx + k, cy + dy, k < 0 ? T_PAL.pineL : T_PAL.pine);
      }
      px(cx, cy - 1, T_PAL.pineD);
      for (let k = -3; k <= 3; k++) px(cx + k, cy + 7, T_PAL.pineD);
      px(cx, cy + 8, T_PAL.trunk); px(cx - 1, cy + 8, T_PAL.trunk);
    };
    pine(4, 1); pine(11, 3); pine(6, 7);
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
    rock(6, 11, 5); rock(11, 13, 3);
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
    peak(10, 15, 13, 6); peak(5, 15, 10, 5);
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
  house(3, 2, 6);
  house(9, 7, 5);
}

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
