/**
 * The evening after the first command, in a room (docs/design/scenes-in-pictures.md). The server holds the evening; this
 * page draws what it is told and sends back what a player could type.
 */
import { career, inWordsLink, keepWith, onFrom } from "./career.ts";
import { letterIsPainted, lookOf } from "./look.ts";
import * as THREE from "three";
import admiralFont from "../fonts/Society.json";
import captainFont from "../fonts/HersheyScript.json";
import surgeonFont from "../fonts/Invite.json";
import clerkFont from "../fonts/DecorousScript.json";
import { Desk } from "./desk.ts";
import { actWords, curled, isAct, type SceneFrame } from "./frame.ts";
import { unhurried } from "./unhurried.ts";
import { shipAt, shipsAt } from "./harbour/ships.ts";
import { alone, nameOf as cardName, trial as drawingTrial } from "./able.ts";
import { Clock, glass, harbour, nothing, OPENING, type HarbourLike } from "./inn.ts";
import { letter, talk as talkStandin, type Answer } from "./standin.ts";
import { Talk } from "./talk.ts";
import { Film } from "./film.ts";
import { HANDS, layOut, sides, type Part, type Penman } from "./hands.ts";
import { Ink } from "./ink.ts";
import { Flame, Lantern, Sea } from "./living.ts";
import { type StrokeFont } from "./pen.ts";
import { lamps, LIGHTS, Plate, type Light } from "./plate.ts";
import { goingFrom } from "./going.ts";
import { photograph, type Place } from "./panes.ts";
import { Album } from "./album.ts";
import { OPENINGS } from "./openings.ts";
import { ASHBY_ROOMS, ASHBY_STILLS, ashbyStill, glassAt, isHim, roomLeft } from "./stills.ts";
import { onHim, outline, sitter } from "./sitter.ts";
import { CabinSound } from "./sound.ts";
import { ease, fitted, flicker, held, pictureOf, plumb, roll } from "./view.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const query = new URLSearchParams(location.search), trial = query.get("trial"), meeting = query.get("talk"), day = trial ? "costly" : query.get("day") ?? "costly";
if (letterIsPainted(query)) location.replace(`letter.html${location.search}`);
/** `?still` holds the clock for pictures, and `?quick` hurries the pen and the moves. */
const quick = query.has("quick");
document.body.classList.toggle("quick", quick);
/** Come straight from the letter (`&from=letter`), he is in the middle of a story: no second title, and no second notice of what he has read once. */
const fromLetter = meeting !== null && query.get("from") === "letter";
if (fromLetter) document.querySelector("#card h1")!.textContent = "The winter after";
if (meeting !== null) { document.title = `At Your Peril: ${career ? "the Fountain" : "the winter after"}`; $("cardline").textContent = "At the Fountain"; $("begin").textContent = "Going up..."; }

// ---------------------------------------------------------------- the evening, from the server

let id = "", frame!: SceneFrame, plain: string[] = [], standin: Answer | null = null, live = true;
/** What the page has to say when the game is not there. */
const lost = (words: string): void => { $("notice").textContent = words; lines(words); };
async function ask(path: string, line = ""): Promise<void> {
  if (standin) { frame = standin(line); return; }
  const r = await fetch(path, { method: "POST", body: line });
  // The career's own talk has gone on without this page: opened afresh where it is, or left.
  if (career && r.status === 409) { location.reload(); await new Promise(() => {}); }
  if (career && r.status === 404) { await onFrom(lost); await new Promise(() => {}); }
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  ({ id, frame, text: plain, live = live } = (await r.json()) as { id: string; frame: SceneFrame; text: string[]; live?: boolean });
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

const inInn = () => frame.where === "inn";
type View = "window" | "wide" | "paper" | "hole" | "fold" | "wax" | "sealed" | "cover";
const SEALING: View[] = ["fold", "wax", "sealed", "cover"];
const plates = new Map<string, Plate>();
let lantern: Lantern | null = null, candle: Flame | null = null, mirrored: Flame | null = null;
/** The inn's window, what lies out of it, and the hour. */
let port: HarbourLike | null = null;
/** A machine that cannot draw the room: the talk is told in its paintings alone (able.ts). */
let bare = false;
const pane = glass(), hours = new Clock(), beyond = new THREE.PerspectiveCamera();
let watched = 0;
const letterInk = new Ink(2048, 1.6), listInk = new Ink(1024, 205 / 165), coverInk = new Ink(1400, 81 / 124);

/** How the table stands: before he brings out the letter, while they talk (""), and when he has got up from it. */
let table: "first" | "" | NonNullable<SceneFrame["end"]> = "";
/** His letter is on the table when he has taken it out, and not before. */
const first = () => (frame.things.some((t) => t.id === "paper") ? "" : "first" as const);
const nameOf = (v: View) => (inInn() ? `inn-${v}${v === "wide" && table ? `-${table}` : ""}` : pictureOf(v, frame.room) + (v === "wide" && frame.beat === "done" && frame.room.day ? "-away" : ""));
/**
 * Each view in a picture made real by other means from this very view (docs/design/scenes-in-pictures.md, "Finished pictures over the rendered room"),
 * lit as this one's lights are lit just now. The page goes on without one where there is none.
 */
const { finished: MIXED, ashby: ASHBY, stills: STILLS } = lookOf(query), album = STILLS ? new Album("stills", $("room")) : null;
/** Whether the painting that is up is one of the whole room, made from the talk's own eye: what is in it can be pointed at. */
/** The album as it is now: the compiler cannot see that it is opened while a scene waits. */
const albumNow = () => album;
const roomUp = (): boolean => (ASHBY_ROOMS as readonly string[]).includes(album?.showing ?? "");
interface From { at: [number, number, number]; yaw: number; pitch: number; fov: number; aspect: number }
/** Where the wide ones were taken from (their plates are bands of a sphere); the near ones, from just where their plates were. */
const MIX_FROM: Record<string, From> = { evening: { at: [0, 0.3, 1.17], yaw: 0, pitch: -15, fov: 53.7224, aspect: 16 / 9 }, inn: { at: [0, 0, 1.2], yaw: 6, pitch: -4, fov: 44, aspect: 16 / 9 } };
/** The foot of the flame in them, in widths and heights of the picture. */
const MIX_FLAME: Record<string, [number, number]> = { "evening-costly": [0.2242, 0.5590], "evening-clean": [0.2238, 0.5605], "inn-wide": [0.0914, 0.683] };
/** What brings the rendered inn to the colours of its finished pictures, for the views that have none. */
const INN_GRADE = [1.35, 1.55, 1.85] as const;
/** And the harbour morning, whose one light is the grey sky: the wood warm again, and the eye opened to it. */
const GRADE_MORNING = [2.3, 1.85, 1.75] as const;
let mixFlame: THREE.Vector3 | null = null, mixed = false;
async function mix(p: Plate, name: string): Promise<void> {
  // The sheet and the seal look the same whatever the day was.
  let r: Response | null = null;
  for (const n of new Set([name, name.replace(/-(paper|wax|sealed|fold|cover)-clean/, "-$1-costly")])) { r = await fetch(`mix/${n}.webp`).catch(() => null); if (r?.ok) break; }
  if (!r?.ok) { if (name.startsWith("inn")) p.grade(...INN_GRADE); return; }
  const t = new THREE.Texture(await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }) as unknown as HTMLImageElement);
  t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  const inn = name.startsWith("inn"), c = new THREE.PerspectiveCamera(p.fov, p.layout.size[0] / p.layout.size[1], 0.05, 50), pano = !!p.layout.camera.pano;
  if (pano) {
    const f = MIX_FROM[inn ? "inn" : "evening"]!, y = THREE.MathUtils.degToRad(f.yaw), a = THREE.MathUtils.degToRad(f.pitch);
    c.fov = f.fov; c.aspect = f.aspect; c.up.set(0, 0, 1); c.position.set(...f.at); c.lookAt(f.at[0] + Math.sin(y) * Math.cos(a), f.at[1] + Math.cos(y) * Math.cos(a), f.at[2] + Math.sin(a));
  } else new THREE.Matrix4().set(...(p.layout.camera.matrix.flat() as Parameters<THREE.Matrix4["set"]>)).decompose(c.position, c.quaternion, c.scale);
  c.updateMatrixWorld(); c.updateProjectionMatrix();
  const day = name.startsWith("morning"), room = frame.room;
  const ref = inn ? innTints(INN_MADE, 1, 1, 1) : LIGHTS.map((g) => { const [r, gr, b, w] = day && g === "sky" ? [1, 0.965, 0.91, 1] as const : TINT[g], k = { candle: day ? 0 : 1, lantern1: day ? 0 : 1, sky: day ? (pano ? 5.2 : 3.7) : 0.85, hole: 0.85, stove: room.stove ? 1 : 0, coals: room.stove ? 1 : 0 }[g as string] ?? 0; return new THREE.Vector3(r, gr, b).multiplyScalar(w * k); });
  p.mix({ texture: t, see: new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), ref });
  if (pano) mixed = true;
  // While he is there: he goes with his hat, and the tables he has left have none of him.
  if (ASHBY && (name === "inn-wide" || name === "inn-wide-first")) { him ??= new THREE.TextureLoader().loadAsync("mix/ashby.webp").then((x) => { x.flipY = false; x.colorSpace = THREE.NoColorSpace; return x; }).catch(() => null); const x = await him; if (x) { p.scene.add(sitter(x, c, 1.45, p.fade)); ishim ??= outline(x, c); } }
  // Its flame is where it is: ours goes there, as far off as it was.
  const place = MIX_FLAME[name.replace(/-(none|first|step|stay|flag|hurt)$/, "")];
  if (place && p.layout.places.flame && !mixFlame) { const was = new THREE.Vector3(...p.layout.places.flame), far = was.distanceTo(c.position); mixFlame = new THREE.Vector3(place[0] * 2 - 1, 1 - place[1] * 2, 0.5).unproject(c).sub(c.position).setLength(far).add(c.position); }
}
let him: Promise<THREE.Texture | null> | null = null, ishim: ((way: THREE.Vector3) => boolean) | null = null;
/** Pictures being fetched and laid out just now: a machine is not slow for that. */
let loading = 0;
async function load(name: string): Promise<Plate> { loading++; try { return await loaded(name); } finally { loading--; } }
async function loaded(name: string): Promise<Plate> {
  // A state of the table not rendered by itself is lit as the room is with everything on it.
  const lit = name.startsWith("inn-wide-") && !plates.has(name) && !(await fetch(`plates/${name}/meta.json`).catch(() => null))?.ok ? "inn-wide" : name;
  const p = plates.get(name) ?? (await Plate.load(`plates/${lit}`, name.includes("-hole-") ? 0.44 : null, MIXED && name.startsWith("inn") ? 1600 : 0));
  if (!plates.has(name)) {
    plates.set(name, p);
    if (MIXED && !bare) { await mix(p, name); if (name.startsWith("evening")) p.grade(0.68, 0.92, 1.65); else if (name.startsWith("morning") && p.layout.camera.pano) p.grade(...GRADE_MORNING); }
    p.sheet("letter", letterInk.texture);
    if (name.includes("-paper-")) { p.sheet("letter", desk.editing.marks); p.sheet("letter", desk.editing.ink); }
    p.sheet("list", listInk.texture);
    p.sheet("cover", coverInk.texture);
    // Shown once out of sight, so that the first look at it does not wait for the card.
    if (!bare) for (const o of p.scene.children) { const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms; for (const x of Object.values(u)) if (x.value instanceof THREE.Texture) renderer.initTexture(x.value); }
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

/** Where a letter is only to be read, how far down it he is, from -1 at its head to 1 at its foot: by the wheel, the arrows, or the pointer held at the edge. */
const READING = new Set(["whole", "seal", "answer"]);
let reader = -1;
const onDown = (by: number): void => { reader = Math.max(-1, Math.min(1, reader + by)); };
const m4 = new THREE.Matrix4(), tmp = new THREE.Vector3(), turn = new THREE.Quaternion(), euler = new THREE.Euler(), bend = { x: 0, y: 0 };
/** His eye has come to where this part of the scene is, from the beams or wherever it was: until then nothing in the way holds it. */
let arrived = false;
const settled = (): boolean => !now.layout.camera.pano || arrived;
function rest(pitch: number): void { if (pitch !== restPitch) { restPitch = pitch; arrived = false; } }
/** Where the view now held would put his eye, with his head turned as the pointer asks. */
function wanted(dt: number, out: typeof pose): void {
  const aspect = innerWidth / innerHeight, c = now.layout.camera, k = 1 - Math.exp(-dt * 3.2);
  if (c.pano) {
    const inn = inInn(), fov = inn ? (mixed ? fitted(42.4, 69.6, aspect) : fitted(44, 74, aspect)) : mixed ? fitted(42, 68, aspect) : fitted(54, 84, aspect), g = held({ yaw: (inn ? 6 : 0) + point.x * (inn ? (mixed ? 1.5 : 26) : mixed ? 9 : 46), pitch: restPitch - (restPitch < 0 ? 0.45 * Math.max(0, (inn ? 42.4 : 42) - fov) : 0) - point.y * (inn ? (mixed ? 0.7 : 14) : mixed ? 5 : 26), fov }, aspect, c.pano);
    // What he points at he looks at, and it stays under the pointer.
    if (Math.abs(g.pitch - gaze.pitch) < 1.5) arrived = true;
    if (over && moved >= 1 && settled()) { g.yaw = gaze.yaw; g.pitch = gaze.pitch; }
    gaze.yaw += (g.yaw - gaze.yaw) * k; gaze.pitch += (g.pitch - gaze.pitch) * (restPitch > 0 ? k : k * 0.45); gaze.fov = fov;
    // A finished picture lies on the room's own depths, and not to a hair: the eye may not go far to the side of where it was made.
    const side = mixed ? 0.25 : 1;
    lean.lerp(tmp.set(point.x * 0.022 * side, 0, -point.y * 0.012 * side), k);
    // Coming down the ladder he looks past the top of the finished picture, which there comes up slowly out of the rendered one.
    now.rim.value = inn ? 0 : 0.34 * Math.min(1, Math.max(0, (gaze.pitch + 9) / 10));
    const y = THREE.MathUtils.degToRad(gaze.yaw), p = THREE.MathUtils.degToRad(gaze.pitch);
    out.at.copy(now.eye).add(lean);
    tmp.set(Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)).add(out.at);
    out.q.setFromRotationMatrix(m4.lookAt(out.at, tmp, camera.up));
    out.fov = fov;
  } else if (spying) {
    // Held by hand, it is never quite still. By the arrows it goes to a ship and keeps her; by the pointer, where that is, over the breadth of the window.
    const w = picked ? wayTo(picked) : null, deg = 180 / Math.PI, k = 1 - Math.exp(-dt * 3.0), [l, r] = GLASS.yaw, [d, u] = GLASS.pitch;
    const to = w ? [Math.atan2(w.x, w.y) * deg, Math.asin(w.z) * deg] : aim.held ? [aim.yaw, aim.pitch] : [l + (r - l) * (point.x + 1) / 2, u + (d - u) * (point.y + 1) / 2];
    aim.yaw += (to[0]! - aim.yaw) * k; aim.pitch += (to[1]! - aim.pitch) * k;
    const y = (aim.yaw + 0.07 * Math.sin(clock * 1.7) + 0.035 * Math.sin(clock * 4.1 + 1)) / deg, p = (aim.pitch + 0.06 * Math.sin(clock * 1.3 + 2) + 0.03 * Math.sin(clock * 5.2)) / deg;
    out.fov = GLASS.fov; out.at.copy(now.eye).setY(OPENING.y - 0.12);
    out.q.setFromRotationMatrix(m4.lookAt(out.at, tmp.set(Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)).add(out.at), camera.up));
  } else {
    // Bent over the table: nearer than the picture was taken, the sheet a little to the left to leave room for the words,
    // and the eye going down the page with the pen, or with the pointer once there is only reading to be done.
    // In a small window he bends closer, and gives up the bare table at the left of the sheet for it.
    const small = Math.min(1, Math.max(0, (900 - innerHeight) / 180));
    const deg = 180 / Math.PI, up = now.fov / 2, across = Math.atan(c.sensor / 2 / c.lens) * deg, near = view === "hole" || view === "window" ? (MIXED ? 0.89 : 0.95) : SEALING.includes(view) ? 0.60 : 0.72 - 0.115 * small;
    out.fov = fitted(2 * Math.atan(Math.tan(up / deg) * near) * deg, 2 * Math.atan(Math.tan(across / deg) * near) * deg, aspect);
    const v = out.fov / 2, h = Math.atan(Math.tan(v / deg) * aspect) * deg, roomUp = Math.max(0, up - v - 0.8), roomAcross = Math.max(0, across - h - 1.6);
    let down = 0;
    if (view === "paper") {
      const from = -roomUp * 1.0, line = Math.min(1, letterInk.at.y / 1.35);
      // Written on by keyboard, the eye keeps to the caret's line.
      if (desk.asking) down = (2 * Math.min(1, desk.editing.caretY / 1.35) - 1 + point.y * 0.15) * roomUp;
      else if (holding) down = -roomUp;
      else if (READING.has(frame.beat)) down = (frame.beat === "answer" || (letterInk.done && !waiting) ? reader : 2 * line - 1) * roomUp;
      else down = letterInk.done && !waiting ? (2 * line - 1 + point.y * 0.8) * roomUp : from + 2 * roomUp * Math.max(0, line * 1.25 - 0.25);
    }
    down = Math.max(-roomUp, Math.min(roomUp, down));
    bend.y += (down - bend.y) * (1 - Math.exp(-dt * 1.6));
    const aside = view === "hole" || view === "window" ? 0 : Math.min(roomAcross, (aspect > 1.2 ? 0.34 + (view === "paper" ? 0.045 * small : 0) : 0) * h);
    bend.x += (aside - bend.x) * k;
    const s = view === "hole" ? (MIXED ? 0.018 : 0.05) : view === "window" ? (MIXED ? 0.020 : 0.09) : 0.004;
    lean.lerp(tmp.set(point.x * s, -point.y * s * 0.5, 0), k);
    m4.set(...(c.matrix.flat() as Parameters<THREE.Matrix4["set"]>));
    out.q.setFromRotationMatrix(m4);
    out.at.copy(now.eye).add(tmp.copy(lean).applyQuaternion(out.q));
    out.q.multiply(turn.setFromEuler(euler.set(-bend.y / deg, -bend.x / deg, 0, "YXZ")));
  }
}

addEventListener("wheel", (e) => { if (view === "paper") onDown(e.deltaY * (e.deltaMode ? 0.05 : 0.0016)); }, { passive: true });
addEventListener("keydown", (e) => { if (view !== "paper" || desk.asking) return; const by = { ArrowDown: 0.45, ArrowUp: -0.45, PageDown: 1, PageUp: -1, Home: -2, End: 2 }[e.key]; if (by) { e.preventDefault(); onDown(by); } });

// ---------------------------------------------------------------- the lamps

const TINT: Record<Light, [number, number, number, number]> = {
  candle: [1, 0.525, 0.21, 6.0], lantern0: [0, 0, 0, 0], lantern1: [1, 0.57, 0.26, 15], lantern2: [0, 0, 0, 0],
  stove: [1, 0.36, 0.10, 0.42], sky: [0.74, 0.82, 0.86, 1.0], hole: [0.80, 0.85, 0.86, 0.9],
  coals: [1, 0.36, 0.10, 0.42], sun: [0, 0, 0, 0], fire: [0, 0, 0, 0],
};
/** The light left in the sky as the letter is written: it is going, and then it has gone. */
const DUSK: Record<string, number> = { below: 1, about: 0.85, whole: 0.26, seal: 0.2 };
/** A little less with each matter put down. */
const duskNow = (): number => (frame.beat === "letter" ? Math.max(0.28, 0.7 - 0.11 * (frame.sheet.filter((p) => p.kind === "body").length - 1)) : DUSK[frame.beat] ?? 0.2);
let dusk = 1, noon = 5.2;

/** At the inn, by the hour: what comes in at the window, the fire, and the candle, which is lit as the day goes. The eye opens as it darkens. */
/** How strong each light is in the room at an hour, the eye having opened to it. */
function innTints(h: number, flame: number, fire: number, lit: number): THREE.Vector3[] {
  const l = port!.light(h), day = Math.max(...l.sky), open = 1 / (0.30 + 0.70 * Math.min(1, day * 1.15)), k = INN;
  const of: Partial<Record<Light, [readonly number[], number]>> = {
    sky: [l.sky, k.sky * open], sun: [l.sun, k.sun * open], fire: [[1, 0.50, 0.20], k.fire * fire * Math.min(1.7, open)], candle: [[1, 0.58, 0.27], k.candle * flame * lit * Math.min(1.7, open)],
  };
  return LIGHTS.map((g) => { const [c, p] = of[g] ?? [[0, 0, 0], 0]; return new THREE.Vector3(c[0]!, c[1]!, c[2]!).multiplyScalar(p); });
}
/** The candle is lit when the girl has come in to it, or, if nobody tells of her, when it is dark. */
let lit = 0;
const girl = () => [...(frame.log ?? []).map((l) => l.words), ...frame.lines].some((s) => /\bgirl\b.*\bcandle\b/.test(s));
/** The hour that the finished picture of the inn was made for. */
const INN_MADE = 17.1;
function innLight(t: number, dt: number): void {
  const h = hours.tick(dt), l = port!.light(h), fire = 0.92 + 0.05 * Math.sin(t * 1.3) + 0.05 * Math.sin(t * 2.9 + 1) + 0.03 * Math.sin(t * 5.3 + 2);
  lit += ((girl() || h > 17.1 ? 1 : 0) - lit) * (1 - Math.exp(-dt * 1.2));
  const tints = innTints(h, flicker(t), fire, lit); tints.forEach((v, i) => lamps.uTint.value[i]!.copy(v));
  { const of = (g: Light) => tints[LIGHTS.indexOf(g)]!; onHim.uSky.value.copy(of("sky")).multiplyScalar(0.20).addScaledVector(of("sun"), 0.10); onHim.uFire.value.copy(of("fire")).multiplyScalar(0.45); onHim.uCandle.value.copy(of("candle")).multiplyScalar(0.035); }
  lamps.uSwing.value = 0;
  for (const [f, p] of [[candle, 5.5], [mirrored, 0.30]] as const) if (f) { f.u.uTime.value = t; f.u.uLean.value = 0.12 * Math.sin(t * 0.7) * Math.sin(t * 0.31); f.u.uTall.value = 0.93 + (flicker(t) - 1) * 1.6; f.u.uPower.value = p * lit; }
  // From the window itself there is no candle behind him to be given back.
  if (mirrored) mirrored.mesh.visible = view === "wide" || moved < 0.5;
  const dust = pane.u.uDust!.value as THREE.Vector3; dust.set(l.sky[0] * 0.016 + l.sun[0] * 0.022 + lit * 0.0020, l.sky[1] * 0.016 + l.sun[1] * 0.020 + lit * 0.0011, l.sky[2] * 0.016 + l.sun[2] * 0.015 + lit * 0.0006);
}
/** How strongly each light tells on Mr Ashby, whose pictures were made by other lamps than the room's. */
const INN = { sky: 5.5, sun: 6.0, fire: 0.42, candle: 3.0 };

function light(t: number, dt: number): void {
  if (inInn()) return innLight(t, dt);
  const byDay = frame.room.day;
  dusk += ((byDay ? 1 : duskNow()) - dusk) * (1 - Math.exp(-dt * 0.5));
  // White paper under a skylight: the eye closes down to it as he bends over.
  noon += ((view === "paper" ? 3.7 : 5.2) - noon) * (1 - Math.exp(-dt * 1.4));
  const fire = 0.93 + 0.05 * Math.sin(t * 1.3) + 0.04 * Math.sin(t * 2.9 + 1);
  const k: Record<Light, number> = {
    candle: byDay ? 0 : flicker(t), lantern0: 0, lantern1: byDay ? 0 : flicker(t * 0.8, 4.2), lantern2: 0,
    // The clean room was pictured with its stove lit; on a day of heavy loss nobody has lit it.
    sun: 0, fire: 0, stove: frame.room.stove ? fire : 0, coals: frame.room.stove ? fire : 0, sky: byDay ? noon : dusk, hole: dusk,
  };
  LIGHTS.forEach((g, i) => { const [r, gr, b, p] = byDay && g === "sky" ? [1, 0.965, 0.91, 1] : TINT[g]; lamps.uTint.value[i]!.set(r, gr, b).multiplyScalar(p * k[g]); });
  const a = byDay ? 0 : plumb(t);
  lamps.uSwing.value = Math.max(-1, Math.min(1, a / 0.075));
  sea.u.uTime.value = t; sea.u.uTilt.value.set(roll(t), 0.02 * Math.sin(t * 0.77 + 1)); sea.u.uLight.value.set(0.80, 0.86, 0.87).multiplyScalar(0.115 * dusk * (frame.room.hole && !byDay ? 1 : 0));
  if (candle) { candle.u.uTime.value = t; candle.u.uLean.value = -roll(t) * 5; candle.u.uTall.value = 0.93 + (k.candle - 1) * 1.6; candle.u.uPower.value = byDay ? 0 : 5.5 * k.candle; }
  if (lantern) { lantern.swing(-a, byDay ? 0 : 1); lantern.flame.u.uTime.value = t + 40; lantern.flame.u.uPower.value = byDay ? 0 : 6 * k.lantern1; }
}

// ---------------------------------------------------------------- the writing

let writing: "captain" | "admiral" = "captain", hurry = 1, penned = 0, hurried = false;
function put(parts: Part[], who: typeof writing, live: boolean): void {
  const hand = who === "admiral" ? answers : HANDS[who], l = layOut((who === "captain" ? captainFont : admiralFont) as unknown as StrokeFont, hand, parts, who === "captain" ? 3 : 8, who === "captain" ? 0.085 : 0.11);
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
/** The admiral's own direction on what he sends. */
function directed(words: string[]): void {
  const h = { ...HANDS.admiral, size: 0.088, leading: 1.35, left: 0.14, right: 0.95 };
  coverInk.clear(); coverInk.set(layOut(admiralFont as unknown as StrokeFont, h, words.map((w, i) => ({ kind: i === 2 ? "sign" as const : "salute" as const, words: w })), 12, 0.20)); coverInk.finish(h);
}
const listed = (): Part[] => (frame.list ?? []).map((words, i) => ({ kind: i < 2 ? "close" as const : i === frame.list.length - 1 ? "sign" as const : "salute" as const, words }));
function list(): void {
  listInk.clear();
  const h = HANDS.surgeon, parts = listed();
  listInk.set(layOut(surgeonFont as unknown as StrokeFont, { ...h, size: 0.056 }, parts, 5, 0.12));
  listInk.finish(h);
}

/** The surgeon's list taken up from under the shot and read by the candle: it lies where his own paper will. */
let holding = false;
async function takeUp(words: string): Promise<void> {
  if (view !== "wide" || moved < 1) return;
  const h = { ...HANDS.surgeon, size: 0.054, leading: 1.75 };
  holding = true; onward(null); lines();
  letterInk.clear(); letterInk.set(layOut(surgeonFont as unknown as StrokeFont, h, listed(), 5, 0.17)); letterInk.finish(h);
  sound.rustle(0.05, 2400, 0.6); reader = -1;
  document.body.classList.add("writing");
  await goTo("paper", 2.2); lines(words);
  onward("Put it back", () => {
    onward(null); lines(); sound.rustle(0.05, 2200, 0.5);
    void goTo("wide", 2.2).then(async () => { document.body.classList.remove("writing"); await pause(2.3); put([], "captain", false); holding = false; lines(...frame.lines); onward(AFTER.about!); });
  });
}

// ---------------------------------------------------------------- the words

let busy = false;
function button(words: string, act: () => void, number?: number): HTMLButtonElement {
  const b = document.createElement("button");
  if (number) { const n = document.createElement("b"); n.textContent = `${number}.`; b.append(n); }
  b.append(words);
  b.onclick = unhurried(act);
  return b;
}
/** When what Enter would do was put before him, and how long it must have been there: a key struck twice does not pass by what he has not seen. */
let shown = 0, unseen = 0;
function onward(words: string | null, act: () => void = () => void say(""), rest = 0.9): void {
  const b = $<HTMLButtonElement>("on");
  shown = performance.now(); unseen = quick ? 0 : rest * 1000;
  b.hidden = words === null; b.textContent = words ?? ""; b.onclick = act;
  hint(words === null || view === "hole" || holding || (view === "wide" && frame.beat !== "about") ? "" : (HINTS[frame.beat] ?? ""));
}
/** What the hand may do here, small, under the rest. */
const HINTS: Record<string, string> = { about: "Or look about you first: point to a thing, or go round them with the arrows.", whole: "The wheel or the arrows bring up the rest of the sheet.", answer: "The wheel or the arrows bring up the rest of the sheet." };
function hint(words: string): void { $("hint").textContent = words; }
const pressing = (words: string) => new Promise<void>((r) => onward(words, () => { onward(null); r(); }));
function lines(...ps: string[]): void { $("lines").replaceChildren(...ps.filter(Boolean).map((s) => { const p = document.createElement("p"); p.textContent = curled(s); return p; })); }

/** The choices, once the pen has stopped; nothing is asked while he is writing. */
function offer(): void {
  if (frame.where === "inn") { talk.ask(); chooseNumber = (n) => { if (view === "wide") talk.take(n); }; if (view === "wide") atWindow(false); if (!frame.choices?.length) onward("Go on"); fit(); return; }
  if (frame.asks) { desk.ask(); chooseNumber = (n) => desk.take(n); return; }
  $("question").textContent = curled(frame.question ?? "");
  const last = frame.choices?.length ?? 0;
  $("choices").replaceChildren(...(frame.choices ?? []).map((c, i) => button(isAct(c) ? actWords(c) : c, () => choose(i + 1), i + 1)));
  if (frame.steps) {
    if (signed) { sealing(0); return; }
    onward("Put your name to it", () => { onward(null); lines(); signed = true; reader = 1; desk.sign(); waiting = true; });
    return;
  }
  if (frame.beat === "answer" && answerSides.length > 1) reading(0); else onward(frame.choices ? null : AFTER[frame.beat] ?? null);
  if (frame.beat === "whole") hint(HINTS.whole!);
  function choose(n: number): void { if (frame.beat === "whole" && n > 1) desk.mend(n - 2); void say(String(n)); }
  chooseNumber = (n) => { if (n >= 1 && n <= last) choose(n); };
}
let chooseNumber: (n: number) => void = () => {};
let answerSides: Part[][] = [], answers: Penman = HANDS.admiral;
/** The admiral's letter, side after side. The sheet is turned in a short dark, by the reader's own press. */
function reading(k: number): void {
  if (k === answerSides.length - 1) { onward(AFTER.answer!); return; }
  onward("Turn it over", () => {
    onward(null);
    void (async () => { sound.rustle(0.08, 2200, 0.5); await dark(1, 0.3); reader = -1; put([], "admiral", false); put(answerSides[k + 1]!, "admiral", false); await dark(0, 0.5); reading(k + 1); })();
  });
}
const AFTER: Partial<Record<string, string>> = { below: "Sit down", about: "Take up the pen", answer: "Put it away with your papers" };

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
let directing = false, signed = false;

let waiting = false;
async function say(line: string): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    const was = frame.beat;
    await ask(`evening/say?id=${id}`, line);
    if (frame.beat !== was || frame.asks || frame.where === "inn" || standin) await show(was);
  } finally { busy = false; }
}

let captain = "Darrow", handWas = "", seen: SceneFrame["harbour"];
/** The page brought to where the evening is. */
async function show(was: string | null): Promise<void> {
  $("place").textContent = frame.beat === "below" || (frame.beat === "answer" && was !== "answer") ? frame.place : "";
  lines(...frame.lines);
  $("question").textContent = ""; $("choices").replaceChildren(); onward(null); chooseNumber = () => {};
  if (inInn()) {
    hours.set(frame, was === null);
    $("place").textContent = was === null ? frame.place : ""; rest(-4);
    document.body.classList.add("talking"); document.body.classList.toggle("light", hours.hour < 16.7);
    // It opens on the room; from his first answer on it goes from still to still, and his going is told by the room without him.
    if (album) { if (was === null) album.ready([...ASHBY_STILLS, ...ASHBY_ROOMS]); else if (!frame.end) void album.show(ashbyStill(frame.said ?? frame.lines, album.had)); }
    if (frame.end) { parting(); return; }
    harbourAs(frame.harbour); talk.said(frame);
    const t = table; table = first();
    if (t !== table && view === "wide") await goTo("wide", 1.6);
    waiting = true;
    return;
  }
  const name = frame.beat !== "answer" && frame.sheet.find((p) => p.kind === "sign")?.words; if (name) captain = name.split(" ").at(-1)!;
  const atPaper = !["below", "about"].includes(frame.beat);
  if (frame.beat === "answer") {
    await dark(1, 1.2);
    from = null; now = undefined as unknown as Plate;
    put([], "admiral", false);
    await goTo("wide"); rest(-13); gaze.pitch = -10;
    // A man with a little too much for his paper writes smaller; with a good deal too much, he turns over.
    const f = admiralFont as unknown as StrokeFont, on = (size: number) => sides(f, { ...HANDS.admiral, size }, frame.answer as Part[], letterInk.ratio - 0.06, 8, 0.11);
    answers = { ...HANDS.admiral, size: [0.060, 0.057, 0.054, 0.051].find((z) => on(z).length === 1) ?? 0.060 };
    answerSides = on(answers.size);
    document.body.classList.add("noon");
    put(answerSides[0]!, "admiral", false);
    sound.place({ day: true, pumps: false });
    directed(["To Captain " + captain, "H.M. Sloop Pelican", "Hamoaze"]);
    await dark(0, 1.6);
    await pressing("Break the seal");
    lines(); $("place").textContent = ""; reader = -1;
    await dark(1, 0.35); sound.knock(420, 0.10, 0.05); sound.rustle(0.09, 2300, 0.6);
    from = null; now = undefined as unknown as Plate;
    await goTo("paper"); await dark(0, 0.6);
  } else if (atPaper && frame.beat !== "done") {
    if (frame.hand === "clerk") {
      const fresh = handWas !== "clerk";
      if (fresh) await dark(1, 0.9);
      signed = false; reader = -1;
      desk.fair(frame, clerkFont as unknown as StrokeFont, HANDS.clerk);
      if (fresh) { sound.rustle(0.05, 2400, 0.6); await pause(0.5); await dark(0, 1.1); }
    } else { desk.sheet(frame); reader = -1; }
    await goTo("paper", 2.8);
  } else if (frame.beat === "about") rest(-15);
  document.body.classList.toggle("writing", atPaper); document.body.classList.toggle("ladder", frame.beat === "below");
  if (frame.beat === "done") { await goTo("wide", 3); document.body.classList.remove("writing"); onward("Another evening", () => { location.search = `?day=${frame.room.hole ? "clean" : "costly"}${MIXED ? "" : "&look=plain"}`; }, 4); return; }
  handWas = frame.hand ?? "captain";
  waiting = true;
}

/** What the harbour is doing, from when it is first told so. */
function harbourAs(w: SceneFrame["harbour"], from = 0): void { if (w && w !== seen) { seen = w; watched = from; port!.set(w); } }
/** Whether he is still in his chair, though the talk is over. */
let seated = false;
/** The talk is over: his last words, and then, the room as he left it, what came of it. */
function parting(): void {
  const end = frame.end!, last = { ...frame, lines: [] }, said = frame.said ?? [];
  $("stand").hidden = true;
  // He is gone as it is told, and the table is as he left it.
  table = roomLeft(end, career).table;
  if (album) {
    const first = said.slice(0, goingFrom(said)); let hurried = false;
    talk.said({ ...last, said: first }); fit(); onward("Go on", () => { onward(null); hurried = true; });
    void (async () => {
      for (let s = 0; s < Math.min(14, 2.5 + first.join(" ").length / 24) && !hurried; s += 0.25) await pause(0.25);
      onward(null); if (spying) await spyPainted(false);
      await album.show(roomLeft(end, career).painting, 2.6); await pause(first.length < said.length ? 1.4 : 0); talk.said(last); fit(); await goTo("wide", 0.05); afterwards(end);
    })();
    return;
  }
  seated = view === "wide" && !!ishim;
  if (!seated) { talk.said(last); fit(); if (view === "wide") void goTo("wide", 1.6); afterwards(end); return; }
  // Drawn in his chair, he is not melted out of it, nor told of as standing while he sits: what he says is read, or hurried; it is dark for a moment; and his going is told beside the empty chair.
  const first = said.slice(0, goingFrom(said));
  let hurried = false;
  talk.said({ ...last, said: first }); fit();
  onward("Go on", () => { onward(null); hurried = true; });
  void (async () => {
    const read = Math.min(14, 2.5 + first.join(" ").length / 24), next = load(nameOf("wide"));
    for (let s = 0; s < read && !hurried; s += 0.25) await pause(0.25);
    onward(null); await next; const a = albumNow(); await dark(1, a?.showing ? 0 : 0.8); if (a) { const up = a.showing; a.hide(0.9); if (up) await pause(1); }
    seated = false; from = null; now = undefined as unknown as Plate; await goTo("wide"); talk.said(last); fit(); await pause(0.3); await dark(0, 1.2);
    afterwards(end);
  })();
}
/** What came of it, when he is ready for it. */
function afterwards(end: NonNullable<SceneFrame["end"]>): void {
  onward("Go on", () => {
    onward(null);
    void (async () => {
      const left = roomLeft(end, career), after = left.after ?? (bare ? left.painting : null), there = after === null;
      await load(nameOf("wide"));
      if (spying) await spyPainted(false);
      if (album) { await album.dark(1, 1.6); film.u.uDark.value = 1; } else await dark(1, 1.6);
      harbourAs(frame.harbour, 16); hours.pass(there ? 17.4 : 18.3);
      document.body.classList.add("after");
      lines(); $("place").textContent = "";
      from = null; now = undefined as unknown as Plate;
      await goTo(there ? "window" : "wide"); atWindow(there);
      // What they do in the harbour is seen as it happens, from the window; the room at dusk is a painting too.
      if (album && !there) { await album.show(after!, 0.05); await pause(0.1); album.again(); await album.dark(0, 2.4); }
      else { if (album) { album.hide(0); await album.dark(0, 0.01); } await dark(0, 2.4); }
      await pause(there ? 2.6 : 2);
      lines(...frame.lines);
      if (career) { onward("Go on", () => void onFrom(lost)); return; }
      onward("Another talk", () => { const all = ["named", "praised", "leftout", "blamed", "unprinted"]; location.search = `?talk=${all[(all.indexOf(meeting ?? "named") + 1) % all.length]}${MIXED ? "" : "&look=plain"}${ASHBY ? "&ashby=1" : MIXED && !STILLS ? "&ashby=0" : ""}`; }, 4);
    })();
  });
}

const pause = (s: number) => new Promise<void>((r) => setTimeout(r, quick ? 20 : s * 1000));
async function dark(to: number, seconds: number): Promise<void> {
  const a = film.u.uDark.value, t0 = performance.now(), ms = quick ? 30 : seconds * 1000;
  for (;;) { const k = Math.min(1, (performance.now() - t0) / ms); film.u.uDark.value = a + (to - a) * k; if (k >= 1) return; await new Promise((r) => requestAnimationFrame(r)); }
}

// ---------------------------------------------------------------- things in the room

const caster = new THREE.Raycaster();
/** What the picture's own list of things does not hold: about where it is, and how wide of it he may point (radians). The glass lies on the larboard bench. */
const ABOUT: Record<string, { at?: [number, number, number]; wide: number }> = { hole: { wide: 0.10 }, stove: { wide: 0.16 }, spyglass: { at: [-1.16, 2.3, 0.445], wide: 0.13 } };
let over: string | null = null, picked: string | null = null;
const SHIPS = new Set(["flagship", "sloop", "hulk"]);
/** Where Mr Ashby is drawn in his chair, he hides what is behind him, and is not himself a thing to be told of. */
const behindHim = (way: THREE.Vector3): boolean => view === "wide" && (!frame.end || seated) && !!ishim?.(way);
/** The ship that lies that way, if he may be told of her. */
function shipBy(way: THREE.Vector3): string | null { const e = camera.position, s = seen && inInn() ? shipAt(seen, watched, [e.x, e.y, e.z], [way.x, way.y, way.z]) : null; return s && frame.things.some((t) => t.id === s) ? s : null; }
const lies = new WeakMap<Plate, Map<string, THREE.Vector3 | null>>();
/** Which way a thing is from him, wherever its place is written down. */
function wayTo(id: string): THREE.Vector3 | null {
  const of = lies.get(now) ?? new Map<string, THREE.Vector3 | null>(); lies.set(now, of);
  if (SHIPS.has(id)) { const e = camera.position, s = seen && inInn() ? shipsAt(seen, watched, [e.x, e.y, e.z]).find((x) => x.id === id) : undefined, w = s && new THREE.Vector3(...s.way); return w && !behindHim(w) ? w : null; }
  if (!of.has(id)) { const p = now.layout.places[id] ?? (inInn() ? undefined : ABOUT[id]?.at); of.set(id, p ? new THREE.Vector3(...p).sub(now.eye).normalize() : now.towards(id === "spyglass" ? "telescope" : id)); }
  const w = of.get(id)!;
  return w && behindHim(w) && id !== "glass" ? null : w;
}
const seenAt = (way: THREE.Vector3) => { const v = tmp.copy(way).multiplyScalar(2).add(camera.position).project(camera), p = !spying && roomUp() ? album!.inWindow((v.x + 1) / 2, (1 - v.y) / 2) : null; return p ? { ...p, ahead: v.z < 1 } : { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, ahead: v.z < 1 }; };
/** Round the things in the room by the arrows, from left to right. */
function step(by: number): void {
  const all = frame.things.flatMap((t) => { const w = (view !== "window" || AT_WINDOW.has(t.id)) && (!spying || SHIPS.has(t.id)) ? wayTo(t.id) : null, p = w && (spying ? { x: w.x * 1e4, y: 1, ahead: true } : seenAt(w)); return p && p.ahead && (spying || p.x > 0) && p.y > 0 && (spying || p.x < innerWidth) && p.y < innerHeight ? [{ id: t.id, x: p.x }] : []; }).sort((a, b) => a.x - b.x);
  if (!all.length) return;
  const i = all.findIndex((t) => t.id === (picked ?? lately));
  picked = lately = all[(i < 0 ? (by > 0 ? 0 : all.length - 1) : i + by + all.length) % all.length]!.id;
}
let lately = "";
function label(words: string, x: number, y: number): void { const l = $("label"); if (l.textContent !== words) l.textContent = words; l.style.opacity = words ? "1" : "0"; if (words) { const half = l.offsetWidth / 2 + 12; l.style.left = `${Math.max(half, Math.min(innerWidth - half, x))}px`; l.style.top = `${y}px`; } }
function thingAt(x: number, y: number): string | null {
  if (spying) return null;
  const p = album?.showing ? album.inPicture(x, y) : null;
  if (p && !roomUp()) return !frame.end && glassAt(album!.showing!, p) ? "spyglass" : null;
  if (!lookable() || !(p || settled()) || (p && album!.showing === "ashby-inn" && isHim(p))) return null;
  caster.setFromCamera(p ? new THREE.Vector2(p.x * 2 - 1, 1 - p.y * 2) : new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
  const way = caster.ray.direction;
  if (behindHim(way)) return null;
  const got = now.at(way), hit = got === "telescope" ? "spyglass" : got;
  if (!hit || hit === "window") { const s = shipBy(way); if (s) return s; }
  if (view === "window") return hit === "spyglass" ? hit : null;
  // The panes are nothing in the picture, and are the window all the same.
  if (!hit && inInn() && way.y > 0) { const k = (OPENING.y - camera.position.y) / way.y, x = camera.position.x + way.x * k, z = camera.position.z + way.z * k; if (x > OPENING.x0 && x < OPENING.x1 && z > OPENING.z0 && z < OPENING.z1) return "window"; }
  if (hit && frame.things.some((t) => t.id === hit)) return hit;
  for (const [k, { at, wide }] of Object.entries(ABOUT)) {
    const p = now.layout.places[k] ?? (inInn() ? undefined : at);
    if (p && frame.things.some((t) => t.id === k) && way.angleTo(tmp.set(...p).sub(camera.position)) < wide) return k;
  }
  return null;
}
async function look(id: string): Promise<void> {
  const t = frame.things.find((x) => x.id === id);
  if (!t) return;
  if (id === "spyglass" && album?.showing) { void spyPainted(true); return; }
  if (id === "spyglass" && view === "window") { void spy(true); return; }
  if (inInn()) { if (id === "window" && !album) { await goTo("window", 2.6); atWindow(true); return; } tell(t.words); return; }
  if (id === "list" && frame.list?.length) { $("label").style.opacity = "0"; void takeUp(t.words); return; }
  lines(t.words);
  $("label").style.opacity = "0";
  if (id !== "hole") return;
  onward(null);
  await goTo("hole", 2.8);
  onward("Go back to the table", () => { onward(null); lines(); void goTo("wide", 2.2).then(() => { onward(AFTER.about!); }); });
}

let asideFor: ReturnType<typeof setTimeout> | undefined;
function tell(words: string, seconds = 7): void { $("aside").textContent = curled(words); clearTimeout(asideFor); asideFor = setTimeout(() => { $("aside").textContent = ""; }, seconds * 1000); }

/** The landlord's glass, at the window: the harbour some six times nearer, in a round field that goes where he points it. */
let spying = false;
const AT_WINDOW = new Set([...SHIPS, "spyglass"]), lookable = (): boolean => !!now && moved >= 1 && (view === "wide" ? inInn() || frame.beat === "about" : view === "window" && inInn()) && (!album?.showing || spying || roomUp());
const aim = { yaw: 6, pitch: -4, told: "", since: 0, held: true }, GLASS = { fov: 7.6, yaw: [-29, 27], pitch: [-9.5, 3] } as const;
async function spy(up: boolean): Promise<void> {
  if (up === spying || view !== "window" || moved < 1 || $("spy").hidden) return;
  $("spy").hidden = true;
  await dark(1, 0.3);
  // It is found on the ship he was looking at, or on the one that nobody can help seeing.
  if (up) { const w = wayTo(over && SHIPS.has(over) ? over : seen === "quiet" ? "sloop" : "flagship") ?? wayTo("sloop"); if (w) { aim.yaw = THREE.MathUtils.radToDeg(Math.atan2(w.x, w.y)) - 3; aim.pitch = THREE.MathUtils.radToDeg(Math.asin(w.z)); } Object.assign(aim, { told: "", since: 0, held: true }); }
  spying = up; picked = over = null; label("", 0, 0); $("aside").textContent = "";
  film.u.uSpy.value = up ? 1 : 0; document.body.classList.toggle("spying", up);
  sound.rustle(0.03, 1400, 0.3);
  $("spy").textContent = up ? "Put the glass down" : "Take up the glass"; $("spy").hidden = false;
  await dark(0, 0.5);
}
/** The same from the painting of the room, by the glass that lies on its sill: it goes to his eye, and the harbour in it is alive (the user, 2026-12-24). */
let raising = false;
async function spyPainted(up: boolean): Promise<void> {
  if (up === spying || raising || !album?.showing) return;
  // Where the harbour is not drawn he is told what is to be seen with it.
  if (up && bare) { tell(frame.things.find((t) => t.id === "spyglass")?.words ?? ""); return; }
  raising = true;
  try {
    const t = over && SHIPS.has(over) ? over : seen === "quiet" ? "sloop" : "flagship";
    if (up) { await album.dark(1, 0.35); album.aside(true); film.u.uDark.value = 1; } else await dark(1, 0.3);
    label("", 0, 0); $("aside").textContent = ""; picked = over = null; from = null; now = undefined as unknown as Plate;
    await goTo(up ? "window" : "wide"); spying = up;
    document.body.classList.toggle("standing", up); document.body.classList.toggle("spying", up); film.u.uSpy.value = up ? 1 : 0; $("spy").textContent = "Put the glass down"; $("spy").hidden = !up;
    if (up) { draw(0.01); const w = wayTo(t) ?? wayTo("sloop"); if (w) { aim.yaw = THREE.MathUtils.radToDeg(Math.atan2(w.x, w.y)) - 3; aim.pitch = THREE.MathUtils.radToDeg(Math.asin(w.z)); } Object.assign(aim, { told: "", since: 0, held: true }); }
    sound.rustle(0.03, 1400, 0.3);
    if (up) await dark(0, 0.5); else { album.aside(false); await album.dark(0, 0.5); }
  } finally { raising = false; }
}
$("spy").onclick = () => { void (album?.showing ? spyPainted(!spying) : spy(!spying)); };
/** What is in the middle of the glass: named at once, and told of when he has held it there a little. */
function inGlass(dt: number): void {
  const id = shipBy(tmp.set(0, 0, -1).transformDirection(camera.matrixWorld).clone()), t = frame.things.find((x) => x.id === id);
  if (over !== id) { over = id; aim.since = 0; }
  label(t?.name ?? "", innerWidth / 2, innerHeight * 1.03);
  if (t && aim.told !== t.id && (aim.since += dt) > 0.7) { aim.told = t.id; tell(t.words, 9); }
}
/** Got up and gone to the window, or back at the table. */
function atWindow(there: boolean): void {
  const b = $<HTMLButtonElement>("stand");
  $("spy").hidden = !there || !frame.things.some((t) => t.id === "spyglass"); $("spy").textContent = "Take up the glass";
  b.hidden = !!album && !there || !!album && !!frame.end; b.textContent = there ? "Sit down again" : "Stand at the window";
  b.onclick = () => { if (moved < 1 || spying) return; $("spy").hidden = true; const go = view === "wide"; b.hidden = true; void goTo(go ? "window" : "wide", 2.6).then(() => atWindow(go)); };
  document.body.classList.toggle("standing", there);
}

/** Where on the letter the pointer is, in widths of it; `far` if it need not be on the sheet at all. */
function onSheet(e: PointerEvent, far = false): { x: number; y: number } | null {
  if (!(frame?.own || frame?.beat === "whole") || view !== "paper" || moved < 1) return null;
  const sheet = now.scene.children.find((o) => o.renderOrder === 2);
  if (!sheet) return null;
  caster.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  const uv = caster.intersectObject(sheet)[0]?.uv;
  return uv ? { x: uv.x, y: uv.y * letterInk.ratio } : far ? { x: e.clientX < innerWidth * 0.35 ? 0 : 1, y: desk.editing.caretY } : null;
}
/** Read over, a matter may be pressed to be mended: the number of the choice that mends it. */
function mendAt(e: PointerEvent): number {
  if (frame?.beat !== "whole" || waiting || !letterInk.done) return 0;
  const at = onSheet(e), k = at ? desk.matterAt(at.y) : -1, mends = (frame.choices ?? []).map((c, i) => [c, i + 1] as const).filter(([c]) => /^\(?Mend\b/.test(c));
  return k < 0 ? 0 : mends[k]?.[1] ?? 0;
}
renderer.domElement.addEventListener("pointerdown", (e) => {
  const mend = e.button === 0 ? mendAt(e) : 0;
  if (mend) { e.preventDefault(); chooseNumber(mend); return; }
  const at = onSheet(e);
  if (!at || e.button !== 0 || !desk.editing.active) return;
  e.preventDefault();
  desk.editing.press(at.x, at.y, e.timeStamp - pressed.t < 400 && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 5 ? ++pressed.n : (pressed.n = 1), e.shiftKey);
  Object.assign(pressed, { t: e.timeStamp, x: e.clientX, y: e.clientY });
  renderer.domElement.setPointerCapture(e.pointerId);
});
const pressed = { t: 0, x: 0, y: 0, n: 0 };
// The field keeps the keys when the paper is pressed.
renderer.domElement.addEventListener("mousedown", (e) => { if (frame?.own && !inInn()) e.preventDefault(); });
addEventListener("pointerup", () => desk.editing.release());

// What comes up under a pointer that lies still has not been pointed at.
new MutationObserver(() => document.body.classList.add("resting")).observe($("choices"), { childList: true });
addEventListener("pointermove", (e) => {
  if (Math.hypot(e.movementX, e.movementY) > 0) document.body.classList.remove("resting");
  if (e.buttons & 1) { const at = onSheet(e, true); if (at) desk.editing.drag(at.x, at.y); }
  // Over the talk's words he keeps his eyes on the table and the harbour, and does not turn to the wall behind the words.
  const words = frame && inInn() && view === "wide" && e.clientX > innerWidth - $("words").offsetWidth * 0.9;
  point.x = words ? 0 : (e.clientX / innerWidth) * 2 - 1; point.y = words ? 0 : (e.clientY / innerHeight) * 2 - 1;
  over = frame && now ? thingAt(e.clientX, e.clientY) : null;
  if (spying) { aim.held = false; picked = null; return; }
  picked = null; Object.assign(resting, { x: e.clientX, y: e.clientY, at: performance.now() });
  label(over ? frame.things.find((t) => t.id === over)!.name : "", e.clientX, e.clientY);
  const mend = !over && now && mendAt(e) > 0;
  if (mend) label("mend this", e.clientX, e.clientY);
  renderer.domElement.style.cursor = over || mend ? "pointer" : desk.editing.active && onSheet(e) ? "text" : "";
});
/** Where the pointer lies, and since when. The view turns after it, and what comes under it then is what he points at; but not what comes there long after. */
const resting = { x: 0, y: 0, at: -1e9 };
function pointing(): void {
  if (!frame || !now) return;
  if (spying) return;
  const choosing = lookable();
  if (picked) { const w = choosing ? wayTo(picked) : null; if (!w) { picked = null; label("", 0, 0); return; } const p = seenAt(w); label(frame.things.find((t) => t.id === picked)?.name ?? "", p.x, p.y); return; }
  if (performance.now() - resting.at > 2500 || !choosing || over) return;
  over = thingAt(resting.x, resting.y);
  if (over) { label(frame.things.find((t) => t.id === over)!.name, resting.x, resting.y); renderer.domElement.style.cursor = "pointer"; }
}
/** The words of a talk made smaller, if they must be, to go into the window. */
function fit(): void { const w = $("words"); w.style.fontSize = ""; for (let k = 0.93; k > 0.72 && w.scrollHeight > w.clientHeight + 1; k -= 0.03) w.style.fontSize = `${k - 0.03}em`; }
addEventListener("resize", () => { if (frame && inInn()) fit(); });
renderer.domElement.addEventListener("pointerleave", () => { resting.at = -1e9; });
renderer.domElement.addEventListener("click", (e) => { const t = over ?? thingAt(e.clientX, e.clientY); if (t) void look(t); else if (!letterInk.done) hurry = 14; else if (view === "wide" && frame.beat === "about") lines(...frame.lines); });
/** One step back, from wherever he is; nothing he has written is lost by it. */
function back(): void {
  if (!$("plain").hidden) $("read").click();
  else if (spying) $("spy").click();
  else if (inInn()) { if (view === "window" && !$("stand").hidden) $("stand").click(); }
  else if (view === "hole" || holding) { if (!$("on").hidden) $("on").click(); }
  else if (frame.asks && !waiting) desk.back();
}
// Held down, or struck again before he can have seen what it would do, Enter does nothing.
addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && !(e.target instanceof HTMLTextAreaElement) && letterInk.done && (e.repeat || performance.now() - shown < unseen)) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Escape" && frame && !(e.target as HTMLElement).matches?.("#own")) { e.preventDefault(); back(); return; }
  if (e.target instanceof HTMLTextAreaElement) return;
  if (!$("plain").hidden && e.key !== "t" && e.key !== "m") return;
  if (/^Arrow(Left|Right)$/.test(e.key) && lookable()) { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); return; }
  const rows = [...document.querySelectorAll<HTMLButtonElement>("#choices button:not(.change)")];
  if (/^Arrow(Up|Down)$/.test(e.key) && rows.length && !READING.has(frame.beat) && !(inInn() && view !== "wide")) { e.preventDefault(); const i = rows.indexOf(document.activeElement as HTMLButtonElement), by = e.key === "ArrowDown" ? 1 : -1; rows[i < 0 ? (by > 0 ? 0 : rows.length - 1) : (i + by + rows.length) % rows.length]!.focus(); return; }
  if (e.key === "Enter" && picked && !spying) { e.preventDefault(); const t = picked; picked = null; label("", 0, 0); void look(t); return; }
  if (e.key === "Enter" && spying) { e.preventDefault(); return; }
  if (e.key === "Enter" && inInn() && view === "window" && !$("stand").hidden && $("on").hidden) { e.preventDefault(); $("stand").click(); return; }
  // A choice may put him to writing, and the figure pressed is not the first thing he writes.
  if (/^[1-9]$/.test(e.key)) { e.preventDefault(); chooseNumber(Number(e.key)); }
  else if (e.key === "g" && frame && inInn() && (view === "window" || (album?.showing && !frame.end))) $("spy").click();
  else if (e.key === "m") $("mute").click();
  else if (e.key === "t") $("read").click();
  else if (e.key === "Enter" && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); if (!letterInk.done) hurry = 14; else if (!$("on").hidden) $("on").click(); else if (!$("card").classList.contains("gone")) $("begin").click(); }
});
$("mute").onclick = () => { sound.mute(!sound.muted); $("mute").textContent = sound.muted ? "Sound off" : "Sound on"; $("mute").setAttribute("aria-pressed", String(sound.muted)); };
$("read").onclick = () => { const p = $("plain"); if (inInn()) p.querySelector("pre")!.replaceChildren(...(frame.log?.length ? Talk.log(frame) : ["Nothing has been said yet."])); p.hidden = !p.hidden; if (p.hidden) $("read").blur(); else p.focus(); $("read").textContent = p.hidden ? (inInn() ? "What was said" : "Words") : "Back"; $("read").setAttribute("aria-pressed", String(!p.hidden)); };

const STEPS = [["Fold it", "You fold it in three, and turn in the ends."], ["Melt the wax", ""], ["Put your seal to it", ""], ["Turn it over, and direct it", ""]].map(([act, words]) => ({ act: act!, words: words! }));
const page = { $, button, lines, onward, say };
const desk = new Desk(captainFont as unknown as StrokeFont, HANDS.captain, letterInk, page), talk = new Talk(page);

// ---------------------------------------------------------------- the clock

/** How large it is drawn: whole, or smaller by steps on a machine that cannot keep up; and first what lies out of the window, behind old glass. */
const keeping = { scale: 1, behind: 0, far: 1, late: 0, well: 0, tries: 2 };
function keepUp(dt: number): void {
  // Nor for the drawing of each letter as it is typed, which a smaller picture would not hasten: it would only blur the writing.
  if (loading || desk.asking) { keeping.behind = keeping.late = 0; return; }
  // One that has kept up well for ten seconds is tried again a step larger, twice at the most.
  keeping.well = dt < 1 / 55 && moved >= 1 ? keeping.well + dt : 0;
  if (keeping.well > 10 && keeping.scale < 1 && keeping.tries > 0) { keeping.tries--; keeping.well = 0; keeping.scale = Math.min(1, keeping.scale / 0.78); resize(); }
  // Behind without a break for a second and a half: one picture that was slow to load is no matter.
  keeping.behind = dt > 1 / 24 && moved >= 1 ? keeping.behind + dt : 0;
  keeping.late = dt > 1 / 45 && moved >= 1 ? keeping.late + dt : Math.max(0, keeping.late - dt);
  if (keeping.late > 1.5 && keeping.far > 0.6) { keeping.far *= 0.85; keeping.late = 0; }
  if (keeping.behind > 1.5 && keeping.scale > 0.45) { keeping.scale *= 0.78; keeping.behind = 0; resize(); }
}
/** The harbour in the glass is more than this machine can draw, though the room's trial was well enough: the glass is put down, and not taken up again. */
let heavy = 0;
function givenUp(gone: number): void {
  heavy = spying && !raising && !loading && gone > 0.25 ? heavy + Math.min(gone, 1.1) : 0;
  if (heavy < 3 || !album) return;
  heavy = 0; void spyPainted(false).then(() => { bare = true; tell("(The harbour is more than this computer can draw, so the glass is put down.)", 12); });
}
function resize(): void {
  const r = Math.min(devicePixelRatio, 1.5) * keeping.scale;
  renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false);
  film.size(Math.round(innerWidth * r), Math.round(innerHeight * r));
  camera.aspect = innerWidth / innerHeight;
}
addEventListener("resize", resize);

const windowScene = new THREE.Scene(); windowScene.add(pane.mesh);
const want = { at: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 };
let last = 0, clock = 12;
/** Seen just as the picture was taken, for pictures to be made from it. */
let fixed = false;
export function draw(dt: number): void {
  clock += dt;
  const t = clock;
  if (!now) return;
  wanted(dt, want);
  if (moved < 1) {
    moved = Math.min(1, moved + dt / moveFor);
    const k = ease(moved);
    pose.at.lerpVectors(start.at, want.at, k); pose.q.slerpQuaternions(start.q, want.q, k); pose.fov = start.fov + (want.fov - start.fov) * k;
  } else if (fixed && now.layout.camera.pano) {
    // A wide one, from where a finished picture of it is laid on.
    const f = MIX_FROM[inInn() ? "inn" : "evening"]!, y = THREE.MathUtils.degToRad(f.yaw), a = THREE.MathUtils.degToRad(f.pitch), way = tmp.set(Math.sin(y) * Math.cos(a), Math.cos(y) * Math.cos(a), Math.sin(a));
    pose.fov = f.fov; pose.at.set(...f.at); pose.q.setFromRotationMatrix(m4.lookAt(pose.at, way.add(pose.at), camera.up));
  } else if (fixed) { Object.assign(pose, { fov: now.fov }); pose.at.copy(now.eye); pose.q.setFromRotationMatrix(m4.set(...(now.layout.camera.matrix.flat() as Parameters<THREE.Matrix4["set"]>)));
  } else { pose.at.copy(want.at); pose.q.copy(want.q); pose.fov = want.fov; from = null; }
  camera.position.copy(pose.at); camera.quaternion.copy(pose.q); camera.fov = pose.fov;
  // Under a painting nothing is drawn; and what is pointed at is found by the eye that the painting was made from.
  const painted = bare || !!album?.covers;
  if (painted) { const f = OPENINGS["ashby-inn"]!, y = THREE.MathUtils.degToRad(f.yaw), a = THREE.MathUtils.degToRad(f.pitch); camera.position.set(0, 0, 1.2); camera.fov = f.fov; camera.aspect = 16 / 9; camera.up.set(0, 0, 1); camera.lookAt(Math.sin(y) * Math.cos(a), Math.cos(y) * Math.cos(a), 1.2 + Math.sin(a)); } else camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  light(t, dt);
  pointing();
  if (spying) { inGlass(dt); (pane.u.uDust!.value as THREE.Vector3).set(0, 0, 0); if (mirrored) mirrored.mesh.visible = false; }
  pane.u.uBend!.value = spying ? 0 : 1; pane.u.uGain!.value = spying ? 1.7 : 1;
  // The pen, once he has bent over the paper.
  if (moved > 0.9 && view === "paper") {
    const nib = letterInk.write(dt * hurry * (quick ? 60 : 1), HANDS[writing]);
    sound.nib(!!nib?.down && hurry < 5);
    // Told once, when he has watched it a little: he need not wait for the pen.
    if (nib && !hurried && waiting && writing === "captain" && (penned += dt) > 1.6) { hint("Enter, or a press on the paper, hurries the pen."); if (hurry > 5) { hurried = true; hint(""); } }
    if (desk.asking || desk.editing.writing) sound.nib(desk.editing.tick(dt * (quick ? 60 : 1)));
  } else if (!directing) sound.nib(false);
  if (directing && view === "cover") {
    const nib = coverInk.write(dt * (quick ? 60 : 1), HANDS.captain);
    sound.nib(!!nib?.down);
    if (coverInk.done) { directing = false; sealing(SEALING.length); }
  }
  if (waiting && moved >= 1 && letterInk.done) { waiting = false; offer(); }

  if (painted) { for (const h of port!.sounds?.(watched, watched + dt, hours.hour) ?? []) sound.heard(h); watched += dt; return; }
  sea.u.uEye.value.copy(camera.position);
  const out = now.layout.places.hole;
// The way out to it is the outer hole, in her stern, a bread-room's length behind the one in the bulkhead.
  if (out) { tmp.set(out[0] + 0.02, out[1] + 2.1, out[2] + 0.05).sub(camera.position).normalize(); sea.u.uWay.value.set(tmp.x, tmp.y, tmp.z, 0.14); }
  sea.u.uInvPV.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
  film.u.uTime.value = t;
  film.begin();
  if (!inInn()) renderer.render(outside, camera);
  else {
    for (const h of port!.sounds?.(watched, watched + dt, hours.hour) ?? []) sound.heard(h);
    watched += dt;
    // Drawn through its own camera, a little wider than his view, and only as large as the screen.
    const w = Math.round(renderer.domElement.width * keeping.far), h = Math.round(renderer.domElement.height * keeping.far);
    beyond.copy(camera, false); beyond.near = 1; beyond.far = 30000; beyond.updateProjectionMatrix(); beyond.updateMatrixWorld();
    const at = renderer.getRenderTarget();
    pane.u.tOut!.value = port!.draw(beyond, watched, hours.hour, dt, w, h);
    renderer.setRenderTarget(at); renderer.autoClear = false;
    (pane.u.uSize!.value as THREE.Vector2).set(film.u.uSize.value.x, film.u.uSize.value.y);
    renderer.render(windowScene, camera);
  }
  // The view he is leaving and the view he is coming to. The room lies under all the way; the near picture melts in over it as
  // he comes to it, and out of it as he goes, for it does not fill the eye until he is there.
  const show = (p: Plate, fade: number, melt = 0) => { p.fade.value = fade; p.melt.value = melt; if (fade > 0) { renderer.clearDepth(); renderer.render(p.scene, camera); } };
  const isWide = (p: Plate) => p.layout.camera.pano !== undefined;
  // Between the room and the paper his eye has nothing to rest on, and finds its focus as he comes there: the pictures, seen from between the places they were made from, are stretched.
  { const off = from && isWide(from) !== isWide(now) ? Math.min(1, camera.position.distanceTo(isWide(from) ? from.eye : now.eye) / 0.13) * Math.min(1, camera.position.distanceTo(isWide(from) ? now.eye : from.eye) / 0.12) : 0; film.u.uSoft.value = MIXED && view !== "hole" ? 0.75 * ease(off) : 0; }
  if (spying) { /* nothing of the room is in the glass */ }
  else if (from && isWide(from) !== isWide(now)) {
    const going = isWide(from), m = going ? moved : 1 - moved, room = going ? from : now, near = going ? now : from;
    show(room, 1 - ease((m - 0.86) / 0.14));
    // The sea stands behind the hole from when the hole is seen, and not the wall it was cut in.
    if ((going ? view : "") === "hole" || near === plates.get(nameOf("hole"))) { sea.u.uOver.value = ease((m - 0.40) / 0.30); if (sea.u.uOver.value > 0) renderer.render(outside, camera); sea.u.uOver.value = 0; }
    show(near, ease((m - 0.40) / 0.34), 1 - ease((m - 0.80) / 0.20));
  } else {
    const f = from ? ease((moved - 0.38) / 0.34) : 1;
    if (from && f < 1) show(from, 1);
    show(now, f);
  }
  if (view === "wide" || moved < 0.45) renderer.render(living, camera);
  film.end();
}
function tick(ms: number): void {
  // A page that was put aside for a while goes on from where it was; one that is only slow keeps the time.
  const gone = (ms - last) / 1000, away = gone > 4, still = query.has("still");
  last = ms;
  if (!still && !away) keepUp(gone);
  if (!still) givenUp(gone);
  draw(away ? 0.05 : gone);
  if (!still) requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- beginning

/** Where on the window a place in the text is, for the trial's own checks. */
function placeOf(o: number): { x: number; y: number } {
  const s = desk.editing.spot(o), g = now.layout.papers.letter!, i = Math.round(s.x * g.nx), j = Math.round((1 - (s.y - 0.008) / letterInk.ratio) * g.ny);
  const at = (i: number, j: number) => new THREE.Vector3(...g.points[j * (g.nx + 1) + i]!);
  const v = at(i, j).addScaledVector(at(i + 1, j).sub(at(i, j)), s.x * g.nx - i).addScaledVector(at(i, j + 1).sub(at(i, j)), (1 - (s.y - 0.008) / letterInk.ratio) * g.ny - j).project(camera);
  return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
}

/** Said once, on the title, and not in the scene: who reads what he writes himself. */
const JEV = "What you write in your own words is sent to Jev, a service that reads it, so that it can be answered. The wordings you are offered are sent to nobody.";
const NOBODY = "There is nobody here to read words of your own, so you will choose from what you are offered each time.";
/** And why the harbour is not to be seen, with the way to have it all the same. */
function slowly(): void {
  const p = document.createElement("p"), a = document.createElement("a"), q = new URLSearchParams(location.search); q.set("whole", "");
  a.href = `?${q.toString().replace(/=(?=&|$)/g, "")}`; a.textContent = "Draw it all the same";
  p.id = "slow"; p.append("This computer draws slowly: the browser seems to have no graphics card to use. So the talk is told in its paintings alone, and the harbour is not seen through the glass. ", a, " (it may take a minute to open)."); $("notice").after(p);
}
async function begin(): Promise<void> {
  resize();
  await ask(meeting === null ? `evening/new?day=${day}` : `evening/new?talk=${encodeURIComponent(meeting)}`);
  if (career) { inWordsLink(); keepWith("inn", () => (busy || frame.end || !$("choices").children.length ? null : id)); }
  if (trial === "letter") { const base = frame; standin = letter({ ...base, steps: base.steps ?? STEPS, cover: base.cover ?? ["To", "Admiral Sir Edmund Carrow, K.B.", "Plymouth"] }); let k = 0; const real = standin; standin = (l) => (k++ < 1 ? { ...base, beat: "about", lines: ["The clerk has laid out paper, and waits."] } : real(k === 2 ? "" : l)); await ask(""); }
  if (trial === "talk") { standin = talkStandin(frame); await ask(""); }
  if (inInn()) { bare = !!album && alone(query, cardName(renderer.getContext() as WebGL2RenderingContext), drawingTrial); port = bare ? nothing : await harbour(renderer, MIXED ? "mix/inn-roofs.webp" : undefined); hours.set(frame, true); $("read").textContent = "What was said"; }
  const wide = await load(nameOf("wide"));
  lantern = inInn() ? null : await Lantern.load("plates/lantern").catch(() => null);
  if (lantern) living.add(lantern.group);
  if (inInn() && wide.layout.places.flame) {
    // The flame given back by the dark glass behind it.
    const f = new THREE.Vector3(...wide.layout.places.flame); mirrored = new Flame(f.clone().setY(2 * OPENING.y - f.y).add(new THREE.Vector3(0, 0, -0.0065))); windowScene.add(mirrored.mesh); mirrored.mesh.renderOrder = 1;
  }
  if (wide.layout.places.flame) { candle = new Flame((mixFlame ?? new THREE.Vector3(...wide.layout.places.flame)).clone().add(new THREE.Vector3(0, 0, -0.0065))); living.add(candle.mesh); }
  list();
  if (inInn()) table = first();
  await goTo("wide");
  film.u.uDark.value = 1;
  // The words' side of the window is dark from the first, and the painting lies where it will lie when he speaks: it does not jump when he does (the user, 2026-12-24).
  if (album) { document.body.classList.add("talking"); document.body.classList.toggle("light", hours.hour < 16.7); await album.show("ashby-inn", 0.01); }
  requestAnimationFrame(tick);
  const b = $<HTMLButtonElement>("begin");
  if (inInn()) $("cardline").textContent = "At the Fountain";
  $("notice").textContent = fromLetter ? "" : live ? JEV : NOBODY;
  if (bare) slowly();
  b.disabled = false; b.textContent = inInn() ? "Go up" : "Go below"; b.focus();
  b.onclick = () => {
    sound.start(); if (inInn()) sound.inn(); else sound.place({ day: false, pumps: frame.room.pumps });
    $("card").classList.add("gone"); b.blur(); album?.again();
    if (album) { void dark(0, 1.2); void show(null); } else void dark(0, 3.2).then(() => show(null));
  };
  // The views to come, fetched while he looks about him.
  if (!bare) for (const v of inInn() ? (["window", "wide", "wide-first"] as const) : (["paper", "hole", ...SEALING] as const)) if (v !== "hole" || frame.room.hole) await load(inInn() ? `inn-${v}` : nameOf(v as View)).catch((e) => console.warn(String(e)));
}
Object.assign(window, { scene: { album, get spying() { return spying; }, photograph: (v: Place, hour: number, s: number) => photograph(renderer, port!, v, hour, s), draw, keeping, sound, film, lamps, TINT, look, goTo, gaze, pose, desk, talk, hours, INN, pane, get harbour() { return port; }, watch(s: number) { watched = s; }, /** The room from its own place, held still and as wide as is asked, to be painted from (openings.ts). */ wide(f: Partial<From>) { Object.assign(MIX_FROM.inn!, f); fixed = true; }, inks: () => [letterInk.texture.image, desk.editing.ink.image], async still(name: string) { const p = await load(name); from = null; now = p; moved = 1; view = "paper"; fixed = true; for (const o of p.scene.children) if (o.renderOrder === 2) o.visible = false; return p.layout.size; }, goHour(h: number) { hours.hour = h; hours.set({ ...frame, hour: h }, true); }, placeOf, placesOf: () => Object.fromEntries(frame.things.flatMap((t) => { const w = wayTo(t.id); return w ? [[t.name, (({ x, y }) => ({ x, y }))(seenAt(w))]] : []; })), get frame() { return frame; }, get done() { return letterInk.done; }, point, get moved() { return moved; }, get view() { return view; }, get ready() { return !$("on").hidden || document.querySelectorAll("#choices button").length > 0; } } });
begin().catch((e: unknown) => { $("cardline").textContent = `It would not open: ${String(e)}`; console.error(e); });
