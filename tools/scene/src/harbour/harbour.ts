/**
 * The live harbour outside the inn's window (T208): Plymouth Dock and the Hamoaze on 1 February 1797, drawn with the naval view's sky, sea, light and
 * ships (tools/deck/src/fine). What moves is told by the timetable; this draws it, from the room's own camera, into a texture.
 */
import * as THREE from "three";
import { Light } from "../../../deck/src/fine/light.ts";
import { Ocean } from "../../../deck/src/fine/ocean.ts";
import { Sky } from "../../../deck/src/fine/sky.ts";
import { swap } from "./dress.ts";
import { chimneySmoke, gulls, Lamps } from "./fires.ts";
import { Fleet, type Shapes } from "./fleet.ts";
import { buildLand } from "./land.ts";
import { Look, type Part } from "./look.ts";
import { card, parted } from "./near.ts";
import { dayOf, lampsLit, moonAt, placed, ROOM_TO_HARBOUR, roomAt, sunAt, toward, WINDOW } from "./place.ts";
import { harbourAt, sounds, WIND, type HarbourWord, type Sounding } from "./timetable.ts";
import { buildTown } from "./town.ts";

export type { HarbourWord, Sounding } from "./timetable.ts";
/** The night's sky, lit by the moon, takes over from the day's below this height of the sun (deg). */
const NIGHTFALL = -9.5;
const TURN = new THREE.Matrix4().fromArray(ROOM_TO_HARBOUR as number[]);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How the light stands at an hour: where it comes from, and how far the eye is open to it. */
export function lightAt(hour: number): { night: boolean; from: THREE.Vector3; sun: THREE.Vector3; altitude: number; day: number } {
  const s = sunAt(hour), night = s.altitude < NIGHTFALL, v = (p: { x: number; y: number; z: number }) => new THREE.Vector3(p.x, p.y, p.z), sun = v(toward(s));
  return { night, from: night ? v(toward(moonAt(hour))) : sun, sun, altitude: s.altitude, day: dayOf(hour) };
}

/**
 * The sky after the sun is down, which the sum above, with one sun and an earth's hard shadow, leaves nearly black: painted by hand from how such an
 * evening goes. Low in the west orange, going to rose and straw above, then a green-blue, then the deep blue of the height; away from the west the
 * low sky is dull violet. `uGone` is the way to the sun, `uGoneK` how bright the glow is (x, in the sky's own measure) and how far it has taken over (y).
 */
const AFTERGLOW = /* glsl */ `
  uniform vec3 uGone; uniform vec4 uGoneK;
  vec3 afterglow(vec3 d) {
    if (uGoneK.x <= 0.0) return vec3(0.0);
    float el = degrees(asin(clamp(d.y, 0.0, 1.0))), ca = clamp(dot(normalize(d.xz + 1e-6), normalize(uGone.xz)) * 0.5 + 0.5, 0.0, 1.0), w = pow(ca, 5.0), late = uGoneK.z, k = 1.0 - 0.45 * late;
    vec3 c = mix(vec3(0.085, 0.150, 0.300), vec3(0.035, 0.066, 0.165), smoothstep(14.0, 70.0, el));
    c = mix(c, mix(vec3(0.150, 0.150, 0.230), vec3(0.36, 0.46, 0.44), w), exp(-pow(el / (19.0 * k), 2.0)) * 0.85);
    c = mix(c, mix(vec3(0.165, 0.140, 0.215), vec3(1.10, 0.58, 0.29), w), exp(-pow(el / (9.5 * k), 1.8)) * 0.92);
    c = mix(c, mix(vec3(0.150, 0.125, 0.190), vec3(1.95, 0.60, 0.100), w), exp(-pow(el / (4.2 * k), 1.6)) * 0.90);
    return c * uGoneK.x;
  }
  /** What of it the clouds take: slate-blue all through, and the lowest of them in the west still warm beneath. */
  vec3 cloudGlow(vec3 d) { float ca = clamp(dot(normalize(d.xz + 1e-6), normalize(uGone.xz)) * 0.5 + 0.5, 0.0, 1.0); return uGoneK.x * mix(vec3(0.20, 0.21, 0.32), vec3(0.95, 0.42, 0.30), pow(ca, 6.0) * exp(-d.y * 6.0) * (1.0 - 0.6 * uGoneK.z)) * 1.1; }`;
/**
 * The sun's path on the water, seen low: the waves nearer hide the faces of those beyond (Smith's shadowing, by Heitz's fit), so it draws in and
 * dies toward the far shore; and cat's-paws and slicks break it across.
 */
const ERFISH = /* glsl */ `float hides_(float t, float s) { float a = t / (1.4142 * max(s, 1e-4)); return a > 1.6 ? 0.0 : (1.0 - 1.259 * a + 0.396 * a * a) / (3.535 * a + 2.181 * a * a); }`;
const GLITTER = /* glsl */ `
    float far_ = dist, sl_ = sqrt(v2), G_ = 1.0 / (1.0 + hides_(up, sl_) + hides_(max(uSun.y, 0.002), sl_));
    float torn_ = 1.0; if (FH * lit * G_ > 0.002) { vec2 al_ = vec2(dot(vWorld.xz, vec2(toward.y, -toward.x)), dot(vWorld.xz, toward)); float paw_ = f2s(al_ * vec2(0.010, 0.0032) + 3.0) * 0.6 + 0.4 * f2s(al_ * vec2(0.045, 0.014) + 9.0), bars_ = f2s(al_ * vec2(0.09, 0.030 * 200.0 / max(200.0, far_)) + 17.0);
      torn_ = mix(1.0, smoothstep(0.30, 0.66, paw_) * smoothstep(0.26, 0.62, bars_) * 1.7, smoothstep(120.0, 420.0, far_)); }
    vec3 glint = uSunE * min(FH * lit * G_ * torn_ * 0.62, 26.0)`;

export class Harbour {
  static async load(r: THREE.WebGLRenderer, base = "harbour/", /** A finished picture of the near roofs, and its lamps' beside it (near.ts); without one they are drawn. */ roofs?: string): Promise<Harbour> {
    const picture = roofs ? Promise.all([roofs, roofs.replace(".webp", "-lamps.webp")].map((f) => new THREE.TextureLoader().loadAsync(f))).catch(() => null) : null;
    const [shapes, land] = await Promise.all([fetch(`${base}shapes.json`).then((x) => x.json() as Promise<Shapes>), fetch(`${base}land.bin`).then((x) => x.arrayBuffer())]);
    const h = new Harbour(r, shapes), rest = () => new Promise((ok) => setTimeout(ok, 0));
    // Built a piece at a time, so that the page can go on moving while it is done.
    const heights = new Int16Array(land), was = keep(r);
    await rest(); h.scene.add(buildLand(h.lit, h.shared, heights).root);
    await rest(); const town = buildTown(h.lit, h.shared, heights); town.root.renderOrder = -30; h.scene.add(town.root, chimneySmoke(h.lit, h.shared, town.chimneys, h.sky.stuff.texture), gulls(h.lit, h.shared, [[-46, 262, 19], [-30, 275, 24], [-58, 300, 15], [12, 330, 26], [28, 352, 14], [64, 300, 21], [96, 420, 18], [-90, 390, 22], [4, 210, 30]].map(([a, d, y], i) => { const p = placed(a!, d!, y!); return [p.x, p.y, p.z, i * 0.137 + 0.05] as const; }))); was();
    { const got = await picture; if (got) { h.near = parted(town.root.children[0] as THREE.Mesh); town.root.add(h.near); h.card = card(h.lit, h.shared, got[0]!, got[1]!); h.scene.add(h.card); } }
    for (const w of ["flagship-lying", "quiet"] as const) for (const v of harbourAt(w, 0)) { await rest(); h.fleet.update([v], 0, () => 0, h.eye.position, false); }
    // One small picture, so that the card has made ready everything it needs before the page asks for a real one.
    await rest(); const c = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 100); c.up.set(0, 0, 1); c.position.set(0, 1.55, 1.55); c.lookAt(0, 30, 0); h.set("flagship-sailing"); h.draw(c, 0, 15.5, 0, 160, 90); h.set("flagship-lying"); h.last.seconds = -1e9; h.started = false;
    return h;
  }

  private readonly sky: Sky; private readonly lit: Light; private readonly sea: Ocean; private readonly fleet: Fleet; private readonly look: Look; private readonly lamps: Lamps;
  private readonly scene = new THREE.Scene(); /** The sun, or the moon, for the shadows of the town. */ private readonly lamp = new THREE.DirectionalLight(0xffffff, 1); private readonly eye = new THREE.PerspectiveCamera(); private readonly shared = { uShown: { value: 1 }, uLit: { value: 0 }, uT: { value: 0 }, /** How far the eye opens to the dark roofs against a bright sky. */ uFill: { value: 1 }, /** How far the night has come on, after the glow. */ uDark: { value: 0 } };
  private near?: THREE.Mesh; private card?: THREE.Mesh;
  private word: HarbourWord = "flagship-lying"; /** The clouds have been going over for so long when it opens: of several skies tried, the best one for this window. */ private clock = 8300; private last = { seconds: -1e9, hour: -99, night: false }; private started = false; private turn = 0; private skyless = true; private before = 0;
  private constructor(private readonly r: THREE.WebGLRenderer, shapes: Shapes) {
    const was = keep(r); r.autoClear = false;
    this.sky = new Sky(r, true); this.lit = new Light(r, this.sky); this.sea = new Ocean(r, this.sky, this.lit); this.fleet = new Fleet(this.lit, this.shared, shapes); this.look = new Look(this.shared.uShown); this.lamps = new Lamps(this.shared);
    { const s = this.lamp.shadow, c = s.camera, at = placed(0, 135, 12); this.lamp.castShadow = true; this.lamp.target.position.set(at.x, at.y, at.z); c.left = -260; c.right = 260; c.bottom = -62; c.top = 62; c.near = 10; c.far = 900; s.mapSize.set(4096, 2048); s.radius = 1.6; s.bias = -0.0006; s.normalBias = 0.05; }
    // The sky's picture is laid softly: what its points are too coarse to hold is left out, and not cut.
    { const m = this.sky.dome.material as THREE.ShaderMaterial; m.fragmentShader = swap(swap(m.fragmentShader, "vec2(0.00052, 0.0013)", "vec2(0.00016, 0.0004)"), ", 0.0).rgb + g1.x", ", 0.5).rgb + g1.x");
      // The sun stands in thin winter cloud, and is a brightness in it with no edge. The moon keeps hers.
      m.fragmentShader = swap(swap(m.fragmentShader, "r = a / 0.0047;", "r = a / (uStars > 0.0 ? 0.0047 : 0.034);"), "* lit * (0.4 + 0.6 * sqrt(1.0 - r * r)) * smoothstep(1.0, 0.94, r);", "* lit * (uStars > 0.0 ? (0.4 + 0.6 * sqrt(1.0 - r * r)) * smoothstep(1.0, 0.94, r) : (0.020 * exp(-60.0 * r * r) + 0.0016 * exp(-7.0 * r * r)) * smoothstep(1.0, 0.7, r));"); }
    { const m = (this.sky as unknown as { paint: { material: THREE.RawShaderMaterial; u: Record<string, { value: unknown }> } }).paint; Object.assign(m.u, this.dusk); m.material.uniforms = m.u;
      m.material.fragmentShader = swap(swap(swap(swap(m.material.fragmentShader, "uniform vec4 uTile;", `uniform vec4 uTile; ${AFTERGLOW}`), "// The night sky, just, when there is no sun in it.", "vec3 glow_ = afterglow(d); c = mix(c, vec3(0.0), min(1.0, uGoneK.y)) + glow_;"), "+ uNight * 0.3;", "+ uNight * 0.3 + cloudGlow(d);"), "// Seen edge on, forty miles off,", "clouded = mix(clouded, c, uGoneK.w * 0.85 * smoothstep(0.17, 0.05, d.y));\n        // Seen edge on, forty miles off,"); }
    { const m = this.sea.mesh.material as THREE.ShaderMaterial; m.fragmentShader = swap(swap(m.fragmentShader, "vec3 glint = uSunE * min(FH * lit, 60.0)", GLITTER), "void main() {", `${ERFISH}\nvoid main() {`); }
    this.scene.add(this.lamp, this.lamp.target, this.sky.dome, this.sea.mesh, this.fleet.root, this.lamps.mesh); this.scene.matrixWorldAutoUpdate = true;
    this.sea.mesh.renderOrder = 10; this.sky.dome.renderOrder = 20; // the near things first, so that no water or sky is drawn where a roof hides it
    (this.sea.u.uBody!.value as THREE.Vector3).set(0.0165, 0.0250, 0.0205); // the river's water, with its mud
    was();
  }
  /** Looked at from somewhere else than the inn: a ship's stern `d` m out and `a` m along, her cabin's floor `up` m above the water, looking out along `bearing`. The inn's own roofs are not there. */
  from(at: { a: number; d: number; up: number; bearing: number }): void {
    this.stood = new THREE.Matrix4().fromArray(roomAt(at)); this.elsewhere = true; this.last.seconds = -1e9;
  }
  private stood = TURN; private elsewhere = false;
  set(word: HarbourWord): void { if (word !== this.word) { this.word = word; this.last.seconds = -1e9; } }
  /** What is to be heard from one second to another, the scene having begun at `hour`: times and kinds. */
  sounds(from: number, to: number, hour: number): Sounding[] { return sounds(this.word, from, to, hour); }

  draw(camera: THREE.PerspectiveCamera, seconds: number, hour: number, dt: number, w: number, h: number): THREE.Texture {
    const r = this.r, back = keep(r); r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(0x000000, 1);
    this.look.size(w, h); this.place(camera);
    // Through the telescope the picture would be too coarse, and the drawn roofs stand for it.
    if (this.elsewhere) { if (this.near) this.near.visible = false; if (this.card) this.card.visible = false; } else if (this.near && this.card) { this.near.visible = this.eye.fov < 15; this.card.visible = !this.near.visible; }
    this.day(hour, dt);
    const vs = harbourAt(this.word, seconds), jump = Math.abs(seconds - this.last.seconds) > 1.5 || !this.started, t = seconds;
    this.shared.uT.value = seconds % 5000; this.fleet.colours = this.shared.uLit.value < 0.35;
    // The sea of a harbour: small water, a hand or two high, and hardly any of it white.
    const eye = this.eye.position, mid = vs.find((v) => v.id === "flagship") ?? { a: 20, d: 480 }, at = placed(mid.a, mid.d), wake = new THREE.Vector3(at.x, 0, at.z), glass = { x: at.x, z: at.z };
    const step = (s: number) => { this.sea.update(s, 0.17, 1.75, WIND.from, 0, 0, 2.25); this.sea.u.uRough!.value = (this.sea.u.uRough!.value as number) * (1 - 0.6 * smooth(1, -4, sunAt(hour).altitude)); };
    if (jump && this.word === "flagship-sailing" && seconds > 30) for (let s = Math.max(0, seconds - 70); s < seconds; s += 0.5) { step(s); const q = harbourAt(this.word, s), f = q.find((v) => v.id === "flagship"); if (f) { const p = placed(f.a, f.d); this.sea.settle(new THREE.Vector3(p.x, 0, p.z), this.fleet.hulls(q), [], { x: p.x, z: p.z }); } }
    step(t); this.fleet.update(vs, t, (x, z) => this.sea.heightAt(x, z), eye, this.eye.fov < 15);
    this.sea.settle(wake, this.fleet.hulls(vs), [], glass);
    this.sky.u.uGlassUp.value = 1; this.sky.dome.position.copy(eye); const H = this.look.scene.height; this.fleet.ropesTo(this.eye, H);
    this.lamps.set(this.shared.uLit.value > 0.02 ? this.fleet.lamps : [], 2 / (this.eye.projectionMatrix.elements[5]! * H));
    const s = this.look.scene, part = this.opening(camera, s.width, H); s.scissorTest = false; r.setRenderTarget(s); r.clear();
    s.scissor.set(part.x, part.y, part.w, part.h); s.scissorTest = true; r.setRenderTarget(s); r.render(this.scene, this.eye);
    const out = this.look.finish(r, part); this.last.seconds = seconds; this.started = true; back(); return out;
  }

  /** The room's camera, stood in the harbour. */
  private place(c: THREE.PerspectiveCamera): void {
    c.updateMatrixWorld(); const e = this.eye; e.fov = c.fov; e.aspect = c.aspect; e.zoom = c.zoom; e.filmOffset = c.filmOffset; e.filmGauge = c.filmGauge; e.view = c.view; e.near = 6; e.far = 40000; e.updateProjectionMatrix();
    new THREE.Matrix4().multiplyMatrices(this.stood, c.matrixWorld).decompose(e.position, e.quaternion, e.scale); e.updateMatrixWorld(true);
  }
  /** That part of the picture where the window's opening can be, in points of the picture. */
  private opening(c: THREE.PerspectiveCamera, w: number, h: number): Part {
    const m = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), W = WINDOW; let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
    if (this.elsewhere || new THREE.Vector3().setFromMatrixPosition(c.matrixWorld).y > W.y - 0.35) return { x: 0, y: 0, w, h };
    for (const x of [W.x0 - 0.04, W.x1 + 0.04]) for (const z of [W.z0 - 0.04, W.z1 + 0.04]) for (const y of [W.y - 0.25, W.y + 0.15]) { const p = new THREE.Vector4(x, y, z, 1).applyMatrix4(m); if (p.w < 0.05) return { x: 0, y: 0, w, h }; x0 = Math.min(x0, p.x / p.w); x1 = Math.max(x1, p.x / p.w); y0 = Math.min(y0, p.y / p.w); y1 = Math.max(y1, p.y / p.w); }
    const X0 = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * w)), X1 = Math.min(w, Math.ceil((x1 * 0.5 + 0.5) * w)), Y0 = Math.max(0, Math.floor((y0 * 0.5 + 0.5) * h)), Y1 = Math.min(h, Math.ceil((y1 * 0.5 + 0.5) * h)); return { x: X0, y: Y0, w: Math.max(1, X1 - X0), h: Math.max(1, Y1 - Y0) };
  }

  /** The sky and its light at an hour, and the eye's opening to it. */
  private day(hour: number, dt: number): void {
    const l = lightAt(hour), su = this.sky.u, u = this.lit.u; this.clock += Math.max(0, Math.min(0.2, dt));
    if (Math.abs(hour - this.last.hour) > 0.12) { this.sky.afresh(); this.skyless = true; this.last.hour = hour; this.last.night = l.night; } else { if (l.night !== this.last.night) { this.sky.melt(); this.skyless = true; this.before = this.shared.uShown.value; this.last.night = l.night; } if (Math.abs(hour - this.last.hour) > 0.02) this.last.hour = hour; }
    // The roofs' shadows move with him, a little at a time.
    if (this.lamp.position.distanceTo(this.way.copy(l.from).setY(Math.max(0.03, l.from.y)).multiplyScalar(450).add(this.lamp.target.position)) > 1.2) { this.lamp.position.copy(this.way); this.r.shadowMap.needsUpdate = true; }
    // The glow takes over from the reckoned sky as he goes down, stands an hour, and dies into the night under the moon.
    const glow = smooth(1.6, -2.8, l.altitude); this.dusk.uGone.value.copy(l.sun).setY(0).normalize();
    { const L = lum([0.10, 0.145, 0.21]) * 20 * (l.night ? 1 : Math.exp(Math.min(0, l.from.y) * 26)); this.dusk.uGoneK.value.set(glow * after(l.altitude) / this.open(l, new THREE.Vector3(0.10, 0.145, 0.21).multiplyScalar(L / lum([0.10, 0.145, 0.21]))), l.night ? 0 : glow, smooth(-4, -13, l.altitude), glow * smooth(-15, -11, l.altitude)); }
    // A piece of the sky at every third picture is enough: it is slow to change.
    this.turn = (this.turn + 1) % 3; if ((this.turn === 0 || this.skyless) && this.sky.update({ sun: l.from, cover: 0.40 - 0.12 * smooth(3, -5, l.altitude), haze: 1.5, windFrom: WIND.from, t: this.clock }, this.clock)) this.lit.refresh();
    this.skyless = false; u.uHazeK!.value = 2.6e-4; const e = su.uSkyE.value, s = su.uSunE.value; if (l.night) s.multiplyScalar(smooth(-9.5, -12.5, l.altitude)); // the moon tells only as the glow goes
   
    (u.uFogLight!.value as THREE.Vector3).set(e.x + s.x * 0.05, e.y + s.y * 0.05, e.z * 0.85 + s.z * 0.05).multiplyScalar(0.2);
    // The eye takes a low sun's light for white, but not the last red of her: held to that, all else would go green as she sets.
    this.look.set(s, l.night ? 0 : 0.36 * (1 - smooth(4, 22, l.altitude)) * smooth(-0.6, 4.5, l.altitude), l.night ? 0.62 : 0.5 * (1 - smooth(-9, -3, l.altitude)));
    su.uDisc.value = l.night ? 9 : 900; su.uStars.value = l.night ? 2.2 : 0; su.uShineFrom.value.copy(l.sun);
    this.shared.uLit.value = lampsLit(hour); this.shared.uShown.value = this.open(l, e); if (this.before > 0) { su.uSkyWas.value = this.before / this.shared.uShown.value; this.before = 0; (this.sky as unknown as { relight(): void }).relight(); this.lit.refresh(); } // the old sky goes on as bright as it was, till it has melted
    this.shared.uDark.value = smooth(-9.5, -13, l.altitude);
    this.shared.uFill.value = 1.5 + 0.7 * smooth(9, 0, l.altitude) - 1.0 * smooth(-1, -5, l.altitude);
  }
  private readonly way = new THREE.Vector3(); private readonly dusk = { uGone: { value: new THREE.Vector3(0, 0, 1) }, uGoneK: { value: new THREE.Vector4() } };
  private open(l: ReturnType<typeof lightAt>, e: THREE.Vector3): number { const L = (0.2126 * e.x + 0.7152 * e.y + 0.0722 * e.z) * 0.30; return Math.min(60, 0.36 / L ** 0.86) * (l.night ? 0.095 : 0.10 + 0.90 * l.day ** 0.5); }

  /** What the sky and the sun send into the room: linear colours, 0 to 1, and the way to the sun in the room's axes (x right, y out, z up). */
  light(hour: number): { sky: [number, number, number]; sun: [number, number, number]; way: [number, number, number] } {
    const l = lightAt(hour), a = l.altitude, d = l.day, f = l.from, back = new THREE.Vector3(f.x, f.y, f.z).applyMatrix3(new THREE.Matrix3().setFromMatrix4(TURN).transpose());
    if (l.night) { const e = after(a); return { sky: [0.006 + 0.17 * e, 0.008 + 0.12 * e, 0.013 + 0.115 * e], sun: [0.004, 0.005, 0.007], way: [back.x, back.y, back.z] }; }
    // The lower he is the redder, till he goes; the sky is grey-blue by day and deep blue after him.
    const up = Math.max(0, Math.sin(a * Math.PI / 180)), path = 1 / (up + 0.035), g = smooth(-0.6, 1.2, a), k = (t: number) => Math.exp(-t * path) * 1.5 * g, w = smooth(-4, 3, a);
    const e = smooth(0.4, -3.2, a) * after(a), q = (day: number, dusk: number) => d * day + e * dusk; // and the afterglow's own
    return { sky: [q(0.30 + 0.24 * w, 0.17), q(0.40 + 0.18 * w, 0.12), q(0.60 + 0.05 * w, 0.115)], sun: [Math.min(1, k(0.055)), Math.min(1, k(0.092)), Math.min(1, k(0.175))], way: [back.x, back.y, back.z] };
  }
  dispose(): void { this.look.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m.material) for (const x of Array.isArray(m.material) ? m.material : [m.material]) x.dispose(); }); }
}

const lum = (v: readonly number[]) => 0.2126 * v[0]! + 0.7152 * v[1]! + 0.0722 * v[2]!;
/** How bright the glow stands on the screen, by the sun's height below: falling, but slower than in truth, as the eye opens to it. */
const after = (a: number) => 0.95 * Math.exp(Math.min(0, a + 2.5) * 0.15) * smooth(-17, -11, a);

/** The renderer's state as it is, to be put back. */
function keep(r: THREE.WebGLRenderer): () => void {
  const target = r.getRenderTarget(), face = r.getActiveCubeFace(), level = r.getActiveMipmapLevel(), auto = r.autoClear, tone = r.toneMapping, exp = r.toneMappingExposure, space = r.outputColorSpace, sh = r.shadowMap.enabled, st = r.shadowMap.type, su = r.shadowMap.autoUpdate, colour = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha();
  return () => { r.setRenderTarget(target, face, level); r.autoClear = auto; r.toneMapping = tone; r.toneMappingExposure = exp; r.outputColorSpace = space; r.shadowMap.enabled = sh; r.shadowMap.type = st; r.shadowMap.autoUpdate = su; r.setClearColor(colour, alpha); };
}
