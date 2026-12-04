// Reward chest art and its opening animation: it shakes and glows, the lid bursts open in a
// flash with sparkles and light rays, then settles into a gentle shimmer.
import { paintUnit } from './unit-art.js';

const W = 64, H = 64;     // canvas size in art pixels
const ROW = '........................';
const pad = rows => [...Array(24 - rows.length).fill(ROW), ...rows];
const BODY = [
  '..yyyyyyyyyyyyyyyyyyyy..', '..bbybbbbbyyyybbbbbybb..', '..bbybbbbbykkybbbbbybb..', '..bbybbbbbyyyybbbbbybb..',
  '..bbybbbbbbbbbbbbbbybb..', '..bbybbbbbbbbbbbbbbybb..', '..bbybbbbbbbbbbbbbbybb..', '..bbybbbbbbbbbbbbbbybb..',
  '..yyyyyyyyyyyyyyyyyyyy..', ROW, ROW, ROW, ROW, ROW,
];
const SHUT = pad([
  '...bbbbbbbbbbbbbbbbbb...', '..bbybbbbbbbbbbbbbbybb..', '..bbybbbbbbbbbbbbbbybb..', '..bbybbbbbbbbbbbbbbybb..', ...BODY,
]);
const AJAR = pad([
  '....bbbbbbbbbbbbbbbb....', '...bbybbbbbbbbbbbbybb...', '..yyyyyyyyyyyyyyyyyyyy..', '..cWcWcWcWcWcWcWcWcWcc..', ...BODY,
]);
const OPEN = pad([
  '......bbbbbbbbbbbb......', '.....bybbbbbbbbbbyb.....', '....bbybbbbbbbbbbybb....', '...yyyyyyyyyyyyyyyyyy...',
  ROW, '...cccccccccccccccccc....', '..cccWcccccccccccWcccc..', '..cWcccccWWWcccccccWcc..', ...BODY,
]);
const TEAM = { main: '#d8a050', dark: '#9a6428', light: '#f0c070' };
const art = {};
const frame = name => (art[name] ||= paintUnit({ SHUT, AJAR, OPEN }[name], TEAM));

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs the chest on `canvas`. Returns { open(): Promise, stop() }.
 * Before open() the chest bobs gently; open() plays the burst and resolves when the lid is open.
 */
export function chestScene(canvas) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  let phase = 'idle', t0 = performance.now(), raf = 0, done = null;
  const sparks = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const burst = n => {
    for (let i = 0; i < n; i++) {
      sparks.push({ x: rnd(26, 38), y: 36, vx: rnd(-1.6, 1.6), vy: rnd(-3.4, -1.2), life: rnd(40, 80), age: 0,
        c: ['#fff6b0', '#ffcc33', '#ffffff', '#ff8a20', '#6ad8ff'][i % 5], s: Math.random() < 0.3 ? 2 : 1 });
    }
  };

  function draw(now) {
    const t = now - t0;
    g.clearRect(0, 0, W, H);
    let name = 'SHUT', dx = 0, dy = 0, glow = 0.15, flash = 0;
    if (phase === 'idle') dy = Math.round(Math.sin(now / 300));
    if (phase === 'shake') {
      const k = Math.min(1, t / 900);
      dx = Math.round(Math.sin(t / 28) * (1 + k * 1.5));
      glow = 0.2 + k * 0.6;
      if (t > 900) { phase = 'burst'; t0 = now; burst(46); }
    }
    if (phase === 'burst' || phase === 'shimmer') {
      name = phase === 'burst' && t < 90 ? 'AJAR' : 'OPEN';
      glow = phase === 'burst' ? Math.max(0.55, 1 - t / 1400) : 0.55 + Math.sin(now / 400) * 0.08;
      flash = phase === 'burst' ? Math.max(0, 1 - t / 260) : 0;
      if (phase === 'burst' && t > 700 && done) { const d = done; done = null; d(); }
      if (phase === 'burst' && t > 1400) phase = 'shimmer';
      if (phase === 'shimmer' && Math.random() < 0.08) burst(1);
    }
    // Light rays and glow behind the chest.
    const cx = 32, cy = 40;
    if (phase === 'burst' || phase === 'shimmer') {
      g.save(); g.translate(cx, cy); g.rotate(now / 2400);
      g.fillStyle = `rgba(255, 220, 120, ${0.18 * glow})`;
      for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(-3, -40); g.lineTo(3, -40); g.fill(); }
      g.restore();
    }
    const gr = g.createRadialGradient(cx, cy, 2, cx, cy, 30);
    gr.addColorStop(0, `rgba(255, 210, 110, ${glow})`); gr.addColorStop(1, 'rgba(255, 210, 110, 0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0, 0, 0, 0.35)'; g.fillRect(12, 54, 40, 3);
    g.drawImage(frame(name), 8 + dx, 8 + dy, 48, 48);
    for (const p of sparks) {
      p.age++; p.x += p.vx; p.y += p.vy; p.vy += 0.07; p.vx *= 0.99;
      if (p.age > p.life) continue;
      g.globalAlpha = Math.max(0, 1 - p.age / p.life);
      g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
      if (p.s === 2 && p.age % 8 < 4) { g.fillRect(Math.round(p.x) - 1, Math.round(p.y) + 0.5, 4, 1); }
    }
    g.globalAlpha = 1;
    for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].age > sparks[i].life) sparks.splice(i, 1);
    if (flash) {
      const fl = g.createRadialGradient(cx, cy - 6, 0, cx, cy - 6, 31);
      fl.addColorStop(0, `rgba(255, 255, 240, ${flash})`); fl.addColorStop(0.6, `rgba(255, 250, 220, ${flash * 0.6})`); fl.addColorStop(1, 'rgba(255, 250, 220, 0)');
      g.fillStyle = fl; g.fillRect(0, 0, W, H);
    }
    raf = requestAnimationFrame(draw);
  }

  if (reduced()) { g.drawImage(frame('SHUT'), 8, 8, 48, 48); } else raf = requestAnimationFrame(draw);

  return {
    open() {
      return new Promise(resolve => {
        if (reduced()) {
          g.clearRect(0, 0, W, H);
          g.drawImage(frame('OPEN'), 8, 8, 48, 48);
          resolve(); return;
        }
        phase = 'shake'; t0 = performance.now(); done = resolve;
      });
    },
    showOpen() {
      if (reduced()) { g.clearRect(0, 0, W, H); g.drawImage(frame('OPEN'), 8, 8, 48, 48); return; }
      phase = 'shimmer'; t0 = performance.now();
    },
    stop() { cancelAnimationFrame(raf); },
  };
}
