import * as THREE from 'three';
import type { Anchors } from './boatgen';
import { clamp } from './kit';

/*
 * Drone flight path. Nine keyframes, one per chapter; scroll progress 0..1 is
 * mapped evenly across them. The outdoor keys scale with the boat's size, the
 * last three come from the boat itself (salon or cockpit).
 */
export type Key = { pos: number[]; look: number[]; fov: number; exposure: number; inside: number };

export function makeKeys(a: Anchors): Key[] {
  const L = a.L, H = a.H;
  const f = clamp(L / 42, 0.28, 1);
  return [
    { pos: [60 * f, 130 * f, 330 * f], look: [-20 * f, -95 * f, -240 * f], fov: 52, exposure: 0.38, inside: 0 },
    { pos: [-70 * f, 52 * f, 150 * f], look: [0, 0.2 * H, 0], fov: 46, exposure: 0.44, inside: 0 },
    { pos: [-0.85 * L - 4, 0.12 * L + 2.5, -1.15 * L - 5], look: [0.02 * L, 0.3 * H, 0], fov: 42, exposure: 0.46, inside: 0 },
    { pos: [0.95 * L + 4, 0.18 * L + 2.5, -0.5 * L - 3], look: [0.05 * L, 0.32 * H, 0], fov: 42, exposure: 0.46, inside: 0 },
    { pos: [0.6 * L + 5, Math.max(L, H * 1.25) + 8, 0.7 * L + 5], look: [-0.05 * L, 0.35 * H, 0], fov: 42, exposure: 0.48, inside: 0 },
    { pos: [a.xs - 0.45 * L - 6, a.entryY + 1.1, 0], look: [a.xa, a.entryY - 0.1, 0], fov: 46, exposure: 0.5, inside: 0 },
    ...a.keys,
  ];
}

export function createFlight(keys: Key[], exposureScale = 1) {
  const posCurve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.look)), false, 'centripetal');
  const n = keys.length - 1;

  const lerpKey = (p: number, f: (k: Key) => number) => {
    const s = Math.min(n - 1e-6, Math.max(0, p * n));
    const i = Math.floor(s);
    const t = s - i;
    const e = t * t * (3 - 2 * t);
    return f(keys[i]) * (1 - e) + f(keys[i + 1]) * e;
  };

  // linger near keyframes
  const ease = (p: number) => {
    const s = Math.min(n, Math.max(0, p * n));
    const i = Math.min(n - 1, Math.floor(s));
    const t = s - i;
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    return (i + t * 0.35 + e * 0.65) / n;
  };

  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  return {
    count: keys.length,
    sample(p: number) {
      const u = ease(p);
      posCurve.getPoint(u, pos);
      lookCurve.getPoint(u, look);
      const inside = lerpKey(p, (k) => k.inside);
      // interiors are lit by lamps, so the sky preset only scales the outdoor part
      const ex = lerpKey(p, (k) => k.exposure);
      return { pos, look, fov: lerpKey(p, (k) => k.fov), exposure: ex * (exposureScale + (1 - exposureScale) * inside), inside };
    },
  };
}
