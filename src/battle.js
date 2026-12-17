// Battle close-up: a short side-view scene of an attack, shown over the map. Tap to skip.
import { UNITS, TERRAIN, MAX_HP, PLAYER_COLORS } from './data.js';
import { UNIT_PX, unitSprite } from './sprites.js';
import { drawSparks } from './effects.js';
import { sfx } from './audio.js';

const W = 256, H = 112, HALF = W / 2, GROUND = 70;
const SIZE = UNIT_PX * 2; // units drawn at double size

let el = null;
function build() {
  el = document.createElement('div');
  el.className = 'battle';
  el.hidden = true;
  el.innerHTML = `<div class="battle-box panel">
      <div class="battle-side left"><b class="bn"></b><small class="bt"></small><div class="hpbar"><i></i></div><span class="hpnum"></span></div>
      <div class="battle-side right"><b class="bn"></b><small class="bt"></small><div class="hpbar"><i></i></div><span class="hpnum"></span></div>
      <canvas width="${W}" height="${H}"></canvas>
      <div class="battle-pops"></div>
      <small class="battle-skip">Tap to skip</small>
    </div>`;
  document.body.append(el);
}

// Cached side-view backdrops per terrain/owner.
const backdrops = new Map();
const SKY = { day: ['#5a9af0', '#bfe0ff'] };

/** Side-view scenery matched to the terrain each fighter stands on. */
function backdrop(terrain, owner) {
  const k = `${terrain}:${owner}`;
  if (backdrops.has(k)) return backdrops.get(k);
  const c = document.createElement('canvas');
  c.width = HALF; c.height = H;
  const g = c.getContext('2d');
  const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, SKY.day[0]); sky.addColorStop(1, SKY.day[1]);
  r(0, 0, HALF, GROUND, sky);
  // clouds
  for (const [cx, cy, w] of [[18, 10, 22], [80, 6, 16], [110, 16, 12]]) { r(cx, cy, w, 4, '#ffffff'); r(cx + 3, cy - 3, w - 8, 3, '#ffffff'); r(cx, cy + 4, w, 1, '#d8e8ff'); }
  const ridge = (base, amp, period, col, seed = 0) => {
    for (let x = 0; x < HALF; x++) {
      const y = Math.round(base - Math.abs(Math.sin((x + seed) / period)) * amp - Math.sin((x + seed) / (period / 3)) * amp * 0.15);
      r(x, y, 1, GROUND - y + 2, col);
    }
  };
  const pine = (x, base, h, dark) => {
    const cols = dark ? ['#1a5a22', '#24782c'] : ['#1a6e22', '#2ea036'];
    for (let i = 0; i < h; i++) { const w = Math.round((i / h) * h * 0.55) + 1; r(x - w, base - h + i, w * 2 + 1, 1, i % 3 === 0 ? cols[0] : cols[1]); }
    r(x, base, 1, 3, '#7a4a1e');
  };
  const col = owner === null || owner === undefined ? { main: '#e8e8f0', light: '#fff', dark: '#a8a8b8' } : PLAYER_COLORS[owner];

  // far layer
  if (terrain === 'mountain') {
    for (const [px0, h, w] of [[20, 46, 34], [70, 56, 40], [118, 40, 30]]) {
      for (let i = 0; i < h; i++) {
        const half = Math.round((i / h) * w);
        r(px0 - half, GROUND - h + i, half * 2 + 1, 1, i < h * 0.28 ? '#ffffff' : i % 4 === 0 ? '#8a847c' : '#9a948c');
        r(px0 - half, GROUND - h + i, 1, 1, '#6a645e');
      }
    }
  } else if (terrain === 'hill') {
    ridge(GROUND - 6, 22, 26, '#d8cfa0', 5); ridge(GROUND - 2, 12, 18, '#b8a878', 30);
  } else {
    ridge(GROUND - 8, 8, 18, '#8cc87a'); ridge(GROUND - 4, 5, 11, '#6aaa5a', 40);
  }
  // middle layer
  if (terrain === 'forest') {
    for (let x = 4; x < HALF; x += 11) pine(x + ((x * 7) % 5), GROUND - 2, 26 + ((x * 13) % 10), true);
    for (let x = 0; x < HALF; x += 17) pine(x + 6, GROUND + 2, 18 + ((x * 5) % 6), false);
  } else if (terrain === 'castle') {
    r(0, GROUND - 34, HALF, 34, '#1c1222'); r(0, GROUND - 33, HALF, 33, '#c4c0b8');
    for (let x = 0; x < HALF; x += 10) { r(x, GROUND - 38, 6, 5, '#1c1222'); r(x + 1, GROUND - 37, 4, 4, '#e8e4dc'); }
    for (let y = GROUND - 30; y < GROUND; y += 5) for (let x = (y % 10 ? 0 : 5); x < HALF; x += 10) r(x, y, 9, 1, '#8a8680');
    for (const tx of [18, 96]) { r(tx, GROUND - 52, 18, 52, '#1c1222'); r(tx + 1, GROUND - 51, 16, 51, '#e8e4dc'); r(tx + 1, GROUND - 51, 16, 6, col.main); r(tx + 7, GROUND - 40, 4, 6, '#1c1222'); r(tx + 8, GROUND - 60, 1, 9, '#1c1222'); r(tx + 9, GROUND - 60, 6, 4, col.main); }
  } else if (terrain === 'village') {
    for (const [hx, w] of [[10, 26], [52, 22], [92, 28]]) {
      const top = GROUND - 30;
      for (let i = 0; i < 12; i++) r(hx - 2 + i, top + 12 - i, w + 4 - i * 2 > 0 ? w + 4 - i * 2 : 1, 1, i % 2 ? col.main : col.light);
      r(hx, top + 12, w, 18, '#1c1222'); r(hx + 1, top + 13, w - 2, 17, '#f4ecd8');
      r(hx + w / 2 - 2, top + 21, 5, 9, '#7a4a1e'); r(hx + 4, top + 16, 4, 4, '#6ab4ff');
    }
  } else if (terrain === 'plain' || terrain === 'road') {
    for (const bx of [12, 58, 104]) { r(bx, GROUND - 7, 12, 7, '#2e9e2a'); r(bx + 2, GROUND - 10, 8, 4, '#3cb83a'); r(bx + 3, GROUND - 9, 3, 2, '#8ee852'); }
  }
  // ground
  const groundCol = {
    road: ['#b27a44', '#8a5a2e', '#cc9660'], hill: ['#c8b888', '#a89868', '#e6dcb4'], mountain: ['#9a948c', '#6a645e', '#c4beb4'],
    castle: ['#a8a49c', '#7a7670', '#d4d0c8'],
  }[terrain] || ['#5ec634', '#3e9a22', '#8ee852'];
  if (terrain === 'water' || terrain === 'bridge') {
    r(0, GROUND - 4, HALF, H - GROUND + 4, '#2f7ae8');
    for (let y = GROUND; y < H; y += 5) for (let x = (y * 3) % 12; x < HALF; x += 12) r(x, y, 5, 1, '#6cb4ff');
    r(0, GROUND - 4, HALF, 9, '#9a6428'); r(0, GROUND - 3, HALF, 6, '#d8a050');
    for (let x = 0; x < HALF; x += 6) r(x, GROUND - 3, 1, 6, '#9a6428');
    for (let x = 10; x < HALF; x += 36) r(x, GROUND + 5, 4, H - GROUND, '#7a4a1e');
  } else {
    r(0, GROUND - 4, HALF, H - GROUND + 4, groundCol[0]);
    r(0, GROUND - 4, HALF, 1, groundCol[2]);
    for (let i = 0; i < 160; i++) {
      const x = (i * 37) % HALF, y = GROUND - 2 + ((i * 53) % (H - GROUND + 2));
      r(x, y, 1 + (i % 2), 1, i % 3 ? groundCol[1] : groundCol[2]);
    }
    if (terrain === 'road') { r(0, GROUND + 8, HALF, 1, '#8a5a2e'); }
  }
  backdrops.set(k, c);
  return c;
}

/** A 32x32 portrait: the unit standing in front of scenery for its terrain. */
export function portrait(canvas, type, player, terrain = 'plain', owner = null) {
  canvas.width = 32; canvas.height = 32;
  canvas.classList.add('portrait');
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(backdrop(terrain, owner), 44, 38, 32, 32, 0, 0, 32, 32);
  g.drawImage(unitSprite(type, player), 4, 5);
  return canvas;
}

const PROJECTILE = { bowman: 'arrow', mender: 'magic', trebuchet: 'stone', dragon: 'fire' };
const LAUNCH_SFX = { arrow: 'arrow', magic: 'magic', stone: 'boom', fire: 'fire' };

/**
 * Plays the close-up. info: { attacker, defender, atkTerrain, defTerrain, atkOwner, defOwner,
 * atkHp, defHp (before), result (from attack()) }. Resolves when done or skipped.
 */
let finishCurrent = null;

/** Ends the close-up that is playing now, if any (e.g. when the player skips a computer turn). */
export function skipBattle() { if (finishCurrent) finishCurrent(); }

export function playBattle(info) {
  if (!el) build();
  const { attacker: A, defender: D, result: r } = info;
  const canvas = el.querySelector('canvas');
  const g = canvas.getContext('2d');
  const left = el.querySelector('.battle-side.left'), right = el.querySelector('.battle-side.right');
  const pops = el.querySelector('.battle-pops');
  pops.innerHTML = '';
  const fill = (side, u, hp) => {
    side.querySelector('.bn').textContent = UNITS[u.type].name;
    side.querySelector('.bt').textContent = TERRAIN[side === left ? info.atkTerrain : info.defTerrain].name;
    side.style.setProperty('--team', PLAYER_COLORS[u.player].main);
    setHp(side, hp);
  };
  const setHp = (side, hp) => {
    side.querySelector('.hpbar i').style.width = `${Math.max(0, hp) / MAX_HP * 100}%`;
    side.querySelector('.hpnum').textContent = Math.max(0, Math.round(hp));
  };
  fill(left, A, info.atkHp);
  fill(right, D, info.defHp);
  el.hidden = false;

  const bgL = backdrop(info.atkTerrain, info.atkOwner), bgR = backdrop(info.defTerrain, info.defOwner);
  const sprA = unitSprite(A.type, A.player), sprD = unitSprite(D.type, D.player);

  // Timeline (ms)
  const strike = 300, counterAt = 1250;
  const events = [{ at: strike, who: 'A' }];
  if (!r.killed && r.counter > 0) events.push({ at: counterAt, who: 'D' });
  const end = (events.length > 1 ? counterAt : strike) + 1150;
  const impactDelay = who => (PROJECTILE[(who === 'A' ? A : D).type] ? 380 : 260);

  return new Promise(resolve => {
    const t0 = performance.now();
    const fired = new Set();
    let done = false;
    let raf = 0;
    const finish = ev => {
      // Ignore the tail of the tap that started the attack.
      if (ev && performance.now() - t0 < 400) return;
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      el.hidden = true;
      el.removeEventListener('pointerdown', finish);
      finishCurrent = null;
      resolve();
    };
    finishCurrent = () => finish();
    el.addEventListener('pointerdown', finish);

    const pop = (side, text, color) => {
      const p = document.createElement('b');
      p.className = `pop ${side}`;
      p.textContent = text;
      p.style.color = color;
      pops.append(p);
    };

    const frame = now => {
      const t = now - t0;
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, W, H);
      g.drawImage(bgL, 0, 0);
      g.drawImage(bgR, HALF, 0);
      g.fillStyle = '#1c1222'; g.fillRect(HALF - 1, 0, 2, H);

      let ax = 28, dx = W - 28 - SIZE;
      let aFlash = false, dFlash = false, aAlpha = 1, dAlpha = 1, aShake = 0, dShake = 0;
      let projectile = null;
      const bursts = [];

      for (const ev of events) {
        const attackerIsA = ev.who === 'A';
        const unit = attackerIsA ? A : D;
        const kind = PROJECTILE[unit.type];
        const local = t - ev.at;
        const hitAt = impactDelay(ev.who);
        const dmg = attackerIsA ? r.damage : r.counter;
        const killed = attackerIsA ? r.killed : r.counterKilled;
        if (local < 0) continue;
        if (!fired.has(`${ev.who}-go`)) { fired.add(`${ev.who}-go`); sfx(kind ? LAUNCH_SFX[kind] : 'swing'); }
        if (!kind) {
          // melee lunge: dash forward and back
          const reach = 34;
          const f = local < hitAt ? local / hitAt : Math.max(0, 1 - (local - hitAt) / 260);
          const off = Math.round(Math.sin(f * Math.PI / 2) * reach);
          if (attackerIsA) ax += off; else dx -= off;
        } else if (local < hitAt) {
          const f = local / hitAt;
          const sx = attackerIsA ? ax + SIZE - 8 : dx + 8, ex = attackerIsA ? dx + SIZE / 2 : ax + SIZE / 2;
          const y = GROUND - SIZE / 2 - (kind === 'stone' ? Math.sin(f * Math.PI) * 30 : kind === 'arrow' ? Math.sin(f * Math.PI) * 8 : 0);
          const arc = kind === 'stone' ? 30 : kind === 'arrow' ? 8 : 0;
          projectile = { kind, x: sx + (ex - sx) * f, y, dir: attackerIsA ? 1 : -1, f, sx, ex, base: GROUND - SIZE / 2, arc };
        }
        if (local >= hitAt) {
          if (!fired.has(`${ev.who}-hit`)) {
            fired.add(`${ev.who}-hit`);
            sfx(dmg > 0 ? 'hit' : 'cancel');
            pop(attackerIsA ? 'right' : 'left', dmg > 0 ? `-${dmg}` : 'Miss', '#ff6b6b');
            setHp(attackerIsA ? right : left, (attackerIsA ? info.defHp : info.atkHp) - dmg);
            const st = r.statuses.find(s => s.id === (attackerIsA ? D.id : A.id));
            if (st) setTimeout(() => { if (!done) { sfx(st.kind); pop(attackerIsA ? 'right' : 'left', st.kind === 'poison' ? 'Poisoned' : 'Slowed', st.kind === 'poison' ? '#a6f04a' : '#7ad0ff'); } }, 250);
            if (killed) setTimeout(() => { if (!done) sfx('death'); }, 200);
          }
          const since = local - hitAt;
          const hx = attackerIsA ? dx + SIZE / 2 : ax + SIZE / 2;
          const burst = { fire: ['#fff3a0', '#ff8a20', '#c04a10'], magic: ['#d8f8ff', '#6ad8ff', '#2a9ad0'], stone: ['#d4d0c4', '#a8a49a', '#6a6660'] }[kind];
          if (since < 520) bursts.push([hx, GROUND - SIZE / 2, since / 520, burst]);
          if (since < 160) { if (attackerIsA) { dFlash = Math.floor(since / 40) % 2 === 0; dShake = since < 160 ? (Math.floor(since / 30) % 2 ? 2 : -2) : 0; } else { aFlash = Math.floor(since / 40) % 2 === 0; aShake = Math.floor(since / 30) % 2 ? 2 : -2; } }
          if (killed && since > 200) { const fa = Math.max(0, 1 - (since - 200) / 450); if (attackerIsA) dAlpha = fa; else aAlpha = fa; }
        }
      }

      drawFighter(g, sprA, ax + aShake, GROUND - SIZE + 4, false, aFlash, aAlpha);
      drawFighter(g, sprD, dx + dShake, GROUND - SIZE + 4, true, dFlash, dAlpha);
      if (projectile) drawProjectile(g, projectile);
      for (const [bx, by, age, cols] of bursts) { drawSparks(g, bx, by, age, 1.6, 0.4, cols); drawSparks(g, bx, by, age * 0.8, 1.2, 1.7, cols); }

      if (t >= end) return finish();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  });
}

const flashCache = new WeakMap();
function whiteOf(spr) {
  if (flashCache.has(spr)) return flashCache.get(spr);
  const c = document.createElement('canvas');
  c.width = spr.width; c.height = spr.height;
  const g = c.getContext('2d');
  g.drawImage(spr, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  flashCache.set(spr, c);
  return c;
}

function drawFighter(g, spr, x, y, flip, flash, alpha) {
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  // shadow
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x + 8, y + SIZE - 6, SIZE - 16, 4);
  if (flip) { g.translate(x + SIZE, y); g.scale(-1, 1); } else g.translate(x, y);
  g.drawImage(flash ? whiteOf(spr) : spr, 0, 0, SIZE, SIZE);
  g.restore();
}

// Position along a projectile's flight at progress u (0..1).
const along = (p, u) => ({ x: p.sx + (p.ex - p.sx) * u, y: p.base - Math.sin(u * Math.PI) * p.arc });

function drawProjectile(g, p) {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(p.x + x * p.dir), Math.round(p.y + y), w, h); };
  const dot = (q, sz, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(Math.round(q.x - sz / 2), Math.round(q.y - sz / 2), sz, sz); g.globalAlpha = 1; };
  if (p.kind === 'arrow') {
    // fading streak behind the arrow
    for (let k = 1; k <= 6; k++) dot(along(p, Math.max(0, p.f - k * 0.035)), 1, '#ffffff', 0.6 - k * 0.09);
    r(-6, 0, 10, 1, '#6a3c16'); r(3, -1, 2, 3, '#c8d2e0'); r(-7, -1, 2, 3, '#f4f6fb');
  } else if (p.kind === 'magic') {
    for (let k = 1; k <= 7; k++) { const q = along(p, Math.max(0, p.f - k * 0.04)); dot({ x: q.x, y: q.y + Math.sin(k * 2 + p.f * 30) * 3 }, 2, k % 2 ? '#d8f8ff' : '#6ad8ff', 0.9 - k * 0.11); }
    r(-3, -3, 6, 6, '#6ad8ff'); r(-2, -2, 4, 4, '#d8f8ff');
  } else if (p.kind === 'stone') {
    for (let k = 1; k <= 4; k++) dot(along(p, Math.max(0, p.f - k * 0.05)), 2, '#c4beb4', 0.5 - k * 0.1);
    r(-3, -3, 7, 7, '#1c1222'); r(-2, -2, 5, 5, '#a8a49a'); r(-2, -2, 2, 2, '#d4d0c4');
  } else if (p.kind === 'fire') {
    // a widening cone of flame from the dragon's mouth to the target
    const cols = ['#fff3a0', '#ffd060', '#ff8a20', '#ff5a10', '#c04a10'];
    for (let i = 0; i < 26; i++) {
      const u = p.f * (i / 26);
      const q = along(p, u);
      const spread = u * 14;
      const wob = Math.sin(i * 12.9 + p.f * 40) * spread;
      const sz = Math.round(2 + u * 5);
      dot({ x: q.x, y: q.y + wob }, sz, cols[Math.min(4, Math.floor((1 - i / 26) * 2 + u * 3))], 0.95);
    }
  }
}
