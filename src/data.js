// Static game data: terrain, movement costs and unit types.

// atk and def are flat bonuses added to attack power and armour for any unit standing on the tile.
export const TERRAIN = {
  plain:    { name: 'Grassland', atk: 0, def: 0 },
  road:     { name: 'Road', atk: 0, def: 0 },
  forest:   { name: 'Forest', atk: 0, def: 10 },
  hill:     { name: 'Hills', atk: 5, def: 10 },
  mountain: { name: 'Mountain', atk: 10, def: 15 },
  water:    { name: 'River', atk: 0, def: 0 },
  bridge:   { name: 'Bridge', atk: 0, def: -5 },
  village:  { name: 'Village', atk: 0, def: 5, income: 30, heal: 20, capturable: true },
  castle:   { name: 'Castle', atk: 5, def: 15, income: 50, heal: 20, capturable: true, recruit: true },
};

// Movement cost per terrain for each movement class. A missing entry means impassable.
export const MOVE_COST = {
  foot:  { plain: 1, road: 1, bridge: 1, village: 1, castle: 1, forest: 2, hill: 2, mountain: 3 },
  horse: { plain: 1, road: 1, bridge: 1, village: 1, castle: 1, forest: 3, hill: 3 },
  heavy: { plain: 1, road: 1, bridge: 1, village: 1, castle: 1, forest: 2, hill: 2 },
  flying: { plain: 1, road: 1, bridge: 1, village: 1, castle: 1, forest: 1, hill: 1, mountain: 1, water: 1 },
};

export const UNITS = {
  warden: {
    name: 'Warden', blurb: 'Your commander. The only unit that can claim castles. Fights hardest from a castle. Can be re-hired if lost, at a higher price.',
    atk: [55, 65], def: 12, move: 4, range: [1, 1], cost: 400, moveClass: 'foot',
    captures: ['village', 'castle'], commander: true,
    terrain: { castle: { atk: 10, def: 5 } },
  },
  footman: {
    name: 'Footman', blurb: 'Cheap infantry that can claim villages. Tough when defending a village.',
    atk: [48, 55], def: 5, move: 4, range: [1, 1], cost: 150, moveClass: 'foot', captures: ['village'],
    terrain: { village: { def: 10 }, road: { atk: 5 } },
  },
  bowman: {
    name: 'Bowman', blurb: 'Shoots from 1 to 2 tiles away and can move and shoot. Deadly from hills and against Dragons, exposed on open grass.',
    atk: [48, 55], def: 4, move: 4, range: [1, 2], cost: 250, moveClass: 'foot',
    terrain: { hill: { atk: 10 }, mountain: { atk: 5 }, forest: { def: 5 }, plain: { def: -5 } }, bonus: { dragon: 25 },
  },
  pikeman: {
    name: 'Pikeman', blurb: 'Sturdy spear wall that deals heavy extra damage to Outriders. Holds bridges and roads well.',
    atk: [46, 52], def: 10, move: 4, range: [1, 1], cost: 300, moveClass: 'foot', bonus: { outrider: 25 },
    terrain: { bridge: { def: 15 }, forest: { def: 5 }, road: { def: 5 } },
  },
  outrider: {
    name: 'Outrider', blurb: 'Fast mounted raider that charges hard on open ground. Weak in forests, slowed by hills, cannot cross mountains.',
    atk: [55, 62], def: 8, move: 6, range: [1, 1], cost: 350, moveClass: 'horse',
    terrain: { plain: { atk: 10 }, road: { atk: 10 }, forest: { atk: -10, def: -5 }, hill: { atk: -5 } },
  },
  mender: {
    name: 'Mender', blurb: 'Heals an adjacent ally for 25 HP, or strikes with light magic from 1 to 2 tiles.',
    atk: [38, 45], def: 4, move: 4, range: [1, 2], cost: 300, moveClass: 'foot', heals: 25,
    terrain: { village: { def: 5 }, castle: { def: 5 } },
  },
  bulwark: {
    name: 'Bulwark', blurb: 'A slow stone guardian with very high defence. Best guarding castles and bridges, clumsy in forests.',
    atk: [55, 62], def: 18, move: 3, range: [1, 1], cost: 550, moveClass: 'heavy',
    terrain: { castle: { def: 10 }, bridge: { def: 10 }, forest: { def: -5 } },
  },
  trebuchet: {
    name: 'Trebuchet', blurb: 'Siege engine with range 2 to 3. Cannot attack on a turn it moved. Strongest firing from high ground, useless in forests.',
    atk: [72, 82], def: 4, move: 3, range: [2, 3], cost: 650, moveClass: 'heavy', noMoveAttack: true,
    terrain: { hill: { atk: 10 }, mountain: { atk: 10 }, forest: { atk: -15 } },
  },
  dragon: {
    name: 'Dragon', blurb: 'Flies over rivers and mountains with no movement penalty. Gets no terrain bonuses, and Bowmen hit it hard.',
    atk: [66, 76], def: 14, move: 6, range: [1, 1], cost: 900, moveClass: 'flying', flying: true,
  },
};

export const RECRUITABLE = ['footman', 'bowman', 'pikeman', 'outrider', 'mender', 'bulwark', 'trebuchet', 'dragon'];

export const PLAYER_COLORS = [
  { name: 'Azure', main: '#2f6fdb', light: '#8db4f5', dark: '#173a7a' },
  { name: 'Crimson', main: '#d23c3c', light: '#f19a9a', dark: '#6e1616' },
  { name: 'Verdant', main: '#2e9e55', light: '#8fd9a8', dark: '#15502a' },
  { name: 'Amber', main: '#d99a1e', light: '#f3cf82', dark: '#6d4a06' },
];

export const MAX_HP = 100;
export const XP_PER_LEVEL = 100;
export const MAX_LEVEL = 3;
export const WARDEN_REHIRE_STEP = 150;

/** Total attack and defence bonus a unit type gets from standing on a terrain. */
export function terrainBonus(type, terrain) {
  if (UNITS[type].flying) return { atk: 0, def: 0 };
  const t = TERRAIN[terrain];
  const u = UNITS[type].terrain?.[terrain] || {};
  return { atk: (t.atk || 0) + (u.atk || 0), def: (t.def || 0) + (u.def || 0) };
}

const signed = n => (n >= 0 ? `+${n}` : `${n}`);

/** Short human-readable list of a unit type's terrain strengths and weaknesses. */
export function perkText(type) {
  const u = UNITS[type];
  if (u.flying) return 'Flies: ignores terrain costs and bonuses';
  const parts = Object.entries(u.terrain || {}).map(([t, b]) =>
    `${TERRAIN[t].name}${b.atk ? ` ATK${signed(b.atk)}` : ''}${b.def ? ` DEF${signed(b.def)}` : ''}`);
  return parts.length ? parts.join(', ') : 'No special terrain perks';
}
export { signed };
