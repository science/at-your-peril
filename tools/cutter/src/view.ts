/** What Mr Lisle sees from the stern sheets: the shore, the lights, the rocks, the cutter with her people, all in plain shapes and by starlight. */
import * as THREE from "three";
import { LIGHTS, ROCKS, lantern, looking, nextOver, type Run } from "../../../src/exercise/cutter/run.ts";
import { depthOff, surfaceAt } from "../../../src/exercise/cutter/seas.ts";
import { makeWater, setEye } from "./sea.ts";

export interface Look { astern: number; yaw: number; pitch: number }
export interface View { draw(r: Run, look: Look, dt: number): void; stroke(): { phase: number; caught: boolean }; resize(): void; canvas: HTMLCanvasElement }

const LOW = new THREE.Color(0.075, 0.105, 0.145), HIGH = new THREE.Color(0.018, 0.026, 0.05);
const noise = (x: number, y: number): number => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
const smooth = (x: number, y: number): number => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (noise(i, j) * (1 - u) + noise(i + 1, j) * u) * (1 - v) + (noise(i, j + 1) * (1 - u) + noise(i + 1, j + 1) * u) * v; };
const step = (a: number, b: number, x: number): number => { const s = Math.min(1, Math.max(0, (x - a) / (b - a))); return s * s * (3 - 2 * s); };

/** The land's height: the sand, the dune, the hill behind, and the head to larboard that the path runs along. */
function land(x: number, z: number): number {
  let h = -depthOff(z);
  if (z < 0) h = -z / 40 + 5 * step(-40, -75, z) + 18 * step(-70, -150, z) + 14 * step(-140, -300, z) * smooth(x / 60, z / 60);
  const head = step(-62, -92, x + 5 * smooth(z / 9, 3)) * step(66, 34, z + 9 * smooth(x / 11, 7));
  const cliff = step(64, 96, x + 5 * smooth(z / 8, 11)) * step(40, 8, z + 8 * smooth(x / 9, 2));
  h = Math.max(h, head * (23 + 11 * step(-90, -170, x) * step(40, -60, z)) - 2, cliff * (12 + 9 * smooth(x / 40, 1)) - 2);
  return h + (h > 0.8 ? 0.8 * smooth(x / 4, z / 4) : 0);
}

function glow(size: number, colour: string): THREE.Sprite {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "#fffbe8"); r.addColorStop(0.09, "#fff0c0"); r.addColorStop(0.17, colour); r.addColorStop(0.42, `${colour}33`); r.addColorStop(1, `${colour}00`);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, sizeAttenuation: false }));
  s.scale.setScalar(size); s.userData["size"] = size;
  return s;
}

/** Patches that drift, for water. */
const GRAIN = "float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }";
/** The white about a rock: thick in some places and wanting in others, and soft at both its edges. */
function broth(from: { much: number; seed: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { much: { value: from.much }, seed: { value: from.seed }, t: { value: 0 } },
    vertexShader: "varying vec2 q; varying float far; void main() { q = uv * 2.0 - 1.0; vec4 p = modelViewMatrix * vec4(position, 1.0); far = -p.z; gl_Position = projectionMatrix * p; }",
    fragmentShader: `uniform float much; uniform float seed; uniform float t; varying vec2 q; varying float far; ${GRAIN} void main() { float d = length(q) + 0.22 * (grain(q * 3.0 + seed) - 0.5), n = grain(q * 5.0 + seed + t * 0.12) * 0.6 + grain(q * 13.0 - t * 0.2) * 0.4; float a = smoothstep(0.30, 0.48, d) * smoothstep(0.92, 0.55, d) * smoothstep(0.62 - 0.4 * much, 0.85 - 0.3 * much, n) * much * exp(-far / 160.0); gl_FragColor = vec4(0.36, 0.43, 0.46, a);\n#include <colorspace_fragment>\n}`,
  });
}

function dot(): THREE.CanvasTexture { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!, r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, "#fff"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }

/** A seated or standing man: a trunk that swings from the hips, a head with a paler face, and arms to a point. */
interface Man { root: THREE.Group; trunk: THREE.Group; head: THREE.Group; reach(at: THREE.Vector3): void }
function man(coat: number, face = 0x8a7867): Man {
  const cloth = new THREE.MeshLambertMaterial({ color: coat }), skin = new THREE.MeshLambertMaterial({ color: face, emissive: face, emissiveIntensity: 0.12 });
  const root = new THREE.Group(), trunk = new THREE.Group(), head = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 4, 9), cloth); body.position.y = 0.33; body.scale.z = 0.75;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), skin); skull.scale.set(0.9, 1.15, 0.95);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), cloth); hat.position.set(0, 0.045, 0.012);
  const dark = new THREE.MeshBasicMaterial({ color: 0x0c0a09 }), white = new THREE.MeshBasicMaterial({ color: 0x776f63 });
  for (const e of [-1, 1]) { const ball = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), white), pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 8, 6), dark); ball.position.set(e * 0.037, 0.005, -0.09); ball.scale.y = 0.7; pupil.position.set(e * 0.037, 0.009, -0.0985); head.add(ball, pupil); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.05, 5), skin); nose.position.set(0, -0.02, -0.105); head.add(nose);
  head.add(skull, hat); head.position.y = 0.76;
  const arm = (): THREE.Mesh => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1, 6), cloth); m.geometry.translate(0, 0.5, 0); return m; };
  const arms = [arm(), arm()];
  trunk.add(body, head, ...arms); root.add(trunk);
  const up = new THREE.Vector3(0, 1, 0), to = new THREE.Vector3();
  return {
    root, trunk, head,
    reach(at) {
      trunk.updateMatrix();
      const local = at.clone().applyMatrix4(trunk.matrix.clone().invert());
      arms.forEach((a, i) => { a.position.set(i ? 0.18 : -0.18, 0.52, 0); to.copy(local).sub(a.position); a.scale.y = Math.min(0.75, to.length()); a.quaternion.setFromUnitVectors(up, to.normalize()); });
    },
  };
}

export function makeView(canvas: HTMLCanvasElement): View {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.08, 900);
  scene.fog = new THREE.Fog(LOW.clone().multiplyScalar(0.7), 90, 420);
  scene.add(new THREE.HemisphereLight(0x8fa6c4, 0x0a0e14, 0.62));
  const star = new THREE.DirectionalLight(0xa9c0de, 0.55); star.position.set(-60, 90, 160); scene.add(star);

  // The sky: lighter low down, with stars where it is clear.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { low: { value: LOW }, high: { value: HIGH } },
    vertexShader: "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 low; uniform vec3 high; varying vec3 d; void main() { vec3 c = mix(low, high, smoothstep(0.0, 0.42, d.y)); c *= 1.0 + 0.25 * smoothstep(-0.2, 1.0, d.z) * (1.0 - smoothstep(0.0, 0.3, d.y)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}",
  }));
  scene.add(sky);
  const spots = new Float32Array(900 * 3), shade = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) { const a = noise(i, 1) * 6.283, e = Math.asin(0.05 + 0.95 * noise(i, 2)), m = 0.18 + 0.82 * noise(i, 3) ** 5; spots.set([650 * Math.cos(e) * Math.sin(a), 650 * Math.sin(e), 650 * Math.cos(e) * Math.cos(a)], i * 3); shade.set([m, m, m * 1.1], i * 3); }
  const stars = new THREE.BufferGeometry(); stars.setAttribute("position", new THREE.BufferAttribute(spots, 3)); stars.setAttribute("color", new THREE.BufferAttribute(shade, 3));
  const heaven = new THREE.Points(stars, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true, opacity: 0.85 }));
  scene.add(heaven);

  // The land.
  const ground = new THREE.PlaneGeometry(520, 420, 260, 210); ground.rotateX(-Math.PI / 2); ground.translate(0, 0, -110);
  const gp = ground.attributes["position"] as THREE.BufferAttribute, tint = new Float32Array(gp.count * 3);
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), h = land(x, z); gp.setY(i, h);
    const sand = z < 6 && z > -62 && Math.abs(x) < 78 && h < 4 ? 1 : 0, wet = step(-10, 0, z), k = 0.8 + 0.4 * smooth(x / 5, z / 5);
    const c = sand ? [0.34 * k * (1 - 0.45 * wet), 0.32 * k * (1 - 0.4 * wet), 0.27 * k * (1 - 0.3 * wet)] : [0.045 * k, 0.055 * k, 0.055 * k];
    tint.set(c, i * 3);
  }
  ground.setAttribute("color", new THREE.BufferAttribute(tint, 3)); ground.computeVertexNormals();
  scene.add(new THREE.Mesh(ground, new THREE.MeshLambertMaterial({ vertexColors: true })));

  const water = makeWater({ low: LOW, high: HIGH }); scene.add(water.mesh);

  // The rocks, and the white about them.
  const stone = new THREE.MeshLambertMaterial({ color: 0x14181c, flatShading: true });
  const wash = ROCKS.map((k, n) => {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes["position"] as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), s = 0.75 + 0.5 * smooth(v.x * 2 + n * 9, v.z * 2 + v.y * 3); p.setXYZ(i, v.x * k.r * s, v.y * (k.dry ? 1.9 + 0.12 * k.r : 0.25) * s, v.z * k.r * s); }
    g.computeVertexNormals();
    const rock = new THREE.Mesh(g, stone); rock.position.set(k.y, k.dry ? 0.1 : -0.1, k.x); scene.add(rock);
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(k.r * 3.4, k.r * 3.4), broth({ much: 0.4, seed: n * 7.3 })); ring.renderOrder = 3;
    ring.rotation.x = -Math.PI / 2; ring.position.set(k.y, 0.2, k.x); scene.add(ring);
    return { ring, k };
  });

  // The lights.
  const lower = glow(0.075, "#ff9a3c"), upper = glow(0.062, "#ffb867"), path = glow(0.05, "#ff7a4a"); path.material.depthTest = false;
  lower.position.set(LIGHTS.lower.y, LIGHTS.lower.up, LIGHTS.lower.x); upper.position.set(LIGHTS.upper.y, LIGHTS.upper.up + 3, LIGHTS.upper.x);
  scene.add(lower, upper, path);

  // The boat, bow to -z in her own frame.
  const boat = new THREE.Group(); boat.rotation.order = "YXZ"; scene.add(boat);
  const plank = new THREE.MeshLambertMaterial({ color: 0x3a3128, side: THREE.DoubleSide }), rail = new THREE.MeshLambertMaterial({ color: 0x8b7c66 }), wood = new THREE.MeshLambertMaterial({ color: 0x5a4c3c });
  const half = (s: number): number => (s < -0.86 ? 0.62 + 0.3 * step(-1, -0.86, s) : 1.04 * Math.sqrt(Math.max(0, 1 - Math.max(0, (s + 0.1) / 1.1) ** 2.4)) * (0.9 + 0.1 * step(-1, -0.4, s))), sheer = (s: number): number => 0.5 + 0.2 * Math.max(0, s) ** 2 + 0.1 * Math.max(0, -s) ** 2;
  const ring = (s: number): THREE.Vector3[] => { const w = half(s), top = sheer(s), z = -3.81 * s; return [[-w, top], [-w * 0.92, top * 0.35], [-w * 0.6, -0.22], [0, -0.34], [w * 0.6, -0.22], [w * 0.92, top * 0.35], [w, top]].map(([x, y]) => new THREE.Vector3(x, y, z)); };
  const skin: number[] = [], faces: number[] = [], S = 26;
  for (let i = 0; i <= S; i++) for (const v of ring(-1 + (2 * i) / S * 0.995)) skin.push(v.x, v.y, v.z);
  for (let i = 0; i < S; i++) for (let j = 0; j < 6; j++) { const k = i * 7 + j; faces.push(k, k + 1, k + 7, k + 1, k + 8, k + 7); }
  for (let j = 1; j < 6; j++) faces.push(0, j, j + 1);
  const hull = new THREE.BufferGeometry(); hull.setAttribute("position", new THREE.Float32BufferAttribute(skin, 3)); hull.setIndex(faces); hull.computeVertexNormals();
  boat.add(new THREE.Mesh(hull, plank));
  for (const side of [-1, 1]) { const line = new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => { const s = -0.995 + (1.985 * i) / 19; return new THREE.Vector3(side * half(s), sheer(s) + 0.02, -3.81 * s); })); boat.add(new THREE.Mesh(new THREE.TubeGeometry(line, 40, 0.035, 5), rail)); }
  const transom = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.07), rail); transom.position.set(0, sheer(-1) + 0.02, 3.8); boat.add(transom);
  // The sheet of the sea is kept out of her by a lid at her gunwale that is not seen, drawn after what is in her and before the sea.
  const lid: number[] = [], shut: number[] = [];
  for (let i = 0; i <= S; i++) { const s = -1 + (2 * i) / S * 0.995; lid.push(-half(s), sheer(s), -3.81 * s, half(s), sheer(s), -3.81 * s); if (i < S) { const k = i * 2; shut.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const cover = new THREE.BufferGeometry(); cover.setAttribute("position", new THREE.Float32BufferAttribute(lid, 3)); cover.setIndex(shut);
  const unseen = new THREE.Mesh(cover, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); unseen.renderOrder = 1; boat.add(unseen); water.mesh.renderOrder = 2;
  // The water in her, when there is any.
  const pool: number[] = [], sheet: number[] = [];
  for (let i = 0; i <= S; i++) { const q = -0.985 + (1.95 * i) / S; pool.push(-half(q), 0, -3.81 * q, half(q), 0, -3.81 * q); if (i < S) { const k = i * 2; sheet.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const pooled = new THREE.BufferGeometry(); pooled.setAttribute("position", new THREE.Float32BufferAttribute(pool, 3)); pooled.setIndex(sheet);
  const bilge = new THREE.Mesh(pooled, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: "varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float t; varying vec2 q; ${GRAIN} void main() { float n = grain(q * vec2(2.6, 1.3) + vec2(sin(t * 0.9), t * 0.35)) * 0.6 + grain(q * 6.0 - t * 0.5) * 0.4; vec3 c = mix(vec3(0.010, 0.018, 0.026), vec3(0.055, 0.080, 0.105), smoothstep(0.42, 0.8, n)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}`,
  })); boat.add(bilge);

  const rowers = Array.from({ length: 8 }, (_, i) => {
    const side = i % 2 ? 1 : -1, z = 1.35 - i * 0.58, m = man([0x3a4a62, 0x57524a, 0x44505c, 0x5e4c42][i % 4]!, [0x9a8672, 0x7d6a58, 0x937b66][i % 3]);
    m.root.position.set(-side * 0.16, 0.2, z); m.root.rotation.y = Math.PI; m.head.rotation.order = "YXZ"; boat.add(m.root);
    const thwart = new THREE.Mesh(new THREE.BoxGeometry(1.75 * Math.min(1, half(-z / 3.81)), 0.05, 0.2), wood); thwart.position.set(0, 0.18, z); boat.add(thwart);
    const oar = new THREE.Group(), loom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 4.4, 6), rail), blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.15, 0.025), rail);
    loom.rotation.z = Math.PI / 2; loom.position.x = 1.15; blade.position.x = 3.2; oar.add(loom, blade); oar.rotation.order = "YZX";
    const pin = new THREE.Vector3(side * half(-(z + 0.32) / 3.81), sheer(-(z + 0.32) / 3.81) + 0.06, z + 0.32);
    oar.position.copy(pin); boat.add(oar);
    return { m, side, oar, z, pin };
  });
  const CLOAKS = [0x2a2620, 0x3d2430, 0x17181b, 0x26303c];
  const people = CLOAKS.map((c, i) => { const m = man(c, 0xa39180); m.root.position.set(i % 2 ? 0.52 : -0.52, 0.02, 2.62 - (i > 1 ? 0.62 : 0)); m.root.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; m.root.scale.setScalar(0.9); boat.add(m.root); return m; });
  const bow = man(0x4a5560); bow.root.position.set(0.1, 0.32, -2.95); boat.add(bow.root);
  const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 5.2, 7), rail), sweep = new THREE.Group(); tiller.rotation.x = Math.PI / 2 - 0.13; tiller.position.set(0, -0.12, 1.75); sweep.add(tiller); sweep.position.set(0.32, sheer(-1) + 0.1, 3.75); boat.add(sweep);
  const walkers = CLOAKS.map((c) => { const m = man(c, 0xa39180); m.root.visible = false; m.root.scale.set(1.15, 1.75, 1.15); scene.add(m.root); return m; });
  const friends = [0, 1].map(() => { const m = man(0x30302c); m.root.visible = false; m.root.scale.set(1.15, 1.8, 1.15); scene.add(m.root); return m; });
  // Spray, thrown when a sea comes aboard.
  const DROPS = 260, drop = new Float32Array(DROPS * 3).fill(-99), fly = Array.from({ length: DROPS }, () => new THREE.Vector3()), sprayed = new THREE.BufferGeometry(); sprayed.setAttribute("position", new THREE.BufferAttribute(drop, 3));
  const wet = new THREE.PointsMaterial({ color: 0xb9c9d0, size: 0.05, map: dot(), transparent: true, opacity: 0.6, depthWrite: false });
  // No drop is drawn within a yard of his eye, and none larger than twelve pixels in a picture of 1080 lines (`scale` is half the lines there are).
  wet.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <logdepthbuf_vertex>", "gl_PointSize = min(gl_PointSize, scale * 0.0222); if (-mvPosition.z < 0.92) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n#include <logdepthbuf_vertex>"); };
  const spray = new THREE.Points(sprayed, wet); spray.frustumCulled = false; scene.add(spray);

  // The kedge's line, from the end of her that faces the sea, sagging into the water when it is slack.
  const ROPE = 24, warp = new Float32Array(ROPE * 3), warped = new THREE.BufferGeometry(); warped.setAttribute("position", new THREE.BufferAttribute(warp, 3));
  const line = new THREE.Line(warped, new THREE.LineBasicMaterial({ color: 0xa8a08c })); line.frustumCulled = false; line.visible = false; scene.add(line);

  let aboard = 0, drewWater = 0, phase = 0, caught = false, lead = 0, lastWater = 0, nextDrop = 0;
  const hand = new THREE.Vector3(), eye = new THREE.Vector3(), quat = new THREE.Quaternion();
  const resize = (): void => { const w = window.innerWidth, h = window.innerHeight; renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize();
  return {
    canvas, resize, stroke: () => ({ phase, caught }),
    draw(r, look, dt) {
      const b = r.boat, t = r.t;
      // A sea is drawn over her gunwale only while one is coming aboard of her.
      const comes = dt > 0 ? Math.min(1, Math.max(0, b.water - drewWater) / dt / 250) : 0; drewWater = b.water;
      aboard = Math.max(comes, aboard - 1.4 * dt);
      const floats = b.up - (b.over ? 0.5 : 0.0003 * b.water);
      water.update(r.seas, b.y, b.x, t, { x: b.y, z: b.x, up: floats, heading: b.heading, pitch: b.pitch, heel: b.heel, aboard, afloat: !b.over });
      boat.position.set(b.y, floats, b.x);
      boat.rotation.set(b.pitch, -b.heading, -b.heel);
      // As high in her as that much water would stand, by the shape of her; it lies level, or nearly, however she lies.
      const tons = b.water / 1000, high = b.over ? 0.25 : tons < 0.476 ? -0.34 + 0.12 * Math.sqrt(tons / 0.476) : -0.22 + 0.1 * (tons - 0.476);
      bilge.visible = b.water > 20; bilge.position.y = high; bilge.scale.x = high < -0.22 ? 0.6 * (high + 0.34) / 0.12 : Math.min(0.95, 0.6 + 0.32 * (high + 0.22) / 0.395);
      bilge.rotation.set(-b.pitch * 0.35, 0, b.heel * 0.6); (bilge.material as THREE.ShaderMaterial).uniforms["t"]!.value = t;

      // The stroke: caught, pulled through, and carried back; backed, the same turned about; held level when they lie on their oars.
      const rate = b.stroke === "pull hard" ? 1 / 1.75 : b.stroke === "give way" ? 1 / 2.35 : b.stroke === "back" ? 1 / 2.1 : 0, before = phase;
      phase = rate === 0 ? phase + (Math.round(phase) - phase) * Math.min(1, 3 * dt) : phase + rate * dt;
      caught = rate > 0 && Math.floor(phase) !== Math.floor(before);
      const f = phase - Math.floor(phase), drive = f < 0.45, s = drive ? f / 0.45 : 1 - (f - 0.45) / 0.55, reach = rate === 0 ? 0.5 : (1 - Math.cos(s * Math.PI)) / 2, deep = rate > 0 && drive ? 1 : 0, way = b.stroke === "back" ? 1 - reach : reach;
      const sternSea = r.seas.crests.reduce((m, c) => { const d = c.x - b.x; return d > -2 && d < 34 && c.height > 0.6 ? Math.max(m, (c.height - 0.4) * (1 - Math.abs(d - 8) / 34)) : m; }, 0), facing = Math.cos(b.heading) > 0 ? 1 : -0.3;
      lead += (Math.max(0, sternSea) * facing - lead) * Math.min(1, 4 * dt);
      for (const w of rowers) {
        const swing = 0.62 - 1.05 * way;
        w.oar.rotation.y = w.side > 0 ? -swing * 0.62 : Math.PI + swing * 0.62;
        const dip = deep ? -0.24 : 0.05 + (rate > 0 ? 0.05 : 0);
        w.oar.rotation.z = dip * (0.8 + 0.2 * Math.sin(w.z));
        w.m.trunk.rotation.x = rate > 0 ? 0.42 - 0.78 * way : 0.05;
        w.m.head.rotation.x = -w.m.trunk.rotation.x * 0.7 - lead * 0.55;
        w.m.head.rotation.y = 0.12 * Math.sin(w.z * 7 + t * 0.4);
        // His hands are at the loom's inner end, in his own frame (he sits facing aft).
        hand.set(-0.95, 0, 0).applyEuler(w.oar.rotation).add(w.pin).sub(w.m.root.position); hand.set(-hand.x, hand.y, -hand.z);
        w.m.reach(hand);
      }
      sweep.rotation.y = -0.45 * Math.max(-1, Math.min(1, helm));
      people.forEach((m, i) => { const p = r.passengers[i]!; m.root.visible = !p.ashore && r.going?.id !== p.id; m.trunk.rotation.x = 0.35 + 0.05 * Math.sin(t * 1.3 + i); m.reach(new THREE.Vector3(0, 0.28, 0.3)); });
      bow.root.rotation.y = r.stage === "in" || r.stage === "lights" ? 0 : Math.PI * 0.12 * Math.sin(t * 0.3); bow.reach(new THREE.Vector3(0, 0.3, 0.3));

      // Those who are going up the sand.
      const shoreEnd = Math.cos(b.heading) > 0 ? 1 : -1;
      walkers.forEach((m, i) => {
        const p = r.passengers[i]!, going = r.going?.id === p.id;
        if (going) m.root.userData["from"] ??= { x: b.y, z: b.x - 4.2, t, k: 0 };
        const w = m.root.userData["from"] as { x: number; z: number; t: number; k: number } | undefined;
        m.root.visible = w !== undefined && (going || p.ashore) && w.z - w.k > -46;
        if (!w) return;
        w.k += dt * (going ? 1.25 : 1.7);
        const x = w.x + (LIGHTS.lower.y - w.x) * Math.min(1, w.k / 40), z = w.z - w.k, down = going && p.knocked && t - r.going!.since < 6 ? 0.8 : 0;
        m.root.position.set(x, Math.max(-depthOff(z), land(x, z)) - down, z); m.root.rotation.y = 0; m.trunk.rotation.x = -0.15; m.reach(new THREE.Vector3(0.1, 0.2, -0.25));
      });
      friends.forEach((m, i) => { m.root.visible = r.helpers && (r.stage !== "out" || b.x < 40); const z = Math.min(12, b.x - 5), x = r.stage === "ashore" ? b.y + (i ? 1.7 : -1.7) : i * 3 - 1.5; m.root.position.set(x, -Math.max(0, depthOff(z)), z); m.root.rotation.y = Math.PI; m.reach(new THREE.Vector3(0, 0.6, 0.3)); });
      void shoreEnd; void nextOver;

      line.visible = r.kedge !== null;
      if (r.kedge) {
        const k = r.kedge; hand.set(0.25, 0.68, -3.75 * k.end).applyEuler(boat.rotation).add(boat.position);
        const d = Math.hypot(k.y - hand.x, k.x - hand.z), slack = Math.min(1, Math.max(0, k.length - d) / 3), deep = -depthOff(k.x);
        for (let i = 0; i < ROPE; i++) { const u = i / (ROPE - 1); warp.set([hand.x + (k.y - hand.x) * u, hand.y + (deep - hand.y) * u - (0.3 + 1.8 * slack) * Math.sin(Math.PI * u), hand.z + (k.x - hand.z) * u], i * 3); }
        (warped.attributes["position"] as THREE.BufferAttribute).needsUpdate = true;
      }

      const l = lantern(r);
      path.visible = l !== null;
      if (l) { path.position.set(l.y, land(l.y, l.x) + 1.3, l.x); const stare = looking(r) || r.noticed > 0.8 || r.seen !== null; path.scale.setScalar((stare ? 0.11 + 0.012 * Math.sin(t * 9) : 0.045 + 0.006 * Math.sin(t * 5)) * (r.seen !== null ? 1.2 : 1)); }
      for (const g of [lower, upper]) g.scale.setScalar(g.userData["size"] * (1 + 0.07 * Math.sin(t * 7 + g.position.y)));
      for (const { ring: o, k } of wash) { const s = surfaceAt(r.seas, k.x + k.r, k.y); const u = o.material.uniforms; u["much"]!.value = 0.16 + 0.6 * Math.min(1, s.up * 1.3); u["t"]!.value = t; o.scale.setScalar(1 + 0.25 * Math.min(1, s.up)); o.position.y = 0.12 + s.up * 0.7; }

      // His eye: he sits high in the stern, and rides with her, a little steadier than she is.
      eye.set(-0.12, 1.32, 3.25).applyEuler(boat.rotation).add(boat.position);
      const astern = look.astern;
      // To look astern he turns and sits down to it, his eye a little over a yard above the water, and a big sea stands against the sky.
      camera.position.copy(eye); camera.position.y -= 0.34 * astern;
      const e = new THREE.Euler(b.pitch * 0.55 * Math.cos(astern * Math.PI) + look.pitch - 0.07 + 0.03 * astern, -b.heading - look.yaw + astern * Math.PI, -b.heel * 0.7 * Math.cos(astern * Math.PI), "YXZ");
      quat.setFromEuler(e); camera.quaternion.copy(quat);
      setEye(water, camera.position); sky.position.copy(camera.position); heaven.position.copy(camera.position);

      const took = Math.max(0, b.water - lastWater); lastWater = b.water;
      const hit = surfaceAt(r.seas, b.x, b.y), n = took > 2 || hit.broken > 0.6 && hit.up > 0.45 ? 7 : 0;
      for (let i = 0; i < n; i++) { const k = nextDrop++ % DROPS, a = Math.random() * 2 - 1, end = Math.cos(b.heading) > 0 ? 1 : -1; hand.set(a * 1.1, 0.7, end * 3.7).applyEuler(boat.rotation).add(boat.position); drop.set([hand.x, hand.y, hand.z], k * 3); fly[k]!.set(a * 1.5, 1.5 + Math.random() * 2.6, -1 - Math.random() * 3.4); }
      for (let k = 0; k < DROPS; k++) { const v = fly[k]!; v.y -= 9 * dt; drop[k * 3]! += v.x * dt; drop[k * 3 + 1]! += v.y * dt; drop[k * 3 + 2]! += v.z * dt; }
      (sprayed.attributes["position"] as THREE.BufferAttribute).needsUpdate = true;
      renderer.render(scene, camera);
    },
  };
  // `helm` is read from the window's own hand on it; the picture alone needs it.
}
/** Where the steering oar is held, for the picture. */
let helm = 0;
export const showHelm = (h: number): void => { helm = h; };
