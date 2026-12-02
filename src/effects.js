// Visual-only atmosphere: time of day, weather, chimney smoke and hit sparks. None of it changes the rules.
import { PX, CHIMNEY } from './sprites.js';

export const TIMES = [
  { name: 'Morning', tint: 'rgba(255, 210, 150, 0.05)' },
  { name: 'Midday', tint: null },
  { name: 'Evening', tint: 'rgba(255, 150, 80, 0.07)' },
  { name: 'Night', tint: 'rgba(40, 60, 140, 0.16)', night: true },
];

export const timeOfDay = turn => TIMES[(turn - 1) % TIMES.length];

function hash(str) {
  let h = 2166136261;
  for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  // final mix so similar strings give unrelated numbers
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Weather for the current day, the same for every player on that day. */
export function weatherFor(state) {
  const r = hash(`${state.mapId}:${state.turn}`);
  if (state.turn === 1) return { name: 'Clear', kind: null };
  if (r < 0.2) return { name: 'Rain', kind: 'rain' };
  if (r < 0.3) return { name: 'Snow', kind: 'snow' };
  return { name: 'Clear', kind: null };
}

/** Puffs of smoke rising from every village chimney. */
export function drawSmoke(g, state, T, now) {
  const p = T / PX;
  for (const k of Object.keys(state.owners)) {
    const [x, y] = k.split(',').map(Number);
    if (state.tiles[y][x] !== 'village') continue;
    const bx = x * T + (CHIMNEY.x + 0.5) * p, by = y * T + CHIMNEY.y * p;
    for (let i = 0; i < 3; i++) {
      const t = (now / 1800 + i / 3 + (x * 7 + y * 3) / 10) % 1;
      const sz = Math.round((1.5 + t * 2) ) * p;
      const sx = bx + Math.sin(t * 6 + i) * 1.5 * p - sz / 2;
      const sy = by - t * 9 * p - sz / 2;
      g.globalAlpha = (1 - t) * 0.7;
      g.fillStyle = t < 0.4 ? '#d8d4cc' : '#f4f2ee';
      g.fillRect(Math.round(sx), Math.round(sy), sz, sz);
    }
  }
  g.globalAlpha = 1;
}

/** Colour tint for the time of day, with warm window glows at night. */
export function drawDaylight(g, state, w, h, T) {
  const time = timeOfDay(state.turn);
  if (!time.tint) return;
  g.fillStyle = time.tint;
  g.fillRect(0, 0, w, h);
  if (!time.night) return;
  g.globalCompositeOperation = 'lighter';
  for (const k of Object.keys(state.owners)) {
    const [x, y] = k.split(',').map(Number);
    const cx = x * T + T / 2, cy = y * T + T * 0.6;
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, T * 0.9);
    grad.addColorStop(0, 'rgba(255, 190, 90, 0.22)');
    grad.addColorStop(1, 'rgba(255, 190, 90, 0)');
    g.fillStyle = grad;
    g.fillRect(cx - T, cy - T, T * 2, T * 2);
  }
  g.globalCompositeOperation = 'source-over';
}

/** Rain or snow falling over the whole board. Positions come from time, so no state is kept. */
export function drawWeather(g, weather, w, h, T, now) {
  if (!weather.kind) return;
  const p = Math.max(2, Math.round(T / PX));
  const n = Math.round((w * h) / (weather.kind === 'rain' ? 5200 : 7000));
  for (let i = 0; i < n; i++) {
    const a = hash(`a${i}`), b = hash(`b${i}`);
    if (weather.kind === 'rain') {
      const speed = 0.9 + b * 0.5;
      const y = ((now * speed * 0.9 + a * h * 7) % (h + 40)) - 20;
      const x = ((a * w * 3 + y * 0.35) % (w + 20)) - 10;
      g.fillStyle = 'rgba(200, 225, 255, 0.55)';
      for (let k = 0; k < 4; k++) g.fillRect(Math.round(x - k * p * 0.35), Math.round(y - k * p), p / 2 + 0.5, p);
    } else {
      const speed = 0.04 + b * 0.04;
      const y = ((now * speed + a * h * 5) % (h + 20)) - 10;
      const x = ((a * w * 3 + Math.sin(now / 900 + i) * 12) % (w + 10) + w) % (w + 10) - 5;
      g.fillStyle = b < 0.5 ? '#ffffff' : '#dfe9ff';
      g.fillRect(Math.round(x), Math.round(y), p, p);
    }
  }
  if (weather.kind === 'rain') { g.fillStyle = 'rgba(40, 60, 110, 0.04)'; g.fillRect(0, 0, w, h); }
  else { g.fillStyle = 'rgba(230, 240, 255, 0.04)'; g.fillRect(0, 0, w, h); }
}

/** Little burst of pixel sparks, age 0..1. Used on the map and in battle close-ups. */
export function drawSparks(g, cx, cy, age, p, seed = 0, colors = ['#fff8d0', '#ffd84a', '#ff9a3a']) {
  if (age < 0 || age > 1) return;
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + seed;
    const dist = (4 + (i % 3) * 3) * age * p * 2;
    const x = cx + Math.cos(ang) * dist, y = cy + Math.sin(ang) * dist - age * age * p * 2;
    g.globalAlpha = 1 - age;
    g.fillStyle = colors[i % colors.length];
    const sz = Math.max(1, Math.round(p * (1.2 - age * 0.6)));
    g.fillRect(Math.round(x), Math.round(y), sz, sz);
  }
  g.globalAlpha = 1;
}
