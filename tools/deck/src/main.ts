/**
 * The captain's view (docs/design/the-captains-view.md): the game seen from the quarterdeck of his
 * own ship. It reads only the captain's frame from the /pov channel, which holds nothing he could
 * not see or be told, and the ships' shapes. Orders are typed in the order line and go to the game
 * as if typed at the terminal.
 */
import * as THREE from "three";
import type { PovFrame, SeenThing, Ghost } from "../../../src/present/captain-frame.ts";
import type { ShipShape } from "../../../src/ship/shape.ts";
import { createFeed } from "./feed.ts";
import { fogDensity, horizonDip, lowerGlass, offsetToScene, raiseGlass, relativeBearing, steadyStep, swayFactor, trueBearing, yawOf, type Steadying } from "./geometry.ts";
import { buildShip, type RigState, type SailLook, type ShipModel } from "./ship3d.ts";
import { buildSea, SUN } from "./sea.ts";
import { buildFogWall } from "./fog.ts";
import { buildGhost, buildMark, buildShot, buildSplash, splashAt, type Fadeable } from "./things.ts";
import { compassPoint, slateLines, clockLine, shownIn, gunsOut, WORDS_FILTERS, type WordsFilter } from "./words.ts";
import { rangeWords } from "../../../src/core/distance.ts";
import type { ChartFrame } from "../../../src/present/chart-frame.ts";
import { ChartPage } from "./chart-view.ts";
import { STATIONS, nextStation, stationForKey, weatherSide } from "./stations.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const RAD = Math.PI / 180;
const FOV = 60, GLASS_GAIN = 8;

// --- The scene ---------------------------------------------------------------------------------
const canvas = $<HTMLCanvasElement>("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.3, 120_000);
camera.rotation.order = "YXZ";
const hemi = new THREE.HemisphereLight(0xdfe9f2, 0x2a3a44, 1.6);
const sun = new THREE.DirectionalLight(0xfff3dc, 1.9);
// The sun's shadows, of her own sails, spars and rigging on her deck: a box round her alone.
sun.position.copy(SUN).multiplyScalar(120);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -36; sun.shadow.camera.right = 36; sun.shadow.camera.top = 36; sun.shadow.camera.bottom = -36;
sun.shadow.camera.near = 20; sun.shadow.camera.far = 260;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
scene.add(hemi, sun, sun.target);
const sea = buildSea();
scene.add(sea.sky, sea.mesh);
const fogWall = buildFogWall();
scene.add(fogWall.root);
scene.fog = new THREE.FogExp2(0xbac8d1, fogDensity(7400));
const fogColour = new THREE.Color(0xbac8d1);

// --- What the page holds -----------------------------------------------------------------------
const feed = createFeed();
let shapes: Record<string, ShipShape> = {};
let own: ShipModel | null = null;
const vessels = new Map<string, { model: ShipModel; shape: string; scale: number }>();
const marks = new Map<string, { model: Fadeable; shape: string }>();
const ghosts = new Map<string, ReturnType<typeof buildGhost>>();
const shots: THREE.Mesh[] = [], splashes: THREE.Mesh[] = [];
const words: string[] = [];
let connected = false, renders = 0, framesIn = 0;
let ws: WebSocket | null = null;
/** Where the ship has run through the water since the page opened (m east, m north): for the waves' phase only. */
let run = { east: 0, north: 0, t: -1 };

// --- Looking -----------------------------------------------------------------------------------
const look = { yaw: 0, pitch: -2, glass: false, eyePitch: -2, station: 0, ribbon: true, names: true };
/** The left button held on the picture, and the glass's steadying (geometry.ts, `STEADY`), last stepped at `steadyAt` (wall s). */
let buttonDown = false;
let steady: Steadying = { heldFor: 0, effort: 0 };
let steadyAt = 0;
/** Set when the captain moves with the glass up, so the next picture levels it from the new height of eye. */
let relevel = false;
/** Set when the first frame puts him on the weather side of the quarterdeck, or he has moved before it came. */
let stationChosen = false;

function stationPoint(shape: ShipShape, frame: PovFrame): THREE.Vector3 {
  const L = shape.hull.lwl, B = shape.hull.beam;
  const qd = frame.own.eye;
  // The quarterdeck: abaft the aftmost mast, between it and the taffrail.
  const aftMast = Math.min(...shape.masts.map((m) => m.x));
  const quarterdeck = Math.max(-0.44 * L, Math.min(-0.36 * L, aftMast - 0.12 * L));
  switch (look.station) {
    // Local z is to starboard (ship3d.ts).
    case 0: return new THREE.Vector3(quarterdeck, qd, -0.3 * B);
    case 2: return new THREE.Vector3(-0.47 * L, qd, 0);
    case 3: return new THREE.Vector3(0.37 * L, (shape.hull.raised?.deck ?? shape.hull.deck) + 1.7, 0.15 * B);
    default: return new THREE.Vector3(quarterdeck, qd, 0.3 * B);
  }
}

// --- The game's messages -----------------------------------------------------------------------
function connect(): void {
  const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/pov`;
  ws = new WebSocket(url);
  ws.onopen = () => { connected = true; status(); };
  ws.onclose = () => { connected = false; status(); setTimeout(connect, 1500); };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(String(ev.data)) as { type: string; [k: string]: unknown };
    if (msg.type === "shapes") shapes = msg.shapes as Record<string, ShipShape>;
    else if (msg.type === "pov") {
      framesIn++;
      const frame = msg.frame as PovFrame;
      // He comes on deck on the weather side of the quarterdeck.
      if (!stationChosen) { look.station = weatherSide(frame.wind.apparentAngle); stationChosen = true; }
      feed.push(frame, msg.rate as number, msg.paused as boolean);
    }
    else if (msg.type === "log") {
      // On connecting the server tells the page everything said so far: it replaces what the page had.
      if (msg.backlog) { words.length = 0; $("words").replaceChildren(); }
      addWords(msg.lines as string[], msg.kinds as string[] | undefined);
    }
    else if (msg.type === "chart") chartPage.set(msg.chart as ChartFrame);
    else if (msg.type === "hello") { clearWorld(); }
  };
}

function send(line: string): void {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "command", line }));
}

function status(): void {
  const el = $("conn");
  el.textContent = connected ? "on deck" : "no game: start it with --viz";
  el.className = connected ? "ok" : "bad";
}

/** Lines for the officers' words, each with who it is from (the server's kinds; the page's own notes are the ship's). */
function addWords(lines: string[], kinds?: string[]): void {
  const box = $("words");
  lines.forEach((l, i) => {
    if (!l.trim()) return;
    words.push(l);
    const p = document.createElement("p");
    p.textContent = l;
    p.dataset.kind = kinds?.[i] ?? "ship";
    if (l.startsWith("> ")) p.className = "typed";
    p.hidden = !shownIn(wordsFilter, p.dataset.kind);
    box.appendChild(p);
  });
  while (box.childElementCount > 500) box.firstElementChild!.remove();
  $("log").hidden = box.childElementCount === 0;
  box.scrollTop = box.scrollHeight;
}

/** The filter on the officers' words (the user, 2026-12-10): the bar above them, or F4 for the next. */
let wordsFilter: WordsFilter = "all";
function setWordsFilter(f: WordsFilter): void {
  wordsFilter = f;
  for (const b of $("log-tabs").querySelectorAll("button")) b.classList.toggle("on", b.dataset.filter === f);
  const box = $("words");
  for (const p of box.querySelectorAll("p")) p.hidden = !shownIn(f, p.dataset.kind);
  box.scrollTop = box.scrollHeight;
}
function buildWordsTabs(): void {
  const bar = $("log-tabs");
  for (const f of WORDS_FILTERS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = f.label;
    b.dataset.filter = f.id;
    b.addEventListener("click", () => { setWordsFilter(f.id); $<HTMLInputElement>("cmd-input").focus(); });
    bar.appendChild(b);
  }
  setWordsFilter(wordsFilter);
}

function clearWorld(): void {
  for (const v of vessels.values()) { scene.remove(v.model.root); v.model.dispose(); }
  for (const m of marks.values()) { scene.remove(m.model.root); m.model.dispose(); }
  for (const g of ghosts.values()) scene.remove(g.root);
  vessels.clear(); marks.clear(); ghosts.clear();
  if (own) { scene.remove(own.root); own.dispose(); own = null; }
  run = { east: 0, north: 0, t: -1 };
}

// --- Drawing a frame ---------------------------------------------------------------------------
function drawFrame(f: PovFrame, wall: number): void {
  const shape = shapes[f.own.shape];
  if (!shape) return;
  if (!own || own.shape.id !== shape.id) {
    if (own) { scene.remove(own.root); own.dispose(); }
    own = buildShip(shape, { own: true });
    scene.add(own.root);
  }
  // The air: clear haze or fog, from how far one can see round her.
  const seen = [...f.seeTo].sort((a, b) => a - b)[Math.floor(f.seeTo.length / 2)]!;
  const fogginess = Math.max(0, Math.min(1, 1 - seen / 7400));
  fogColour.set(0xbac8d1).lerp(new THREE.Color(0xc7cbcc), fogginess);
  (scene.fog as THREE.FogExp2).color.copy(fogColour);
  (scene.fog as THREE.FogExp2).density = fogDensity(seen);
  sea.colour(fogColour, new THREE.Color(0x4f7fae).lerp(new THREE.Color(0xb9bfc2), fogginess), new THREE.Color(0x1b4541).lerp(new THREE.Color(0x4b5a5c), fogginess), fogginess);
  sea.fog(fogColour, fogDensity(seen));
  renderer.setClearColor(fogColour);
  fogWall.update(f.seeTo, Math.max(...f.seeTo), fogColour);

  // Her own run through the water, for the waves.
  if (run.t >= 0 && f.t > run.t) {
    const dt = f.t - run.t;
    run.east += f.own.speed * dt * Math.sin(f.own.heading * RAD);
    run.north += f.own.speed * dt * Math.cos(f.own.heading * RAD);
  }
  run.t = f.t;
  sea.update(f.t, f.sea.waveHeight, f.sea.period, f.sea.from, run.east, run.north, f.wind.force);

  // Her own ship, from her heading, heel and roll, and her pitch (bow up turns her body's forward x toward y).
  own.root.rotation.set((f.own.heel + f.own.roll) * RAD, yawOf(f.own.heading), (f.own.pitch ?? 0) * RAD);
  own.root.position.set(0, 0, 0);
  own.update(ownRig(f, wall));
  own.root.updateMatrixWorld(true);

  // The eye: at its station, looking where the captain looks, the glass swaying with her.
  const eye = own.root.localToWorld(stationPoint(shape, f));
  camera.position.copy(eye);
  // Gone to another station with the glass up: level it again on the horizon from the new height of eye.
  if (relevel) { look.pitch = -horizonDip(eye.y); relevel = false; }
  // The left button held with the glass up steadies it for a while (swayFactor), until the arms tire.
  steady = steadyStep(steady, buttonDown && look.glass, Math.max(0, Math.min(0.25, wall - steadyAt)));
  steadyAt = wall;
  const k = swayFactor(steady);
  const sway = look.glass ? { y: k * (0.35 * Math.sin(wall * 1.1) + 0.04 * f.own.roll), p: k * 0.25 * Math.sin(wall * 1.7 + 1) } : { y: 0, p: 0 };
  camera.rotation.set((look.pitch + sway.p) * RAD, yawOf(f.own.heading) - (90 + look.yaw + sway.y) * RAD, 0);
  const fov = look.glass ? FOV / GLASS_GAIN : FOV;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }

  drawThings(f, wall);
  drawGhosts(f.ghosts);
  drawShot(f);
}

function ownRig(f: PovFrame, wall: number): RigState {
  const sails: Record<string, SailLook> = {};
  for (const s of f.own.sails) {
    const shown = !s.lost && !s.split && (s.stage === "set" || s.stage === "flying");
    sails[s.id] = { shown, reef: s.reef, gear: !s.lost && !s.split && s.stage === "gear", flogging: s.flogging };
  }
  return {
    braces: Object.fromEntries(Object.entries(f.own.trim).map(([g, t]) => [g, t.brace])), sails, lost: f.own.lost,
    windFrom: f.wind.apparentAngle, windSpeed: f.wind.apparentSpeed, time: wall,
    rudder: f.own.rudder, gunsOut: gunsOut(f.told.quarters), colours: f.own.colours ?? null, pennant: f.own.nation ?? "british",
  };
}

function drawThings(f: PovFrame, wall: number): void {
  const here = new Set<string>();
  for (const t of f.things) {
    here.add(t.id);
    const at = offsetToScene(t.dx, t.dy);
    const y = at[1] + (Math.hypot(t.dx, t.dy) < 1400 ? sea.heightAt(at[0], at[2]) - at[1] : 0);
    if (t.kind === "vessel" && shapes[t.shape]) drawVessel(t, at[0], y, at[2], f, wall);
    else drawMark(t, at[0], y, at[2]);
  }
  for (const [id, v] of vessels) if (!here.has(id)) { scene.remove(v.model.root); v.model.dispose(); vessels.delete(id); }
  for (const [id, m] of marks) if (!here.has(id)) { scene.remove(m.model.root); m.model.dispose(); marks.delete(id); }
}

function drawVessel(t: SeenThing, x: number, y: number, z: number, f: PovFrame, wall: number): void {
  let v = vessels.get(t.id);
  if (!v || v.shape !== t.shape) {
    if (v) { scene.remove(v.model.root); v.model.dispose(); }
    const shape = shapes[t.shape]!;
    // A sail not made out is drawn from the plain shape, as tall as what is seen of her.
    const scale = t.shape === "sail" ? t.height / Math.max(...shape.masts.map((m) => m.tops.at(-1)!)) : 1;
    v = { model: buildShip(shape), shape: t.shape, scale };
    v.model.root.scale.setScalar(scale);
    scene.add(v.model.root);
    vessels.set(t.id, v);
  }
  const model = v.model;
  model.root.position.set(x, y, z);
  model.root.rotation.set((t.heel ?? 0) * RAD, yawOf(t.heading), 0);
  const sails: Record<string, SailLook> = {};
  const set = new Set(t.set ?? model.shape.sails.map((s) => s.id));
  for (const s of model.shape.sails) sails[s.id] = { shown: set.has(s.id), reef: 0, gear: false, flogging: false };
  const braces: Record<string, number> = {};
  if (t.trim) for (const [g, b] of Object.entries(t.trim)) if (b !== undefined) braces[g] = b;
  model.update({ braces, sails, lost: [], windFrom: ((f.wind.from - t.heading + 540) % 360) - 180, windSpeed: f.wind.speed, time: wall, colours: t.colours ?? null, pennant: t.colours ?? null });
  model.fade(Math.sqrt(t.air), fogColour);
  model.detail(Math.hypot(t.dx, t.dy) / (look.glass ? GLASS_GAIN : 1));
}

function drawMark(t: SeenThing, x: number, y: number, z: number): void {
  let m = marks.get(t.id);
  if (!m || m.shape !== t.shape) {
    if (m) { scene.remove(m.model.root); m.model.dispose(); }
    m = { model: buildMark(t.shape, t.height), shape: t.shape };
    scene.add(m.model.root);
    marks.set(t.id, m);
  }
  m.model.root.position.set(x, y, z);
  m.model.root.rotation.set(0, yawOf(t.heading), 0);
  m.model.fade(Math.sqrt(t.air), fogColour);
}

function drawGhosts(list: Ghost[]): void {
  const here = new Set<string>();
  for (const g of list) {
    here.add(g.id);
    let gh = ghosts.get(g.id);
    if (!gh) { gh = buildGhost(); scene.add(gh.root); ghosts.set(g.id, gh); }
    const at = offsetToScene(g.dx, g.dy);
    gh.outline.position.set(at[0], at[1] + 2, at[2]);
    gh.outline.lookAt(camera.position.x, at[1] + 2, camera.position.z);
    const c = offsetToScene(g.cx, g.cy);
    gh.region.position.set(c[0], c[1] + 0.3, c[2]);
    gh.region.scale.set(2 * g.across, 2 * g.along, 1);
    gh.region.rotation.set(-Math.PI / 2, 0, g.course === null ? 0 : -(g.course * RAD));
    (gh.outline.material as THREE.MeshBasicMaterial).opacity = Math.max(0.08, 0.3 * Math.exp(-g.ago / 1800));
  }
  for (const [id, gh] of ghosts) if (!here.has(id)) { scene.remove(gh.root); ghosts.delete(id); }
}

function drawShot(f: PovFrame): void {
  while (shots.length < f.shot.length) { const m = buildShot(); shots.push(m); scene.add(m); }
  shots.forEach((m, i) => {
    const s = f.shot[i];
    m.visible = !!s;
    if (s) { const at = offsetToScene(s.dx, s.dy); m.position.set(at[0], at[1] + s.z, at[2]); }
  });
  while (splashes.length < f.falls.length) { const m = buildSplash(); splashes.push(m); scene.add(m); }
  splashes.forEach((m, i) => {
    const e = f.falls[i];
    m.visible = !!e && e.kind !== "strike";
    if (!e || !m.visible) return;
    const { height, opacity } = splashAt(e.age);
    const at = offsetToScene(e.dx, e.dy);
    m.scale.set(1, Math.max(0.01, height), 1);
    m.position.set(at[0], at[1] + height / 2, at[2]);
    (m.material as THREE.MeshBasicMaterial).opacity = opacity;
  });
}

// --- The instruments and assists ---------------------------------------------------------------
const labels = new Map<string, HTMLDivElement>();
function drawLabels(f: PovFrame): void {
  const box = $("labels"), w = window.innerWidth, h = window.innerHeight, used = new Set<string>();
  const place = (key: string, x: number, y: number, z: number, html: string, cls: string) => {
    const p = new THREE.Vector3(x, y, z).project(camera);
    if (p.z > 1 || p.x < -1.1 || p.x > 1.1 || p.y < -1.1 || p.y > 1.1) return;
    let el = labels.get(key);
    if (!el) { el = document.createElement("div"); box.appendChild(el); labels.set(key, el); }
    el.className = `label ${cls}`;
    el.innerHTML = html;
    el.style.left = `${((p.x + 1) / 2) * w}px`;
    el.style.top = `${((1 - p.y) / 2) * h - 6}px`;
    used.add(key);
  };
  if (look.names) {
    for (const t of f.things) {
      // The range as the deck judges it, never the true one; none when she is hull down.
      const at = offsetToScene(t.dx, t.dy), range = t.range === null ? "hull down" : rangeWords(t.range);
      const top = Math.max(t.height, 3) + 2;
      place(t.id, at[0], at[1] + top, at[2], `${esc(capital(t.name))} <small>${range}</small>`, "");
    }
    for (const g of f.ghosts) {
      const at = offsetToScene(g.dx, g.dy);
      place(`ghost:${g.id}`, at[0], at[1] + 30, at[2], `${esc(capital(g.name))} <small>last seen ${minutes(g.ago)} ago</small>`, "ghost");
    }
  }
  for (const [k, el] of labels) if (!used.has(k)) { el.remove(); labels.delete(k); }
}

function drawRibbon(f: PovFrame): void {
  const c = $<HTMLCanvasElement>("ribbon-canvas");
  c.parentElement!.hidden = !look.ribbon;
  if (!look.ribbon) return;
  const w = c.clientWidth, h = c.clientHeight;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, w, h);
  g.fillStyle = "rgba(20, 26, 30, 0.55)";
  g.fillRect(0, 0, w, h);
  const centre = f.own.heading + look.yaw;
  const hfov = 2 * Math.atan(Math.tan((camera.fov * RAD) / 2) * camera.aspect) / RAD;
  const xOf = (bearing: number) => w / 2 + ((((bearing - centre) % 360) + 540) % 360 - 180) * (w / hfov);
  const step = hfov > 30 ? 11.25 : 2.8125;
  g.font = "12px Georgia, serif";
  g.textAlign = "center";
  for (let b = Math.floor((centre - hfov / 2) / step) * step; b <= centre + hfov / 2; b += step) {
    const x = xOf(b), major = Math.abs(b / 45 - Math.round(b / 45)) < 1e-6;
    g.strokeStyle = "#e9e6dc";
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, major ? 12 : 6); g.stroke();
    if (step === 11.25 || major) { g.fillStyle = major ? "#ffd98a" : "#e9e6dc"; g.fillText(compassPoint(b), x, 25); }
  }
  // Her head, and what the masthead reports.
  g.fillStyle = "#ffd98a";
  const hx = xOf(f.own.heading);
  g.beginPath(); g.moveTo(hx - 6, h); g.lineTo(hx + 6, h); g.lineTo(hx, h - 8); g.fill();
  g.fillStyle = "#9fe8b0";
  for (const r of f.reported) {
    const x = xOf(r.bearing);
    g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x + 5, 0); g.lineTo(x, 9); g.fill();
    g.fillText(`masthead: ${r.name}, ${minutes(r.ago)} ago`, x, h - 2);
  }
}

function drawInstruments(f: PovFrame): void {
  // The binnacle: the compass card round her head.
  const c = $<HTMLCanvasElement>("card"), g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = "#2b2216"; g.strokeStyle = "#2b2216"; g.font = "bold 13px Georgia, serif"; g.textAlign = "center";
  const span = 60, px = c.width / span;
  for (let b = Math.floor((f.own.heading - span / 2) / 11.25) * 11.25; b <= f.own.heading + span / 2; b += 11.25) {
    const x = c.width / 2 + (((b - f.own.heading + 540) % 360) - 180) * px;
    const major = Math.abs(b / 45 - Math.round(b / 45)) < 1e-6;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, major ? 18 : 10); g.stroke();
    g.fillText(compassPoint(b), x, 36);
  }
  g.strokeStyle = "#b3261e"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(c.width / 2, 0); g.lineTo(c.width / 2, c.height); g.stroke();
  g.lineWidth = 1;
  $("heading").textContent = `${compassPoint(f.own.heading)}  ${String(Math.round(f.own.heading) % 360).padStart(3, "0")}°`;
}

// --- Input -------------------------------------------------------------------------------------
function wireInput(): void {
  const input = $<HTMLInputElement>("cmd-input");
  $<HTMLFormElement>("cmd").addEventListener("submit", (e) => {
    e.preventDefault();
    const line = input.value.trim();
    if (line) send(line);
    input.value = "";
  });
  let drag: { x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; buttonDown = e.button === 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointerup", () => { drag = null; buttonDown = false; input.focus(); });
  canvas.addEventListener("pointercancel", () => { drag = null; buttonDown = false; });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const k = camera.fov / window.innerHeight;
    look.yaw = norm(look.yaw - (e.clientX - drag.x) * k);
    look.pitch = Math.max(-60, Math.min(70, look.pitch + (e.clientY - drag.y) * k));
    drag = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener("keydown", (e) => {
    const typing = document.activeElement === input && input.value.length > 0;
    const step = look.glass ? 1 : 5;
    if (e.key === "Tab") {
      // The glass comes up level on the horizon, on the bearing the eye was looking; lowered, the eye looks where it did.
      e.preventDefault();
      Object.assign(look, look.glass ? lowerGlass(look) : raiseGlass(look, camera.position.y));
      $("glass-ring").hidden = !look.glass;
      return;
    }
    if (e.key === "F1" || (e.key === "Escape" && !$("keys").hidden)) { e.preventDefault(); $("keys").hidden = !$("keys").hidden; return; }
    if (e.key === "F2") { e.preventDefault(); look.ribbon = !look.ribbon; return; }
    if (e.key === "F3") { e.preventDefault(); look.names = !look.names; return; }
    if (e.key === "F4") {
      e.preventDefault();
      const i = WORDS_FILTERS.findIndex((f) => f.id === wordsFilter);
      setWordsFilter(WORDS_FILTERS[(i + 1) % WORDS_FILTERS.length]!.id);
      return;
    }
    // Crossing the deck: Alt with W, A, S, D; the number pad's 8, 4, 5, 6 with the order line empty;
    // Page Up and Page Down in turn (stations.ts). Not while he is below.
    const to = e.key === "PageUp" || e.key === "PageDown"
      ? nextStation(look.station, e.key === "PageDown" ? 1 : -1)
      : stationForKey(e, input.value.length === 0);
    if (to !== null) {
      e.preventDefault();
      if (!$("below").hidden || to === look.station) return;
      look.station = to;
      stationChosen = true;
      addWords([`(You go to ${STATIONS[look.station]}.)`]);
      relevel = look.glass;
      return;
    }
    if (typing) return;
    if (e.key === "ArrowLeft") { look.yaw = norm(look.yaw - step); e.preventDefault(); }
    else if (e.key === "ArrowRight") { look.yaw = norm(look.yaw + step); e.preventDefault(); }
    else if (e.key === "ArrowUp") { look.pitch = Math.min(70, look.pitch + step); e.preventDefault(); }
    else if (e.key === "ArrowDown") { look.pitch = Math.max(-60, look.pitch - step); e.preventDefault(); }
    else if (e.key === "Home") { look.yaw = 0; look.pitch = look.glass ? -horizonDip(camera.position.y) : -2; e.preventDefault(); }
  });
  input.focus();
}

function resize(): void {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

// --- Helpers -----------------------------------------------------------------------------------
const norm = (d: number) => ((d + 540) % 360) - 180;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const minutes = (s: number) => (s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);

// --- The loop ----------------------------------------------------------------------------------
function boot(): void {
  resize();
  window.addEventListener("resize", resize);
  wireInput();
  buildWordsTabs();
  $("log").hidden = true;
  status();
  connect();
  let lastSlate = 0;
  const start = performance.now();
  renderer.setAnimationLoop(() => {
    const wall = (performance.now() - start) / 1000;
    const f = feed.at(wall);
    if (f && shapes[f.own.shape]) {
      drawFrame(f, wall);
      drawLabels(f);
      drawRibbon(f);
      drawInstruments(f);
      if (wall - lastSlate > 0.25) {
        lastSlate = wall;
        const latest = feed.latest()!;
        showStation(latest.captain);
        chartPage.setTime(latest.t);
        $("slate").textContent = slateLines(latest.told).join("\n");
        $("time").textContent = clockLine(latest.t, latestRate, latestPaused);
      }
    }
    if (!$("chart").hidden && !$("below").hidden) chartPage.draw();
    renderer.render(scene, camera);
    renders++;
  });
}

let latestRate = 1, latestPaused = false;

/** Off the deck, the sea gives way to the cabin, and at the table the chart (the-chart-table.md, models 1 and 7). */
const chartPage = new ChartPage($<HTMLCanvasElement>("chart"), $("chart-orders"), $("chart-tools"), $("chart-readout"), {
  send: (line) => send(line),
  fill: (line) => { const input = $<HTMLInputElement>("cmd-input"); input.value = line; input.focus(); },
});
function showStation(c: PovFrame["captain"] | undefined): void {
  const below = !!c && (c.at === "below" || c.to !== null), atTable = !!c && c.at === "below" && c.to === null;
  $("below").hidden = !below;
  if (!below && connected) $("conn").textContent = "on deck";
  document.body.classList.toggle("at-chart", atTable);
  if (connected) $("conn").textContent = below ? "below" : "on deck";
  if (!below) return;
  $("chart").hidden = !atTable;
  $("chart-orders").hidden = !atTable;
  $("chart-tools").hidden = !atTable;
  $("below-words").hidden = atTable;
  $("below-words").textContent = c!.to === "below" ? "Going below…" : "Going on deck…";
}
const push = feed.push.bind(feed);
feed.push = (frame, rate, paused) => { latestRate = rate; latestPaused = paused; push(frame, rate, paused); };

/** For the browser test (test/deck/e2e.test.ts). */
(window as unknown as { __deck: object }).__deck = {
  get connected() { return connected; },
  get renders() { return renders; },
  get framesIn() { return framesIn; },
  get shapes() { return Object.keys(shapes); },
  latest: () => feed.latest(),
  /** The chart as the page last had it, and how many times it has drawn the sheet. */
  chart: () => chartPage.chart,
  get chartDraws() { return chartPage.draws; },
  chartTool: (t: "move" | "rule" | "eraser") => chartPage.setTool(t),
  chartScreen: (id: string) => chartPage.screenOf(id),
  get chartLegs() { return chartPage.legs.length; },
  words: () => [...words],
  /** The lines shown under the filter now. */
  shownWords: () => [...$("words").querySelectorAll("p")].filter((p) => !p.hidden).map((p) => p.textContent ?? ""),
  send,
  look,
  steadiness: () => swayFactor(steady),
  vessels: () => [...vessels.keys()],
  marks: () => [...marks.keys()],
  ghosts: () => [...ghosts.keys()],
  bearingOf: (id: string) => {
    const t = feed.latest()?.things.find((x) => x.id === id);
    return t ? { true: trueBearing(t.dx, t.dy), relative: relativeBearing(t.dx, t.dy, feed.latest()!.own.heading) } : null;
  },
};

boot();
