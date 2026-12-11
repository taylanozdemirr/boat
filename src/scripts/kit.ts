import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './textures';

/* ------------------------------------------------------------------ */
/*  Shared building blocks for every boat type                         */
/* ------------------------------------------------------------------ */

export type P2 = [number, number];
export type StripPt = { x: number; z: number; y0: number; y1: number };

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export function grid(nu: number, nv: number, f: (u: number, v: number) => number[], uvf?: (p: number[]) => P2) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const p = f(i / nu, j / nv);
      pos.push(p[0], p[1], p[2]);
      const t = uvf ? uvf(p) : [i / nu, j / nv];
      uv.push(t[0], t[1]);
    }
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + nv + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Vertical wall following a polyline. Faces point away from `center`. */
export function strip(pts: StripPt[], center: P2 = [0, 0], closed = false) {
  const list = closed ? [...pts, pts[0]] : pts;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let len = 0;
  list.forEach((p, i) => {
    if (i > 0) len += Math.hypot(p.x - list[i - 1].x, p.z - list[i - 1].z);
    pos.push(p.x, p.y0, p.z, p.x, p.y1, p.z);
    uv.push(len, p.y0, len, p.y1);
  });
  for (let i = 0; i < list.length - 1; i++) {
    const b0 = i * 2, t0 = b0 + 1, b1 = b0 + 2, t1 = b0 + 3;
    idx.push(b0, b1, t0, t0, b1, t1);
  }
  let k = 0, best = 0;
  for (let i = 0; i < list.length - 1; i++) {
    const d = Math.hypot(list[i + 1].x - list[i].x, list[i + 1].z - list[i].z);
    if (d > best) { best = d; k = i; }
  }
  const a = list[k], b = list[k + 1];
  const nx = -(b.z - a.z), nz = b.x - a.x;
  const mx = (a.x + b.x) / 2 - center[0], mz = (a.z + b.z) / 2 - center[1];
  if (nx * mx + nz * mz < 0) {
    for (let i = 0; i < idx.length; i += 3) {
      const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Plan-view outline of a deckhouse: rounded aft corners, elliptical nose. */
export function houseOutline(xa: number, xs: number, xn: number, hw: number, r = 0.35, n = 16): P2[] {
  const pts: P2[] = [];
  r = Math.min(r, hw * 0.45);
  const arc = (cx: number, cz: number, a0: number, a1: number, steps = 5) => {
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (a1 - a0) * (i / steps);
      pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  };
  arc(xa + r, -hw + r, Math.PI, Math.PI * 1.5);
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI;
    pts.push([xs + (xn - xs) * Math.sin(a), -hw * Math.cos(a)]);
  }
  arc(xa + r, hw - r, Math.PI * 0.5, Math.PI);
  return pts;
}

export function slab(outline: P2[], y0: number, thickness: number, mat: THREE.Material, bevel = 0.05) {
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  bevel = Math.min(bevel, thickness * 0.4);
  const depth = Math.max(0.001, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0 + bevel, 0);
  return new THREE.Mesh(geo, mat);
}

export const rect = (x0: number, x1: number, hw: number): P2[] => [[x0, -hw], [x1, -hw], [x1, hw], [x0, hw]];

/* ------------------------------------------------------------------ */
/*  materials                                                          */
/* ------------------------------------------------------------------ */

let texCache: Record<string, THREE.Texture> | null = null;
function textures() {
  if (texCache) return texCache;
  const teak = TX.teak(); teak.repeat.set(0.5, 0.5);
  const oak = TX.oak(); oak.repeat.set(0.35, 0.35);
  const walnut = TX.walnut(); walnut.repeat.set(0.6, 0.6);
  const mahogany = TX.walnut(); mahogany.repeat.set(0.25, 0.9);
  const marble = TX.marble();
  const linen = TX.fabric(256, [232, 226, 214]); linen.repeat.set(3, 3);
  const navy = TX.fabric(256, [44, 58, 78]); navy.repeat.set(3, 3);
  const rug = TX.rug();
  const art = TX.painting();
  texCache = { teak, oak, walnut, mahogany, marble, linen, navy, rug, art };
  return texCache;
}

export type Mats = ReturnType<typeof makeMaterials>;

export function makeMaterials(opts: { hull?: number; accent?: number; wood?: 'walnut' | 'oak' } = {}) {
  const T = textures();
  const ledColor = new THREE.Color(1.0, 0.78, 0.5).multiplyScalar(9);
  return {
    gel: new THREE.MeshPhysicalMaterial({ color: 0xf3f2ef, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide }),
    hull: new THREE.MeshPhysicalMaterial({ color: opts.hull ?? 0xf3f2ef, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }),
    gelSoft: new THREE.MeshPhysicalMaterial({ color: 0xeeece8, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.15, side: THREE.DoubleSide }),
    navy: new THREE.MeshPhysicalMaterial({ color: 0x0f1c2a, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1, side: THREE.DoubleSide }),
    graphite: new THREE.MeshStandardMaterial({ color: opts.accent ?? 0x2b3138, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8e8e8, metalness: 1, roughness: 0.12 }),
    teak: new THREE.MeshStandardMaterial({ map: T.teak, roughness: 0.72, side: THREE.DoubleSide }),
    mahogany: new THREE.MeshPhysicalMaterial({ map: T.mahogany, color: 0xd08a5a, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
    varnish: new THREE.MeshPhysicalMaterial({ map: T.walnut, color: 0xe0a070, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide }),
    glassOut: new THREE.MeshPhysicalMaterial({
      color: 0x0d1820, metalness: 0.55, roughness: 0.04, transparent: true, opacity: 0.78,
      envMapIntensity: 1.6, depthWrite: false, side: THREE.FrontSide,
    }),
    glassIn: new THREE.MeshPhysicalMaterial({
      color: 0x8fa9b5, roughness: 0.02, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.BackSide,
    }),
    darkGlass: new THREE.MeshPhysicalMaterial({ color: 0x0b141b, metalness: 0.6, roughness: 0.05, envMapIntensity: 1.6 }),
    balustrade: new THREE.MeshPhysicalMaterial({
      color: 0x9cc0cc, metalness: 0.1, roughness: 0.03, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide,
    }),
    darkFill: new THREE.MeshStandardMaterial({ color: 0x0a0e12, roughness: 0.9 }),
    cushion: new THREE.MeshStandardMaterial({ map: T.linen, roughness: 0.95 }),
    cushionNavy: new THREE.MeshStandardMaterial({ map: T.navy, roughness: 0.95 }),
    canvas: new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.9, side: THREE.DoubleSide }),
    sail: new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.75, side: THREE.DoubleSide }),
    rope: new THREE.MeshStandardMaterial({ color: 0x2a2d30, roughness: 0.8 }),
    floor: new THREE.MeshStandardMaterial({ map: opts.wood === 'walnut' ? T.walnut : T.oak, roughness: 0.55 }),
    walnut: new THREE.MeshStandardMaterial({ map: T.walnut, roughness: 0.45 }),
    marble: new THREE.MeshPhysicalMaterial({ map: T.marble, roughness: 0.18, clearcoat: 0.6 }),
    leather: new THREE.MeshStandardMaterial({ color: 0xcdb89a, roughness: 0.55 }),
    leatherDark: new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: 0.5 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xf1ebe1, roughness: 0.92 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a56a, metalness: 1, roughness: 0.3 }),
    black: new THREE.MeshStandardMaterial({ color: 0x0d0f11, roughness: 0.35, metalness: 0.4 }),
    tube: new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.6 }),
    engine: new THREE.MeshPhysicalMaterial({ color: 0xf2f2f2, roughness: 0.2, clearcoat: 1 }),
    led: new THREE.MeshBasicMaterial({ color: ledColor }),
    ledSoft: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.82, 0.6).multiplyScalar(7) }),
    screen: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.55, 0.7) }),
    pool: new THREE.MeshPhysicalMaterial({ color: 0x2fb7c9, emissive: 0x0b6a78, emissiveIntensity: 0.9, roughness: 0.05, clearcoat: 1 }),
    net: new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.9, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x3e6a45, roughness: 0.8, flatShading: true }),
    pot: new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.7 }),
    rug: new THREE.MeshStandardMaterial({ map: T.rug, roughness: 1 }),
    art: new THREE.MeshStandardMaterial({ map: T.art, roughness: 0.8 }),
    red: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.1, 0.1) }),
    green: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 3, 0.4) }),
  };
}

/* ------------------------------------------------------------------ */
/*  primitive placement                                                */
/* ------------------------------------------------------------------ */

export function placer(root: THREE.Object3D) {
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = root) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const rbox = (w: number, h: number, d: number, r: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = root) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2) * 0.999), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x: number, y: number, z: number, seg = 20, parent: THREE.Object3D = root) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  /** cylinder between two points */
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, parent: THREE.Object3D = root, seg = 8) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    parent.add(m);
    return m;
  };
  const tube = (pts: THREE.Vector3[], r: number, mat: THREE.Material, closed = false, parent: THREE.Object3D = root) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), Math.max(16, pts.length * 3), r, 8, closed), mat);
    parent.add(m);
    return m;
  };
  return { box, rbox, cyl, rod, tube, add: (m: THREE.Object3D, parent: THREE.Object3D = root) => { parent.add(m); return m; } };
}

/* ------------------------------------------------------------------ */
/*  furniture                                                          */
/* ------------------------------------------------------------------ */

export function furniture(M: Mats) {
  const g0 = placer(new THREE.Group());
  /** sofa: length on X, faces +Z, back at -Z */
  const sofa = (len: number, depth = 0.9, mat: THREE.Material = M.leather, base: THREE.Material = M.walnut) => {
    const g = new THREE.Group();
    g0.rbox(len, 0.36, depth, 0.05, base, 0, 0.18, 0, g);
    g0.rbox(len - 0.04, 0.2, depth - 0.2, 0.08, mat, 0, 0.46, 0.08, g);
    g0.rbox(len, 0.46, 0.22, 0.08, mat, 0, 0.6, -depth / 2 + 0.11, g);
    const n = Math.max(1, Math.round(len / 1.4));
    for (let i = 0; i < n; i++) {
      const p = g0.rbox(0.46, 0.4, 0.14, 0.07, i % 2 ? M.cushion : M.cushionNavy, -len / 2 + (i + 0.5) * (len / n), 0.72, -depth / 2 + 0.3, g);
      p.rotation.x = -0.18;
    }
    return g;
  };
  const armchair = () => {
    const g = new THREE.Group();
    g0.rbox(0.85, 0.42, 0.85, 0.1, M.leatherDark, 0, 0.21, 0, g);
    g0.rbox(0.8, 0.14, 0.72, 0.06, M.cushion, 0, 0.48, 0.04, g);
    g0.rbox(0.85, 0.55, 0.16, 0.07, M.leatherDark, 0, 0.6, -0.36, g);
    for (const s of [1, -1]) g0.rbox(0.14, 0.32, 0.8, 0.06, M.leatherDark, s * 0.36, 0.55, 0, g);
    return g;
  };
  const chair = () => {
    const g = new THREE.Group();
    g0.rbox(0.48, 0.08, 0.48, 0.03, M.cushion, 0, 0.47, 0, g);
    g0.rbox(0.48, 0.48, 0.06, 0.03, M.leather, 0, 0.75, -0.22, g);
    for (const a of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) g0.box(0.03, 0.44, 0.03, M.black, a[0], 0.22, a[1], g);
    return g;
  };
  const plant = (h = 1.4) => {
    const g = new THREE.Group();
    g0.cyl(0.26, 0.2, 0.55, M.pot, 0, 0.275, 0, 20, g);
    g0.cyl(0.025, 0.04, h * 0.6, M.leatherDark, 0, 0.55 + h * 0.3, 0, 6, g);
    for (let i = 0; i < 9; i++) {
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), M.leaf);
      const a = i * 2.4;
      f.position.set(Math.cos(a) * 0.22, 0.55 + h * 0.55 + (i % 3) * 0.16, Math.sin(a) * 0.22);
      f.scale.set(1, 0.7, 1);
      g.add(f);
    }
    return g;
  };
  /** outdoor lounge: cushion pad on a white base */
  const sunpad = (w: number, d: number) => {
    const g = new THREE.Group();
    g0.rbox(w, 0.28, d, 0.06, M.gelSoft, 0, 0.14, 0, g);
    g0.rbox(w - 0.06, 0.16, d - 0.06, 0.07, M.cushion, 0, 0.36, 0, g);
    return g;
  };
  return { sofa, armchair, chair, plant, sunpad };
}

/** Furnish a salon box. Returns the three interior camera keys for the tour. */
export function furnishSalon(
  root: THREE.Object3D, M: Mats,
  R: { x0: number; x1: number; zw: number; floor: number; ceil: number; sill?: number; compact?: boolean },
) {
  const P = placer(root);
  const FU = furniture(M);
  const g = new THREE.Group();
  root.add(g);
  const Ls = R.x1 - R.x0, cx = (R.x0 + R.x1) / 2, H = R.ceil - R.floor;

  // floor + ceiling
  g.add(slab(rect(R.x0, R.x1, R.zw), R.floor - 0.05, 0.05, M.floor, 0));
  P.box(Ls, 0.05, R.zw * 2, M.ceiling, cx, R.ceil + 0.025, 0, g);
  if (H > 2.1) {
    P.box(Ls - 1.0, 0.07, R.zw * 2 - 1.2, M.ceiling, cx, R.ceil - 0.05, 0, g);
    for (const s of [1, -1]) P.box(Ls - 1.1, 0.02, 0.03, M.led, cx, R.ceil - 0.09, s * (R.zw - 0.61), g);
  } else {
    for (const s of [1, -1]) P.box(Ls - 0.4, 0.02, 0.03, M.led, cx, R.ceil - 0.02, s * (R.zw - 0.15), g);
  }
  const nl = Math.max(2, Math.floor(Ls / 2.4));
  for (let i = 0; i < nl; i++) for (const s of [1, -1]) {
    P.cyl(0.045, 0.045, 0.015, M.ledSoft, R.x0 + (i + 0.5) * (Ls / nl), R.ceil - 0.01, s * R.zw * 0.5, 10, g);
  }
  // lining under the windows
  const sill = R.sill ?? R.floor + 0.45;
  for (const s of [1, -1]) {
    P.box(Ls, sill - R.floor + 0.03, 0.05, M.walnut, cx, (R.floor + sill) / 2, s * (R.zw - 0.02), g);
    P.box(Ls, 0.03, 0.14, M.brass, cx, sill + 0.02, s * (R.zw - 0.07), g);
  }
  // forward bulkhead with art + sideboard
  P.box(0.1, H, R.zw * 2, M.walnut, R.x1 - 0.05, R.floor + H / 2, 0, g);
  const sbw = Math.min(3.2, R.zw * 1.2);
  P.rbox(0.45, 0.74, sbw, 0.02, M.walnut, R.x1 - 0.33, R.floor + 0.37, 0, g);
  P.rbox(0.48, 0.04, sbw + 0.04, 0.01, M.marble, R.x1 - 0.33, R.floor + 0.76, 0, g);
  const aw = Math.min(2.1, R.zw * 1.1), ah = Math.min(1.2, H - 1.25);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(aw, ah), M.art);
  art.geometry.rotateY(-Math.PI / 2);
  art.position.set(R.x1 - 0.11, R.floor + 0.95 + ah / 2 + 0.1, 0);
  g.add(art);
  P.box(0.03, ah + 0.07, aw + 0.07, M.brass, R.x1 - 0.1, art.position.y, 0, g);

  // lounge (aft part)
  const lounge0 = R.x0 + 0.6, loungeLen = Math.min(4.6, Ls * 0.42);
  const lx = lounge0 + loungeLen / 2 + 0.2;
  const rugW = Math.min(loungeLen + 1, Ls * 0.55);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(rugW, R.zw * 1.3), M.rug);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(lx, R.floor + 0.006, R.zw * 0.25);
  g.add(rug);
  const sofa = FU.sofa(loungeLen, R.compact ? 0.8 : 0.92);
  sofa.position.set(lx, R.floor, R.zw - 0.5);
  sofa.rotation.y = Math.PI;
  g.add(sofa);
  if (!R.compact) {
    for (const k of [-0.25, 0.25]) {
      const a = FU.armchair();
      a.position.set(lx + k * loungeLen, R.floor, -R.zw * 0.25);
      g.add(a);
    }
  }
  P.cyl(Math.min(0.6, R.zw * 0.22), Math.min(0.6, R.zw * 0.22), 0.05, M.marble, lx, R.floor + 0.42, R.zw * 0.35, 40, g);
  P.cyl(0.16, 0.24, 0.38, M.brass, lx, R.floor + 0.2, R.zw * 0.35, 20, g);
  P.rbox(0.3, 0.05, 0.22, 0.01, M.black, lx - 0.15, R.floor + 0.47, R.zw * 0.3, g);

  // dining (forward part)
  const dLen = Math.min(2.4, Ls * 0.24), dx = R.x1 - 0.9 - dLen / 2 - 0.4;
  if (Ls > 5.5) {
    P.rbox(dLen, 0.05, 1.0, 0.02, M.walnut, dx, R.floor + 0.76, -R.zw * 0.35, g);
    for (const s of [-0.35, 0.35]) P.rbox(0.14, 0.73, 0.55, 0.03, M.black, dx + s * dLen, R.floor + 0.37, -R.zw * 0.35, g);
    const nc = Math.max(2, Math.floor(dLen / 0.75));
    for (let i = 0; i < nc; i++) {
      const x = dx - dLen / 2 + (i + 0.5) * (dLen / nc);
      const c1 = FU.chair(); c1.position.set(x, R.floor, -R.zw * 0.35 + 0.75); c1.rotation.y = Math.PI; g.add(c1);
      const c2 = FU.chair(); c2.position.set(x, R.floor, -R.zw * 0.35 - 0.75); g.add(c2);
    }
    if (H > 2.1) {
      for (let i = 0; i < 3; i++) {
        const x = dx + (i - 1) * dLen * 0.3;
        P.box(0.006, H - 1.65, 0.006, M.black, x, R.ceil - (H - 1.65) / 2, -R.zw * 0.35, g);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), M.led);
        b.position.set(x, R.floor + 1.6, -R.zw * 0.35);
        g.add(b);
      }
    }
  }
  // plants
  for (const [x, z] of [[R.x0 + 0.45, R.zw - 0.45], [R.x1 - 0.5, -R.zw + 0.5]] as P2[]) {
    const p = FU.plant(Math.min(1.4, H - 1.0));
    p.position.set(x, R.floor, z);
    g.add(p);
  }
  // lights
  for (let i = 0; i < Math.min(3, Math.ceil(Ls / 4)); i++) {
    const l = new THREE.PointLight(0xffc58c, 2.2, 8, 2);
    l.position.set(R.x0 + (i + 0.5) * (Ls / Math.min(3, Math.ceil(Ls / 4))), R.ceil - 0.9, 0);
    root.add(l);
  }

  const eye = Math.min(1.42, H - 0.35);
  return [
    { pos: [R.x0 - 1.1, R.floor + eye, 0], look: [R.x1, R.floor + eye - 0.15, 0], fov: 60, exposure: 0.6, inside: 0.8 },
    { pos: [lx + loungeLen * 0.35, R.floor + eye - 0.05, -R.zw * 0.5], look: [lx - loungeLen * 0.1, R.floor + 0.6, R.zw], fov: 62, exposure: 0.66, inside: 1 },
    { pos: [R.x1 - 1.4, R.floor + eye, R.zw * 0.45], look: [R.x0 + Ls * 0.35, R.floor + eye - 0.2, -R.zw - 10], fov: 60, exposure: 0.4, inside: 1 },
  ] as TourKey[];
}

export type TourKey = { pos: number[]; look: number[]; fov: number; exposure: number; inside: number };

/**
 * Bake every static mesh into one mesh per material. Hundreds of meshes
 * become a few dozen draw calls; the boat is drawn three times a frame
 * (shadow map, water reflection, main view).
 */
export function mergeStatic(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const done: THREE.Mesh[] = [];
  const m4 = new THREE.Matrix4();
  root.traverse((o: any) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    if (!o.visible) { done.push(o); return; }
    let g: THREE.BufferGeometry = o.geometry.clone();
    g.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    const list = groups.get(o.material) ?? [];
    list.push(g);
    groups.set(o.material, list);
    done.push(o);
  });
  done.forEach((m) => m.parent?.remove(m));
  // drop now-empty groups
  const empties: THREE.Object3D[] = [];
  root.traverse((o) => { if (o !== root && (o as any).isGroup && o.children.length === 0) empties.push(o); });
  empties.forEach((e) => e.parent?.remove(e));
  groups.forEach((list, mat) => {
    const merged = mergeGeometries(list, false);
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = !(mat as any).transparent && !(mat as any).isMeshBasicMaterial;
    mesh.receiveShadow = !(mat as any).isMeshBasicMaterial;
    root.add(mesh);
  });
}
