import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps.js';
import {
  createGame, destinations, attack, capture, recruit, endTurn, spawnUnit, computeDamage,
  income, unitAt, canCapture, attackTargets, applyAction, raise, raiseTargets, heal, reachable,
  visibleTiles, canSee, moveRange, auraBonus, gravesNear, UNIT_CAP,
} from '../src/game.js';
import { nextAiAction } from '../src/ai.js';

const two = [{ name: 'Blue' }, { name: 'Red' }];
const greenford = MAPS.find(m => m.id === 'greenford');

test('every map parses and places one King per player', () => {
  for (const map of MAPS) {
    const players = Array.from({ length: map.players }, (_, i) => ({ name: `P${i}` }));
    const s = createGame(map, players, 1);
    assert.equal(s.units.length, map.players);
    for (let p = 0; p < map.players; p++) assert.equal(s.units.filter(u => u.player === p).length, 1);
  }
});

test('first player collects income at the start of the game', () => {
  const s = createGame(greenford, two, 1);
  assert.equal(income(s, 0), 50 + 30);
  assert.equal(s.players[0].gold, 300 + 80);
});

test('ground units wade one water tile per move', () => {
  const s = createGame(greenford, two, 1);
  const w = s.units[0];
  const wy = s.tiles.findIndex(r => r.includes('water'));
  const wx = s.tiles[wy].indexOf('water');
  // Standing next to water: the unit can step in, but not carry on past it.
  const land = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [wx + dx, wy + dy])
    .find(([x, y]) => s.tiles[y]?.[x] && s.tiles[y][x] !== 'water' && !unitAt(s, x, y));
  w.x = land[0]; w.y = land[1];
  const reach = reachable(s, w);
  for (const n of reach.values()) {
    const prev = n.prev && reach.get(n.prev);
    if (prev && prev !== reach.get(`${w.x},${w.y}`)) assert.notEqual(s.tiles[prev.y][prev.x], 'water', 'no moving on from water');
  }
  assert.ok(reach.has(`${wx},${wy}`), 'can wade in');
  // Standing in water: only the four neighbours are reachable.
  w.x = wx; w.y = wy;
  for (const n of reachable(s, w).values()) assert.ok(Math.abs(n.x - wx) + Math.abs(n.y - wy) <= 1);
  // Trebuchets can't ford at all.
  const t = spawnUnit(s, 'trebuchet', 0, land[0], land[1]);
  if (t) for (const n of reachable(s, t).values()) assert.notEqual(s.tiles[n.y][n.x], 'water');
});

test('recruiting costs gold and needs a free owned castle', () => {
  const s = createGame(greenford, two, 1);
  const w = s.units[0];
  assert.equal(recruit(s, 'footman', w.x, w.y), null, 'castle occupied');
  w.x += 1;
  const u = recruit(s, 'footman', w.x - 1, w.y);
  assert.ok(u);
  assert.equal(s.players[0].gold, 380 - 150);
  assert.equal(u.done, true);
});

test('footmen capture villages but not castles', () => {
  const s = createGame(greenford, two, 1);
  const f = spawnUnit(s, 'footman', 0, 4, 0); // neutral village
  assert.ok(canCapture(s, f));
  capture(s, f);
  assert.equal(s.owners['4,0'], 0);
  const f2 = spawnUnit(s, 'footman', 0, 11, 3); // neutral castle
  assert.equal(canCapture(s, f2), false);
});

test('damage respects terrain defence and attacker health', () => {
  const s = createGame(greenford, two, 1);
  const a = spawnUnit(s, 'footman', 0, 5, 4);
  const onPlain = spawnUnit(s, 'footman', 1, 6, 4);
  const inForest = spawnUnit(s, 'footman', 1, 8, 3);
  // The attacker stands on a road, where footmen get +5 attack.
  assert.equal(computeDamage(s, a, onPlain, { mode: 'min' }), 48 + 5 - 5);
  assert.equal(computeDamage(s, a, inForest, { mode: 'min' }), 48 + 5 - 5 - 10);
  a.hp = 50;
  assert.equal(computeDamage(s, a, onPlain, { mode: 'min' }), Math.round(48 / 2));
});

test('trebuchets cannot fire after moving', () => {
  const s = createGame(greenford, two, 1);
  const t = spawnUnit(s, 'trebuchet', 0, 5, 4);
  spawnUnit(s, 'footman', 1, 7, 4);
  assert.equal(attackTargets(s, t, 5, 4, false).length, 1);
  assert.equal(attackTargets(s, t, 5, 4, true).length, 0);
});

test('melee attack triggers a counter attack', () => {
  const s = createGame(greenford, two, 7);
  const a = spawnUnit(s, 'footman', 0, 5, 4);
  const d = spawnUnit(s, 'bulwark', 1, 6, 4);
  const r = attack(s, a, d);
  assert.ok(r.counter > 0);
  assert.equal(a.hp, 100 - r.counter);
});

test('a player with no units and no castles is defeated', () => {
  const s = createGame(greenford, two, 1);
  const redWarden = s.units.find(u => u.player === 1);
  const killer = spawnUnit(s, 'trebuchet', 0, redWarden.x - 2, redWarden.y);
  for (const k of Object.keys(s.owners)) if (s.owners[k] === 1) s.owners[k] = 0;
  redWarden.hp = 1;
  attack(s, killer, redWarden);
  assert.equal(s.winner, 0);
});

function playOut(map, seed, maxTurn, opts = {}, difficulty = 'normal') {
  const players = Array.from({ length: map.players }, (_, i) => ({ name: `P${i}`, ai: true, difficulty }));
  const s = createGame(map, players, seed, opts);
  let steps = 0;
  while (s.winner === null && s.turn <= maxTurn) {
    applyAction(s, nextAiAction(s));
    assert.ok(++steps < 20000, 'AI got stuck in a loop');
  }
  return s;
}

test('two-player AI versus AI games reach a winner', () => {
  for (const map of MAPS.filter(m => m.players === 2)) {
    for (const seed of [1, 2, 3]) {
      const s = playOut(map, seed, 90);
      assert.notEqual(s.winner, null, `${map.id} seed ${seed} did not finish`);
    }
  }
});

test('AI games finish under fog of war and at every difficulty', () => {
  const map = MAPS.find(m => m.id === 'greenford');
  for (const [i, d] of ['easy', 'normal', 'hard', 'legendary'].entries()) {
    const s = playOut(map, 10 + i, 80, { fog: true }, d);
    assert.notEqual(s.winner, null, `${d} fog game did not finish`);
  }
});

test('four-player AI games run without errors', () => {
  const s = playOut(MAPS.find(m => m.players === 4), 1, 25);
  assert.ok(s.units.length > 0);
});

test('terrain and unit terrain perks change damage', () => {
  const s = createGame(greenford, two, 1);
  s.units = []; // no King auras
  // Bowman on a hill gets the hill's +5 attack and its own +10.
  const onHill = spawnUnit(s, 'bowman', 0, 0, 2);
  const target = spawnUnit(s, 'footman', 1, 1, 3); // forest: +10 defence
  assert.equal(computeDamage(s, onHill, target, { mode: 'min' }), 48 + 15 - 5 - 10);
  // Cavalry charges on open ground but struggles in a forest.
  const rider = spawnUnit(s, 'outrider', 0, 4, 4);
  const plainFoe = spawnUnit(s, 'footman', 1, 5, 4);
  assert.equal(computeDamage(s, rider, plainFoe, { mode: 'min' }), 55 + 10 - 5);
  const forestRider = spawnUnit(s, 'outrider', 0, 8, 3);
  const foe2 = spawnUnit(s, 'footman', 1, 9, 3);
  assert.equal(computeDamage(s, forestRider, foe2, { mode: 'min' }), 55 - 10 - 5);
  // Pikemen hold bridges: the bridge's -5 plus their own +15.
  const pike = spawnUnit(s, 'pikeman', 1, 3, 5);
  const attacker = spawnUnit(s, 'footman', 0, 3, 4);
  assert.equal(computeDamage(s, attacker, pike, { mode: 'min' }), 48 + 5 - 10 - 10); // footman gets +5 on the road
});

test('the King boosts nearby allies', () => {
  const s = createGame(greenford, two, 1);
  const king = s.units.find(u => u.player === 0);
  const near = spawnUnit(s, 'footman', 0, king.x + 1, king.y + 1);
  const far = spawnUnit(s, 'footman', 0, king.x + 6, king.y);
  assert.deepEqual(auraBonus(s, near), { atk: 5, def: 5 });
  assert.deepEqual(auraBonus(s, far), { atk: 0, def: 0 });
  assert.deepEqual(auraBonus(s, king), { atk: 0, def: 0 }, 'the King does not boost itself');
});

test('Wizards poison, Golems slow, and healing cures', () => {
  const s = createGame(greenford, two, 1);
  s.units = [];
  const wiz = spawnUnit(s, 'mender', 0, 4, 4);
  const foe = spawnUnit(s, 'bulwark', 1, 6, 4);
  attack(s, wiz, foe);
  assert.equal(foe.status.poison, 2);
  const before = foe.hp;
  endTurn(s); // Red's turn starts: poison ticks
  assert.equal(foe.hp, before - 10);
  assert.equal(foe.status.poison, 1);
  // Golem hits back and slows.
  const sol = spawnUnit(s, 'footman', 0, 6, 5);
  const r = attack(s, foe, sol);
  assert.ok(sol.status.slow, 'slowed');
  assert.ok(r.statuses.some(x => x.kind === 'slow'));
  assert.equal(moveRange(sol), 2);
  // A Red Wizard cures the Golem.
  const healer = spawnUnit(s, 'mender', 1, 7, 4);
  heal(s, healer, foe);
  assert.deepEqual(foe.status, {});
  endTurn(s); // Blue's turn: still slowed this turn
  assert.equal(moveRange(sol), 2);
  endTurn(s);
  assert.equal(moveRange(sol), 4, 'slow wears off after one turn');
});

test('fallen units leave graves that Wizards can raise', () => {
  const s = createGame(greenford, two, 1);
  s.units = [];
  const a = spawnUnit(s, 'dragon', 0, 4, 4);
  const b = spawnUnit(s, 'footman', 1, 5, 4);
  b.hp = 5;
  attack(s, a, b);
  assert.equal(s.graves.length, 1);
  const wiz = spawnUnit(s, 'mender', 0, 5, 3);
  assert.equal(raiseTargets(s, wiz).length, 1);
  const sk = raise(s, wiz, 5, 4);
  assert.equal(sk.type, 'skeleton');
  assert.equal(sk.player, 0);
  assert.equal(s.graves.length, 0);
  // Skeletons leave no grave.
  sk.hp = 1;
  const killer = spawnUnit(s, 'dragon', 1, 6, 4);
  attack(s, killer, sk);
  assert.equal(s.graves.length, 0);
});

test('a Wizard can raise from a grave after moving, unless the army is full', () => {
  const s = createGame(greenford, two, 1);
  s.units = [];
  s.graves.push({ x: 5, y: 4, day: s.turn, type: 'footman' });
  const wiz = spawnUnit(s, 'mender', 0, 1, 4);
  assert.equal(raiseTargets(s, wiz).length, 0, 'not next to the grave yet');
  wiz.x = 4; wiz.y = 4; wiz.moved = true; // as if it just walked there
  assert.equal(raiseTargets(s, wiz).length, 1, 'offered after moving');
  // Fill the army up to the limit: the grave is still there, but raising isn't allowed.
  for (let i = 0; s.units.filter(u => u.player === 0).length < UNIT_CAP; i++) spawnUnit(s, 'footman', 0, i % 10, 8 + Math.floor(i / 10));
  assert.equal(raiseTargets(s, wiz).length, 0);
  assert.equal(gravesNear(s, wiz).length, 1, 'so the game can say the army is full');
});

test('graves crumble after a few days', () => {
  const s = createGame(greenford, two, 1);
  s.graves.push({ x: 3, y: 3, day: 1, type: 'footman' });
  for (let i = 0; i < 8; i++) endTurn(s);
  assert.equal(s.graves.length, 0);
});

test('fog of war hides distant enemies', () => {
  const s = createGame(greenford, two, 1, { fog: true });
  const red = s.units.find(u => u.player === 1);
  assert.equal(canSee(s, 0, red), false);
  const vis = visibleTiles(s, 0);
  const blue = s.units.find(u => u.player === 0);
  assert.ok(vis.has(`${blue.x},${blue.y}`));
  const scout = spawnUnit(s, 'footman', 0, red.x - 1, red.y);
  assert.equal(canSee(s, 0, red), true);
  // Unseen enemies do not block planned paths, seen ones do.
  const reachAll = reachable(s, scout, 4, () => false);
  assert.ok(reachAll.has(`${red.x},${red.y}`));
});

test('harder computers get more gold', () => {
  const easy = createGame(greenford, [{ name: 'A' }, { name: 'B', ai: true, difficulty: 'easy' }], 1);
  const hard = createGame(greenford, [{ name: 'A' }, { name: 'B', ai: true, difficulty: 'hard' }], 1);
  endTurn(easy); endTurn(hard);
  assert.ok(hard.players[1].gold > easy.players[1].gold + 200);
});

test('mission objectives decide the winner', () => {
  const rows = ['1....', '.....', '....2'];
  const survive = createGame({ id: 't', rows, mission: { objective: { kind: 'survive', days: 2 } } }, two, 1);
  for (let i = 0; i < 4; i++) endTurn(survive);
  assert.equal(survive.winner, 0);
  const reach = createGame({ id: 't', rows, mission: { objective: { kind: 'reach', x: 2, y: 1 } } }, two, 1);
  applyAction(reach, { type: 'unit', unitId: reach.units[0].id, to: { x: 2, y: 1 }, act: { kind: 'wait' } });
  assert.equal(reach.winner, 0);
  const boss = createGame({ id: 't', rows, kings: false, units: [{ type: 'footman', player: 0, x: 0, y: 0 }, { type: 'footman', player: 1, x: 1, y: 0, boss: true, hp: 1 }], mission: { objective: { kind: 'boss' } } }, two, 1);
  applyAction(boss, { type: 'unit', unitId: 1, to: { x: 0, y: 0 }, act: { kind: 'attack', targetId: 2 } });
  assert.equal(boss.winner, 0);
  const king = createGame({ id: 't', rows, mission: { kingMustLive: true, objective: { kind: 'rout' } } }, two, 1);
  king.units = king.units.filter(u => u.player !== 0);
  spawnUnit(king, 'footman', 0, 0, 1);
  wait_(king);
  assert.equal(king.winner, 1);
});

function wait_(s) { applyAction(s, { type: 'unit', unitId: s.units.find(u => u.player === 0).id, to: { x: 0, y: 1 }, act: { kind: 'wait' } }); }

import { MISSIONS, missionMap } from '../src/campaign.js';
import { validateMap } from '../src/maps.js';
import { moveCost } from '../src/game.js';

test('new maps are valid', () => {
  for (const map of MAPS) assert.deepEqual(validateMap(map), [], map.id);
});

test('campaign missions are well formed and playable by the computer', () => {
  for (const m of MISSIONS) {
    const map = missionMap(m);
    assert.equal(new Set(map.rows.map(r => r.length)).size, 1, m.id);
    const players = [{ name: 'Ember', ai: true }, { name: 'Ashen', ai: true }];
    const s = createGame(map, players, 5, { fog: !!m.fog });
    const spots = new Set();
    for (const u of s.units) {
      assert.ok(moveCost(u.type, s.tiles[u.y][u.x]) < Infinity, `${m.id}: ${u.type} on impassable tile`);
      const k = `${u.x},${u.y}`;
      assert.ok(!spots.has(k), `${m.id}: two units on ${k}`);
      spots.add(k);
    }
    let steps = 0;
    while (s.winner === null && s.turn <= 30) {
      applyAction(s, nextAiAction(s));
      assert.ok(++steps < 20000, `${m.id}: AI stuck`);
    }
    if (m.mission.objective.kind === 'survive') assert.notEqual(s.winner, null, `${m.id} should end`);
  }
});

import { shield, shieldTargets, moveRange as mr } from '../src/game.js';

test('Cavalry can move again after attacking, but not attack twice', () => {
  const s = createGame(greenford, two, 1);
  s.units = [];
  const cav = spawnUnit(s, 'outrider', 0, 4, 4);
  const foe = spawnUnit(s, 'bulwark', 1, 5, 4);
  const r = attack(s, cav, foe);
  assert.equal(r.retreat, 2);
  assert.equal(cav.done, false);
  assert.equal(mr(cav), 2);
  assert.deepEqual(attackTargets(s, cav), []);
  applyAction(s, { type: 'unit', unitId: cav.id, to: { x: 3, y: 3 }, act: { kind: 'wait' } });
  assert.equal(cav.done, true);
  assert.equal(cav.retreat, undefined);
});

test('a Golem shield raises an ally\'s defence until its owner\'s next turn', () => {
  const s = createGame(greenford, two, 1);
  s.units = [];
  const golem = spawnUnit(s, 'bulwark', 0, 4, 4);
  const ally = spawnUnit(s, 'footman', 0, 5, 4);
  const foe = spawnUnit(s, 'footman', 1, 6, 4);
  const before = computeDamage(s, foe, ally, { mode: 'min' });
  assert.equal(shieldTargets(s, golem).length, 1);
  shield(s, golem, ally);
  assert.equal(computeDamage(s, foe, ally, { mode: 'min' }), Math.max(0, before - 15));
  endTurn(s);
  assert.ok(ally.status.shield, 'still shielded on the enemy turn');
  endTurn(s);
  assert.equal(ally.status.shield, undefined);
});

test('flag, escort and gold objectives', () => {
  const rows = ['1....', '.....', '....2'];
  const flag = createGame({ id: 't', rows, mission: { objective: { kind: 'flag', flag: { x: 3, y: 0 }, home: { x: 0, y: 1 } } } }, two, 1);
  const king = flag.units.find(u => u.player === 0);
  applyAction(flag, { type: 'unit', unitId: king.id, to: { x: 3, y: 0 }, act: { kind: 'wait' } });
  assert.equal(flag.flag.carrier, king.id);
  assert.equal(flag.winner, null);
  endTurn(flag); endTurn(flag);
  applyAction(flag, { type: 'unit', unitId: king.id, to: { x: 0, y: 1 }, act: { kind: 'wait' } });
  assert.equal(flag.winner, 0);

  const esc = createGame({ id: 't', rows, units: [{ type: 'mender', player: 0, x: 1, y: 1, vip: true }], mission: { objective: { kind: 'escort', x: 2, y: 2 } } }, two, 1);
  const vip = esc.units.find(u => u.vip);
  applyAction(esc, { type: 'unit', unitId: vip.id, to: { x: 2, y: 2 }, act: { kind: 'wait' } });
  assert.equal(esc.winner, 0);
  const esc2 = createGame({ id: 't', rows, units: [{ type: 'mender', player: 0, x: 1, y: 1, vip: true, hp: 1 }, { type: 'dragon', player: 1, x: 2, y: 1 }], mission: { objective: { kind: 'escort', x: 4, y: 0 } } }, two, 1);
  esc2.current = 1;
  applyAction(esc2, { type: 'unit', unitId: esc2.units.find(u => u.type === 'dragon').id, to: { x: 2, y: 1 }, act: { kind: 'attack', targetId: esc2.units.find(u => u.vip).id } });
  assert.equal(esc2.winner, 1);

  const gold = createGame({ id: 't', rows, gold: [100, 0], mission: { objective: { kind: 'gold', amount: 200 } } }, two, 1);
  assert.equal(gold.winner, null);
  gold.players[0].gold = 150;
  endTurn(gold); endTurn(gold); // +50 income from the castle
  assert.equal(gold.winner, 0);
});

import { freshProgress, normalize, recordBattle, need, chestOffer, pickFromChest, owns, battleXp } from '../src/progress.js';
import { CHEST_POOL } from '../src/skins.js';

test('battle XP adds up, and losses still earn a little', () => {
  const w = battleXp({ won: true, difficulty: 'hard', days: 10, lost: 0, villages: 4, firstWin: true });
  assert.equal(w.total, 100 + 50 + 30 + 20 + 20 + 50);
  assert.equal(battleXp({ won: false }).total, 25);
});

test('levelling up unlocks skins and chests, and chests give one random item', () => {
  const p = freshProgress();
  const r = recordBattle(p, { won: true, difficulty: 'normal', days: 30, lost: 2, villages: 0, firstWin: false });
  assert.equal(r.gained.levels.length, 0);
  // Enough XP for several levels at once.
  let total = 0; for (let l = 1; l < 5; l++) total += need(l);
  p.xp = 0; p.level = 1;
  const g = (await_ => await_)(null);
  const gained = recordBattle(p, { won: false }).gained; // small top-up first
  void g; void gained;
  p.xp = total - 25;
  const big = recordBattle(p, { won: false }).gained;
  assert.equal(p.level, 5);
  assert.ok(owns(p, 'bowman:shadow') && owns(p, 'footman:winter'));
  assert.equal(big.chests, 4);
  const offer = chestOffer(p, () => 0.3);
  assert.equal(offer.length, 1, 'a chest holds one random item');
  assert.ok(CHEST_POOL.includes(offer[0]) && !owns(p, offer[0]));
  assert.deepEqual(chestOffer(p, () => 0.9), offer, 'the item is fixed until the chest is opened');
  assert.equal(pickFromChest(p, 'not-offered'), false);
  assert.ok(pickFromChest(p, offer[0]));
  assert.ok(owns(p, offer[0]));
  assert.equal(p.chests, 3);
});

test('chests stop once every chest skin is owned, and bad saves are repaired', () => {
  const p = freshProgress();
  p.owned = CHEST_POOL.slice();
  recordBattle(p, { won: true, difficulty: 'hard', days: 5, lost: 0, villages: 0, firstWin: true, firstHard: true });
  assert.equal(p.chests, 0);
  const n = normalize({ level: 'x', owned: ['nope', 'bowman:autumn'], equipped: { bowman: 'dragon:bone', footman: 'footman:winter' }, offer: 5 });
  assert.equal(n.level, 1);
  assert.deepEqual(n.owned, ['bowman:autumn']);
  assert.deepEqual(n.equipped, {});
  assert.equal(n.offer, null);
});

import { backPay } from '../src/progress.js';
test('wins from before progression are paid back once', () => {
  const p = freshProgress();
  const r = backPay(p, { best: { greenford: 'normal', dragonspine: 'hard', m1: 'easy' }, missionsWon: ['m1', 'm2'], missionIds: ['m1', 'm2'] });
  assert.equal(r.wins, 4);
  assert.equal(r.xp, 150 + 200 + 125 + 150);
  assert.ok(owns(p, 'dragon:bone') && owns(p, 'title:dragonslayer') && owns(p, 'warden:night'));
  assert.ok(p.chests >= 1);
  assert.equal(backPay(p, { best: { greenford: 'hard' } }), null);
});

import { restoreLostChests, freshProgress as fresh2, pickFromChest as pick2, chestOffer as offer2 } from '../src/progress.js';
test('a picked chest reward is kept, and a lost chest is given back once', () => {
  const p = fresh2();
  p.level = 2; p.chests = 1;
  const offer = offer2(p, () => 0.5);
  assert.ok(pick2(p, offer[0]));
  assert.ok(p.owned.includes(offer[0]), 'the picked item is owned');
  assert.equal(p.chests, 0);
  assert.equal(offer.length, 1, 'one random item per chest');
  assert.equal(pick2(p, offer[0]), false, 'the same chest cannot be claimed twice');
  assert.equal(restoreLostChests(p), 0, 'nothing missing');
  // A level 2 player whose pick never saved: no chest items and no chests left.
  const lost = fresh2(); lost.level = 3;
  assert.equal(restoreLostChests(lost), 2);
  assert.ok(lost.owned.includes('banner:forest'), 'the lost Forest Green banner comes back');
  assert.equal(lost.chests, 1, 'and any other missing chest is given back');
  assert.equal(restoreLostChests(lost), 0, 'only once');
});

import { recordBattle as rb2, freshProgress as fp3, normalize as norm3 } from '../src/progress.js';
import { ITEM_BY_ID as IB, howToUnlock as how3 } from '../src/skins.js';
test('battle feats unlock the new cosmetics', () => {
  const p = fp3();
  const win = { won: true, difficulty: 'normal', days: 20, lost: 1, villages: 0, mapId: 'greenford', mapIds: ['greenford', 'twinlakes'], missionIds: ['m1'] };
  rb2(p, { ...win, raised: 24, kingLow: true });
  assert.ok(p.owned.includes('crest:phoenix'));
  assert.ok(!p.owned.includes('crest:skull'));
  rb2(p, { ...win, raised: 1, snow: true, days: 7, mapId: 'twinlakes' });
  for (const id of ['crest:skull', 'bowman:snow', 'title:swift', 'title:marches']) assert.ok(p.owned.includes(id), id);
  rb2(p, { ...win, difficulty: 'hard', lost: 0, isMission: true, mapId: 'm1', trebKills: 20 });
  for (const id of ['title:unyielding', 'dragon:void', 'trebuchet:blackwood', 'title:siege']) assert.ok(p.owned.includes(id), id);
  // Stats survive a save and reload, and every new item says how to get it.
  assert.equal(norm3(JSON.parse(JSON.stringify(p))).stats.raised, 25);
  for (const id of Object.keys(IB)) if (!IB[id].starter && !id.endsWith(':classic')) assert.ok(how3(id), `no unlock text for ${id}`);
});

test('every computer ruler recruits early on every map (King steps off his castle)', () => {
  for (const map of MAPS) {
    const players = Array.from({ length: map.players }, (_, i) => ({ name: `P${i}`, ai: i !== 0, difficulty: 'normal' }));
    const s = createGame(map, players, 1);
    const rec = Array(map.players).fill(0);
    let steps = 0;
    while (s.winner === null && s.turn <= 5 && ++steps < 5000) {
      if (!s.players[s.current].ai) { applyAction(s, { type: 'end' }); continue; }
      const a = nextAiAction(s);
      if (a.type === 'recruit') rec[s.current]++;
      applyAction(s, a);
    }
    for (let p = 1; p < map.players; p++) assert.ok(rec[p] > 0, `${map.id}: computer ${p} never recruited`);
  }
});

test('Legendary computers are richer than Hard and recruit veterans', () => {
  const greenford = MAPS.find(m => m.id === 'greenford');
  const hard = createGame(greenford, [{ name: 'A' }, { name: 'B', ai: true, difficulty: 'hard' }], 1);
  const legend = createGame(greenford, [{ name: 'A' }, { name: 'B', ai: true, difficulty: 'legendary' }], 1);
  assert.ok(legend.players[1].gold > hard.players[1].gold);
  // Play to the computer's turn and let it act: every unit it recruits starts a rank up.
  let n = 0;
  while (legend.turn < 4 && n++ < 2000) applyAction(legend, legend.current === 0 ? { type: 'end' } : nextAiAction(legend));
  const recruits = legend.units.filter(u => u.player === 1 && u.type !== 'warden');
  assert.ok(recruits.length > 0, 'the computer recruited');
  assert.ok(recruits.every(u => u.level >= 1), 'recruits are veterans');
  assert.ok(legend.units.filter(u => u.player === 0).every(u => u.level === 0), 'the human gets no boost');
});

test('Legendary wins count as Hard and unlock Legendary-only looks', () => {
  const p = freshProgress();
  const base = { won: true, difficulty: 'legendary', days: 20, lost: 1, villages: 0, mapId: 'greenford' };
  assert.equal(battleXp(base).lines[1][0], 'Legendary difficulty (×2)');
  recordBattle(p, { ...base, firstHard: true, firstLegendary: true });
  assert.equal(p.hardWins, 1);
  assert.equal(p.legendaryWins, 1);
  assert.ok(p.owned.includes('title:legend'));
  assert.ok(!p.owned.includes('warden:legend'));
  recordBattle(p, base); recordBattle(p, base);
  assert.ok(p.owned.includes('warden:legend'));
  recordBattle(p, base); recordBattle(p, base);
  assert.ok(p.owned.includes('banner:legend'));
  assert.ok(p.owned.includes('warden:iron'), 'Hard feats count Legendary wins');
});
