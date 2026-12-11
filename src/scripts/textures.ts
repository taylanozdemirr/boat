import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  Procedural textures: no image files, everything drawn at runtime.  */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x: number, y: number, s = 0) {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return h - Math.floor(h);
}

function vnoise(x: number, y: number, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x: number, y: number, s = 0, octaves = 4) {
  let f = 0, amp = 0.5, fr = 1;
  for (let i = 0; i < octaves; i++) {
    f += amp * vnoise(x * fr, y * fr, s + i * 13);
    fr *= 2;
    amp *= 0.5;
  }
  return f;
}

function toTexture(canvas: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pixels(size: number, fn: (x: number, y: number) => [number, number, number]) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, gg, b] = fn(x, y);
      const i = (y * size + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = gg;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Tileable ocean normal map built from a sum of integer-frequency waves. */
export function waterNormals(size = 512) {
  const rnd = mulberry32(7);
  const waves: { kx: number; ky: number; a: number; p: number }[] = [];
  for (let i = 0; i < 56; i++) {
    let kx = 0, ky = 0;
    while (kx === 0 && ky === 0) {
      kx = Math.round((rnd() * 2 - 1) * 14);
      ky = Math.round((rnd() * 2 - 1) * 14);
    }
    const k = Math.hypot(kx, ky);
    waves.push({ kx, ky, a: 1 / Math.pow(k, 1.35), p: rnd() * Math.PI * 2 });
  }
  const TAU = Math.PI * 2;
  const c = pixels(size, (x, y) => {
    let dx = 0, dy = 0;
    const u = x / size, v = y / size;
    for (const w of waves) {
      const ph = TAU * (w.kx * u + w.ky * v) + w.p;
      const cs = Math.cos(ph) * w.a;
      dx += cs * w.kx;
      dy += cs * w.ky;
    }
    const s = 0.11;
    let nx = -dx * s, ny = -dy * s, nz = 1;
    const l = Math.hypot(nx, ny, nz);
    nx /= l; ny /= l; nz /= l;
    return [(nx * 0.5 + 0.5) * 255, (ny * 0.5 + 0.5) * 255, (nz * 0.5 + 0.5) * 255];
  });
  return toTexture(c, false);
}

/** Planked wood. Planks run along the texture's U axis (world X on decks). */
function planks(opts: {
  size: number; count: number; base: [number, number, number]; vary: number;
  grain: number; gap: [number, number, number]; gapPx: number; seed: number; joints: number;
}) {
  const { size, count, base, vary, grain, gap, gapPx, seed, joints } = opts;
  const rnd = mulberry32(seed);
  const plankH = size / count;
  const tones = Array.from({ length: count }, () => 1 + (rnd() * 2 - 1) * vary);
  const jointsAt = Array.from({ length: count }, () =>
    Array.from({ length: joints }, () => rnd() * size));
  const c = pixels(size, (x, y) => {
    const pi = Math.floor(y / plankH);
    const inPlank = y - pi * plankH;
    if (inPlank < gapPx) return gap;
    for (const j of jointsAt[pi]) if (Math.abs(x - j) < gapPx * 0.6) return gap;
    const t = tones[pi];
    const g1 = fbm(x * 0.012, y * 0.35 + pi * 9.1, seed);
    const g2 = fbm(x * 0.05, y * 0.9 + pi * 3.3, seed + 5);
    const streak = Math.pow(Math.abs(Math.sin(g1 * 14 + y * 0.18)), 6);
    const k = t * (1 - grain * 0.55 + grain * (g1 * 0.7 + g2 * 0.3)) * (1 - streak * grain * 0.35);
    return [base[0] * k, base[1] * k, base[2] * k];
  });
  return toTexture(c);
}

export const teak = () =>
  planks({ size: 512, count: 16, base: [168, 112, 66], vary: 0.09, grain: 0.55, gap: [38, 30, 24], gapPx: 2.2, seed: 11, joints: 1 });

export const oak = () =>
  planks({ size: 512, count: 6, base: [205, 170, 128], vary: 0.07, grain: 0.4, gap: [120, 96, 70], gapPx: 1.2, seed: 23, joints: 1 });

export const walnut = () =>
  planks({ size: 512, count: 4, base: [98, 62, 40], vary: 0.06, grain: 0.7, gap: [40, 26, 18], gapPx: 1, seed: 41, joints: 0 });

export function marble(size = 512) {
  const c = pixels(size, (x, y) => {
    const n = fbm(x * 0.008, y * 0.008, 3, 5);
    const vein = Math.abs(Math.sin((x * 0.006 + y * 0.011) * 6 + n * 9));
    const v = Math.pow(1 - vein, 18);
    const fine = Math.pow(1 - Math.abs(Math.sin((x * 0.02 - y * 0.007) * 5 + n * 14)), 40) * 0.5;
    const base = 236 - fbm(x * 0.03, y * 0.03, 9) * 14;
    const d = (v * 70 + fine * 40);
    return [base - d, base - d * 1.02, base - d * 0.95];
  });
  return toTexture(c);
}

export function fabric(size = 256, tint: [number, number, number] = [230, 224, 212]) {
  const c = pixels(size, (x, y) => {
    const w = ((x % 4) < 2 ? 1 : 0) ^ ((y % 4) < 2 ? 1 : 0);
    const n = fbm(x * 0.08, y * 0.08, 17);
    const k = 0.93 + w * 0.04 + n * 0.06;
    return [tint[0] * k, tint[1] * k, tint[2] * k];
  });
  return toTexture(c);
}

export function rug(size = 512) {
  const c = pixels(size, (x, y) => {
    const b = Math.min(x, y, size - x, size - y);
    const n = fbm(x * 0.05, y * 0.05, 31);
    let k = 0.86 + n * 0.14;
    if (b > 18 && b < 26) k *= 0.62;
    if (b > 34 && b < 37) k *= 0.75;
    return [196 * k, 186 * k, 168 * k];
  });
  return toTexture(c);
}

/** An abstract sunset painting for the salon bulkhead. */
export function painting() {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 448;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, c.height);
  grd.addColorStop(0, '#1d2c3f');
  grd.addColorStop(0.45, '#c46b45');
  grd.addColorStop(0.62, '#e9b27a');
  grd.addColorStop(0.63, '#24384a');
  grd.addColorStop(1, '#0f1b26');
  g.fillStyle = grd;
  g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 0.9;
  g.fillStyle = '#f6d6a6';
  g.beginPath();
  g.arc(c.width * 0.62, c.height * 0.52, 58, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 0.35;
  for (let i = 0; i < 40; i++) {
    g.fillStyle = i % 2 ? '#f0c08a' : '#7aa1b8';
    const y = c.height * 0.64 + i * 4.2;
    g.fillRect(c.width * 0.62 - 120 + Math.sin(i) * 30, y, 240 - i * 4, 1.6);
  }
  g.globalAlpha = 1;
  return toTexture(c);
}

/** Yacht name lettering for the transom. */
export function transomName(name: string, port: string) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, c.width, c.height);
  g.textAlign = 'center';
  g.fillStyle = '#b8945a';
  g.font = '300 118px "Cormorant Garamond", Georgia, serif';
  g.fillText(name.split('').join(' '), c.width / 2, 130);
  g.font = '500 34px "Inter Variable", Arial, sans-serif';
  g.fillStyle = '#2a3440';
  g.fillText(port.toUpperCase().split('').join(' '), c.width / 2, 205);
  return toTexture(c);
}
