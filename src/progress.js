// Ruler progression: XP from battles, levels, and reward chests. Everything it unlocks is cosmetic.
// Pure functions over a plain object, so it is easy to test and to keep in localStorage.
import { LEVEL_UNLOCKS, CHEST_POOL, ITEM_BY_ID, isDefault } from './skins.js';
const SKIN_BY_ID = ITEM_BY_ID;

export const XP_RULES = { win: 100, loss: 25, quick: 30, quickDays: 12, flawless: 20, village: 5, firstWin: 50 };
export const DIFF_MULT = { easy: 0.75, normal: 1, hard: 1.5 };

/** XP needed to go from `level` to the next one. */
export const need = level => 500 + 100 * (level - 1);

export function freshProgress() {
  return { xp: 0, level: 1, chests: 0, offer: null, owned: [], equipped: {}, hardWins: 0, battles: 0, backPaid: false };
}

/** Fills in anything missing from an older or damaged save. */
export function normalize(p) {
  const f = freshProgress();
  const out = { ...f, ...(p && typeof p === 'object' ? p : {}) };
  out.owned = Array.isArray(out.owned) ? out.owned.filter(id => SKIN_BY_ID[id]) : [];
  out.equipped = out.equipped && typeof out.equipped === 'object' ? out.equipped : {};
  for (const [type, id] of Object.entries(out.equipped)) if (!owns(out, id) || !id.startsWith(`${type}:`)) delete out.equipped[type];
  for (const k of ['xp', 'level', 'chests', 'hardWins', 'battles']) out[k] = Math.max(k === 'level' ? 1 : 0, Math.floor(Number(out[k]) || 0));
  if (!Array.isArray(out.offer) || !out.offer.every(id => SKIN_BY_ID[id])) out.offer = null;
  return out;
}

export function owns(p, id) {
  const s = SKIN_BY_ID[id];
  return !!s && (isDefault(id) || p.owned.includes(id));
}

/**
 * XP lines for one finished battle. `r` = { won, difficulty (null when there is no computer
 * ruler), days, lost (units you lost), villages (held at the end), firstWin, firstHard }.
 */
export function battleXp(r) {
  if (!r.won) return { lines: [['Battle fought', XP_RULES.loss]], total: XP_RULES.loss };
  const lines = [['Victory', XP_RULES.win]];
  const mult = DIFF_MULT[r.difficulty] ?? 1;
  if (mult !== 1) lines.push([`${r.difficulty === 'hard' ? 'Hard' : 'Easy'} difficulty (×${mult})`, Math.round(XP_RULES.win * (mult - 1))]);
  if (r.days <= XP_RULES.quickDays) lines.push([`Quick win (day ${XP_RULES.quickDays} or sooner)`, XP_RULES.quick]);
  if (r.lost === 0) lines.push(['No units lost', XP_RULES.flawless]);
  if (r.villages > 0) lines.push([`Villages held: ${r.villages} × ${XP_RULES.village}`, r.villages * XP_RULES.village]);
  if (r.firstWin) lines.push(['First win here', XP_RULES.firstWin]);
  return { lines, total: lines.reduce((a, [, n]) => a + n, 0) };
}

/** Chest-only items the player hasn't got yet. */
export const chestPoolLeft = p => CHEST_POOL.filter(id => !owns(p, id));

/** Adds XP, levelling up as many times as it reaches. Returns what was gained. */
export function addXp(p, amount) {
  const gained = { levels: [], unlocked: [], chests: 0 };
  p.xp += amount;
  while (p.xp >= need(p.level)) {
    p.xp -= need(p.level);
    p.level += 1;
    gained.levels.push(p.level);
    for (const id of LEVEL_UNLOCKS[p.level] || []) if (grant(p, id)) gained.unlocked.push(id);
    if (giveChest(p)) gained.chests += 1;
  }
  return gained;
}

/** Adds a chest if there is still something to find in one. */
export function giveChest(p) {
  if (chestPoolLeft(p).length <= p.chests) return false;
  p.chests += 1;
  return true;
}

export function grant(p, id) {
  if (!SKIN_BY_ID[id] || owns(p, id)) return false;
  p.owned.push(id);
  return true;
}

/** Records a battle and returns everything it earned. `r` as for battleXp, plus mapId and campaignDone. */
export function recordBattle(p, r) {
  const xp = battleXp(r);
  p.battles += 1;
  const gained = addXp(p, xp.total);
  const give = id => { if (grant(p, id)) gained.unlocked.push(id); };
  if (r.won && r.difficulty === 'hard') {
    p.hardWins += 1;
    if (r.firstHard && giveChest(p)) gained.chests += 1;
    if (r.mapId === 'dragonspine') { give('dragon:bone'); give('title:dragonslayer'); }
    if (r.mapId === 'highland') give('pikeman:rusted');
    if (r.mapId === 'twinlakes') give('title:bridgebreaker');
    if (p.hardWins >= 10) give('footman:gilded');
  }
  if (r.campaignDone) { give('warden:night'); give('title:ashenbane'); }
  return { xp, gained };
}

/** The three (or fewer) items offered by the next chest. Kept until one is picked. */
export function chestOffer(p, rng = Math.random) {
  if (p.offer && p.offer.every(id => !owns(p, id))) return p.offer;
  const pool = chestPoolLeft(p);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  p.offer = pool.slice(0, 3);
  return p.offer;
}

/** Opens a chest by picking one of its offered skins. */
export function pickFromChest(p, id) {
  if (p.chests < 1 || !p.offer?.includes(id)) return false;
  grant(p, id);
  p.chests -= 1;
  p.offer = null;
  return true;
}


/**
 * One-time back-pay for wins recorded before progression existed. `best` maps a map or mission id
 * to the hardest difficulty won on; `missionsWon` lists finished missions; `missionIds` is the
 * whole campaign. Each recorded win counts as a normal win with its difficulty and first-win
 * bonus. Returns null when there was nothing to pay or it was already paid.
 */
export function backPay(p, { best = {}, missionsWon = [], missionIds = [] }) {
  if (p.backPaid) return null;
  p.backPaid = true;
  const wins = { ...best };
  for (const id of missionsWon) if (!wins[id]) wins[id] = 'normal';
  const ids = Object.keys(wins).filter(id => DIFF_MULT[wins[id]] !== undefined);
  if (!ids.length) return null;
  const gained = { levels: [], unlocked: [], chests: 0 };
  const give = id => { if (grant(p, id)) gained.unlocked.push(id); };
  let xp = 0;
  for (const id of ids) {
    xp += Math.round(XP_RULES.win * DIFF_MULT[wins[id]]) + XP_RULES.firstWin;
    if (wins[id] === 'hard') {
      p.hardWins += 1;
      if (giveChest(p)) gained.chests += 1;
      if (id === 'dragonspine') { give('dragon:bone'); give('title:dragonslayer'); }
      if (id === 'highland') give('pikeman:rusted');
      if (id === 'twinlakes') give('title:bridgebreaker');
    }
  }
  if (p.hardWins >= 10) give('footman:gilded');
  if (missionIds.length && missionIds.every(id => missionsWon.includes(id))) { give('warden:night'); give('title:ashenbane'); }
  p.battles += ids.length;
  const lv = addXp(p, xp);
  gained.levels = lv.levels; gained.unlocked.push(...lv.unlocked); gained.chests += lv.chests;
  return { wins: ids.length, hard: ids.filter(id => wins[id] === 'hard').length, xp, gained };
}
