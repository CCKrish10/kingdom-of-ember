// Pure game rules. No DOM access here, so it can be tested in Node.
import {
  TERRAIN, MOVE_COST, UNITS, RECRUITABLE, terrainBonus, MAX_HP, XP_PER_LEVEL, MAX_LEVEL, WARDEN_REHIRE_STEP,
  STATUS, DIFFICULTY, GRAVE_DAYS, DEFAULT_VISION,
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
 * players: [{ name, ai, difficulty }] — one entry per player slot on the map.
 * opts: { fog } turns on fog of war. A map may carry `units` (pre-placed troops), `kings: false`
 * (no automatic King on start castles) and a `mission` with an objective.
 */
export function createGame(map, players, seed = Date.now(), opts = {}) {
  const height = map.rows.length;
  const width = map.rows[0].length;
  const tiles = [];
  const owners = {};
  const state = {
    mapId: map.id,
    width, height, tiles, owners,
    units: [],
    nextUnitId: 1,
    players: players.map((p, i) => {
      const difficulty = p.ai ? (p.difficulty || 'normal') : null;
      const gold = (map.gold?.[i] ?? map.startGold ?? 300) + (difficulty ? DIFFICULTY[difficulty].gold : 0);
      return { index: i, name: p.name, ai: !!p.ai, difficulty, gold, wardenDeaths: 0, defeated: false };
    }),
    current: 0,
    turn: 1,
    winner: null,
    log: [],
    graves: [],
    fog: !!opts.fog,
    mission: map.mission ? { ...map.mission, id: map.id } : null,
    flag: map.mission?.objective?.kind === 'flag' ? { ...map.mission.objective.flag, carrier: null } : null,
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
      if (map.kings !== false && START_CASTLE[ch] !== undefined && START_CASTLE[ch] < players.length) {
        spawnUnit(state, 'warden', START_CASTLE[ch], x, y);
      }
    }
    tiles.push(row);
  }
  for (const u of map.units || []) {
    const unit = spawnUnit(state, u.type, u.player, u.x, u.y);
    if (u.hp) unit.hp = u.hp;
    if (u.level) unit.level = u.level;
    const vet = DIFFICULTY[state.players[u.player]?.difficulty]?.veterans || 0;
    if (vet && u.type !== 'warden') unit.level = Math.max(unit.level, vet);
    if (u.boss) unit.boss = true;
    if (u.vip) unit.vip = true;
  }
  startTurn(state);
  return state;
}

export function spawnUnit(state, type, player, x, y) {
  const unit = { id: state.nextUnitId++, type, player, x, y, hp: MAX_HP, xp: 0, level: 0, moved: false, done: false, status: {} };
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

/** True when the unit wades through water (one tile per move) rather than flying over it. */
export const wades = type => !UNITS[type].flying;

export function moveCost(type, terrain) {
  if (terrain === 'water' && UNITS[type].machine) return Infinity; // siege engines can't ford rivers
  const c = MOVE_COST[UNITS[type].moveClass][terrain];
  return c === undefined ? Infinity : c;
}

/** Movement points this turn, after any slow effect. */
export function moveRange(unit) {
  if (unit.retreat) return unit.retreat; // Cavalry hit and run
  return Math.max(1, UNITS[unit.type].move + (unit.status?.slow ? STATUS.slow.move : 0));
}

/**
 * Dijkstra over the map from the unit's position. Allies can be passed through, enemies block.
 * Returns Map<key, {x, y, cost, prev}> including tiles occupied by allies (not valid end points).
 * `blocks(enemy)` decides which enemies block the way (under fog, unseen enemies do not, until bumped into).
 */
export function reachable(state, unit, budget = moveRange(unit), blocks = () => true) {
  const out = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, prev: null };
  out.set(key(unit.x, unit.y), start);
  const open = [start];
  // Wading: stepping into water ends the move, and a unit standing in water can only step one tile.
  const wet = wades(unit.type);
  const startsWet = wet && terrainAt(state, unit.x, unit.y) === 'water';
  while (open.length) {
    open.sort((a, b) => a.cost - b.cost);
    const cur = open.shift();
    if (wet && cur !== start && (startsWet || terrainAt(state, cur.x, cur.y) === 'water')) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(state, nx, ny)) continue;
      const c = cur.cost + moveCost(unit.type, terrainAt(state, nx, ny));
      if (c > budget) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && isEnemy(occ, unit) && blocks(occ)) continue;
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
export function destinations(state, unit, blocks) {
  const reach = reachable(state, unit, undefined, blocks);
  const res = [];
  for (const n of reach.values()) {
    const occ = unitAt(state, n.x, n.y);
    if (!occ || occ.id === unit.id || (blocks && isEnemy(occ, unit) && !blocks(occ))) res.push(n);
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
  if (unit.retreat) return [];
  const def = UNITS[unit.type];
  if (def.noMoveAttack && hasMoved) return [];
  return state.units.filter(o => isEnemy(o, unit) && inRange(unit.type, { x, y }, o));
}

export function healTargets(state, unit, x = unit.x, y = unit.y) {
  if (!UNITS[unit.type].heals || unit.retreat) return [];
  return state.units.filter(o => o.player === unit.player && o.id !== unit.id && o.hp < MAX_HP && dist({ x, y }, o) === 1);
}

/** Graves next to (x, y) that a Wizard could raise a Skeleton from. */
export function raiseTargets(state, unit, x = unit.x, y = unit.y) {
  if (unitCount(state, unit.player) >= UNIT_CAP) return [];
  return gravesNear(state, unit, x, y);
}

/** Free graves next to a Wizard, ignoring the unit limit (to explain why it can't raise). */
export function gravesNear(state, unit, x = unit.x, y = unit.y) {
  if (!UNITS[unit.type].raises || unit.retreat) return [];
  return state.graves.filter(g => dist({ x, y }, g) === 1 && !unitAt(state, g.x, g.y));
}

/** Attack and defence bonus from a friendly King's aura at position pos. */
export function auraBonus(state, unit, pos = unit) {
  for (const o of state.units) {
    const a = UNITS[o.type].aura;
    if (a && o.player === unit.player && o.id !== unit.id && dist(o, pos) <= a.range) return { atk: a.atk, def: a.def };
  }
  return { atk: 0, def: 0 };
}

/** Allies next to (x, y) that a Golem could shield. */
export function shieldTargets(state, unit, x = unit.x, y = unit.y) {
  if (!UNITS[unit.type].shields || unit.retreat) return [];
  return state.units.filter(o => o.player === unit.player && o.id !== unit.id && dist({ x, y }, o) === 1 && !o.status?.shield);
}

export function shield(state, golem, target) {
  target.status = target.status || {};
  target.status.shield = STATUS.shield.turns;
  gainXp(state, golem, 10);
  golem.done = true;
  checkVictory(state);
  return true;
}

export function canCapture(state, unit, x = unit.x, y = unit.y) {
  if (unit.retreat) return false;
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
  const atkTerrain = terrainBonus(attacker.type, terrainAt(state, attacker.x, attacker.y)).atk + auraBonus(state, attacker).atk;
  const defTerrain = terrainBonus(defender.type, terrainAt(state, defPos.x, defPos.y)).def + auraBonus(state, defender, defPos).def;
  const power = roll + (a.bonus?.[defender.type] || 0) + attacker.level * 4 + atkTerrain;
  const armour = d.def + defender.level * 3 + defTerrain + (defender.status?.shield ? STATUS.shield.def : 0);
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
  state.players[unit.player].lost = (state.players[unit.player].lost || 0) + 1;
  if (state.flag?.carrier === unit.id) {
    Object.assign(state.flag, { carrier: null, x: unit.x, y: unit.y });
    log(state, 'The banner was dropped!');
  }
  const d = UNITS[unit.type];
  if (!d.undead && !d.machine) {
    state.graves = state.graves.filter(g => g.x !== unit.x || g.y !== unit.y);
    state.graves.push({ x: unit.x, y: unit.y, day: state.turn, type: unit.type });
  }
  if (UNITS[unit.type].commander) {
    state.players[unit.player].wardenDeaths++;
    log(state, `${state.players[unit.player].name}'s King has fallen!`);
  }
}

const bump = (state, p, k) => { state.players[p][k] = (state.players[p][k] || 0) + 1; };

function log(state, msg) {
  state.log.push({ turn: state.turn, msg });
  if (state.log.length > 60) state.log.shift();
}

export function moveUnit(state, unit, x, y) {
  if (unit.x !== x || unit.y !== y) unit.moved = true;
  unit.x = x;
  unit.y = y;
}

function inflict(state, from, to, res) {
  const kind = UNITS[from.type].inflicts;
  if (!kind || to.hp <= 0) return;
  to.status = to.status || {};
  to.status[kind] = STATUS[kind].turns;
  res.statuses.push({ id: to.id, kind });
}

export function attack(state, attacker, defender) {
  const res = { damage: 0, counter: 0, killed: false, counterKilled: false, levelUps: [], statuses: [] };
  res.damage = computeDamage(state, attacker, defender);
  // Feats for cosmetic rewards: shielded hits, low-health Kings and Trebuchet kills.
  if (defender.status?.shield) bump(state, defender.player, 'blocks');
  defender.hp -= res.damage;
  if (UNITS[defender.type].commander && defender.hp > 0 && defender.hp < 20) state.players[defender.player].kingLow = true;
  if (defender.hp <= 0 && attacker.type === 'trebuchet') bump(state, attacker.player, 'trebKills');
  inflict(state, attacker, defender, res);
  if (gainXp(state, attacker, Math.round(res.damage * 0.8) + (defender.hp <= 0 ? 25 : 0))) res.levelUps.push(attacker.id);
  if (defender.hp <= 0) {
    res.killed = true;
    removeUnit(state, defender);
  } else if (inRange(defender.type, defender, attacker)) {
    res.counter = computeDamage(state, defender, attacker);
    attacker.hp -= res.counter;
    if (UNITS[attacker.type].commander && attacker.hp > 0 && attacker.hp < 20) state.players[attacker.player].kingLow = true;
    inflict(state, defender, attacker, res);
    if (gainXp(state, defender, Math.round(res.counter * 0.5))) res.levelUps.push(defender.id);
    if (attacker.hp <= 0) {
      res.counterKilled = true;
      removeUnit(state, attacker);
    }
  }
  attacker.done = true;
  // Hit and run: Cavalry may move a little further after attacking.
  const run = UNITS[attacker.type].hitAndRun;
  if (run && attacker.hp > 0 && state.winner === null) { attacker.done = false; attacker.retreat = run; res.retreat = run; }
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
  target.status = {};
  gainXp(state, healer, 15);
  healer.done = true;
  return amount;
}

/** A Wizard raises a Skeleton from an adjacent grave. */
export function raise(state, wizard, x, y) {
  const g = raiseTargets(state, wizard).find(t => t.x === x && t.y === y);
  if (!g) return null;
  state.graves = state.graves.filter(t => t !== g);
  const u = spawnUnit(state, 'skeleton', wizard.player, x, y);
  u.done = true;
  bump(state, wizard.player, 'raised');
  gainXp(state, wizard, 15);
  wizard.done = true;
  log(state, `${state.players[wizard.player].name} raised a Skeleton.`);
  checkVictory(state);
  return u;
}

export function wait(state, unit) {
  unit.done = true;
  delete unit.retreat;
  checkVictory(state);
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

/** The unit limit never blocks re-hiring a fallen King. */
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
  // Legendary computers train veterans: their recruits arrive a rank up.
  const vet = DIFFICULTY[state.players[p].difficulty]?.veterans || 0;
  if (vet && type !== 'warden') u.level = Math.max(u.level, vet);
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
  const diff = state.players[p].difficulty;
  const gained = Math.round(income(state, p) * (diff ? DIFFICULTY[diff].income : 1));
  state.players[p].gold += gained;
  const healed = [];
  const poisoned = [];
  for (const u of state.units.slice()) {
    if (u.player !== p) continue;
    u.moved = false;
    u.done = false;
    delete u.retreat;
    u.status = u.status || {};
    delete u.status.shield; // a Golem's shield lasts until its owner's next turn
    if (u.status.poison) {
      const dmg = Math.min(STATUS.poison.damage, u.hp - 1);
      u.hp -= dmg;
      if (--u.status.poison <= 0) delete u.status.poison;
      if (dmg > 0) poisoned.push({ id: u.id, amount: dmg });
    }
    const t = TERRAIN[terrainAt(state, u.x, u.y)];
    if (t.heal && ownerAt(state, u.x, u.y) === p && u.hp < MAX_HP) {
      const amt = Math.min(t.heal, MAX_HP - u.hp);
      u.hp += amt;
      healed.push({ id: u.id, amount: amt });
    }
  }
  if (state.mission && state.winner === null) checkVictory(state);
  return { income: gained, healed, poisoned };
}

export function endTurn(state) {
  if (state.winner !== null) return null;
  for (const u of state.units) {
    if (u.player !== state.current) continue;
    u.done = true;
    if (u.status?.slow && --u.status.slow <= 0) delete u.status.slow;
  }
  const n = state.players.length;
  let next = state.current;
  for (let i = 0; i < n; i++) {
    next = (next + 1) % n;
    if (next === 0) {
      state.turn++;
      state.graves = state.graves.filter(g => state.turn - g.day <= GRAVE_DAYS);
    }
    if (!state.players[next].defeated) break;
  }
  state.current = next;
  checkVictory(state);
  if (state.winner !== null) return { income: 0, healed: [], poisoned: [] };
  return startTurn(state);
}

/** Tiles player p can see. Without fog of war, everything. */
export function visibleTiles(state, p) {
  const set = new Set();
  const look = (cx, cy, r) => {
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if (inBounds(state, x, y) && Math.abs(x - cx) + Math.abs(y - cy) <= r) set.add(key(x, y));
    }
  };
  for (const u of state.units) {
    if (u.player !== p) continue;
    const t = terrainAt(state, u.x, u.y);
    look(u.x, u.y, (UNITS[u.type].vision ?? DEFAULT_VISION) + (t === 'hill' || t === 'mountain' ? 1 : 0));
  }
  for (const [k, o] of Object.entries(state.owners)) {
    if (o !== p) continue;
    const [x, y] = k.split(',').map(Number);
    look(x, y, 1);
  }
  return set;
}

/** Can player p see this unit? */
export function canSee(state, p, unit, vis = null) {
  if (!state.fog || unit.player === p) return true;
  return (vis || visibleTiles(state, p)).has(key(unit.x, unit.y));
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
  if (state.winner === null && state.mission) checkMission(state);
  return state.winner;
}

/**
 * Story missions are always player 0 (the human) against the rest.
 * objective.kind: 'rout' (defeat everyone), 'survive' (last until day N), 'reach' (a unit reaches x,y),
 * 'boss' (destroy the unit marked boss), 'villages' (own every village). Losing your King loses a mission
 * when kingMustLive is set, and a day limit (objective.days) can run out.
 */
export function checkMission(state) {
  const m = state.mission;
  const o = m.objective;
  const lose = () => { state.winner = state.players.findIndex((p, i) => i !== 0 && !p.defeated); if (state.winner < 0) state.winner = 1; };
  if (state.players[0].defeated) return lose();
  if (m.kingMustLive && !hasWarden(state, 0)) { m.failReason = 'Your King has fallen.'; return lose(); }
  const mine = state.units.filter(u => u.player === 0);
  let won = false;
  if (o.kind === 'escort' && !state.units.some(u => u.vip)) { m.failReason = 'The unit you were escorting has fallen.'; return lose(); }
  if (o.kind === 'survive') won = state.turn > o.days;
  else if (o.kind === 'reach') won = mine.some(u => u.x === o.x && u.y === o.y && (!o.unit || u.type === o.unit));
  else if (o.kind === 'boss') won = !state.units.some(u => u.boss);
  else if (o.kind === 'escort') won = mine.some(u => u.vip && u.x === o.x && u.y === o.y);
  else if (o.kind === 'flag') {
    // Capture the flag: a unit that ends its move on the loose banner picks it up.
    const f = state.flag;
    if (f.carrier === null) {
      const u = mine.find(q => q.x === f.x && q.y === f.y);
      if (u) { f.carrier = u.id; log(state, `${UNITS[u.type].name} picked up the banner!`); }
    }
    const c = state.flag.carrier !== null && unitById(state, state.flag.carrier); won = !!c && c.x === o.home.x && c.y === o.home.y; }
  else if (o.kind === 'gold') won = state.players[0].gold >= o.amount;
  else if (o.kind === 'villages') won = Object.entries(state.owners).every(([k, ow]) => ow === 0 || terrainAt(state, ...k.split(',').map(Number)) !== 'village');
  if (won) { state.winner = 0; return; }
  if (o.kind !== 'survive' && o.days && state.turn > o.days) { m.failReason = 'You ran out of time.'; lose(); }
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
  if (act.kind === 'raise') return { type: 'raise', unit: raise(state, unit, act.x, act.y) };
  if (act.kind === 'shield') return { type: 'shield', ok: shield(state, unit, unitById(state, act.targetId)) };
  wait(state, unit);
  return { type: 'wait' };
}
