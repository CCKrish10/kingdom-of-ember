// Static game data: terrain, movement costs and unit types.

export const TERRAIN = {
  plain:    { name: 'Grassland', def: 0 },
  road:     { name: 'Road', def: 0 },
  forest:   { name: 'Forest', def: 2 },
  hill:     { name: 'Hills', def: 2 },
  mountain: { name: 'Mountain', def: 3 },
  water:    { name: 'River', def: 0 },
  bridge:   { name: 'Bridge', def: 0 },
  village:  { name: 'Village', def: 1, income: 30, heal: 20, capturable: true },
  castle:   { name: 'Castle', def: 3, income: 50, heal: 20, capturable: true, recruit: true },
};

// Movement cost per terrain for each movement class. A missing entry means impassable.
export const MOVE_COST = {
  foot:  { plain: 1, road: 1, bridge: 1, village: 1, castle: 1, forest: 2, hill: 2, mountain: 3 },
  horse: { plain: 1, road: 1, bridge: 1, village: 1, castle: 1, forest: 3, hill: 3 },
  heavy: { plain: 1, road: 1, bridge: 1, village: 1, castle: 1, forest: 2, hill: 2 },
};

export const UNITS = {
  warden: {
    name: 'Warden', blurb: 'Your commander. The only unit that can claim castles. Can be re-hired if lost, at a higher price.',
    atk: [55, 65], def: 12, move: 4, range: [1, 1], cost: 400, moveClass: 'foot',
    captures: ['village', 'castle'], commander: true,
  },
  footman: {
    name: 'Footman', blurb: 'Cheap infantry that can claim villages.',
    atk: [48, 55], def: 5, move: 4, range: [1, 1], cost: 150, moveClass: 'foot', captures: ['village'],
  },
  bowman: {
    name: 'Bowman', blurb: 'Shoots from 1 to 2 tiles away, and can move and shoot in the same turn.',
    atk: [48, 55], def: 4, move: 4, range: [1, 2], cost: 250, moveClass: 'foot',
  },
  pikeman: {
    name: 'Pikeman', blurb: 'Sturdy spear wall. Deals heavy extra damage to Outriders.',
    atk: [46, 52], def: 10, move: 4, range: [1, 1], cost: 300, moveClass: 'foot', bonus: { outrider: 25 },
  },
  outrider: {
    name: 'Outrider', blurb: 'Fast mounted raider. Slowed by forests and hills, cannot cross mountains.',
    atk: [55, 62], def: 8, move: 6, range: [1, 1], cost: 350, moveClass: 'horse',
  },
  mender: {
    name: 'Mender', blurb: 'Heals an adjacent ally for 25 HP, or strikes with light magic from 1 to 2 tiles.',
    atk: [38, 45], def: 4, move: 4, range: [1, 2], cost: 300, moveClass: 'foot', heals: 25,
  },
  bulwark: {
    name: 'Bulwark', blurb: 'A slow stone guardian with very high defence.',
    atk: [55, 62], def: 18, move: 3, range: [1, 1], cost: 550, moveClass: 'heavy',
  },
  trebuchet: {
    name: 'Trebuchet', blurb: 'Siege engine with range 2 to 3. Cannot attack on a turn it moved.',
    atk: [72, 82], def: 4, move: 3, range: [2, 3], cost: 650, moveClass: 'heavy', noMoveAttack: true,
  },
};

export const RECRUITABLE = ['footman', 'bowman', 'pikeman', 'outrider', 'mender', 'bulwark', 'trebuchet'];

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
