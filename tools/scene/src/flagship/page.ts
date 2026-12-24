/** The trial page of the talk in the great cabin (docs/design/the-admirals-cabin.md, T213): `flagship.html?day=creditable&ashby=named`. Nothing here is the game's. */
import * as THREE from "three";
import { Film } from "../film.ts";
import { curled } from "../frame.ts";
import { harbour } from "../inn.ts";
import { lamps, LIGHTS, Plate, type Light } from "../plate.ts";
import { CabinSound } from "../sound.ts";
import { Man } from "../man.ts";
import { photograph, type Place } from "../panes.ts";
import { Album } from "../album.ts";
import { CARROW_ROOMS, CARROW_STILLS, carrowStill, TO_THE_WINDOWS } from "../stills.ts";
import { begin, frameOf, say, type Talk } from "./talk.ts";
import { DAYS, GIVES, type Look, type Way } from "./words.ts";

const query = new URLSearchParams(location.search), $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, quick = query.has("quick"), still = query.has("still");
const pick = <T extends string>(name: string, of: readonly T[], or: T): T => of.find((o) => o === query.get(name)) ?? or;
const way: Way = { captain: "Darrow", ship: "Pelican", day: pick("day", DAYS, "creditable"), ashby: pick("ashby", ["named", "leftout", "blamed"] as const, "named") };
/** Ten in the forenoon, the sun coming in on the quarter. She lies off the yard, and her stern looks down the harbour. */
const HOUR = Number(query.get("hour") ?? 10), LIES = { a: 47, d: 432, up: 5.2, bearing: Number(query.get("bearing") ?? 118) };
if (quick) document.body.classList.add("quick");

const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>("room"), antialias: false, powerPreference: "high-performance" });
renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const film = new Film(renderer), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 100), beyond = new THREE.PerspectiveCamera(), sound = new CabinSound();
camera.up.set(0, 0, 1);

// ---------------------------------------------------------------- what lies astern, behind old glass

const astern = { tOut: { value: null as THREE.Texture | null }, uSize: { value: new THREE.Vector2(1, 1) }, uGain: { value: 2.0 }, uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() } };
const outside = new THREE.Scene();
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: astern, vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      precision highp float; varying vec2 vAt; uniform sampler2D tOut; uniform vec2 uSize; uniform float uGain; uniform mat4 uInv; uniform vec3 uEye;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float wave(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y) - 0.5; }
      vec3 unfilm(vec3 y) { y = clamp(y, 0.0, 0.985); vec3 a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y; return (-b + sqrt(max(b * b + 4.0 * a * 0.14 * y, 0.0))) / (2.0 * a) / 1.25; }
      void main() {
        // Where on the glass he looks: the stern stands five metres off. Each pane is waved its own way.
        vec4 q = uInv * vec4(vAt, 0.5, 1.0); vec3 d = q.xyz / q.w - uEye; vec2 g = (uEye + d * (5.0 - uEye.y) / max(d.y, 0.05)).xz;
        vec2 cell = floor(g * vec2(4.6, 3.6)); float s = hash(cell + 3.0) * 40.0, k = 0.5 + hash(cell + 11.0);
        vec2 b = vec2(wave(g * vec2(5.0, 14.0) + s), wave(g * vec2(6.0, 16.0) + s + 9.0));
        vec3 c = texture2D(tOut, clamp(gl_FragCoord.xy / uSize + b * k * vec2(0.0016, 0.0024), 0.001, 0.999)).rgb;
        gl_FragColor = vec4(unfilm(c) * uGain + vec3(0.010, 0.011, 0.012), 1.0);
      }` }));
  m.frustumCulled = false; outside.add(m); }

// ---------------------------------------------------------------- the light

const TINT: Partial<Record<Light, [number, number, number]>> = { sky: [4.8, 5.28, 5.88], sun: [0.8, 0.576, 0.336], hole: [3.2, 3.6, 3.8], candle: [9, 5.04, 2.16] };
/** How strongly the room's lights tell on him, whose pictures were made by other lamps than hers. */
const ON_HIM = { sky: 0.10, sun: 1, lamp: 0.07 };
/** Less coloured on him than on his table: his hair is white. */
const LAMP_ON_HIM: [number, number, number] = [4.9, 4.6, 4.2];
const on = new THREE.Vector3();
function light(t: number): void {
  // Thin cloud goes over the sun, slowly; the water's light on the deckhead is never quite still.
  const cloud = still ? 1 : 0.80 + 0.20 * Math.sin(t * 0.11 + 1.2) * Math.sin(t * 0.047 + 0.4), water = still ? 1 : 1 + 0.07 * Math.sin(t * 1.9) + 0.05 * Math.sin(t * 3.1 + 1.0), flame = still ? 1 : 1 + 0.012 * Math.sin(t * 5.3) + 0.010 * Math.sin(t * 8.9 + 2.0);
  const how: Partial<Record<Light, number>> = { sun: cloud, sky: 0.94 + 0.06 * cloud, hole: water, candle: flame };
  LIGHTS.forEach((l, i) => lamps.uTint.value[i]!.set(...(TINT[l] ?? [0, 0, 0])).multiplyScalar(how[l] ?? 0));
  man?.lit((l) => { const g: Light = l === "lamp" ? "candle" : (l as Light); return on.set(...(l === "lamp" ? LAMP_ON_HIM : TINT[g]!)).multiplyScalar(ON_HIM[l as keyof typeof ON_HIM] * how[g]!); });
}

// ---------------------------------------------------------------- his eye

/** Where he looks: a little to the right of Sir Edmund, whose place is the clear side of the words. */
const LOOK = { yaw: 9.5, pitch: -4.5, fov: 42 }, point = { x: 0, y: 0 }, gaze = { x: 0, y: 0 }, orders = { over: 0, to: 0 };
addEventListener("pointermove", (e) => { point.x = (e.clientX / innerWidth) * 2 - 1; point.y = (e.clientY / innerHeight) * 2 - 1; });
let room: Plate | null = null, given: Plate | null = null, man: Man | null = null, port: Awaited<ReturnType<typeof harbour>> | null = null, clock = 40, last = 0, scale = 1, slow = 0;
function resize(): void {
  const r = Math.min(devicePixelRatio, 1.5) * scale; renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false);
  film.size(Math.round(innerWidth * r), Math.round(innerHeight * r)); camera.aspect = innerWidth / innerHeight;
}
addEventListener("resize", resize);

function draw(dt: number): void {
  if (!room || !man || !port) return;
  clock += dt; const t = clock, k = 1 - Math.exp(-dt * 1.6), rad = THREE.MathUtils.degToRad;
  gaze.x += (point.x - gaze.x) * k; gaze.y += (point.y - gaze.y) * k; orders.over += Math.sign(orders.to - orders.over) * Math.min(Math.abs(orders.to - orders.over), dt / 0.9);
  // Upright windows and small ones see him nearer the middle.
  const narrow = Math.max(0, Math.min(1, (1.7 - camera.aspect) / 0.6)), yaw = rad(LOOK.yaw * (1 - 0.6 * narrow) + (still ? 0 : gaze.x * 1.6 + 0.10 * Math.sin(t * 0.31))), pitch = rad(LOOK.pitch - (still ? 0 : gaze.y * 1.0 + 0.08 * Math.sin(t * 0.23)) - 2.2 * orders.over);
  camera.fov = LOOK.fov; camera.position.copy(room.eye); if (!still) camera.position.add(new THREE.Vector3(gaze.x * 0.004, 0, 0.0015 * Math.sin(t * 1.25)));
  camera.lookAt(camera.position.x + Math.sin(yaw) * Math.cos(pitch), camera.position.y + Math.cos(yaw) * Math.cos(pitch), camera.position.z + Math.sin(pitch));
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); light(t); man.tick(t, dt);
  film.u.uTime.value = t; film.begin();
  const at = renderer.getRenderTarget(), w = renderer.domElement.width, h = renderer.domElement.height;
  beyond.copy(camera, false); beyond.near = 1; beyond.far = 30000; beyond.updateProjectionMatrix(); beyond.updateMatrixWorld();
  astern.tOut.value = port.draw(beyond, t, HOUR, dt, w, h); renderer.setRenderTarget(at); renderer.autoClear = false;
  astern.uSize.value.copy(film.u.uSize.value); astern.uInv.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); astern.uEye.value.copy(camera.position);
  renderer.render(outside, camera);
  const show = (p: Plate, fade: number) => { p.fade.value = fade; if (fade > 0) { renderer.clearDepth(); renderer.render(p.scene, camera); } };
  show(room, 1); if (given && orders.over > 0) show(given, orders.over);
  renderer.render(man.scene, camera);
  film.end();
}
function tick(ms: number): void {
  const dt = Math.min(0.1, (ms - last) / 1000); last = ms;
  // A machine that cannot keep up is given a smaller picture.
  slow = dt > 1 / 28 ? slow + dt : Math.max(0, slow - dt); if (slow > 2 && scale > 0.5 && !still) { scale *= 0.8; slow = 0; resize(); }
  draw(dt); if (!still) requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- the talk

/** The talk is told in paintings from beginning to end (../stills.ts). The live room, from which that of the cabin was made, is shown only to be photographed (../../openings.ts, ../../panes.ts). */
const LIVE = still || query.get("room") === "live", album = new Album("stills", $("room"));
let talk: Talk = begin(way), hurry: (() => void) | null = null;
const wait = (s: number): Promise<void> => (quick ? Promise.resolve() : new Promise((go) => { const id = setTimeout(done, s * 1000); function done() { clearTimeout(id); hurry = null; go(); } hurry = done; }));
const read = (s: string) => 0.7 + s.length * 0.030;
function line(words: string, cls = ""): void { const p = document.createElement("p"); p.textContent = curled(words); p.className = cls; $("lines").append(p); }
/** What he does himself is told; what he says stands as said. */
const DID: Record<string, string> = { waits: "You wait until he turns round.", sits: "You take the chair." };

async function show(mine?: { act: string; words: string }): Promise<void> {
  const f = frameOf(talk); $("choices").replaceChildren(); $("lines").replaceChildren(); $("on").hidden = true;
  if (mine) line(DID[mine.act] ?? mine.words, DID[mine.act] ? "mine told" : "mine");
  // His answer first, and time to read it and see how he takes it, before he goes on.
  if (f.answer) { void album.show(carrowStill(f.first!, album.had, f.lines[0])); await wait(mine ? 0.5 : 0); for (const l of f.lines.slice(0, f.answer)) { line(l, l.includes("\"") ? "" : "told"); await wait(read(l)); } }
  for (const [i, l] of f.lines.slice(f.answer).entries()) {
    if (f.end && l === GIVES) { orders.to = 1; void album.show("carrow-orders", 2.2); }
    if (f.end && i === f.lines.length - f.answer - 1) { if (album.showing !== "carrow-orders") await album.show("carrow-orders", 2.2); album.glide(TO_THE_WINDOWS, 7); }     // he has gone back to the windows
    if (i === 0 && f.answer && !f.end) void album.show(carrowStill(f.look, album.had));
    line(l, l.includes("\"") ? "" : "told"); await wait(read(l) * 0.8);
  }
  talk.offered.forEach((s, i) => {
    const b = document.createElement("button"), n = document.createElement("b"), take = () => { talk = say(talk, i + 1); void show(s); };
    n.textContent = String(i + 1); b.append(n, curled(s.words)); b.style.animationDelay = `${i * 0.12}s`; b.onclick = take; $("choices").append(b);
  });
  if (f.end) { $("on").hidden = false; $("on").textContent = "Go down to your boat"; $("on").onclick = () => location.reload(); }
}
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key); if (n >= 1 && n <= 3) { ($("choices").children[n - 1] as HTMLElement | undefined)?.click(); return; }
  if (e.key === "m") $("mute").click();
  if ((e.key === "Enter" || e.key === " ") && !(document.activeElement instanceof HTMLButtonElement) && !(document.activeElement instanceof HTMLAnchorElement)) { e.preventDefault(); if (hurry) hurry(); else if (!$("on").hidden) $("on").click(); else if (!$("card").classList.contains("gone")) $("begin").click(); }
});
$("room").addEventListener("click", () => hurry?.());
$("mute").onclick = () => { sound.mute(!sound.muted); $("mute").textContent = sound.muted ? "Sound off" : "Sound on"; $("mute").setAttribute("aria-pressed", String(sound.muted)); };

// ---------------------------------------------------------------- beginning

const AFTER: Record<Way["day"], string> = { notable: "a notable day", creditable: "a creditable day", poor: "a poor day", false: "a letter that was not true", lost: "a ship lost", none: "no letter at all" };
for (const d of DAYS) { const a = document.createElement("a"), q = new URLSearchParams(location.search); q.set("day", d); a.href = `?${q}`; a.textContent = `After ${AFTER[d]}`; if (d === way.day) a.setAttribute("aria-current", "true"); $("days").append(a); }

async function open(): Promise<void> {
  if (!LIVE) await album.show("carrow-cabin", 0.01);
  else { resize();
  [room, man, port] = await Promise.all([Plate.load("plates/flagship-wide"), Man.load("carrow-standing", "standing"), harbour(renderer)]);
  port.set("quiet"); (port as { from?(at: typeof LIES): void }).from?.(LIES);
  draw(0); film.u.uDark.value = 1; requestAnimationFrame(tick); }
  const b = $<HTMLButtonElement>("begin"); b.disabled = false; b.textContent = "Go aft"; b.focus();
  b.onclick = () => {
    sound.start(); sound.place({ day: true, pumps: false }); $("card").classList.add("gone"); b.blur(); album.again();
    const t0 = performance.now(), up = () => { const k = quick ? 1 : Math.min(1, (performance.now() - t0) / 2600); film.u.uDark.value = 1 - k; if (k < 1) requestAnimationFrame(up); }; up();
    void wait(1.4).then(() => show());
  };
  if (LIVE) given = await Plate.load("plates/flagship-wide-orders");
  album.ready([...CARROW_STILLS, ...CARROW_ROOMS]);
  opened = true;
}
let opened = false;
open().catch((e: unknown) => { $("notice").textContent = `The cabin will not open: ${String(e)}`; console.error(e); });
Object.assign(window, { cabin: { photograph: (v: Place, hour: number, s: number) => photograph(renderer, port!, v, hour, s), draw, film, lamps, TINT, ON_HIM, LOOK, LIES, album, get opened() { return opened; }, get man() { return man; }, get port() { return port; }, get talk() { return talk; }, set orders(on: boolean) { orders.over = orders.to = on ? 1 : 0; }, show, answer(n: number) { ($("choices").children[n - 1] as HTMLElement).click(); } } });
