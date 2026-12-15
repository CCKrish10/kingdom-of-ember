// Ruler progression: XP from battles, levels, and reward chests. Everything it unlocks is cosmetic.
// Pure functions over a plain object, so it is easy to test and to keep in localStorage.
import { LEVEL_UNLOCKS, CHEST_POOL, ITEM_BY_ID, isDefault } from './skins.js';
const SKIN_BY_ID = ITEM_BY_ID;

export const XP_RULES = { win: 100, loss: 25, quick: 30, quickDays: 12, flawless: 20, village: 5, firstWin: 50 };
export const DIFF_MULT = { easy: 0.75, normal: 1, hard: 1.5, legendary: 2 };
/** Legendary is harder than Hard, so it counts for every Hard feat too. */
export const atLeastHard = d => d === 'hard' || d === 'legendary';

/** XP needed to go from `level` to the next one. */
export const need = level => 500 + 100 * (level - 1);

export function freshProgress() {
  return { xp: 0, level: 1, chests: 0, offer: null, owned: [], equipped: {}, hardWins: 0, legendaryWins: 0, battles: 0, backPaid: false, stats: freshStats() };
}

/** Running totals for feats that unlock cosmetics. */
export function freshStats() {
  return { wins: 0, raised: 0, trebKills: 0, blocks: 0, mapsWon: [], hardMissions: [] };
}

/** Fills in anything missing from an older or damaged save. */
export function normalize(p) {
  const f = freshProgress();
  const out = { ...f, ...(p && typeof p === 'object' ? p : {}) };
  out.owned = Array.isArray(out.owned) ? out.owned.filter(id => SKIN_BY_ID[id]) : [];
  out.equipped = out.equipped && typeof out.equipped === 'object' ? out.equipped : {};
  for (const [type, id] of Object.entries(out.equipped)) if (!owns(out, id) || !id.startsWith(`${type}:`)) delete out.equipped[type];
  for (const k of ['xp', 'level', 'chests', 'hardWins', 'legendaryWins', 'battles']) out[k] = Math.max(k === 'level' ? 1 : 0, Math.floor(Number(out[k]) || 0));
  if (!Array.isArray(out.offer) || !out.offer.every(id => SKIN_BY_ID[id])) out.offer = null;
  const st = out.stats && typeof out.stats === 'object' ? out.stats : {};
  out.stats = freshStats();
  for (const k of ['wins', 'raised', 'trebKills', 'blocks']) out.stats[k] = Math.max(0, Math.floor(Number(st[k]) || 0));
  for (const k of ['mapsWon', 'hardMissions']) out.stats[k] = Array.isArray(st[k]) ? st[k].filter(x => typeof x === 'string') : [];
  return out;
}

export function owns(p, id) {
  const s = SKIN_BY_ID[id];
  return !!s && (isDefault(id) || p.owned.includes(id));
}

/**
 * XP lines for one finished battle. `r` = { won, difficulty (null when there is no computer
 * ruler), days, lost (units you lost), villages (held at the end), firstWin, firstHard, firstLegendary }.
 */
export function battleXp(r) {
  if (!r.won) return { lines: [['Battle fought', XP_RULES.loss]], total: XP_RULES.loss };
  const lines = [['Victory', XP_RULES.win]];
  const mult = DIFF_MULT[r.difficulty] ?? 1;
  const label = { easy: 'Easy', hard: 'Hard', legendary: 'Legendary' }[r.difficulty];
  if (mult !== 1) lines.push([`${label} difficulty (×${mult})`, Math.round(XP_RULES.win * (mult - 1))]);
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
  if (r.won && atLeastHard(r.difficulty)) {
    p.hardWins += 1;
    if (r.firstHard && giveChest(p)) gained.chests += 1;
    if (r.mapId === 'dragonspine') { give('dragon:bone'); give('title:dragonslayer'); }
    if (r.mapId === 'highland') give('pikeman:rusted');
    if (r.mapId === 'twinlakes') give('title:bridgebreaker');
    if (p.hardWins >= 10) give('footman:gilded');
  }
  if (r.won && r.difficulty === 'legendary') {
    p.legendaryWins += 1;
    if (r.firstLegendary && giveChest(p)) gained.chests += 1;
    give('title:legend');
    if (p.legendaryWins >= 3) give('warden:legend');
    if (p.legendaryWins >= 5) give('banner:legend');
  }
  if (r.campaignDone) { give('warden:night'); give('title:ashenbane'); }
  // Feats. `r` may also hold raised, trebKills, blocks (this battle), kingLow, snow, isMission,
  // and the lists of skirmish map ids and mission ids.
  const st = p.stats || (p.stats = freshStats());
  st.raised += r.raised || 0; st.trebKills += r.trebKills || 0; st.blocks += r.blocks || 0;
  if (st.raised >= 25) give('crest:skull');
  if (st.trebKills >= 20) { give('trebuchet:blackwood'); give('title:siege'); }
  if (st.blocks >= 50) give('title:shieldbearer');
  if (r.won && r.difficulty) {
    st.wins += 1;
    if (r.isMission) { if (atLeastHard(r.difficulty) && !st.hardMissions.includes(r.mapId)) st.hardMissions.push(r.mapId); }
    else if (!st.mapsWon.includes(r.mapId)) st.mapsWon.push(r.mapId);
    if (r.kingLow) give('crest:phoenix');
    if (r.snow) give('bowman:snow');
    if (r.days <= 8) give('title:swift');
    if (atLeastHard(r.difficulty) && r.lost === 0) give('title:unyielding');
    if (p.hardWins >= 5) give('warden:iron');
    if (st.wins >= 25) give('banner:ivory');
    if (st.wins >= 50) give('title:kingmaker');
    if (r.mapIds?.length && r.mapIds.every(id => st.mapsWon.includes(id))) give('title:marches');
    if (r.missionIds?.length && r.missionIds.every(id => st.hardMissions.includes(id))) give('dragon:void');
  }
  return { xp, gained };
}

/**
 * The item inside the next chest: one random chest item the player doesn't own yet. It is decided
 * once and kept (as a one-item `offer`) until the chest is opened, so it can't be re-rolled.
 */
export function chestOffer(p, rng = Math.random) {
  if (p.offer?.length === 1 && !owns(p, p.offer[0])) return p.offer;
  const pool = chestPoolLeft(p);
  p.offer = pool.length ? [pool[Math.floor(rng() * pool.length)]] : [];
  return p.offer;
}

/**
 * Every level-up earns a chest (while the chest pool lasts). If a player has fewer chest items
 * plus unopened chests than their levels earned, a chest went missing (for example a pick that
 * never saved), so give it back. Safe to run on every load. Returns how many were restored.
 */
export function restoreLostChests(p) {
  const fromChests = p.owned.filter(id => CHEST_POOL.includes(id)).length;
  let missing = (p.level - 1) - fromChests - p.chests;
  let restored = 0;
  // The reward lost to the save bug in December 2026 was the Forest Green banner: give that back first.
  if (missing > 0 && grant(p, 'banner:forest')) { missing -= 1; restored += 1; }
  const room = chestPoolLeft(p).length - p.chests;
  const add = Math.max(0, Math.min(missing, room));
  p.chests += add;
  return restored + add;
}

/** Opens a chest and keeps the item inside. */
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
    if (atLeastHard(wins[id])) {
      p.hardWins += 1;
      if (giveChest(p)) gained.chests += 1;
      if (id === 'dragonspine') { give('dragon:bone'); give('title:dragonslayer'); }
      if (id === 'highland') give('pikeman:rusted');
      if (id === 'twinlakes') give('title:bridgebreaker');
    }
  }
  const legendary = ids.filter(id => wins[id] === 'legendary').length;
  if (legendary) { p.legendaryWins += legendary; give('title:legend'); }
  if (p.legendaryWins >= 3) give('warden:legend');
  if (p.legendaryWins >= 5) give('banner:legend');
  if (p.hardWins >= 10) give('footman:gilded');
  if (missionIds.length && missionIds.every(id => missionsWon.includes(id))) { give('warden:night'); give('title:ashenbane'); }
  p.battles += ids.length;
  const lv = addXp(p, xp);
  gained.levels = lv.levels; gained.unlocked.push(...lv.unlocked); gained.chests += lv.chests;
  return { wins: ids.length, hard: ids.filter(id => atLeastHard(wins[id])).length, xp, gained };
}
