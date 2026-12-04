// Scenery past the map edge: the land carries on outside the battlefield, dimmed so it is
// clearly out of play. Rivers and roads that touch the edge continue outwards.
import { PX, drawTerrainTile } from './sprites.js';

function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Smooth value noise, so hills and forests come in clumps rather than speckles.
function noise(x, y, seed, scale = 3) {
  const fx = x / scale, fy = y / scale, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const a = hash(x0, y0, seed), b = hash(x0 + 1, y0, seed), c = hash(x0, y0 + 1, seed), d = hash(x0 + 1, y0 + 1, seed);
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}

/** The map grown by `pad` tiles on every side, with made-up terrain outside the real map. */
export function extendedTiles(state, pad, seed = 7) {
  const w = state.width, h = state.height;
  const tiles = [];
  for (let y = -pad; y < h + pad; y++) {
    const row = [];
    for (let x = -pad; x < w + pad; x++) {
      if (x >= 0 && y >= 0 && x < w && y < h) { row.push(state.tiles[y][x]); continue; }
      const cx = Math.min(w - 1, Math.max(0, x)), cy = Math.min(h - 1, Math.max(0, y));
      const straight = (x === cx) !== (y === cy); // directly beside an edge, not off a corner
      const edge = state.tiles[cy][cx];
      let t = 'plain';
      if (straight && edge === 'water') t = 'water';
      else if (straight && (edge === 'road' || edge === 'bridge')) t = 'road';
      else {
        const n = noise(x, y, seed);
        if (n > 0.74) t = 'mountain';
        else if (n > 0.62) t = 'hill';
        else if (noise(x, y, seed + 1, 2.5) > 0.66) t = 'forest';
      }
      row.push(t);
    }
    tiles.push(row);
  }
  return { tiles, width: w + 2 * pad, height: h + 2 * pad };
}

let cache = { key: '', img: null };
function scenery(state, pad) {
  const k = `${state.tiles.map(r => r.join('')).join('/')}:${pad}`;
  if (cache.key === k) return cache.img;
  const ext = extendedTiles(state, pad);
  const c = document.createElement('canvas');
  c.width = ext.width * PX; c.height = ext.height * PX;
  const g = c.getContext('2d');
  for (let y = 0; y < ext.height; y++) for (let x = 0; x < ext.width; x++) drawTerrainTile(g, ext, x, y, x * PX, y * PX, 0);
  cache = { key: k, img: c };
  return c;
}

/** Paints the dimmed scenery into `bg`, lined up with the board canvas inside the scrolling wrap. */
export function drawSurround(bg, board, wrap, state, tile) {
  bg.width = bg.height = 0;
  bg.style.width = bg.style.height = '0px';
  const W = Math.max(wrap.scrollWidth, wrap.clientWidth), H = Math.max(wrap.scrollHeight, wrap.clientHeight);
  const left = board.offsetLeft, top = board.offsetTop;
  const pad = Math.ceil(Math.max(left, top, W - left, H - top) / tile) + 1;
  const img = scenery(state, pad);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  bg.width = Math.round(W * dpr); bg.height = Math.round(H * dpr);
  bg.style.width = `${W}px`; bg.style.height = `${H}px`;
  const g = bg.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.scale(dpr, dpr);
  const s = tile / PX;
  g.drawImage(img, left - pad * tile, top - pad * tile, img.width * s, img.height * s);
  // Dim everything, and fade further towards the screen edges.
  g.fillStyle = 'rgba(16, 22, 38, 0.42)';
  g.fillRect(0, 0, W, H);
  const bw = state.width * tile, bh = state.height * tile;
  const fade = (x0, y0, x1, y1, rx, ry, rw, rh) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, 'rgba(16, 22, 38, 0)'); gr.addColorStop(1, 'rgba(16, 22, 38, 0.55)');
    g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
  };
  fade(left, 0, 0, 0, 0, 0, left, H);
  fade(left + bw, 0, W, 0, left + bw, 0, W - left - bw, H);
  fade(0, top, 0, 0, 0, 0, W, top);
  fade(0, top + bh, 0, H, 0, top + bh, W, H - top - bh);
}
