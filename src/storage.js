// Saved data lives in this browser under "ember-…" keys. Older versions of the game used
// "stonefield-…" keys, so copy those across once so nobody loses their saves or progress.
const NAMES = ['save', 'prefs', 'campaign', 'maps', 'slots'];
try {
  for (const n of NAMES) {
    const oldKey = `stonefield-${n}-v1`, newKey = `ember-${n}-v1`;
    const old = localStorage.getItem(oldKey);
    if (old !== null && localStorage.getItem(newKey) === null) localStorage.setItem(newKey, old);
  }
} catch { /* storage unavailable: nothing to move */ }
