/**
 * The evening after the first command, in a room (docs/design/scenes-in-pictures.md). The server holds the evening; this
 * page draws what it is told and sends back what a player could type.
 */
import * as THREE from "three";
import admiralFont from "../fonts/Society.json";
import captainFont from "../fonts/HersheyScript.json";
import surgeonFont from "../fonts/Invite.json";
import type { EveningFrame } from "../../../src/exercise/evening.ts";
import { Film } from "./film.ts";
import { HANDS, layOut, type Part } from "./hands.ts";
import { Ink } from "./ink.ts";
import { Flame, Lantern, Sea } from "./living.ts";
import { type StrokeFont } from "./pen.ts";
import { lamps, LIGHTS, Plate, type Light } from "./plate.ts";
import { CabinSound } from "./sound.ts";
import { trial } from "./trial.ts";
import { ease, fitted, flicker, held, pictureOf, plumb, roll } from "./view.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const query = new URLSearchParams(location.search), day = query.has("trial") ? "costly" : query.get("day") ?? "costly";
/** `?still` holds the clock for pictures, and `?quick` hurries the pen and the moves. */
const quick = query.has("quick");
document.body.classList.toggle("quick", quick);

// ---------------------------------------------------------------- the evening, from the server

let id = "", frame!: EveningFrame, plain: string[] = [];
async function ask(path: string, line = ""): Promise<void> {
  const r = await fetch(path, { method: "POST", body: line });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  ({ id, frame, text: plain } = (await r.json()) as { id: string; frame: EveningFrame; text: string[] });
  $("plain").querySelector("pre")!.textContent = plain.join("\n");
}

// ---------------------------------------------------------------- the picture

const renderer = new THREE.WebGLRenderer({ canvas: $("room") as unknown as HTMLCanvasElement, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: query.has("still") });
renderer.autoClear = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const film = new Film(renderer), camera = new THREE.PerspectiveCamera(50, 1, 0.02, 60), sound = new CabinSound(), sea = new Sea();
camera.up.set(0, 0, 1);
const outside = new THREE.Scene(), living = new THREE.Scene();
outside.add(sea.mesh);

/** `?trial=letter`: writing on the sheet by keyboard, alone (trial.ts). */
let desk: ReturnType<typeof trial> | null = null;

type View = "wide" | "paper" | "hole" | "fold" | "wax" | "sealed" | "cover";
const SEALING: View[] = ["fold", "wax", "sealed", "cover"];
const plates = new Map<string, Plate>();
let lantern: Lantern | null = null, candle: Flame | null = null;
const letterInk = new Ink(2048, 1.6), listInk = new Ink(1024, 205 / 165), coverInk = new Ink(1400, 81 / 124);

const nameOf = (v: View) => pictureOf(v, frame.room);
async function load(name: string): Promise<Plate> {
  const p = plates.get(name) ?? (await Plate.load(`plates/${name}`, name.includes("-hole-") ? 0.44 : null));
  if (!plates.has(name)) {
    plates.set(name, p);
    p.sheet("letter", letterInk.texture);
    if (name.includes("-paper-")) desk?.lay(p);
    p.sheet("list", listInk.texture);
    p.sheet("cover", coverInk.texture);
    // Shown once out of sight, so that the first look at it does not wait for the card.
    for (const o of p.scene.children) { const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms; for (const x of Object.values(u)) if (x.value instanceof THREE.Texture) renderer.initTexture(x.value); }
  }
  return p;
}

// ---------------------------------------------------------------- where he looks

let from: Plate | null = null, now!: Plate, view: View = "wide", moved = 1, moveFor = 2.4;
const point = { x: 0, y: 0 }, gaze = { yaw: 0, pitch: 10, fov: 54 }, lean = new THREE.Vector3();
const pose = { at: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 }, start = { at: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 };
let restPitch = 24;

async function goTo(v: View, seconds = 2.4): Promise<void> {
  const p = await load(nameOf(v));
  if (p === now) return;
  over = null; $("label").style.opacity = "0";
  from = now ?? null;
  start.at.copy(pose.at); start.q.copy(pose.q); start.fov = pose.fov;
  now = p; view = v; moved = from ? 0 : 1; moveFor = quick ? 0.05 : seconds;
}

const m4 = new THREE.Matrix4(), tmp = new THREE.Vector3(), turn = new THREE.Quaternion(), euler = new THREE.Euler(), bend = { x: 0, y: 0 };
/** Where the view now held would put his eye, with his head turned as the pointer asks. */
function wanted(dt: number, out: typeof pose): void {
  const aspect = innerWidth / innerHeight, c = now.layout.camera, k = 1 - Math.exp(-dt * 3.2);
  if (c.pano) {
    const fov = fitted(54, 84, aspect), g = held({ yaw: point.x * 46, pitch: restPitch - point.y * 26, fov }, aspect, c.pano);
    gaze.yaw += (g.yaw - gaze.yaw) * k; gaze.pitch += (g.pitch - gaze.pitch) * (restPitch > 0 ? k : k * 0.45); gaze.fov = fov;
    lean.lerp(tmp.set(point.x * 0.022, 0, -point.y * 0.012), k);
    const y = THREE.MathUtils.degToRad(gaze.yaw), p = THREE.MathUtils.degToRad(gaze.pitch);
    out.at.copy(now.eye).add(lean);
    tmp.set(Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)).add(out.at);
    out.q.setFromRotationMatrix(m4.lookAt(out.at, tmp, camera.up));
    out.fov = fov;
  } else {
    // Bent over the table: nearer than the picture was taken, the sheet a little to the left to leave room for the words,
    // and the eye going down the page with the pen, or with the pointer once there is only reading to be done.
    const deg = 180 / Math.PI, up = now.fov / 2, across = Math.atan(c.sensor / 2 / c.lens) * deg, near = view === "hole" ? 0.95 : SEALING.includes(view) ? 0.60 : 0.72;
    out.fov = fitted(2 * Math.atan(Math.tan(up / deg) * near) * deg, 2 * Math.atan(Math.tan(across / deg) * near) * deg, aspect);
    const v = out.fov / 2, h = Math.atan(Math.tan(v / deg) * aspect) * deg, roomUp = Math.max(0, up - v - 0.3), roomAcross = Math.max(0, across - h - 0.3);
    let down = 0;
    if (view === "paper") {
      const from = -roomUp * 1.0, line = Math.min(1, letterInk.at.y / 1.35);
      // Written on by keyboard, the eye keeps to the caret's line.
      if (desk) down = (2 * Math.min(1, desk.editing.caretY / 1.35) - 1 + point.y * 0.15) * roomUp;
      else down = letterInk.done && !waiting ? (frame.answer ? point.y : 2 * line - 1 + point.y * 0.8) * roomUp : from + 2 * roomUp * Math.max(0, line * 1.25 - 0.25);
    }
    down = Math.max(-roomUp, Math.min(roomUp, down));
    bend.y += (down - bend.y) * (1 - Math.exp(-dt * 1.6));
    const aside = view === "hole" ? 0 : Math.min(roomAcross, (aspect > 1.2 ? 0.34 : 0) * h);
    bend.x += (aside - bend.x) * k;
    const s = view === "hole" ? 0.05 : 0.006;
    lean.lerp(tmp.set(point.x * s, -point.y * s * 0.5, 0), k);
    m4.set(...(c.matrix.flat() as Parameters<THREE.Matrix4["set"]>));
    out.q.setFromRotationMatrix(m4);
    out.at.copy(now.eye).add(tmp.copy(lean).applyQuaternion(out.q));
    out.q.multiply(turn.setFromEuler(euler.set(-bend.y / deg, -bend.x / deg, 0, "YXZ")));
  }
}

// ---------------------------------------------------------------- the lamps

const TINT: Record<Light, [number, number, number, number]> = {
  candle: [1, 0.525, 0.21, 6.0], lantern0: [0, 0, 0, 0], lantern1: [1, 0.57, 0.26, 15], lantern2: [0, 0, 0, 0],
  stove: [1, 0.36, 0.10, 0.42], sky: [0.74, 0.82, 0.86, 1.0], hole: [0.80, 0.85, 0.86, 0.9],
  coals: [1, 0.36, 0.10, 0.42],
};
/** The light left in the sky as the letter is written: it is going, and then it has gone. */
const DUSK: Record<string, number> = { below: 1, about: 0.85, how: 0.7, whom: 0.55, fault: 0.42, ask: 0.3, seal: 0.2 };
let dusk = 1, noon = 5.2;

function light(t: number, dt: number): void {
  const byDay = frame.room.day;
  dusk += ((byDay ? 1 : DUSK[frame.beat] ?? 0.2) - dusk) * (1 - Math.exp(-dt * 0.5));
  // White paper under a skylight: the eye closes down to it as he bends over.
  noon += ((view === "paper" ? 3.7 : 5.2) - noon) * (1 - Math.exp(-dt * 1.4));
  const fire = 0.93 + 0.05 * Math.sin(t * 1.3) + 0.04 * Math.sin(t * 2.9 + 1);
  const k: Record<Light, number> = {
    candle: byDay ? 0 : flicker(t), lantern0: 0, lantern1: byDay ? 0 : flicker(t * 0.8, 4.2), lantern2: 0,
    // The clean room was pictured with its stove lit; on a day of heavy loss nobody has lit it.
    stove: frame.room.stove ? fire : 0, coals: frame.room.stove ? fire : 0, sky: byDay ? noon : dusk, hole: dusk,
  };
  LIGHTS.forEach((g, i) => { const [r, gr, b, p] = byDay && g === "sky" ? [1, 0.965, 0.91, 1] : TINT[g]; lamps.uTint.value[i]!.set(r, gr, b).multiplyScalar(p * k[g]); });
  const a = byDay ? 0 : plumb(t);
  lamps.uSwing.value = Math.max(-1, Math.min(1, a / 0.075));
  sea.u.uTime.value = t; sea.u.uTilt.value.set(roll(t), 0.02 * Math.sin(t * 0.77 + 1)); sea.u.uLight.value.set(0.80, 0.86, 0.87).multiplyScalar(0.115 * dusk * (frame.room.hole && !byDay ? 1 : 0));
  if (candle) { candle.u.uTime.value = t; candle.u.uLean.value = -roll(t) * 5; candle.u.uTall.value = 0.93 + (k.candle - 1) * 1.6; candle.u.uPower.value = byDay ? 0 : 5.5 * k.candle; }
  if (lantern) { lantern.swing(-a, byDay ? 0 : 1); lantern.flame.u.uTime.value = t + 40; lantern.flame.u.uPower.value = byDay ? 0 : 6 * k.lantern1; }
}

// ---------------------------------------------------------------- the writing

let writing: "captain" | "admiral" = "captain", hurry = 1;
function put(parts: Part[], who: typeof writing, live: boolean): void {
  const hand = HANDS[who], l = layOut((who === "captain" ? captainFont : admiralFont) as unknown as StrokeFont, hand, parts, who === "captain" ? 3 : 8, who === "captain" ? 0.085 : 0.12);
  if (writing !== who || !parts.length) letterInk.clear();
  writing = who; hurry = 1;
  letterInk.set(l);
  if (!live) letterInk.finish(hand);
}
function cover(): void {
  const h = { ...HANDS.captain, size: 0.078, leading: 1.45, left: 0.12, right: 0.95, speed: 9 }, f = captainFont as unknown as StrokeFont;
  coverInk.clear();
  const l = layOut(f, h, (frame.cover ?? []).map((words, i) => ({ kind: i === 2 ? "sign" as const : "salute" as const, words })), 11, 0.16);
  coverInk.set(l);
}
function list(): void {
  listInk.clear();
  const h = HANDS.surgeon, parts: Part[] = frame.list.map((words, i) => ({ kind: i < 2 ? "close" as const : i === frame.list.length - 1 ? "sign" as const : "salute" as const, words }));
  listInk.set(layOut(surgeonFont as unknown as StrokeFont, { ...h, size: 0.056 }, parts, 5, 0.12));
  listInk.finish(h);
}

// ---------------------------------------------------------------- the words

const picks = new Set<number>();
let busy = false;
function button(words: string, act: () => void, number?: number): HTMLButtonElement {
  const b = document.createElement("button");
  if (number) { const n = document.createElement("b"); n.textContent = `${number}.`; b.append(n); }
  b.append(words);
  b.onclick = act;
  return b;
}
function onward(words: string | null, act: () => void = () => void say("")): void {
  const b = $<HTMLButtonElement>("on");
  b.hidden = words === null; b.textContent = words ?? ""; b.onclick = act;
}
function lines(...ps: string[]): void { $("lines").replaceChildren(...ps.filter(Boolean).map((s) => { const p = document.createElement("p"); p.textContent = s; return p; })); }

/** The choices, once the pen has stopped; nothing is asked while he is writing. */
function offer(): void {
  picks.clear();
  $("question").textContent = frame.question ?? "";
  const most = frame.pick ?? 1, last = frame.choices?.length ?? 0;
  const bs = (frame.choices ?? []).map((c, i) => button(c, () => choose(i + 1), i + 1));
  $("choices").replaceChildren(...bs);
  if (frame.steps) { sealing(0); return; }
  onward(frame.choices ? null : AFTER[frame.beat] ?? null);
  function choose(n: number): void {
    if (most === 1 || n === last) { void say(String(n)); return; }
    if (picks.has(n)) picks.delete(n); else if (picks.size < most) picks.add(n);
    bs.forEach((b, i) => b.setAttribute("aria-pressed", String(picks.has(i + 1))));
    onward(picks.size ? (picks.size === 1 ? "Name this one" : "Name these two") : null, () => void say([...picks].sort().join(" ")));
  }
  chooseNumber = (n) => { if (n >= 1 && n <= last) choose(n); };
}
let chooseNumber: (n: number) => void = () => {};
const AFTER: Partial<Record<EveningFrame["beat"], string>> = { below: "Sit down", about: "Take up the pen", answer: "Put it away with your papers" };

/** The sealing: each thing he does brings on the next picture, through a short dark. */
function sealing(k: number): void {
  const step = frame.steps?.[k];
  if (!step) { lines(""); onward("Send it", () => void say("")); return; }
  onward(step.act, () => {
    onward(null);
    void (async () => {
      const next = SEALING[k]!;
      if (next === "fold") sound.rustle(0.10, 2300, 0.7); else if (next === "wax") sound.rustle(0.03, 5200, 1.6); else if (next === "cover") sound.rustle(0.07, 2000, 0.4);
      await load(nameOf(next));
      await dark(1, 0.28);
      if (next === "sealed") sound.knock(150, 0.16, 0.12);
      if (next === "cover") cover();
      from = null; now = undefined as unknown as Plate;
      await goTo(next);
      lines(step.words);
      await dark(0, 0.45);
      if (next !== "cover") await pause(0.7);
      if (next !== "cover") sealing(k + 1); else directing = true;
    })();
  });
}
let directing = false;

let waiting = false;
async function say(line: string): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    const was = frame.beat;
    await ask(`evening/say?id=${id}`, line);
    if (frame.beat !== was) await show(was);
  } finally { busy = false; }
}

/** The page brought to where the evening is. */
async function show(was: EveningFrame["beat"] | null): Promise<void> {
  $("place").textContent = frame.beat === "below" || (frame.beat === "answer" && was !== "answer") ? frame.place : "";
  lines(...frame.lines);
  $("question").textContent = ""; $("choices").replaceChildren(); onward(null); chooseNumber = () => {};
  const atPaper = ["how", "whom", "fault", "ask", "seal", "answer", "done"].includes(frame.beat);
  if (frame.beat === "answer") {
    await dark(1, 1.2);
    from = null; now = undefined as unknown as Plate;
    put([], "admiral", false);
    await goTo("wide"); restPitch = -13; gaze.pitch = -6;
    put(frame.answer as Part[], "admiral", false);
    sound.place({ day: true, pumps: false });
    await dark(0, 1.6);
    await pause(2.6);
    await goTo("paper", 2.8);
  } else if (atPaper && frame.beat !== "done") {
    put(frame.sheet as Part[], "captain", true);
    await goTo("paper", 2.8);
  } else if (frame.beat === "about") restPitch = -15;
  document.body.classList.toggle("writing", atPaper);
  if (frame.note) lines(...frame.lines, frame.note);
  if (frame.beat === "done") { await goTo("wide", 3); document.body.classList.remove("writing"); onward("Another evening", () => { location.search = `?day=${frame.room.hole ? "clean" : "costly"}`; }); return; }
  waiting = true;
}

const pause = (s: number) => new Promise<void>((r) => setTimeout(r, quick ? 20 : s * 1000));
async function dark(to: number, seconds: number): Promise<void> {
  const a = film.u.uDark.value, t0 = performance.now(), ms = quick ? 30 : seconds * 1000;
  for (;;) { const k = Math.min(1, (performance.now() - t0) / ms); film.u.uDark.value = a + (to - a) * k; if (k >= 1) return; await new Promise((r) => requestAnimationFrame(r)); }
}

// ---------------------------------------------------------------- things in the room

const caster = new THREE.Raycaster(), ALIAS: Record<string, string> = { hole: "hole", stove: "stove" };
let over: string | null = null;
function thingAt(x: number, y: number): string | null {
  if (view !== "wide" || moved < 1 || frame.beat !== "about") return null;
  caster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
  const way = caster.ray.direction, hit = now.at(way);
  if (hit && frame.things.some((t) => t.id === hit)) return hit;
  for (const k of Object.keys(ALIAS)) {
    const p = now.layout.places[k];
    if (p && frame.things.some((t) => t.id === k) && way.angleTo(tmp.set(...p).sub(camera.position)) < (k === "hole" ? 0.10 : 0.16)) return k;
  }
  return null;
}
async function look(id: string): Promise<void> {
  const t = frame.things.find((x) => x.id === id);
  if (!t) return;
  lines(t.words);
  $("label").style.opacity = "0";
  if (id !== "hole") return;
  onward("Go back to the table", () => { void goTo("wide", 2.2).then(() => { lines(...frame.lines); onward(AFTER.about!); }); });
  await goTo("hole", 2.8);
}

/** Where on the letter the pointer is, in widths of it; `far` if it need not be on the sheet at all. */
function onSheet(e: PointerEvent, far = false): { x: number; y: number } | null {
  if (!desk || view !== "paper" || moved < 1) return null;
  const sheet = now.scene.children.find((o) => o.renderOrder === 2);
  if (!sheet) return null;
  caster.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  const uv = caster.intersectObject(sheet)[0]?.uv;
  return uv ? { x: uv.x, y: uv.y * letterInk.ratio } : far ? { x: e.clientX < innerWidth * 0.35 ? 0 : 1, y: desk.editing.caretY } : null;
}
renderer.domElement.addEventListener("pointerdown", (e) => {
  const at = onSheet(e);
  if (!at || e.button !== 0 || !desk!.editing.active) return;
  e.preventDefault();
  desk!.editing.press(at.x, at.y, e.timeStamp - pressed.t < 400 && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 5 ? ++pressed.n : (pressed.n = 1), e.shiftKey);
  Object.assign(pressed, { t: e.timeStamp, x: e.clientX, y: e.clientY });
  renderer.domElement.setPointerCapture(e.pointerId);
});
const pressed = { t: 0, x: 0, y: 0, n: 0 };
// The field keeps the keys when the paper is pressed.
renderer.domElement.addEventListener("mousedown", (e) => { if (desk) e.preventDefault(); });
addEventListener("pointerup", () => desk?.editing.release());

addEventListener("pointermove", (e) => {
  if (desk && e.buttons & 1) { const at = onSheet(e, true); if (at) desk.editing.drag(at.x, at.y); }
  point.x = (e.clientX / innerWidth) * 2 - 1; point.y = (e.clientY / innerHeight) * 2 - 1;
  over = frame && now ? thingAt(e.clientX, e.clientY) : null;
  const l = $("label");
  l.style.opacity = over ? "1" : "0"; l.style.left = `${e.clientX}px`; l.style.top = `${e.clientY}px`;
  if (over) l.textContent = frame.things.find((t) => t.id === over)!.name;
  renderer.domElement.style.cursor = over ? "pointer" : desk?.editing.active && onSheet(e) ? "text" : "";
});
renderer.domElement.addEventListener("click", (e) => { const t = thingAt(e.clientX, e.clientY); if (t) void look(t); else if (!letterInk.done) hurry = 14; });
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLTextAreaElement) return;
  // A choice may put him to writing, and the figure pressed is not the first thing he writes.
  if (/^[1-9]$/.test(e.key)) { e.preventDefault(); chooseNumber(Number(e.key)); }
  else if (e.key === "m") $("mute").click();
  else if (e.key === "t") $("read").click();
  else if (e.key === "Enter" && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); if (!letterInk.done) hurry = 14; else if (!$("on").hidden) $("on").click(); else if (!$("card").classList.contains("gone")) $("begin").click(); }
});
$("mute").onclick = () => { sound.mute(!sound.muted); $("mute").textContent = sound.muted ? "Sound off" : "Sound on"; $("mute").setAttribute("aria-pressed", String(sound.muted)); };
$("read").onclick = () => { const p = $("plain"); p.hidden = !p.hidden; $("read").textContent = p.hidden ? "Words" : "Picture"; $("read").setAttribute("aria-pressed", String(!p.hidden)); };

// ---------------------------------------------------------------- the clock

function resize(): void {
  const r = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false);
  film.size(Math.round(innerWidth * r), Math.round(innerHeight * r));
  camera.aspect = innerWidth / innerHeight;
}
addEventListener("resize", resize);

const want = { at: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 };
let last = 0, clock = 12;
export function draw(dt: number): void {
  clock += dt;
  const t = clock;
  if (!now) return;
  wanted(dt, want);
  if (moved < 1) {
    moved = Math.min(1, moved + dt / moveFor);
    const k = ease(moved);
    pose.at.lerpVectors(start.at, want.at, k); pose.q.slerpQuaternions(start.q, want.q, k); pose.fov = start.fov + (want.fov - start.fov) * k;
  } else { pose.at.copy(want.at); pose.q.copy(want.q); pose.fov = want.fov; from = null; }
  camera.position.copy(pose.at); camera.quaternion.copy(pose.q); camera.fov = pose.fov;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  light(t, dt);
  // The pen, once he has bent over the paper.
  if (moved > 0.9 && view === "paper") {
    const nib = letterInk.write(dt * hurry * (quick ? 60 : 1), HANDS[writing]);
    sound.nib(!!nib?.down && hurry < 5);
    if (desk) sound.nib(desk.editing.tick(dt * (quick ? 60 : 1)));
  } else if (!directing) sound.nib(false);
  if (directing && view === "cover") {
    const nib = coverInk.write(dt * (quick ? 60 : 1), HANDS.captain);
    sound.nib(!!nib?.down);
    if (coverInk.done) { directing = false; sealing(SEALING.length); }
  }
  if (waiting && moved >= 1 && letterInk.done) { waiting = false; offer(); }

  sea.u.uEye.value.copy(camera.position);
  const out = now.layout.places.hole;
// The way out to it is the outer hole, in her stern, a bread-room's length behind the one in the bulkhead.
  if (out) { tmp.set(out[0] + 0.02, out[1] + 2.1, out[2] + 0.05).sub(camera.position).normalize(); sea.u.uWay.value.set(tmp.x, tmp.y, tmp.z, 0.14); }
  sea.u.uInvPV.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
  film.u.uTime.value = t;
  film.begin();
  renderer.render(outside, camera);
  // The view he is leaving and the view he is coming to. The room lies under all the way; the near picture melts in over it as
  // he comes to it, and out of it as he goes, for it does not fill the eye until he is there.
  const show = (p: Plate, fade: number, melt = 0) => { p.fade.value = fade; p.melt.value = melt; if (fade > 0) { renderer.clearDepth(); renderer.render(p.scene, camera); } };
  const isWide = (p: Plate) => p.layout.camera.pano !== undefined;
  if (from && isWide(from) !== isWide(now)) {
    const going = isWide(from), m = going ? moved : 1 - moved, room = going ? from : now, near = going ? now : from;
    show(room, 1 - ease((m - 0.86) / 0.14));
    show(near, ease((m - 0.40) / 0.34), 1 - ease((m - 0.80) / 0.20));
  } else {
    const f = from ? ease((moved - 0.38) / 0.34) : 1;
    if (from && f < 1) show(from, 1);
    show(now, f);
  }
  if (view === "wide" || moved < 0.6) renderer.render(living, camera);
  film.end();
}
function tick(ms: number): void { const dt = Math.min(0.05, (ms - last) / 1000); last = ms; draw(dt); if (!query.has("still")) requestAnimationFrame(tick); }

// ---------------------------------------------------------------- beginning

/** The letter written whole but for the one matter, and he bent over it. */
async function beginTrial(): Promise<void> {
  for (const l of ["", "", "1", "1 3"]) await ask(`evening/say?id=${id}`, l);
  const at = frame.sheet.length;
  for (const l of ["1", "2"]) await ask(`evening/say?id=${id}`, l);
  desk = trial({ font: captainFont as unknown as StrokeFont, hand: HANDS.captain, ratio: letterInk.ratio, sheet: frame.sheet as Part[], at, $, button, lines, onward, put: (ps) => put(ps, "captain", false) });
  chooseNumber = desk.choose;
  list();
  await goTo("paper");
  document.body.classList.add("writing");
  film.u.uDark.value = 1;
  requestAnimationFrame(tick);
  const b = $<HTMLButtonElement>("begin");
  $("cardline").textContent = "The letter, by keyboard: a trial";
  b.disabled = false; b.textContent = "Sit down to it"; b.focus();
  b.onclick = () => { sound.start(); sound.place({ day: false, pumps: false }); $("card").classList.add("gone"); b.blur(); void dark(0, 1.6); desk!.begin(); };
}

/** Where on the window a place in the text is, for the trial's own checks. */
function placeOf(o: number): { x: number; y: number } {
  const s = desk!.editing.spot(o), g = now.layout.papers.letter!, i = Math.round(s.x * g.nx), j = Math.round((1 - (s.y - 0.008) / letterInk.ratio) * g.ny);
  const at = (i: number, j: number) => new THREE.Vector3(...g.points[j * (g.nx + 1) + i]!);
  const v = at(i, j).addScaledVector(at(i + 1, j).sub(at(i, j)), s.x * g.nx - i).addScaledVector(at(i, j + 1).sub(at(i, j)), (1 - (s.y - 0.008) / letterInk.ratio) * g.ny - j).project(camera);
  return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
}

async function begin(): Promise<void> {
  resize();
  await ask(`evening/new?day=${day}`);
  if (query.get("trial") === "letter") return beginTrial();
  const wide = await load(nameOf("wide"));
  lantern = await Lantern.load("plates/lantern").catch(() => null);
  if (lantern) living.add(lantern.group);
  if (wide.layout.places.flame) { candle = new Flame(new THREE.Vector3(...wide.layout.places.flame).add(new THREE.Vector3(0, 0, -0.0065))); living.add(candle.mesh); }
  list();
  await goTo("wide");
  film.u.uDark.value = 1;
  requestAnimationFrame(tick);
  const b = $<HTMLButtonElement>("begin");
  b.disabled = false; b.textContent = "Go below"; b.focus();
  b.onclick = () => {
    sound.start(); sound.place({ day: false, pumps: frame.room.pumps });
    $("card").classList.add("gone"); b.blur();
    void dark(0, 3.2).then(() => show(null));
  };
  // The views to come, fetched while he looks about him.
  for (const v of ["paper", "hole", ...SEALING] as const) if (v !== "hole" || frame.room.hole) await load(nameOf(v)).catch((e) => console.warn(String(e)));
}
Object.assign(window, { scene: { draw, sound, film, lamps, TINT, look, goTo, get desk() { return desk; }, placeOf, get frame() { return frame; }, get done() { return letterInk.done; }, point, get moved() { return moved; }, get view() { return view; }, get ready() { return !$("on").hidden || document.querySelectorAll("#choices button").length > 0; } } });
begin().catch((e: unknown) => { $("cardline").textContent = `It would not open: ${String(e)}`; console.error(e); });
