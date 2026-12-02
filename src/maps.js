// Map legend:
//   .  grassland     =  road       f  forest     h  hills
//   m  mountain      ~  river      b  bridge
//   v  neutral village              c  neutral castle
//   1-4  castle owned by player N (their Warden starts here)
//   A-D  village owned by player 1-4

const SWAP_2P = { '1': '2', '2': '1', A: 'B', B: 'A' };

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
];

export const CHAR_TO_TERRAIN = {
  '.': 'plain', '=': 'road', f: 'forest', h: 'hill', m: 'mountain', '~': 'water', b: 'bridge',
  v: 'village', c: 'castle',
  '1': 'castle', '2': 'castle', '3': 'castle', '4': 'castle',
  A: 'village', B: 'village', C: 'village', D: 'village',
};

export const CHAR_TO_OWNER = { '1': 0, '2': 1, '3': 2, '4': 3, A: 0, B: 1, C: 2, D: 3 };
export const START_CASTLE = { '1': 0, '2': 1, '3': 2, '4': 3 };
