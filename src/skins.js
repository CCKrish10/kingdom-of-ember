// Unit skins: looks only. A skin swaps colour keys in a unit's pixel grid (see unit-art.js);
// the team colour key T is never swapped, so sides always stay easy to tell apart (only the
// fiery and dark skins swap the light trim U; Void Wing and Night King use X, a near-black team colour).
// Skins never change stats.

export const SKINS = {
  warden: [
    { id: 'warden:classic', name: 'Classic', map: {} },
    { id: 'warden:grey', name: 'Greybeard', map: { h: 'g' }, starter: true },
    { id: 'warden:ember', name: 'Ember King', map: { r: 'F', h: 'o', y: 'o', b: 'o', U: 'F' } },
    { id: 'warden:night', name: 'Night King', map: { T: 'X', r: 'K', h: 'K', y: 'D', U: 'K' } },
    { id: 'warden:sun', name: 'Sun King', map: { r: 'o', h: 'y' } },
    { id: 'warden:iron', name: 'Iron King', map: { y: 'm', h: 'H', r: 'D', b: 'm', U: 'm' } },
    { id: 'warden:legend', name: 'Legend King', map: { y: 'F', h: 'g', r: 'V', b: 'K', U: 'F' } },
  ],
  footman: [
    { id: 'footman:classic', name: 'Classic', map: {} },
    { id: 'footman:winter', name: 'Winter Guard', map: { m: 'w', H: 'g', b: 'w' } },
    { id: 'footman:gilded', name: 'Gilded', map: { m: 'y' } },
    { id: 'footman:bronze', name: 'Bronze Guard', map: { m: 'Z' } },
    { id: 'footman:shadow', name: 'Shadow Guard', map: { m: 'D', y: 'm' } },
  ],
  bowman: [
    { id: 'bowman:classic', name: 'Classic', map: {} },
    { id: 'bowman:shadow', name: 'Shadow Ranger', map: { L: 'N', b: 'N' } },
    { id: 'bowman:autumn', name: 'Autumn', map: { L: 'o' } },
    { id: 'bowman:crimson', name: 'Crimson Hood', map: { L: 'r' } },
    { id: 'bowman:snow', name: 'Snow Hunter', map: { L: 'w', b: 'g' } },
  ],
  pikeman: [
    { id: 'pikeman:classic', name: 'Classic', map: {} },
    { id: 'pikeman:gilded', name: 'Gilded', map: { m: 'y' } },
    { id: 'pikeman:rusted', name: 'Rusted', map: { m: 'R' } },
    { id: 'pikeman:obsidian', name: 'Obsidian', map: { m: 'D' } },
  ],
  outrider: [
    { id: 'outrider:classic', name: 'Classic', map: {} },
    { id: 'outrider:black', name: 'Black Steed', map: { n: 'N', N: 'k' } },
    { id: 'outrider:grey', name: 'Grey Steed', map: { n: 'g', N: 'G' } },
  ],
  mender: [
    { id: 'mender:classic', name: 'Classic', map: {} },
    { id: 'mender:frost', name: 'Frost Mage', map: { g: 'w', y: 'c', b: 'w' } },
    { id: 'mender:fire', name: 'Fire Mage', map: { c: 'o' } },
  ],
  bulwark: [
    { id: 'bulwark:classic', name: 'Classic', map: {} },
    { id: 'bulwark:moss', name: 'Overgrown', map: { G: 'M' } },
    { id: 'bulwark:frost', name: 'Frost', map: { G: 'w', M: 'c' } },
    { id: 'bulwark:sand', name: 'Sandstone', map: { G: 'S', M: 'y' } },
  ],
  trebuchet: [
    { id: 'trebuchet:classic', name: 'Classic', map: {} },
    { id: 'trebuchet:bone', name: 'Dragonbone', map: { b: 'B' } },
    { id: 'trebuchet:blackwood', name: 'Blackwood', map: { b: 'N', m: 'y' } },
  ],
  dragon: [
    { id: 'dragon:classic', name: 'Classic', map: {} },
    { id: 'dragon:bone', name: 'Bone Dragon', map: { T: 'B', y: 'g' } },
    { id: 'dragon:ember', name: 'Ember Drake', map: { y: 'o', m: 'o', U: 'F', W: 'y' } },
    { id: 'dragon:void', name: 'Void Wing', map: { T: 'X', y: 'K', U: 'K', m: 'V', W: 'p' } },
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
  { id: 'crest:moon', name: 'Moon', rows: ['..###..', '.##....', '##.....', '##.....', '##.....', '.##....', '..###..'] },
  { id: 'crest:axe', name: 'Axe', rows: ['##.#.##', '###.###', '#######', '###.###', '##.#.##', '...#...', '...#...'] },
  { id: 'crest:skull', name: 'Skull', rows: ['.#####.', '#######', '#..#..#', '#######', '.##.##.', '.#####.', '.#.#.#.'] },
  { id: 'crest:phoenix', name: 'Phoenix', rows: ['#..#..#', '##.#.##', '.#####.', '..###..', '.#####.', '#..#..#', '..#.#..'] },
  { id: 'crest:serpent', name: 'Serpent', rows: ['..###..', '.#...#.', '.#.....', '..###..', '.....#.', '.#...#.', '..###..'] },
  { id: 'crest:stag', name: 'Stag', rows: ['#.#.#.#', '#.#.#.#', '.##.##.', '..###..', '..###..', '..#.#..', '..#.#..'] },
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
  { id: 'banner:crimson', name: 'Crimson Night', field: '#7a1222', dark: '#3e0610', ink: '#ffd0a0' },
  { id: 'banner:teal', name: 'Sea Teal', field: '#1f7a7a', dark: '#0c3e40', ink: '#e8fff4' },
  { id: 'banner:sunset', name: 'Sunset', field: '#d8641e', dark: '#7a2a06', ink: '#fff3a0' },
  { id: 'banner:ivory', name: 'Ivory', field: '#e8dcc0', dark: '#a8946a', ink: '#5a2a12' },
  { id: 'banner:rose', name: 'Rose', field: '#b8426a', dark: '#5e1a34', ink: '#ffe6f0' },
  { id: 'banner:legend', name: 'Legend Flame', field: '#1a0c24', dark: '#08040e', ink: '#ff9a1a' },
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
  { id: 'title:unyielding', name: 'the Unyielding' },
  { id: 'title:warlord', name: 'Warlord' },
  { id: 'title:keeper', name: 'Keeper of the Flame' },
  { id: 'title:shieldbearer', name: 'Shieldbearer' },
  { id: 'title:kingmaker', name: 'Kingmaker' },
  { id: 'title:siege', name: 'Siege Master' },
  { id: 'title:emberknight', name: 'Ember Knight' },
  { id: 'title:swift', name: 'the Swift' },
  { id: 'title:marches', name: 'Lord of the Marches' },
  { id: 'title:wanderer', name: 'Wanderer' },
  { id: 'title:legend', name: 'the Legendary' },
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
  'crest:moon': 'banner:midnight', 'crest:axe': 'banner:ash', 'crest:skull': 'banner:crimson',
  'crest:phoenix': 'banner:sunset', 'crest:serpent': 'banner:teal', 'crest:stag': 'banner:forest',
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
  12: ['dragon:ember'], 14: ['pikeman:obsidian'], 15: ['title:lord'], 16: ['warden:sun'], 18: ['banner:crimson'],
  20: ['crest:moon', 'title:warlord'], 25: ['title:keeper'],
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
  'warden:iron': 'Win 5 battles on Hard',
  'bowman:snow': 'Win a battle in snow',
  'trebuchet:blackwood': 'Destroy 20 units with Trebuchets',
  'title:siege': 'Destroy 20 units with Trebuchets',
  'dragon:void': 'Win all 8 missions on Hard',
  'crest:skull': 'Raise 25 Skeletons',
  'crest:phoenix': 'Win a battle after your King drops below 20 HP',
  'banner:ivory': 'Win 25 battles',
  'title:unyielding': 'Win on Hard without losing a unit',
  'title:shieldbearer': 'Block 50 attacks with Golem shields',
  'title:kingmaker': 'Win 50 battles',
  'title:swift': 'Win a battle by day 8',
  'title:marches': 'Win on every skirmish map',
  'title:legend': 'Win a battle on Legendary',
  'warden:legend': 'Win 3 battles on Legendary',
  'banner:legend': 'Win 5 battles on Legendary',
};

/** Everything that can only come from reward chests. */
export const CHEST_POOL = [
  'pikeman:gilded', 'bulwark:moss', 'bowman:autumn', 'outrider:black', 'mender:frost', 'trebuchet:bone',
  'crest:crown', 'crest:sword', 'crest:wolf', 'crest:oak', 'crest:star',
  'banner:forest', 'banner:frost', 'banner:midnight', 'banner:ash',
  'title:bold', 'title:ironhand', 'title:stormcaller',
  'footman:bronze', 'footman:shadow', 'bowman:crimson', 'outrider:grey', 'mender:fire', 'bulwark:sand',
  'crest:axe', 'crest:serpent', 'crest:stag', 'banner:teal', 'banner:sunset', 'banner:rose',
  'title:emberknight', 'title:wanderer',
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
