// Map legend:
//   .  grassland     =  road       f  forest     h  hills
//   m  mountain      ~  river      b  bridge
//   v  neutral village              c  neutral castle
//   1-4  castle owned by player N (their King starts here)
//   A-D  village owned by player 1-4

const SWAP_2P = { '1': '2', '2': '1', A: 'B', B: 'A' };
export const LEGEND = {
  '.': 'Grassland', '=': 'Road', f: 'Forest', h: 'Hills', m: 'Mountain', '~': 'River', b: 'Bridge',
  v: 'Village', c: 'Castle',
};

// Builds a fair two-player map: the bottom half is the top half rotated 180 degrees.
function rotated(top) {
  const bottom = top.slice().reverse().map(row =>
    row.split('').reverse().map(ch => SWAP_2P[ch] || ch).join(''));
  return top.concat(bottom);
}

export const MAPS = [
  {
    id: 'greenford',
    name: 'Greenford Crossing',
    blurb: 'Two realms split by a river with three crossings. A good first battle.',
    players: 2,
    startGold: 300,
    rows: rotated([
      'mmh.v..f...h..v.',
      'm1=.....f......f',
      'hA=..f..v..h....',
      '.f==....f..c...h',
      '...=====...f....',
      '~~~b~~~bb~~~b~~~',
    ]),
  },
  {
    id: 'highland',
    name: 'Highland Pass',
    blurb: 'A mountain ridge splits the land. Hold the pass or go around through the forests.',
    players: 2,
    startGold: 300,
    rows: rotated([
      '1=..v.hmm.f..v',
      'A=..f.hm...f..',
      '.==...h..v....',
      'f.=.v....hh.f.',
      '..===...f..c..',
      'h...====..f...',
      'mmh.f..=..hmmm',
    ]),
  },
  {
    id: 'fourfold',
    name: 'Fourfold Vale',
    blurb: 'Four realms around a central keep. Every ruler for themselves.',
    players: 4,
    startGold: 300,
    rows: [
      '1A..f..h..v..f..B2',
      'A=.....f.....f...B',
      '.=..v.......v...=.',
      '.==.....hh.....==.',
      'f..==..f..f..==..f',
      '..h..==.......h...',
      'v.....=..v.......v',
      '..f.....=c=....f..',
      'h......=...=.....h',
      '..f....=...=...f..',
      'v.....=..v.......v',
      '..h..==.......h...',
      'f..==..f..f..==..f',
      '.==.....hh.....==.',
      '.=..v.......v...=.',
      'D=.....f.....f...C',
      '4D..f..h..v..f..C3',
    ],
  },
  {
    id: 'twinlakes',
    name: 'Twin Lakes',
    blurb: 'Two lakes guard the middle. Bridges and the open flanks decide the war.',
    players: 2,
    startGold: 300,
    rows: rotated([
      '1=...f..v...hh..',
      'A.=......~~~.==v',
      '..=..v..~~~~~b~~',
      'f.====..~~~..=..',
      '..h..=====b===..',
      'v....f....~c....',
    ]),
  },
  {
    id: 'dragonspine',
    name: "Dragon's Spine",
    blurb: 'A long chain of peaks. Only flyers and patient infantry cross the high ground.',
    players: 2,
    startGold: 350,
    rows: rotated([
      '1==..f..mm..v.',
      'A.=..h..mm....',
      '..=.v...hm..f.',
      'f.==....=m..h.',
      '....====.==...',
      '.v..f..mm.=.c.',
      'hh....mmm..=..',
    ]),
  },
  {
    id: 'threecrowns',
    name: 'Three Crowns',
    blurb: 'Three realms race for a lonely keep in the middle of the vale.',
    players: 3,
    startGold: 300,
    rows: [
      '1A...f....h...v',
      'A==.......f....',
      '..==..v.....=B2',
      'f..====...==.=B',
      '.....h.====....',
      '..v....=c......',
      '..hh...=...f..v',
      '.f.....=.......',
      'v....==.==..h..',
      '..===.....==...',
      '.=..v.......=.f',
      'C=.....f.....=.',
      '3C..h......v.=.',
      '...f....hh....m',
    ],
  },
];

/** Returns a list of problems with a map, or an empty list if it is playable. */
export function validateMap(map) {
  const errs = [];
  const w = map.rows[0]?.length || 0;
  if (map.rows.length < 6 || w < 6) errs.push('The map must be at least 6 by 6.');
  if (map.rows.some(r => r.length !== w)) errs.push('All rows must be the same length.');
  const all = map.rows.join('');
  for (const ch of all) if (!(ch in CHAR_TO_TERRAIN)) errs.push(`Unknown tile "${ch}".`);
  for (let p = 1; p <= 4; p++) {
    const n = [...all].filter(c => c === String(p)).length;
    if (p <= map.players && n !== 1) errs.push(`Player ${p} needs exactly one starting castle.`);
    if (p > map.players && n > 0) errs.push(`Remove player ${p}'s castle, or raise the player count.`);
    if (p > map.players && all.includes('ABCD'[p - 1])) errs.push(`Remove player ${p}'s villages, or raise the player count.`);
  }
  return [...new Set(errs)];
}

export const CHAR_TO_TERRAIN = {
  '.': 'plain', '=': 'road', f: 'forest', h: 'hill', m: 'mountain', '~': 'water', b: 'bridge',
  v: 'village', c: 'castle',
  '1': 'castle', '2': 'castle', '3': 'castle', '4': 'castle',
  A: 'village', B: 'village', C: 'village', D: 'village',
};

export const CHAR_TO_OWNER = { '1': 0, '2': 1, '3': 2, '4': 3, A: 0, B: 1, C: 2, D: 3 };
export const START_CASTLE = { '1': 0, '2': 1, '3': 2, '4': 3 };
