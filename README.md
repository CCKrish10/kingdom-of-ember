# Kingdom of Ember

An original turn-based fantasy tactics game that runs in the browser. Lead your King, claim villages and castles for gold, recruit an army and defeat rival realms on a tile map, against the computer or friends on the same device. Play an eight-mission story campaign, or build your own maps in the editor.

## Look

A retro handheld style: a full-screen map of chunky pixel-art tiles, team-coloured units, a slim bar at the bottom with gold, unit count and the selected tile, and floating Menu and End turn buttons. Rivers flow, trees sway, chimneys smoke, units breathe, hop as they walk and lunge when they attack. Attacks play a short side-view battle close-up with terrain-matched scenery, arrow trails, fire breath and sparks (tap to skip, or turn it off in the menu). During a computer turn the End turn button becomes Skip, which plays the rest of that turn instantly; the menu's "Skip enemy animations" setting does this for every computer turn. Days cycle through morning, midday and evening (there is no night, so the map stays bright), with occasional rain and snow; this is visual only and can be switched off. Menus use a stone-and-parchment frame with unit portraits. All art is original and drawn in code from small pixel grids, so there are no image files apart from the logo, `assets/logo.svg` (a 48×48 pixel crest of a burning castle under a crown, with crossed swords and wings of fire), which is also the browser tab icon. Numbers use the game's own pixel digits (`assets/fonts/ember-digits.woff2`, built by `tools/make_digits.py`) so 3, 5, 7 and 8 are easy to tell apart; all other text uses Pixelify Sans (SIL Open Font License 1.1).

Sound effects and two original chiptune tunes are synthesised live with the Web Audio API, so there are no audio files either. The speaker button mutes everything; the menu has separate Music and Sound effects switches.

## Play

No build step is needed. The game uses plain JavaScript modules, so it just needs to be served over HTTP:

```sh
npm start            # or: python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## How it plays

- **Turns.** Each ruler moves all their units, then ends their turn. At the start of a turn you collect 50 gold per castle and 30 per village.
- **Moving and acting.** Select a unit, pick a blue tile, then choose Attack, Claim or Heal, or tap elsewhere to stay put. A unit with nothing left to do finishes by itself. **Undo** takes back moves, claims, heals, shields, raises and recruits until the turn ends; attacks can't be undone because their damage is random.
- **Claiming.** Soldiers and your King claim villages. Only your King claims castles.
- **Recruiting.** Press Recruit, or tap an empty castle you own, to hire units (up to 16 at a time). A fallen King can be re-hired at a higher price.
- **Terrain.** Each tile adds to attack and defence: forest DEF+10, hills ATK+5 DEF+10, mountain ATK+10 DEF+15, village DEF+5, castle ATK+5 DEF+15, bridge DEF-5. Units on your own buildings heal 20 HP per turn.
- **Terrain perks.** Units have their own strengths and weaknesses on top of that. Bowmen get ATK+10 on hills but DEF-5 on open grass. Cavalry get ATK+10 on grass and roads but ATK-10 DEF-5 in forests. Pikemen get DEF+15 on bridges. Trebuchets get ATK+10 on high ground and ATK-15 in forests. Golems get DEF+10 on castles and bridges. Soldiers get DEF+10 in villages. The King gets ATK+10 DEF+5 in castles. Dragons fly over everything and get no terrain bonus.
- **Combat.** Damage depends on attack roll, defence, terrain and the attacker's remaining health. Defenders strike back if the attacker is within their range. Units earn ranks (up to 3 stars) that raise attack and defence.
- **Abilities.** Cavalry can hit and run: after attacking they may move 2 more tiles. A Golem can Shield an adjacent ally, giving +15 defence until your next turn.
- **Taking back a move.** After moving, Cancel puts the unit back as long as it has not acted. Tap a red enemy to attack straight away.
- **Saving.** Your last battle is saved automatically for Continue, and the menu can save to 3 named slots that you load from the title screen.
- **King's aura.** Allies within 2 tiles of their King get +5 attack and defence.
- **Status effects.** Wizard bolts poison (10 HP at the start of each of the next 2 turns, never below 1 HP). Golem blows slow (-2 movement next turn). A Wizard's heal cures both.
- **Graves.** Fallen units (not machines or Skeletons) leave a grave for 3 days. A Wizard next to a grave can Raise a Skeleton from it.
- **Fog of war** (optional). You only see tiles near your units and buildings; hills and mountains add 1 to sight. A unit that walks into a hidden enemy is ambushed and stops in front of it. The computer only reacts to what it can see.
- **Computer skill.** Easy makes looser choices and earns 20% less gold. Normal and Hard focus fire on weakened units, recruit counters to your army and leave enemy castles clear for their King. Normal earns 15% more and starts with 100 extra gold; Hard plays sharper still, earns double gold and starts with 900 extra.
- **Victory.** A ruler is out when they have no units and no castles.

### Campaign

Eight story missions against the Ashen Host, each unlocking the next: The Border Watch (defeat the raiders), Hold the Ford (survive 8 days), Villages in Peril (own every village by day 14), The Hermit's Tower (reach the tower through fog by day 12), The War Chest (hold 1500 gold at once), The Stolen Banner (capture the flag and carry it home), The Healer's Road (escort the hermit) and The Ashen Dragon (destroy the boss). Losing your King fails a mission. Progress is saved in the browser.

### Map editor

Paint terrain, villages, castles and each player's starting castle, pick the size (6 to 24 by 6 to 20) and 2 to 4 players, then Save or Play. Saved maps appear in the Battle list with an Edit link and are stored in this browser only.

### Units

| Unit | Cost | Notes |
| --- | --- | --- |
| King | 400 | Commander. Claims castles and villages. |
| Soldier | 150 | Cheap infantry, claims villages. |
| Bowman | 250 | Range 1 to 2, can move and shoot. |
| Pikeman | 300 | High defence, bonus damage against Cavalry. |
| Cavalry | 350 | Fast cavalry. |
| Wizard | 300 | Heals and cures adjacent allies, raises Skeletons, poison bolts at range 1 to 2. |
| Golem | 550 | Very high defence, slow, its blows slow enemies. |
| Trebuchet | 650 | Range 2 to 3, cannot attack after moving. |
| Dragon | 900 | Flies over rivers and mountains, no terrain bonuses, weak to Bowmen. |
| Skeleton | - | Raised from a grave by a Wizard. Cannot be recruited. |

Rivers and lakes can be waded by ground units, one tile per move: stepping into water ends the move, and a unit in water can only step one tile. Trebuchets can't cross water; Dragons fly over it.

### Maps

- **Greenford Crossing** (2 players): a river with three crossings.
- **Highland Pass** (2 players): a mountain ridge with a central pass.
- **Fourfold Vale** (4 players): free-for-all around a central keep.
- **Twin Lakes** (2 players): two lakes guard the middle.
- **Dragon's Spine** (2 players): a long chain of peaks.
- **Three Crowns** (3 players): three realms race for a lonely keep.

## Ruler level, Barracks and reward chests

Every finished battle earns ruler XP (more for winning, harder computers, quick wins, losing no units, villages held and first wins). Levels unlock cosmetic items, and each level-up gives a reward chest: it opens with a short animation and gives you one random item you don't own yet (never a duplicate). Chests are only ever earned by playing: there is no shop, no money and nothing to buy. In the Barracks you choose unit skins, a crest, a banner colour and a title. **Everything is looks only**: nothing changes stats, and team colours always stay. Progress is kept in the browser (`ember-progress-v1`). Logic lives in `src/progress.js`, the item list in `src/skins.js` and the chest animation in `src/chest.js`. Higher-ranked crests are animated (`src/crest-fx.js`): Tower shimmers, Dragon has glowing eyes and embers, and the chest crests each have their own effect (the Sword's blade and a red halo pulse like a blood moon); from level 15 every crest also gets a gold edge chase. Some items are earned through feats, tracked across battles: raising Skeletons, Trebuchet kills, blocks with Golem shields, total wins, winning in snow, by day 8, on Hard without losses, after your King drops below 20 HP, on every skirmish map, or all missions on Hard. Each locked item in the Barracks says how to get it. Crests stay still if the device asks for reduced motion.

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
| `src/battle.js` | Battle close-up scenes and unit portraits |
| `src/effects.js` | Time of day, weather, chimney smoke and sparks |
| `src/audio.js` | Synthesised sound effects and chiptune music, mute settings |
| `src/campaign.js` | Story missions and their objectives |
| `src/editor.js` | Map editor and saved custom maps |
| `tests/` | Rule and AI tests (`npm test`, Node 18+) |

## Adding a map

Add an entry to `MAPS` in `src/maps.js`. Use `1`-`4` for each player's starting castle, `A`-`D` for villages they start with, `c` and `v` for neutral castles and villages. The `rotated()` helper builds a fair two-player map from its top half.

## Install it on a phone

The game is a web app: it can be added to a phone's home screen, opens full screen with its own icon, and plays offline.
`manifest.webmanifest` describes the app and its icons (`assets/icons/`), and `sw.js` keeps a copy of every game file on the device.
When you change any game file, bump `VERSION` in `sw.js` so installed copies update.

`.github/workflows/pages.yml` publishes the game to GitHub Pages on every push to `main` or `first-playable`.
It needs the repository to be public (or a paid GitHub plan) and **Settings > Pages > Source** set to **GitHub Actions**.

- **iPhone (Safari):** open the game, tap Share, then **Add to Home Screen**.
- **Android (Chrome):** open the game, tap the ⋮ menu, then **Install app** (or **Add to Home screen**).

## Copyright

© 2026 cckrish. All rights reserved. The code is public so it can be viewed and played, not reused: see [LICENSE](LICENSE). The bundled Pixelify Sans font in `assets/fonts/` keeps its own SIL Open Font License.
