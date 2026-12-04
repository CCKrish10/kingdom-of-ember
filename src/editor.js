// Map editor: paint tiles, place starting castles, save maps in this browser and play them.
import { CHAR_TO_TERRAIN, validateMap } from './maps.js';
import { PX, drawTerrainTile, drawVillage, drawCastle, unitSprite } from './sprites.js';
import { paintMap, teamColor } from './render.js';
import { PLAYER_COLORS } from './data.js';
import { sfx } from './audio.js';

const STORE = 'stonefield-maps-v1';

export function loadCustomMaps() {
  try { return JSON.parse(localStorage.getItem(STORE) || '[]').filter(m => m && Array.isArray(m.rows)); } catch { return []; }
}
function storeMaps(list) {
  try { localStorage.setItem(STORE, JSON.stringify(list)); return true; } catch { return false; }
}

const PALETTE = [
  ['.', 'Grass'], ['=', 'Road'], ['f', 'Forest'], ['h', 'Hills'], ['m', 'Mountain'], ['~', 'River'], ['b', 'Bridge'],
  ['v', 'Village'], ['c', 'Castle'],
  ['1', 'Azure start'], ['2', 'Crimson start'], ['3', 'Verdant start'], ['4', 'Amber start'],
  ['A', 'Azure village'], ['B', 'Crimson village'], ['C', 'Verdant village'], ['D', 'Amber village'],
];

function tileIcon(ch) {
  const c = document.createElement('canvas');
  c.width = PX; c.height = PX;
  const g = c.getContext('2d');
  const terrain = CHAR_TO_TERRAIN[ch];
  const fake = { width: 1, height: 1, tiles: [[terrain]] };
  drawTerrainTile(g, fake, 0, 0, 0, 0);
  const owner = { 1: 0, 2: 1, 3: 2, 4: 3, A: 0, B: 1, C: 2, D: 3 }[ch];
  if (terrain === 'castle') drawCastle(g, 0, 0, teamColor(owner));
  if (terrain === 'village') drawVillage(g, 0, 0, teamColor(owner));
  if ('1234'.includes(ch)) g.drawImage(unitSprite('warden', owner), 2, 2, 12, 12);
  return c;
}

const blank = (w, h) => Array.from({ length: h }, () => '.'.repeat(w));

let edit = null;   // { id, name, players, rows }
let brush = '.';
let hooks = null;
let built = false;

export function openEditor(map, opts) {
  hooks = opts;
  edit = map
    ? { id: map.id, name: map.name, players: map.players, rows: map.rows.slice(), startGold: map.startGold ?? 300 }
    : { id: `custom-${Date.now().toString(36)}`, name: 'My map', players: 2, rows: starter(), startGold: 300 };
  if (!built) build();
  const root = document.getElementById('editor');
  root.querySelector('#ed-name').value = edit.name;
  syncControls();
  draw();
  root.hidden = false;
}

function starter() {
  const rows = blank(14, 10).map(r => r.split(''));
  rows[1][1] = '1'; rows[8][12] = '2';
  rows[2][1] = 'A'; rows[7][12] = 'B';
  rows[4][7] = 'c';
  for (const [x, y] of [[5, 1], [9, 3], [4, 6], [8, 8]]) rows[y][x] = 'v';
  return rows.map(r => r.join(''));
}

function build() {
  built = true;
  const root = document.getElementById('editor');
  const pal = root.querySelector('#ed-palette');
  for (const [ch, label] of PALETTE) {
    const b = document.createElement('button');
    b.className = 'pal' + (ch === brush ? ' on' : '');
    b.title = label;
    b.dataset.ch = ch;
    b.append(tileIcon(ch));
    b.insertAdjacentHTML('beforeend', `<span>${label}</span>`);
    b.onclick = () => { brush = ch; for (const o of pal.children) o.classList.toggle('on', o.dataset.ch === ch); sfx('select'); };
    pal.append(b);
  }
  for (let n = 6; n <= 24; n++) {
    root.querySelector('#ed-w').insertAdjacentHTML('beforeend', `<option>${n}</option>`);
    if (n <= 20) root.querySelector('#ed-h').insertAdjacentHTML('beforeend', `<option>${n}</option>`);
  }
  root.querySelector('#ed-w').onchange = e => resize(Number(e.target.value), edit.rows.length);
  root.querySelector('#ed-h').onchange = e => resize(edit.rows[0].length, Number(e.target.value));
  root.querySelector('#ed-players').onchange = e => { edit.players = Number(e.target.value); draw(); };
  root.querySelector('#ed-name').oninput = e => { edit.name = e.target.value.slice(0, 30); };
  root.querySelector('#ed-fill').onclick = () => { edit.rows = edit.rows.map(r => brush.repeat(r.length)); draw(); };
  root.querySelector('#ed-new').onclick = () => openEditor(null, hooks);
  root.querySelector('#ed-save').onclick = () => save(true);
  root.querySelector('#ed-play').onclick = () => { if (save(false)) hooks.onPlay(currentMap()); };
  root.querySelector('#ed-delete').onclick = () => {
    const list = loadCustomMaps().filter(m => m.id !== edit.id);
    storeMaps(list);
    message('Map deleted from this browser.');
    openEditor(null, hooks);
  };
  root.querySelector('#ed-back').onclick = () => { root.hidden = true; hooks.onBack(); };

  const canvas = root.querySelector('#ed-canvas');
  let painting = false;
  const paintAt = e => {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * edit.rows[0].length);
    const y = Math.floor((e.clientY - r.top) / r.height * edit.rows.length);
    if (x < 0 || y < 0 || y >= edit.rows.length || x >= edit.rows[0].length) return;
    if (edit.rows[y][x] === brush) return;
    // Starting castles are unique: painting one moves it.
    if ('1234'.includes(brush)) edit.rows = edit.rows.map(row => row.replaceAll(brush, 'c'));
    edit.rows[y] = edit.rows[y].slice(0, x) + brush + edit.rows[y].slice(x + 1);
    draw();
  };
  canvas.addEventListener('pointerdown', e => { painting = true; canvas.setPointerCapture(e.pointerId); paintAt(e); sfx('step'); });
  canvas.addEventListener('pointermove', e => { if (painting) paintAt(e); });
  canvas.addEventListener('pointerup', () => { painting = false; });
  canvas.addEventListener('pointercancel', () => { painting = false; });
}

function resize(w, h) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    const old = edit.rows[y] || '';
    rows.push((old + '.'.repeat(w)).slice(0, w));
  }
  edit.rows = rows;
  draw();
}

function syncControls() {
  const root = document.getElementById('editor');
  root.querySelector('#ed-w').value = String(edit.rows[0].length);
  root.querySelector('#ed-h').value = String(edit.rows.length);
  root.querySelector('#ed-players').value = String(edit.players);
}

function currentMap() {
  return { id: edit.id, name: edit.name.trim() || 'My map', blurb: 'A map made in the editor.', players: edit.players, startGold: edit.startGold, rows: edit.rows.slice(), custom: true };
}

function save(announce) {
  const map = currentMap();
  const errs = validateMap(map);
  if (errs.length) { message(errs.join(' '), true); sfx('cancel'); return false; }
  const list = loadCustomMaps().filter(m => m.id !== map.id);
  list.unshift(map);
  if (!storeMaps(list)) { message('This browser would not let the map be saved.', true); return false; }
  if (announce) { message('Saved. It now appears in the battlefield list.'); sfx('coin'); }
  return true;
}

function message(text, bad = false) {
  const m = document.getElementById('ed-msg');
  m.textContent = text;
  m.classList.toggle('bad', bad);
}

function draw() {
  const root = document.getElementById('editor');
  syncControls();
  const src = paintMap(currentMap(), edit.players);
  const canvas = root.querySelector('#ed-canvas');
  const zoom = innerWidth < 700 ? 2 : 3;
  canvas.width = src.width; canvas.height = src.height;
  canvas.style.width = `${src.width * zoom}px`;
  canvas.style.height = `${src.height * zoom}px`;
  const g = canvas.getContext('2d');
  g.drawImage(src, 0, 0);
  g.fillStyle = 'rgba(28,18,34,0.18)';
  for (let x = 1; x < edit.rows[0].length; x++) g.fillRect(x * PX, 0, 1 / zoom * 1, src.height);
  for (let y = 1; y < edit.rows.length; y++) g.fillRect(0, y * PX, src.width, 1 / zoom);
  const errs = validateMap(currentMap());
  message(errs.length ? errs.join(' ') : `Ready to play: ${edit.players} players, ${edit.rows[0].length}×${edit.rows.length}.`, errs.length > 0);
  root.querySelector('#ed-legend').innerHTML = PLAYER_COLORS.slice(0, edit.players).map((c, i) => `<span><i class="crest" style="background:${c.main}"></i>${c.name} starts at castle ${i + 1}</span>`).join('');
}
