// Sound effects and chiptune music, synthesised live with the Web Audio API (no audio files).
// All tunes here are original.

let ctx = null;
let master = null;
let musicBus = null;
let sfxBus = null;
const settings = { muted: false, music: true, sfx: true };

/** Browsers only allow audio after a tap or key press, so this is called from the first input. */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.32;
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.5;
    sfxBus.connect(master);
    applySettings();
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (wantedSong && !playing) startSong(wantedSong);
}

export function setAudio(next) {
  Object.assign(settings, next);
  applySettings();
}
export const audioSettings = () => ({ ...settings });

function applySettings() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(settings.muted ? 0 : 1, t, 0.02);
  musicBus.gain.setTargetAtTime(settings.music ? 0.32 : 0, t, 0.05);
  sfxBus.gain.setTargetAtTime(settings.sfx ? 0.5 : 0, t, 0.02);
}

const hz = midi => 440 * 2 ** ((midi - 69) / 12);

function tone(bus, { type = 'square', f0, f1 = f0, at = 0, dur = 0.1, vol = 0.3, attack = 0.004, release = 0.05 }) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.setValueAtTime(vol, t + Math.max(attack, dur - release));
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.02);
}

let noiseBuf = null;
function noise(bus, { at = 0, dur = 0.12, vol = 0.3, cutoff = 4000, type = 'lowpass' }) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

const SFX = {
  select: () => tone(sfxBus, { f0: 880, f1: 1320, dur: 0.06, vol: 0.18 }),
  cancel: () => tone(sfxBus, { f0: 660, f1: 330, dur: 0.08, vol: 0.16 }),
  step: () => noise(sfxBus, { dur: 0.04, vol: 0.12, cutoff: 1800 }),
  swing: () => noise(sfxBus, { dur: 0.12, vol: 0.18, cutoff: 3000, type: 'bandpass' }),
  hit: () => { noise(sfxBus, { dur: 0.18, vol: 0.4, cutoff: 2500 }); tone(sfxBus, { f0: 220, f1: 70, dur: 0.16, vol: 0.25 }); },
  arrow: () => tone(sfxBus, { type: 'triangle', f0: 1600, f1: 500, dur: 0.12, vol: 0.2 }),
  magic: () => [0, 4, 7, 12].forEach((n, i) => tone(sfxBus, { type: 'triangle', f0: hz(76 + n), at: i * 0.04, dur: 0.12, vol: 0.18 })),
  boom: () => { noise(sfxBus, { dur: 0.45, vol: 0.5, cutoff: 600 }); tone(sfxBus, { f0: 120, f1: 40, dur: 0.4, vol: 0.3 }); },
  fire: () => noise(sfxBus, { dur: 0.5, vol: 0.35, cutoff: 1200, type: 'bandpass' }),
  death: () => [0, -3, -6, -12].forEach((n, i) => tone(sfxBus, { f0: hz(64 + n), at: i * 0.08, dur: 0.1, vol: 0.2 })),
  capture: () => [0, 4, 7, 12].forEach((n, i) => tone(sfxBus, { f0: hz(72 + n), at: i * 0.07, dur: 0.1, vol: 0.18 })),
  coin: () => { tone(sfxBus, { f0: hz(83), dur: 0.07, vol: 0.18 }); tone(sfxBus, { f0: hz(88), at: 0.07, dur: 0.18, vol: 0.18 }); },
  heal: () => [0, 5, 9, 12, 17].forEach((n, i) => tone(sfxBus, { type: 'triangle', f0: hz(72 + n), at: i * 0.05, dur: 0.14, vol: 0.16 })),
  levelup: () => [0, 4, 7, 12, 16, 19].forEach((n, i) => tone(sfxBus, { f0: hz(72 + n), at: i * 0.06, dur: 0.09, vol: 0.16 })),
  poison: () => [0, 1, 0, 1].forEach((n, i) => tone(sfxBus, { type: 'sawtooth', f0: hz(55 + n), at: i * 0.07, dur: 0.07, vol: 0.1 })),
  slow: () => tone(sfxBus, { type: 'triangle', f0: 700, f1: 200, dur: 0.3, vol: 0.18 }),
  raise: () => [0, 3, 6, 9, 12].forEach((n, i) => tone(sfxBus, { type: 'sawtooth', f0: hz(48 + n), at: i * 0.09, dur: 0.16, vol: 0.12 })),
  turn: () => { tone(sfxBus, { f0: hz(67), dur: 0.1, vol: 0.16 }); tone(sfxBus, { f0: hz(74), at: 0.11, dur: 0.18, vol: 0.16 }); },
  ambush: () => [0, 6, 0, 6].forEach((n, i) => tone(sfxBus, { f0: hz(70 + n), at: i * 0.06, dur: 0.06, vol: 0.18 })),
  victory: () => [[0, 0.12], [4, 0.12], [7, 0.12], [12, 0.36], [7, 0.12], [12, 0.5]].reduce((at, [n, d]) => { tone(sfxBus, { f0: hz(72 + n), at, dur: d, vol: 0.2 }); return at + d; }, 0),
  victoryEasy: () => [[0, 0.14], [4, 0.14], [7, 0.4]].reduce((at, [n, d]) => { tone(sfxBus, { type: 'triangle', f0: hz(72 + n), at, dur: d, vol: 0.18 }); return at + d; }, 0),
  victoryHard: () => {
    // A longer royal fanfare with a low drum-like root under it.
    [[0, 0.1], [0, 0.1], [0, 0.1], [4, 0.3], [2, 0.1], [4, 0.1], [7, 0.3], [12, 0.12], [11, 0.12], [12, 0.7]]
      .reduce((at, [n, d]) => { tone(sfxBus, { f0: hz(72 + n), at, dur: d, vol: 0.2 }); tone(sfxBus, { type: 'triangle', f0: hz(60 + n), at, dur: d, vol: 0.12 }); return at + d; }, 0);
    [0, 0.6, 1.2, 1.74].forEach(at => tone(sfxBus, { type: 'triangle', f0: 110, f1: 55, at, dur: 0.22, vol: 0.22 }));
  },
  victoryLegendary: () => {
    // The Hard fanfare a step higher, over a deep minor drone, ending on a held high chord.
    [[0, 0.1], [0, 0.1], [0, 0.1], [5, 0.3], [3, 0.1], [5, 0.1], [8, 0.3], [12, 0.12], [15, 0.12], [17, 0.9]]
      .reduce((at, [n, d]) => { tone(sfxBus, { f0: hz(74 + n), at, dur: d, vol: 0.2 }); tone(sfxBus, { type: 'triangle', f0: hz(62 + n), at, dur: d, vol: 0.12 }); return at + d; }, 0);
    tone(sfxBus, { type: 'sawtooth', f0: hz(38), dur: 2.6, vol: 0.08 });
    [0, 0.6, 1.2, 1.5, 1.74].forEach(at => tone(sfxBus, { type: 'triangle', f0: 120, f1: 45, at, dur: 0.24, vol: 0.24 }));
    [74, 79, 86].forEach(n => tone(sfxBus, { type: 'triangle', f0: hz(n + 12), at: 2.04, dur: 0.9, vol: 0.08 }));
  },
  defeat: () => [[0, 0.25], [-1, 0.25], [-2, 0.25], [-5, 0.7]].reduce((at, [n, d]) => { tone(sfxBus, { type: 'triangle', f0: hz(64 + n), at, dur: d, vol: 0.22 }); return at + d; }, 0),
};

export function sfx(name) {
  if (!ctx || settings.muted || !settings.sfx || ctx.state !== 'running') return;
  try { SFX[name]?.(); } catch { /* audio glitches are never fatal */ }
}

// ---------------- Music ----------------
// Each song is a list of bars. Lead and bass are 16 steps per bar: a note name, '.' to hold, '-' for rest.
// Drums: k = kick, s = snare, h = hat.

const SONGS = {
  battle: {
    bpm: 128,
    lead: [
      'A4 . C5 . E5 . . D5 C5 . B4 . A4 . . .',
      'F4 . A4 . C5 . . A4 D5 . C5 . A4 . . .',
      'E4 . G4 . C5 . . D5 E5 . G5 . E5 . D5 .',
      'D5 . . . B4 . G4 . A4 . B4 . D5 . . .',
      'E5 . E5 . A5 . . G5 E5 . D5 . C5 . . .',
      'C5 . D5 . F5 . . E5 C5 . A4 . F4 . . .',
      'G4 . B4 . D5 . G5 . F5 . D5 . B4 . G4 .',
      'G#4 . B4 . E5 . . . G#4 . . . B4 . . .',
    ],
    bass: ['A2', 'F2', 'C3', 'G2', 'A2', 'F2', 'G2', 'E2'],
    drums: 'k.h.s.h.k.k.s.hh',
  },
  title: {
    bpm: 96,
    lead: [
      'E5 . . . D5 . C5 . D5 . . . - . . .',
      'C5 . . . B4 . A4 . B4 . G4 . - . . .',
      'A4 . C5 . E5 . . . D5 . C5 . D5 . . .',
      'E5 . . . . . . . - . . . - . . .',
      'G5 . . . F5 . E5 . F5 . . . - . . .',
      'E5 . . . D5 . C5 . D5 . B4 . - . . .',
      'C5 . E5 . A5 . . . G5 . E5 . D5 . . .',
      'C5 . . . . . . . - . . . - . . .',
    ],
    bass: ['A2', 'E2', 'F2', 'C3', 'C3', 'G2', 'F2', 'A2'],
    drums: 'k.......s.......',
  },
};

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midiOf(name) {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  return 12 * (Number(m[3]) + 1) + NAMES[m[1]] + (m[2] ? 1 : 0);
}

function compile(song) {
  const events = [];
  const stepsPerBar = 16;
  song.lead.forEach((bar, b) => {
    const toks = bar.split(' ');
    toks.forEach((tok, i) => {
      if (tok === '.' || tok === '-') return;
      let len = 1;
      while (i + len < toks.length && toks[i + len] === '.') len++;
      events.push({ step: b * stepsPerBar + i, kind: 'lead', midi: midiOf(tok), len });
    });
    const root = midiOf(song.bass[b]);
    [0, 12, 0, 12, 0, 7, 12, 7].forEach((n, i) => events.push({ step: b * stepsPerBar + i * 2, kind: 'bass', midi: root + n, len: 2 }));
    [...song.drums].forEach((d, i) => { if (d !== '.') events.push({ step: b * stepsPerBar + i, kind: d }); });
  });
  return { events, length: song.lead.length * stepsPerBar, stepDur: 60 / song.bpm / 4 };
}

let playing = null;
let wantedSong = null;

export function playMusic(name) {
  wantedSong = name;
  if (!ctx) return;
  if (playing?.name === name) return;
  startSong(name);
}

export function stopMusic() {
  wantedSong = null;
  if (playing) { clearInterval(playing.timer); playing = null; }
}

function startSong(name) {
  if (playing) clearInterval(playing.timer);
  const song = compile(SONGS[name]);
  const byStep = new Map();
  for (const e of song.events) { if (!byStep.has(e.step)) byStep.set(e.step, []); byStep.get(e.step).push(e); }
  const p = { name, song, byStep, step: 0, next: ctx.currentTime + 0.1 };
  p.timer = setInterval(() => schedule(p), 40);
  playing = p;
}

function schedule(p) {
  if (ctx.state !== 'running') return;
  const { song } = p;
  while (p.next < ctx.currentTime + 0.15) {
    const at = p.next - ctx.currentTime;
    for (const e of p.byStep.get(p.step) || []) {
      const dur = (e.len || 1) * song.stepDur;
      if (e.kind === 'lead') {
        tone(musicBus, { type: 'square', f0: hz(e.midi), at, dur: dur * 0.92, vol: 0.13, release: 0.03 });
      } else if (e.kind === 'bass') {
        tone(musicBus, { type: 'triangle', f0: hz(e.midi), at, dur: dur * 0.85, vol: 0.32, release: 0.02 });
      } else if (e.kind === 'k') {
        tone(musicBus, { type: 'sine', f0: 150, f1: 40, at, dur: 0.12, vol: 0.5 });
      } else if (e.kind === 's') {
        noise(musicBus, { at, dur: 0.1, vol: 0.22, cutoff: 3000, type: 'bandpass' });
      } else if (e.kind === 'h') {
        noise(musicBus, { at, dur: 0.03, vol: 0.08, cutoff: 7000, type: 'highpass' });
      }
    }
    p.step = (p.step + 1) % song.length;
    p.next += song.stepDur;
  }
}
