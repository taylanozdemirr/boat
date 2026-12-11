/* Live 3D preview of a listing's generated model, with orbit controls. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWorld } from '../world';
import { buildBoat } from '../boatgen';
import type { BuildSpec } from '../../data/boats';

export function createPreview(host: HTMLElement) {
  const canvas = document.createElement('canvas');
  host.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const camera = new THREE.PerspectiveCamera(38, 4 / 3, 0.1, 20000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.6;
  controls.addEventListener('start', () => (controls.autoRotate = false));

  let scene: THREE.Scene | null = null;
  let world: ReturnType<typeof createWorld> | null = null;
  let visible = true;
  let lastKey = '';

  function dispose() {
    if (!scene) return;
    scene.traverse((o: any) => {
      o.geometry?.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => m.dispose());
    });
    (scene.environment as any)?.dispose?.();
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /** Rebuilds the scene; keeps the camera unless the boat size changed a lot. */
  function set(spec: BuildSpec, name: string, port: string) {
    const key = JSON.stringify([spec, name, port]);
    if (key === lastKey) return;
    const prevL = scene ? (scene.userData.L as number) : 0;
    lastKey = key;
    dispose();
    scene = new THREE.Scene();
    world = createWorld(scene, renderer, spec.light ?? 'golden');
    const { root, anchors: a } = buildBoat(spec, name || 'TEKNE', port || '');
    scene.add(root);
    scene.userData.L = a.L;
    const sc = world.sunLight.shadow.camera;
    const r = Math.max(10, a.L * 0.85);
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.updateProjectionMatrix();
    renderer.toneMappingExposure = 0.46 * world.exposure;
    if (!prevL || Math.abs(prevL - a.L) / a.L > 0.25) {
      const L = a.L;
      camera.position.set(0.95 * L + 3, 0.22 * L + 2, -0.85 * L - 3);
      controls.target.set(0, Math.min(a.H, L * 0.9) * 0.25, 0);
      controls.minDistance = L * 0.6;
      controls.maxDistance = L * 3.2;
    }
    controls.update();
  }

  /** JPEG of the current view, used as card preview for listings without photos. */
  function snapshot() {
    if (!scene) return '';
    renderer.render(scene, camera);
    return canvas.toDataURL('image/jpeg', 0.8);
  }

  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(host);
  new ResizeObserver(resize).observe(host);
  resize();

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta();
    if (!visible || !scene || document.hidden) return;
    controls.update();
    world!.update(dt, clock.elapsedTime);
    renderer.render(scene, camera);
  });

  return { set, snapshot };
}
