# Stonefield Tactics

An original turn-based fantasy tactics game that runs in the browser. Lead your King, claim villages and castles for gold, recruit an army and defeat rival realms on a tile map, against the computer or friends on the same device.

## Look

A retro handheld style: a full-screen map of chunky pixel-art tiles, team-coloured units, a slim bar at the bottom with gold, unit count and the selected tile, and floating Menu and End turn buttons. All art is original and drawn in code from small pixel grids, so there are no image files.

## Play

No build step is needed. The game uses plain JavaScript modules, so it just needs to be served over HTTP:

```sh
npm start            # or: python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## How it plays

- **Turns.** Each ruler moves all their units, then ends their turn. At the start of a turn you collect 50 gold per castle and 30 per village.
- **Moving and acting.** Select a unit, pick a blue tile, then choose Attack, Claim, Heal or Wait. You can cancel a move before you act.
- **Claiming.** Soldiers and your King claim villages. Only your King claims castles.
- **Recruiting.** Press Recruit, or tap an empty castle you own, to hire units (up to 16 at a time). A fallen King can be re-hired at a higher price.
- **Terrain.** Each tile adds to attack and defence: forest DEF+10, hills ATK+5 DEF+10, mountain ATK+10 DEF+15, village DEF+5, castle ATK+5 DEF+15, bridge DEF-5. Units on your own buildings heal 20 HP per turn.
- **Terrain perks.** Units have their own strengths and weaknesses on top of that. Bowmen get ATK+10 on hills but DEF-5 on open grass. Cavalry get ATK+10 on grass and roads but ATK-10 DEF-5 in forests. Pikemen get DEF+15 on bridges. Trebuchets get ATK+10 on high ground and ATK-15 in forests. Golems get DEF+10 on castles and bridges. Soldiers get DEF+10 in villages. The King gets ATK+10 DEF+5 in castles. Dragons fly over everything and get no terrain bonus.
- **Combat.** Damage depends on attack roll, defence, terrain and the attacker's remaining health. Defenders strike back if the attacker is within their range. Units earn ranks (up to 3 stars) that raise attack and defence.
- **Victory.** A ruler is out when they have no units and no castles.

### Units

| Unit | Cost | Notes |
| --- | --- | --- |
| King | 400 | Commander. Claims castles and villages. |
| Soldier | 150 | Cheap infantry, claims villages. |
| Bowman | 250 | Range 1 to 2, can move and shoot. |
| Pikeman | 300 | High defence, bonus damage against Cavalry. |
| Cavalry | 350 | Fast cavalry. |
| Wizard | 300 | Heals adjacent allies, light ranged magic. |
| Golem | 550 | Very high defence, slow. |
| Trebuchet | 650 | Range 2 to 3, cannot attack after moving. |
| Dragon | 900 | Flies over rivers and mountains, no terrain bonuses, weak to Bowmen. |

### Maps

- **Greenford Crossing** (2 players): a river with three crossings.
- **Highland Pass** (2 players): a mountain ridge with a central pass.
- **Fourfold Vale** (4 players): free-for-all around a central keep.

## Project layout

| Path | What it does |
| --- | --- |
| `src/data.js` | Terrain, movement costs and unit stats |
| `src/maps.js` | Map layouts (ASCII, see legend in the file) |
| `src/game.js` | Rules: movement, combat, capture, income, victory. No DOM, so it runs in Node too |
| `src/ai.js` | Computer opponent |
| `src/sprites.js` | Original 16×16 pixel art for terrain and buildings |
| `src/unit-art.js` | Original 24×24 unit art built from shapes, with automatic shading and outlines |
| `src/render.js` | Draws the map at whole-number zoom so pixels stay crisp |
| `src/main.js` | Start screen, input, menus and turn loop |
| `tests/` | Rule and AI tests (`npm test`, Node 18+) |

## Adding a map

Add an entry to `MAPS` in `src/maps.js`. Use `1`-`4` for each player's starting castle, `A`-`D` for villages they start with, `c` and `v` for neutral castles and villages. The `rotated()` helper builds a fair two-player map from its top half.
