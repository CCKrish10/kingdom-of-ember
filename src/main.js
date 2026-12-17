// Browser front end: start screen, input handling, menus and the AI turn loop.
import './storage.js';
import { MAPS } from './maps.js';
import {
  UNITS, TERRAIN, PLAYER_COLORS, MAX_HP, XP_PER_LEVEL, MAX_LEVEL, STATUS, DIFFICULTY, terrainBonus, perkText, signed,
} from './data.js';
import {
  createGame, key, unitAt, unitById, destinations, pathFrom, attackTargets, healTargets, canCapture,
  moveUnit, attack, capture, heal, wait, endTurn, recruit, canRecruitAt, hireable, unitCost, forecast,
  income, castlesOf, ownerAt, terrainAt, makeRng, applyAction, reachable, UNIT_CAP, unitCount, hasWarden,
  raiseTargets, gravesNear, raise, visibleTiles, isEnemy, auraBonus, moveRange, shieldTargets, shield,
} from './game.js';
import { nextAiAction } from './ai.js';
import { Renderer, paintMap } from './render.js';
import { PX, UNIT_PX, unitSprite, setSkinSource } from './sprites.js';
import { SKINS, ITEM_BY_ID, CRESTS, BANNERS, TITLES, DEFAULTS, howToUnlock } from './skins.js';
import { animateCrest, CREST_SIZE, PRESTIGE_LEVEL } from './crest-fx.js';
import { atLeastHard, normalize, need, recordBattle, owns, chestOffer, pickFromChest, backPay, restoreLostChests } from './progress.js';
import { chestScene } from './chest.js';
import { unlockAudio, setAudio, sfx as playSfx, playMusic } from './audio.js';
import { playBattle, portrait, skipBattle } from './battle.js';
import { openEditor, loadCustomMaps } from './editor.js';
import { MISSIONS, missionMap, goalText } from './campaign.js';
import { timeOfDay, weatherFor } from './effects.js';
import { drawSurround } from './surround.js';

const $ = sel => document.querySelector(sel);
const SAVE_KEY = 'ember-save-v1';
const PREFS_KEY = 'ember-prefs-v1';
const CAMPAIGN_KEY = 'ember-campaign-v1';
const SLOTS_KEY = 'ember-slots-v1';
const SLOT_COUNT = 3;

const canvas = $('#board');
const renderer = new Renderer(canvas);
let state = null;
let setup = { mapId: MAPS[0].id, slots: ['human', 'ai', 'ai', 'ai'], tab: 'skirmish' };
let prefs = {
  fastAi: false, skipAi: false, showDanger: false, battleScenes: true, muted: false, music: true, sfx: true,
  difficulty: 'normal', fog: false, atmosphere: true, cardCollapsed: false,
};
let campaign = { won: [], best: {} };
let ui = freshUi();

function freshUi() {
  return {
    mode: 'idle', selected: null, origin: null, reach: null, moveSet: null, attackSet: null, healSet: null,
    dangerSet: null, path: null, hover: null, pendingTarget: null, anim: null, hit: null, popups: [], busy: false,
    skipAiTurn: false,
  };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
// Enemy turns can be skipped: always (menu setting) or for the turn in progress (Skip button).
const skippingAi = () => isAiTurn() && (prefs.skipAi || ui.skipAiTurn);
const speed = () => (skippingAi() ? 0 : prefs.fastAi && isAiTurn() ? 0.35 : 1);
const isAiTurn = () => state && state.players[state.current].ai;
// A skipped computer turn plays silently, so dozens of moves don't all clatter at once.
const sfx = name => { if (!skippingAi()) playSfx(name); };
const colorOf = p => PLAYER_COLORS[p];

try { Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch { /* ignore */ }
try { Object.assign(campaign, JSON.parse(localStorage.getItem(CAMPAIGN_KEY) || '{}')); } catch { /* ignore */ }
function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* ignore */ } }
const DIFF_ORDER = Object.keys(DIFFICULTY);
/** Remembers the hardest difficulty each map or mission has been won on against the computer. */
function recordWin() {
  const ais = state.players.filter(p => p.ai);
  if (!ais.length) return;
  // Against several computer rulers, count the easiest one, so the badge never overstates the win.
  const diff = ais.map(p => p.difficulty || 'normal').sort((a, b) => DIFF_ORDER.indexOf(a) - DIFF_ORDER.indexOf(b))[0];
  const id = state.mission ? state.mission.id : state.mapId;
  campaign.best = campaign.best || {};
  if (DIFF_ORDER.indexOf(diff) > DIFF_ORDER.indexOf(campaign.best[id] ?? '')) { campaign.best[id] = diff; saveCampaign(); }
}
const wonBadge = id => campaign.best?.[id]
  ? `<span class="won-badge won-${campaign.best[id]}">${{ hard: '★', legendary: '♛' }[campaign.best[id]] || '✓'} Won on ${DIFFICULTY[campaign.best[id]].name}</span>`
  : '<span class="won-badge none">Not won yet</span>';
function saveCampaign() { try { localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(campaign)); } catch { /* ignore */ } }

// ---------------- Ruler progression: XP, levels, skins and reward chests (looks only) ----------------

const PROGRESS_KEY = 'ember-progress-v1';
let progress = normalize(null);
try { progress = normalize(JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null')); } catch { /* ignore */ }
function saveProgress() {
  try {
    // Never lose an unlocked item: keep anything another copy of the game (an older open tab) saved.
    const stored = normalize(JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null'));
    for (const id of stored.owned) if (!progress.owned.includes(id)) progress.owned.push(id);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch { /* ignore */ }
}
// Give back any reward chest that went missing, then keep this copy in step with other open copies.
if (restoreLostChests(progress)) saveProgress();
addEventListener('storage', e => {
  if (e.key !== PROGRESS_KEY) return;
  try { progress = normalize(JSON.parse(e.newValue || 'null')); } catch { /* ignore */ }
  if (!$('#start').hidden) renderStart();
});
// Your skins show on human players' units (in pass-and-play, everyone's). The computer stays Classic.
setSkinSource((type, p) => {
  const human = state ? state.players[p] && !state.players[p].ai : p === 0;
  return human ? progress.equipped[type] || null : null;
});

function skinCanvas(type, skin, player = 0) {
  const c = document.createElement('canvas');
  c.width = UNIT_PX; c.height = UNIT_PX;
  c.getContext('2d').drawImage(unitSprite(type, player, false, skin), 0, 0);
  return c;
}
const equippedOf = slot => progress.equipped[slot] || DEFAULTS[slot] || `${slot}:classic`;
function crestCanvas(crest = equippedOf('crest'), banner = equippedOf('banner')) {
  const c = document.createElement('canvas');
  c.width = CREST_SIZE; c.height = CREST_SIZE; c.className = 'crest-px';
  animateCrest(c, crest, banner, progress.level >= PRESTIGE_LEVEL);
  return c;
}
const KIND_NAME = { skin: 'Skin', crest: 'Crest', banner: 'Banner', title: 'Title' };
/** A picture for any cosmetic item: the unit, the shield badge, or the title on a scroll. */
function itemPicture(id) {
  const it = ITEM_BY_ID[id];
  if (it.kind === 'skin') return skinCanvas(id.split(':')[0], id);
  if (it.kind === 'crest') return crestCanvas(id, equippedOf('banner'));
  if (it.kind === 'banner') return crestCanvas(equippedOf('crest'), id);
  const sp = document.createElement('span');
  sp.className = 'title-scroll'; sp.textContent = it.name;
  return sp;
}
const itemLabel = id => { const it = ITEM_BY_ID[id]; return it.kind === 'skin' ? `${it.name} ${UNITS[id.split(':')[0]].name}` : it.name; };

function renderRuler() {
  const n = need(progress.level), pct = Math.min(100, (progress.xp / n) * 100);
  $('#ruler').innerHTML = `<span class="ruler-badge"></span>
    <div class="ruler-info"><b>Level ${progress.level} · ${escapeHtml(ITEM_BY_ID[equippedOf('title')].name)}</b>
    <div class="xpbar" title="Ruler XP: earned from every battle"><i style="width:${pct}%"></i><span>${progress.xp} / ${n} XP</span></div></div>
    <button id="barracks-btn" class="btn">Barracks</button>
    ${progress.chests ? `<button id="chest-btn" class="btn gold">Chest${progress.chests > 1 ? ` ×${progress.chests}` : ''}</button>` : ''}`;
  $('#ruler .ruler-badge').append(crestCanvas());
  $('#barracks-btn').onclick = () => { sfx('select'); openBarracks(); };
  if (progress.chests) $('#chest-btn').onclick = () => { sfx('select'); openChest(); };
}

/** Awards XP for the battle that just ended, once, and returns what it earned (or null). */
function awardBattle() {
  if (state.xpAwarded) return null;
  const humans = state.players.filter(p => !p.ai);
  const me = state.mission ? 0 : humans.length === 1 ? humans[0].index : (state.players[state.winner]?.ai ? -1 : state.winner);
  if (me < 0 || !humans.length) return null;
  state.xpAwarded = true;
  const won = state.winner === me;
  const ais = state.players.filter(p => p.ai);
  const difficulty = ais.length ? ais.map(p => p.difficulty || 'normal').sort((a, b) => DIFF_ORDER.indexOf(a) - DIFF_ORDER.indexOf(b))[0] : null;
  const id = state.mission ? state.mission.id : state.mapId;
  const villages = Object.entries(state.owners).filter(([k, o]) => o === me && terrainAt(state, ...k.split(',').map(Number)) === 'village').length;
  const before = { level: progress.level, xp: progress.xp };
  const res = recordBattle(progress, {
    won, difficulty, days: state.turn, lost: state.players[me].lost || 0, villages, mapId: id,
    firstWin: won && ais.length > 0 && !campaign.best?.[id],
    firstHard: won && atLeastHard(difficulty) && !atLeastHard(campaign.best?.[id]),
    firstLegendary: won && difficulty === 'legendary' && campaign.best?.[id] !== 'legendary',
    campaignDone: won && !!state.mission && MISSIONS.every(m => campaign.won.includes(m.id) || m.id === state.mission.id),
    raised: state.players[me].raised || 0, trebKills: state.players[me].trebKills || 0, blocks: state.players[me].blocks || 0,
    kingLow: !!state.players[me].kingLow, isMission: !!state.mission,
    snow: Array.from({ length: state.turn }, (_, i) => weatherFor({ ...state, turn: i + 1 }).kind).includes('snow'),
    mapIds: MAPS.map(m => m.id), missionIds: MISSIONS.map(m => m.id),
  });
  saveProgress();
  return { ...res, before };
}

function showBattleXp(r) {
  const box = $('#end-xp');
  if (!r) { box.innerHTML = ''; return; }
  const { xp, gained, before } = r;
  box.innerHTML = `<ul class="xp-lines">${xp.lines.map(([l, n], i) => `<li style="animation-delay:${0.9 + i * 0.25}s"><span>${escapeHtml(l)}</span><b>+${n}</b></li>`).join('')}
    <li class="tot" style="animation-delay:${0.9 + xp.lines.length * 0.25}s"><span>Ruler XP</span><b>+${xp.total}</b></li></ul>
    <div class="xp-row"><div class="ruler-lv"><small>Lv</small><b id="xp-lv">${before.level}</b></div>
    <div class="xpbar"><i id="xp-fill" style="width:${(before.xp / need(before.level)) * 100}%"></i><span id="xp-text">${before.xp} / ${need(before.level)} XP</span></div></div>
    <div id="xp-up"></div>`;
  const t = 1100 + xp.lines.length * 250;
  setTimeout(() => {
    if (gained.levels.length) $('#xp-fill').style.width = '100%';
    setTimeout(() => {
      $('#xp-lv').textContent = progress.level;
      $('#xp-fill').style.width = `${(progress.xp / need(progress.level)) * 100}%`;
      $('#xp-text').textContent = `${progress.xp} / ${need(progress.level)} XP`;
      if (gained.levels.length || gained.unlocked.length || gained.chests) {
        if (gained.levels.length) sfx('levelup');
        const up = $('#xp-up');
        const parts = [];
        if (gained.unlocked.length) parts.push(`unlocked ${gained.unlocked.map(id => `<b>${escapeHtml(itemLabel(id))}</b>`).join(', ')}`);
        if (gained.chests) parts.push(`earned ${gained.chests > 1 ? `${gained.chests} reward chests` : 'a reward chest'}`);
        up.innerHTML = `<div class="level-up">${gained.unlocked.length ? '<span class="skins"></span>' : ''}<div><b class="big">${gained.levels.length ? `Level ${progress.level}!` : 'Reward!'}</b>You ${parts.join(' and ')}.</div></div>
          ${progress.chests ? '<button class="btn gold" id="end-chest">Open chest</button>' : ''}`;
        const sk = up.querySelector('.skins');
        if (sk) for (const id of gained.unlocked.slice(0, 3)) sk.append(itemPicture(id));
        if (progress.chests) $('#end-chest').onclick = () => openChest();
      }
    }, gained.levels.length ? 650 : 0);
  }, t);
}

// One-time rewards for victories recorded before progression existed.
function welcomeBack() {
  const r = backPay(progress, { best: campaign.best || {}, missionsWon: campaign.won || [], missionIds: MISSIONS.map(m => m.id) });
  saveProgress();
  if (!r) return;
  const g = r.gained;
  $('#welcome-text').textContent = `You've won ${r.wins} ${r.wins === 1 ? 'battle' : 'battles'} before${r.hard ? `, ${r.hard} of them on Hard` : ''}. Here is what they earned:`;
  const list = $('#welcome-list');
  list.innerHTML = `<li><span>Ruler XP</span><b>+${r.xp}</b></li><li><span>Ruler level</span><b>${progress.level}</b></li>${g.chests ? `<li><span>Reward chests</span><b>${g.chests}</b></li>` : ''}`;
  const items = $('#welcome-items');
  items.innerHTML = '';
  for (const id of g.unlocked) {
    const d = document.createElement('div');
    d.className = 'chest-pick chosen';
    d.append(itemPicture(id));
    d.insertAdjacentHTML('beforeend', `<b>${escapeHtml(itemLabel(id))}</b><small>${KIND_NAME[ITEM_BY_ID[id].kind]}</small>`);
    items.append(d);
  }
  items.hidden = !g.unlocked.length;
  const acts = $('#welcome-actions');
  acts.innerHTML = '';
  if (progress.chests) { const b = document.createElement('button'); b.className = 'btn gold'; b.textContent = progress.chests > 1 ? `Open chests (${progress.chests})` : 'Open chest'; b.onclick = () => { $('#welcome-modal').hidden = true; openChest(); }; acts.append(b); }
  const ok = document.createElement('button'); ok.className = 'btn'; ok.textContent = 'To the Barracks'; ok.onclick = () => { $('#welcome-modal').hidden = true; openBarracks(); }; acts.append(ok);
  $('#welcome-modal').hidden = false;
  sfx('levelup');
}

// Barracks: choose skins, crest, banner colour and title. All looks only.
let bkTab = 'skins', bkType = 'footman';
function openBarracks(focus) {
  if (focus) {
    const it = ITEM_BY_ID[focus];
    if (it?.kind === 'skin') { bkTab = 'skins'; bkType = focus.split(':')[0]; } else if (it) bkTab = `${it.kind}s`;
    else if (SKINS[focus]) { bkTab = 'skins'; bkType = focus; }
  }
  renderBarracks();
  $('#barracks-modal').hidden = false;
}
function equip(id) {
  const it = ITEM_BY_ID[id], slot = it.kind === 'skin' ? id.split(':')[0] : it.kind;
  if (id.endsWith(':classic') || id === DEFAULTS[slot]) delete progress.equipped[slot]; else progress.equipped[slot] = id;
  saveProgress();
  if (!$('#start').hidden) renderStart();
}
function renderBarracks(previewId) {
  const tabs = $('#bk-tabs');
  tabs.innerHTML = '';
  const ALL_SKINS = Object.values(SKINS).flat();
  const groups = { skins: ALL_SKINS, crests: CRESTS, banners: BANNERS, titles: TITLES };
  const countOwned = arr => arr.filter(i => owns(progress, i.id)).length;
  for (const [k, label] of [['skins', 'Skins'], ['crests', 'Crests'], ['banners', 'Banners'], ['titles', 'Titles']]) {
    const b = document.createElement('button');
    b.className = `tab${bkTab === k ? ' on' : ''}`;
    b.innerHTML = `${label} <small class="tab-count">${countOwned(groups[k])}/${groups[k].length}</small>`;
    b.onclick = () => { bkTab = k; sfx('select'); renderBarracks(); };
    tabs.append(b);
  }
  const units = $('#bk-units');
  units.innerHTML = '';
  units.hidden = bkTab !== 'skins';
  if (bkTab === 'skins') {
    for (const type of Object.keys(SKINS)) {
      const b = document.createElement('button');
      b.className = 'bk-unit'; b.setAttribute('aria-pressed', type === bkType); b.title = UNITS[type].name;
      b.append(skinCanvas(type, progress.equipped[type]));
      b.insertAdjacentHTML('beforeend', `<small class="unit-count">${countOwned(SKINS[type])}/${SKINS[type].length}</small>`);
      b.onclick = () => { bkType = type; sfx('select'); renderBarracks(); };
      units.append(b);
    }
  }
  const items = bkTab === 'skins' ? SKINS[bkType] : bkTab === 'crests' ? CRESTS : bkTab === 'banners' ? BANNERS : TITLES;
  const slot = bkTab === 'skins' ? bkType : bkTab.slice(0, -1);
  const current = equippedOf(slot);
  const list = $('#bk-skins');
  list.innerHTML = '';
  // Unlocked items first (with a tick), then locked ones (dimmed, with a padlock and how to get them).
  const unlocked = items.filter(i => owns(progress, i.id)), locked = items.filter(i => !owns(progress, i.id));
  for (const [heading, group] of [[`Unlocked (${unlocked.length})`, unlocked], [`Locked (${locked.length})`, locked]]) {
    if (!group.length) continue;
    const h = document.createElement('h3');
    h.className = 'bk-group'; h.textContent = heading;
    list.append(h);
    for (const s of group) {
      const has = owns(progress, s.id);
      const b = document.createElement('button');
      b.className = `bk-skin${has ? ' owned' : ' locked'}${bkTab === 'titles' ? ' is-title' : ''}`; b.setAttribute('aria-pressed', s.id === current);
      if (bkTab !== 'titles') b.append(itemPicture(s.id));
      b.insertAdjacentHTML('beforeend', `<span><b>${escapeHtml(s.name)}</b><small>${has ? (s.id === current ? 'Equipped' : 'Unlocked: tap to use') : escapeHtml(howToUnlock(s.id))}</small></span>${s.id === current ? '<i class="mark tick" aria-label="Equipped"></i>' : has ? '' : '<i class="mark lock" aria-label="Locked"></i>'}`);
      b.onclick = () => {
        if (has) { equip(s.id); sfx('coin'); renderBarracks(); } else { sfx('select'); renderBarracks(s.id); }
      };
      list.append(b);
    }
  }
  // Preview: the unit in your colours and an enemy's, or your shield badge with your title.
  const show = previewId || current;
  const stage = $('#bk-stage');
  stage.innerHTML = '';
  if (bkTab === 'skins') {
    stage.append(skinCanvas(bkType, show, 0), skinCanvas(bkType, show, 1));
  } else {
    const crest = bkTab === 'crests' ? show : equippedOf('crest'), banner = bkTab === 'banners' ? show : equippedOf('banner');
    const title = bkTab === 'titles' ? show : equippedOf('title');
    const card = document.createElement('div');
    card.className = 'bk-profile';
    card.append(crestCanvas(crest, banner));
    card.insertAdjacentHTML('beforeend', `<span><small>Level ${progress.level}</small><b>${escapeHtml(ITEM_BY_ID[title].name)}</b></span>`);
    stage.append(card);
  }
  const it = ITEM_BY_ID[show];
  $('#bk-note').textContent = owns(progress, show)
    ? (bkTab === 'skins' ? `${UNITS[bkType].name}: ${it.name}, shown in your colours and an enemy's. Team colours always stay.` : `${it.name}: shown on your title screen and victory screen.`)
    : `Preview of ${it.name}. ${howToUnlock(show)} to unlock it.`;
}

// Reward chest
let chestFx = null;
function openChest() {
  if (!progress.chests) return;
  $('#end-modal').hidden = true;
  const [id] = chestOffer(progress); saveProgress();
  const modal = $('#chest-modal');
  modal.hidden = false;
  $('#chest-count').textContent = progress.chests > 1 ? `${progress.chests} to open` : '';
  $('#chest-text').textContent = 'Tap the chest to open it.';
  $('#chest-picks').hidden = true; $('#chest-picks').innerHTML = '';
  $('#chest-actions').innerHTML = '';
  chestFx?.stop();
  const cv = $('#chest-canvas');
  cv.classList.remove('opened');
  cv.setAttribute('role', 'button'); cv.tabIndex = 0; cv.setAttribute('aria-label', 'Open the chest');
  chestFx = chestScene(cv);
  let opening = false;
  const open = async () => {
    if (opening) return; opening = true;
    // An opened chest can't be tapped again, and the reward is saved straight away.
    cv.onclick = cv.onkeydown = null;
    cv.classList.add('opened');
    cv.removeAttribute('role'); cv.removeAttribute('tabindex'); cv.setAttribute('aria-label', 'Opened chest');
    const got = id && pickFromChest(progress, id);
    saveProgress();
    if (!$('#start').hidden) renderStart();
    sfx('coin');
    await chestFx.open();
    sfx('levelup');
    if (got) showReward(id);
  };
  cv.onclick = open;
  cv.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
}
function showReward(id) {
  const s = ITEM_BY_ID[id], type = id.split(':')[0];
  $('#chest-text').textContent = `${itemLabel(id)} added to your Barracks.`;
  $('#chest-count').textContent = progress.chests ? `${progress.chests} more to open` : '';
  const picks = $('#chest-picks');
  picks.hidden = false; picks.innerHTML = '';
  picks.classList.add('single');
  const card = document.createElement('div');
  card.className = 'chest-pick chosen';
  card.innerHTML = `<span class="tag">${KIND_NAME[s.kind]}</span>`;
  card.append(itemPicture(id));
  card.insertAdjacentHTML('beforeend', `<b>${escapeHtml(s.name)}</b><small>${s.kind === 'skin' ? escapeHtml(UNITS[type].name) : s.kind === 'title' ? 'Shown with your level' : 'For your shield badge'}</small>`);
  picks.append(card);
  sfx('capture');
  const acts = $('#chest-actions');
  acts.innerHTML = '';
  const eq = document.createElement('button');
  eq.className = 'btn gold'; eq.textContent = 'Use it now';
  eq.onclick = () => { equip(id); $('#chest-modal').hidden = true; openBarracks(id); };
  acts.append(eq);
  if (progress.chests) { const nx = document.createElement('button'); nx.className = 'btn'; nx.textContent = 'Open next chest'; nx.onclick = openChest; acts.append(nx); }
}
new MutationObserver(() => { if ($('#chest-modal').hidden) { chestFx?.stop(); chestFx = null; } })
  .observe($('#chest-modal'), { attributes: true, attributeFilter: ['hidden'] });

// ---------------- Sound ----------------

function applyAudioPrefs() {
  setAudio({ muted: prefs.muted, music: prefs.music, sfx: prefs.sfx });
  const b = $('#sound-btn');
  b.classList.toggle('muted', prefs.muted);
  b.setAttribute('aria-label', prefs.muted ? 'Unmute sound' : 'Mute sound');
  b.title = prefs.muted ? 'Sound is off. Tap to turn it on.' : 'Sound is on. Tap to mute.';
}
applyAudioPrefs();
playMusic('title');
// Browsers start audio only after the player interacts with the page.
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, unlockAudio, { capture: true });
$('#sound-btn').onclick = () => {
  prefs.muted = !prefs.muted;
  savePrefs();
  applyAudioPrefs();
  if (!prefs.muted) sfx('select');
};

const allMaps = () => MAPS.concat(loadCustomMaps());
function findMap(id) {
  const m = MISSIONS.find(x => x.id === id);
  return m ? missionMap(m) : allMaps().find(x => x.id === id) || null;
}

// ---------------- Start screen ----------------

function renderStart() {
  renderRuler();
  for (const t of document.querySelectorAll('.tab')) t.classList.toggle('on', t.dataset.tab === setup.tab);
  $('#tab-skirmish').hidden = setup.tab !== 'skirmish';
  $('#tab-campaign').hidden = setup.tab !== 'campaign';
  renderDifficulty($('#difficulty'));
  renderDifficulty($('#difficulty-c'));
  $('#fog-toggle').checked = prefs.fog;
  renderMissions();
  const list = $('#map-list');
  list.innerHTML = '';
  const maps = allMaps();
  const wins = maps.filter(m => campaign.best?.[m.id]).length;
  $('#map-progress').textContent = `${wins} of ${maps.length} won`;
  if (!maps.some(m => m.id === setup.mapId)) setup.mapId = MAPS[0].id;
  for (const map of maps) {
    const btn = document.createElement('button');
    btn.className = 'map-card' + (map.id === setup.mapId ? ' selected' : '');
    const preview = document.createElement('canvas');
    drawPreview(preview, map);
    btn.append(preview);
    btn.insertAdjacentHTML('beforeend', `${map.custom ? '<span class="tag">Custom</span>' : ''}${wonBadge(map.id)}<b>${escapeHtml(map.name)}</b><small>${map.players} players · ${map.rows[0].length}×${map.rows.length}</small><small>${escapeHtml(map.blurb || '')}</small>`);
    if (map.custom) {
      const ed = document.createElement('span');
      ed.className = 'edit-link';
      ed.textContent = 'Edit map';
      ed.onclick = e => { e.stopPropagation(); showEditor(map); };
      btn.append(ed);
    }
    btn.onclick = () => { setup.mapId = map.id; sfx('select'); renderStart(); };
    list.append(btn);
  }
  const map = findMap(setup.mapId);
  const slots = $('#player-slots');
  slots.innerHTML = '';
  for (let i = 0; i < map.players; i++) {
    const row = document.createElement('div');
    row.className = 'slot';
    const crest = document.createElement('canvas');
    crest.width = UNIT_PX; crest.height = UNIT_PX;
    crest.getContext('2d').drawImage(unitSprite('warden', i), 0, 0);
    row.append(crest);
    row.insertAdjacentHTML('beforeend', `<span>${colorOf(i).name}</span>`);
    const seg = document.createElement('div');
    seg.className = 'seg';
    for (const [val, label] of [['human', 'Human'], ['ai', 'Computer']]) {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = setup.slots[i] === val ? 'on' : '';
      b.onclick = () => { setup.slots[i] = val; sfx('select'); renderStart(); };
      seg.append(b);
    }
    row.append(seg);
    slots.append(row);
  }
  $('#continue-btn').hidden = !loadSave(true);
  $('#load-btn').hidden = !readSlots().some(Boolean);
  drawStartBackground();
}

function renderDifficulty(el) {
  el.innerHTML = '';
  for (const [k, d] of Object.entries(DIFFICULTY)) {
    const b = document.createElement('button');
    b.textContent = d.name;
    b.className = `${prefs.difficulty === k ? 'on' : ''}${k === 'legendary' ? ' legendary' : ''}`;
    if (k === 'legendary') b.title = 'Harder than Hard: the computer is richer, sees through fog, trains veteran troops and hunts your King. Wins earn Legendary-only looks.';
    b.onclick = () => { prefs.difficulty = k; savePrefs(); sfx('select'); renderStart(); };
    el.append(b);
  }
}

function renderMissions() {
  const list = $('#mission-list');
  list.innerHTML = '';
  MISSIONS.forEach((m, i) => {
    const won = campaign.won.includes(m.id);
    const open = i === 0 || campaign.won.includes(MISSIONS[i - 1].id);
    const b = document.createElement('button');
    b.className = 'mission';
    b.disabled = !open;
    b.innerHTML = `<span class="num">${i + 1}</span><span><b>${m.name}</b><small>${open ? m.goal : 'Win the previous mission to unlock.'}</small></span><span class="state">${won ? (campaign.best?.[m.id] ? `✓ ${DIFFICULTY[campaign.best[m.id]].name}` : '✓ Won') : ''}</span>`;
    b.onclick = () => { sfx('select'); showBriefing(i); };
    list.append(b);
  });
}

function showBriefing(i) {
  const m = MISSIONS[i];
  $('#story-title').textContent = m.name;
  $('#story-num').textContent = `Mission ${i + 1} of ${MISSIONS.length}`;
  $('#story-text').textContent = m.story;
  $('#story-goal').textContent = m.goal;
  $('#story-tip').textContent = `Tip: ${m.tip}`;
  $('#story-go').onclick = () => { $('#story-modal').hidden = true; startMission(i); };
  $('#story-modal').hidden = false;
}

function startMission(i) {
  const m = MISSIONS[i];
  const players = [{ name: 'Ember' }, { name: 'Ashen Host', ai: true, difficulty: prefs.difficulty }];
  startGame(createGame(missionMap(m), players, (Math.random() * 2 ** 31) | 0, { fog: !!m.fog }));
}

for (const t of document.querySelectorAll('.tab')) {
  t.onclick = () => {
    sfx('select');
    if (t.dataset.tab === 'editor') return showEditor(null);
    setup.tab = t.dataset.tab;
    renderStart();
  };
}
$('#fog-toggle').onchange = e => { prefs.fog = e.target.checked; savePrefs(); };

function showEditor(map) {
  $('#start').hidden = true;
  document.body.classList.remove('in-game');
  document.body.classList.add('in-editor');
  openEditor(map, {
    onBack: () => { document.body.classList.remove('in-editor'); $('#start').hidden = false; renderStart(); },
    onPlay: m => {
      $('#editor').hidden = true;
      const players = Array.from({ length: m.players }, (_, i) => ({ name: colorOf(i).name, ai: i > 0, difficulty: prefs.difficulty }));
      startGame(createGame(m, players, (Math.random() * 2 ** 31) | 0, { fog: prefs.fog }));
    },
  });
}

function drawPreview(c, map) {
  const src = paintMap(map);
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
}

function drawStartBackground() {
  const c = $('#start-bg');
  const src = paintMap(findMap(setup.mapId) || MAPS[0]);
  const scale = Math.max(2, Math.ceil(Math.max(innerWidth / src.width, innerHeight / src.height)));
  c.width = src.width * scale; c.height = src.height * scale;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, c.width, c.height);
}

$('#start-btn').onclick = () => {
  const map = findMap(setup.mapId);
  const players = Array.from({ length: map.players }, (_, i) => ({ name: colorOf(i).name, ai: setup.slots[i] === 'ai', difficulty: prefs.difficulty }));
  if (players.every(p => p.ai)) players[0].ai = false;
  startGame(createGame(map, players, (Math.random() * 2 ** 31) | 0, { fog: prefs.fog }));
};

$('#continue-btn').onclick = () => {
  const saved = loadSave();
  if (saved) startGame(saved);
};

function reviveState(s) {
  s.graves = s.graves || [];
  for (const u of s.units) u.status = u.status || {};
  Object.defineProperty(s, 'rng', { value: makeRng((Math.random() * 2 ** 31) | 0), enumerable: false, writable: true });
  return s;
}

// ---------------- Save slots ----------------

function readSlots() {
  try { const a = JSON.parse(localStorage.getItem(SLOTS_KEY) || '[]'); return Array.from({ length: SLOT_COUNT }, (_, i) => a[i] || null); } catch { return Array(SLOT_COUNT).fill(null); }
}
function writeSlots(slots) {
  try { localStorage.setItem(SLOTS_KEY, JSON.stringify(slots)); return true; } catch { return false; }
}
function battleName(s) { return s.mission ? `Mission: ${s.mission.name}` : findMap(s.mapId)?.name || 'Custom map'; }

function openSaves(mode) {
  $('#saves-title').textContent = mode === 'save' ? 'Save battle' : 'Load battle';
  const list = $('#saves-list');
  list.innerHTML = '';
  const slots = readSlots();
  slots.forEach((slot, i) => {
    const row = document.createElement('div');
    row.className = 'save-slot';
    const when = slot ? new Date(slot.savedAt).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    row.innerHTML = `<b>Slot ${i + 1}${slot ? ` · ${escapeHtml(slot.name)}` : ''}</b><small>${slot ? `Day ${slot.day} · ${escapeHtml(slot.whose)} to play · saved ${when}` : 'Empty'}</small><span class="acts"></span>`;
    const acts = row.querySelector('.acts');
    const btn = (label, cls, fn) => { const b = document.createElement('button'); b.className = `btn ${cls}`; b.textContent = label; b.onclick = fn; acts.append(b); };
    if (mode === 'save') {
      btn(slot ? 'Overwrite' : 'Save here', 'gold', () => {
        slots[i] = { name: battleName(state), day: state.turn, whose: state.players[state.current].name, savedAt: Date.now(), state: JSON.parse(JSON.stringify(state)) };
        if (writeSlots(slots)) { sfx('coin'); banner('Battle saved', `Slot ${i + 1}`, 1400); $('#saves-modal').hidden = true; $('#menu-modal').hidden = true; }
        else banner('Could not save', 'This browser blocked storage', 2000);
      });
    } else if (slot) {
      btn('Load', 'gold', () => { $('#saves-modal').hidden = true; sfx('select'); startGame(reviveState(JSON.parse(JSON.stringify(slot.state)))); });
    }
    if (slot) btn('Delete', '', () => { slots[i] = null; writeSlots(slots); openSaves(mode); });
    list.append(row);
  });
  $('#saves-modal').hidden = false;
}
$('#save-btn').onclick = () => { if (!state || ui.busy || isAiTurn()) { banner('Wait for your turn', 'You can save on your own turn', 1600); return; } openSaves('save'); };
$('#load-btn').onclick = () => openSaves('load');

function loadSave(peek = false) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    if (peek) return true;
    return reviveState(JSON.parse(raw));
  } catch { return null; }
}

function autosave() {
  try {
    if (state.winner !== null) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch { /* storage unavailable */ }
}

// ---------------- Game setup ----------------

// ---------------- Undo ----------------
// Moves, claims, heals, shields, raises and recruits can be taken back until the turn ends.
// Attacks cannot, because their damage is random, and an attack clears the history.
const undoStack = [];
function snapshot() { return JSON.stringify(state); }
function pushUndo(snap) {
  if (!snap) return;
  undoStack.push(snap);
  if (undoStack.length > 30) undoStack.shift();
}
function clearUndo() { undoStack.length = 0; }
function undoLast() {
  if (!state || !undoStack.length || ui.busy || isAiTurn() || state.winner !== null) return;
  const s = reviveState(JSON.parse(undoStack.pop()));
  s.rng = state.rng;
  state = s;
  renderer.setState(state);
  clearSelection();
  ui.hover = null;
  refreshFog();
  updateInfo();
  updateHud();
  autosave();
  sfx('cancel');
}
$('#undo-btn').onclick = undoLast;

// ---------------- "More below" arrow ----------------
// Shows a bouncing arrow at the bottom of the title screen or an open menu when there is more to scroll to.
const scrollHint = $('#scroll-hint');
function activeScroller() {
  const modal = [...document.querySelectorAll('.modal')].find(m => !m.hidden);
  if (modal) return modal.id === 'recruit-modal' ? modal.querySelector('.recruit-list') : modal.querySelector('.modal-card');
  if (!$('#start').hidden) return $('#start');
  return null;
}
function updateScrollHint() {
  const el = activeScroller();
  const more = el && el.scrollHeight - el.clientHeight - el.scrollTop > 24;
  scrollHint.hidden = !more;
  if (!more) return;
  const r = el.getBoundingClientRect();
  scrollHint.style.left = `${r.left + r.width / 2}px`;
  scrollHint.style.top = `${Math.min(r.bottom, innerHeight) - 46}px`;
}
let hintQueued = false;
const queueHint = () => { if (!hintQueued) { hintQueued = true; requestAnimationFrame(() => { hintQueued = false; updateScrollHint(); }); } };
document.addEventListener('scroll', queueHint, true);
addEventListener('resize', queueHint);
new MutationObserver(queueHint).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
scrollHint.onclick = () => { const el = activeScroller(); if (el) el.scrollBy({ top: el.clientHeight * 0.7, behavior: 'smooth' }); };

function startGame(s) {
  clearUndo();
  state = s;
  ui = freshUi();
  renderer.setState(state);
  $('#start').hidden = true;
  $('#editor').hidden = true;
  $('#game').hidden = false;
  $('#end-modal').hidden = true;
  document.body.classList.remove('in-editor');
  document.body.classList.add('in-game');
  playMusic('battle');
  updateHud(); // shows the mission goal first, so fitBoard can leave room under it
  fitBoard();
  beginTurn(true);
}

function fitBoard() {
  if (!state) return;
  const wrap = $('#board-wrap');
  const hud = document.querySelector('.hud').offsetHeight;
  document.documentElement.style.setProperty('--hud-h', `${hud}px`);
  const w = wrap.clientWidth, h = wrap.clientHeight;
  // Whole-number zoom keeps pixels crisp. Phones get big tiles and scroll; large screens fit the map.
  let zoom = Math.round(Math.min(w / (state.width * PX), h / (state.height * PX)));
  const minZoom = Math.min(w, h) < 700 ? 3 : 2;
  zoom = Math.max(minZoom, Math.min(5, zoom));
  renderer.resize(zoom * PX);
  // When the map scrolls, leave extra room past every edge so edge tiles can be scrolled clear of
  // the floating buttons and unit card. A map that fits comfortably stays centred.
  const T = zoom * PX, bw = state.width * T, bh = state.height * T;
  const scrolls = bw > w - 2 * T || bh > h - 2 * T;
  // Room at the top: everything floating over the top of the map (Menu, sound, mission goal) plus a
  // tile, so the top row can always be scrolled fully clear of them.
  const wr = wrap.getBoundingClientRect();
  let topCover = 0;
  for (const el of document.querySelectorAll('#menu-btn, #sound-btn, #goal')) {
    if (el.hidden || !el.getClientRects().length) continue;
    const r = el.getBoundingClientRect();
    if (r.top < wr.top + h / 2) topCover = Math.max(topCover, r.bottom - wr.top);
  }
  const pad = Math.max(2 * T, 96), mx = Math.max(pad, (w - bw) / 2);
  const top = Math.max(pad, Math.ceil(topCover + T));
  canvas.style.margin = scrolls ? `${top}px ${mx}px ${Math.max(4 * T, 200)}px` : 'auto';
  drawSurround($('#board-bg'), canvas, wrap, state, T);
}

/** Scrolls the map so a tile is comfortably on screen. */
function focusTile(x, y, smooth = true) {
  const wrap = $('#board-wrap');
  const T = renderer.tile;
  const cx = canvas.offsetLeft + x * T + T / 2, cy = canvas.offsetTop + y * T + T / 2;
  const margin = T * 1.5;
  let left = wrap.scrollLeft, top = wrap.scrollTop;
  if (cx - margin < left || cx + margin > left + wrap.clientWidth) left = cx - wrap.clientWidth / 2;
  if (cy - margin < top || cy + margin > top + wrap.clientHeight) top = cy - wrap.clientHeight / 2;
  if (left !== wrap.scrollLeft || top !== wrap.scrollTop) wrap.scrollTo({ left, top, behavior: smooth ? 'smooth' : 'auto' });
}

window.addEventListener('resize', () => { fitBoard(); if (!$('#start').hidden) drawStartBackground(); });

// Title screen: drifting clouds with shadows, and a column of troops marching along the bottom.
const PARADE = ['warden', 'footman', 'bowman', 'pikeman', 'outrider', 'mender', 'bulwark', 'trebuchet', 'dragon'];
function drawTitleFx(now) {
  const c = $('#title-fx');
  const w = innerWidth, h = innerHeight;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, w, h);
  const p = 4;
  for (let i = 0; i < 6; i++) {
    const speed = 0.006 + (i % 3) * 0.003;
    const x = ((now * speed + i * 397) % (w + 400)) - 200;
    const y = 40 + ((i * 173) % Math.max(60, h - 260));
    const blob = (bx, by, bw, bh, col) => { g.fillStyle = col; g.fillRect(Math.round(bx), Math.round(by), bw, bh); };
    // shadow on the ground
    blob(x + 30, y + 90, 26 * p, 5 * p, 'rgba(0, 0, 0, 0.12)');
    blob(x, y + 4 * p, 30 * p, 5 * p, '#ffffff');
    blob(x + 5 * p, y, 14 * p, 5 * p, '#ffffff');
    blob(x + 16 * p, y + p, 9 * p, 4 * p, '#ffffff');
    blob(x, y + 8 * p, 30 * p, p, '#c8dcf8');
  }
  const S = Math.max(48, Math.min(72, Math.round(w / 16)));
  const y0 = h - S - 10;
  const total = PARADE.length * (S + 16);
  const shift = (now * 0.04) % (w + total);
  PARADE.forEach((type, i) => {
    const x = shift - total + i * (S + 16);
    if (x < -S || x > w) return;
    const hop = Math.abs(Math.sin(now / 160 + i)) * (S / 12);
    g.fillStyle = 'rgba(0, 0, 0, 0.3)';
    g.fillRect(x + S * 0.2, y0 + S - 4, S * 0.6, 4);
    g.drawImage(unitSprite(type, 0), Math.round(x), Math.round(y0 - hop), S, S);
  });
}

function frame() {
  requestAnimationFrame(frame);
  if (!$('#start').hidden) drawTitleFx(performance.now());
  // performance.now() matches the clock used to start animations.
  if (state && !$('#game').hidden) renderer.draw(ui, performance.now());
}
requestAnimationFrame(frame);

// ---------------- HUD ----------------

/** Whose eyes the map is drawn through under fog of war: the current human, or the last human to play. */
function refreshFog() {
  if (!state.fog) { ui.vis = null; ui.viewer = null; return; }
  if (!isAiTurn()) ui.lastHuman = state.current;
  const v = ui.lastHuman ?? state.players.findIndex(p => !p.ai);
  ui.viewer = v < 0 ? 0 : v;
  ui.vis = visibleTiles(state, ui.viewer);
}
const visibleTo = u => !ui.vis || u.player === ui.viewer || ui.vis.has(key(u.x, u.y));
/** The unit on a tile, as far as the viewer knows. */
const knownUnitAt = (x, y) => { const u = unitAt(state, x, y); return u && visibleTo(u) ? u : null; };

function updateHud() {
  refreshFog();
  const goal = $('#goal');
  goal.hidden = !state.mission;
  if (state.mission) goal.textContent = goalText(state);
  const p = state.players[state.current];
  $('#turn-dot').style.background = colorOf(p.index).main;
  $('#turn-name').textContent = p.name;
  const time = timeOfDay(state.turn), weather = weatherFor(state);
  $('#turn-num').textContent = prefs.atmosphere ? `${state.turn} · ${time.name}${weather.kind ? ` · ${weather.name}` : ''}` : state.turn;
  ui.atmosphere = prefs.atmosphere;
  $('#menu-day').textContent = state.turn;
  $('#gold').textContent = p.gold;
  $('#income').textContent = `+${income(state, p.index)}`;
  $('#units').textContent = `${unitCount(state, p.index)}/${UNIT_CAP}`;
  const endBtn = $('#end-turn');
  const canSkip = isAiTurn() && state.winner === null && !skippingAi() && !state.players.every(pl => pl.ai);
  endBtn.disabled = canSkip ? false : isAiTurn() || ui.busy || state.winner !== null;
  endBtn.querySelector('span').textContent = canSkip ? 'Skip' : isAiTurn() && state.winner === null ? 'Thinking…' : 'End turn';
  endBtn.title = canSkip ? 'Skip the computer\'s animations for this turn' : '';
  const ub = $('#undo-btn');
  ub.hidden = isAiTurn() || state.winner !== null || !undoStack.length;
  ub.disabled = ui.busy;
  const rb = $('#recruit-btn');
  const mine = castlesOf(state, p.index);
  const free = freeCastles();
  rb.hidden = isAiTurn() || state.winner !== null || !mine.length;
  rb.disabled = ui.busy;
  rb.classList.toggle('dim', !free.length);
  rb.title = free.length ? 'Buy units at a free castle you own'
    : unitCount(state, p.index) >= UNIT_CAP ? 'You have reached the unit limit' : 'Move your units off your castle to recruit there';
  const anyLeft = state.units.some(u => u.player === state.current && !u.done);
  endBtn.classList.toggle('pulse', !anyLeft && !endBtn.disabled);
  updatePlayers();
  updateInfo();
}

function freeCastles() {
  const type = hasWarden(state, state.current) ? null : 'warden';
  return castlesOf(state, state.current).filter(c => canRecruitAt(state, state.current, c.x, c.y, type));
}

let recruitCycle = 0;
$('#recruit-btn').onclick = () => {
  if (!state || ui.busy || isAiTurn()) return;
  const free = freeCastles();
  if (!free.length) { banner('No free castle', $('#recruit-btn').title, 2400); return; }
  const c = free[recruitCycle++ % free.length];
  clearSelection();
  focusTile(c.x, c.y);
  openRecruit(c);
};

function updatePlayers() {
  const pl = $('#players');
  pl.innerHTML = '';
  for (const q of state.players) {
    const units = state.units.filter(u => u.player === q.index).length;
    const castles = castlesOf(state, q.index).length;
    const villages = Object.entries(state.owners).filter(([, o]) => o === q.index).length - castles;
    const row = document.createElement('div');
    row.className = 'prow' + (q.defeated ? ' out' : '') + (q.index === state.current ? ' current' : '');
    row.innerHTML = `<i class="crest" style="background:${colorOf(q.index).main}"></i><span class="grow">${escapeHtml(q.name)}${q.ai ? ` (CPU, ${DIFFICULTY[q.difficulty || 'normal'].name})` : ''}</span>
      <span title="Units">${units} units</span><span title="Castles and villages">${castles}+${villages} bld</span><span title="Gold">${q.gold}g</span>`;
    pl.append(row);
  }
  $('#log').innerHTML = state.log.length
    ? state.log.slice(-14).reverse().map(l => `<div>Day ${l.turn}: ${escapeHtml(l.msg)}</div>`).join('')
    : '<div>The chronicle is empty so far.</div>';
}

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function updateInfo() {
  const t = ui.hover || (ui.selected && unitById(state, ui.selected)) || null;
  const tile = $('#tile-info');
  const card = $('#unit-card');
  if (!t) { tile.textContent = ''; card.hidden = true; return; }
  const terr = TERRAIN[terrainAt(state, t.x, t.y)];
  const owner = ownerAt(state, t.x, t.y);
  const u = knownUnitAt(t.x, t.y);
  // Show the bonus for the unit on the tile, or the selected unit, otherwise the plain terrain bonus.
  const who = u || (ui.selected && unitById(state, ui.selected)) || null;
  const tkey = terrainAt(state, t.x, t.y);
  const b = who ? terrainBonus(who.type, tkey) : { atk: terr.atk, def: terr.def };
  const grave = (state.graves || []).find(g => g.x === t.x && g.y === t.y);
  tile.innerHTML = `${terr.name} <span class="def">ATK${signed(b.atk)} DEF${signed(b.def)}</span>${who ? `<span class="owner"> for ${UNITS[who.type].name}</span>` : ''}${terr.income ? `<span class="owner"> · ${owner === null ? 'free' : escapeHtml(state.players[owner].name)}</span>` : ''}${grave && (!ui.vis || ui.vis.has(key(t.x, t.y))) ? '<span class="owner"> · grave</span>' : ''}`;
  if (!u) { card.hidden = true; return; }
  const d = UNITS[u.type];
  const aura = auraBonus(state, u);
  const statuses = Object.keys(u.status || {}).map(k => `<span style="color:${STATUS[k].color}">${STATUS[k].name} (${u.status[k]})</span>`).join(' ');
  card.hidden = false;
  card.classList.toggle('under-forecast', !$('#forecast').hidden);
  card.classList.toggle('collapsed', !!prefs.cardCollapsed);
  card.innerHTML = `<button class="card-toggle" aria-label="${prefs.cardCollapsed ? 'Show unit details' : 'Hide unit details'}">${prefs.cardCollapsed ? '▸' : '▾'}</button><div class="head"><canvas></canvas><div>
      <b>${d.name}</b> <span class="stars">${'★'.repeat(u.level)}</span><br>
      <small class="muted">${escapeHtml(state.players[u.player].name)}${u.done && u.player === state.current ? ' · done' : ''}</small></div></div>
    <div class="hpbar"><i style="width:${u.hp}%"></i></div>
    <dl class="stats">
      <dt>HP</dt><dd>${u.hp}</dd>
      <dt>ATK</dt><dd>${d.atk[0] + u.level * 4}-${d.atk[1] + u.level * 4}</dd>
      <dt>DEF</dt><dd>${d.def + u.level * 3}</dd>
      <dt>MOV</dt><dd>${moveRange(u)}</dd>
      <dt>RNG</dt><dd>${d.range[0] === d.range[1] ? d.range[0] : d.range.join('-')}</dd>
      <dt>EXP</dt><dd>${u.level >= MAX_LEVEL ? 'max' : `${u.xp}/${XP_PER_LEVEL}`}</dd>
    </dl>
    <div class="here">${terr.name}: <b>ATK${signed(b.atk)} DEF${signed(b.def)}</b>${aura.atk ? ' · <b>King +5</b>' : ''}</div>
    ${statuses ? `<div class="here">${statuses}</div>` : ''}
    ${u.player !== state.current && ui.mode === 'inspect' ? '<div class="here muted">Red tiles show where it can strike this turn.</div>' : ''}
    <p class="perks">${perkText(u.type)}</p>
    <p>${d.blurb}</p>`;
  portrait(card.querySelector('canvas'), u.type, u.player, terrainAt(state, u.x, u.y), ownerAt(state, u.x, u.y));
}

$('#unit-card').addEventListener('click', e => {
  if (!e.target.closest('.card-toggle')) return;
  e.stopPropagation();
  prefs.cardCollapsed = !prefs.cardCollapsed;
  savePrefs();
  sfx('select');
  updateInfo();
});

function showForecast(attacker, target, from) {
  const box = $('#forecast');
  if (!attacker || !target) { box.hidden = true; $('#unit-card').classList.remove('under-forecast'); return; }
  const f = forecast(state, attacker, target, from);
  const kill = f.damage >= target.hp;
  box.hidden = false;
  $('#unit-card').classList.add('under-forecast');
  box.innerHTML = `<div class="vs"><span>${UNITS[attacker.type].name} -${f.damage}${kill ? ' KO' : ''}</span><span>${kill ? '' : `${UNITS[target.type].name} -${f.counter}`}</span></div>
    <small>${ui.mode === 'target' ? 'Tap the target again to attack' : 'Estimated damage'}</small>`;
}

function banner(title, sub, ms = 1200) {
  const b = $('#banner');
  b.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
  b.hidden = false;
  clearTimeout(banner.t);
  banner.t = setTimeout(() => { b.hidden = true; }, ms);
}

function popup(x, y, text, color) {
  if (ui.vis && !ui.vis.has(key(x, y))) return;
  ui.popups.push({ x, y, text, color, t0: performance.now() });
}

// ---------------- Turn flow ----------------

async function beginTurn(first = false) {
  const p = state.players[state.current];
  clearSelection();
  updateHud();
  autosave();
  banner(`${p.name}'s turn`, `Day ${state.turn} · +${income(state, p.index)} gold`, first ? 1400 : 1100);
  if (!p.ai) { ui.skipAiTurn = false; sfx('turn'); }
  if (first && state.mission) setTimeout(() => state && banner(state.mission.name, state.mission.goal, 2600), 1500);
  const lead = state.units.find(u => u.player === p.index && UNITS[u.type].commander) || state.units.find(u => u.player === p.index) || castlesOf(state, p.index)[0];
  if (lead && !p.ai) focusTile(lead.x, lead.y, !first);
  if (p.ai) {
    await sleep(700 * speed());
    runAi();
  }
}

async function doEndTurn() {
  if (ui.busy || state.winner !== null) return;
  clearUndo();
  const res = endTurn(state);
  if (!res) return;
  if (state.winner !== null) { updateHud(); return showWinner(); }
  refreshFog();
  for (const h of res.healed) { const u = unitById(state, h.id); if (u) popup(u.x, u.y, `+${h.amount}`, '#7dff8a'); }
  for (const h of res.poisoned) { const u = unitById(state, h.id); if (u) popup(u.x, u.y, `-${h.amount}`, STATUS.poison.color); }
  if (res.poisoned.length && !isAiTurn()) sfx('poison');
  beginTurn();
}

async function runAi() {
  ui.busy = true;
  updateHud();
  while (state.winner === null && isAiTurn()) {
    const action = nextAiAction(state);
    if (action.type === 'end') {
      await sleep(250 * speed());
      ui.busy = false;
      await doEndTurn();
      return; // beginTurn re-enters runAi if the next player is a computer too
    }
    if (action.type === 'recruit') {
      const u = recruit(state, action.unitType, action.x, action.y);
      updateHud();
      if (u && visibleTo(u)) { popup(u.x, u.y, UNITS[u.type].name, '#fff'); await sleep(350 * speed()); }
      continue;
    }
    const unit = unitById(state, action.unitId);
    const reach = reachable(state, unit);
    const path = pathFrom(reach, action.to.x, action.to.y);
    // Under fog, moves the viewer cannot see happen instantly.
    // Skipped turns play out instantly too.
    const shown = !skippingAi() && (!ui.vis || path.some(p => ui.vis.has(key(p.x, p.y))));
    if (!shown) {
      moveUnit(state, unit, action.to.x, action.to.y);
      await resolveAct(unit, action.act);
      updateHud();
      continue;
    }
    ui.selected = unit.id;
    focusTile(action.to.x, action.to.y);
    await animateMove(unit, path);
    moveUnit(state, unit, action.to.x, action.to.y);
    await sleep(120 * speed());
    await resolveAct(unit, action.act);
    ui.selected = null;
    updateHud();
    await sleep(180 * speed());
  }
  ui.busy = false;
  if (state.winner !== null) showWinner();
}

function animateMove(unit, path) {
  if (path.length < 2) return Promise.resolve();
  const perStep = 110 * speed();
  ui.anim = { unitId: unit.id, path, t0: performance.now(), perStep };
  for (let i = 1; i < path.length; i++) setTimeout(() => { if (visibleTo({ ...unit, x: path[i].x, y: path[i].y })) sfx('step'); }, perStep * (i - 1));
  return sleep(perStep * (path.length - 1)).then(() => { ui.anim = null; });
}

async function resolveAct(unit, act) {
  const seenNow = u => visibleTo(u);
  if (act.kind === 'attack') {
    const target = unitById(state, act.targetId);
    const tpos = { x: target.x, y: target.y }, apos = { x: unit.x, y: unit.y };
    const before = { atkHp: unit.hp, defHp: target.hp, atk: { ...unit }, def: { ...target } };
    const visible = seenNow(unit) || seenNow(target);
    if (visible && !skippingAi()) {
      // swing: the attacker lunges at its target on the map first
      const dx = Math.sign(tpos.x - apos.x), dy = Math.sign(tpos.y - apos.y);
      ui.lunge = { unitId: unit.id, dx, dy, t0: performance.now(), dur: 280 * speed() };
      sfx('swing');
      await sleep(150 * speed());
    }
    const r = attack(state, unit, target);
    const scene = visible && prefs.battleScenes && !(prefs.fastAi && isAiTurn()) && !skippingAi();
    if (scene) {
      await playBattle({
        attacker: before.atk, defender: before.def, result: r, atkHp: before.atkHp, defHp: before.defHp,
        atkTerrain: terrainAt(state, apos.x, apos.y), defTerrain: terrainAt(state, tpos.x, tpos.y),
        atkOwner: ownerAt(state, apos.x, apos.y), defOwner: ownerAt(state, tpos.x, tpos.y),
      });
    } else if (visible) sfx('hit');
    refreshFog();
    const spark = (p, colors) => { ui.sparks = ui.sparks || []; ui.sparks.push({ x: p.x, y: p.y, t0: performance.now(), seed: Math.random() * 6, colors }); };
    const POISON = ['#d4ff9a', '#7ae83a', '#3a9a2a'];
    if (visible) spark(tpos, UNITS[unit.type].inflicts === 'poison' ? POISON : undefined);
    ui.hit = { unitId: target.id, t0: performance.now() };
    popup(tpos.x, tpos.y, r.killed ? `-${r.damage} ✖` : `-${r.damage}`, '#ff6b6b');
    if (r.counter) {
      if (!scene) await sleep(350 * speed());
      ui.hit = { unitId: unit.id, t0: performance.now() };
      if (visible) spark(apos);
      popup(apos.x, apos.y, r.counterKilled ? `-${r.counter} ✖` : `-${r.counter}`, '#ffb26b');
    }
    if (!scene && visible && (r.killed || r.counterKilled)) sfx('death');
    for (const st of r.statuses) {
      const u = unitById(state, st.id);
      if (u) setTimeout(() => popup(u.x, u.y, STATUS[st.kind].name, STATUS[st.kind].color), 300);
    }
    for (const id of r.levelUps) {
      const u = unitById(state, id);
      if (u) setTimeout(() => { popup(u.x, u.y, 'Rank up!', '#ffd54a'); if (seenNow(u)) sfx('levelup'); }, 500);
    }
    if (visible) await sleep((scene ? 300 : 450) * speed());
  } else if (act.kind === 'capture') {
    capture(state, unit);
    popup(unit.x, unit.y, 'Claimed!', colorOf(unit.player).light);
    if (seenNow(unit)) { sfx('capture'); await sleep(300 * speed()); }
  } else if (act.kind === 'heal') {
    const target = unitById(state, act.targetId);
    const amt = heal(state, unit, target);
    popup(target.x, target.y, `+${amt}`, '#7dff8a');
    if (seenNow(unit)) { sfx('heal'); await sleep(300 * speed()); }
  } else if (act.kind === 'shield') {
    const target = unitById(state, act.targetId);
    shield(state, unit, target);
    popup(target.x, target.y, 'Shielded', STATUS.shield.color);
    if (seenNow(unit)) { sfx('capture'); await sleep(350 * speed()); }
  } else if (act.kind === 'raise') {
    const sk = raise(state, unit, act.x, act.y);
    if (sk) popup(sk.x, sk.y, 'Risen!', '#c49af0');
    if (seenNow(unit)) { sfx('raise'); await sleep(400 * speed()); }
  } else {
    wait(state, unit);
  }
  if (state.winner !== null) showWinner();
}

function showWinner() {
  if (!$('#end-modal').hidden || showWinner.pending) return;
  const earned = awardBattle();
  showBattleXp(earned);
  autosave();
  const w = state.players[state.winner];
  const humans = state.players.filter(p => !p.ai);
  const youWon = humans.length === 1 ? !w.ai : true;
  $('#next-btn').hidden = true;
  if (state.mission) {
    const i = MISSIONS.findIndex(m => m.id === state.mission.id);
    const won = state.winner === 0;
    $('#end-title').textContent = won ? 'Mission complete!' : 'Mission failed';
    if (won) {
      if (!campaign.won.includes(state.mission.id)) { campaign.won.push(state.mission.id); saveCampaign(); }
      recordWin();
      const last = i === MISSIONS.length - 1;
      $('#end-text').textContent = last
        ? 'The Ashen Dragon has fallen and the Host scatters. Ember is safe. You have finished the campaign!'
        : `Victory on day ${state.turn}. The next mission is unlocked.`;
      if (!last) { $('#next-btn').hidden = false; $('#next-btn').onclick = () => { $('#end-modal').hidden = true; showBriefing(i + 1); }; }
    } else {
      $('#end-text').textContent = `${state.mission.failReason || 'Your army has been defeated.'} Try again?`;
    }
    $('#rematch-btn').textContent = won ? 'Replay mission' : 'Try again';
  } else {
    $('#end-title').textContent = humans.length === 1 ? (youWon ? 'Victory!' : 'Defeat') : `${w.name} wins!`;
    if (humans.length === 1 && youWon) recordWin();
    $('#end-text').textContent = `${w.name} rules the land after ${state.turn} days.`;
    $('#rematch-btn').textContent = 'Play again';
  }
  const good = state.mission ? state.winner === 0 : youWon;
  // Wins against the computer get a look that matches its difficulty: Legendary is the grandest.
  const ais = state.players.filter(p => p.ai);
  const tier = good && humans.length === 1 && ais.length
    ? ais.map(p => p.difficulty || 'normal').sort((a, b) => DIFF_ORDER.indexOf(a) - DIFF_ORDER.indexOf(b))[0] : '';
  setVictoryLook(tier);
  showWinner.pending = true;
  setTimeout(() => {
    showWinner.pending = false; if (!state) return; $('#end-modal').hidden = false;
    sfx(!good ? 'defeat' : tier === 'legendary' ? 'victoryLegendary' : tier === 'hard' ? 'victoryHard' : tier === 'easy' ? 'victoryEasy' : 'victory');
  }, 900);
  updateHud();
}

const VICTORY_LOOKS = {
  easy: { ribbon: 'Easy victory', count: 14 },
  normal: { ribbon: 'Normal victory', count: 28 },
  hard: { ribbon: '\u2605 Hard victory \u2605', title: 'Glorious Victory!', count: 44 },
  legendary: { ribbon: '\u265b Legendary victory \u265b', title: 'A Legend Is Born!', count: 64 },
};

/** Dresses the end screen for a win on Easy, Normal, Hard or Legendary ('' for no special look). */
function setVictoryLook(tier) {
  const look = VICTORY_LOOKS[tier];
  const modal = $('#end-modal'), fx = $('#end-fx'), ribbon = $('#end-ribbon');
  modal.dataset.tier = look ? tier : '';
  fx.innerHTML = '';
  ribbon.hidden = !look;
  if (!look) return;
  ribbon.textContent = look.ribbon;
  if (look.title && !state.mission) $('#end-title').textContent = look.title;
  for (let i = 0; i < look.count; i++) {
    const bit = document.createElement('i');
    bit.style.cssText = `--x:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * 3).toFixed(2)}s;` +
      `--t:${(2.4 + Math.random() * 2.2).toFixed(2)}s;--k:${i % 4};--w:${(Math.random() * 40 - 20).toFixed(0)}px`;
    fx.append(bit);
  }
}

// ---------------- Player input ----------------

function clearSelection() {
  Object.assign(ui, { mode: 'idle', selected: null, origin: null, reach: null, moveSet: null, attackSet: null, healSet: null, path: null, pendingTarget: null });
  if (state) refreshFog();
  ui.dangerSet = prefs.showDanger && state && !isAiTurn() ? enemyReach() : null;
  $('#action-menu').hidden = true;
  showForecast(null);
}

function enemyReach(only) {
  const set = new Set();
  const list = only ? [only] : state.units.filter(u => u.player !== state.current && visibleTo(u));
  for (const e of list) {
    const d = UNITS[e.type];
    const tiles = d.noMoveAttack && !only ? [{ x: e.x, y: e.y }] : [...reachable(state, e).values()];
    for (const t of tiles) {
      for (let dy = -d.range[1]; dy <= d.range[1]; dy++) for (let dx = -d.range[1]; dx <= d.range[1]; dx++) {
        const dd = Math.abs(dx) + Math.abs(dy);
        const x = t.x + dx, y = t.y + dy;
        if (dd >= d.range[0] && dd <= d.range[1] && x >= 0 && y >= 0 && x < state.width && y < state.height) set.add(key(x, y));
      }
    }
  }
  return set;
}

function tileFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / renderer.tile);
  const y = Math.floor((e.clientY - rect.top) / renderer.tile);
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return null;
  return { x, y };
}

canvas.addEventListener('pointermove', e => {
  if (!state || e.pointerType === 'touch') return;
  const t = tileFromEvent(e);
  if (!t || (ui.hover && ui.hover.x === t.x && ui.hover.y === t.y)) return;
  ui.hover = t;
  if (ui.mode === 'selected' && ui.reach && ui.moveSet.has(key(t.x, t.y))) ui.path = pathFrom(ui.reach, t.x, t.y);
  if (ui.mode === 'target' && !ui.pendingTarget) {
    const target = unitAt(state, t.x, t.y);
    const u = unitById(state, ui.selected);
    if (target && ui.attackSet.has(key(t.x, t.y))) showForecast(u, target, u); else showForecast(null);
  }
  updateInfo();
});
// A finger lifting off the screen also fires pointerleave, which used to close the info card straight after a tap.
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') return; ui.hover = null; updateInfo(); });
canvas.addEventListener('contextmenu', e => { e.preventDefault(); goBack(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    for (const m of document.querySelectorAll('.modal')) if (!m.hidden && m.id !== 'end-modal') { m.hidden = true; return; }
    goBack();
  }
});

let downAt = null;
canvas.addEventListener('pointerdown', e => {
  const wrap = $('#board-wrap');
  downAt = { x: e.clientX, y: e.clientY, left: wrap.scrollLeft, top: wrap.scrollTop, mouse: e.pointerType === 'mouse' && e.button === 0 };
});
// Drag with the mouse to scroll the map (touch screens scroll natively).
window.addEventListener('pointermove', e => {
  if (!downAt || !downAt.mouse || !(e.buttons & 1)) return;
  const dx = e.clientX - downAt.x, dy = e.clientY - downAt.y;
  if (Math.hypot(dx, dy) < 8) return;
  const wrap = $('#board-wrap');
  wrap.classList.add('dragging');
  wrap.scrollLeft = downAt.left - dx;
  wrap.scrollTop = downAt.top - dy;
});
window.addEventListener('pointerup', () => { setTimeout(() => $('#board-wrap').classList.remove('dragging'), 0); });
canvas.addEventListener('pointerup', e => {
  if (e.button === 2) return;
  if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10) return; // was a scroll/drag
  const t = tileFromEvent(e);
  if (t) onTileClick(t);
});

function onTileClick(t) {
  if (!state || ui.busy || state.winner !== null || isAiTurn()) return;
  ui.hover = t;
  const k = key(t.x, t.y);
  const here = knownUnitAt(t.x, t.y);
  const me = state.current;

  switch (ui.mode) {
    case 'idle':
    case 'inspect': {
      if (here && here.player === me && !here.done) return selectUnit(here);
      if (here && here.player !== me) {
        clearSelection();
        ui.mode = 'inspect';
        ui.attackSet = enemyReach(here);
        ui.moveSet = new Set([...reachable(state, here).keys()]);
        updateInfo();
        return;
      }
      if (canRecruitAt(state, me, t.x, t.y, hasWarden(state, me) ? null : 'warden') || (terrainAt(state, t.x, t.y) === 'castle' && ownerAt(state, t.x, t.y) === me && !unitAt(state, t.x, t.y))) {
        clearSelection();
        return openRecruit(t);
      }
      clearSelection();
      updateInfo();
      return;
    }
    case 'selected': {
      const unit = unitById(state, ui.selected);
      if (ui.moveSet.has(k)) return moveSelected(unit, t);
      // Tapping a red enemy attacks it: from where the unit stands if it can, otherwise from the best tile in reach.
      if (here && isEnemy(here, unit) && ui.attackSet.has(k)) {
        const spot = attackSpot(unit, here);
        if (spot) return moveSelected(unit, spot, here);
      }
      if (here && here.player === me && !here.done) return selectUnit(here);
      clearSelection();
      updateInfo();
      return;
    }
    case 'action': {
      // Tapping anywhere else finishes the unit where it stands.
      const unit = unitById(state, ui.selected);
      return performPlayerAct(unit, { kind: 'wait' });
    }
    case 'target': {
      const unit = unitById(state, ui.selected);
      if (here && ui.attackSet.has(k)) {
        if (ui.pendingTarget && ui.pendingTarget.id === here.id) {
          return performPlayerAct(unit, { kind: 'attack', targetId: here.id });
        }
        ui.pendingTarget = here;
        showForecast(unit, here, unit);
        return;
      }
      return backToActions();
    }
    case 'heal': {
      const unit = unitById(state, ui.selected);
      if (here && ui.healSet.has(k)) return performPlayerAct(unit, { kind: 'heal', targetId: here.id });
      return backToActions();
    }
    case 'shield': {
      const unit = unitById(state, ui.selected);
      if (here && ui.healSet.has(k)) return performPlayerAct(unit, { kind: 'shield', targetId: here.id });
      return backToActions();
    }
    case 'raise': {
      const unit = unitById(state, ui.selected);
      if (ui.healSet.has(k)) return performPlayerAct(unit, { kind: 'raise', x: t.x, y: t.y });
      return backToActions();
    }
  }
}

/** Under fog, unseen enemies do not block planned moves (the unit is ambushed instead). */
const fogBlocks = () => (ui.vis ? e => visibleTo(e) : undefined);

function selectUnit(unit) {
  clearSelection();
  sfx('select');
  ui.snap = snapshot();
  const { reach, list } = destinations(state, unit, fogBlocks());
  ui.mode = 'selected';
  ui.selected = unit.id;
  ui.origin = { x: unit.x, y: unit.y };
  ui.reach = reach;
  ui.moveSet = new Set(list.map(n => key(n.x, n.y)));
  // Show what could be attacked from anywhere reachable.
  const atk = new Set();
  for (const n of list) for (const e of attackTargets(state, unit, n.x, n.y, n.x !== unit.x || n.y !== unit.y)) if (visibleTo(e)) atk.add(key(e.x, e.y));
  ui.attackSet = atk;
  updateInfo();
}

/** Where the unit should stand to attack target: stay put if possible, else the safest reachable tile. */
function attackSpot(unit, target) {
  if (attackTargets(state, unit).some(e => e.id === target.id)) return { x: unit.x, y: unit.y };
  let best = null;
  for (const k of ui.moveSet) {
    const [x, y] = k.split(',').map(Number);
    if (!attackTargets(state, unit, x, y, true).some(e => e.id === target.id)) continue;
    const def = terrainBonus(unit.type, terrainAt(state, x, y)).def;
    const f = forecast(state, unit, target, { x, y });
    const score = def - f.counter - ui.reach.get(k).cost * 0.1;
    if (!best || score > best.score) best = { x, y, score };
  }
  return best;
}

function startTargeting(unit, targets, pending = null) {
  ui.mode = 'target';
  ui.attackSet = new Set(targets.map(e => key(e.x, e.y)));
  $('#action-menu').hidden = true;
  const pick = pending && targets.find(e => e.id === pending.id) || (targets.length === 1 ? targets[0] : null);
  if (pick) { ui.pendingTarget = pick; showForecast(unit, pick, unit); }
}

async function moveSelected(unit, t, target = null) {
  let path = pathFrom(ui.reach, t.x, t.y);
  // Ambush: walking into an unseen enemy stops the unit on the last free tile before it.
  let ambusher = null;
  const hit = path.findIndex((p, i) => i > 0 && unitAt(state, p.x, p.y) && isEnemy(unitAt(state, p.x, p.y), unit));
  if (hit > 0) {
    ambusher = unitAt(state, path[hit].x, path[hit].y);
    let stop = hit - 1;
    while (stop > 0 && unitAt(state, path[stop].x, path[stop].y)) stop--;
    path = path.slice(0, stop + 1);
  }
  const end = path[path.length - 1];
  ui.moveSet = null; ui.attackSet = null; ui.path = null;
  ui.busy = true;
  await animateMove(unit, path);
  const wasMoved = unit.moved;
  moveUnit(state, unit, end.x, end.y);
  ui.originMoved = wasMoved;
  ui.busy = false;
  if (ambusher) {
    refreshFog();
    sfx('ambush');
    banner('Ambush!', `A hidden ${UNITS[ambusher.type].name} blocks the way`, 1500);
    ui.originMoved = true; // no taking the move back once the enemy has been found
    ui.snap = null;
    clearUndo();
    ui.origin = { x: end.x, y: end.y };
    unit.moved = true;
  }
  openActions(unit);
  if (target && !ambusher) {
    const targets = attackTargets(state, unit).filter(visibleTo);
    if (targets.some(e => e.id === target.id)) startTargeting(unit, targets, target);
  }
}

function openActions(unit) {
  ui.mode = 'action';
  ui.hover = { x: unit.x, y: unit.y };
  updateInfo();
  ui.attackSet = null; ui.healSet = null; ui.pendingTarget = null;
  showForecast(null);
  const menu = $('#action-menu');
  menu.innerHTML = '';
  const add = (label, fn, primary) => {
    const b = document.createElement('button');
    b.className = 'btn' + (primary ? ' primary' : '');
    b.textContent = label;
    b.onclick = ev => { ev.stopPropagation(); fn(); };
    menu.append(b);
  };
  refreshFog();
  const targets = attackTargets(state, unit).filter(visibleTo);
  const heals = healTargets(state, unit);
  const graves = raiseTargets(state, unit).filter(g => !ui.vis || ui.vis.has(key(g.x, g.y)));
  if (targets.length) add('Attack', () => startTargeting(unit, targets), true);
  if (canCapture(state, unit)) add(terrainAt(state, unit.x, unit.y) === 'castle' ? 'Claim castle' : 'Claim village', () => performPlayerAct(unit, { kind: 'capture' }), !targets.length);
  if (heals.length) add('Heal', () => {
    ui.mode = 'heal';
    ui.healSet = new Set(heals.map(e => key(e.x, e.y)));
    menu.hidden = true;
  });
  const guards = shieldTargets(state, unit);
  if (guards.length) add('Shield', () => {
    ui.mode = 'shield';
    ui.healSet = new Set(guards.map(g => key(g.x, g.y)));
    menu.hidden = true;
  });
  if (graves.length) add('Raise', () => {
    ui.mode = 'raise';
    ui.healSet = new Set(graves.map(g => key(g.x, g.y)));
    menu.hidden = true;
  });
  // A grave is next to the Wizard but the army is full: say why Raise isn't offered.
  if (!graves.length && gravesNear(state, unit).some(g => !ui.vis || ui.vis.has(key(g.x, g.y)))) {
    const b = document.createElement('button');
    b.className = 'btn'; b.disabled = true;
    b.textContent = `Raise: army full (${UNIT_CAP}/${UNIT_CAP})`;
    menu.append(b);
  }
  // Nothing left to do here: the unit finishes by itself (there is no Wait button).
  if (!menu.children.length) {
    menu.hidden = true;
    performPlayerAct(unit, { kind: 'wait' });
    return;
  }
  add('Undo move', cancelMove);

  // Position near the unit, inside the board area.
  const wrap = $('#board-wrap');
  const T = renderer.tile;
  const cr = canvas.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
  menu.hidden = false;
  let left = cr.left - wr.left + wrap.scrollLeft + (unit.x + 1) * T + 6;
  let top = cr.top - wr.top + wrap.scrollTop + unit.y * T;
  const mw = menu.offsetWidth, mh = menu.offsetHeight;
  if (left + mw > wrap.scrollLeft + wrap.clientWidth) left = cr.left - wr.left + wrap.scrollLeft + unit.x * T - mw - 6;
  top = Math.min(top, wrap.scrollTop + wrap.clientHeight - mh - 4);
  menu.style.left = `${Math.max(wrap.scrollLeft + 4, left)}px`;
  menu.style.top = `${Math.max(wrap.scrollTop + 4, top)}px`;
}

function backToActions() {
  const unit = unitById(state, ui.selected);
  if (unit) openActions(unit);
}

function cancelMove() {
  sfx('cancel');
  const unit = unitById(state, ui.selected);
  if (unit && ui.origin) {
    unit.x = ui.origin.x; unit.y = ui.origin.y;
    unit.moved = !!ui.originMoved;
  }
  clearSelection();
  if (unit) selectUnit(unit);
}

function goBack() {
  if (!state || ui.busy) return;
  if (['target', 'heal', 'raise', 'shield'].includes(ui.mode)) return backToActions();
  if (ui.mode === 'action') return cancelMove();
  clearSelection();
  updateInfo();
}

async function performPlayerAct(unit, act) {
  if (act.kind === 'attack') clearUndo(); else pushUndo(ui.snap);
  ui.snap = null;
  $('#action-menu').hidden = true;
  showForecast(null);
  ui.busy = true;
  ui.attackSet = null; ui.healSet = null; ui.pendingTarget = null; ui.mode = 'busy';
  await resolveAct(unit, act);
  ui.busy = false;
  clearSelection();
  updateHud();
  // Hit and run: Cavalry can move again after attacking.
  const again = unitById(state, unit.id);
  if (again && again.retreat && state.winner === null) {
    banner('Hit and run!', `Move up to ${again.retreat} tiles, or tap it to stay`, 1600);
    selectUnit(again);
  }
}

// ---------------- Recruiting ----------------

// Phones fire a "click" after a tap lands, which can hit the window that the tap just opened.
// Taps on the recruit window are ignored for a moment after it opens, and buying takes two steps:
// choose a unit, then press Buy.
let recruitOpenedAt = 0;
let recruitChoice = null;

function openRecruit(t) {
  const me = state.current;
  const list = $('#recruit-list');
  list.innerHTML = '';
  const gold = state.players[me].gold;
  const full = unitCount(state, me) >= UNIT_CAP;
  $('#recruit-meta').textContent = `${gold} gold · ${unitCount(state, me)}/${UNIT_CAP} units`;
  ui.hover = null;
  ui.pendingTarget = null;
  updateInfo();
  recruitChoice = null;
  const buy = $('#recruit-buy');
  const refreshBuy = () => {
    buy.disabled = !recruitChoice;
    buy.textContent = recruitChoice ? `Buy ${UNITS[recruitChoice].name} for ${unitCost(state, me, recruitChoice)} gold` : 'Choose a unit to buy';
    for (const card of list.querySelectorAll('.unit-card')) card.classList.toggle('chosen', card.dataset.type === recruitChoice);
  };
  const occupied = !!unitAt(state, t.x, t.y);
  for (const type of hireable(state, me)) {
    const d = UNITS[type];
    const cost = unitCost(state, me, type);
    const b = document.createElement('button');
    b.className = 'unit-card';
    b.dataset.type = type;
    b.disabled = cost > gold || (full && type !== 'warden') || occupied;
    b.append(portrait(document.createElement('canvas'), type, me, 'plain'));
    b.insertAdjacentHTML('beforeend', `<div class="name"><span>${d.name}</span><span class="cost">${cost}</span></div>
      <div class="meta">ATK ${d.atk[0]}-${d.atk[1]} DEF ${d.def} MOV ${d.move} RNG ${d.range[0] === d.range[1] ? d.range[0] : d.range.join('-')}</div>
      <div class="blurb">${d.blurb}</div>
      <div class="perks">${perkText(type)}</div>`);
    b.onclick = () => {
      if (performance.now() - recruitOpenedAt < 450) return;
      recruitChoice = type;
      sfx('select');
      refreshBuy();
    };
    list.append(b);
  }
  buy.onclick = () => {
    if (!recruitChoice || performance.now() - recruitOpenedAt < 450) return;
    const before = snapshot();
    const u = recruit(state, recruitChoice, t.x, t.y);
    if (u) pushUndo(before);
    if (u) { popup(u.x, u.y, UNITS[u.type].name, '#fff'); sfx('coin'); }
    $('#recruit-modal').hidden = true;
    updateHud();
  };
  refreshBuy();
  if (full) list.insertAdjacentHTML('afterbegin', '<p class="muted" style="grid-column:1/-1">You have reached the unit limit.</p>');
  recruitOpenedAt = performance.now();
  $('#recruit-modal').hidden = false;
  list.scrollTop = 0;
}

// ---------------- Buttons ----------------

$('#end-turn').onclick = () => {
  if (!isAiTurn()) return doEndTurn();
  // During a computer turn this button skips the rest of its animations.
  if (state.winner !== null || ui.skipAiTurn) return;
  ui.skipAiTurn = true;
  ui.anim = null; ui.lunge = null;
  skipBattle();
  updateHud();
};
$('#menu-btn').onclick = () => {
  $('#fast-ai').checked = prefs.fastAi;
  $('#skip-ai').checked = prefs.skipAi;
  $('#show-danger').checked = prefs.showDanger;
  $('#battle-scenes').checked = prefs.battleScenes;
  $('#atmosphere').checked = prefs.atmosphere;
  $('#music-toggle').checked = prefs.music;
  $('#sfx-toggle').checked = prefs.sfx;
  updatePlayers();
  $('#menu-modal').hidden = false;
};
$('#fast-ai').onchange = e => { prefs.fastAi = e.target.checked; savePrefs(); };
$('#skip-ai').onchange = e => { prefs.skipAi = e.target.checked; savePrefs(); if (state) updateHud(); };
$('#show-danger').onchange = e => { prefs.showDanger = e.target.checked; savePrefs(); if (ui.mode === 'idle') clearSelection(); };
$('#atmosphere').onchange = e => { prefs.atmosphere = e.target.checked; savePrefs(); if (state) updateHud(); };
$('#battle-scenes').onchange = e => { prefs.battleScenes = e.target.checked; savePrefs(); };
$('#music-toggle').onchange = e => { prefs.music = e.target.checked; savePrefs(); applyAudioPrefs(); };
$('#sfx-toggle').onchange = e => { prefs.sfx = e.target.checked; savePrefs(); applyAudioPrefs(); };
for (const btn of document.querySelectorAll('[data-close]')) btn.onclick = () => { btn.closest('.modal').hidden = true; };
for (const m of document.querySelectorAll('.modal')) m.addEventListener('click', e => { if (e.target === m && m.id !== 'end-modal' && performance.now() - recruitOpenedAt > 450) m.hidden = true; });

function toTitle() {
  if (state?.mission) setup.tab = 'campaign';
  state = null;
  $('#menu-modal').hidden = true;
  $('#end-modal').hidden = true;
  $('#game').hidden = true;
  $('#start').hidden = false;
  document.body.classList.remove('in-game');
  playMusic('title');
  renderStart();
}
$('#quit-btn').onclick = toTitle;
$('#title-btn').onclick = toTitle;
$('#rematch-btn').onclick = () => {
  const map = findMap(state.mapId);
  if (!map) return toTitle();
  const players = state.players.map(p => ({ name: p.name, ai: p.ai, difficulty: p.difficulty }));
  startGame(createGame(map, players, (Math.random() * 2 ** 31) | 0, { fog: state.fog }));
};

renderStart();

// Expose for debugging and automated checks.
window.__ember = { get state() { return state; }, ui: () => ui, applyAction, startMission, showEditor, showWinner, openActions };

// ---------------- Install as an app ----------------
// The service worker keeps the game on the device for offline play once it is added to the home screen.
// It only runs where the game is served as its own site (not inside a preview frame).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      // An installed app is often resumed rather than reopened, so look for updates whenever it comes back.
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => { /* not available here */ });
  });
  // A new version has taken over: restart into it. On the title screen do it at once; in a battle,
  // offer a button so play isn't interrupted (the battle is saved for Continue either way).
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    const reload = () => {
      if (reloading) return;
      reloading = true;
      if (state) autosave();
      location.reload();
    };
    if (!$('#start').hidden) { reload(); return; }
    const b = document.createElement('button');
    b.className = 'btn gold update-btn';
    b.textContent = 'New version ready: tap to update';
    // React on release as well as click, so a tap still counts if the finger slides a little.
    b.addEventListener('click', reload);
    b.addEventListener('pointerup', reload);
    document.body.append(b);
  });
}

// Pay out rewards for past victories once, after the title screen is up.
setTimeout(() => { welcomeBack(); if (!$('#start').hidden) renderStart(); }, 600);
