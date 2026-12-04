// Original 32x32 unit art, built from simple shapes and then shaded and outlined automatically.
// Colour keys map to [shadow, base, highlight] ramps; team colours are filled in per player.

export const UNIT_PX = 32;
const N = UNIT_PX;

export const RAMPS = {
  s: ['#e0956a', '#ffcfa4', '#fff0d8'],   // skin
  h: ['#b8661a', '#f2a93a', '#ffd98a'],   // blond hair
  H: ['#4a2a14', '#7a4422', '#a8663a'],   // dark hair
  g: ['#8a8a96', '#d8dae4', '#ffffff'],   // grey/white beard
  m: ['#6c7890', '#b8c4d6', '#f4f8ff'],   // steel
  d: ['#3c4456', '#5c667a', '#8a94a8'],   // dark iron
  y: ['#b87a10', '#ffcc33', '#fff3a0'],   // gold
  b: ['#6a3c16', '#a8662c', '#d89a5a'],   // wood / leather
  n: ['#7a4a22', '#b07840', '#d8a46a'],   // horse
  N: ['#3a2414', '#5a3a20', '#7a5230'],   // mane / hooves
  r: ['#a01c2c', '#e03a48', '#ff8a8a'],   // red jewel / cape lining
  w: ['#b8c0d0', '#f4f6fb', '#ffffff'],   // white cloth
  p: ['#5a2a8a', '#8a4ad0', '#c49af0'],   // magic purple
  c: ['#2a9ad0', '#6ad8ff', '#d8f8ff'],   // magic glow
  G: ['#6a6660', '#a8a49a', '#d4d0c4'],   // stone
  M: ['#3a6a2a', '#5a9a3a', '#8ac85a'],   // moss
  o: ['#c04a10', '#ff8a20', '#ffd060'],   // fire
  B: ['#9a9282', '#e2dccb', '#fffaf0'],   // bone
  R: ['#5a3a2a', '#8a5a3a', '#b07a50'],   // rust
  L: ['#24501a', '#3f8a2a', '#76c04a'],   // forest green (Bowman hood)
  T: null, U: null,                       // team main and team light (filled per player)
};
// Keys drawn flat (no automatic shading).
const FLAT = new Set(['e', 'k', 'W', 'c', 'Y']);
const FLAT_COL = { e: '#1c1222', k: '#2a1a30', W: '#ffffff', Y: '#fff6b0' };
const DETAIL = new Set(['r']);

function grid() { return Array.from({ length: N }, () => Array(N).fill('.')); }
const put = (g, x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = c; };
const rect = (g, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c); };
const ell = (g, cx, cy, rx, ry, c, keep = () => true) => {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1 && keep(x, y)) put(g, x, y, c);
  }
};
const line = (g, x0, y0, x1, y1, c) => {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    put(g, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
};
const stamp = (g, x, y, rows) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') put(g, x + i, y + j, ch); }));

const seg = (g, ax, ay, bx, by, r, c) => {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x + 0.5, py = y + 0.5;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
    if (Math.hypot(px - ax - t * dx, py - ay - t * dy) <= r) put(g, x, y, c);
  }
};
const poly = (g, pts, c) => {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x + 0.5, py = y + 0.5;
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) put(g, x, y, c);
  }
};


// ---------- Shared body parts ----------

function legs(g, x = 11, cloth = 'T', boot = 'b') {
  rect(g, x, 23, 3, 4, cloth); rect(g, x + 5, 23, 3, 4, cloth);
  rect(g, x - 1, 27, 4, 2, boot); rect(g, x + 5, 27, 4, 2, boot);
}
const head = (g, cx = 15.5, cy = 11) => ell(g, cx, cy, 4.5, 4.5, 's');

// Each unit has its own silhouette: fill any sprite solid black and you can still tell who it is.
const ART = {
  warden(g) { // King: wide royal cape, tall crown, sword raised high
    poly(g, [[9, 14], [22, 14], [27, 30], [4, 30]], 'r');
    legs(g);
    rect(g, 10, 15, 11, 9, 'T'); rect(g, 15, 15, 1, 8, 'y'); rect(g, 10, 21, 11, 1, 'b'); put(g, 15, 21, 'y');
    rect(g, 9, 14, 13, 2, 'w'); for (const x of [10, 13, 18, 21]) put(g, x, 15, 'k');
    ell(g, 15.5, 9, 5.2, 3.5, 'h', (x, y) => y <= 9); rect(g, 10, 9, 2, 5, 'h'); rect(g, 20, 9, 2, 5, 'h');
    head(g); put(g, 14, 11, 'e'); put(g, 17, 11, 'e');
    ell(g, 15.5, 14.5, 4, 2.6, 'h', (x, y) => y >= 13); put(g, 15, 13, 's'); put(g, 16, 13, 's');
    stamp(g, 10, 1, ['y....y....y', 'yy..yyy..yy', 'yyyyyyyyyyy', 'yryyyryyyry', 'yyyyyyyyyyy']);
    rect(g, 6, 15, 3, 6, 'T'); rect(g, 6, 21, 3, 2, 's');
    rect(g, 22, 15, 3, 3, 's');
    seg(g, 23.5, 1, 23.5, 13, 0.8, 'm'); put(g, 23, 0, 'W');
    rect(g, 21, 13, 5, 1, 'y'); rect(g, 23, 14, 1, 1, 'b');
  },
  footman(g) { // Soldier: tower shield braced in front, short thrusting sword
    legs(g);
    rect(g, 10, 15, 10, 9, 'T'); rect(g, 10, 21, 10, 1, 'b'); put(g, 15, 21, 'y');
    head(g); put(g, 17, 11, 'e'); put(g, 15, 11, 'e');
    ell(g, 15.5, 8.5, 5, 4, 'm', (x, y) => y <= 9); rect(g, 9, 9, 13, 2, 'm');
    rect(g, 15, 3, 1, 2, 'T');
    rect(g, 20, 16, 2, 3, 's'); rect(g, 21, 14, 1, 7, 'y'); seg(g, 22, 17.5, 30, 17.5, 0.9, 'm'); put(g, 30, 17, 'W');
    poly(g, [[3, 12], [12, 12], [12, 26], [7.5, 30], [3, 26]], 'T');
    poly(g, [[4.5, 13.5], [10.5, 13.5], [10.5, 25.5], [7.5, 28.5], [4.5, 25.5]], 'U');
    rect(g, 7, 14, 1, 13, 'y'); rect(g, 5, 18, 5, 1, 'y'); rect(g, 3, 12, 9, 1, 'm');
  },
  bowman(g) { // Bowman: side-on at full draw, tall bow, hood and quiver
    legs(g, 11, 'b', 'N');
    rect(g, 10, 15, 9, 9, 'T'); rect(g, 10, 21, 9, 1, 'b');
    rect(g, 7, 12, 3, 10, 'b'); stamp(g, 7, 9, ['w.w', '.w.', 'w.w']);
    ell(g, 14, 10.5, 5, 5.5, 'L'); ell(g, 15.5, 11.5, 3.5, 3.5, 's', x => x >= 14); put(g, 17, 11, 'e');
    stamp(g, 9, 4, ['..LL', '.LL.', 'LL..']);
    seg(g, 19, 16.5, 27, 16.5, 1, 'T'); rect(g, 26, 15, 2, 3, 's');
    seg(g, 12, 16, 18, 16, 1, 's');
    for (let y = 3; y < 31; y++) {
      const x = 27 + Math.round(Math.sin(((y - 3) / 27) * Math.PI) * 3.2);
      put(g, x, y, 'b'); put(g, x + 1, y, y % 7 ? 'b' : 'y');
    }
    seg(g, 27, 3.5, 18, 16.5, 0.35, 'W'); seg(g, 18, 16.5, 27, 29.5, 0.35, 'W');
    seg(g, 18, 16.5, 30, 16.5, 0.4, 'b'); put(g, 31, 16, 'm'); put(g, 17, 15, 'w'); put(g, 17, 17, 'w');
  },
  pikeman(g) { // Pikeman: braced pike across the whole tile, faceless great helm
    legs(g, 11, 'm', 'd');
    rect(g, 10, 15, 10, 9, 'T'); rect(g, 10, 15, 10, 2, 'm'); rect(g, 14, 17, 2, 6, 'U');
    rect(g, 8, 15, 3, 3, 'm'); rect(g, 19, 15, 3, 3, 'm');
    ell(g, 15.5, 10.5, 5, 5.5, 'm'); rect(g, 11, 10, 9, 1, 'e'); rect(g, 15, 12, 1, 3, 'k');
    stamp(g, 13, 1, ['.TTT', 'TUUT', 'TUT.', '.T..']);
    seg(g, 3, 30, 27, 5, 0.8, 'b'); poly(g, [[26, 3], [31, 0], [29, 6]], 'm'); seg(g, 27.5, 4, 30.5, 0.5, 0.4, 'W');
    rect(g, 18, 16, 3, 3, 's'); rect(g, 9, 22, 3, 3, 's');
    poly(g, [[24, 8], [30, 10], [25, 12]], 'T');
  },
  outrider(g) { // Cavalry: low and wide, lance couched for the charge, team caparison
    ell(g, 15, 21, 10, 5, 'n');
    seg(g, 7, 24, 4, 30, 1.2, 'n'); seg(g, 11, 25, 11, 30, 1.2, 'n'); seg(g, 20, 25, 22, 30, 1.2, 'n'); seg(g, 23, 24, 28, 28, 1.2, 'n');
    ell(g, 26, 16, 3.5, 3, 'n'); poly(g, [[26, 13], [31, 16], [30, 19], [25, 19]], 'n'); put(g, 28, 15, 'e');
    stamp(g, 24, 11, ['.N', 'NN']); seg(g, 4, 17, 1, 24, 1, 'N');
    poly(g, [[7, 17], [23, 17], [24, 25], [6, 25]], 'T'); rect(g, 6, 24, 19, 1, 'y');
    rect(g, 13, 19, 3, 3, 'U');
    rect(g, 13, 9, 6, 8, 'T'); rect(g, 13, 11, 6, 1, 'm');
    ell(g, 16, 6, 3, 3, 's'); ell(g, 16, 5, 3.2, 2.5, 'm', (x, y) => y <= 5); put(g, 17, 6, 'e');
    stamp(g, 14, 1, ['.TT', 'TUT']);
    seg(g, 8, 11, 31, 11, 0.75, 'b'); poly(g, [[28, 9.5], [31.9, 11], [28, 12.5]], 'm'); rect(g, 17, 9, 3, 4, 's');
    poly(g, [[10, 11], [14, 8], [14, 14]], 'T');
  },
  mender(g) { // Wizard: tall crooked hat, flared robe, glowing orb staff
    poly(g, [[10, 16], [21, 16], [24, 30], [7, 30]], 'T'); rect(g, 15, 16, 2, 14, 'U');
    rect(g, 7, 29, 17, 1, 'b');
    head(g, 15.5, 12); put(g, 14, 12, 'e'); put(g, 17, 12, 'e');
    ell(g, 15.5, 16.5, 4, 4, 'g', (x, y) => y >= 14); poly(g, [[13, 18], [18, 18], [15.5, 24]], 'g');
    rect(g, 8, 8, 15, 2, 'T'); poly(g, [[10, 8], [21, 8], [17, 3], [22, 0], [15, 2]], 'T');
    put(g, 15, 5, 'y'); put(g, 16, 6, 'y'); put(g, 14, 6, 'y');
    seg(g, 25, 4, 25, 30, 0.6, 'b'); ell(g, 25.5, 3.5, 3, 3, 'c'); put(g, 25, 2, 'W');
    rect(g, 22, 16, 3, 3, 's'); seg(g, 20, 17, 23, 17, 1, 'T');
    for (const [x, y] of [[29, 1], [30, 6], [21, 1], [28, 9]]) put(g, x, y, 'Y');
  },
  bulwark(g) { // Golem: fills the tile, knuckles down, tiny head, glowing rune core
    poly(g, [[4, 10], [28, 10], [25, 24], [7, 24]], 'G');
    ell(g, 16, 9, 4, 3.5, 'G');
    rect(g, 1, 11, 6, 13, 'G'); rect(g, 25, 11, 6, 13, 'G'); ell(g, 4, 26, 3.5, 3, 'G'); ell(g, 28, 26, 3.5, 3, 'G');
    rect(g, 9, 24, 5, 6, 'G'); rect(g, 18, 24, 5, 6, 'G');
    rect(g, 14, 8, 2, 2, 'U'); rect(g, 17, 8, 2, 2, 'U');
    ell(g, 16, 16, 4, 4, 'T'); ell(g, 16, 16, 2.4, 2.4, 'U'); put(g, 16, 15, 'W');
    seg(g, 7, 12, 10, 20, 0.5, 'k'); seg(g, 22, 19, 26, 22, 0.5, 'k');
    rect(g, 4, 10, 5, 1, 'M'); rect(g, 20, 10, 6, 1, 'M'); rect(g, 1, 11, 3, 1, 'M'); rect(g, 13, 5, 5, 1, 'M');
    rect(g, 1, 20, 6, 2, 'T'); rect(g, 25, 20, 6, 2, 'T');
  },
  trebuchet(g) { // Trebuchet: tall A-frame, long throwing arm, team counterweight and banner
    rect(g, 2, 24, 28, 2, 'b');
    seg(g, 6, 24, 15, 9, 1, 'b'); seg(g, 26, 24, 17, 9, 1, 'b'); seg(g, 10, 24, 15.5, 10, 0.6, 'b'); seg(g, 22, 24, 16.5, 10, 0.6, 'b');
    rect(g, 13, 8, 6, 3, 'm');
    seg(g, 5, 15, 31, 2, 1, 'b');
    rect(g, 3, 13, 7, 7, 'T'); rect(g, 5, 15, 3, 3, 'U'); rect(g, 3, 13, 7, 1, 'm');
    seg(g, 30.5, 2.5, 30.5, 9, 0.4, 'k'); ell(g, 30, 11, 2, 2, 'G');
    ell(g, 7, 27, 3.5, 3.5, 'b'); ell(g, 25, 27, 3.5, 3.5, 'b'); put(g, 7, 27, 'k'); put(g, 25, 27, 'k');
    seg(g, 16, 8, 16, 0, 0.5, 'b'); rect(g, 7, 0, 9, 6, 'T'); rect(g, 9, 1, 5, 4, 'U'); put(g, 11, 2, 'y'); put(g, 11, 3, 'y');
  },
  dragon(g) { // Dragon: huge raised wing, long neck, tail sweeping back
    poly(g, [[11, 16], [14, 1], [19, 6], [25, 0], [29, 11], [24, 17]], 'T');
    poly(g, [[13.5, 14.5], [15, 5], [19, 9.5], [24.5, 4], [27, 11], [23, 15]], 'U');
    seg(g, 15, 5, 18, 15, 0.5, 'T'); seg(g, 24.5, 4, 21, 15, 0.5, 'T');
    ell(g, 18, 20, 9, 5.5, 'T');
    ell(g, 16, 22, 6.5, 3, 'y', (x, y) => y >= 22);
    seg(g, 11, 18, 6, 10, 2.2, 'T');
    ell(g, 6, 8.5, 4, 3.2, 'T'); rect(g, 0, 8, 4, 4, 'T');
    put(g, 5, 7, 'e'); put(g, 6, 7, 'W');
    stamp(g, 6, 3, ['m..', 'mm.', '.mm']); put(g, 0, 11, 'W'); put(g, 2, 11, 'W');
    seg(g, 25, 21, 31, 15, 1.3, 'T'); stamp(g, 29, 12, ['.U', 'UU', 'U.']);
    rect(g, 12, 24, 3, 5, 'T'); rect(g, 21, 24, 3, 5, 'T');
    rect(g, 11, 28, 5, 1, 'm'); rect(g, 20, 28, 5, 1, 'm');
    for (const [x, y] of [[9, 12], [12, 14], [26, 16]]) put(g, x, y, 'y');
  },
  skeleton(g) { // Skeleton: bare ribs, glowing eyes, rusty sword raised over the skull
    rect(g, 11, 24, 2, 5, 'B'); rect(g, 19, 24, 2, 5, 'B');
    rect(g, 10, 29, 4, 1, 'B'); rect(g, 19, 29, 4, 1, 'B');
    rect(g, 11, 22, 10, 2, 'B');
    rect(g, 15, 14, 2, 9, 'B');
    for (const y of [15, 17, 19]) rect(g, 11, y, 10, 1, 'B');
    seg(g, 11, 14, 20, 22, 1, 'T');
    seg(g, 10, 15, 6, 22, 0.7, 'B'); seg(g, 21, 15, 24, 20, 0.7, 'B');
    ell(g, 16, 8.5, 6, 5.5, 'B'); rect(g, 12, 12, 8, 2, 'B');
    rect(g, 12, 8, 3, 2, 'e'); rect(g, 17, 8, 3, 2, 'e'); put(g, 13, 8, 'o'); put(g, 18, 8, 'o');
    put(g, 16, 11, 'e'); for (const x of [13, 15, 17, 19]) put(g, x, 13, 'e');
    seg(g, 25, 2, 25, 18, 0.7, 'R'); put(g, 26, 3, 'R');
    rect(g, 23, 19, 5, 1, 'm'); rect(g, 24, 20, 3, 2, 'b');
    ell(g, 5, 23, 3.5, 4.5, 'b'); seg(g, 3, 20, 6, 26, 0.4, 'k');
  },
};

/** Returns the unit as 32 strings of colour keys. */
export function unitGrid(type) {
  const g = grid();
  ART[type](g);
  return g.map(r => r.join(''));
}

/** Paints a unit grid with soft shading and a dark outline into a new canvas. */
export function paintUnit(rows, team, outline = '#1c1222') {
  const ramps = { ...RAMPS, T: [team.dark, team.main, team.light], U: [team.main, team.light, '#ffffff'] };
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const g = c.getContext('2d');
  const at = (x, y) => (y >= 0 && y < N && x >= 0 && x < N ? rows[y][x] : '.');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ch = at(x, y);
    if (ch !== '.') continue;
    if (at(x - 1, y) !== '.' || at(x + 1, y) !== '.' || at(x, y - 1) !== '.' || at(x, y + 1) !== '.') {
      g.fillStyle = outline; g.fillRect(x, y, 1, 1);
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ch = at(x, y);
    if (ch === '.') continue;
    let col;
    if (FLAT.has(ch)) col = FLAT_COL[ch] || (RAMPS[ch] ? RAMPS[ch][1] : '#ff00ff');
    else {
      const ramp = ramps[ch] || ['#ff00ff', '#ff00ff', '#ff00ff'];
      // Only real edges count: neighbours that are flat details (eyes, glints) don't create shading.
      const differs = (xx, yy) => { const o = at(xx, yy); return o !== ch && !FLAT.has(o) && !DETAIL.has(o); };
      const top = differs(x, y - 1), bottom = differs(x, y + 1), right = differs(x + 1, y), left = differs(x - 1, y);
      // Light from the top-left: highlight top edges, shade bottom and right edges.
      if (bottom || (right && !top)) col = ramp[0];
      else if (top || (left && !right && at(x - 1, y) === '.')) col = ramp[2];
      else col = ramp[1];
    }
    g.fillStyle = col; g.fillRect(x, y, 1, 1);
  }
  return c;
}
