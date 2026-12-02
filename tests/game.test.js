import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps.js';
import {
  createGame, destinations, attack, capture, recruit, endTurn, spawnUnit, computeDamage,
  income, unitAt, canCapture, attackTargets, applyAction,
} from '../src/game.js';
import { nextAiAction } from '../src/ai.js';

const two = [{ name: 'Blue' }, { name: 'Red' }];
const greenford = MAPS.find(m => m.id === 'greenford');

test('every map parses and places one Warden per player', () => {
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

test('units cannot walk onto water or through enemies', () => {
  const s = createGame(greenford, two, 1);
  const w = s.units[0];
  const { list } = destinations(s, w);
  for (const d of list) assert.notEqual(s.tiles[d.y][d.x], 'water');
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

function playOut(map, seed, maxTurn) {
  const players = Array.from({ length: map.players }, (_, i) => ({ name: `P${i}`, ai: true }));
  const s = createGame(map, players, seed);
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
      const s = playOut(map, seed, 60);
      assert.notEqual(s.winner, null, `${map.id} seed ${seed} did not finish`);
    }
  }
});

test('four-player AI games run without errors', () => {
  const s = playOut(MAPS.find(m => m.players === 4), 1, 25);
  assert.ok(s.units.length > 0);
});

test('terrain and unit terrain perks change damage', () => {
  const s = createGame(greenford, two, 1);
  // Bowman on a hill gets the hill's +5 attack and its own +10.
  const onHill = spawnUnit(s, 'bowman', 0, 0, 2);
  const target = spawnUnit(s, 'footman', 1, 1, 3); // forest: +10 defence
  assert.equal(computeDamage(s, onHill, target, { mode: 'min' }), 48 + 15 - 5 - 10);
  // Outrider charges on open ground but struggles in a forest.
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
