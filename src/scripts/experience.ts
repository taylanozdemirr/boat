import * as THREE from 'three';
import Lenis from 'lenis';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createWorld } from './world';
import { buildBoat } from './boatgen';
import { createFlight, makeKeys } from './flight';
import type { BuildSpec } from '../data/boats';
import { createAudio } from './audio';
import { pushInbox, formData } from './inbox';


const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function start(opts: { build: BuildSpec; hullName: string; homePort: string }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('webgl') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const mobile = Math.min(innerWidth, innerHeight) < 700;
  const dpr = Math.min(window.devicePixelRatio, mobile ? 1.5 : 1.75);
  const startDpr = Math.min(dpr, 1.25);
  renderer.setPixelRatio(startDpr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.45;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // the water reflection re-renders the scene; render the shadow map once per frame only
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 20000);

  const world = createWorld(scene, renderer, opts.build.light ?? 'golden');
  const { root: yacht, anchors } = buildBoat(opts.build, opts.hullName, opts.homePort);
  scene.add(yacht);
  const flight = createFlight(makeKeys(anchors), world.exposure);
  const audio = createAudio();

  /* ---------- post-processing ---------- */
  const rt = new THREE.WebGLRenderTarget(innerWidth * startDpr, innerHeight * startDpr, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(startDpr);
  composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.24, 0.35, 6);
  // keep only the part above the threshold and cap it, so a huge HDR sky can't flood the frame
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(
    'gl_FragColor = mix( outputColor, texel, alpha );',
    `vec3 b = max( texel.rgb - vec3( luminosityThreshold ), 0.0 );
     float bl = luminance( b );
     b *= min( 1.0, 1.5 / max( bl, 1e-4 ) );
     gl_FragColor = vec4( b, 1.0 );`,
  );
  bloom.materialHighPassFilter.needsUpdate = true;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- scroll ---------- */
  const lenis = new Lenis({ lerp: reduceMotion ? 1 : 0.07, smoothWheel: true, wheelMultiplier: 0.9 });
  const flightEl = document.getElementById('flight')!;
  let flightLen = 1;
  const measure = () => { flightLen = Math.max(1, flightEl.offsetHeight - innerHeight); };
  measure();

  const n = flight.count - 1;
  const panels = Array.from(document.querySelectorAll<HTMLElement>('.panel'));
  const navBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-goto]'));
  const panelLayer = document.querySelector<HTMLElement>('.panels')!;
  const hud = document.querySelector<HTMLElement>('.hud')!;
  const chapterNav = document.querySelector<HTMLElement>('.chapters')!;
  const bar = document.querySelector<HTMLElement>('.progress i')!;
  const $ = (id: string) => document.getElementById(id)!;
  const H = { alt: $('h-alt'), spd: $('h-spd'), hdg: $('h-hdg'), dst: $('h-dst'), gps: $('h-gps'), tc: $('h-tc'), mode: $('h-mode') };

  navBtns.forEach((b) =>
    b.addEventListener('click', () => {
      const i = Number(b.dataset.goto);
      lenis.scrollTo((i / n) * flightLen, { duration: 2.4 });
    }),
  );
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const el = document.querySelector(a.getAttribute('href')!);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el as HTMLElement, { duration: 2 });
    }),
  );

  const soundBtn = document.getElementById('sound')!;
  soundBtn.addEventListener('click', () => {
    const on = audio.toggle();
    soundBtn.classList.toggle('on', on);
    soundBtn.setAttribute('aria-pressed', String(on));
  });

  /* debug / presentation helper: ?p=0.5 jumps the flight */
  (window as any).__flyTo = (p: number) => lenis.scrollTo(p * flightLen, { immediate: true });
  if (import.meta.env.DEV) {
    (window as any).__dbg = {
      bloom, renderer, scene, world, camera, composer,
      /* render one frame at flight progress pp, even when the tab is throttled */
      renderAt(pp: number) {
        lenis.scrollTo(pp * flightLen, { immediate: true });
        pS = pp;
        tick(performance.now());
        document.body.classList.add('ready');
      },
    };
  }
  const qp = new URLSearchParams(location.search).get('p');

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let p = 0, pS = qp ? Number(qp) : 0;
  let roll = 0;
  const prev = new THREE.Vector3();
  const vel = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const right = new THREE.Vector3();
  let speedS = 0;
  let frame = 0;
  let activeIdx = -1;

  /* adaptive resolution: trade pixels for a smooth 45+ fps on weak GPUs */
  let curDpr = startDpr;
  let lastT = 0, acc = 0, frames = 0, warm = 0;
  function setDpr(v: number) {
    curDpr = v;
    renderer.setPixelRatio(v);
    composer.setPixelRatio(v);
    composer.setSize(innerWidth, innerHeight);
  }
  function adapt(now: number) {
    if (lastT) { acc += now - lastT; frames++; }
    lastT = now;
    if (acc < 700) return;
    const ms = acc / frames;
    acc = 0; frames = 0;
    if (warm++ < 2 || document.hidden) return; // skip shader warm-up
    if (ms > 24 && curDpr > 0.6) setDpr(Math.max(0.6, curDpr * (ms > 45 ? 0.72 : 0.86)));
    else if (ms < 15 && curDpr < dpr) setDpr(Math.min(dpr, curDpr * 1.1));
  }

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setPixelRatio(curDpr);
    composer.setSize(innerWidth, innerHeight);
    measure();
  }
  window.addEventListener('resize', resize);

  function tick(time: number) {
    lenis.raf(time);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    p = clamp(lenis.scroll / flightLen);
    pS += (p - pS) * Math.min(1, dt * 5);
    const s = flight.sample(pS);

    /* drone camera */
    const alt = s.pos.y;
    const shake = reduceMotion ? 0 : (0.03 + clamp(alt / 120) * 0.25) * (1 - s.inside * 0.8);
    camera.position.copy(s.pos);
    camera.position.x += Math.sin(t * 1.31) * shake + Math.sin(t * 3.7) * shake * 0.2;
    camera.position.y += Math.sin(t * 1.73 + 1) * shake * 0.6;
    camera.position.z += Math.sin(t * 1.13 + 2) * shake;
    camera.lookAt(s.look);

    vel.copy(s.pos).sub(prev).divideScalar(Math.max(dt, 1e-3));
    prev.copy(s.pos);
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const targetRoll = reduceMotion ? 0 : clamp(-vel.dot(right) * 0.006, -0.14, 0.14) * (1 - s.inside);
    roll += (targetRoll - roll) * Math.min(1, dt * 2.5);
    camera.rotateZ(roll);
    if (camera.fov !== s.fov) {
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
    }
    renderer.toneMappingExposure = s.exposure;
    bloom.threshold = 3.4 / s.exposure; // threshold in "displayed" brightness

    /* yacht at anchor */
    yacht.position.y = Math.sin(t * 0.7) * 0.05;
    yacht.rotation.x = Math.sin(t * 0.53) * 0.006;
    yacht.rotation.z = Math.sin(t * 0.41 + 1) * 0.004;

    world.update(dt, t);

    if (frame % 2 === 0) renderer.shadowMap.needsUpdate = true;
    composer.render(dt);
    adapt(time);

    /* overlay copy */
    const after = clamp((lenis.scroll - flightLen) / (innerHeight * 0.5));
    panelLayer.style.opacity = String(1 - after);
    hud.style.opacity = String(1 - after);
    chapterNav.style.opacity = String(1 - after);
    chapterNav.style.pointerEvents = after > 0.5 ? 'none' : '';
    const sp = pS * n;
    panels.forEach((el, i) => {
      const local = sp - i;
      let o = 1 - smoothstep(0.16, 0.42, Math.abs(local));
      if (i === 0 && local < 0) o = 1;
      if (i === n && local > 0) o = 1;
      el.style.opacity = o.toFixed(3);
      el.style.transform = `translate3d(0, ${(-local * 70).toFixed(1)}px, 0)`;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    });
    const idx = Math.round(sp);
    if (idx !== activeIdx) {
      activeIdx = idx;
      navBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.goto) === idx));
      document.body.dataset.inside = idx >= 6 ? '1' : '0';
    }
    bar.style.transform = `scaleX(${pS.toFixed(4)})`;

    /* telemetry */
    speedS += (vel.length() - speedS) * Math.min(1, dt * 3);
    if (frame++ % 4 === 0) {
      camera.getWorldDirection(tmp);
      const hdg = (THREE.MathUtils.radToDeg(Math.atan2(tmp.x, -tmp.z)) + 360) % 360;
      const lat = 37.0346 + -camera.position.z / 111000;
      const lon = 27.4305 + camera.position.x / (111000 * Math.cos(THREE.MathUtils.degToRad(lat)));
      const dms = (v: number) => {
        const d = Math.floor(v);
        return `${d}°${((v - d) * 60).toFixed(3).padStart(6, '0')}'`;
      };
      H.alt.textContent = (Math.max(0, alt - (s.inside > 0.5 ? 2.6 : 0))).toFixed(1);
      H.spd.textContent = (speedS * 1.944).toFixed(1);
      H.hdg.textContent = String(Math.round(hdg)).padStart(3, '0');
      H.dst.textContent = camera.position.length().toFixed(0);
      H.gps.textContent = `${dms(lat)}N  ${dms(lon)}E`;
      const secs = t;
      H.tc.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(Math.floor(secs % 60)).padStart(2, '0')}:${String(Math.floor((secs % 1) * 24)).padStart(2, '0')}`;
      H.mode.textContent = s.inside > 0.5 ? 'İÇ MEKÂN · STAB' : alt > 25 ? 'SEYİR · GPS' : 'ALÇAK İRTİFA';
      audio.update(alt, s.inside);
    }

    requestAnimationFrame(tick);
  }

  /* first frame, then lift the curtain */
  const started = performance.now();
  requestAnimationFrame((t) => {
    tick(t);
    if (qp) lenis.scrollTo(Number(qp) * flightLen, { immediate: true });
    const wait = Math.max(0, 1600 - (performance.now() - started));
    setTimeout(() => document.body.classList.add('ready'), wait);
  });

  /* contact form (demo only: nothing is sent) */
  const form = document.querySelector<HTMLFormElement>('#lead');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const d = formData(form);
    pushInbox({ kind: 'lead', source: 'tur', boat: form.dataset.boat!, name: d.name, email: d.email, phone: d.phone, subject: 'Denizde gösterim talebi', msg: d.msg, date: d.date });
    form.classList.add('sent');
  });
}
