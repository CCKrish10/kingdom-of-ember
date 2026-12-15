// Computer opponent. Each call to nextAiAction returns one action for the current player,
// so the UI can animate actions one at a time.
import { TERRAIN, UNITS, MOVE_COST, MAX_HP, DIFFICULTY, terrainBonus } from './data.js';
import {
  key, dist, destinations, attackTargets, healTargets, canCapture, forecast, terrainAt, ownerAt,
  inBounds, unitCost, hireable, castlesOf, unitAt, isEnemy, canRecruitAt, hasWarden, raiseTargets, shieldTargets,
  visibleTiles,
} from './game.js';

const ORDER = { trebuchet: 0, bowman: 1, dragon: 2, outrider: 2, pikeman: 3, bulwark: 3, skeleton: 3, footman: 4, warden: 5, mender: 6 };

// Under fog of war the computer only reacts to enemies it can see.
let seen = null;
const known = (state, e) => !seen || seen.has(key(e.x, e.y));

/** Multi-source Dijkstra (ignores units) giving movement cost from every tile to the nearest goal. */
function distanceField(state, moveClass, goals) {
  const costs = MOVE_COST[moveClass];
  const field = new Map();
  const open = [];
  for (const g of goals) {
    const k = key(g.x, g.y);
    if (!field.has(k)) { field.set(k, 0); open.push({ x: g.x, y: g.y, c: 0 }); }
  }
  while (open.length) {
    open.sort((a, b) => a.c - b.c);
    const cur = open.shift();
    if (cur.c > field.get(key(cur.x, cur.y))) continue;
    // Moving from a neighbour into cur costs cur's terrain (goals on impassable tiles count as 1).
    // Water takes a whole move to wade through, so the computer treats it as slow ground.
    const here = terrainAt(state, cur.x, cur.y);
    const step = here === 'water' && moveClass !== 'flying' ? 4 : costs[here] ?? 1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(state, nx, ny)) continue;
      if (costs[terrainAt(state, nx, ny)] === undefined) continue;
      const c = cur.c + step;
      const k = key(nx, ny);
      if (field.has(k) && field.get(k) <= c) continue;
      field.set(k, c);
      open.push({ x: nx, y: ny, c });
    }
  }
  return field;
}

/** Rough per-tile danger for a unit: expected damage enemies could deal there next turn. */
function threatMap(state, unit) {
  const map = new Map();
  for (const e of state.units) {
    if (!isEnemy(e, unit) || !known(state, e)) continue;
    const d = UNITS[e.type];
    const reachR = (d.noMoveAttack ? 0 : d.move) + d.range[1];
    const avg = (d.atk[0] + d.atk[1]) / 2 + (d.bonus?.[unit.type] || 0) + e.level * 4;
    const dmg = Math.max(0, avg - UNITS[unit.type].def) * e.hp / MAX_HP;
    for (let y = e.y - reachR; y <= e.y + reachR; y++) {
      for (let x = e.x - reachR; x <= e.x + reachR; x++) {
        if (!inBounds(state, x, y) || Math.abs(x - e.x) + Math.abs(y - e.y) > reachR) continue;
        const k = key(x, y);
        map.set(k, (map.get(k) || 0) + dmg);
      }
    }
  }
  return map;
}

function goalsFor(state, unit) {
  const def = UNITS[unit.type];
  const p = unit.player;
  const enemies = state.units.filter(u => u.player !== p && known(state, u));
  const buildings = Object.entries(state.owners).map(([k, o]) => {
    const [x, y] = k.split(',').map(Number);
    return { x, y, owner: o, terrain: terrainAt(state, x, y) };
  });
  const own = buildings.filter(b => b.owner === p);
  const capturable = buildings.filter(b => b.owner !== p && (def.captures || []).includes(b.terrain));

  if (unit.hp < 35 && own.length) return own.filter(b => !unitAt(state, b.x, b.y) || unitAt(state, b.x, b.y).id === unit.id);
  if (def.commander) {
    if (capturable.length) return capturable;
    return enemies.length ? enemies : own;
  }
  if (def.heals && enemies.length) {
    const hurt = state.units.filter(u => u.player === p && u.id !== unit.id && u.hp < 80);
    if (hurt.length) return hurt;
    const allies = state.units.filter(u => u.player === p && u.id !== unit.id);
    return allies.length ? allies : enemies;
  }
  if (def.captures && capturable.length) return capturable.concat(enemies);
  if (enemies.length) return enemies;
  // Nothing in sight under fog: scout towards enemy buildings.
  // Enemy castles are left to our King, so the army doesn't crowd round and block him.
  const king = state.units.some(u => u.player === p && UNITS[u.type].commander);
  const theirs = buildings.filter(b => b.owner !== null && b.owner !== p && !(king && b.terrain === 'castle'));
  if (seen && theirs.length) return theirs;
  // No enemy troops left: head home and clear the way for the King.
  return own;
}

function bestPlan(state, unit) {
  const def = UNITS[unit.type];
  const value = unitCost(state, unit.player, unit.type) / 100;
  const field = distanceField(state, def.moveClass, goalsFor(state, unit));
  const threat = threatMap(state, unit);
  const { list } = destinations(state, unit);
  // Be bolder when our army outweighs the enemy's.
  const strength = p => state.units.filter(u => u.player === p).reduce((a, u) => a + unitCost(state, p, u.type) * u.hp / MAX_HP, 0);
  const mine = strength(unit.player);
  const theirs = Math.max(...state.players.filter(pl => !pl.defeated && pl.index !== unit.player).map(pl => strength(pl.index)), 1);
  const boldness = Math.min(2, Math.max(0.5, mine / theirs));
  // After a hit-and-run attack, Cavalry pull back to safety.
  const level = DIFFICULTY[state.players[unit.player].difficulty || 'normal'];
  const ruthless = !!level.ruthless;
  // Legendary computers guard their King much more closely.
  const caution = (unit.retreat ? 1.5 : def.commander ? (ruthless ? 2.6 : 1.4) : def.noMoveAttack || def.heals ? 0.6 : 0.25) / boldness;
  const ownWarden = state.units.find(u => u.player === unit.player && UNITS[u.type].commander);
  const affordable = hireable(state, unit.player).some(t => t !== 'warden' && unitCost(state, unit.player, t) <= state.players[unit.player].gold);
  let best = null;
  const noise = level.noise;
  const smart = (state.players[unit.player].difficulty || 'normal') !== 'easy';
  const consider = (score, to, act) => {
    score += state.rng() * noise; // break ties; easier computers make looser choices
    if (!best || score > best.score) best = { score, to, act };
  };

  for (const d of list) {
    const to = { x: d.x, y: d.y };
    const moved = d.x !== unit.x || d.y !== unit.y;
    const terr = TERRAIN[terrainAt(state, d.x, d.y)];
    const far = field.get(key(d.x, d.y));
    const perk = terrainBonus(unit.type, terrainAt(state, d.x, d.y));
    let pos = perk.def * 0.8 + perk.atk * 0.3;
    pos -= far === undefined ? 60 : (far / def.move) * 25 * boldness;
    const danger = Math.min(threat.get(key(d.x, d.y)) || 0, unit.hp);
    pos -= danger * caution * value * 0.5;
    if (terr.heal && ownerAt(state, d.x, d.y) === unit.player && unit.hp < 70) pos += (100 - unit.hp) * 0.6;
    // Keep own castles free for recruiting unless defending.
    // and leave enemy castles free for our King to claim.
    if (terrainAt(state, d.x, d.y) === 'castle' && !def.commander) {
      const o = ownerAt(state, d.x, d.y);
      if (o === unit.player) pos -= ownWarden ? 8 : 30;
      else if (ownWarden) pos -= 60;
    }
    // A King sitting on his only castle blocks all recruiting: step off when there is gold to spend
    // and no enemy close enough to make the castle's defence worth it.
    if (def.commander && terrainAt(state, d.x, d.y) === 'castle' && ownerAt(state, d.x, d.y) === unit.player && affordable && !danger) {
      const others = castlesOf(state, unit.player).some(c => (c.x !== d.x || c.y !== d.y) && !unitAt(state, c.x, c.y));
      if (!others) pos -= 45;
    }

    consider(pos, to, { kind: 'wait' });

    if (canCapture(state, unit, d.x, d.y)) {
      const isCastle = terrainAt(state, d.x, d.y) === 'castle';
      const owned = ownerAt(state, d.x, d.y) !== null;
      consider(pos + (isCastle ? 450 : 180) + (owned ? 90 : 0), to, { kind: 'capture' });
    }

    for (const g of raiseTargets(state, unit, d.x, d.y)) consider(pos + 150, to, { kind: 'raise', x: g.x, y: g.y });

    for (const t of shieldTargets(state, unit, d.x, d.y)) {
      const danger = Math.min(threatMap(state, t).get(key(t.x, t.y)) || 0, t.hp);
      if (danger > 10) consider(pos + 4 + danger * 0.35 * unitCost(state, t.player, t.type) / 100, to, { kind: 'shield', targetId: t.id });
    }

    for (const t of attackTargets(state, unit, d.x, d.y, moved)) {
      if (!known(state, t)) continue;
      const f = forecast(state, unit, t, d);
      const tv = unitCost(state, t.player, t.type) / 100;
      const kill = f.damage >= t.hp;
      let s = pos + f.damage * tv * 1.1 - f.counter * value * (ruthless ? 1.2 : 0.9) + 8;
      if (def.inflicts && !kill && !t.status?.[def.inflicts]) s += 12 * tv;
      if (kill) s += tv * 60 + (UNITS[t.type].commander ? 250 : 0);
      // Hunt the enemy King: Legendary computers go for him hard.
      if (UNITS[t.type].commander) s += f.damage * (ruthless ? 3.5 : 1.5);
      if (f.counter >= unit.hp) s -= value * 120;
      if (smart && !kill) {
        // Focus fire: finish off hurt units, and hit ones our other units can still reach this turn.
        s += (MAX_HP - t.hp) * (ruthless ? 0.35 : 0.2) * tv;
        if (t.hp - f.damage <= followUp(state, unit, t)) s += tv * (ruthless ? 60 : 35);
      }
      consider(s, to, { kind: 'attack', targetId: t.id });
    }

    for (const t of healTargets(state, unit, d.x, d.y)) {
      const tv = unitCost(state, t.player, t.type) / 100;
      const amount = Math.min(def.heals, MAX_HP - t.hp);
      consider(pos + amount * tv * 0.9 + 5, to, { kind: 'heal', targetId: t.id });
    }
  }
  return best;
}

/** Rough damage our other not-yet-acted units could still add to a target this turn. */
function followUp(state, unit, target) {
  let total = 0;
  for (const a of state.units) {
    if (a.player !== unit.player || a.id === unit.id || a.done) continue;
    const d = UNITS[a.type];
    const reach = (d.noMoveAttack ? 0 : d.move) + d.range[1];
    if (dist(a, target) > reach) continue;
    total += Math.max(0, (d.atk[0] + d.atk[1]) / 2 + (d.bonus?.[target.type] || 0) - UNITS[target.type].def) * a.hp / MAX_HP;
  }
  return total;
}

function pickRecruit(state, p, gold) {
  const options = hireable(state, p).filter(t => unitCost(state, p, t) <= gold);
  if (!options.length) return null;
  if (options.includes('warden')) return 'warden';
  const mine = state.units.filter(u => u.player === p);
  const count = t => mine.filter(u => u.type === t).length;
  const enemies = state.units.filter(u => u.player !== p && known(state, u));
  const neutralVillages = Object.entries(state.owners)
    .filter(([k, o]) => o !== p && terrainAt(state, ...k.split(',').map(Number)) === 'village').length;

  if (count('footman') < 2 && neutralVillages > 0 && options.includes('footman')) return 'footman';

  const weights = {
    footman: 1.5 + (neutralVillages > 2 ? 1 : 0),
    bowman: 2,
    pikeman: 1 + enemies.filter(e => e.type === 'outrider').length * 1.5,
    outrider: 2,
    mender: mine.length >= 4 && count('mender') === 0 ? 2.5 : 0.4,
    bulwark: 1.4,
    trebuchet: mine.length >= 4 && count('trebuchet') < 2 ? 1.4 : 0.2,
    dragon: mine.length >= 5 && count('dragon') < 2 ? 1.6 : 0.3,
  };
  // Smarter computers counter what they can see: favour units with bonuses against the enemy army,
  // and avoid units the enemy army has bonuses against.
  if ((state.players[p].difficulty || 'normal') !== 'easy' && enemies.length) {
    for (const t of Object.keys(weights)) {
      let edge = 0;
      for (const e of enemies) edge += (UNITS[t].bonus?.[e.type] || 0) - (UNITS[e.type].bonus?.[t] || 0);
      const sharp = DIFFICULTY[state.players[p].difficulty]?.ruthless ? 12 : 25;
      weights[t] = Math.max(0.1, weights[t] * (1 + edge / (enemies.length * sharp)));
    }
  }
  // Saving up a little: prefer stronger units when rich.
  const pool = options.filter(t => weights[t] > 0);
  let total = 0;
  const scored = pool.map(t => {
    const w = weights[t] * (gold > 900 ? UNITS[t].cost / 300 : 1);
    total += w;
    return [t, w];
  });
  let r = state.rng() * total;
  for (const [t, w] of scored) { r -= w; if (r <= 0) return t; }
  return scored[scored.length - 1][0];
}

export function nextAiAction(state) {
  if (state.winner !== null) return { type: 'end' };
  const p = state.current;
  // Legendary computers see through fog of war.
  seen = state.fog && !DIFFICULTY[state.players[p].difficulty]?.trueSight ? visibleTiles(state, p) : null;
  const ready = state.units
    .filter(u => u.player === p && !u.done)
    .sort((a, b) => ORDER[a.type] - ORDER[b.type]);
  if (ready.length) {
    const unit = ready[0];
    const plan = bestPlan(state, unit);
    if (!plan) return { type: 'unit', unitId: unit.id, to: { x: unit.x, y: unit.y }, act: { kind: 'wait' } };
    return { type: 'unit', unitId: unit.id, to: plan.to, act: plan.act };
  }
  const gold = state.players[p].gold;
  for (const c of castlesOf(state, p)) {
    if (!canRecruitAt(state, p, c.x, c.y, hasWarden(state, p) ? null : 'warden')) continue;
    const type = pickRecruit(state, p, gold);
    if (type && canRecruitAt(state, p, c.x, c.y, type)) return { type: 'recruit', unitType: type, x: c.x, y: c.y };
    break;
  }
  return { type: 'end' };
}
