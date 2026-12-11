import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { Water } from 'three/addons/objects/Water.js';
import { waterNormals, fbm } from './textures';

export type LightPreset = 'golden' | 'day' | 'morning';

/* Three looks for the sea: listing photos rotate between them for variety. */
export const PRESETS = {
  golden: { elevation: 6.5, azimuth: 202, turbidity: 8, rayleigh: 2.5, fog: 0xd9b597, fogD: 0.00032, sunColor: 0xffc996, sunInt: 3.2, waterSun: 0xffd6a0, water: 0x002536, hemi: 0.55, exposure: 1 },
  day: { elevation: 40, azimuth: 132, turbidity: 2.4, rayleigh: 1.0, fog: 0xbfd3e4, fogD: 0.00022, sunColor: 0xfff1de, sunInt: 3.0, waterSun: 0xfff6e8, water: 0x003a52, hemi: 0.7, exposure: 0.62 },
  morning: { elevation: 15, azimuth: 105, turbidity: 4.5, rayleigh: 1.7, fog: 0xd6d0cc, fogD: 0.00028, sunColor: 0xffe0bb, sunInt: 3.0, waterSun: 0xffe8c8, water: 0x00304a, hemi: 0.6, exposure: 0.8 },
} as const;

export function createWorld(scene: THREE.Scene, renderer: THREE.WebGLRenderer, preset: LightPreset = 'golden') {
  const SUN = PRESETS[preset];
  const sun = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - SUN.elevation),
    THREE.MathUtils.degToRad(SUN.azimuth),
  );

  /* ---------- sky ---------- */
  const sky = new Sky();
  sky.scale.setScalar(10000);
  const su = sky.material.uniforms;
  su.turbidity.value = SUN.turbidity;
  su.rayleigh.value = SUN.rayleigh;
  su.mieCoefficient.value = 0.005;
  su.mieDirectionalG.value = 0.8;
  su.sunPosition.value.copy(sun);
  su.cloudCoverage.value = 0; // volumetric clouds cost too much on integrated GPUs
  su.cloudDensity.value = 0.55;
  su.cloudElevation.value = 0.55;
  su.cloudSpeed.value = 0.00003;
  scene.add(sky);

  /* environment map from the same sky, used for reflections on gelcoat & glass */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(10000);
  for (const k of Object.keys(su)) envSky.material.uniforms[k].value = su[k].value;
  envSky.material.uniforms.showSunDisc.value = 0;
  envSky.material.uniforms.cloudCoverage.value = 0.0;
  envScene.add(envSky);
  const env = pmrem.fromScene(envScene, 0, 0.1, 20000).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  /* ---------- fog (warm horizon haze) ---------- */
  scene.fog = new THREE.FogExp2(SUN.fog, SUN.fogD);

  /* ---------- ocean ---------- */
  const normals = waterNormals(512);
  const water = new Water(new THREE.PlaneGeometry(24000, 24000), {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals: normals,
    sunDirection: sun.clone(),
    sunColor: SUN.waterSun,
    waterColor: SUN.water,
    distortionScale: 2.6,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.material.uniforms.size.value = 2.2;
  scene.add(water);

  /* ---------- lights ---------- */
  const sunLight = new THREE.DirectionalLight(SUN.sunColor, SUN.sunInt);
  sunLight.position.copy(sun).multiplyScalar(120);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  const sc = sunLight.shadow.camera;
  sc.left = -32; sc.right = 32; sc.top = 32; sc.bottom = -32; sc.near = 1; sc.far = 300;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight, sunLight.target);

  const hemi = new THREE.HemisphereLight(0xc4d6ee, 0x1d2f3a, SUN.hemi);
  scene.add(hemi);

  /* ---------- distant islands ---------- */
  const islandMat = new THREE.MeshStandardMaterial({ color: 0x4a5546, roughness: 1, flatShading: true });
  const islands: [number, number, number, number, number][] = [
    // angle(deg), distance, width, height, depth
    [128, 3800, 1100, 230, 420],
    [242, 4200, 900, 170, 360],
    [268, 5200, 1600, 260, 600],
    [300, 4600, 1500, 240, 560],
    [40, 5200, 1900, 320, 700],
    [95, 4400, 800, 140, 300],
  ];
  islands.forEach(([a, d, w, h, dp], i) => {
    const geo = new THREE.IcosahedronGeometry(1, 6);
    const p = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k);
      const n = fbm(v.x * 2.2 + i * 7, v.z * 2.2 + v.y * 1.3, i * 3, 5);
      v.multiplyScalar(0.75 + n * 0.6);
      p.setXYZ(k, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, islandMat);
    const r = THREE.MathUtils.degToRad(a);
    m.position.set(Math.sin(r) * d, -h * 0.18, Math.cos(r) * d);
    m.scale.set(w, h, dp);
    m.rotation.y = r + 0.6;
    scene.add(m);
  });

  return {
    sun,
    sky,
    water,
    sunLight,
    exposure: SUN.exposure,
    update(dt: number, t: number) {
      water.material.uniforms.time.value += dt * 0.55;
      su.time.value = t;
    },
  };
}
