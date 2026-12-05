// Canvas renderer. Terrain is painted once at 16x16 pixels per tile and scaled up with
// nearest-neighbour sampling, so the pixel art stays crisp at any whole-number zoom.
import { PLAYER_COLORS, MAX_HP } from './data.js';
import { PX, unitSprite, drawTerrainTile, drawVillage, drawCastle, drawGrave, drawStatusBadge } from './sprites.js';
import { createGame, key } from './game.js';
import { drawSmoke, drawDaylight, drawWeather, drawSparks, weatherFor } from './effects.js';
import { UNIT_PX } from './unit-art.js';

const FRAMES = 8;      // terrain animation frames (water flow, swaying trees)
const FRAME_MS = 190;

const NEUTRAL = { main: '#f2f2f6', light: '#ffffff', dark: '#a4a4b4' };
export const UI_FONT = '"Ember Digits", "Pixelify Sans", "Trebuchet MS", system-ui, sans-serif';

export function teamColor(p) {
  return p === null || p === undefined ? NEUTRAL : PLAYER_COLORS[p];
}

/** Paints a whole map (terrain, buildings, starting units) at one art pixel per screen pixel. */
export function paintMap(map, players = map.players || 4) {
  const names = Array.from({ length: players }, (_, i) => ({ name: String(i) }));
  const s = createGame(map, names, 1);
  const c = document.createElement('canvas');
  c.width = s.width * PX; c.height = s.height * PX;
  const g = c.getContext('2d');
  for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) drawTerrainTile(g, s, x, y, x * PX, y * PX);
  for (const k of Object.keys(s.owners)) {
    const [x, y] = k.split(',').map(Number);
    (s.tiles[y][x] === 'castle' ? drawCastle : drawVillage)(g, x * PX, y * PX, teamColor(s.owners[k]));
  }
  for (const u of s.units) g.drawImage(unitSprite(u.type, u.player), u.x * PX, u.y * PX, PX, PX);
  return c;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tile = 48;
    this.state = null;
    this.terrain = null;
  }

  setState(state) {
    this.state = state;
    this.terrain = null;
  }

  resize(tile) {
    const s = this.state;
    const dpr = window.devicePixelRatio || 1;
    this.tile = tile;
    this.dpr = dpr;
    this.canvas.width = Math.round(s.width * tile * dpr);
    this.canvas.height = Math.round(s.height * tile * dpr);
    this.canvas.style.width = `${s.width * tile}px`;
    this.canvas.style.height = `${s.height * tile}px`;
  }

  buildTerrain() {
    const s = this.state;
    const c = document.createElement('canvas');
    c.width = s.width * PX;
    c.height = s.height * PX;
    const g = c.getContext('2d');
    for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) drawTerrainTile(g, s, x, y, x * PX, y * PX);
    this.terrain = c;
    // Only tiles that move (water, bridges, forests) are redrawn for the other frames.
    const moving = [];
    for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (['water', 'bridge', 'forest'].includes(s.tiles[y][x])) moving.push([x, y]);
    this.frames = [c];
    for (let f = 1; f < FRAMES; f++) {
      const fc = document.createElement('canvas');
      fc.width = c.width; fc.height = c.height;
      const fg = fc.getContext('2d');
      fg.drawImage(c, 0, 0);
      for (const [x, y] of moving) drawTerrainTile(fg, s, x, y, x * PX, y * PX, f);
      this.frames.push(fc);
    }
    this.buildings = document.createElement('canvas');
    this.buildings.width = c.width;
    this.buildings.height = c.height;
    this.ownerSig = '';
  }

  refreshBuildings() {
    const s = this.state;
    const sig = JSON.stringify(s.owners);
    if (sig === this.ownerSig) return;
    this.ownerSig = sig;
    const g = this.buildings.getContext('2d');
    g.clearRect(0, 0, this.buildings.width, this.buildings.height);
    for (const k of Object.keys(s.owners)) {
      const [x, y] = k.split(',').map(Number);
      const col = teamColor(s.owners[k]);
      if (s.tiles[y][x] === 'castle') drawCastle(g, x * PX, y * PX, col);
      else drawVillage(g, x * PX, y * PX, col);
    }
  }

  draw(ui, now) {
    const s = this.state;
    if (!s) return;
    if (!this.terrain) this.buildTerrain();
    this.refreshBuildings();
    const g = this.ctx, T = this.tile;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    const frame = ui.animate === false ? 0 : Math.floor(now / FRAME_MS) % FRAMES;
    g.drawImage(this.frames[frame], 0, 0, s.width * T, s.height * T);
    g.drawImage(this.buildings, 0, 0, s.width * T, s.height * T);
    if (ui.animate !== false) drawSmoke(g, s, T, now);
    const vis = ui.vis || null; // tiles the viewer can see under fog of war
    const seen = (x, y) => !vis || vis.has(key(Math.round(x), Math.round(y)));

    for (const gr of s.graves || []) if (seen(gr.x, gr.y)) drawGrave(g, gr.x * T, gr.y * T, T / PX);
    const goal = s.mission?.objective;
    const wave = Math.floor(now / 300) % 2;
    const pennant = (tx, ty, col, dx = 11, dy = -6) => {
      const p = T / PX, gx = tx * T, gy = ty * T;
      g.fillStyle = '#1c1222'; g.fillRect(gx + dx * p, gy + dy * p, 2 * p, 12 * p); g.fillRect(gx + (dx + 1) * p, gy + (dy - 1) * p, 7 * p, 6 * p);
      g.fillStyle = col; g.fillRect(gx + (dx + 2) * p, gy + dy * p, 5 * p, 4 * p - wave * p);
      g.fillStyle = '#fff8e8'; g.fillRect(gx + (dx + 0.5) * p, gy + (dy + 1) * p, p, 10 * p);
    };
    if (goal?.kind === 'reach' || goal?.kind === 'escort') pennant(goal.x, goal.y, '#ffd84a');
    if (goal?.kind === 'flag') {
      pennant(goal.home.x, goal.home.y, '#8af078');
      if (s.flag.carrier === null && seen(s.flag.x, s.flag.y)) pennant(s.flag.x, s.flag.y, '#2f6fdb', 6, 2);
    }

    const blink = Math.floor(now / 400) % 2;
    const unit = Math.max(2, Math.round(T / PX)); // one art pixel on screen
    const fillTiles = (set, fill, edge) => {
      if (!set) return;
      for (const k of set) {
        const [x, y] = k.split(',').map(Number);
        g.fillStyle = fill;
        g.fillRect(x * T, y * T, T, T);
        g.fillStyle = edge;
        g.fillRect(x * T, y * T, T, unit); g.fillRect(x * T, y * T + T - unit, T, unit);
        g.fillRect(x * T, y * T, unit, T); g.fillRect(x * T + T - unit, y * T, unit, T);
      }
    };
    fillTiles(ui.dangerSet, 'rgba(255, 90, 40, 0.18)', 'rgba(255, 90, 40, 0.25)');
    fillTiles(ui.moveSet, blink ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.26)', 'rgba(255,255,255,0.55)');
    fillTiles(ui.attackSet, blink ? 'rgba(255, 40, 40, 0.42)' : 'rgba(255, 40, 40, 0.32)', 'rgba(255, 210, 210, 0.7)');
    fillTiles(ui.healSet, blink ? 'rgba(60, 255, 120, 0.42)' : 'rgba(60, 255, 120, 0.32)', 'rgba(210, 255, 220, 0.7)');

    if (ui.path && ui.path.length > 1) {
      g.fillStyle = 'rgba(255, 236, 120, 0.95)';
      for (let i = 1; i < ui.path.length; i++) {
        const a = ui.path[i - 1], b = ui.path[i];
        const x0 = Math.min(a.x, b.x) * T + T / 2 - unit, y0 = Math.min(a.y, b.y) * T + T / 2 - unit;
        const w = Math.abs(a.x - b.x) * T + unit * 2, h = Math.abs(a.y - b.y) * T + unit * 2;
        g.fillRect(x0, y0, w, h);
      }
      const end = ui.path[ui.path.length - 1];
      g.fillRect(end.x * T + T / 2 - unit * 3, end.y * T + T / 2 - unit * 3, unit * 6, unit * 6);
    }

    const sorted = s.units.slice().sort((a, b) => a.y - b.y);
    for (const u of sorted) {
      let ux = u.x, uy = u.y, hop = 0;
      const walking = ui.anim && ui.anim.unitId === u.id;
      if (walking) ({ x: ux, y: uy, hop } = animPos(ui.anim, now));
      if (u.player !== ui.viewer && !seen(ux, uy)) continue;
      let shake = 0;
      if (ui.hit && ui.hit.unitId === u.id && now - ui.hit.t0 < 320) shake = (Math.floor((now - ui.hit.t0) / 40) % 2 ? 1 : -1) * unit;
      // attack swing: lunge towards the target and back
      let lx = 0, ly = 0;
      if (ui.lunge && ui.lunge.unitId === u.id) {
        const f = Math.min(1, (now - ui.lunge.t0) / ui.lunge.dur);
        const k = Math.sin(f * Math.PI) * 0.32 * T;
        lx = ui.lunge.dx * k; ly = ui.lunge.dy * k;
      }
      const idle = !u.done && u.player === s.current;
      // walking units hop with each step; idle ready units breathe
      const y0 = uy * T - Math.round(hop * unit * 1.5);
      const breath = !walking && idle && Math.floor(now / 520 + u.id * 0.37) % 2 === 1;
      if (u.vip) {
        // gold ring under the unit being escorted
        g.fillStyle = 'rgba(255, 216, 74, 0.85)';
        g.fillRect(ux * T + unit * 3, uy * T + T - unit * 2, T - unit * 6, unit);
      }
      drawUnit(g, u, ux * T + shake + lx, y0 + ly, T, { dim: u.done && u.player === s.current, selected: ui.selected === u.id, breath });
      if (s.flag && s.flag.carrier === u.id) {
        const p = T / PX, bx = ux * T + 12 * p, by = y0 + ly - 3 * p;
        g.fillStyle = '#1c1222'; g.fillRect(bx, by, p, 9 * p); g.fillRect(bx + p, by - p, 5 * p, 5 * p);
        g.fillStyle = '#2f6fdb'; g.fillRect(bx + p, by, 4 * p, 3 * p - wave * p);
      }
    }

    for (const sp of ui.sparks || []) drawSparks(g, sp.x * T + T / 2, sp.y * T + T / 2, (now - sp.t0) / 450, unit, sp.seed || 0, sp.colors);
    if (ui.sparks) ui.sparks = ui.sparks.filter(sp => now - sp.t0 < 450);

    if (ui.atmosphere !== false) {
      drawDaylight(g, s, s.width * T, s.height * T, T);
      drawWeather(g, weatherFor(s), s.width * T, s.height * T, T, now);
    }

    if (vis) {
      g.fillStyle = 'rgba(12, 16, 44, 0.5)';
      for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (!vis.has(key(x, y))) g.fillRect(x * T, y * T, T, T);
    }

    // Cursor: chunky corner brackets
    const cursor = ui.pendingTarget || ui.hover;
    if (cursor) {
      const c = ui.pendingTarget ? '#ff4040' : '#ffffff';
      const off = blink ? 0 : unit;
      const x0 = cursor.x * T - off, y0 = cursor.y * T - off, sz = T + off * 2, l = T / 3;
      g.fillStyle = '#1c1222';
      bracket(g, x0 - 1, y0 - 1, sz + 2, l + 1, unit + 2);
      g.fillStyle = c;
      bracket(g, x0, y0, sz, l, unit);
    }

    ui.popups = (ui.popups || []).filter(p => now - p.t0 < 1100);
    for (const p of ui.popups) {
      const age = (now - p.t0) / 1100;
      let px = p.x * T + T / 2; const py = p.y * T + T * 0.3 - Math.min(age * 3, 1) * T * 0.35;
      g.globalAlpha = age > 0.75 ? (1 - age) * 4 : 1;
      const bounce = 1 + Math.max(0, 0.45 - age * 2.2) * Math.abs(Math.sin(age * 18));
      g.font = `700 ${Math.round(T * 0.42 * bounce)}px ${UI_FONT}`;
      g.textAlign = 'center';
      g.lineJoin = 'round';
      g.lineWidth = Math.max(3, T / 10);
      // Keep the whole word on the board when the unit stands near an edge.
      const half = g.measureText(p.text).width / 2 + g.lineWidth;
      px = Math.min(Math.max(px, half), s.width * T - half);
      g.strokeStyle = '#1c1222';
      g.strokeText(p.text, px, py);
      g.fillStyle = p.color || '#fff';
      g.fillText(p.text, px, py);
      g.globalAlpha = 1;
    }
  }
}

function bracket(g, x, y, s, l, w) {
  g.fillRect(x, y, l, w); g.fillRect(x, y, w, l);
  g.fillRect(x + s - l, y, l, w); g.fillRect(x + s - w, y, w, l);
  g.fillRect(x, y + s - w, l, w); g.fillRect(x, y + s - l, w, l);
  g.fillRect(x + s - l, y + s - w, l, w); g.fillRect(x + s - w, y + s - l, w, l);
}

function animPos(anim, now) {
  const steps = anim.path.length - 1;
  if (steps <= 0) return anim.path[0];
  const t = Math.max(0, Math.min(1, (now - anim.t0) / (anim.perStep * steps))) * steps;
  const i = Math.min(steps - 1, Math.floor(t));
  const f = t - i;
  const a = anim.path[i], b = anim.path[i + 1];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, hop: Math.sin(f * Math.PI) };
}

/** Draws a unit sprite with its rank stars and health number. */
export function drawUnit(g, u, px, py, T, { dim = false, selected = false, breath = false } = {}) {
  g.imageSmoothingEnabled = false;
  const unit = T / PX;
  if (selected) {
    g.fillStyle = 'rgba(255, 236, 120, 0.55)';
    g.fillRect(px + unit * 3, py + T - unit * 3, T - unit * 6, unit * 2);
  }
  const spr = unitSprite(u.type, u.player, dim);
  if (breath) {
    // Breathing: the upper body sinks one art pixel while the feet stay planted.
    const cut = 16, sp = T / UNIT_PX;
    g.drawImage(spr, 0, cut, UNIT_PX, UNIT_PX - cut, px, py + cut * sp, T, T - cut * sp);
    g.drawImage(spr, 0, 0, UNIT_PX, cut, px, py + sp, T, cut * sp);
  } else {
    g.drawImage(spr, px, py, T, T);
  }

  for (let i = 0; i < (u.level || 0); i++) pixelStar(g, px + unit * (0.5 + i * 3.2), py, unit);
  let bx = px + T - unit * 3.2;
  for (const kind of ['poison', 'slow', 'shield']) {
    if (!u.status?.[kind]) continue;
    drawStatusBadge(g, kind, bx, py + unit * 0.2, unit * 0.6);
    bx -= unit * 3.2;
  }

  if (u.hp < MAX_HP) {
    const label = String(Math.max(1, Math.ceil(u.hp / 10)));
    const size = Math.round(T * 0.36);
    g.font = `700 ${size}px ${UI_FONT}`;
    g.textAlign = 'left';
    g.textBaseline = 'bottom';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(3, T / 12);
    g.strokeStyle = '#1c1222';
    g.strokeText(label, px + unit, py + T + unit);
    g.fillStyle = u.hp > 40 ? '#ffffff' : '#ff7a6a';
    g.fillText(label, px + unit, py + T + unit);
    g.textBaseline = 'alphabetic';
  }
}

function pixelStar(g, x, y, p) {
  const shape = ['..k..', '.kyk.', 'kyyyk', '.kyk.', '..k..'];
  shape.forEach((row, j) => {
    for (let i = 0; i < 5; i++) {
      if (row[i] === '.') continue;
      g.fillStyle = row[i] === 'k' ? '#1c1222' : '#ffe04a';
      g.fillRect(x + i * p * 0.6, y + j * p * 0.6, p * 0.6 + 0.5, p * 0.6 + 0.5);
    }
  });
}
