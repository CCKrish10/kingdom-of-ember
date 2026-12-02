// Browser front end: start screen, input handling, menus and the AI turn loop.
import { MAPS } from './maps.js';
import { UNITS, TERRAIN, PLAYER_COLORS, MAX_HP, XP_PER_LEVEL, MAX_LEVEL } from './data.js';
import {
  createGame, key, unitAt, unitById, destinations, pathFrom, attackTargets, healTargets, canCapture,
  moveUnit, attack, capture, heal, wait, endTurn, recruit, canRecruitAt, hireable, unitCost, forecast,
  income, castlesOf, ownerAt, terrainAt, makeRng, applyAction, reachable, UNIT_CAP, unitCount,
} from './game.js';
import { nextAiAction } from './ai.js';
import { Renderer, drawIcon, drawUnit, teamColor } from './render.js';

const $ = sel => document.querySelector(sel);
const SAVE_KEY = 'stonefield-save-v1';
const PREFS_KEY = 'stonefield-prefs-v1';

const canvas = $('#board');
const renderer = new Renderer(canvas);
let state = null;
let setup = { mapId: MAPS[0].id, slots: ['human', 'ai', 'ai', 'ai'] };
let prefs = { fastAi: false, showDanger: false };
let ui = freshUi();

function freshUi() {
  return {
    mode: 'idle', selected: null, origin: null, reach: null, moveSet: null, attackSet: null, healSet: null,
    dangerSet: null, path: null, hover: null, pendingTarget: null, anim: null, hit: null, popups: [], busy: false,
  };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const speed = () => (prefs.fastAi && isAiTurn() ? 0.35 : 1);
const isAiTurn = () => state && state.players[state.current].ai;
const colorOf = p => PLAYER_COLORS[p];

try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch { /* ignore */ }
function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* ignore */ } }

// ---------------- Start screen ----------------

function renderStart() {
  const list = $('#map-list');
  list.innerHTML = '';
  for (const map of MAPS) {
    const btn = document.createElement('button');
    btn.className = 'map-card' + (map.id === setup.mapId ? ' selected' : '');
    const preview = document.createElement('canvas');
    drawPreview(preview, map);
    btn.append(preview);
    btn.insertAdjacentHTML('beforeend', `<b>${map.name}</b><small>${map.players} players · ${map.rows[0].length}×${map.rows.length}</small><small>${map.blurb}</small>`);
    btn.onclick = () => { setup.mapId = map.id; renderStart(); };
    list.append(btn);
  }
  const map = MAPS.find(m => m.id === setup.mapId);
  const slots = $('#player-slots');
  slots.innerHTML = '';
  for (let i = 0; i < map.players; i++) {
    const row = document.createElement('div');
    row.className = 'slot';
    row.innerHTML = `<i class="dot" style="background:${colorOf(i).main}"></i><span>${colorOf(i).name}</span>`;
    const seg = document.createElement('div');
    seg.className = 'seg';
    for (const [val, label] of [['human', 'Human'], ['ai', 'Computer']]) {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = setup.slots[i] === val ? 'on' : '';
      b.onclick = () => { setup.slots[i] = val; renderStart(); };
      seg.append(b);
    }
    row.append(seg);
    slots.append(row);
  }
  $('#continue-btn').hidden = !loadSave(true);
}

function drawPreview(c, map) {
  const h = map.rows.length, w = map.rows[0].length, s = 8;
  c.width = w * s; c.height = h * s;
  const g = c.getContext('2d');
  const colors = { '.': '#86bf5e', '=': '#d8c28d', f: '#2f6b2a', h: '#a7b05e', m: '#8a8580', '~': '#3f86c9', b: '#9c6b3c', v: '#d6ccb4', c: '#9a8f7a' };
  const own = { 1: 0, 2: 1, 3: 2, 4: 3, A: 0, B: 1, C: 2, D: 3 };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = map.rows[y][x];
    g.fillStyle = own[ch] !== undefined ? PLAYER_COLORS[own[ch]].main : colors[ch];
    g.fillRect(x * s, y * s, s, s);
    if ('1234c'.includes(ch)) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); }
  }
}

$('#start-btn').onclick = () => {
  const map = MAPS.find(m => m.id === setup.mapId);
  const players = Array.from({ length: map.players }, (_, i) => ({ name: colorOf(i).name, ai: setup.slots[i] === 'ai' }));
  if (players.every(p => p.ai)) players[0].ai = false;
  startGame(createGame(map, players, (Math.random() * 2 ** 31) | 0));
};

$('#continue-btn').onclick = () => {
  const saved = loadSave();
  if (saved) startGame(saved);
};

function loadSave(peek = false) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    if (peek) return true;
    const s = JSON.parse(raw);
    Object.defineProperty(s, 'rng', { value: makeRng((Math.random() * 2 ** 31) | 0), enumerable: false, writable: true });
    return s;
  } catch { return null; }
}

function autosave() {
  try {
    if (state.winner !== null) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch { /* storage unavailable */ }
}

// ---------------- Game setup ----------------

function startGame(s) {
  state = s;
  ui = freshUi();
  renderer.setState(state);
  $('#start').hidden = true;
  $('#game').hidden = false;
  $('#end-modal').hidden = true;
  fitBoard();
  updateHud();
  beginTurn(true);
}

function fitBoard() {
  if (!state) return;
  const wrap = $('#board-wrap');
  const w = wrap.clientWidth - 8, h = wrap.clientHeight - 8;
  const tile = Math.max(30, Math.min(72, Math.floor(Math.min(w / state.width, h / state.height))));
  renderer.resize(tile);
}
window.addEventListener('resize', fitBoard);

function frame() {
  requestAnimationFrame(frame);
  // performance.now() matches the clock used to start animations.
  if (state && !$('#game').hidden) renderer.draw(ui, performance.now());
}
requestAnimationFrame(frame);

// ---------------- HUD ----------------

function updateHud() {
  const p = state.players[state.current];
  $('#turn-dot').style.background = colorOf(p.index).main;
  $('#turn-name').textContent = p.name + (p.ai ? ' (computer)' : '');
  $('#turn-num').textContent = state.turn;
  $('#gold').textContent = p.gold;
  $('#income').textContent = `+${income(state, p.index)}/day`;
  const endBtn = $('#end-turn');
  endBtn.disabled = isAiTurn() || ui.busy || state.winner !== null;
  const anyLeft = state.units.some(u => u.player === state.current && !u.done);
  endBtn.classList.toggle('pulse', !anyLeft && !endBtn.disabled);

  const pl = $('#players');
  pl.innerHTML = '<h3>Rulers</h3>';
  for (const q of state.players) {
    const units = state.units.filter(u => u.player === q.index).length;
    const castles = castlesOf(state, q.index).length;
    const villages = Object.entries(state.owners).filter(([, o]) => o === q.index).length - castles;
    const row = document.createElement('div');
    row.className = 'prow' + (q.defeated ? ' out' : '');
    row.innerHTML = `<i class="dot" style="background:${colorOf(q.index).main}"></i><span class="grow">${q.name}${q.ai ? ' 🖥' : ''}</span>
      <span title="Units">⚔ ${units}</span><span title="Castles">♜ ${castles}</span><span title="Villages">⌂ ${villages}</span><span title="Gold">● ${q.gold}</span>`;
    pl.append(row);
  }
  const log = $('#log');
  log.innerHTML = '<h3>Chronicle</h3>' + state.log.slice(-12).reverse().map(l => `<div>Day ${l.turn}: ${escapeHtml(l.msg)}</div>`).join('');
  updateInfo();
}

function escapeHtml(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function updateInfo() {
  const info = $('#info');
  const t = ui.hover || (ui.selected && unitById(state, ui.selected)) || null;
  if (!t) {
    info.innerHTML = `<h3>Battlefield</h3><p class="muted">Tap a unit or a tile for details. Tap your empty castle to recruit.</p>`;
    return;
  }
  const terr = TERRAIN[terrainAt(state, t.x, t.y)];
  const owner = ownerAt(state, t.x, t.y);
  let html = `<h3>${terr.name}</h3><p class="muted">Defence +${terr.def * 5}`;
  if (terr.income) html += ` · ${terr.income} gold/day · ${owner === null ? 'Unclaimed' : 'Held by ' + state.players[owner].name}`;
  html += '</p>';
  const u = unitAt(state, t.x, t.y);
  if (u) {
    const d = UNITS[u.type];
    const rank = u.level ? '★'.repeat(u.level) : '';
    html += `<h3 style="margin-top:8px"><i class="dot" style="background:${colorOf(u.player).main}"></i>${d.name} <span style="color:#ffd54a">${rank}</span></h3>
      <div class="hpbar"><i style="width:${u.hp}%"></i></div>
      <dl class="stats">
        <dt>Health</dt><dd>${u.hp} / ${MAX_HP}</dd>
        <dt>Attack</dt><dd>${d.atk[0] + u.level * 4}–${d.atk[1] + u.level * 4}</dd>
        <dt>Defence</dt><dd>${d.def + u.level * 3}</dd>
        <dt>Move</dt><dd>${d.move}</dd>
        <dt>Range</dt><dd>${d.range[0] === d.range[1] ? d.range[0] : d.range.join('–')}</dd>
        <dt>Experience</dt><dd>${u.level >= MAX_LEVEL ? 'Max rank' : `${u.xp} / ${XP_PER_LEVEL}`}</dd>
      </dl>
      <p class="muted" style="font-size:0.85em">${d.blurb}</p>`;
  }
  info.innerHTML = html;
}

function showForecast(attacker, target, from) {
  const box = $('#forecast');
  if (!attacker || !target) { box.hidden = true; return; }
  const f = forecast(state, attacker, target, from);
  const kill = f.damage >= target.hp;
  box.hidden = false;
  box.innerHTML = `<h3>Battle forecast</h3>
    <div class="row"><span>${UNITS[attacker.type].name} deals</span><b>~${f.damage}${kill ? ' (defeats)' : ''}</b></div>
    <div class="row"><span>${UNITS[target.type].name} strikes back</span><b>${kill ? '—' : '~' + f.counter}</b></div>
    <p class="muted" style="font-size:0.85em">${ui.mode === 'target' ? 'Tap the target again to attack.' : ''}</p>`;
}

function banner(title, sub, ms = 1200) {
  const b = $('#banner');
  b.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
  b.hidden = false;
  clearTimeout(banner.t);
  banner.t = setTimeout(() => { b.hidden = true; }, ms);
}

function popup(x, y, text, color) {
  ui.popups.push({ x, y, text, color, t0: performance.now() });
}

// ---------------- Turn flow ----------------

async function beginTurn(first = false) {
  const p = state.players[state.current];
  clearSelection();
  updateHud();
  autosave();
  banner(`${p.name}'s turn`, `Day ${state.turn} · +${income(state, p.index)} gold`, first ? 1400 : 1100);
  if (p.ai) {
    await sleep(700 * speed());
    runAi();
  }
}

async function doEndTurn() {
  if (ui.busy || state.winner !== null) return;
  const res = endTurn(state);
  if (!res) return;
  for (const h of res.healed) { const u = unitById(state, h.id); if (u) popup(u.x, u.y, `+${h.amount}`, '#7dff8a'); }
  beginTurn();
}

async function runAi() {
  ui.busy = true;
  updateHud();
  while (state.winner === null && isAiTurn()) {
    const action = nextAiAction(state);
    if (action.type === 'end') {
      await sleep(250 * speed());
      ui.busy = false;
      await doEndTurn();
      return; // beginTurn re-enters runAi if the next player is a computer too
    }
    if (action.type === 'recruit') {
      const u = recruit(state, action.unitType, action.x, action.y);
      if (u) popup(u.x, u.y, UNITS[u.type].name, '#fff');
      updateHud();
      await sleep(350 * speed());
      continue;
    }
    const unit = unitById(state, action.unitId);
    const reach = reachable(state, unit);
    const path = pathFrom(reach, action.to.x, action.to.y);
    ui.selected = unit.id;
    await animateMove(unit, path);
    moveUnit(state, unit, action.to.x, action.to.y);
    await sleep(120 * speed());
    await resolveAct(unit, action.act);
    ui.selected = null;
    updateHud();
    await sleep(180 * speed());
  }
  ui.busy = false;
  if (state.winner !== null) showWinner();
}

function animateMove(unit, path) {
  if (path.length < 2) return Promise.resolve();
  const perStep = 110 * speed();
  ui.anim = { unitId: unit.id, path, t0: performance.now(), perStep };
  return sleep(perStep * (path.length - 1)).then(() => { ui.anim = null; });
}

async function resolveAct(unit, act) {
  if (act.kind === 'attack') {
    const target = unitById(state, act.targetId);
    const tpos = { x: target.x, y: target.y }, apos = { x: unit.x, y: unit.y };
    const r = attack(state, unit, target);
    ui.hit = { unitId: target.id, t0: performance.now() };
    popup(tpos.x, tpos.y, r.killed ? `-${r.damage} ✖` : `-${r.damage}`, '#ff6b6b');
    if (r.counter) {
      await sleep(350 * speed());
      ui.hit = { unitId: unit.id, t0: performance.now() };
      popup(apos.x, apos.y, r.counterKilled ? `-${r.counter} ✖` : `-${r.counter}`, '#ffb26b');
    }
    for (const id of r.levelUps) { const u = unitById(state, id); if (u) setTimeout(() => popup(u.x, u.y, 'Rank up!', '#ffd54a'), 500); }
    await sleep(450 * speed());
  } else if (act.kind === 'capture') {
    capture(state, unit);
    popup(unit.x, unit.y, 'Claimed!', colorOf(unit.player).light);
    await sleep(300 * speed());
  } else if (act.kind === 'heal') {
    const target = unitById(state, act.targetId);
    const amt = heal(state, unit, target);
    popup(target.x, target.y, `+${amt}`, '#7dff8a');
    await sleep(300 * speed());
  } else {
    wait(state, unit);
  }
  if (state.winner !== null) showWinner();
}

function showWinner() {
  if (!$('#end-modal').hidden) return;
  autosave();
  const w = state.players[state.winner];
  const humans = state.players.filter(p => !p.ai);
  const youWon = humans.length === 1 ? !w.ai : true;
  $('#end-title').textContent = humans.length === 1 ? (youWon ? 'Victory!' : 'Defeat') : `${w.name} wins!`;
  $('#end-text').textContent = `${w.name} rules the land after ${state.turn} days.`;
  setTimeout(() => { $('#end-modal').hidden = false; }, 900);
  updateHud();
}

// ---------------- Player input ----------------

function clearSelection() {
  Object.assign(ui, { mode: 'idle', selected: null, origin: null, reach: null, moveSet: null, attackSet: null, healSet: null, path: null, pendingTarget: null });
  ui.dangerSet = prefs.showDanger && state && !isAiTurn() ? enemyReach() : null;
  $('#action-menu').hidden = true;
  $('#forecast').hidden = true;
}

function enemyReach(only) {
  const set = new Set();
  const list = only ? [only] : state.units.filter(u => u.player !== state.current);
  for (const e of list) {
    const d = UNITS[e.type];
    const tiles = d.noMoveAttack && !only ? [{ x: e.x, y: e.y }] : [...reachable(state, e).values()];
    for (const t of tiles) {
      for (let dy = -d.range[1]; dy <= d.range[1]; dy++) for (let dx = -d.range[1]; dx <= d.range[1]; dx++) {
        const dd = Math.abs(dx) + Math.abs(dy);
        const x = t.x + dx, y = t.y + dy;
        if (dd >= d.range[0] && dd <= d.range[1] && x >= 0 && y >= 0 && x < state.width && y < state.height) set.add(key(x, y));
      }
    }
  }
  return set;
}

function tileFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / renderer.tile);
  const y = Math.floor((e.clientY - rect.top) / renderer.tile);
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return null;
  return { x, y };
}

canvas.addEventListener('pointermove', e => {
  if (!state || e.pointerType === 'touch') return;
  const t = tileFromEvent(e);
  if (!t || (ui.hover && ui.hover.x === t.x && ui.hover.y === t.y)) return;
  ui.hover = t;
  if (ui.mode === 'selected' && ui.reach && ui.moveSet.has(key(t.x, t.y))) ui.path = pathFrom(ui.reach, t.x, t.y);
  if (ui.mode === 'target' && !ui.pendingTarget) {
    const target = unitAt(state, t.x, t.y);
    const u = unitById(state, ui.selected);
    if (target && ui.attackSet.has(key(t.x, t.y))) showForecast(u, target, u); else $('#forecast').hidden = true;
  }
  updateInfo();
});
canvas.addEventListener('pointerleave', () => { ui.hover = null; updateInfo(); });
canvas.addEventListener('contextmenu', e => { e.preventDefault(); goBack(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    for (const m of document.querySelectorAll('.modal')) if (!m.hidden && m.id !== 'end-modal') { m.hidden = true; return; }
    goBack();
  }
});

let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', e => {
  if (e.button === 2) return;
  if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10) return; // was a scroll/drag
  const t = tileFromEvent(e);
  if (t) onTileClick(t);
});

function onTileClick(t) {
  if (!state || ui.busy || state.winner !== null || isAiTurn()) return;
  ui.hover = t;
  const k = key(t.x, t.y);
  const here = unitAt(state, t.x, t.y);
  const me = state.current;

  switch (ui.mode) {
    case 'idle':
    case 'inspect': {
      if (here && here.player === me && !here.done) return selectUnit(here);
      if (here && here.player !== me) {
        clearSelection();
        ui.mode = 'inspect';
        ui.attackSet = enemyReach(here);
        ui.moveSet = new Set([...reachable(state, here).keys()]);
        updateInfo();
        return;
      }
      if (canRecruitAt(state, me, t.x, t.y) || (terrainAt(state, t.x, t.y) === 'castle' && ownerAt(state, t.x, t.y) === me && !here)) {
        clearSelection();
        return openRecruit(t);
      }
      clearSelection();
      updateInfo();
      return;
    }
    case 'selected': {
      const unit = unitById(state, ui.selected);
      if (ui.moveSet.has(k)) return moveSelected(unit, t);
      if (here && here.player === me && !here.done) return selectUnit(here);
      clearSelection();
      updateInfo();
      return;
    }
    case 'action':
      return cancelMove();
    case 'target': {
      const unit = unitById(state, ui.selected);
      if (here && ui.attackSet.has(k)) {
        if (ui.pendingTarget && ui.pendingTarget.id === here.id) {
          return performPlayerAct(unit, { kind: 'attack', targetId: here.id });
        }
        ui.pendingTarget = here;
        showForecast(unit, here, unit);
        return;
      }
      return backToActions();
    }
    case 'heal': {
      const unit = unitById(state, ui.selected);
      if (here && ui.healSet.has(k)) return performPlayerAct(unit, { kind: 'heal', targetId: here.id });
      return backToActions();
    }
  }
}

function selectUnit(unit) {
  clearSelection();
  const { reach, list } = destinations(state, unit);
  ui.mode = 'selected';
  ui.selected = unit.id;
  ui.origin = { x: unit.x, y: unit.y };
  ui.reach = reach;
  ui.moveSet = new Set(list.map(n => key(n.x, n.y)));
  // Show what could be attacked from anywhere reachable.
  const atk = new Set();
  for (const n of list) for (const e of attackTargets(state, unit, n.x, n.y, n.x !== unit.x || n.y !== unit.y)) atk.add(key(e.x, e.y));
  ui.attackSet = atk;
  updateInfo();
}

async function moveSelected(unit, t) {
  const path = pathFrom(ui.reach, t.x, t.y);
  ui.moveSet = null; ui.attackSet = null; ui.path = null;
  ui.busy = true;
  await animateMove(unit, path);
  const wasMoved = unit.moved;
  moveUnit(state, unit, t.x, t.y);
  ui.originMoved = wasMoved;
  ui.busy = false;
  openActions(unit);
}

function openActions(unit) {
  ui.mode = 'action';
  ui.hover = { x: unit.x, y: unit.y };
  updateInfo();
  ui.attackSet = null; ui.healSet = null; ui.pendingTarget = null;
  $('#forecast').hidden = true;
  const menu = $('#action-menu');
  menu.innerHTML = '';
  const add = (label, fn, primary) => {
    const b = document.createElement('button');
    b.className = 'btn' + (primary ? ' primary' : '');
    b.textContent = label;
    b.onclick = ev => { ev.stopPropagation(); fn(); };
    menu.append(b);
  };
  const targets = attackTargets(state, unit);
  const heals = healTargets(state, unit);
  if (targets.length) add('⚔ Attack', () => {
    ui.mode = 'target';
    ui.attackSet = new Set(targets.map(e => key(e.x, e.y)));
    menu.hidden = true;
    if (targets.length === 1) { ui.pendingTarget = targets[0]; showForecast(unit, targets[0], unit); }
  }, true);
  if (canCapture(state, unit)) add(terrainAt(state, unit.x, unit.y) === 'castle' ? '♜ Claim castle' : '⌂ Claim village', () => performPlayerAct(unit, { kind: 'capture' }), !targets.length);
  if (heals.length) add('✚ Heal', () => {
    ui.mode = 'heal';
    ui.healSet = new Set(heals.map(e => key(e.x, e.y)));
    menu.hidden = true;
  });
  add('⏸ Wait', () => performPlayerAct(unit, { kind: 'wait' }));
  add('↩ Cancel', cancelMove);

  // Position near the unit, inside the board area.
  const wrap = $('#board-wrap');
  const T = renderer.tile;
  const cr = canvas.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
  menu.hidden = false;
  let left = cr.left - wr.left + wrap.scrollLeft + (unit.x + 1) * T + 6;
  let top = cr.top - wr.top + wrap.scrollTop + unit.y * T;
  const mw = menu.offsetWidth, mh = menu.offsetHeight;
  if (left + mw > wrap.scrollLeft + wrap.clientWidth) left = cr.left - wr.left + wrap.scrollLeft + unit.x * T - mw - 6;
  top = Math.min(top, wrap.scrollTop + wrap.clientHeight - mh - 4);
  menu.style.left = `${Math.max(wrap.scrollLeft + 4, left)}px`;
  menu.style.top = `${Math.max(wrap.scrollTop + 4, top)}px`;
}

function backToActions() {
  const unit = unitById(state, ui.selected);
  if (unit) openActions(unit);
}

function cancelMove() {
  const unit = unitById(state, ui.selected);
  if (unit && ui.origin) {
    unit.x = ui.origin.x; unit.y = ui.origin.y;
    unit.moved = !!ui.originMoved;
  }
  clearSelection();
  if (unit) selectUnit(unit);
}

function goBack() {
  if (!state || ui.busy) return;
  if (ui.mode === 'target' || ui.mode === 'heal') return backToActions();
  if (ui.mode === 'action') return cancelMove();
  clearSelection();
  updateInfo();
}

async function performPlayerAct(unit, act) {
  $('#action-menu').hidden = true;
  $('#forecast').hidden = true;
  ui.busy = true;
  ui.attackSet = null; ui.healSet = null; ui.pendingTarget = null; ui.mode = 'busy';
  await resolveAct(unit, act);
  ui.busy = false;
  clearSelection();
  updateHud();
}

// ---------------- Recruiting ----------------

function openRecruit(t) {
  const me = state.current;
  const list = $('#recruit-list');
  list.innerHTML = '';
  const gold = state.players[me].gold;
  const full = unitCount(state, me) >= UNIT_CAP;
  $('#recruit-meta').textContent = `${gold} gold · ${unitCount(state, me)}/${UNIT_CAP} units`;
  const occupied = !!unitAt(state, t.x, t.y);
  for (const type of hireable(state, me)) {
    const d = UNITS[type];
    const cost = unitCost(state, me, type);
    const b = document.createElement('button');
    b.className = 'unit-card';
    b.disabled = cost > gold || full || occupied;
    const icon = document.createElement('canvas');
    icon.width = 96; icon.height = 96; icon.style.width = '48px'; icon.style.height = '48px';
    const g = icon.getContext('2d');
    g.scale(2, 2);
    drawUnit(g, { type, player: me, hp: MAX_HP, level: 0 }, 0, 0, 48);
    b.append(icon);
    b.insertAdjacentHTML('beforeend', `<div class="name"><span>${d.name}</span><span class="cost">${cost}</span></div>
      <div class="meta">ATK ${d.atk[0]}–${d.atk[1]} · DEF ${d.def} · MOV ${d.move} · RNG ${d.range[0] === d.range[1] ? d.range[0] : d.range.join('–')}</div>
      <div class="blurb">${d.blurb}</div>`);
    b.onclick = () => {
      const u = recruit(state, type, t.x, t.y);
      if (u) popup(u.x, u.y, d.name, '#fff');
      $('#recruit-modal').hidden = true;
      updateHud();
    };
    list.append(b);
  }
  if (full) list.insertAdjacentHTML('afterbegin', '<p class="muted" style="grid-column:1/-1">You have reached the unit limit.</p>');
  $('#recruit-modal').hidden = false;
}

// ---------------- Buttons ----------------

$('#end-turn').onclick = () => { if (!isAiTurn()) doEndTurn(); };
$('#menu-btn').onclick = () => {
  $('#fast-ai').checked = prefs.fastAi;
  $('#show-danger').checked = prefs.showDanger;
  $('#menu-modal').hidden = false;
};
$('#fast-ai').onchange = e => { prefs.fastAi = e.target.checked; savePrefs(); };
$('#show-danger').onchange = e => { prefs.showDanger = e.target.checked; savePrefs(); if (ui.mode === 'idle') clearSelection(); };
for (const btn of document.querySelectorAll('[data-close]')) btn.onclick = () => { btn.closest('.modal').hidden = true; };
for (const m of document.querySelectorAll('.modal')) m.addEventListener('click', e => { if (e.target === m && m.id !== 'end-modal') m.hidden = true; });

function toTitle() {
  state = null;
  $('#menu-modal').hidden = true;
  $('#end-modal').hidden = true;
  $('#game').hidden = true;
  $('#start').hidden = false;
  renderStart();
}
$('#quit-btn').onclick = toTitle;
$('#title-btn').onclick = toTitle;
$('#rematch-btn').onclick = () => {
  const map = MAPS.find(m => m.id === state.mapId);
  const players = state.players.map(p => ({ name: p.name, ai: p.ai }));
  startGame(createGame(map, players, (Math.random() * 2 ** 31) | 0));
};

renderStart();

// Expose for debugging and automated checks.
window.__stonefield = { get state() { return state; }, ui: () => ui, applyAction };
