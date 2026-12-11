import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createWorld } from './world';
import { buildBoat } from './boatgen';
import type { Boat } from '../data/boats';
import { hullName } from '../data/boats';

/*
 * Dev tool: renders the listing photos for every boat with the same engine as
 * the tour and posts them to the dev server (see astro.config.mjs).
 */

const W = 1600, H = 1000;

function capBloom(bloom: UnrealBloomPass) {
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(
    'gl_FragColor = mix( outputColor, texel, alpha );',
    `vec3 b = max( texel.rgb - vec3( luminosityThreshold ), 0.0 );
     float bl = luminance( b );
     b *= min( 1.0, 1.5 / max( bl, 1e-4 ) );
     gl_FragColor = vec4( b, 1.0 );`,
  );
  bloom.materialHighPassFilter.needsUpdate = true;
}

async function save(file: string, canvas: HTMLCanvasElement, q = 0.86) {
  const data = canvas.toDataURL('image/jpeg', q);
  const r = await fetch('/__save', { method: 'POST', body: JSON.stringify({ file, data }) });
  if (!r.ok) throw new Error(await r.text());
}

export async function renderBoats(list: Boat[], log: (s: string) => void, preview?: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const small = document.createElement('canvas');
  small.width = 800; small.height = 500;

  for (const b of list) {
    const t0 = performance.now();
    const scene = new THREE.Scene();
    const world = createWorld(scene, renderer, b.build.light ?? 'golden');
    const { root, anchors: a } = buildBoat(b.build, hullName(b), b.city);
    scene.add(root);
    const L = a.L, Hh = a.H;
    const sc = world.sunLight.shadow.camera;
    const r = Math.max(10, L * 0.85);
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.updateProjectionMatrix();

    const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 20000);
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
    composer.setPixelRatio(1);
    composer.setSize(W, H);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.35, 6);
    capBloom(bloom);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    const out = 0.46 * world.exposure;
    const tall = Math.min(Hh, L * 0.9);
    type Shot = { pos: number[]; look: number[]; fov: number; ex: number };
    const shots: Shot[] = [
      { pos: [0.92 * L + 2, 0.15 * L + 1.6, -0.8 * L - 2], look: [0.04 * L, 0.26 * tall, 0], fov: 38, ex: out },
      { pos: [0.04 * L, 0.06 * L + 1.2, -1.5 * L - 3], look: [0.04 * L, 0.24 * tall, 0], fov: 36, ex: out },
      { pos: [-0.95 * L - 2, 0.12 * L + 1.8, -0.6 * L - 2], look: [-0.05 * L, 0.22 * tall, 0], fov: 40, ex: out },
      { pos: [0.55 * L + 3, 0.8 * L + 0.5 * tall + 6, -0.6 * L - 3], look: [0, 0.12 * tall, 0], fov: 40, ex: out * 1.05 },
      { pos: a.keys[1].pos, look: a.keys[1].look, fov: a.keys[1].fov, ex: a.interior ? a.keys[1].exposure : out * 1.1 },
      { pos: a.keys[2].pos, look: a.keys[2].look, fov: a.keys[2].fov, ex: a.interior ? Math.max(0.36, a.keys[2].exposure * (0.6 + 0.4 * world.exposure)) : out * 1.1 },
    ];

    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      camera.position.set(s.pos[0], s.pos[1], s.pos[2]);
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
      camera.lookAt(s.look[0], s.look[1], s.look[2]);
      renderer.toneMappingExposure = s.ex;
      bloom.threshold = 3.4 / s.ex;
      world.update(0.016, 3 + i);
      composer.render();
      composer.render(); // second pass: water reflection settles
      // copy the composer output to the visible canvas
      renderer.setRenderTarget(null);
      await save(`boats/${b.slug}/${i + 1}.jpg`, canvas);
      if (i === 0) {
        const g = small.getContext('2d')!;
        g.drawImage(canvas, 0, 0, 800, 500);
        await save(`boats/${b.slug}/card.jpg`, small, 0.82);
        if (preview) preview.src = small.toDataURL('image/jpeg', 0.7);
      }
    }
    log(`${b.slug}: ${shots.length + 1} görüntü (${Math.round(performance.now() - t0)} ms)`);

    // free GPU memory before the next boat
    scene.traverse((o: any) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => m.dispose());
    });
    (scene.environment as any)?.dispose?.();
    composer.dispose();
    await new Promise((r) => setTimeout(r, 30));
  }
  renderer.dispose();
}
