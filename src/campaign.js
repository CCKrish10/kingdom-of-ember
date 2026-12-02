// Story campaign: Stonefield against the Ashen Host. You are always player 0 (Azure).
// Each mission is a normal map with pre-placed units and an objective (see checkMission in game.js).

export const ENEMY_NAME = 'Ashen Host';

export const MISSIONS = [
  {
    id: 'm1',
    name: 'The Border Watch',
    story: 'Raiders from the Ashen Host have crossed the border and are burning farms near Stonefield. Your King rides out with a small guard to drive them off.',
    goal: 'Defeat every raider. Keep your King alive.',
    tip: 'Move a unit, then choose Attack. Soldiers can claim villages for extra gold.',
    startGold: 300,
    gold: [300, 0],
    rows: [
      '..f...h....f..',
      '.1=...f..v....',
      '.A=.......h...',
      '..====...f....',
      'f....=====..h.',
      '..h.....f.=...',
      '....v...h.==..',
      '.f.....f...=v.',
      '...h.......=..',
    ],
    units: [
      { type: 'footman', player: 0, x: 3, y: 1 },
      { type: 'footman', player: 0, x: 2, y: 3 },
      { type: 'footman', player: 1, x: 10, y: 6 },
      { type: 'footman', player: 1, x: 12, y: 7 },
      { type: 'bowman', player: 1, x: 9, y: 5 },
    ],
    mission: { kingMustLive: true, objective: { kind: 'rout' } },
  },
  {
    id: 'm2',
    name: 'Hold the Ford',
    story: 'The Host marches on the river ford with its whole vanguard. Reinforcements are coming, but they need time. Hold the southern bank.',
    goal: 'Survive until the end of day 8. Keep your King alive.',
    tip: 'Pikemen are strong on bridges. Golems slow enemies they hit.',
    gold: [250, 700],
    rows: [
      '2B..f...h..f..',
      'B==.........f.',
      '..==...v...h..',
      '....===.......',
      '~~~~~~b~~~b~~~',
      '......=...=...',
      '..f...=.v.=.f.',
      '.h....====....',
      '...v.....=1A..',
      '..f......=A...',
    ],
    units: [
      { type: 'pikeman', player: 0, x: 6, y: 5 },
      { type: 'pikeman', player: 0, x: 10, y: 5 },
      { type: 'bowman', player: 0, x: 8, y: 6 },
      { type: 'footman', player: 1, x: 5, y: 2 },
      { type: 'footman', player: 1, x: 9, y: 2 },
      { type: 'outrider', player: 1, x: 6, y: 3 },
      { type: 'bowman', player: 1, x: 11, y: 2 },
    ],
    mission: { kingMustLive: true, objective: { kind: 'survive', days: 8 } },
  },
  {
    id: 'm3',
    name: 'Villages in Peril',
    story: 'The Host is seizing the farming villages of the eastern vale to feed its army. Claim them all back before the harvest is lost.',
    goal: 'Own every village by day 14. Keep your King alive.',
    tip: 'Only Soldiers and the King can claim villages. Villages also pay 30 gold a turn.',
    gold: [450, 300],
    rows: [
      '1A..v....f...v.',
      'A==.....h......',
      '..=..f....v...f',
      'v.===....=====.',
      '.....====.....v',
      '..f....h...f...',
      '.v...f...v...h.',
      '....h.......f..',
      '..v....f...h..2',
      '.....v.....=..B',
    ],
    units: [
      { type: 'footman', player: 0, x: 2, y: 2 },
      { type: 'footman', player: 1, x: 10, y: 6 },
      { type: 'bowman', player: 1, x: 12, y: 8 },
    ],
    mission: { kingMustLive: true, objective: { kind: 'villages', days: 14 } },
  },
  {
    id: 'm4',
    name: "The Hermit's Tower",
    story: 'An old hermit in the eastern tower has seen where the Ashen Dragon nests. Fog has rolled over the hills, and the Host is waiting somewhere in it. Reach the tower.',
    goal: 'Move any unit onto the tower (the castle marked with a flag) by day 12. Keep your King alive.',
    tip: 'Fog of war: you only see what your units can see. Hills and mountains let units see further.',
    fog: true,
    gold: [500, 400],
    rows: [
      '1A=....f..mm...v',
      'A.=..f...hmm..f.',
      '..==...v..m..h..',
      'f...===...h..f..',
      '..h....===....hc',
      '.v.......f=..f..',
      '...f..h...=.....',
      '.....v...h===..2',
      'f.h.........=.fB',
      '...f...v...h=...',
    ],
    units: [
      { type: 'outrider', player: 0, x: 3, y: 2 },
      { type: 'mender', player: 0, x: 2, y: 3 },
      { type: 'pikeman', player: 1, x: 14, y: 4 },
      { type: 'bowman', player: 1, x: 13, y: 3 },
      { type: 'bulwark', player: 1, x: 14, y: 5 },
      { type: 'footman', player: 1, x: 9, y: 5 },
    ],
    mission: { kingMustLive: true, objective: { kind: 'reach', x: 15, y: 4, days: 12 } },
  },
  {
    id: 'm6',
    name: 'The War Chest',
    story: 'The final march on the Ashen stronghold will need gold for every sword. Hold the farming villages of the west and fill the war chest before the Host can stop you.',
    goal: 'Have 1500 gold at once by day 14. Keep your King alive.',
    tip: 'Every gold coin you spend on troops comes out of the chest, so recruit only what you need to hold your villages.',
    gold: [300, 350],
    rows: [
      '1A..v...f...v..',
      'A==....h....f..',
      '..=.v....v.....',
      'f.===....==..v.',
      '..h..====..=...',
      '.v.....f....=.v',
      '...f.v....h.=..',
      'v.....h...f.=..',
      '..f.v.....v.=.2',
      '.......f....=.B',
    ],
    units: [
      { type: 'footman', player: 0, x: 2, y: 2 },
      { type: 'footman', player: 0, x: 3, y: 3 },
      { type: 'outrider', player: 1, x: 12, y: 5 },
      { type: 'footman', player: 1, x: 10, y: 2 },
      { type: 'bowman', player: 1, x: 11, y: 7 },
    ],
    mission: { kingMustLive: true, objective: { kind: 'gold', amount: 1500, days: 14 } },
  },
  {
    id: 'm7',
    name: 'The Stolen Banner',
    story: 'Ashen raiders have carried off the royal banner of Stonefield and planted it near their camp to mock the realm. Take it back and carry it home to your castle.',
    goal: 'Pick up the banner and bring it to your home castle by day 16. Keep your King alive.',
    tip: 'Any unit can carry the banner. If the carrier falls, the banner drops where it stood. Cavalry can hit and run.',
    gold: [500, 300],
    rows: [
      '1A=....f....h...',
      'A.=...h...f.....',
      '..===......v..f.',
      'f...====.......h',
      '.v.....=..f.....',
      '...h...====..h..',
      '..f.......=..f..',
      '.....v....===...',
      'h..f.....f..=.2.',
      '...v.......h=.B.',
    ],
    units: [
      { type: 'outrider', player: 0, x: 3, y: 2 },
      { type: 'footman', player: 0, x: 2, y: 3 },
      { type: 'pikeman', player: 1, x: 12, y: 6 },
      { type: 'bowman', player: 1, x: 13, y: 7 },
      { type: 'bulwark', player: 1, x: 14, y: 6 },
      { type: 'footman', player: 1, x: 10, y: 5 },
    ],
    mission: { kingMustLive: true, objective: { kind: 'flag', flag: { x: 13, y: 6 }, home: { x: 0, y: 0 }, days: 16 } },
  },
  {
    id: 'm8',
    name: "The Healer's Road",
    story: 'The old hermit is a healer, and the eastern villages are sick with Ashen poison. Escort him safely down the road. Ashen riders are waiting to cut him down.',
    goal: 'Bring the hermit Wizard (gold ring) to the far east village by day 14. He and your King must survive.',
    tip: 'Golems can Shield an adjacent ally for +15 defence until your next turn. Keep the hermit surrounded.',
    gold: [450, 0],
    rows: [
      '1A=..f...h....mm',
      'A.=.....f...v.m.',
      '..====.....h....',
      '.f...====...f..v',
      '...h....====....',
      '.v..f.....f.=...',
      '..f...h.....==..',
      'f.....v..f...=..',
      '...h.....h...==v',
    ],
    units: [
      { type: 'mender', player: 0, x: 3, y: 2, vip: true },
      { type: 'pikeman', player: 0, x: 4, y: 2 },
      { type: 'bowman', player: 0, x: 2, y: 3 },
      { type: 'outrider', player: 1, x: 10, y: 4 },
      { type: 'outrider', player: 1, x: 11, y: 1 },
      { type: 'footman', player: 1, x: 9, y: 6 },
      { type: 'footman', player: 1, x: 12, y: 7 },
      { type: 'bowman', player: 1, x: 14, y: 6 },
    ],
    mission: { kingMustLive: true, objective: { kind: 'escort', x: 15, y: 8, days: 14 } },
  },
  {
    id: 'm5',
    name: 'The Ashen Dragon',
    story: 'Beyond the river lies the Host\'s stronghold, guarded by its Dragon and an army of raised dead. Strike down the Dragon and the Host will scatter.',
    goal: 'Destroy the Ashen Dragon. Keep your King alive.',
    tip: 'Bowmen deal extra damage to Dragons. Your King gives nearby allies +5 attack and defence.',
    gold: [700, 400],
    rows: [
      '1A..f....mm....v',
      'A==....h..m..f..',
      '..==.v.....h....',
      'f...==...f....h.',
      '..h...====....f.',
      '~~~b~~~~~~~b~~~~',
      '...=..f....=..h.',
      '.v.=....h..==...',
      '...===.......=B.',
      'f.....v..mm..=2B',
      '..h......m...B..',
    ],
    units: [
      { type: 'bowman', player: 0, x: 3, y: 2 },
      { type: 'footman', player: 0, x: 5, y: 3 },
      { type: 'dragon', player: 1, x: 12, y: 8, boss: true, level: 2 },
      { type: 'skeleton', player: 1, x: 11, y: 7 },
      { type: 'skeleton', player: 1, x: 11, y: 6 },
      { type: 'skeleton', player: 1, x: 4, y: 6 },
      { type: 'mender', player: 1, x: 13, y: 7 },
    ],
    mission: { kingMustLive: true, objective: { kind: 'boss' } },
  },
];

/** Turns a mission into a map object for createGame. */
export function missionMap(m) {
  return { id: m.id, name: m.name, players: 2, rows: m.rows, units: m.units, gold: m.gold, mission: { ...m.mission, name: m.name, goal: m.goal } };
}

/** Short goal line for the HUD, including progress. */
export function goalText(state) {
  const m = state.mission;
  if (!m) return '';
  const o = m.objective;
  if (o.kind === 'survive') return `Hold out: day ${Math.min(state.turn, o.days)} of ${o.days}`;
  const villages = Object.entries(state.owners).filter(([k]) => state.tiles[k.split(',')[1]][k.split(',')[0]] === 'village');
  const left = o.days ? ` · ${Math.max(0, o.days - state.turn + 1)} days left` : '';
  if (o.kind === 'villages') return `Villages ${villages.filter(([, ow]) => ow === 0).length}/${villages.length}${left}`;
  if (o.kind === 'reach') return `Reach the tower${left}`;
  if (o.kind === 'gold') return `War chest ${state.players[0].gold}/${o.amount} gold${left}`;
  if (o.kind === 'flag') return `${state.flag.carrier !== null ? 'Carry the banner home' : 'Take the banner'}${left}`;
  if (o.kind === 'escort') return `Escort the hermit east${left}`;
  if (o.kind === 'boss') return 'Destroy the Ashen Dragon';
  return `Defeat the ${ENEMY_NAME}`;
}
