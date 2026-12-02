// Canvas renderer. Everything is drawn procedurally, so there are no image assets.
import { PLAYER_COLORS, MAX_HP, UNITS } from './data.js';
import { key, ownerAt } from './game.js';

const NEUTRAL = { main: '#9a8f7a', light: '#d6ccb4', dark: '#4d463a' };

function hash(x, y, n = 0) {
  let h = (x * 374761393 + y * 668265263 + n * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function teamColor(p) {
  return p === null || p === undefined ? NEUTRAL : PLAYER_COLORS[p];
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tile = 48;
    this.terrainCache = null;
    this.state = null;
  }

  setState(state) {
    this.state = state;
    this.terrainCache = null;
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
    this.terrainCache = null;
  }

  buildTerrain() {
    const s = this.state, T = this.tile, dpr = this.dpr;
    const c = document.createElement('canvas');
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    for (let y = 0; y < s.height; y++) {
      for (let x = 0; x < s.width; x++) drawTerrain(g, s, x, y, T);
    }
    // Faint grid
    g.strokeStyle = 'rgba(0,0,0,0.08)';
    g.lineWidth = 1;
    for (let x = 0; x <= s.width; x++) { g.beginPath(); g.moveTo(x * T + 0.5, 0); g.lineTo(x * T + 0.5, s.height * T); g.stroke(); }
    for (let y = 0; y <= s.height; y++) { g.beginPath(); g.moveTo(0, y * T + 0.5); g.lineTo(s.width * T, y * T + 0.5); g.stroke(); }
    this.terrainCache = c;
  }

  draw(ui, now) {
    const s = this.state;
    if (!s) return;
    if (!this.terrainCache) this.buildTerrain();
    const g = this.ctx, T = this.tile;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.terrainCache, 0, 0);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Buildings (owner colours change, so drawn every frame)
    for (const k of Object.keys(s.owners)) {
      const [x, y] = k.split(',').map(Number);
      const col = teamColor(s.owners[k]);
      if (s.tiles[y][x] === 'castle') drawCastle(g, x * T, y * T, T, col);
      else drawVillage(g, x * T, y * T, T, col, hash(x, y, 9));
    }

    // Highlights
    const fill = (set, color) => {
      if (!set) return;
      g.fillStyle = color;
      for (const k of set) {
        const [x, y] = k.split(',').map(Number);
        g.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
      }
    };
    const pulse = 0.5 + 0.5 * Math.sin(now / 250);
    fill(ui.dangerSet, 'rgba(230, 80, 40, 0.22)');
    fill(ui.moveSet, `rgba(80, 160, 255, ${0.32 + pulse * 0.1})`);
    fill(ui.attackSet, `rgba(255, 60, 60, ${0.35 + pulse * 0.15})`);
    fill(ui.healSet, `rgba(80, 230, 120, ${0.35 + pulse * 0.15})`);

    if (ui.path && ui.path.length > 1) {
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.lineWidth = Math.max(3, T / 10);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      ui.path.forEach((p, i) => {
        const px = p.x * T + T / 2, py = p.y * T + T / 2;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      });
      g.stroke();
      const end = ui.path[ui.path.length - 1];
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(end.x * T + T / 2, end.y * T + T / 2, T / 7, 0, Math.PI * 2);
      g.fill();
    }

    // Units
    const sorted = s.units.slice().sort((a, b) => a.y - b.y);
    for (const u of sorted) {
      let ux = u.x, uy = u.y;
      if (ui.anim && ui.anim.unitId === u.id) {
        const pos = animPos(ui.anim, now);
        ux = pos.x; uy = pos.y;
      }
      let shake = 0;
      if (ui.hit && ui.hit.unitId === u.id && now - ui.hit.t0 < 300) shake = Math.sin((now - ui.hit.t0) / 20) * T * 0.06;
      drawUnit(g, u, ux * T + shake, uy * T, T, { dim: u.done && u.player === s.current, selected: ui.selected === u.id });
    }

    // Target marker
    if (ui.pendingTarget) {
      const t = ui.pendingTarget;
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      const m = 3 + pulse * 3;
      g.strokeRect(t.x * T + m, t.y * T + m, T - 2 * m, T - 2 * m);
    }

    // Hover cursor
    if (ui.hover) {
      const { x, y } = ui.hover;
      g.strokeStyle = 'rgba(255, 230, 120, 0.95)';
      g.lineWidth = 2.5;
      cornerBox(g, x * T + 2, y * T + 2, T - 4, T / 4);
    }

    // Floating numbers
    ui.popups = (ui.popups || []).filter(p => now - p.t0 < 1100);
    for (const p of ui.popups) {
      const age = (now - p.t0) / 1100;
      g.globalAlpha = 1 - age * age;
      g.font = `bold ${Math.round(T * 0.38)}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(0,0,0,0.75)';
      const px = p.x * T + T / 2, py = p.y * T + T * 0.35 - age * T * 0.6;
      g.strokeText(p.text, px, py);
      g.fillStyle = p.color || '#fff';
      g.fillText(p.text, px, py);
      g.globalAlpha = 1;
    }
  }
}

function animPos(anim, now) {
  const steps = anim.path.length - 1;
  if (steps <= 0) return anim.path[0];
  const t = Math.max(0, Math.min(1, (now - anim.t0) / (anim.perStep * steps))) * steps;
  const i = Math.min(steps - 1, Math.floor(t));
  const f = t - i;
  const a = anim.path[i], b = anim.path[i + 1];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

function cornerBox(g, x, y, s, l) {
  g.beginPath();
  g.moveTo(x, y + l); g.lineTo(x, y); g.lineTo(x + l, y);
  g.moveTo(x + s - l, y); g.lineTo(x + s, y); g.lineTo(x + s, y + l);
  g.moveTo(x + s, y + s - l); g.lineTo(x + s, y + s); g.lineTo(x + s - l, y + s);
  g.moveTo(x + l, y + s); g.lineTo(x, y + s); g.lineTo(x, y + s - l);
  g.stroke();
}

// ---------- Terrain ----------

const GRASS = ['#86bf5e', '#80b957', '#8ac463', '#7db455'];

function grass(g, x, y, T) {
  g.fillStyle = GRASS[Math.floor(hash(x, y) * GRASS.length)];
  g.fillRect(x * T, y * T, T, T);
  g.strokeStyle = 'rgba(40, 90, 30, 0.35)';
  g.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const gx = x * T + hash(x, y, i + 1) * T * 0.8 + T * 0.1;
    const gy = y * T + hash(x, y, i + 11) * T * 0.8 + T * 0.15;
    g.beginPath();
    g.moveTo(gx - 2, gy); g.lineTo(gx - 1, gy - 4);
    g.moveTo(gx + 1, gy); g.lineTo(gx + 2, gy - 4);
    g.stroke();
  }
}

const isRoadLike = (s, x, y) => x >= 0 && y >= 0 && x < s.width && y < s.height &&
  ['road', 'bridge', 'castle', 'village'].includes(s.tiles[y][x]);
const isWater = (s, x, y) => x >= 0 && y >= 0 && x < s.width && y < s.height && s.tiles[y][x] === 'water';

function drawTerrain(g, s, x, y, T) {
  const t = s.tiles[y][x];
  const px = x * T, py = y * T;
  if (t === 'water' || t === 'bridge') {
    g.fillStyle = '#3f86c9';
    g.fillRect(px, py, T, T);
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + T * (0.25 + i * 0.27) + hash(x, y, i) * 4;
      const wx = px + hash(x, y, i + 5) * T * 0.4;
      g.beginPath();
      g.moveTo(wx, wy);
      g.quadraticCurveTo(wx + T * 0.12, wy - 3, wx + T * 0.25, wy);
      g.quadraticCurveTo(wx + T * 0.37, wy + 3, wx + T * 0.5, wy);
      g.stroke();
    }
    // shore lines
    g.fillStyle = 'rgba(230, 215, 160, 0.9)';
    const e = Math.max(2, T * 0.06);
    if (!isWater(s, x, y - 1) && s.tiles[y - 1]?.[x] !== 'bridge' && y > 0) g.fillRect(px, py, T, e);
    if (!isWater(s, x, y + 1) && s.tiles[y + 1]?.[x] !== 'bridge' && y < s.height - 1) g.fillRect(px, py + T - e, T, e);
    if (t === 'bridge') {
      const vertical = !isWater(s, x, y - 1) || !isWater(s, x, y + 1);
      g.fillStyle = '#9c6b3c';
      g.strokeStyle = '#5e3d1d';
      g.lineWidth = 1;
      if (vertical) {
        g.fillRect(px + T * 0.2, py, T * 0.6, T);
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(px + T * 0.2, py + i * T / 5 + 1); g.lineTo(px + T * 0.8, py + i * T / 5 + 1); g.stroke(); }
        g.fillStyle = '#5e3d1d';
        g.fillRect(px + T * 0.17, py, T * 0.06, T); g.fillRect(px + T * 0.77, py, T * 0.06, T);
      } else {
        g.fillRect(px, py + T * 0.2, T, T * 0.6);
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(px + i * T / 5 + 1, py + T * 0.2); g.lineTo(px + i * T / 5 + 1, py + T * 0.8); g.stroke(); }
        g.fillStyle = '#5e3d1d';
        g.fillRect(px, py + T * 0.17, T, T * 0.06); g.fillRect(px, py + T * 0.77, T, T * 0.06);
      }
    }
    return;
  }

  grass(g, x, y, T);

  if (t === 'road' || t === 'castle' || t === 'village') {
    g.fillStyle = '#d8c28d';
    const w = T * 0.34, c = T / 2;
    if (t === 'road') g.fillRect(px + c - w / 2, py + c - w / 2, w, w);
    const arms = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const [dx, dy] of arms) {
      if (!isRoadLike(s, x + dx, y + dy)) continue;
      if (t !== 'road' && s.tiles[y + dy][x + dx] !== 'road' && s.tiles[y + dy][x + dx] !== 'bridge') continue;
      if (dx === 0) g.fillRect(px + c - w / 2, dy < 0 ? py : py + c, w, T / 2);
      else g.fillRect(dx < 0 ? px : px + c, py + c - w / 2, T / 2, w);
    }
  } else if (t === 'forest') {
    const trees = [[0.28, 0.42], [0.72, 0.38], [0.5, 0.72], [0.2, 0.82], [0.82, 0.8]];
    for (let i = 0; i < trees.length; i++) {
      const [tx, ty] = trees[i];
      const r = T * (0.17 + hash(x, y, i) * 0.06);
      const cx = px + tx * T, cy = py + ty * T;
      g.fillStyle = '#5b3b1f';
      g.fillRect(cx - T * 0.03, cy, T * 0.06, T * 0.1);
      g.fillStyle = '#2f6b2a';
      g.beginPath(); g.moveTo(cx, cy - r * 1.6); g.lineTo(cx + r, cy + r * 0.3); g.lineTo(cx - r, cy + r * 0.3); g.closePath(); g.fill();
      g.fillStyle = '#3f8a37';
      g.beginPath(); g.moveTo(cx, cy - r * 1.6); g.lineTo(cx + r * 0.35, cy - r * 0.3); g.lineTo(cx - r * 0.6, cy + r * 0.1); g.closePath(); g.fill();
    }
  } else if (t === 'hill') {
    const mound = (cx, cy, w, h) => {
      g.fillStyle = '#9aa556';
      g.beginPath(); g.ellipse(cx, cy, w, h, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#b5bf6c';
      g.beginPath(); g.ellipse(cx - w * 0.25, cy - h * 0.25, w * 0.5, h * 0.55, 0, Math.PI, 0); g.fill();
      g.strokeStyle = '#6c7838'; g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(cx, cy, w, h, 0, Math.PI, 0); g.stroke();
    };
    mound(px + T * 0.34, py + T * 0.62, T * 0.3, T * 0.3);
    mound(px + T * 0.7, py + T * 0.85, T * 0.26, T * 0.26);
  } else if (t === 'mountain') {
    const peak = (cx, base, w, h) => {
      g.fillStyle = '#7d7a77';
      g.beginPath(); g.moveTo(cx - w, base); g.lineTo(cx, base - h); g.lineTo(cx + w, base); g.closePath(); g.fill();
      g.fillStyle = '#a19d98';
      g.beginPath(); g.moveTo(cx - w, base); g.lineTo(cx, base - h); g.lineTo(cx - w * 0.1, base); g.closePath(); g.fill();
      g.fillStyle = '#f4f4f4';
      g.beginPath(); g.moveTo(cx, base - h); g.lineTo(cx + w * 0.3, base - h * 0.7); g.lineTo(cx, base - h * 0.62); g.lineTo(cx - w * 0.3, base - h * 0.7); g.closePath(); g.fill();
    };
    peak(px + T * 0.62, py + T * 0.92, T * 0.38, T * 0.8);
    peak(px + T * 0.3, py + T * 0.95, T * 0.3, T * 0.55);
  }
}

// ---------- Buildings ----------

function drawVillage(g, px, py, T, col, r) {
  const house = (hx, hy, w) => {
    g.fillStyle = '#efe2c4';
    g.fillRect(hx - w / 2, hy - w * 0.55, w, w * 0.55);
    g.fillStyle = '#5a3d22';
    g.fillRect(hx - w * 0.1, hy - w * 0.3, w * 0.2, w * 0.3);
    g.fillStyle = col.main;
    g.beginPath(); g.moveTo(hx - w * 0.62, hy - w * 0.5); g.lineTo(hx, hy - w * 1.05); g.lineTo(hx + w * 0.62, hy - w * 0.5); g.closePath(); g.fill();
    g.strokeStyle = col.dark; g.lineWidth = 1.2; g.stroke();
  };
  house(px + T * 0.3, py + T * 0.55, T * 0.32);
  house(px + T * 0.7, py + T * (0.62 + r * 0.05), T * 0.3);
  house(px + T * 0.48, py + T * 0.92, T * 0.3);
}

function drawCastle(g, px, py, T, col) {
  const stone = '#b9b2a6', dark = '#6f685d';
  const baseY = py + T * 0.92;
  g.fillStyle = stone;
  g.fillRect(px + T * 0.14, py + T * 0.45, T * 0.72, baseY - (py + T * 0.45));
  // towers
  g.fillRect(px + T * 0.08, py + T * 0.3, T * 0.22, baseY - (py + T * 0.3));
  g.fillRect(px + T * 0.7, py + T * 0.3, T * 0.22, baseY - (py + T * 0.3));
  // crenellations
  for (const tx of [0.08, 0.7]) {
    for (let i = 0; i < 3; i++) g.fillRect(px + T * (tx + i * 0.08), py + T * 0.24, T * 0.05, T * 0.07);
  }
  for (let i = 0; i < 5; i++) g.fillRect(px + T * (0.32 + i * 0.08), py + T * 0.39, T * 0.05, T * 0.07);
  g.strokeStyle = dark; g.lineWidth = 1.2;
  g.strokeRect(px + T * 0.08, py + T * 0.3, T * 0.22, baseY - (py + T * 0.3));
  g.strokeRect(px + T * 0.7, py + T * 0.3, T * 0.22, baseY - (py + T * 0.3));
  g.strokeRect(px + T * 0.3, py + T * 0.45, T * 0.4, baseY - (py + T * 0.45));
  // gate
  g.fillStyle = '#3d2a17';
  g.beginPath();
  g.moveTo(px + T * 0.41, baseY); g.lineTo(px + T * 0.41, py + T * 0.7);
  g.arc(px + T * 0.5, py + T * 0.7, T * 0.09, Math.PI, 0); g.lineTo(px + T * 0.59, baseY); g.closePath(); g.fill();
  // banner
  g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(px + T * 0.5, py + T * 0.39); g.lineTo(px + T * 0.5, py + T * 0.04); g.stroke();
  g.fillStyle = col.main;
  g.beginPath(); g.moveTo(px + T * 0.5, py + T * 0.05); g.lineTo(px + T * 0.8, py + T * 0.12); g.lineTo(px + T * 0.5, py + T * 0.2); g.closePath(); g.fill();
  // coloured tower tops
  g.fillStyle = col.main;
  g.fillRect(px + T * 0.08, py + T * 0.31, T * 0.22, T * 0.05);
  g.fillRect(px + T * 0.7, py + T * 0.31, T * 0.22, T * 0.05);
}

// ---------- Units ----------

export function drawUnit(g, u, px, py, T, { dim = false, selected = false } = {}) {
  const col = teamColor(u.player);
  const cx = px + T / 2, cy = py + T * 0.5, r = T * 0.34;
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.beginPath(); g.ellipse(cx, py + T * 0.86, r * 0.95, r * 0.32, 0, 0, Math.PI * 2); g.fill();

  if (selected) {
    g.strokeStyle = '#fff6b0'; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, r + 4, 0, Math.PI * 2); g.stroke();
  }
  const grad = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  grad.addColorStop(0, col.light);
  grad.addColorStop(1, col.main);
  g.fillStyle = grad;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = col.dark; g.lineWidth = 2;
  g.stroke();

  drawIcon(g, u.type, cx, cy, r * 0.62);

  if (dim) {
    g.fillStyle = 'rgba(40,40,40,0.5)';
    g.beginPath(); g.arc(cx, cy, r + 1, 0, Math.PI * 2); g.fill();
  }

  // Rank pips
  for (let i = 0; i < u.level; i++) {
    star(g, px + T * (0.14 + i * 0.13), py + T * 0.14, T * 0.07);
  }
  // HP
  if (u.hp < MAX_HP) {
    const label = String(Math.max(1, Math.ceil(u.hp / 10)));
    const bx = px + T * 0.76, by = py + T * 0.78, br = T * 0.15;
    g.fillStyle = u.hp > 50 ? '#1d1d1d' : '#7a1010';
    g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#fff';
    g.font = `bold ${Math.round(T * 0.2)}px system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, bx, by + 0.5);
    g.textBaseline = 'alphabetic';
  }
}

function star(g, x, y, r) {
  g.fillStyle = '#ffd54a'; g.strokeStyle = '#7a5a00'; g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill(); g.stroke();
}

export function drawIcon(g, type, cx, cy, s) {
  g.save();
  g.strokeStyle = '#fff';
  g.fillStyle = '#fff';
  g.lineWidth = Math.max(1.5, s * 0.16);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  switch (type) {
    case 'warden': { // crown
      g.moveTo(cx - s * 0.8, cy + s * 0.5);
      g.lineTo(cx - s * 0.8, cy - s * 0.4);
      g.lineTo(cx - s * 0.4, cy);
      g.lineTo(cx, cy - s * 0.65);
      g.lineTo(cx + s * 0.4, cy);
      g.lineTo(cx + s * 0.8, cy - s * 0.4);
      g.lineTo(cx + s * 0.8, cy + s * 0.5);
      g.closePath();
      g.fill();
      break;
    }
    case 'footman': { // sword
      g.moveTo(cx - s * 0.6, cy + s * 0.6); g.lineTo(cx + s * 0.6, cy - s * 0.6);
      g.moveTo(cx - s * 0.65, cy + s * 0.15); g.lineTo(cx - s * 0.15, cy + s * 0.65);
      g.stroke();
      break;
    }
    case 'bowman': { // bow and arrow
      g.arc(cx - s * 0.25, cy, s * 0.75, -Math.PI / 2.4, Math.PI / 2.4);
      g.moveTo(cx - s * 0.25 + Math.cos(-Math.PI / 2.4) * s * 0.75, cy + Math.sin(-Math.PI / 2.4) * s * 0.75);
      g.lineTo(cx - s * 0.25 + Math.cos(Math.PI / 2.4) * s * 0.75, cy + Math.sin(Math.PI / 2.4) * s * 0.75);
      g.moveTo(cx - s * 0.6, cy); g.lineTo(cx + s * 0.75, cy);
      g.moveTo(cx + s * 0.5, cy - s * 0.22); g.lineTo(cx + s * 0.75, cy); g.lineTo(cx + s * 0.5, cy + s * 0.22);
      g.stroke();
      break;
    }
    case 'pikeman': { // spear
      g.moveTo(cx - s * 0.7, cy + s * 0.7); g.lineTo(cx + s * 0.35, cy - s * 0.35);
      g.stroke();
      g.beginPath();
      g.moveTo(cx + s * 0.75, cy - s * 0.75); g.lineTo(cx + s * 0.15, cy - s * 0.45); g.lineTo(cx + s * 0.45, cy - s * 0.15);
      g.closePath(); g.fill();
      break;
    }
    case 'outrider': { // horseshoe
      g.arc(cx, cy - s * 0.1, s * 0.55, Math.PI * 0.85, Math.PI * 2.15);
      g.stroke();
      g.beginPath();
      g.moveTo(cx - s * 0.5, cy + s * 0.15); g.lineTo(cx - s * 0.55, cy + s * 0.65);
      g.moveTo(cx + s * 0.5, cy + s * 0.15); g.lineTo(cx + s * 0.55, cy + s * 0.65);
      g.stroke();
      break;
    }
    case 'mender': { // cross
      const w = s * 0.28;
      g.rect(cx - w, cy - s * 0.75, w * 2, s * 1.5);
      g.rect(cx - s * 0.75, cy - w, s * 1.5, w * 2);
      g.fill();
      break;
    }
    case 'bulwark': { // shield
      g.moveTo(cx, cy - s * 0.8);
      g.lineTo(cx + s * 0.7, cy - s * 0.5);
      g.quadraticCurveTo(cx + s * 0.65, cy + s * 0.45, cx, cy + s * 0.85);
      g.quadraticCurveTo(cx - s * 0.65, cy + s * 0.45, cx - s * 0.7, cy - s * 0.5);
      g.closePath();
      g.fill();
      break;
    }
    case 'trebuchet': { // frame, arm and wheels
      g.moveTo(cx - s * 0.7, cy + s * 0.35); g.lineTo(cx + s * 0.7, cy + s * 0.35);
      g.moveTo(cx - s * 0.3, cy + s * 0.35); g.lineTo(cx, cy - s * 0.2); g.lineTo(cx + s * 0.3, cy + s * 0.35);
      g.moveTo(cx - s * 0.6, cy + s * 0.1); g.lineTo(cx + s * 0.75, cy - s * 0.75);
      g.stroke();
      g.beginPath();
      g.arc(cx - s * 0.45, cy + s * 0.6, s * 0.2, 0, Math.PI * 2);
      g.arc(cx + s * 0.45, cy + s * 0.6, s * 0.2, 0, Math.PI * 2);
      g.fill();
      break;
    }
    default:
      g.arc(cx, cy, s * 0.5, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

export { key, ownerAt, UNITS };
