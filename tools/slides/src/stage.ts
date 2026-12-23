/**
 * The picture in the window (tools/slides): one still at a time, laid by layout.ts and drifting a little, with the small signs of life
 * that can be laid over a photograph and still be believed: the flame leaning and its light on the table, the fire on the wall, and
 * the ink on the paper. All of it is drawn in one pass, so that the ink and the paper it is on move, darken and are lit as one thing.
 */
import { NOON, on, type Hour } from "./hours.ts";
import { drift, type Box, type Layout } from "./layout.ts";
import { PICTURES, wayTo, WINDOW, type Picture } from "./pictures.ts";
import { quadToUnit } from "./quad.ts";
import { Walk } from "./walk.ts";

const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPic, uInk, uNew, uMarks, uLate;
uniform vec4 uBox, uFade, uShade;
uniform vec2 uWin, uPx;
uniform float uFar, uAlpha, uDim, uSheetOn, uSeed;
uniform vec4 uFlame[2]; uniform vec2 uSway[2];
uniform vec4 uGlow[3], uHour, uLook, uGlass, uWick; uniform float uSoft;
uniform mat3 uSheet;
out vec4 o;
float grey(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030) + uSeed); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// The one place by day and at dusk, mixed: the window by how far the light has gone, the room by the candle, and the lamps when they are lit.
vec3 mixed(vec3 day, vec3 eve, vec3 about, vec2 uv, float aspect) {
  float win = smoothstep(uGlass.x - .03, uGlass.x, uv.x) * smoothstep(uGlass.z + .02, uGlass.z - .02, uv.x) * smoothstep(uGlass.w + .012, uGlass.w - .022, uv.y);
  // The flame stands before the glass, and is not there until it is lit.
  win *= smoothstep(.03, .11, length(vec2((uv.x - uWick.x) * aspect, uv.y - uWick.y + .5 * uWick.z)));
  float lamp = smoothstep(.05, .2, (eve.r - eve.b) - (about.r - about.b));
  vec3 out_ = mix(eve, min(eve, about * .9), lamp * (1. - uHour.z));
  vec3 gloom = day * mix(vec3(1.), vec3(.34, .33, .37), uHour.x);
  return mix(mix(gloom, eve, uHour.y), mix(day, out_, uHour.x), win);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uPx.y - gl_FragCoord.y) * uWin / uPx;
  vec2 uv = (p - uBox.xy) / uBox.zw; float aspect = uBox.z / uBox.w;
  // The flames lean from the foot, and stretch.
  vec2 at = uv;
  for (int i = 0; i < 2; i++) {
    vec4 f = uFlame[i]; if (f.z <= 0.) continue;
    vec2 q = vec2((uv.x - f.x) * aspect, f.y - uv.y); float h = q.y / f.z;
    float w = smoothstep(0., .35, h) * smoothstep(1.75, 1.05, h) * smoothstep(3.2, 1., abs(q.x) / f.w);
    at.x -= uSway[i].x * f.w * h * w / aspect;
    at.y += uSway[i].y * f.z * h * w;
  }
  vec3 sharp = texture(uPic, at, uSoft).rgb;
  if (uHour.w > .5) sharp = mixed(sharp, texture(uLate, at).rgb, textureLod(uLate, at, 5.5).rgb, uv, aspect);
  // Round the picture's edge: its own edge carried on, out of focus and going into the dark.
  vec3 blur = vec3(0.);
  for (int i = -1; i <= 1; i++) for (int j = -2; j <= 2; j++) blur += textureLod(uPic, clamp(uv, vec2(.03, .06), vec2(.97, .94)) + vec2(float(i) * .02, float(j) * .055), 6.5).rgb;
  vec2 past = max(uBox.xy - p, p - uBox.xy - uBox.zw) / uWin.y;
  blur /= 15.;
  if (uHour.w > .5) { vec3 eve = vec3(0.); for (int i = -1; i <= 1; i++) eve += textureLod(uLate, clamp(uv, vec2(.03, .06), vec2(.97, .94)) + vec2(0., float(i) * .08), 6.5).rgb / 3.; blur = mix(blur * mix(1., .4, uHour.x), eve, max(uHour.y * uHour.x, uHour.x * uHour.x)); }
  blur = blur * .8 * exp(-uFar * length(max(past, 0.)));
  float m = 1.;
  if (uFade.x > 0.) m *= smoothstep(0., uFade.x, uv.x);
  if (uFade.y > 0.) m *= smoothstep(0., uFade.y, uv.y);
  if (uFade.z > 0.) m *= smoothstep(0., uFade.z, 1. - uv.x);
  if (uFade.w > 0.) m *= smoothstep(0., uFade.w, 1. - uv.y);
  vec3 c = mix(blur, sharp, m);
  if (uSheetOn > 0.) {
    vec3 s = uSheet * vec3(uv, 1.); vec2 q = s.xy / s.z;
    if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) {
      vec4 mark = texture(uMarks, q);
      c = c * (1. - mark.a) + mark.rgb * grey(c) * 1.5;
      vec4 a = texture(uInk, q, uSoft), b = texture(uNew, q), ink = a + b * (1. - a.a);
      // The tooth of the paper: ink lies thinner where it stands up.
      float tooth = grey(sharp) / max(.05, grey(textureLod(uPic, uv, 3.).rgb));
      ink *= clamp(.96 - (tooth - 1.) * 1.7, .74, 1.) * uSheetOn;
      c = c * (1. - ink.a) + ink.a * (c * vec3(.17, .125, .10) + vec3(.012, .008, .005)) + c * ink.rgb * .9;
    }
  }
  for (int i = 0; i < 3; i++) {
    vec4 g = uGlow[i]; vec2 d = vec2((uv.x - g.x) * aspect, uv.y - g.y) / max(g.z, .001);
    float k = g.w * exp(-dot(d, d) * 1.6); c *= 1. + k * vec3(1., .86, .66);
  }
  vec2 l = vec2((uv.x - uLook.x) * aspect, uv.y - uLook.y) / max(uLook.z, .001);
  c *= 1. + uLook.w * exp(-dot(l, l) * 1.8) * vec3(1., .9, .72);
  float s = uShade.x < .5 ? smoothstep(uShade.y, uShade.z, p.x) : smoothstep(uShade.y, uShade.z, p.y);
  c = mix(c, c * .13 + vec3(.016, .011, .007), s * uShade.w);
  c = c * uDim + (hash(gl_FragCoord.xy) - .5) / 200.;
  o = vec4(c, uAlpha);
}`;

/** The sheet's canvases: what is on it already, what is being written, and the caret and what is marked. */
export interface Papers { ink: HTMLCanvasElement; fresh?: HTMLCanvasElement | null; marks?: HTMLCanvasElement | null; changed: { ink: boolean; fresh: boolean; marks: boolean } }

interface Slot { id: string; p: Picture; layout: Layout; to: Layout; since: number; alpha: number }
/** A place the light is a little stronger on: as parts of the picture, and `reach` in heights of it. */
export interface Look { x: number; y: number; reach: number; gain: number }
const UNIFORMS = ["uPic", "uInk", "uNew", "uMarks", "uBox", "uFade", "uShade", "uWin", "uPx", "uFar", "uAlpha", "uDim", "uSheetOn", "uSeed", "uFlame", "uSway", "uGlow", "uSheet", "uLate", "uHour", "uLook", "uGlass", "uWick", "uSoft"] as const;
const soft = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export class Stage {
  private readonly gl: WebGL2RenderingContext;
  private readonly u = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  private readonly pictures = new Map<string, Promise<WebGLTexture>>();
  private readonly ready = new Map<string, WebGLTexture>();
  private readonly paper: Record<"ink" | "fresh" | "marks", WebGLTexture>;
  private now: Slot | null = null;
  private next: Slot | null = null;
  private way = { dark: false, seconds: 0, t: 0 };
  private arrived: (() => void) | null = null;
  private readonly candle = new Walk(11);
  private readonly fire = new Walk(29);
  private readonly lean = new Walk(47);
  private readonly lean2 = new Walk(83);
  papers: Papers | null = null;
  /** 1 as it is; less, and the whole picture is darker. */
  dim = 1;
  private dimmed = 1;
  /** He will not wait: whatever is on its way comes at once, until this is put back. */
  hurried = false;
  /** What the hour is to be, and what it is. */
  hour: Hour = NOON;
  private hourNow: Hour = NOON;
  /** What is lit up, because he points at it or is writing there; and how far that light has come. */
  look: Look | null = null;
  private looked: Look = { x: 0.5, y: 0.5, reach: 0.1, gain: 0 };
  /** 1 out of focus, 0 as it is: a picture may come up so. */
  soft = 0;
  /** How much the ink shows: brought up when a sheet is changed for another. */
  inkShown = 1;

  constructor(private readonly el: HTMLCanvasElement, private readonly calm: boolean, private readonly quick: boolean) {
    const gl = (this.gl = el.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })!);
    if (!gl) throw new Error("This page needs WebGL 2.");
    const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader"); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of UNIFORMS) this.u[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(this.u.uPic, 0); gl.uniform1i(this.u.uInk, 1); gl.uniform1i(this.u.uNew, 2); gl.uniform1i(this.u.uMarks, 3); gl.uniform1i(this.u.uLate, 4);
    gl.uniform4f(this.u.uGlass, WINDOW[0]![0], 0, WINDOW[2]![0], WINDOW[2]![1]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const none = () => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); this.filter(gl.CLAMP_TO_EDGE); return t; };
    this.paper = { ink: none(), fresh: none(), marks: none() };
  }

  private filter(wrap: number): void {
    const gl = this.gl;
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  }

  /** A picture fetched and kept, so that it is there when it is wanted. */
  fetch(id: string): Promise<WebGLTexture> {
    let p = this.pictures.get(id);
    if (!p) this.pictures.set(id, (p = (async () => {
      const r = await fetch(`./pictures/${id}.webp`);
      if (!r.ok) throw new Error(`no picture ${id}`);
      const im = await createImageBitmap(await r.blob()), gl = this.gl, t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
      this.filter(gl.MIRRORED_REPEAT); im.close();
      this.ready.set(id, t);
      return t;
    })()));
    return p;
  }

  /** Whether anything but the drift and the candle is going on. */
  get moving(): boolean { return !!this.next || !!this.now && this.now.layout !== this.now.to || Math.abs(this.dim - this.dimmed) > 0.005 || this.soft > 0 || Math.abs((this.look?.gain ?? 0) - this.looked.gain) > 0.01; }

  get id(): string { return (this.next ?? this.now)?.id ?? ""; }

  /** Goes to a picture; done when it has come up far enough to be read by. `hidden` is called when the old one has gone. */
  async show(id: string, layout: Layout, hidden?: () => void): Promise<void> {
    if (id === this.id) { hidden?.(); return; }
    const { late } = PICTURES[id]!;
    await Promise.all([this.fetch(id), late ? this.fetch(late).catch(() => null) : null]);
    if (this.next) { this.now = this.next; this.now.alpha = 1; this.next = null; }
    const way = wayTo(this.now?.id ?? "", id), same = !way.dark && !!this.now;
    this.next = { id, p: PICTURES[id]!, layout: same ? this.now!.layout : layout, to: layout, since: same ? this.now!.since : 0, alpha: 0 };
    this.way = { dark: way.dark, seconds: this.quick ? 0.01 : this.calm ? 0.5 : way.seconds, t: 0 };
    this.hidden = hidden ?? null;
    if (!way.dark) { this.hidden?.(); this.hidden = null; return; }
    await new Promise<void>((r) => (this.arrived = r));
  }
  private hidden: (() => void) | null = null;

  /** Lays what is shown again, at once or by easing to it. */
  lay(of: (id: string) => Layout, at = true): void { for (const s of [this.now, this.next]) if (s) { s.to = of(s.id); if (at || this.quick || this.calm) s.layout = s.to; } }
  /** The picture gives way to the words, or comes forward again, as slowly as a man leans back. */
  private ease(s: Slot, dt: number): void {
    const a = s.layout, b = s.to;
    if (a === b) return;
    const k = 1 - Math.exp(-dt * 2), go = (x: number, y: number) => x + (y - x) * k, box = (m: Box, n: Box): Box => ({ x: go(m.x, n.x), y: go(m.y, n.y), w: go(m.w, n.w), h: go(m.h, n.h) });
    s.layout = Math.abs(a.pic.w - b.pic.w) + Math.abs(a.pic.y - b.pic.y) < 0.2 ? b : { ...b, pic: box(a.pic, b.pic), words: box(a.words, b.words) };
  }
  /** Where the picture is just now. */
  box(): Box | null { const s = this.next ?? this.now; return s && this.where(s); }
  private where(s: Slot): Box { return this.calm ? s.layout.pic : drift(s.layout, s.p, s.since); }

  draw(dt: number): void {
    const { gl } = this, w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio || 1, 2560 / w, 1.5), pw = Math.round(w * Math.max(k, 1)), ph = Math.round(h * Math.max(k, 1));
    if (this.el.width !== pw || this.el.height !== ph) { this.el.width = pw; this.el.height = ph; }
    this.papersIn();
    const { way } = this;
    if (this.next) {
      // What is left of the way is gone over in the time a blink takes, and not cut.
      way.t += this.hurried ? Math.max(dt, (dt * way.seconds) / 0.7) : dt;
      const t = way.t / way.seconds;
      if (way.dark) {
        if (this.now) this.now.alpha = 1 - soft(t / 0.42);
        if (t >= 0.42 && this.hidden) { this.hidden(); this.hidden = null; }
        this.next.alpha = soft((t - 0.45) / 0.55);
        if (t > 0.8 && this.arrived) { this.arrived(); this.arrived = null; }
      } else this.next.alpha = soft(t);
      if (t >= 1) { this.now = this.next; this.now.alpha = 1; this.next = null; this.arrived?.(); this.arrived = null; }
    }
    this.dimmed += (this.dim - this.dimmed) * (this.quick ? 1 : 1 - Math.exp(-dt * (this.hurried ? 7 : 2.2)));
    this.hourNow = this.quick ? this.hour : on(this.hourNow, this.hour, this.calm ? dt * 4 : dt);
    if (this.next ? this.next.alpha > 0.6 : true) this.soft = this.quick || this.calm ? 0 : Math.max(0, this.soft - dt / (this.hurried ? 0.5 : 1.9));
    const l = this.look, near = 1 - Math.exp(-dt * 7), was = this.looked;
    // The light comes up where it is wanted, and goes down where it was.
    if (l && (was.gain < 0.02 || Math.hypot(l.x - was.x, l.y - was.y) < 0.12)) this.looked = { x: was.gain < 0.02 ? l.x : was.x + (l.x - was.x) * near, y: was.gain < 0.02 ? l.y : was.y + (l.y - was.y) * near, reach: l.reach, gain: was.gain + (l.gain - was.gain) * near };
    else this.looked = { ...was, gain: was.gain * (1 - near) };
    const light = this.calm ? { candle: 0, fire: 0, a: 0, b: 0 } : { candle: this.candle.step(dt), fire: this.fire.step(dt), a: this.lean.step(dt), b: this.lean2.step(dt) };
    gl.viewport(0, 0, pw, ph); gl.clearColor(0.015, 0.01, 0.007, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(this.u.uWin, w, h); gl.uniform2f(this.u.uPx, pw, ph); gl.uniform1f(this.u.uDim, this.dimmed); gl.uniform1f(this.u.uSeed, Math.random());
    for (const s of [this.now, this.next]) {
      if (!s) continue;
      s.since += dt; this.ease(s, dt);
      if (s.alpha > 0.001) this.put(s, w, h, light);
    }
  }

  private put(s: Slot, w: number, h: number, light: { candle: number; fire: number; a: number; b: number }): void {
    const { gl, u } = this, b = this.where(s), { p, layout: l } = s;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ready.get(s.id)!);
    gl.uniform4f(u.uBox, b.x, b.y, b.w, b.h); gl.uniform4f(u.uFade, l.fade.l, l.fade.t, l.fade.r, l.fade.b); gl.uniform1f(u.uAlpha, s.alpha); gl.uniform1f(u.uFar, l.beside && p.words === "below" ? 0.9 : 3.8);
    const f = l.font;
    if (l.beside && p.words === "below") gl.uniform4f(u.uShade, 0, l.pic.x + (p.keep.r - 0.1) * l.pic.w, l.words.x + 3 * f, 0.72); else if (l.beside) gl.uniform4f(u.uShade, 0, l.pic.x + p.keep.r * l.pic.w, l.words.x + f, 0.93); else gl.uniform4f(u.uShade, 1, l.words.y - 2.6 * f, l.words.y + 0.9 * f, b.y + p.keep.b * b.h > l.words.y + 3 * f ? 0.99 : 0.95);
    const flames = new Float32Array(8), sway = new Float32Array(4), glows = new Float32Array(12);
    const late = p.late && this.ready.has(p.late) ? p.late : "", hour = this.hourNow, evening = late ? PICTURES[late]! : p, lit = late ? hour.candle : 1;
    const wick = evening.flames?.[0];
    gl.uniform4f(u.uHour, hour.sky, hour.candle, hour.lamps, late ? 1 : 0); gl.uniform4f(u.uWick, wick?.x ?? 0, wick?.y ?? 0, wick?.tall ?? 0, 0);
    if (late) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.ready.get(late)!); }
    gl.uniform4f(u.uLook, this.looked.x, this.looked.y, this.looked.reach, this.looked.gain); gl.uniform1f(u.uSoft, soft(this.soft) * 5);
    if (lit > 0.3) (evening.flames ?? []).slice(0, 2).forEach((x, i) => { flames.set([x.x, x.y, x.tall, x.wide], i * 4); sway.set(i ? [light.b * 0.5, light.fire * 0.05] : [light.a * 0.95, light.candle * 0.1], i * 2); });
    (evening.glows ?? []).slice(0, 3).forEach((g, i) => glows.set([g.x, g.y, g.reach, g.gain * light[g.by] * (g.by === "candle" ? lit : 1)], i * 4));
    gl.uniform4fv(u.uFlame, flames); gl.uniform2fv(u.uSway, sway); gl.uniform4fv(u.uGlow, glows);
    const quad = p.sheet ?? p.slip?.at, on = quad && this.papers ? this.inkShown : 0;
    gl.uniform1f(u.uSheetOn, on);
    if (on) gl.uniformMatrix3fv(u.uSheet, true, quadToUnit(quad!));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private papersIn(): void {
    const p = this.papers, { gl } = this;
    (["ink", "fresh", "marks"] as const).forEach((k, i) => {
      gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, this.paper[k]);
      if (!p?.changed[k]) return;
      p.changed[k] = false;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (p[k]) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p[k]!); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
    });
  }
}
