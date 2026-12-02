// Pure game rules. No DOM access here, so it can be tested in Node.
import {
  TERRAIN, MOVE_COST, UNITS, RECRUITABLE, terrainBonus, MAX_HP, XP_PER_LEVEL, MAX_LEVEL, WARDEN_REHIRE_STEP,
} from './data.js';
import { CHAR_TO_TERRAIN, CHAR_TO_OWNER, START_CASTLE } from './maps.js';

export function makeRng(seed) {
  let s = seed >>> 0;
  return function rng() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const key = (x, y) => `${x},${y}`;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/**
 * players: [{ name, ai }] — one entry per player slot on the map.
 */
export function createGame(map, players, seed = Date.now()) {
  const height = map.rows.length;
  const width = map.rows[0].length;
  const tiles = [];
  const owners = {};
  const state = {
    mapId: map.id,
    width, height, tiles, owners,
    units: [],
    nextUnitId: 1,
    players: players.map((p, i) => ({
      index: i, name: p.name, ai: !!p.ai, gold: map.startGold ?? 300,
      wardenDeaths: 0, defeated: false,
    })),
    current: 0,
    turn: 1,
    winner: null,
    log: [],
  };
  Object.defineProperty(state, 'rng', { value: makeRng(seed), enumerable: false, writable: true });

  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const ch = map.rows[y][x];
      const terrain = CHAR_TO_TERRAIN[ch];
      if (!terrain) throw new Error(`Unknown map char "${ch}" at ${x},${y}`);
      row.push(terrain);
      if (TERRAIN[terrain].capturable) {
        const owner = CHAR_TO_OWNER[ch];
        owners[key(x, y)] = owner !== undefined && owner < players.length ? owner : null;
      }
      if (START_CASTLE[ch] !== undefined && START_CASTLE[ch] < players.length) {
        spawnUnit(state, 'warden', START_CASTLE[ch], x, y);
      }
    }
    tiles.push(row);
  }
  startTurn(state);
  return state;
}

export function spawnUnit(state, type, player, x, y) {
  const unit = { id: state.nextUnitId++, type, player, x, y, hp: MAX_HP, xp: 0, level: 0, moved: false, done: false };
  state.units.push(unit);
  return unit;
}

export const inBounds = (s, x, y) => x >= 0 && y >= 0 && x < s.width && y < s.height;
export const terrainAt = (s, x, y) => s.tiles[y][x];
export const unitAt = (s, x, y) => s.units.find(u => u.x === x && u.y === y) || null;
export const unitById = (s, id) => s.units.find(u => u.id === id) || null;
export const ownerAt = (s, x, y) => s.owners[key(x, y)] ?? null;
export const isEnemy = (a, b) => a.player !== b.player;

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function moveCost(type, terrain) {
  const c = MOVE_COST[UNITS[type].moveClass][terrain];
  return c === undefined ? Infinity : c;
}

/**
 * Dijkstra over the map from the unit's position. Allies can be passed through, enemies block.
 * Returns Map<key, {x, y, cost, prev}> including tiles occupied by allies (not valid end points).
 */
export function reachable(state, unit, budget = UNITS[unit.type].move) {
  const out = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, prev: null };
  out.set(key(unit.x, unit.y), start);
  const open = [start];
  while (open.length) {
    open.sort((a, b) => a.cost - b.cost);
    const cur = open.shift();
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(state, nx, ny)) continue;
      const c = cur.cost + moveCost(unit.type, terrainAt(state, nx, ny));
      if (c > budget) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && isEnemy(occ, unit)) continue;
      const k = key(nx, ny);
      const prev = out.get(k);
      if (prev && prev.cost <= c) continue;
      const node = { x: nx, y: ny, cost: c, prev: key(cur.x, cur.y) };
      out.set(k, node);
      open.push(node);
    }
  }
  return out;
}

/** Tiles the unit may end its move on. */
export function destinations(state, unit) {
  const reach = reachable(state, unit);
  const res = [];
  for (const n of reach.values()) {
    const occ = unitAt(state, n.x, n.y);
    if (!occ || occ.id === unit.id) res.push(n);
  }
  return { reach, list: res };
}

export function pathFrom(reach, x, y) {
  const path = [];
  let node = reach.get(key(x, y));
  while (node) {
    path.unshift({ x: node.x, y: node.y });
    node = node.prev ? reach.get(node.prev) : null;
  }
  return path;
}

export function inRange(type, from, to) {
  const [lo, hi] = UNITS[type].range;
  const d = dist(from, to);
  return d >= lo && d <= hi;
}

/** Enemies the unit could attack if standing at (x, y). hasMoved = it changed tile this turn. */
export function attackTargets(state, unit, x = unit.x, y = unit.y, hasMoved = unit.moved) {
  const def = UNITS[unit.type];
  if (def.noMoveAttack && hasMoved) return [];
  return state.units.filter(o => isEnemy(o, unit) && inRange(unit.type, { x, y }, o));
}

export function healTargets(state, unit, x = unit.x, y = unit.y) {
  if (!UNITS[unit.type].heals) return [];
  return state.units.filter(o => o.player === unit.player && o.id !== unit.id && o.hp < MAX_HP && dist({ x, y }, o) === 1);
}

export function canCapture(state, unit, x = unit.x, y = unit.y) {
  const t = terrainAt(state, x, y);
  if (!TERRAIN[t].capturable) return false;
  if (!(UNITS[unit.type].captures || []).includes(t)) return false;
  return ownerAt(state, x, y) !== unit.player;
}

/**
 * Damage the attacker deals to the defender.
 * mode: 'random' (uses state rng), 'min', 'max' or 'avg'.
 * Positions default to where the units stand; pass atkHp to preview hypothetical health.
 */
export function computeDamage(state, attacker, defender, { mode = 'random', atkHp = attacker.hp, defPos = defender } = {}) {
  const a = UNITS[attacker.type];
  const d = UNITS[defender.type];
  const [lo, hi] = a.atk;
  let roll;
  if (mode === 'min') roll = lo;
  else if (mode === 'max') roll = hi;
  else if (mode === 'avg') roll = (lo + hi) / 2;
  else roll = lo + Math.floor(state.rng() * (hi - lo + 1));
  const atkTerrain = terrainBonus(attacker.type, terrainAt(state, attacker.x, attacker.y)).atk;
  const defTerrain = terrainBonus(defender.type, terrainAt(state, defPos.x, defPos.y)).def;
  const power = roll + (a.bonus?.[defender.type] || 0) + attacker.level * 4 + atkTerrain;
  const armour = d.def + defender.level * 3 + defTerrain;
  const raw = Math.max(0, power - armour);
  return Math.min(defender.hp, Math.round((raw * atkHp) / MAX_HP));
}

/** Preview of an attack using average rolls: { damage, counter }. */
export function forecast(state, attacker, defender, from = attacker) {
  const ghost = { ...attacker, x: from.x, y: from.y };
  const damage = computeDamage(state, ghost, defender, { mode: 'avg' });
  let counter = 0;
  if (damage < defender.hp && inRange(defender.type, defender, from)) {
    const hurt = { ...defender, hp: defender.hp - damage };
    counter = computeDamage(state, hurt, ghost, { mode: 'avg', defPos: from });
  }
  return { damage, counter };
}

function gainXp(state, unit, amount) {
  if (unit.level >= MAX_LEVEL) return false;
  unit.xp += amount;
  let leveled = false;
  while (unit.xp >= XP_PER_LEVEL && unit.level < MAX_LEVEL) {
    unit.xp -= XP_PER_LEVEL;
    unit.level++;
    leveled = true;
  }
  if (unit.level >= MAX_LEVEL) unit.xp = 0;
  if (leveled) log(state, `${UNITS[unit.type].name} reached rank ${unit.level + 1}!`);
  return leveled;
}

function removeUnit(state, unit) {
  state.units = state.units.filter(u => u.id !== unit.id);
  if (UNITS[unit.type].commander) {
    state.players[unit.player].wardenDeaths++;
    log(state, `${state.players[unit.player].name}'s Warden has fallen!`);
  }
}

function log(state, msg) {
  state.log.push({ turn: state.turn, msg });
  if (state.log.length > 60) state.log.shift();
}

export function moveUnit(state, unit, x, y) {
  if (unit.x !== x || unit.y !== y) unit.moved = true;
  unit.x = x;
  unit.y = y;
}

export function attack(state, attacker, defender) {
  const res = { damage: 0, counter: 0, killed: false, counterKilled: false, levelUps: [] };
  res.damage = computeDamage(state, attacker, defender);
  defender.hp -= res.damage;
  if (gainXp(state, attacker, Math.round(res.damage * 0.8) + (defender.hp <= 0 ? 25 : 0))) res.levelUps.push(attacker.id);
  if (defender.hp <= 0) {
    res.killed = true;
    removeUnit(state, defender);
  } else if (inRange(defender.type, defender, attacker)) {
    res.counter = computeDamage(state, defender, attacker);
    attacker.hp -= res.counter;
    if (gainXp(state, defender, Math.round(res.counter * 0.5))) res.levelUps.push(defender.id);
    if (attacker.hp <= 0) {
      res.counterKilled = true;
      removeUnit(state, attacker);
    }
  }
  attacker.done = true;
  checkVictory(state);
  return res;
}

export function capture(state, unit) {
  if (!canCapture(state, unit)) return false;
  const k = key(unit.x, unit.y);
  const t = terrainAt(state, unit.x, unit.y);
  const prev = state.owners[k];
  state.owners[k] = unit.player;
  unit.done = true;
  log(state, `${state.players[unit.player].name} claimed a ${TERRAIN[t].name.toLowerCase()}${prev != null ? ` from ${state.players[prev].name}` : ''}.`);
  checkVictory(state);
  return true;
}

export function heal(state, healer, target) {
  const amount = Math.min(UNITS[healer.type].heals, MAX_HP - target.hp);
  target.hp += amount;
  gainXp(state, healer, 15);
  healer.done = true;
  return amount;
}

export function wait(state, unit) {
  unit.done = true;
}

export function hasWarden(state, p) {
  return state.units.some(u => u.player === p && UNITS[u.type].commander);
}

export function unitCost(state, p, type) {
  if (type === 'warden') return UNITS.warden.cost + state.players[p].wardenDeaths * WARDEN_REHIRE_STEP;
  return UNITS[type].cost;
}

/** Unit types the player may currently hire (ignoring gold). */
export function hireable(state, p) {
  const list = RECRUITABLE.slice();
  if (!hasWarden(state, p)) list.unshift('warden');
  return list;
}

export const UNIT_CAP = 16;

export function unitCount(state, p) {
  return state.units.filter(u => u.player === p).length;
}

/** The unit limit never blocks re-hiring a fallen Warden. */
export function canRecruitAt(state, p, x, y, type = null) {
  return (unitCount(state, p) < UNIT_CAP || (type === 'warden' && !hasWarden(state, p))) && terrainAt(state, x, y) === 'castle' && ownerAt(state, x, y) === p && !unitAt(state, x, y);
}

export function recruit(state, type, x, y) {
  const p = state.current;
  if (!canRecruitAt(state, p, x, y, type)) return null;
  if (!hireable(state, p).includes(type)) return null;
  const cost = unitCost(state, p, type);
  if (state.players[p].gold < cost) return null;
  state.players[p].gold -= cost;
  const u = spawnUnit(state, type, p, x, y);
  u.done = true;
  return u;
}

export function income(state, p) {
  let total = 0;
  for (const [k, owner] of Object.entries(state.owners)) {
    if (owner !== p) continue;
    const [x, y] = k.split(',').map(Number);
    total += TERRAIN[terrainAt(state, x, y)].income || 0;
  }
  return total;
}

export function castlesOf(state, p) {
  return Object.entries(state.owners)
    .filter(([k, o]) => o === p && terrainAt(state, ...k.split(',').map(Number)) === 'castle')
    .map(([k]) => { const [x, y] = k.split(',').map(Number); return { x, y }; });
}

export function startTurn(state) {
  const p = state.current;
  const gained = income(state, p);
  state.players[p].gold += gained;
  const healed = [];
  for (const u of state.units) {
    if (u.player !== p) continue;
    u.moved = false;
    u.done = false;
    const t = TERRAIN[terrainAt(state, u.x, u.y)];
    if (t.heal && ownerAt(state, u.x, u.y) === p && u.hp < MAX_HP) {
      const amt = Math.min(t.heal, MAX_HP - u.hp);
      u.hp += amt;
      healed.push({ id: u.id, amount: amt });
    }
  }
  return { income: gained, healed };
}

export function endTurn(state) {
  if (state.winner !== null) return null;
  for (const u of state.units) if (u.player === state.current) u.done = true;
  const n = state.players.length;
  let next = state.current;
  for (let i = 0; i < n; i++) {
    next = (next + 1) % n;
    if (next === 0) state.turn++;
    if (!state.players[next].defeated) break;
  }
  state.current = next;
  return startTurn(state);
}

/** A player is out when they have no units left and no castle to recruit from. */
export function checkVictory(state) {
  for (const pl of state.players) {
    if (pl.defeated) continue;
    const units = state.units.some(u => u.player === pl.index);
    const castles = castlesOf(state, pl.index).length > 0;
    if (!units && !castles) {
      pl.defeated = true;
      // Their villages become neutral again.
      for (const k of Object.keys(state.owners)) if (state.owners[k] === pl.index) state.owners[k] = null;
      log(state, `${pl.name} has been defeated.`);
    }
  }
  const alive = state.players.filter(p => !p.defeated);
  if (alive.length === 1) state.winner = alive[0].index;
  return state.winner;
}

/**
 * Applies a whole action (as produced by the AI or the UI) in one go.
 *   { type: 'unit', unitId, to: {x, y}, act: { kind: 'wait'|'capture'|'attack'|'heal', targetId? } }
 *   { type: 'recruit', unitType, x, y }
 *   { type: 'end' }
 */
export function applyAction(state, action) {
  if (action.type === 'end') return { type: 'end', turn: endTurn(state) };
  if (action.type === 'recruit') return { type: 'recruit', unit: recruit(state, action.unitType, action.x, action.y) };
  const unit = unitById(state, action.unitId);
  if (!unit || unit.done) return null;
  moveUnit(state, unit, action.to.x, action.to.y);
  const act = action.act;
  if (act.kind === 'attack') return { type: 'attack', result: attack(state, unit, unitById(state, act.targetId)) };
  if (act.kind === 'capture') return { type: 'capture', ok: capture(state, unit) };
  if (act.kind === 'heal') return { type: 'heal', amount: heal(state, unit, unitById(state, act.targetId)) };
  wait(state, unit);
  return { type: 'wait' };
}
