/**
 * The paintings of a talk drawn, one dissolving into the next, each slowly moving, and moved by the player's own hand (docs/design/the-stills.md).
 * They are drawn by the graphics card and not as pictures of the page: a browser may set a page's picture down on whole pixels, and Firefox does, so that a slow move
 * went by jerks (the user, 2026-12-24: "the existing jitter effect doesn't work"). Where the window lies on a picture is in pan.ts.
 */
import * as THREE from "three";
import { Easel } from "./able.ts";
import { along, frameOn, fitting, held, inPicture, inWindow, type Move, type Screen, type View } from "./pan.ts";
import { isCard } from "./lightbox/pictures.ts";
import { HELD, MOVES } from "./stills.ts";

/** What is written on a sheet in a painting: three pictures laid over one another on it, and the way from the painting to the sheet, by the painting's name (letter/sheet.ts). */
export interface Written { layers: readonly [THREE.Texture, THREE.Texture, THREE.Texture]; onto(name: string): readonly number[] }
interface Shown { name: string; written: Written | null; picture: THREE.Texture; aspect: number; move: Move; since: number; view: View; /** Taken by the player's hand: how fast it was let go, in pictures a second. */ hand: { x: number; y: number } | null }
/** On a stand-in card (tools/scene/cards.py), where its words are, which are kept in sight and still, so that they may be read. */
const CARD = [0.09, 0.15, 0.64, 0.85] as const;
/** They are shown to whoever asks for them by `?cards`. */
const CARDS = new URLSearchParams(location.search).has("cards");
const NEAREST = 2.2, SLIP = 4;
const LOOK = /* glsl */ `
  vec3 look(sampler2D t, vec4 f, vec2 size, vec2 screen) {
    vec2 p = f.xy + vec2(vUv.x, 1.0 - vUv.y) * f.zw; float texels = size.x * f.z / screen.x;
    if (texels > 1.0) return texture2D(t, p, -0.5).rgb;
    // Nearer than it was painted: drawn between its points by Catmull and Rom's curve, which keeps the strokes crisp where a straight mean would blur them.
    vec2 at = p * size, c = floor(at - 0.5) + 0.5, d = at - c;
    vec2 w0 = d * (-0.5 + d * (1.0 - 0.5 * d)), w1 = 1.0 + d * d * (-2.5 + 1.5 * d), w2 = d * (0.5 + d * (2.0 - 1.5 * d)), w3 = d * d * (-0.5 + 0.5 * d), w12 = w1 + w2;
    vec2 a = (c - 1.0) / size, b = (c + w2 / w12) / size, e = (c + 2.0) / size;
    vec3 s = textureLod(t, vec2(b.x, a.y), 0.0).rgb * w12.x * w0.y + textureLod(t, vec2(a.x, b.y), 0.0).rgb * w0.x * w12.y + textureLod(t, b, 0.0).rgb * w12.x * w12.y + textureLod(t, vec2(e.x, b.y), 0.0).rgb * w3.x * w12.y + textureLod(t, vec2(b.x, e.y), 0.0).rgb * w12.x * w3.y;
    return clamp(s / (w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y), 0.0, 1.0);
  }
  vec3 inked(vec3 c, vec4 f, mat3 onto, sampler2D a, sampler2D b, sampler2D d) {
    vec3 q = onto * vec3(f.xy + vec2(vUv.x, 1.0 - vUv.y) * f.zw, 1.0); vec2 p = q.xy / q.z; vec4 m = texture2D(d, p, -0.5), i = texture2D(a, p, -0.7), j = texture2D(b, p, -0.7);
    // What is marked lies under the ink, as a stain on the paper; and the ink takes a little of the paper's light.
    vec2 e = step(vec2(0.0), p) * step(p, vec2(1.0)); float in_ = e.x * e.y; c = mix(c, c * (m.rgb * 1.15 + 0.12), m.a * in_); c = mix(c, i.rgb + c * 0.10, min(1.0, i.a * 1.15) * in_); return mix(c, j.rgb + c * 0.10, min(1.0, j.a * 1.15) * in_);
  }`;
const BARE = new THREE.DataTexture(new Uint8Array(4), 1, 1); BARE.needsUpdate = true;

export class Album {
  readonly el = document.createElement("canvas");
  readonly had: string[] = [];
  private readonly r: THREE.WebGLRenderer;
  private readonly u = { tNew: { value: null as THREE.Texture | null }, tOld: { value: null as THREE.Texture | null }, fNew: { value: new THREE.Vector4() }, fOld: { value: new THREE.Vector4() }, sNew: { value: new THREE.Vector2(1, 1) }, sOld: { value: new THREE.Vector2(1, 1) }, uScreen: { value: new THREE.Vector2(1, 1) }, uOver: { value: 1 }, uDark: { value: 0 },
    wNew: { value: 0 }, wOld: { value: 0 }, mNew: { value: new THREE.Matrix3() }, mOld: { value: new THREE.Matrix3() }, aNew: { value: BARE as THREE.Texture }, bNew: { value: BARE as THREE.Texture }, dNew: { value: BARE as THREE.Texture }, aOld: { value: BARE as THREE.Texture }, bOld: { value: BARE as THREE.Texture }, dOld: { value: BARE as THREE.Texture } };
  private readonly scene = new THREE.Scene();
  private readonly cam = new THREE.Camera();
  private readonly got = new Map<string, Promise<Blob>>();
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** On a machine that cannot keep up with it, it is drawn smaller, and at the last does not move. */
  readonly easel = new Easel();
  private get quiet(): boolean { return this.calm || this.easel.still; }
  private up: Shown | null = null;
  private old: Shown | null = null;
  private over = { t: 1, seconds: 1 };
  /** How many times it has been told what to show. A still that comes when it has since been told otherwise is let go. */
  private told = 0;
  private last = 0;
  private running = false;
  private grip: { id: number; x: number; y: number; at: number; far: number } | null = null;
  private slipped = false;
  /** Put by for a while, with what is up kept as it is: the room under it is looked at instead. */
  private put = false;

  constructor(private readonly folder: string, /** What lies under it and is pressed through it. */ private readonly under: HTMLElement) {
    this.el.id = "album"; this.el.setAttribute("aria-hidden", "true"); document.getElementById("words")!.before(this.el);
    this.r = new THREE.WebGLRenderer({ canvas: this.el, antialias: false, alpha: true, premultipliedAlpha: true }); this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D tNew, tOld; uniform vec4 fNew, fOld; uniform vec2 sNew, sOld, uScreen; uniform float uOver, uDark, wNew, wOld; uniform mat3 mNew, mOld; uniform sampler2D aNew, bNew, dNew, aOld, bOld, dOld; ${LOOK}
        void main() { vec3 c = uOver > 0.0 ? look(tNew, fNew, sNew, uScreen) : vec3(0.0); if (wNew > 0.5) c = inked(c, fNew, mNew, aNew, bNew, dNew);
          if (uOver < 1.0) { vec3 o = look(tOld, fOld, sOld, uScreen); if (wOld > 0.5) o = inked(o, fOld, mOld, aOld, bOld, dOld); c = mix(o, c, uOver); } gl_FragColor = vec4(c * (1.0 - uDark), 1.0); }` }));
    m.frustumCulled = false; this.scene.add(m);
    addEventListener("resize", () => this.size()); this.size();
    under.addEventListener("pointerdown", (e) => { if (e.button === 0 && this.up && !this.put && !e.defaultPrevented) { this.grip = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, far: 0 }; this.slipped = false; } });
    addEventListener("pointermove", (e) => this.haul(e)); addEventListener("pointerup", (e) => this.letGo(e)); addEventListener("pointercancel", (e) => this.letGo(e));
    // A picture that has been drawn along has not been pressed.
    under.addEventListener("click", (e) => { if (this.slipped) { e.stopImmediatePropagation(); this.slipped = false; } }, true);
    under.addEventListener("wheel", (e) => this.nearer(e), { passive: true });
  }

  get showing(): string | null { return this.up?.name ?? null; }
  /** Whether there is nothing to be seen but the painting, or two of them mixed: only the first, as it comes up, lets the room be seen through it. */
  get covers(): boolean { return !!this.up && !this.put && performance.now() > this.full; }
  private full = 0;
  aside(on: boolean): void { this.put = on; this.grip = null; this.el.style.visibility = on ? "hidden" : ""; if (!on) this.wake(); }
  /** Its move begun again from its beginning. */
  again(): void { if (this.up) { this.up.since = 0; this.wake(); } }
  get hauling(): boolean { return this.slipped && !!this.grip; }
  /** The window: what the words lie over is dark, and a picture's edge may be brought out from behind it. */
  private get screen(): Screen { const w = document.getElementById("words")!; return { w: innerWidth, h: innerHeight, covered: document.body.classList.contains("talking") ? Math.min(0.6, (w.offsetWidth * 0.82) / innerWidth) : 0 }; }
  private size(): void { this.r.setPixelRatio(Math.min(devicePixelRatio, 2) * this.easel.scale); this.r.setSize(innerWidth, innerHeight, false); this.u.uScreen.value.set(this.el.width, this.el.height); if (this.up) this.wake(); }

  /** Fetched beforehand, so that none is waited for. */
  ready(names: readonly string[]): void { for (const n of names) void this.fetched(n).catch(() => {}); }
  private fetched(name: string): Promise<Blob> {
    let b = this.got.get(name);
    if (!b) { b = fetch(`${this.folder}/${name}.webp`).then((r) => { if (!r.ok) throw new Error(`no still: ${name}`); return r.blob(); }); this.got.set(name, b); b.catch(() => this.got.delete(name)); }
    return b;
  }

  /** Dissolves to a painting. If it cannot be had, what is up stays up, and it is not asked for again until others have been. */
  async show(name: string, seconds = 1.8, written: Written | null = null): Promise<boolean> {
    const mine = ++this.told; if (name === this.showing) { this.write(written); return true; }
    let bits: ImageBitmap; try { bits = await createImageBitmap(await this.fetched(name), { colorSpaceConversion: "none", premultiplyAlpha: "none" }); } catch (e) { console.error(String(e)); this.had.push(name); return false; }
    if (mine !== this.told) { bits.close(); return true; }
    // A card with words on it is for the painter, and is never put before the player: what is up stays up (the user, 2026-12-31).
    if (isCard(bits.width, bits.height) && !CARDS) { bits.close(); this.had.push(name); return false; }
    const t = new THREE.Texture(bits as unknown as HTMLImageElement); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.r.initTexture(t);
    const aspect = bits.width / bits.height, box = isCard(bits.width, bits.height) ? CARD : HELD[name], still = box && fitting(box, aspect, this.screen), m = (box === CARD ? undefined : MOVES[name]) ?? (still ? { from: still, to: still, seconds: 0.01 } : { from: { x: 0.5, y: 0.5, z: 1.2 }, to: { x: 0.5, y: 0.5, z: 1.1 }, seconds: 24 }), s = this.screen, move = { ...m, from: held(m.from, aspect, s), to: held(m.to, aspect, s) };
    const before = this.old; this.old = this.up; this.let(before); this.up = { name, written, picture: t, aspect, move, since: 0, view: this.quiet ? move.to : move.from, hand: null }; this.had.push(name);
    this.over = { t: this.old ? 0 : 1, seconds: Math.max(0.01, seconds) }; document.body.classList.add("still");
    // Over the bare room it comes up as a whole; over another it is mixed with it.
    if (!this.old) { this.el.style.transition = `opacity ${seconds}s ease-in-out`; void this.el.offsetWidth; this.full = performance.now() + seconds * 1000; } this.el.style.opacity = "1"; this.wake(); return true;
  }
  /** What is written on the sheet that is up; and it is drawn again when that has changed. */
  write(w: Written | null): void { if (this.up) { this.up.written = w; this.wake(); } }
  redraw(): void { this.wake(); }
  /** From where the window lies now to somewhere else on the same painting. */
  glide(to: View, seconds: number): void { const p = this.up; if (!p || this.quiet) return; p.move = { from: p.view, to: held(to, p.aspect, this.screen), seconds, soft: true }; p.since = 0; p.hand = null; this.wake(); }
  /** Back to the room under it. */
  hide(seconds = 1.2): void {
    this.told++; const was = this.up; if (!was) return;
    this.up = null; { const o = this.old; this.old = null; this.let(o); } this.grip = null; document.body.classList.remove("still", "hauling"); this.el.style.transition = `opacity ${seconds}s ease-in-out`; this.el.style.opacity = "0"; setTimeout(() => this.let(was), seconds * 1000 + 100);
  }
  /** Darkened, or brought up out of the dark. */
  async dark(to: number, seconds: number): Promise<void> {
    const a = this.u.uDark.value, t0 = performance.now();
    for (;;) { const k = Math.min(1, (performance.now() - t0) / (seconds * 1000)); this.u.uDark.value = a + (to - a) * k; this.wake(); if (k >= 1) return; await new Promise((r) => requestAnimationFrame(r)); }
  }
  /** Its memory given back; and it is not left where the card would ask for it again. */
  private let(p: Shown | null): void { if (!p) return; for (const t of [this.u.tNew, this.u.tOld]) if (t.value === p.picture) t.value = null; p.picture.dispose(); (p.picture.image as ImageBitmap).close(); }

  /** Where in the painting a place in the window is (0 to 1 across and down), and back. */
  inPicture(x: number, y: number): { x: number; y: number } | null { return this.up && inPicture(this.up.view, this.up.aspect, this.screen, x, y); }
  inWindow(x: number, y: number): { x: number; y: number } | null { return this.up && inWindow(this.up.view, this.up.aspect, this.screen, x, y); }

  private haul(e: PointerEvent): void {
    const g = this.grip, p = this.up; if (!g || !p || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y; g.far += Math.hypot(dx, dy); if (!this.slipped && g.far < SLIP) return;
    if (!this.slipped) { this.slipped = true; this.under.setPointerCapture(e.pointerId); document.body.classList.add("hauling"); }
    const s = this.screen, f = frameOn(p.view, p.aspect, s), dt = Math.max(1, e.timeStamp - g.at) / 1000, mx = (-dx / s.w) * f.w, my = (-dy / s.h) * f.h, was = p.hand ?? { x: 0, y: 0 }, k = Math.min(1, dt * 18);
    p.view = held({ x: p.view.x + mx, y: p.view.y + my, z: p.view.z }, p.aspect, s); p.hand = { x: was.x + (mx / dt - was.x) * k, y: was.y + (my / dt - was.y) * k };
    Object.assign(g, { x: e.clientX, y: e.clientY, at: e.timeStamp }); this.wake();
  }
  private letGo(e: PointerEvent): void {
    const g = this.grip; if (!g || e.pointerId !== g.id) return;
    // Held still before it was let go, it stays where it is.
    if (this.up?.hand && e.timeStamp - g.at > 90) this.up.hand = { x: 0, y: 0 };
    this.grip = null; document.body.classList.remove("hauling"); this.wake();
  }
  private nearer(e: WheelEvent): void {
    const p = this.up; if (!p || this.put) return;
    const s = this.screen, at = inPicture(p.view, p.aspect, s, e.clientX, e.clientY), z = Math.max(1, Math.min(NEAREST, p.view.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.04 : 0.0012)))), now = inPicture({ ...p.view, z }, p.aspect, s, e.clientX, e.clientY);
    p.view = held({ x: p.view.x + at.x - now.x, y: p.view.y + at.y - now.y, z }, p.aspect, s); p.hand = { x: 0, y: 0 }; this.wake();
  }

  private wake(): void { if (this.running) return; this.running = true; this.last = performance.now(); requestAnimationFrame((ms) => this.tick(ms)); }
  private tick(ms: number): void {
    if (!document.hidden && this.easel.drew((ms - this.last) / 1000)) this.size();
    const dt = Math.max(0, Math.min(0.1, (ms - this.last) / 1000)); this.last = ms; let more = !!this.grip;
    for (const p of [this.up, this.old]) if (p) {
      p.since += dt;
      if (p.hand) { if (!this.grip || p !== this.up) { p.view = held({ x: p.view.x + p.hand.x * dt, y: p.view.y + p.hand.y * dt, z: p.view.z }, p.aspect, this.screen); const k = Math.exp(-dt * 4.5); p.hand.x *= k; p.hand.y *= k; more ||= Math.hypot(p.hand.x, p.hand.y) > 0.001; } else p.view = held(p.view, p.aspect, this.screen); }
      else if (!this.quiet) { p.view = along(p.move, p.since); more ||= p.since < p.move.seconds; }
    }
    if (this.over.t < 1) { this.over.t = Math.min(1, this.over.t + dt / this.over.seconds); more = true; if (this.over.t >= 1) { const was = this.old; this.old = null; this.let(was); } }
    this.draw(); this.running = more; if (more) requestAnimationFrame((t) => this.tick(t));
  }
  private draw(): void {
    const s = this.screen, k = this.over.t; if (!this.up) return;
    for (const [p, t, f, size] of [[this.up, this.u.tNew, this.u.fNew, this.u.sNew], [this.old, this.u.tOld, this.u.fOld, this.u.sOld]] as const) if (p) { const q = frameOn(p.view, p.aspect, s); t.value = p.picture; f.value.set(q.left, q.top, q.w, q.h); const i = p.picture.image as ImageBitmap; size.value.set(i.width, i.height); }
    for (const [p, on, m, a, b, d] of [[this.up, this.u.wNew, this.u.mNew, this.u.aNew, this.u.bNew, this.u.dNew], [this.old, this.u.wOld, this.u.mOld, this.u.aOld, this.u.bOld, this.u.dOld]] as const) {
      const w = p?.written; on.value = w ? 1 : 0; if (w) { m.value.set(...(w.onto(p.name) as [number, number, number, number, number, number, number, number, number])); [a.value, b.value, d.value] = w.layers; }
    }
    this.u.uOver.value = this.old ? k * k * (3 - 2 * k) : 1; this.r.render(this.scene, this.cam);
  }
}
