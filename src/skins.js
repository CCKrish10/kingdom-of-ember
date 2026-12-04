// Unit skins: looks only. A skin swaps colour keys in a unit's pixel grid (see unit-art.js);
// the team colour keys T and U are never swapped, so sides always stay easy to tell apart.
// Skins never change stats.

export const SKINS = {
  warden: [
    { id: 'warden:classic', name: 'Classic', map: {} },
    { id: 'warden:grey', name: 'Greybeard', map: { h: 'g' }, starter: true },
    { id: 'warden:ember', name: 'Ember King', map: { r: 'o', h: 'o' } },
    { id: 'warden:night', name: 'Night King', map: { r: 'p', h: 'H', y: 'm' } },
  ],
  footman: [
    { id: 'footman:classic', name: 'Classic', map: {} },
    { id: 'footman:winter', name: 'Winter Guard', map: { m: 'w', H: 'g', b: 'w' } },
    { id: 'footman:gilded', name: 'Gilded', map: { m: 'y' } },
  ],
  bowman: [
    { id: 'bowman:classic', name: 'Classic', map: {} },
    { id: 'bowman:shadow', name: 'Shadow Ranger', map: { L: 'N', b: 'N' } },
    { id: 'bowman:autumn', name: 'Autumn', map: { L: 'o' } },
  ],
  pikeman: [
    { id: 'pikeman:classic', name: 'Classic', map: {} },
    { id: 'pikeman:gilded', name: 'Gilded', map: { m: 'y' } },
    { id: 'pikeman:rusted', name: 'Rusted', map: { m: 'R' } },
  ],
  outrider: [
    { id: 'outrider:classic', name: 'Classic', map: {} },
    { id: 'outrider:black', name: 'Black Steed', map: { n: 'N', N: 'k' } },
  ],
  mender: [
    { id: 'mender:classic', name: 'Classic', map: {} },
    { id: 'mender:frost', name: 'Frost Mage', map: { g: 'w', y: 'c', b: 'w' } },
  ],
  bulwark: [
    { id: 'bulwark:classic', name: 'Classic', map: {} },
    { id: 'bulwark:moss', name: 'Overgrown', map: { G: 'M' } },
    { id: 'bulwark:frost', name: 'Frost', map: { G: 'w', M: 'c' } },
  ],
  trebuchet: [
    { id: 'trebuchet:classic', name: 'Classic', map: {} },
    { id: 'trebuchet:bone', name: 'Dragonbone', map: { b: 'B' } },
  ],
  dragon: [
    { id: 'dragon:classic', name: 'Classic', map: {} },
    { id: 'dragon:bone', name: 'Bone Dragon', map: { T: 'B', y: 'g' } },
    { id: 'dragon:ember', name: 'Ember Drake', map: { y: 'o' } },
  ],
};

// Crests: a small emblem on your ruler's shield badge. Grids are 7 pixels wide.
export const CRESTS = [
  { id: 'crest:flame', name: 'Flame', starter: true, rows: ['...#...', '..##...', '..###.#', '.######', '#######', '##.#.##', '.#####.'] },
  { id: 'crest:tower', name: 'Tower', rows: ['#.#.#.#', '#######', '.#####.', '.##.##.', '.#####.', '.##.##.', '#######'] },
  { id: 'crest:dragon', name: 'Dragon', rows: ['#.....#', '##...##', '.#####.', '..###..', '.#####.', '##.#.##', '...#...'] },
  { id: 'crest:crown', name: 'Crown', rows: ['.......', '#..#..#', '##.#.##', '#######', '#.#.#.#', '#######', '.......'] },
  { id: 'crest:sword', name: 'Sword', rows: ['...#...', '...#...', '...#...', '...#...', '#######', '...#...', '..###..'] },
  { id: 'crest:wolf', name: 'Wolf', rows: ['#.....#', '##...##', '#######', '#.###.#', '#######', '.##.##.', '..###..'] },
  { id: 'crest:oak', name: 'Oak', rows: ['..###..', '.#####.', '#######', '#######', '.#####.', '...#...', '..###..'] },
  { id: 'crest:star', name: 'Star', rows: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '#.....#'] },
];

// Banner colours: the field behind your crest. They never replace your team colour in battle.
export const BANNERS = [
  // The default: every crest in its own colours (see CREST_COLOURS).
  { id: 'banner:crest', name: 'Crest Colours', starter: true, auto: true },
  { id: 'banner:ember', name: 'Ember Red', starter: true, field: '#b8321c', dark: '#6e1a0c', ink: '#ffd84a' },
  { id: 'banner:royal', name: 'Royal Purple', field: '#5a2a8a', dark: '#2e1250', ink: '#ffd84a' },
  { id: 'banner:gold', name: 'Gold Leaf', field: '#d89a1e', dark: '#7a5206', ink: '#ffffff' },
  { id: 'banner:forest', name: 'Forest Green', field: '#2e7a32', dark: '#123e16', ink: '#fff3a0' },
  { id: 'banner:frost', name: 'Frost Blue', field: '#3a8ab8', dark: '#164a6e', ink: '#ffffff' },
  { id: 'banner:midnight', name: 'Midnight', field: '#1e2440', dark: '#0a0c1a', ink: '#c8d2ff' },
  { id: 'banner:ash', name: 'Ash Grey', field: '#6a6660', dark: '#34322e', ink: '#ff8a20' },
];

// Titles: shown under your level on the title screen and on the victory screen.
export const TITLES = [
  { id: 'title:recruit', name: 'Recruit', starter: true },
  { id: 'title:squire', name: 'Squire' },
  { id: 'title:tactician', name: 'Tactician' },
  { id: 'title:lord', name: 'Lord of Ember' },
  { id: 'title:ashenbane', name: 'Bane of the Ashen Host' },
  { id: 'title:dragonslayer', name: 'Dragonslayer' },
  { id: 'title:bridgebreaker', name: 'Bridge-Breaker' },
  { id: 'title:bold', name: 'the Bold' },
  { id: 'title:ironhand', name: 'Ironhand' },
  { id: 'title:stormcaller', name: 'Stormcaller' },
];

const kindOf = id => id.split(':')[0];
export const ITEM_BY_ID = Object.fromEntries([
  ...Object.values(SKINS).flat().map(s => [s.id, { ...s, kind: 'skin' }]),
  ...CRESTS.map(c => [c.id, { ...c, kind: 'crest' }]),
  ...BANNERS.map(b => [b.id, { ...b, kind: 'banner' }]),
  ...TITLES.map(t => [t.id, { ...t, kind: 'title' }]),
]);
export const SKIN_BY_ID = ITEM_BY_ID;
/** The equip slot an item goes in: a unit type for skins, else 'crest', 'banner' or 'title'. */
export const slotOf = id => kindOf(id);
export const isDefault = id => id.endsWith(':classic') || !!ITEM_BY_ID[id]?.starter;
export const DEFAULTS = { crest: 'crest:flame', banner: 'banner:crest', title: 'title:recruit' };

/** Each crest's own colours, used with the default "Crest Colours" banner. */
export const CREST_COLOURS = {
  'crest:flame': 'banner:ember', 'crest:tower': 'banner:royal', 'crest:dragon': 'banner:ember',
  'crest:crown': 'banner:gold', 'crest:sword': 'banner:midnight', 'crest:wolf': 'banner:midnight',
  'crest:oak': 'banner:forest', 'crest:star': 'banner:midnight',
};
/** The colours a crest is actually drawn in with a given banner. */
export function bannerColours(crestId, bannerId) {
  const ban = ITEM_BY_ID[bannerId] || ITEM_BY_ID[DEFAULTS.banner];
  return ban.auto ? ITEM_BY_ID[CREST_COLOURS[crestId] || 'banner:ember'] : ban;
}

/** What each ruler level unlocks. */
export const LEVEL_UNLOCKS = {
  2: ['title:squire'], 3: ['bowman:shadow'], 4: ['crest:tower'], 5: ['footman:winter'], 6: ['banner:royal'],
  7: ['title:tactician'], 8: ['warden:ember'], 9: ['crest:dragon'], 10: ['bulwark:frost'], 11: ['banner:gold'],
  12: ['dragon:ember'], 15: ['title:lord'],
};

/** Unlocked by achievements; the text is shown on locked items. */
export const ACHIEVEMENTS = {
  'warden:night': 'Win all 8 campaign missions',
  'title:ashenbane': 'Win all 8 campaign missions',
  'dragon:bone': "Win Dragon's Spine on Hard",
  'title:dragonslayer': "Win Dragon's Spine on Hard",
  'pikeman:rusted': 'Win Highland Pass on Hard',
  'title:bridgebreaker': 'Win Twin Lakes on Hard',
  'footman:gilded': 'Win 10 battles on Hard',
};

/** Everything that can only come from reward chests. */
export const CHEST_POOL = [
  'pikeman:gilded', 'bulwark:moss', 'bowman:autumn', 'outrider:black', 'mender:frost', 'trebuchet:bone',
  'crest:crown', 'crest:sword', 'crest:wolf', 'crest:oak', 'crest:star',
  'banner:forest', 'banner:frost', 'banner:midnight', 'banner:ash',
  'title:bold', 'title:ironhand', 'title:stormcaller',
];

/** How an item is unlocked, in words. */
export function howToUnlock(id) {
  const lvl = Object.entries(LEVEL_UNLOCKS).find(([, ids]) => ids.includes(id));
  if (lvl) return `Reach level ${lvl[0]}`;
  if (ACHIEVEMENTS[id]) return ACHIEVEMENTS[id];
  if (CHEST_POOL.includes(id)) return 'Found in reward chests';
  return '';
}

/** Applies a skin's colour swaps to a unit grid (array of strings). */
export function skinGrid(rows, id) {
  const map = ITEM_BY_ID[id]?.map;
  if (!map || !Object.keys(map).length) return rows;
  return rows.map(r => [...r].map(c => map[c] || c).join(''));
}

export const SHIELD = [
  '.##############.', '.#FFFFFFFFFFFF#.', '.#FFFFFFFFFFFF#.', '.#FFFFFFFFFFFF#.', '.#FFFFFFFFFFFF#.',
  '.#FFFFFFFFFFFF#.', '.#FFFFFFFFFFFF#.', '.#FFFFFFFFFFFF#.', '.#FFFFFFFFFFFF#.', '.#FFFFFFFFFFFD#.',
  '..#FFFFFFFFFD#..', '..#FFFFFFFFDD#..', '...#FFFFFFDD#...', '....#FFFFDD#....', '.....##DD##.....', '.......##.......',
];

/** Draws a 16x16 shield badge: banner colour field with the crest on it. */
export function drawCrest(g, crestId, bannerId, x = 0, y = 0) {
  const crest = ITEM_BY_ID[crestId] || ITEM_BY_ID[DEFAULTS.crest];
  const ban = bannerColours(crest.id, bannerId);
  const col = { '#': '#1c1222', F: ban.field, D: ban.dark };
  SHIELD.forEach((row, j) => [...row].forEach((ch, i) => { if (col[ch]) { g.fillStyle = col[ch]; g.fillRect(x + i, y + j, 1, 1); } }));
  g.fillStyle = ban.ink;
  crest.rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') g.fillRect(x + 4 + i, y + 3 + j, 1, 1); }));
}
