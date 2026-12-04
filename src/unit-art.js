// Original 24x24 unit art, built from simple shapes and then shaded and outlined automatically.
// Colour keys map to [shadow, base, highlight] ramps; team colours are filled in per player.

export const UNIT_PX = 24;
const N = UNIT_PX;

export const RAMPS = {
  s: ['#e0956a', '#ffcfa4', '#fff0d8'],   // skin
  h: ['#b8661a', '#f2a93a', '#ffd98a'],   // blond hair
  H: ['#4a2a14', '#7a4422', '#a8663a'],   // dark hair
  g: ['#8a8a96', '#d8dae4', '#ffffff'],   // grey/white beard
  m: ['#7c8aa0', '#c8d2e0', '#ffffff'],   // steel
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
  Z: ['#7a4a1a', '#c07a30', '#f0b060'],   // bronze
  D: ['#24242e', '#44445a', '#74748e'],   // dark iron
  S: ['#a8844a', '#d8b878', '#f4e4b8'],   // sandstone
  V: ['#3a1450', '#6a2a8a', '#a860d0'],   // void violet
  F: ['#e0400c', '#ff9a1a', '#ffe070'],   // bright flame
  K: ['#08060c', '#1a1622', '#36304a'],   // void black
  T: null, U: null,                       // team main and team light (filled per player)
};
// Keys drawn flat (no automatic shading).
const FLAT = new Set(['e', 'k', 'W', 'c']);
const FLAT_COL = { e: '#1c1222', k: '#2a1a30', W: '#ffffff' };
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

// ---------- Shared body parts ----------

function legs(g, color = 'b') {
  rect(g, 8, 19, 3, 2, 'T'); rect(g, 13, 19, 3, 2, 'T');
  rect(g, 7, 21, 4, 2, color); rect(g, 13, 21, 4, 2, color);
}
function torso(g, cloth = 'T', trim = 'U') {
  rect(g, 7, 13, 10, 6, cloth);
  put(g, 7, 13, '.'); put(g, 16, 13, '.');
  rect(g, 11, 13, 2, 3, trim);
  rect(g, 7, 17, 10, 1, 'b');
  put(g, 11, 17, 'y'); put(g, 12, 17, 'y');
}
function arms(g, cloth = 'T') {
  rect(g, 5, 14, 2, 3, cloth); rect(g, 17, 14, 2, 3, cloth);
  rect(g, 5, 17, 2, 2, 's'); rect(g, 17, 17, 2, 2, 's');
}
function face(g, { beard = null } = {}) {
  ell(g, 12, 8.5, 5.5, 5, 's');
  rect(g, 9, 8, 1, 2, 'e'); rect(g, 14, 8, 1, 2, 'e');
  if (beard) {
    ell(g, 12, 12, 4.5, 2.8, beard, (x, y) => y >= 10);
    put(g, 11, 11, 's'); put(g, 12, 11, 's');
  } else {
    put(g, 11, 11, 'r'); put(g, 12, 11, 'r');
  }
}
function hair(g, c = 'h') {
  ell(g, 12, 6.5, 6.5, 4.5, c, (x, y) => y <= 6);
  rect(g, 6, 6, 2, 4, c); rect(g, 16, 6, 2, 4, c);
  stamp(g, 8, 7, ['h.hh.hhh'.replace(/h/g, c)]);
}
function sword(g, x, y) {
  line(g, x, y, x, y + 8, 'm'); put(g, x + 1, y + 1, 'm');
  rect(g, x - 1, y + 9, 3, 1, 'y');
  put(g, x, y + 10, 'b');
}
function shield(g, x, y, emblem = 'y') {
  ell(g, x + 2.5, y + 3, 2.6, 3.4, 'T');
  ell(g, x + 2.5, y + 3, 1.6, 2.4, 'U');
  rect(g, x + 2, y + 1, 1, 4, emblem); rect(g, x + 1, y + 2, 3, 1, emblem);
}

// ---------- Units ----------

const ART = {
  warden(g) { // King: crown, cape, sword and shield
    rect(g, 5, 12, 14, 9, 'r'); put(g, 5, 12, '.'); put(g, 18, 12, '.');
    legs(g); torso(g, 'T', 'y'); arms(g);
    hair(g, 'h'); face(g, { beard: 'h' });
    stamp(g, 7, 1, ['y..y..y..y', 'yyyyyyyyyy', 'yryyyyyyry', 'yyyyyyyyyy']);
    put(g, 12, 1, 'r');
    sword(g, 19, 6);
    shield(g, 1, 13);
  },
  footman(g) { // Soldier: wide-brimmed kettle helmet, sword raised high, big kite shield in front
    legs(g); torso(g); arms(g);
    hair(g, 'H'); face(g);
    ell(g, 12, 5.5, 5.5, 4, 'm', (x, y) => y <= 5);
    rect(g, 4, 5, 16, 2, 'm');
    put(g, 12, 1, 'T'); put(g, 11, 1, 'T');
    // sword held up over the head
    line(g, 20, 0, 20, 9, 'm'); put(g, 21, 1, 'm');
    rect(g, 18, 10, 5, 1, 'y'); rect(g, 19, 11, 3, 2, 's');
    // kite shield covering the body
    stamp(g, 1, 11, [
      'TTTTTTT',
      'TUUUUUT',
      'TUUyUUT',
      'TUyyyUT',
      'TUUyUUT',
      '.TUyUT.',
      '.TUUUT.',
      '..TUT..',
      '...T...',
    ]);
  },
  bowman(g) { // hood, bow, quiver
    rect(g, 16, 10, 3, 8, 'b'); rect(g, 16, 8, 1, 3, 'w'); rect(g, 18, 8, 1, 3, 'w');
    legs(g, 'b'); torso(g, 'T', 'b'); arms(g);
    face(g);
    ell(g, 12, 7, 7, 5.5, 'L', (x, y) => y <= 7 || x <= 6 || x >= 17);
    stamp(g, 14, 0, ['..L', '.LL', 'LL.']);
    ell(g, 12, 8.5, 5.5, 5, 's', (x, y) => y >= 7 && x >= 7 && x <= 16);
    rect(g, 9, 8, 1, 2, 'e'); rect(g, 14, 8, 1, 2, 'e');
    put(g, 11, 11, 'r'); put(g, 12, 11, 'r');
    // bow
    for (let y = 3; y <= 22; y++) { const x = 4 - Math.round(Math.sin(((y - 3) / 19) * Math.PI) * 3.5); put(g, x, y, 'b'); put(g, x - 1, y, y % 6 === 0 ? 'y' : 'b'); }
    line(g, 4, 3, 4, 22, 'W');
    line(g, 1, 14, 6, 14, 'b'); put(g, 7, 14, 'm'); put(g, 0, 13, 'w'); put(g, 0, 15, 'w');
  },
  pikeman(g) { // Pikeman: full plate, closed great helm with a team plume, long pike flying a pennant
    legs(g, 'm'); torso(g, 'T', 'U'); arms(g, 'm');
    rect(g, 7, 13, 10, 1, 'm');
    // closed helm: no face showing, just an eye slit
    ell(g, 12, 8, 6, 5.5, 'm');
    rect(g, 7, 8, 10, 1, 'e');
    put(g, 12, 10, 'k'); put(g, 12, 11, 'k');
    // plume
    stamp(g, 10, 0, ['.TTT', 'TUUT', 'TTT.']);
    // pike with a team pennant
    line(g, 21, 2, 21, 23, 'b');
    stamp(g, 20, 0, ['.m.', 'mmm']);
    rect(g, 22, 3, 2, 4, 'T'); put(g, 22, 4, 'U');
    rect(g, 19, 15, 3, 2, 'm');
  },
  outrider(g) { // Cavalry: horse with rider and lance
    ell(g, 13, 16, 8, 4, 'n');
    rect(g, 7, 18, 2, 5, 'n'); rect(g, 11, 19, 2, 4, 'n'); rect(g, 16, 19, 2, 4, 'n'); rect(g, 19, 18, 2, 5, 'n');
    rect(g, 7, 22, 2, 1, 'N'); rect(g, 11, 22, 2, 1, 'N'); rect(g, 16, 22, 2, 1, 'N'); rect(g, 19, 22, 2, 1, 'N');
    stamp(g, 0, 6, ['...NN...', '..nnnN..', '.nnnnnN.', 'nennnnN.', 'nnnnnnNN', 'nnn.nnnN', 'nn..nnnn', '....nnnn', '....nnnn', '....nnnn']);
    rect(g, 21, 14, 2, 6, 'N');
    rect(g, 9, 14, 9, 4, 'T'); rect(g, 9, 17, 9, 1, 'y');
    // rider
    rect(g, 11, 8, 5, 6, 'T'); rect(g, 12, 9, 3, 3, 'U');
    ell(g, 13.5, 5, 3, 3, 's');
    ell(g, 13.5, 3.5, 3.2, 2.2, 'm', (x, y) => y <= 4);
    put(g, 12, 5, 'e'); put(g, 15, 5, 'e');
    line(g, 17, 0, 9, 12, 'b'); stamp(g, 16, 0, ['mm', '.m']);
    rect(g, 16, 10, 2, 2, 's');
  },
  mender(g) { // Wizard: tall hat, beard, long robe, glowing staff
    rect(g, 7, 13, 10, 9, 'T'); rect(g, 6, 18, 12, 4, 'T'); rect(g, 11, 13, 2, 9, 'U');
    rect(g, 6, 22, 4, 1, 'b'); rect(g, 14, 22, 4, 1, 'b');
    rect(g, 5, 14, 2, 4, 'T'); rect(g, 17, 14, 2, 4, 'T');
    rect(g, 5, 17, 2, 2, 's'); rect(g, 17, 16, 2, 2, 's');
    face(g, { beard: 'g' });
    ell(g, 12, 15, 3.5, 3, 'g', (x, y) => y <= 16);
    rect(g, 4, 6, 16, 2, 'T');
    stamp(g, 7, 0, ['.....TT...', '....TTT...', '...TTTT...', '..TTTTTT..', '.TTTTTTTT.', 'TTTTTTTTTT']);
    put(g, 11, 3, 'y'); put(g, 10, 4, 'y'); put(g, 12, 4, 'y'); put(g, 11, 5, 'y');
    line(g, 20, 4, 20, 23, 'b');
    ell(g, 20.5, 3, 2.2, 2.2, 'c'); put(g, 20, 2, 'W');
  },
  bulwark(g) { // Golem: hulking stone body with moss and glowing eyes
    ell(g, 12, 7, 6, 5, 'G');
    rect(g, 3, 11, 18, 8, 'G'); put(g, 3, 11, '.'); put(g, 20, 11, '.');
    rect(g, 1, 12, 4, 9, 'G'); rect(g, 19, 12, 4, 9, 'G');
    rect(g, 6, 19, 5, 4, 'G'); rect(g, 13, 19, 5, 4, 'G');
    rect(g, 8, 7, 3, 2, 'U'); rect(g, 13, 7, 3, 2, 'U');
    line(g, 10, 13, 13, 17, 'k'); line(g, 16, 4, 15, 6, 'k');
    rect(g, 6, 2, 4, 2, 'M'); rect(g, 14, 11, 5, 1, 'M'); rect(g, 1, 12, 3, 1, 'M');
    rect(g, 7, 12, 10, 6, 'T');
    stamp(g, 9, 13, ['.UU.', 'UUUU', 'UUUU', '.UU.']);
    rect(g, 1, 17, 4, 2, 'T'); rect(g, 19, 17, 4, 2, 'T');
  },
  trebuchet(g) { // siege engine with banner
    rect(g, 2, 17, 20, 2, 'b');
    line(g, 5, 17, 11, 6, 'b'); line(g, 17, 17, 12, 6, 'b'); line(g, 6, 17, 12, 6, 'b'); line(g, 16, 17, 11, 6, 'b');
    rect(g, 10, 5, 4, 2, 'm');
    line(g, 3, 12, 22, 2, 'b'); line(g, 3, 13, 22, 3, 'b');
    rect(g, 1, 11, 4, 4, 'T'); rect(g, 2, 12, 2, 2, 'U');
    line(g, 22, 3, 22, 8, 'k'); ell(g, 22, 9.5, 1.6, 1.6, 'G');
    ell(g, 6, 20, 2.6, 2.6, 'b'); ell(g, 18, 20, 2.6, 2.6, 'b');
    put(g, 6, 20, 'k'); put(g, 18, 20, 'k');
    line(g, 12, 5, 12, 0, 'b'); rect(g, 13, 0, 7, 4, 'T'); rect(g, 14, 1, 4, 2, 'U');
  },
  dragon(g) { // flying dragon, wings up, fiery breath
    // wing
    stamp(g, 8, 0, [
      '........TT....',
      '......TTUT....',
      '....TTUUUT..TT',
      '..TTUUUUUTTTUT',
      '.TUUUUUUUUUUUT',
      'TUUUUUUUUUUUT.',
      '.TTTUTTTUTTT..',
    ]);
    ell(g, 13, 14, 7, 4.5, 'T');
    ell(g, 12, 15.5, 5, 2.5, 'y', (x, y) => y >= 15);
    // neck and head
    rect(g, 5, 9, 4, 6, 'T');
    ell(g, 5, 8, 4, 3, 'T'); rect(g, 0, 8, 4, 3, 'T');
    put(g, 4, 7, 'e'); put(g, 5, 7, 'W');
    stamp(g, 5, 4, ['m.', 'mm']); stamp(g, 7, 4, ['m', 'm']);
    put(g, 0, 10, 'W'); put(g, 2, 10, 'W');
    // tail
    line(g, 19, 15, 23, 11, 'T'); line(g, 19, 16, 23, 12, 'T'); stamp(g, 21, 9, ['.U', 'UU']);
    // legs and claws
    rect(g, 8, 17, 3, 4, 'T'); rect(g, 15, 17, 3, 4, 'T');
    rect(g, 7, 21, 4, 1, 'm'); rect(g, 15, 21, 4, 1, 'm');
    // back spikes
    put(g, 12, 9, 'y'); put(g, 15, 9, 'y'); put(g, 18, 10, 'y');
  },
  skeleton(g) { // bony warrior with a rusty blade and a tattered team sash
    // legs
    rect(g, 8, 18, 2, 4, 'B'); rect(g, 14, 18, 2, 4, 'B');
    rect(g, 7, 22, 3, 1, 'B'); rect(g, 14, 22, 3, 1, 'B');
    rect(g, 8, 17, 8, 2, 'B');
    // spine and ribs
    rect(g, 11, 11, 2, 7, 'B');
    for (const y of [12, 14, 16]) rect(g, 8, y, 8, 1, 'B');
    // sash
    line(g, 8, 11, 15, 17, 'T'); line(g, 9, 11, 16, 17, 'T');
    // arms
    line(g, 7, 12, 5, 17, 'B'); line(g, 16, 12, 18, 16, 'B');
    // skull
    ell(g, 12, 6.5, 5, 4.6, 'B');
    rect(g, 9, 9, 6, 2, 'B');
    rect(g, 9, 6, 2, 2, 'e'); rect(g, 13, 6, 2, 2, 'e');
    put(g, 9, 6, 'o'); put(g, 13, 6, 'o');
    put(g, 12, 8, 'e');
    for (const x of [10, 12, 14]) put(g, x, 10, 'e');
    // rusty sword
    line(g, 19, 4, 19, 15, 'R'); put(g, 20, 5, 'R');
    rect(g, 17, 16, 5, 1, 'm'); put(g, 19, 17, 'b');
    // cracked shield
    ell(g, 3.5, 17, 2.6, 3.4, 'b'); line(g, 2, 15, 4, 19, 'k');
  },
};

/** Returns the unit as 24 strings of colour keys. */
export function unitGrid(type) {
  const g = grid();
  ART[type](g);
  return g.map(r => r.join(''));
}

/** Paints a unit grid with soft shading and a dark outline into a new canvas. */
export function paintUnit(rows, team, outline = '#1c1222') {
  // X is a near-black version of the team colour, for dark skins that must still show their side.
  const ramps = { ...RAMPS, T: [team.dark, team.main, team.light], U: [team.main, team.light, '#ffffff'], X: ['#08060c', team.dark, team.main] };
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
