import * as THREE from 'three';
import * as TX from './textures';
import {
  type Mats, type P2, type StripPt, type TourKey,
  clamp, smooth, grid, strip, houseOutline, slab, rect, makeMaterials, placer, furniture, furnishSalon, mergeStatic,
} from './kit';
import type { BuildSpec } from '../data/boats';

/*
 * Parametric boat generator. Every listing is built from a small BuildSpec:
 * motor yachts (1–3 decks), sailing yachts, catamarans (sail / power),
 * gulets and speed boats / RIBs. Axes: +X bow, +Y up, Z beam, waterline y = 0.
 */

export type Anchors = {
  L: number;
  H: number; // top of the boat
  xs: number; // stern x
  xa: number; // entrance x (aft end of the salon / cockpit)
  entryY: number; // camera height at the entrance
  keys: TourKey[]; // three close-up tour keys (salon or cockpit)
  interior: boolean;
};

/* ------------------------------------------------------------------ */
/*  hull                                                               */
/* ------------------------------------------------------------------ */

type HullP = {
  L: number; B: number; D: number; T: number;
  bowFull: number; bowPow: number; sternBeam: number;
  sheer: number; sheerAft?: number; stem: number; deadrise: number; sternRise?: number;
};

export function hullFns(p: HullP) {
  const xs = -p.L / 2, xb = p.L / 2, hb = p.B / 2;
  const u = (x: number) => (x - xs) / p.L;
  const halfBeam = (x: number) => {
    const t = u(x);
    if (t <= p.bowFull) return hb * (p.sternBeam + (1 - p.sternBeam) * smooth(0, 0.3, t));
    const k = (t - p.bowFull) / (1 - p.bowFull);
    return hb * Math.pow(Math.max(0, 1 - k * k), p.bowPow);
  };
  const deckY = (x: number) => {
    const t = u(x);
    return p.D + p.sheer * Math.pow(Math.max(0, (t - 0.45) / 0.55), 2) + (p.sheerAft ?? 0) * Math.pow(Math.max(0, (0.25 - t) / 0.25), 2);
  };
  const keelY = (x: number) => {
    const t = u(x);
    return -p.T + (p.D * p.stem + p.T) * Math.pow(Math.max(0, (t - 0.6) / 0.4), 2.2) + (p.sternRise ?? 0) * Math.pow(Math.max(0, (0.22 - t) / 0.22), 2);
  };
  const chineY = (x: number) => Math.min(keelY(x) + p.deadrise * halfBeam(x), deckY(x) - Math.max(0.25, p.D * 0.2));
  return { xs, xb, hb, halfBeam, deckY, keelY, chineY };
}
type HullF = ReturnType<typeof hullFns>;

type HullOpts = {
  z?: number;
  topsides: THREE.Material;
  boot: THREE.Material;
  deck: THREE.Material | null;
  deckCut?: { x0: number; x1: number; hw: number };
  bulwark?: number;
  bulwarkMat?: THREE.Material;
  rail?: number; // height above deck, 0 = none
  railMat?: THREE.Material;
  accent?: THREE.Material | null;
  name?: string;
  port?: string;
};

function buildHull(root: THREE.Object3D, M: Mats, F: HullF, p: HullP, o: HullOpts) {
  const P = placer(root);
  const z0 = o.z ?? 0;
  const NU = Math.round(clamp(p.L * 3, 60, 140));
  const X = (u: number) => F.xs + p.L * u;
  const boot = 0.35;
  const wuv = (q: number[]): P2 => [q[0], q[1]];

  for (const s of [1, -1]) {
    root.add(new THREE.Mesh(grid(NU, 8, (u, v) => {
      const x = X(u), hb = F.halfBeam(x), k = F.keelY(x), c = F.chineY(x);
      return [x, k + (c - k) * Math.pow(v, 1.15), z0 + s * hb * 0.97 * v];
    }), M.navy));
    root.add(new THREE.Mesh(grid(NU, 2, (u, v) => {
      const x = X(u), hb = F.halfBeam(x), c = F.chineY(x);
      return [x, c + (Math.max(c, boot) - c) * v, z0 + s * hb * 0.97];
    }), o.boot));
    root.add(new THREE.Mesh(grid(NU, 10, (u, v) => {
      const x = X(u), hb = F.halfBeam(x), c = F.chineY(x);
      const y0 = Math.max(c, boot), d = F.deckY(x);
      return [x, y0 + (d - y0) * v, z0 + s * hb * (0.97 + 0.03 * v)];
    }, wuv), o.topsides));
    if (o.accent) {
      const acc: StripPt[] = [];
      for (let x = F.xs; x <= F.xb - p.L * 0.08; x += p.L / 160) {
        const hb = F.halfBeam(x), c = F.chineY(x), d = F.deckY(x);
        const y0 = Math.max(c, boot);
        const yy = d - Math.max(0.25, p.D * 0.24);
        if (yy < y0) continue;
        const v = (yy - y0) / (d - y0);
        acc.push({ x, z: z0 + s * (hb * (0.97 + 0.03 * v) + 0.012), y0: yy, y1: yy + Math.max(0.06, p.L * 0.003) });
      }
      if (acc.length > 2) root.add(new THREE.Mesh(strip(acc, [0, z0]), o.accent));
    }
  }

  // deck (with optional cut-out where a sunken salon sits)
  if (o.deck) {
    const camber = (z: number, hb: number) => (hb > 0.01 ? 0.05 * (1 - (z / hb) ** 2) : 0);
    const deckPart = (xa: number, xb: number, zf: (x: number, v: number) => number) =>
      root.add(new THREE.Mesh(grid(Math.max(4, Math.round((xb - xa) * 3)), 12, (u, v) => {
        const x = xa + (xb - xa) * u, hb = F.halfBeam(x), z = zf(x, v);
        return [x, F.deckY(x) + camber(z, hb), z0 + z];
      }, (q) => [q[0], q[2]]), o.deck!));
    const full = (x: number, v: number) => (v * 2 - 1) * F.halfBeam(x);
    if (!o.deckCut) deckPart(F.xs, F.xb, full);
    else {
      const c = o.deckCut;
      deckPart(F.xs, c.x0, full);
      deckPart(c.x1, F.xb, full);
      deckPart(c.x0, c.x1, (x, v) => { const hb = F.halfBeam(x); return c.hw + (hb - c.hw) * v; });
      deckPart(c.x0, c.x1, (x, v) => { const hb = F.halfBeam(x); return -hb + (hb - c.hw) * v; });
    }
  }

  // transom
  {
    const x = F.xs, hb = F.halfBeam(x), k = F.keelY(x), c = F.chineY(x), d = F.deckY(x);
    const pts: P2[] = [];
    for (let i = 0; i <= 6; i++) pts.push([-hb * 0.97 * (1 - i / 6), k + (c - k) * Math.pow(1 - i / 6, 1.15)]);
    for (let i = 1; i <= 6; i++) pts.push([hb * 0.97 * (i / 6), k + (c - k) * Math.pow(i / 6, 1.15)]);
    pts.push([hb, d], [-hb, d]);
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))));
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setXYZ(i, x, pa.getY(i), z0 + pa.getX(i));
    g.computeVertexNormals();
    root.add(new THREE.Mesh(g, o.topsides));
    if (o.name) {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(hb * 1.1, 4.4), Math.min(hb * 1.1, 4.4) / 4),
        new THREE.MeshStandardMaterial({ map: TX.transomName(o.name, o.port ?? ''), transparent: true, roughness: 0.4, metalness: 0.5 }),
      );
      plane.geometry.rotateY(-Math.PI / 2);
      plane.position.set(x - 0.02, Math.max(0.6, (c + d) / 2 + 0.1), z0);
      root.add(plane);
    }
  }

  // bulwark, cap & rail
  const edge = (s: number, a: number, b: number, inset = 0.02) => {
    const out: { x: number; z: number; y: number }[] = [];
    const step = p.L / 140;
    for (let x = a; s > 0 ? x <= b : x >= b; x += s > 0 ? step : -step) {
      out.push({ x, z: z0 + s * Math.max(0, F.halfBeam(x) - inset), y: F.deckY(x) });
    }
    return out;
  };
  const path = [...edge(1, F.xs + 0.25, F.xb - 0.02), ...edge(-1, F.xb - 0.02, F.xs + 0.25)];
  const bw = o.bulwark ?? 0;
  if (bw > 0) {
    root.add(new THREE.Mesh(strip(path.map((q) => ({ x: q.x, z: q.z, y0: q.y - 0.05, y1: q.y + bw })), [0, z0]), o.bulwarkMat ?? o.topsides));
    P.tube(path.map((q) => new THREE.Vector3(q.x, q.y + bw + 0.02, z0 + (q.z - z0) * 0.997)), 0.045, o.bulwarkMat === M.varnish ? M.varnish : M.teak);
  }
  if (o.rail) {
    const rp = path.filter((q) => q.x < F.xb - 0.4);
    P.tube(rp.map((q) => new THREE.Vector3(q.x, q.y + o.rail!, z0 + (q.z - z0) * 0.99)), 0.024, o.railMat ?? M.chrome);
    let acc = 0;
    for (let i = 1; i < rp.length; i++) {
      acc += Math.hypot(rp[i].x - rp[i - 1].x, rp[i].z - rp[i - 1].z);
      if (acc > 1.6) {
        acc = 0;
        const q = rp[i];
        P.cyl(0.018, 0.018, o.rail - bw, o.railMat ?? M.chrome, q.x, q.y + bw + (o.rail - bw) / 2, z0 + (q.z - z0) * 0.99, 6);
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/*  deckhouse                                                          */
/* ------------------------------------------------------------------ */

type HouseOpts = {
  outline: P2[]; y0: number; sill: number; head: number; top: number;
  door?: number; // open aft wall with a door of this width; undefined = closed
  body?: THREE.Material; mullion?: THREE.Material;
  roof?: { outline: P2[]; t: number };
  cx?: number;
};

function deckHouse(root: THREE.Object3D, M: Mats, h: HouseOpts) {
  const P = placer(root);
  const body = h.body ?? M.gel;
  const C: P2 = [h.cx ?? h.outline.reduce((s, q) => s + q[0], 0) / h.outline.length, 0];
  const ring = (y0: number, y1: number): StripPt[] => h.outline.map(([x, z]) => ({ x, z, y0, y1 }));
  const closed = h.door === undefined;
  root.add(new THREE.Mesh(strip(ring(h.y0, h.sill), C, closed), body));
  const gg = strip(ring(h.sill, h.head), C, closed);
  root.add(new THREE.Mesh(gg, M.glassOut), new THREE.Mesh(gg, M.glassIn));
  root.add(new THREE.Mesh(strip(ring(h.head, h.top), C, closed), body));
  // mullions
  let acc = 0;
  for (let i = 1; i < h.outline.length; i++) {
    const [x0, z0] = h.outline[i - 1], [x1, z1] = h.outline[i];
    acc += Math.hypot(x1 - x0, z1 - z0);
    if (acc > 2.2 && Math.abs(z1) > 0.4) {
      acc = 0;
      const m = P.box(0.07, h.head - h.sill, 0.07, h.mullion ?? M.graphite, x1, (h.sill + h.head) / 2, z1);
      m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    }
  }
  if (!closed) {
    const xa = h.outline[0][0];
    const zIn = Math.abs(h.outline[0][1]);
    const dw = h.door! / 2;
    for (const s of [1, -1]) {
      const g = strip([{ x: xa, z: s * dw, y0: h.y0, y1: h.head }, { x: xa, z: s * zIn, y0: h.y0, y1: h.head }], [xa + 5, 0]);
      root.add(new THREE.Mesh(g, M.glassOut), new THREE.Mesh(g, M.glassIn));
      P.box(0.07, h.head - h.y0, 0.07, h.mullion ?? M.graphite, xa, (h.y0 + h.head) / 2, s * dw);
    }
    P.box(0.1, h.top - h.head, zIn * 2, body, xa, (h.head + h.top) / 2, 0);
  }
  if (h.roof) {
    const r = slab(h.roof.outline, h.top, h.roof.t, body === M.varnish ? M.varnish : M.gel, Math.min(0.06, h.roof.t / 3));
    root.add(r);
  }
}

function glassRail(root: THREE.Object3D, M: Mats, pts: P2[], y: number, h = 0.95, closed = false, center: P2 = [0, 0]) {
  const sp = pts.map(([x, z]) => ({ x, z, y0: y, y1: y + h }));
  root.add(new THREE.Mesh(strip(sp, center, closed), M.balustrade));
  placer(root).tube(sp.map((q) => new THREE.Vector3(q.x, q.y1, q.z)), 0.022, M.chrome, closed);
}

/** Cambered triangular sail between three points. */
function sail(root: THREE.Object3D, M: Mats, tack: THREE.Vector3, head: THREE.Vector3, clew: THREE.Vector3, camber = 0.08, side = 1) {
  const g = grid(10, 14, (u, v) => {
    const L = new THREE.Vector3().lerpVectors(tack, head, v);
    const Cc = new THREE.Vector3().lerpVectors(clew, head, v);
    const q = new THREE.Vector3().lerpVectors(L, Cc, u);
    const chord = L.distanceTo(Cc);
    q.z += side * camber * chord * Math.sin(Math.PI * u) * (1 - v * 0.6);
    return [q.x, q.y, q.z];
  });
  root.add(new THREE.Mesh(g, M.sail));
}

function swimPlatform(root: THREE.Object3D, M: Mats, F: HullF, w: number, depth: number, y: number, steps = 0, deck = F.deckY(F.xs)) {
  const P = placer(root);
  P.box(depth, 0.14, w, M.teak, F.xs - depth / 2, y + 0.07, 0);
  P.box(depth, 0.08, w, M.gel, F.xs - depth / 2, y - 0.04, 0);
  if (steps > 0) {
    const rise = (deck - y) / steps;
    for (let k = 0; k < steps; k++) {
      const top = y + rise * (k + 1);
      const d = (depth * 0.75) * ((steps - k) / steps);
      P.box(d, top - y, Math.min(2.2, w * 0.35), M.gelSoft, F.xs - d / 2, y + (top - y) / 2, 0);
      P.box(d, 0.03, Math.min(2.2, w * 0.35), M.teak, F.xs - d / 2, top + 0.015, 0);
      P.box(0.04, 0.02, Math.min(2.0, w * 0.32), M.led, F.xs - d + 0.03, top - 0.03, 0);
    }
  }
}

/* ================================================================== */
/*  MOTOR YACHT                                                        */
/* ================================================================== */

function buildMotor(root: THREE.Group, M: Mats, s: BuildSpec, name: string, port: string): Anchors {
  const L = s.L, decks = s.decks ?? 2, small = L < 17;
  const p: HullP = {
    L, B: 0.16 * L + 1.9, D: 0.04 * L + 0.9, T: 0.025 * L + 0.3,
    bowFull: 0.6, bowPow: 0.55, sternBeam: 0.96, sheer: 0.02 * L + 0.06, stem: 0.85, deadrise: 0.32,
  };
  const F = hullFns(p);
  const P = placer(root);
  const FU = furniture(M);
  buildHull(root, M, F, p, {
    topsides: M.hull, boot: M.navy, deck: M.teak, bulwark: small ? 0.12 : 0.5, rail: small ? 0.65 : 0.92,
    accent: M.graphite, name, port,
  });

  const xs = F.xs, hb = F.hb, D = p.D;
  const xa = xs + (small ? 0.3 : 0.22) * L, hsx = xs + 0.6 * L, xn = xs + (small ? 0.74 : 0.78) * L;
  const hw = small ? hb - 0.4 : hb - 0.7;
  const floor = D + 0.1;
  const Hin = small ? 2.0 : L < 25 ? 2.25 : 2.6;
  const ceil = floor + Hin, head = ceil - (small ? 0.15 : 0.35), top = ceil + 0.1, sill = floor + (small ? 0.4 : 0.45);
  const roofAft = decks >= 2 ? xs + 0.08 * L : xa - 1.6;
  deckHouse(root, M, {
    outline: houseOutline(xa, hsx, xn, hw, 0.3), y0: D, sill, head, top, door: small ? 1.0 : 1.25,
    roof: { outline: houseOutline(roofAft, hsx + 0.3, xn + 0.5, hw + 0.3, 0.6), t: 0.22 },
  });
  for (const z of [1, -1]) P.cyl(0.055, 0.055, top - D, M.gel, roofAft + 0.4, (top + D) / 2, z * (hw + 0.05), 12);

  const x1 = xa + clamp(0.29 * L, 4.2, 12);
  const keys = furnishSalon(root, M, { x0: xa + 0.05, x1, zw: hw - 0.06, floor, ceil, sill, compact: small });
  P.box(Math.max(0.5, hsx - x1 - 0.4), Hin - 0.1, (hw - 0.3) * 2, M.darkFill, (x1 + hsx) / 2, floor + Hin / 2, 0);

  // aft deck
  const aftL = xa - xs - 1.0;
  if (aftL > 2.5) {
    for (const z of [1, -1]) {
      const sf = FU.sofa(Math.min(3.8, aftL * 0.6), 0.8, M.cushion, M.gelSoft);
      sf.position.set(xs + aftL * 0.55, D + 0.03, z * (hb - 0.95));
      sf.rotation.y = z > 0 ? Math.PI : 0;
      root.add(sf);
    }
  }
  swimPlatform(root, M, F, hb * 1.8, small ? 0.9 : 1.4, 0.45, small ? 0 : 5);

  let H = top + 0.22;
  let fbY = top + 0.22, fbAft = roofAft + 0.3, fbXs = hsx - 0.4, fbXn = xn - 0.6, fbHw = hw + 0.1;

  // upper deck (superyachts)
  if (decks >= 3) {
    const uy = top + 0.22, ua = xa + 0.13 * L, us = xs + 0.55 * L, un = xs + 0.68 * L, uw = hw - 0.35;
    const uHead = uy + 1.75, uTop = uy + 1.9;
    deckHouse(root, M, {
      outline: houseOutline(ua, us, un, uw, 0.3), y0: uy, sill: uy + 0.45, head: uHead, top: uTop,
      roof: { outline: houseOutline(ua - 0.11 * L, us + 0.4, un + 0.5, uw + 0.3, 0.6), t: 0.22 },
    });
    P.box(Math.max(1, us - ua - 0.2), uHead - uy - 0.1, (uw - 0.2) * 2, M.darkFill, (ua + us) / 2, (uy + uHead) / 2, 0);
    root.add(slab(rect(roofAft + 0.2, ua, hw + 0.1), uy, 0.02, M.teak, 0));
    for (const z of [1, -1]) P.cyl(0.05, 0.05, uTop - uy, M.gel, ua - 0.11 * L + 0.35, (uTop + uy) / 2, z * (uw + 0.05), 12);
    const sf = FU.sofa(Math.min(4.2, hw * 1.3), 0.9, M.cushion, M.gelSoft);
    sf.position.set(roofAft + 2.2, uy, 0); sf.rotation.y = Math.PI / 2; root.add(sf);
    P.rbox(1.2, 0.05, 1.8, 0.03, M.teak, roofAft + 3.4, uy + 0.45, 0);
    glassRail(root, M, [[ua - 0.2, hw + 0.15], [roofAft + 0.15, hw + 0.15], [roofAft + 0.15, -hw - 0.15], [ua - 0.2, -hw - 0.15]], uy, 1.0, false, [ua, 0]);
    fbY = uTop + 0.22; fbAft = ua - 0.11 * L + 0.2; fbXs = us; fbXn = un + 0.25; fbHw = uw + 0.1;
    H = fbY;
  }

  // flybridge
  if (decks >= 2) {
    const fbO = houseOutline(fbAft, fbXs, fbXn, fbHw, 0.5);
    root.add(slab(fbO, fbY, 0.02, M.teak, 0));
    glassRail(root, M, fbO.map(([x, z]) => [x, z * 1.02] as P2), fbY, 0.95, true, [(fbAft + fbXn) / 2, 0]);
    const htA = fbAft + 0.4, htN = fbAft + (fbXs - fbAft) * 0.85, HT = fbY + 2.3;
    root.add(slab(houseOutline(htA, htN - 1.2, htN + 1.5, fbHw - 0.2, 0.7), HT, 0.16, M.gel, 0.05));
    for (const [x, z] of [[htA + 0.5, fbHw - 0.5], [htA + 0.5, -fbHw + 0.5], [htN - 0.4, fbHw - 0.7], [htN - 0.4, -fbHw + 0.7]]) {
      P.cyl(0.05, 0.06, HT - fbY, M.chrome, x, (HT + fbY) / 2, z, 12);
    }
    // radar arch + domes
    const ax = (htA + htN) / 2;
    for (const z of [1, -1]) {
      const prof = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-1.2, 1.1), new THREE.Vector2(-1.9, 1.1), new THREE.Vector2(-0.8, 0)]);
      const g = new THREE.ExtrudeGeometry(prof, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
      g.translate(0, 0, -0.07);
      const m = new THREE.Mesh(g, M.gel);
      m.position.set(ax + 1.4, HT + 0.16, z * Math.min(1.5, fbHw - 0.6));
      root.add(m);
    }
    P.box(0.9, 0.11, Math.min(3.1, fbHw * 2 - 1.0), M.gel, ax - 0.05, HT + 1.25, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.gel);
    dome.position.set(ax - 0.05, HT + 1.31, 0.7); root.add(dome);
    P.box(0.16, 0.08, Math.min(2.2, fbHw * 1.5), M.black, ax + 0.05, HT + 1.72, -0.2);
    P.cyl(0.05, 0.05, 0.4, M.black, ax + 0.05, HT + 1.5, -0.2, 10);
    H = HT + 1.8;
    // helm
    const hx = htN - 1.0;
    P.rbox(1.6, 0.95, 0.85, 0.1, M.gel, hx, fbY + 0.47, 0);
    const sc = P.rbox(1.3, 0.03, 0.5, 0.02, M.screen, hx + 0.15, fbY + 0.97, 0); sc.rotation.z = 0.35;
    for (const z of [0.6, -0.6]) P.rbox(0.55, 0.45, 0.55, 0.1, M.cushion, hx - 0.9, fbY + 0.55, z);
    // lounge
    const ly = fbY, lx = htA + 1.6;
    const sf = FU.sofa(Math.min(3.4, fbHw * 1.2), 0.85, M.cushion, M.gelSoft);
    sf.position.set(lx - 0.7, ly, 0); sf.rotation.y = Math.PI / 2; root.add(sf);
    P.rbox(1.3, 0.05, 1.8, 0.03, M.teak, lx + 0.6, ly + 0.72, 0);
    P.cyl(0.07, 0.09, 0.7, M.chrome, lx + 0.6, ly + 0.36, 0, 10);
    // jacuzzi / sunpads forward
    const fx = htN + 1.2;
    if (L >= 26 && fbXn - fx > 3.2) {
      P.cyl(1.25, 1.25, 0.55, M.gel, fx + 1.4, fbY + 0.27, 0, 40);
      P.cyl(1.07, 1.07, 0.02, M.pool, fx + 1.4, fbY + 0.5, 0, 40);
      P.cyl(1.28, 1.28, 0.04, M.teak, fx + 1.4, fbY + 0.56, 0, 40);
    } else if (fbXn - fx > 1.6) {
      const pad = FU.sunpad(Math.min(2.0, fbXn - fx - 0.4), Math.min(2.6, fbHw * 1.4));
      pad.position.set(fx + 0.6, fbY, 0); root.add(pad);
    }
  }

  // foredeck
  const fdx = xn + 0.6, fdL = F.xb - 0.12 * L - fdx;
  if (fdL > 1.5) {
    const w = Math.min(3.2, F.halfBeam(fdx + fdL / 2) * 1.3);
    const pad = FU.sunpad(fdL, w);
    pad.position.set(fdx + fdL / 2, F.deckY(fdx + fdL / 2) + 0.04, 0);
    pad.rotation.z = -0.04;
    root.add(pad);
  }
  if (L >= 18) {
    for (const z of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        const cx = xs + (0.32 + i * 0.12) * L;
        const m = P.rbox(0.09 * L, Math.max(0.3, D * 0.16), 0.08, 0.12, M.darkGlass, cx, D * 0.45, z * (F.halfBeam(cx) * 0.98));
        m.rotation.y = 0;
      }
    }
  }
  const nl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M.red); nl.position.set(xn - 1.5, top - 0.3, -hw - 0.02); root.add(nl);
  const nr = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M.green); nr.position.set(xn - 1.5, top - 0.3, hw + 0.02); root.add(nr);

  return { L, H, xs, xa, entryY: floor + 1.4, keys, interior: true };
}

/* ================================================================== */
/*  SAILING YACHT                                                      */
/* ================================================================== */

function rig(root: THREE.Object3D, M: Mats, o: { mastX: number; base: number; height: number; boomY: number; boomEnd: number; bowX: number; bowY: number; sternX: number; sternY: number; shroudZ: number; jib?: boolean; mat?: THREE.Material; sails?: boolean }) {
  const P = placer(root);
  const mat = o.mat ?? M.chrome;
  const topY = o.base + o.height;
  P.cyl(0.07, 0.1, o.height, mat, o.mastX, o.base + o.height / 2, 0, 12);
  P.rod(new THREE.Vector3(o.mastX, o.boomY, 0), new THREE.Vector3(o.boomEnd, o.boomY, 0), 0.07, mat);
  const thin = M.rope;
  P.rod(new THREE.Vector3(o.bowX, o.bowY, 0), new THREE.Vector3(o.mastX, topY * 0.96, 0), 0.012, thin);
  P.rod(new THREE.Vector3(o.sternX, o.sternY, 0), new THREE.Vector3(o.mastX, topY, 0), 0.012, thin);
  for (const z of [1, -1]) {
    P.rod(new THREE.Vector3(o.mastX - 0.3, o.base, z * o.shroudZ), new THREE.Vector3(o.mastX, topY * 0.98, 0), 0.01, thin);
    P.rod(new THREE.Vector3(o.mastX + 0.6, o.base, z * o.shroudZ), new THREE.Vector3(o.mastX, topY * 0.62, z * 0.9), 0.01, thin);
    P.rod(new THREE.Vector3(o.mastX, topY * 0.62, 0), new THREE.Vector3(o.mastX, topY * 0.62, z * 0.9), 0.02, mat);
  }
  if (o.sails === false) {
    // furled main on the boom
    P.rod(new THREE.Vector3(o.mastX - 0.2, o.boomY + 0.18, 0), new THREE.Vector3(o.boomEnd + 0.3, o.boomY + 0.14, 0), 0.16, M.canvas);
    return;
  }
  sail(root, M, new THREE.Vector3(o.mastX - 0.12, o.boomY + 0.1, 0), new THREE.Vector3(o.mastX - 0.12, topY * 0.97, 0), new THREE.Vector3(o.boomEnd + 0.15, o.boomY + 0.15, 0), 0.07, 1);
  if (o.jib !== false) {
    const head = new THREE.Vector3(o.mastX + (o.bowX - o.mastX) * 0.08, topY * 0.84, 0);
    const tack = new THREE.Vector3(o.bowX - 0.1, o.bowY + 0.3, 0);
    const clew = new THREE.Vector3(o.mastX - (o.mastX - o.boomEnd) * 0.25, o.base + 0.5, 1.1);
    sail(root, M, tack, head, clew, 0.09, 1);
  }
}

function buildSail(root: THREE.Group, M: Mats, s: BuildSpec, name: string, port: string): Anchors {
  const L = s.L;
  const p: HullP = {
    L, B: Math.min(0.27 * L + 0.6, 5.2), D: 0.06 * L + 0.45, T: 0.45,
    bowFull: 0.5, bowPow: 0.75, sternBeam: 0.88, sheer: 0.22, stem: 0.95, deadrise: 0.5, sternRise: 0.25,
  };
  const F = hullFns(p);
  const P = placer(root);
  const FU = furniture(M);
  const xs = F.xs, hb = F.hb, D = p.D;
  const xa = xs + 0.34 * L, hsx = xs + 0.58 * L, xn = xs + 0.7 * L, hw = hb * 0.62;
  const floor = D - 0.85, top = D + 1.05, ceil = D + 0.98, sill = D + 0.4, head = D + 0.85;
  const x1 = xa + Math.min(0.3 * L, 5.4);
  buildHull(root, M, F, p, {
    topsides: M.hull, boot: M.navy, deck: M.teak, deckCut: { x0: xa, x1, hw }, bulwark: 0.08, rail: 0.68, accent: null, name, port,
  });
  // keel + rudder
  const kd = 0.13 * L + 0.6;
  const keel = P.box(0.11 * L, kd - 0.4, 0.14, M.navy, xs + 0.47 * L, -0.4 - (kd - 0.4) / 2, 0);
  keel.geometry = new THREE.BoxGeometry(0.11 * L, kd - 0.4, 0.14);
  P.rbox(0.13 * L, 0.35, 0.4, 0.15, M.navy, xs + 0.46 * L, -kd, 0);
  P.box(0.05 * L, 1.2, 0.08, M.navy, xs + 0.12 * L, -0.6, 0);

  deckHouse(root, M, {
    outline: houseOutline(xa, hsx, xn, hw, 0.25), y0: D, sill, head, top, door: 0.8,
    roof: { outline: houseOutline(xa - 0.05, hsx, xn + 0.1, hw + 0.06, 0.3), t: 0.06 },
  });
  // interior below deck
  const keys = furnishSalon(root, M, { x0: xa + 0.05, x1, zw: hw - 0.06, floor, ceil, sill, compact: true });
  for (const z of [1, -1]) {
    // underside of the side decks between hull and house
    P.box(x1 - xa, 0.04, hb * 0.32, M.ceiling, (xa + x1) / 2, D - 0.04, z * (hw + hb * 0.16));
  }
  P.box(Math.max(0.4, xn - x1 - 0.6), top - D - 0.1, (hw - 0.3) * 2, M.darkFill, (x1 + xn) / 2 - 0.2, D + (top - D) / 2, 0);
  // companionway steps
  for (let k = 0; k < 3; k++) P.box(0.3, 0.04, 0.7, M.teak, xa + 0.1 + k * 0.25, D - 0.25 - k * 0.22, 0);
  // cockpit
  const cx0 = xs + 0.07 * L, cx1 = xa - 0.1;
  for (const z of [1, -1]) {
    P.rbox(cx1 - cx0 - 0.6, 0.42, 0.5, 0.05, M.teak, (cx0 + cx1) / 2 + 0.3, D + 0.21, z * (hb * 0.62));
    P.rbox(cx1 - cx0 - 0.6, 0.12, 0.5, 0.05, M.cushionNavy, (cx0 + cx1) / 2 + 0.3, D + 0.48, z * (hb * 0.62));
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 32), M.chrome);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(cx0 + 0.3, D + 0.85, z * hb * 0.4);
    root.add(wheel);
    P.cyl(0.05, 0.08, 0.45, M.chrome, cx0 + 0.3, D + 0.22, z * hb * 0.4, 10);
  }
  P.rbox(1.1, 0.05, 0.6, 0.02, M.teak, (cx0 + cx1) / 2 + 0.4, D + 0.72, 0);
  P.cyl(0.05, 0.05, 0.7, M.chrome, (cx0 + cx1) / 2 + 0.4, D + 0.35, 0, 8);
  // foredeck pad
  const pad = FU.sunpad(Math.min(1.8, 0.12 * L), Math.min(2.0, hw * 1.5));
  pad.position.set(xn + 0.15 * L * 0.6, F.deckY(xn + 1) + 0.02, 0); pad.scale.y = 0.6;
  root.add(pad);
  swimPlatform(root, M, F, hb * 1.4, 0.7, 0.35, 0);

  const mastX = xs + 0.6 * L, mh = 1.3 * L;
  rig(root, M, {
    mastX, base: top, height: mh, boomY: top + 0.55, boomEnd: xs + 0.3 * L,
    bowX: F.xb - 0.1, bowY: F.deckY(F.xb - 0.1), sternX: xs + 0.2, sternY: D + 0.7, shroudZ: hb * 0.92,
  });
  return { L, H: top + mh, xs, xa, entryY: floor + 1.42, keys, interior: true };
}

/* ================================================================== */
/*  CATAMARAN                                                          */
/* ================================================================== */

function buildCat(root: THREE.Group, M: Mats, s: BuildSpec, name: string, port: string): Anchors {
  const L = s.L, B = 0.53 * L, hbh = 0.085 * L, zc = B / 2 - hbh;
  const p: HullP = { L, B: hbh * 2, D: 0.1 * L + 0.1, T: 0.4, bowFull: 0.55, bowPow: 0.85, sternBeam: 0.92, sheer: 0.15, stem: 0.95, deadrise: 0.6 };
  const F = hullFns(p);
  const P = placer(root);
  const FU = furniture(M);
  for (const z of [1, -1]) {
    buildHull(root, M, F, p, { z: z * zc, topsides: M.hull, boot: M.navy, deck: M.gelSoft, bulwark: 0, rail: 0, accent: M.graphite, name: z > 0 ? undefined : name, port });
  }
  const xs = F.xs, D = p.D;
  // bridge deck
  const bx0 = xs + 0.04 * L, bx1 = xs + 0.78 * L;
  const bridge = houseOutline(bx0, bx1 - 1.2, bx1, B / 2 - 0.05, 0.3);
  root.add(slab(bridge, D - 0.45, 0.45, M.gel, 0.06));
  root.add(slab(rect(bx0 + 0.1, xs + 0.32 * L, B / 2 - 0.3), D, 0.02, M.teak, 0));
  // trampoline + forward beam
  const tr = new THREE.Mesh(new THREE.PlaneGeometry(F.xb - 0.6 - bx1, (zc - hbh * 0.6) * 2), M.net);
  tr.rotation.x = -Math.PI / 2;
  tr.position.set((bx1 + F.xb - 0.6) / 2, D - 0.08, 0);
  root.add(tr);
  P.rod(new THREE.Vector3(F.xb - 0.6, D, -zc), new THREE.Vector3(F.xb - 0.6, D, zc), 0.08, M.gel);

  const xa = xs + 0.33 * L, hsx = xs + 0.63 * L, xn = xs + 0.76 * L, hw = B / 2 - 0.45;
  const floor = D + 0.05, ceil = D + 2.05, sill = D + 0.75, head = D + 1.95, top = D + 2.2;
  deckHouse(root, M, {
    outline: houseOutline(xa, hsx, xn, hw, 0.4), y0: D, sill, head, top, door: 1.3,
    roof: { outline: houseOutline(xs + 0.06 * L, hsx + 0.2, xn + 0.25, hw + 0.15, 0.6), t: 0.16 },
  });
  for (const z of [1, -1]) P.cyl(0.05, 0.05, top - D, M.gel, xs + 0.06 * L + 0.35, (top + D) / 2, z * (hw + 0.05), 12);
  const x1 = xa + Math.max(4.2, 0.32 * L);
  const keys = furnishSalon(root, M, { x0: xa + 0.05, x1, zw: hw - 0.06, floor, ceil, sill, compact: true });
  P.box(Math.max(0.4, hsx - x1 - 0.3), ceil - floor - 0.1, (hw - 0.4) * 2, M.darkFill, (x1 + hsx) / 2, (floor + ceil) / 2, 0);
  // cockpit lounge
  const cl = FU.sofa(Math.min(3.2, hw * 1.2), 0.8, M.cushion, M.gelSoft);
  cl.position.set(xs + 0.1 * L, D, 0); cl.rotation.y = -Math.PI / 2; root.add(cl);
  P.rbox(1.0, 0.05, 1.6, 0.03, M.teak, xs + 0.1 * L + 1.0, D + 0.72, 0);
  P.cyl(0.06, 0.08, 0.7, M.chrome, xs + 0.1 * L + 1.0, D + 0.36, 0, 10);
  // flybridge
  const fy = top + 0.16;
  let H = fy;
  if (s.power || L >= 14) {
    const fo = houseOutline(xs + 0.2 * L, hsx - 0.6, hsx + 0.6, Math.min(hw - 0.4, 1.8), 0.4);
    root.add(slab(fo, fy, 0.02, M.teak, 0));
    glassRail(root, M, fo, fy, 0.9, true, [(xs + 0.2 * L + hsx) / 2, 0]);
    P.rbox(1.2, 0.9, 0.8, 0.1, M.gel, hsx - 0.6, fy + 0.45, 0);
    const pad = FU.sunpad(1.8, 2.2); pad.position.set(xs + 0.2 * L + 1.4, fy, 0); root.add(pad);
    const HT = fy + 2.2;
    root.add(slab(houseOutline(xs + 0.2 * L + 0.2, hsx - 1.2, hsx + 0.3, Math.min(hw - 0.5, 1.7), 0.5), HT, 0.12, M.gel, 0.04));
    for (const [x, z] of [[xs + 0.2 * L + 0.5, 1.3], [xs + 0.2 * L + 0.5, -1.3], [hsx - 0.2, 1.2], [hsx - 0.2, -1.2]]) {
      P.cyl(0.045, 0.05, HT - fy, M.chrome, x, (HT + fy) / 2, z, 10);
    }
    H = HT + 0.2;
  }
  if (!s.power) {
    const mastX = xs + 0.66 * L, mh = 1.4 * L;
    rig(root, M, {
      mastX, base: top + 0.16, height: mh, boomY: top + (s.power || L >= 14 ? 2.7 : 0.7), boomEnd: xs + 0.25 * L,
      bowX: F.xb - 0.6, bowY: D, sternX: xs + 0.3, sternY: D + 0.3, shroudZ: zc,
    });
    H = top + mh;
  }
  return { L, H, xs, xa, entryY: floor + 1.42, keys, interior: true };
}

/* ================================================================== */
/*  GULET                                                              */
/* ================================================================== */

function buildGulet(root: THREE.Group, M: Mats, s: BuildSpec, name: string, port: string): Anchors {
  const L = s.L;
  const wood = s.hull === undefined;
  const p: HullP = {
    L, B: 0.22 * L + 1.0, D: 0.06 * L + 0.9, T: 0.07 * L + 0.4,
    bowFull: 0.48, bowPow: 0.62, sternBeam: 0.72, sheer: 0.05 * L, sheerAft: 0.35, stem: 1.05, deadrise: 0.7, sternRise: 0.45 * (0.06 * L + 0.9),
  };
  const F = hullFns(p);
  const P = placer(root);
  const FU = furniture(M);
  const xs = F.xs, hb = F.hb;
  const xa = xs + 0.24 * L, hsx = xs + 0.5 * L, xn = xs + 0.57 * L, hw = hb * 0.6;
  const base = F.deckY(xa + 1);
  const floor = base - 0.6, ceil = base + 1.45, sill = base + 0.55, head = base + 1.3, top = base + 1.55;
  const x1 = xa + Math.min(0.22 * L, 7);
  buildHull(root, M, F, p, {
    topsides: wood ? M.mahogany : M.hull, boot: M.navy, deck: M.teak, deckCut: { x0: xa, x1, hw },
    bulwark: 0.65, bulwarkMat: M.varnish, rail: 0, accent: wood ? null : M.varnish, name, port,
  });
  deckHouse(root, M, {
    outline: houseOutline(xa, hsx, xn, hw, 0.3), y0: base - 0.1, sill, head, top, door: 1.0,
    body: M.varnish, mullion: M.varnish,
    roof: { outline: houseOutline(xa - 0.1, hsx, xn + 0.15, hw + 0.12, 0.35), t: 0.12 },
  });
  const keys = furnishSalon(root, M, { x0: xa + 0.05, x1, zw: hw - 0.06, floor, ceil, sill });
  for (const z of [1, -1]) P.box(x1 - xa, 0.04, hb - hw + 0.1, M.ceiling, (xa + x1) / 2, base - 0.12, z * (hw + (hb - hw) / 2));
  P.box(Math.max(0.4, xn - x1 - 0.8), top - base - 0.2, (hw - 0.3) * 2, M.darkFill, (x1 + xn) / 2 - 0.3, (base + top) / 2, 0);
  for (let k = 0; k < 3; k++) P.box(0.3, 0.04, 0.9, M.teak, xa + 0.15 + k * 0.28, base - 0.15 - k * 0.15, 0);

  // aft deck lounge under a bimini
  const ax0 = xs + 0.05 * L, ax1 = xa - 0.3;
  const ay = F.deckY((ax0 + ax1) / 2);
  for (const z of [1, -1]) {
    const sf = FU.sofa(Math.min(4.5, ax1 - ax0 - 0.6), 0.85, M.cushion, M.varnish);
    sf.position.set((ax0 + ax1) / 2, ay, z * (F.halfBeam((ax0 + ax1) / 2) - 0.75));
    sf.rotation.y = z > 0 ? Math.PI : 0;
    root.add(sf);
  }
  P.rbox(Math.min(3.2, ax1 - ax0 - 1.4), 0.06, 1.1, 0.03, M.varnish, (ax0 + ax1) / 2, ay + 0.74, 0);
  const bimY = ay + 2.25;
  P.box(ax1 - ax0 + 0.3, 0.05, F.halfBeam(ax0 + 1) * 1.8, M.canvas, (ax0 + ax1) / 2, bimY, 0);
  for (const [x, z] of [[ax0 + 0.2, 1], [ax0 + 0.2, -1], [ax1, 1], [ax1, -1]]) {
    P.cyl(0.04, 0.04, bimY - ay, M.chrome, x, (bimY + ay) / 2, z * (F.halfBeam(x) - 0.25), 8);
  }
  // foredeck pads
  const fx = xs + 0.66 * L;
  const pad = FU.sunpad(Math.min(4, 0.12 * L), Math.min(3.6, F.halfBeam(fx) * 1.3));
  pad.position.set(fx + 0.06 * L, F.deckY(fx + 0.06 * L) + 0.02, 0);
  root.add(pad);
  // bowsprit
  const bt = new THREE.Vector3(F.xb, F.deckY(F.xb) + 0.15, 0);
  P.rod(bt, new THREE.Vector3(F.xb + 0.12 * L, bt.y + 0.5, 0), 0.09, M.varnish);
  // two masts with furled sails
  const sternY = F.deckY(xs) + 0.4;
  rig(root, M, {
    mastX: xs + 0.64 * L, base: F.deckY(xs + 0.64 * L), height: 0.78 * L, boomY: F.deckY(xs + 0.64 * L) + 2.2, boomEnd: xs + 0.62 * L - 0.18 * L,
    bowX: F.xb + 0.12 * L, bowY: bt.y + 0.5, sternX: xs + 0.38 * L, sternY: top, shroudZ: hb * 0.95, mat: M.varnish, sails: false,
  });
  rig(root, M, {
    mastX: xs + 0.36 * L, base: top, height: 0.56 * L, boomY: top + 2.6, boomEnd: xs + 0.1 * L,
    bowX: xs + 0.6 * L, bowY: F.deckY(xs + 0.6 * L) + 1, sternX: xs + 0.3, sternY, shroudZ: hb * 0.9, mat: M.varnish, sails: false,
  });
  swimPlatform(root, M, F, hb * 1.2, 0.9, 0.5, 0);
  return { L, H: F.deckY(xs + 0.64 * L) + 0.78 * L, xs, xa, entryY: floor + 1.42, keys, interior: true };
}

/* ================================================================== */
/*  SPEED BOAT / RIB                                                   */
/* ================================================================== */

function buildSpeed(root: THREE.Group, M: Mats, s: BuildSpec, name: string, port: string): Anchors {
  const L = s.L, rib = !!s.rib;
  const p: HullP = {
    L, B: 0.3 * L + 0.4 - (rib ? 0.5 : 0), D: rib ? 0.07 * L + 0.25 : 0.1 * L + 0.25, T: 0.04 * L + 0.2,
    bowFull: 0.42, bowPow: 0.6, sternBeam: 1, sheer: rib ? 0.15 : 0.28, stem: 0.85, deadrise: 0.55,
  };
  const F = hullFns(p);
  const P = placer(root);
  const FU = furniture(M);
  const xs = F.xs, hb = F.hb, D = p.D;
  buildHull(root, M, F, p, {
    topsides: M.hull, boot: rib ? M.hull : M.navy, deck: M.teak, bulwark: rib ? 0 : 0.5, rail: rib ? 0 : 0.78,
    accent: rib ? null : M.graphite, name: rib ? undefined : name, port,
  });
  if (rib) {
    const pts: THREE.Vector3[] = [];
    for (let x = xs - 0.4; x <= F.xb; x += 0.25) pts.push(new THREE.Vector3(x, F.deckY(x) + 0.05, F.halfBeam(x) + 0.2));
    const back = pts.slice().reverse().map((v) => new THREE.Vector3(v.x, v.y, -v.z));
    P.tube([...pts, new THREE.Vector3(F.xb + 0.3, F.deckY(F.xb) + 0.15, 0), ...back], 0.27, M.tube);
  }
  const cx = xs + 0.5 * L;
  // console + windshield
  const cw = Math.min(1.3, hb * 0.75);
  P.rbox(1.0, 1.05, cw, 0.1, M.gel, cx, D + 0.52, 0);
  const wsg = new THREE.PlaneGeometry(cw + 0.1, 0.55);
  wsg.rotateY(Math.PI / 2); // span the beam
  wsg.rotateZ(0.5); // rake the top aft
  const ws = new THREE.Mesh(wsg, M.balustrade);
  ws.position.set(cx + 0.42, D + 1.28, 0);
  root.add(ws);
  const sc = P.rbox(0.5, 0.03, cw * 0.7, 0.02, M.screen, cx + 0.1, D + 1.07, 0); sc.rotation.z = 0.4;
  // leaning post / helm seat
  P.rbox(0.7, 0.75, cw, 0.12, M.cushion, cx - 0.95, D + 0.5, 0);
  P.rbox(0.25, 0.5, cw, 0.1, M.cushionNavy, cx - 1.25, D + 1.05, 0);
  // T-top
  let H = D + 1.6;
  if (s.ttop) {
    const ty = D + 2.25;
    root.add(slab(houseOutline(cx - 1.7, cx + 0.3, cx + 1.0, Math.min(1.25, hb - 0.2), 0.3), ty, 0.1, M.gel, 0.03));
    for (const [x, z] of [[cx - 1.4, 0.7], [cx - 1.4, -0.7], [cx + 0.6, 0.6], [cx + 0.6, -0.6]]) P.cyl(0.035, 0.035, ty - D, M.chrome, x, (ty + D) / 2, z, 8);
    H = ty + 0.1;
  }
  // aft sun lounge across the transom
  const sp = FU.sunpad(Math.min(1.5, 0.14 * L), hb * 1.6);
  sp.position.set(xs + 0.1 * L, D, 0); root.add(sp);
  // bow seating
  const bx = xs + 0.76 * L;
  const bp = FU.sunpad(Math.min(1.8, 0.14 * L), F.halfBeam(bx) * 1.3);
  bp.position.set(bx, F.deckY(bx) - 0.02, 0); root.add(bp);
  // outboards
  const n = L >= 11 ? 3 : L >= 9 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const z = (i - (n - 1) / 2) * 0.62;
    P.rbox(0.55, 0.62, 0.42, 0.15, M.engine, xs - 0.45, D - 0.05, z);
    P.box(0.18, 1.0, 0.12, M.black, xs - 0.38, D - 0.75, z);
    P.box(0.3, 0.12, 0.16, M.black, xs - 0.38, -0.25, z);
  }
  P.box(0.25, 0.4, hb * 1.4, M.gelSoft, xs - 0.12, D - 0.35, 0);
  const keys: TourKey[] = [
    { pos: [xs + 0.12 * L, D + 1.6, 0.35], look: [F.xb, D + 0.85, 0], fov: 62, exposure: 0.55, inside: 0 },
    { pos: [cx - 0.9, D + 1.62, 0], look: [F.xb + 8, D + 0.7, 0], fov: 64, exposure: 0.55, inside: 0 },
    { pos: [F.xb - 0.16 * L, D + 1.5, 0.35], look: [F.xb + 30, D - 1.5, -16], fov: 60, exposure: 0.5, inside: 0 },
  ];
  return { L, H, xs, xa: xs + 0.15 * L, entryY: D + 1.6, keys, interior: false };
}

/* ------------------------------------------------------------------ */

export function buildBoat(spec: BuildSpec, name = 'NOVAMAR', port = 'Bodrum') {
  const root = new THREE.Group();
  const M = makeMaterials({ hull: spec.hull, accent: spec.accent, wood: spec.wood });
  const fn = { motoryat: buildMotor, yelkenli: buildSail, katamaran: buildCat, gulet: buildGulet, surat: buildSpeed }[spec.kind];
  const anchors = fn(root, M, spec, name, port);
  mergeStatic(root);
  return { root, anchors };
}
