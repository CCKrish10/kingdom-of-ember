// Battle close-up: a short side-view scene of an attack, shown over the map. Tap to skip.
import { UNITS, TERRAIN, MAX_HP, PLAYER_COLORS } from './data.js';
import { PX, UNIT_PX, unitSprite, drawTerrainTile, drawVillage, drawCastle } from './sprites.js';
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
function backdrop(terrain, owner) {
  const k = `${terrain}:${owner}`;
  if (backdrops.has(k)) return backdrops.get(k);
  const c = document.createElement('canvas');
  c.width = HALF; c.height = H;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#5a9af0'); sky.addColorStop(1, '#bfe0ff');
  g.fillStyle = sky; g.fillRect(0, 0, HALF, GROUND);
  // distant hills
  g.fillStyle = '#7ab86a';
  for (let x = 0; x < HALF; x++) g.fillRect(x, GROUND - 10 - Math.round(Math.sin(x / 14) * 4 + Math.sin(x / 5) * 1.5), 1, 12);
  // ground: a strip of real map tiles of this terrain
  const ground = terrain === 'village' || terrain === 'castle' ? 'plain' : terrain;
  const fake = { width: 8, height: 3, tiles: Array.from({ length: 3 }, () => Array(8).fill(ground)) };
  for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) drawTerrainTile(g, fake, x, y, x * PX, GROUND - 6 + y * PX);
  const col = owner === null || owner === undefined ? { main: '#e8e8f0', light: '#fff', dark: '#a8a8b8' } : PLAYER_COLORS[owner];
  if (terrain === 'village') drawVillage(g, 6, GROUND - 14, col);
  if (terrain === 'castle') { drawCastle(g, 4, GROUND - 14, col); drawCastle(g, 20, GROUND - 14, col); }
  backdrops.set(k, c);
  return c;
}

const PROJECTILE = { bowman: 'arrow', mender: 'magic', trebuchet: 'stone', dragon: 'fire' };
const LAUNCH_SFX = { arrow: 'arrow', magic: 'magic', stone: 'boom', fire: 'fire' };

/**
 * Plays the close-up. info: { attacker, defender, atkTerrain, defTerrain, atkOwner, defOwner,
 * atkHp, defHp (before), result (from attack()) }. Resolves when done or skipped.
 */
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
      resolve();
    };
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
          projectile = { kind, x: sx + (ex - sx) * f, y, dir: attackerIsA ? 1 : -1, f };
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
          if (since < 160) { if (attackerIsA) { dFlash = Math.floor(since / 40) % 2 === 0; dShake = since < 160 ? (Math.floor(since / 30) % 2 ? 2 : -2) : 0; } else { aFlash = Math.floor(since / 40) % 2 === 0; aShake = Math.floor(since / 30) % 2 ? 2 : -2; } }
          if (killed && since > 200) { const fa = Math.max(0, 1 - (since - 200) / 450); if (attackerIsA) dAlpha = fa; else aAlpha = fa; }
        }
      }

      drawFighter(g, sprA, ax + aShake, GROUND - SIZE + 4, false, aFlash, aAlpha);
      drawFighter(g, sprD, dx + dShake, GROUND - SIZE + 4, true, dFlash, dAlpha);
      if (projectile) drawProjectile(g, projectile);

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

function drawProjectile(g, p) {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(p.x + x * p.dir), Math.round(p.y + y), w, h); };
  if (p.kind === 'arrow') { r(-6, 0, 10, 1, '#6a3c16'); r(3, -1, 2, 3, '#c8d2e0'); r(-7, -1, 2, 3, '#f4f6fb'); }
  else if (p.kind === 'magic') { r(-3, -3, 6, 6, '#6ad8ff'); r(-2, -2, 4, 4, '#d8f8ff'); r(-8, -1, 4, 2, '#2a9ad0'); }
  else if (p.kind === 'stone') { r(-3, -3, 7, 7, '#1c1222'); r(-2, -2, 5, 5, '#a8a49a'); r(-2, -2, 2, 2, '#d4d0c4'); }
  else if (p.kind === 'fire') {
    for (let i = 0; i < 5; i++) r(-i * 4, Math.sin(p.f * 20 + i) * 2 - 2, 5, 5, ['#fff3a0', '#ffd060', '#ff8a20', '#ff8a20', '#c04a10'][i]);
  }
}
