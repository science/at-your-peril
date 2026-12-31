/**
 * The god-view page: connects to a running game (npm start serves it; T112) or opens a recording, keeps the
 * frames, and draws the selected one. See docs/design/dev-visualizer.md.
 */
import type { CoastGrid } from "./land.ts";
import type { BottomError, ChartError } from "../../../src/inspect/coast-grid.ts";
import { mindPanelShown, pageParams, shownLayers, shownShip } from "./eye.ts";
import { alertItems, closeLines, hudAlertLines, tackleLines } from "./words.ts";
import type { Alert } from "../../../src/present/alerts.ts";
import GUI from "lil-gui";
import { Application } from "pixi.js";
import { formatLat, formatLon, toLatLon } from "../../../src/core/geo.ts";
import type { Frame, ShipFrame } from "../../../src/inspect/frame.ts";
import { createCharts, clock } from "./charts.ts";
import { fitScale, openingPoints, rangeBearing, screenToWorld, shipDrawScale, spillLine, worldToScreen, type Camera, type Pt } from "./geometry.ts";
import { COLORS, createScene, draw, type Layers, type View } from "./render.ts";
import { createStore, type PlacedEvent, type Place } from "./store.ts";
import { armLeg, clearMarks, clickMark, createMarks, deleteMark, markAt, undoLeg } from "./bearings.ts";
import { pageStale } from "./stale.ts";

/** When this page was built (vite.config.ts), to tell when the browser holds an old copy. */
declare const __PAGE_BUILT__: number | undefined;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
const COMPASS = ["N", "NbE", "NNE", "NEbN", "NE", "NEbE", "ENE", "EbN", "E", "EbS", "ESE", "SEbE", "SE", "SEbS", "SSE", "SbE", "S", "SbW", "SSW", "SWbS", "SW", "SWbW", "WSW", "WbS", "W", "WbN", "WNW", "NWbW", "NW", "NWbN", "NNW", "NbW"];
const point = (deg: number) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 11.25) % 32]!;
const deg3 = (d: number) => `${String(Math.round(((d % 360) + 360) % 360) % 360).padStart(3, "0")}°`;
/** Text made safe to put in a panel's HTML. */
const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const signed = (d: number, p = 1) => `${d >= 0 ? "+" : ""}${d.toFixed(p)}`;
const KN = 1852 / 3600;
/** A duration as m:ss, or h:mm:ss past the hour. */
const dur = (t: number) => {
  const s = Math.round(t), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

const store = createStore();
const layers: Layers = {
  grid: true, wind: true, objects: true, course: true, track: true, events: true, nav: true, deadAngle: true,
  hull: true, rig: true, sailForces: false, rudder: true, motion: true, forces: false, intent: true, ghost: false, reckoning: true, board: true, station: true, signals: true, guns: true, shots: true, flight: true, watch: true, mind: true, fog: true, night: true, land: true, coast: true, batteries: true, close: true,
};
const params = pageParams(location.search);
const view: View = { scaleMode: "auto", headingUp: false, follow: true, forceScale: "log", forceGain: 26, pxPerKnot: 9, rudderExaggeration: 2, captainsEye: params.captainsEye };
const replay = { playing: false, rate: 5 };
const cam = { cx: 0, cy: 0, scale: 1.4, rotation: 0 };
let ghost: { x: number; y: number; heading: number }[] | null = null;
/** What is open and wants the captain (T145), as the server last sent it. */
let alerts: Alert[] = [];
/** The coast's grid, sent once with the hello (NB13). */
let ruler: { a: Pt; b: Pt } | null = null;
/** Bearing marks: click the water; q then click for a bearing between points; x takes the last back; c clears; click a point to delete it. */
const bearings = createMarks();
let selected: string | null = null;
let ws: WebSocket | null = null;
let fileMode = false;
let renders = 0;
/** Fitted the view to the course once, when the first frame with objects arrived. */
let fitted = false;

async function boot(): Promise<void> {
  if (params.bare) document.body.classList.add("bare"); // before the canvas takes its size from the map
  const mapEl = $("map");
  const app = new Application();
  await app.init({ resizeTo: mapEl, antialias: true, background: COLORS.sea, autoDensity: true, resolution: window.devicePixelRatio || 1, preserveDrawingBuffer: true });
  mapEl.prepend(app.canvas);
  const scene = createScene(app);
  const charts = createCharts($("charts"), (t) => { store.seek(t); replay.playing = false; });
  buildGui();
  buildLegend();
  wireControls(app);
  wireMap(app);
  if (params.recording) await openFromUrl(params.recording, params.t);
  connect();

  let last = performance.now(), lastPanels = 0, lastCharts = 0;
  app.ticker.add(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    if (replay.playing && !store.following) {
      const span = store.span();
      store.cursor += dt * replay.rate;
      if (span && store.cursor >= span.to) { store.cursor = span.to; replay.playing = false; }
    }
    const frame = store.current();
    if (!frame) return;
    const ship = frame.ships[0]!;
    if (!fitted && (frame.objects?.length || frame.ships.length > 1 || store.meta.places?.length)) { fitted = true; fitView(app, frame); }
    const camera = cameraFor(app, ship);
    draw(scene, {
      frame, camera, layers: shownLayers(layers, !!view.captainsEye), view,
      track: store.track(),
      events: store.events().filter((e) => e.t <= frame.t),
      ghost: store.following ? ghost : null,
      ruler,
      bearings,
      coastGrid: store.meta.coastGrid ?? null,
      places: store.meta.places ?? null,
      chartErrors: store.meta.chartErrors ?? null,
      bottomErrors: store.meta.bottomErrors ?? null,
    });
    renders++;
    if (now - lastPanels > 200) { lastPanels = now; panels(frame); timeline(frame); }
    if (now - lastCharts > 500) { lastCharts = now; charts.update(store.history, frame.t); }
  });
  window.addEventListener("resize", () => charts.resize());
  (window as unknown as { __viz: unknown }).__viz = {
    store, layers, view, cam, get ghost() { return ghost; }, get renders() { return renders; }, get connected() { return ws?.readyState === WebSocket.OPEN; },
    send: (line: string) => sendCommand(line),
    bearings,
    fit: () => { const f = store.current(); if (f) fitView(app, f); },
    png: () => app.renderer.extract.base64(app.stage),
  };
}

/** The one-frame mode (eye.ts): a god-view recording opened from its URL, shown at game time `t` (or its end). */
async function openFromUrl(url: string, t: number | null): Promise<void> {
  fileMode = true;
  const text = await (await fetch(url)).text();
  store.openRecording(text);
  store.seek(t ?? store.span()?.to ?? 0);
  $("meta").textContent = `${url} · ${store.meta.scenario ?? "?"} · seed ${store.meta.seed ?? "?"}`;
  (window as unknown as { __vizReady?: boolean }).__vizReady = true;
}

/**
 * Zoom out (never in past the usual close view) so the ship and every buoy, boat, other ship and anchor of hers
 * within FIT_REACH are on screen: a sail forty miles off would leave her and her anchors a speck (T90).
 */
function fitView(app: Application, frame: Frame): void {
  const ship = frame.ships[0]!;
  const center = view.follow ? ship.pose : { x: cam.cx, y: cam.cy };
  const anchors = (ship.anchors ?? []).flatMap((a) => (a.at ? [a.at] : []));
  const points = [...(frame.objects ?? []).map((o) => o.pose), ...frame.ships.slice(1).map((v) => v.pose), ...anchors];
  // A level's place lies far off at the start, often south toward the shore: fitted above the legend over the map's
  // foot, as clear of it at the top, the ship being at the centre (T93).
  const places = store.meta.places ?? [];
  const legend = $("legend").getBoundingClientRect(), map = $("map").getBoundingClientRect();
  const under = places.length && legend.height > 0 ? Math.max(0, map.bottom - legend.top) : 0;
  cam.scale = fitScale(center, openingPoints(center, points, places), app.screen.width, app.screen.height - 2 * under, view.headingUp);
}

function cameraFor(app: Application, ship: ShipFrame): Camera {
  if (view.follow) { cam.cx = ship.pose.x; cam.cy = ship.pose.y; }
  cam.rotation = view.headingUp ? ship.pose.heading : 0;
  return { ...cam, width: app.screen.width, height: app.screen.height, covered: coveredOfMap() };
}

/** The parts of the map the panels over it cover, from its top left: a ship beneath one is out of sight (T59). */
function coveredOfMap(): { x: number; y: number; w: number; h: number }[] {
  const map = $("map").getBoundingClientRect();
  return ["hud", "legend"].map((id) => $(id).getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
    .map((r) => ({ x: r.left - map.left, y: r.top - map.top, w: r.width, h: r.height }));
}

// ── The live link ────────────────────────────────────────────────────────────────────────────

function wsUrl(): string {
  const q = new URLSearchParams(location.search).get("ws");
  if (q) return q;
  return `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`;
}

function connect(): void {
  if (fileMode) return;
  const conn = $("conn");
  ws = new WebSocket(wsUrl());
  ws.onopen = () => {
    conn.textContent = "connected";
    conn.className = "pill ok";
    if (layers.ghost) requestGhost();
  };
  ws.onclose = () => {
    conn.textContent = fileMode ? "recording" : "no game (retrying)";
    conn.className = fileMode ? "pill replay" : "pill bad";
    if (!fileMode) setTimeout(connect, 2000);
  };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(String(ev.data)) as { type: string; [k: string]: unknown };
    if (msg.type === "hello") {
      fitted = false;
      store.reset({ scenario: (msg.scenario as string) ?? null, seed: (msg.seed as number) ?? null, ...(msg.places ? { places: msg.places as Place[] } : {}), ...(msg.coastGrid ? { coastGrid: msg.coastGrid as CoastGrid } : {}), ...(msg.chartErrors ? { chartErrors: msg.chartErrors as ChartError[] } : {}), ...(msg.bottomErrors ? { bottomErrors: msg.bottomErrors as BottomError[] } : {}) });
      $("log").textContent = "";
      $("meta").textContent = `${msg.scenario ?? "?"} · seed ${msg.seed ?? "?"}`;
      // An old copy of the page held by the browser draws an old game (the user's UAT, 2026-12-18: no coast).
      const built = typeof __PAGE_BUILT__ === "number" ? __PAGE_BUILT__ : undefined;
      $("meta").title = built ? `page built ${new Date(built).toLocaleString()}` : "";
      if (pageStale(msg.pageBuilt as number | undefined, built) && !document.getElementById("stale")) {
        const pill = document.createElement("span");
        pill.id = "stale";
        pill.className = "pill bad";
        pill.textContent = "page out of date: reload";
        conn.after(pill);
      }
    } else if (msg.type === "frames") {
      const frames = msg.frames as Frame[];
      store.addFrames(frames);
      for (const f of frames) for (const e of f.events) if (e.text) logLine(`[${clock(e.t).slice(0, 5)}] ${e.text}`, "ev", e.t);
    } else if (msg.type === "live") store.setLive(msg.frame as Frame);
    else if (msg.type === "log") for (const l of msg.lines as string[]) logLine(l, l.startsWith(">") ? "cmd" : "");
    else if (msg.type === "ghost") ghost = msg.points as typeof ghost;
    else if (msg.type === "alerts") { alerts = msg.alerts as Alert[]; showAlerts(); }
  };
}

function sendCommand(line: string): void {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "command", line }));
  else logLine("(not connected to a game)", "");
}

function requestGhost(): void {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "ghost", seconds: layers.ghost ? 120 : 0 }));
  if (!layers.ghost) ghost = null;
}

// ── Controls ─────────────────────────────────────────────────────────────────────────────────

function buildGui(): void {
  const gui = new GUI({ container: $("gui"), title: "Layers and view" });
  const L = gui.addFolder("Layers");
  const names: Record<keyof Layers, string> = {
    grid: "lat/long grid", wind: "wind and current grid", objects: "buoys and boats", course: "course, rounding arrows", track: "track", events: "event flags", nav: "mark, lay lines, lane", deadAngle: "dead angle",
    hull: "hull and heel", rig: "yards and sails", sailForces: "force on each sail", rudder: "rudder", motion: "speed and wind vectors",
    forces: "forces by source", intent: "helm target, phase", ghost: "prediction (2 min)", reckoning: "master's reckoning", board: "working-up stations", station: "station kept", signals: "signal flags", guns: "gun ports", shots: "fall of shot (table)", flight: "shot in flight", watch: "watch on vessels", mind: "her captain's mind (god view only)", fog: "fog banks and horizons", night: "night: sky, lights, lanterns, the beach", land: "the land and shoal water (the coast)", coast: "the coast: tide, stream, under her keel, aground, the chart's errors, the master's shoals", batteries: "batteries and the raid (god view only)", close: "ships touching, bowsprits, holds and strain",
  };
  for (const k of Object.keys(names) as (keyof Layers)[]) {
    const c = L.add(layers, k).name(names[k]);
    if (k === "ghost") c.onChange(requestGhost);
  }
  L.add(view, "captainsEye").name("captain's eye (no enemy mind)");
  const V = gui.addFolder("View");
  V.add(view, "scaleMode", ["auto", "true", "symbol"]).name("ship scale");
  V.add(view, "headingUp").name("heading up");
  V.add(view, "follow").name("follow ship").listen();
  V.add(view, "forceScale", ["log", "linear"]).name("force scale");
  V.add(view, "forceGain", 5, 80, 1).name("force arrows");
  V.add(view, "pxPerKnot", 2, 30, 1).name("px per knot");
  V.add(view, "rudderExaggeration", 1, 5, 0.5).name("rudder ×");
  V.close();
}

function buildLegend(): void {
  const items: [string, number][] = [
    ["through water", COLORS.water], ["over ground", COLORS.ground], ["apparent wind", COLORS.apparent], ["true wind", COLORS.trueWind],
    ["yards: trimmed", COLORS.yard.auto!], ["held", COLORS.yard.hold!], ["shivering", COLORS.yard.luff!], ["aback", COLORS.yard.aback!],
    ["reefed", COLORS.reefed], ["in its gear", COLORS.gear], ["let fly", COLORS.flying], ["furled", COLORS.furled], ["split", COLORS.split], ["lost", COLORS.lost],
    ["sails", COLORS.forces.sails!], ["hull lift", COLORS.forces.hullLift!], ["cross-flow", COLORS.forces.crossflow!],
    ["resistance", COLORS.forces.resistance!], ["induced", COLORS.forces.inducedDrag!], ["rudder", COLORS.forces.rudder!],
    ["start", COLORS.start], ["finish", COLORS.finish], ["gate", COLORS.gate], ["next mark", COLORS.rounding], ["done", COLORS.done], ["master's aim", COLORS.aim], ["current", COLORS.current], ["master's reckoning", COLORS.reckoning], ["station kept", COLORS.station],
    ["hold: easy", 0x8ce99a], ["over half", 0xffa94d], ["near parting", 0xff6b6b], ["bowsprit across", 0xffd43b],
  ];
  $("legend").innerHTML = items.map(([n, c], i) => `${i === 4 || i === 11 || i === 17 || i === 29 ? "<br>" : ""}<i style="background:${hex(c)}"></i>${n}`).join("");
}

function wireControls(app: Application): void {
  $("btn-live").onclick = () => { fileMode ? store.seek(store.span()?.to ?? 0) : store.goLive(); replay.playing = false; };
  $("btn-back").onclick = () => { store.step(-1); replay.playing = false; };
  $("btn-fwd").onclick = () => { store.step(1); replay.playing = false; };
  $("btn-play").onclick = () => {
    if (store.following) { const s = store.span(); store.seek(s ? Math.max(s.from, s.to - 300) : 0); }
    replay.playing = !replay.playing;
  };
  $<HTMLSelectElement>("replay-rate").onchange = (e) => { replay.rate = Number((e.target as HTMLSelectElement).value); };
  $<HTMLInputElement>("scrub").oninput = (e) => { store.seek(Number((e.target as HTMLInputElement).value)); replay.playing = false; };
  $("btn-save").onclick = () => download(`god-view-${store.meta.scenario ?? "game"}-seed${store.meta.seed ?? 0}-${Math.round(store.span()?.to ?? 0)}s.jsonl`, store.toRecording(), "application/x-ndjson");
  $("btn-open").onclick = () => $<HTMLInputElement>("file").click();
  $<HTMLInputElement>("file").onchange = async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    fileMode = true;
    ws?.close();
    store.openRecording(await file.text());
    $("log").textContent = "";
    for (const ev of store.events()) if (ev.text) logLine(`[${clock(ev.t).slice(0, 5)}] ${ev.text}`, "ev", ev.t);
    $("meta").textContent = `${file.name} · ${store.meta.scenario ?? "?"} · seed ${store.meta.seed ?? "?"}`;
  };
  $("btn-fit").onclick = () => { const f = store.current(); if (f) fitView(app, f); };
  $("btn-png").onclick = async () => {
    const data = await app.renderer.extract.base64(app.stage);
    const a = document.createElement("a");
    a.href = data;
    a.download = `god-view-${Math.round(store.current()?.t ?? 0)}s.png`;
    a.click();
  };
  $<HTMLFormElement>("cmd").onsubmit = (e) => {
    e.preventDefault();
    const input = $<HTMLInputElement>("cmd-input");
    if (input.value.trim()) sendCommand(input.value.trim());
    input.value = "";
  };
}

function download(name: string, text: string, type: string): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** How near, in pixels, a click must come to a bearing mark's point to delete it. */
const MARK_HIT_PX = 8;

function wireMap(app: Application): void {
  const canvas = app.canvas;
  const camNow = (): Camera => ({ ...cam, width: app.screen.width, height: app.screen.height });
  const at = (e: MouseEvent): Pt => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  let drag: { start: Pt; last: Pt; mode: "pan" | "ruler"; moved: boolean } | null = null;

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const p = at(e), c = camNow();
    const before = screenToWorld(c, p);
    cam.scale = Math.min(40, Math.max(0.002, cam.scale * Math.exp(-e.deltaY * 0.0015)));
    if (!view.follow) {
      const after = screenToWorld({ ...c, scale: cam.scale }, p);
      cam.cx += before.x - after.x;
      cam.cy += before.y - after.y;
    }
  }, { passive: false });
  canvas.addEventListener("mousedown", (e) => { const p = at(e); drag = { start: p, last: p, mode: e.shiftKey ? "ruler" : "pan", moved: false }; });
  window.addEventListener("mouseup", (e) => {
    if (drag && !drag.moved && drag.mode === "pan") pick(at(e));
    if (drag?.mode === "ruler" && !drag.moved) ruler = null;
    drag = null;
  });
  canvas.addEventListener("mousemove", (e) => {
    const p = at(e);
    if (drag) {
      if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 3) drag.moved = true;
      if (drag.mode === "pan" && drag.moved) {
        view.follow = false;
        const c = camNow();
        const a = screenToWorld(c, drag.last), b = screenToWorld(c, p);
        cam.cx -= b.x - a.x;
        cam.cy -= b.y - a.y;
      } else if (drag.mode === "ruler" && drag.moved) ruler = { a: screenToWorld(camNow(), drag.start), b: screenToWorld(camNow(), p) };
      drag.last = p;
    }
    bearings.hover = drag?.moved || bearings.armed ? null : markAt(bearings, p, (w) => worldToScreen(camNow(), w), MARK_HIT_PX);
    canvas.style.cursor = bearings.armed ? "crosshair" : bearings.hover ? "pointer" : "";
    tooltipAt(p, camNow());
  });
  canvas.addEventListener("dblclick", () => { view.follow = true; });
  window.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return; // typing an order
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "q") armLeg(bearings);
    else if (e.key === "x") undoLeg(bearings);
    else if (e.key === "c") clearMarks(bearings);
    else if (e.key === "Escape") bearings.armed = false;
    else return;
    if (bearings.armed) bearings.hover = null; // a click now lays a leg, not a deletion
    canvas.style.cursor = bearings.armed ? "crosshair" : "";
  });

  function pick(p: Pt): void {
    const f = store.current();
    if (!f) return;
    const s = f.ships[0]!;
    const sp = worldToScreen(camNow(), s.pose);
    const r = (s.dims.lwl / 2) * shipDrawScale(cam.scale, s.dims.lwl, view.scaleMode) + 8;
    // A point's circle (not while q is armed, when every click lays a leg): delete the point.
    const hit = bearings.armed ? null : markAt(bearings, p, (w) => worldToScreen(camNow(), w), MARK_HIT_PX);
    if (hit) {
      deleteMark(bearings, hit);
      canvas.style.cursor = "";
      return;
    }
    const onShip = Math.hypot(sp.x - p.x, sp.y - p.y) < r;
    if (onShip && !bearings.armed) {
      selected = s.id;
      (document.querySelector("#inspector")!.parentElement as HTMLDetailsElement).open = true;
      return;
    }
    // The water (or, with q, anywhere): a bearing mark.
    clickMark(bearings, screenToWorld(camNow(), p));
    canvas.style.cursor = "";
  }
}

function tooltipAt(p: Pt, c: Camera): void {
  const tip = $("tooltip");
  let best: PlacedEvent | null = null, bestD = 10;
  const t = store.current()?.t ?? Infinity;
  for (const e of store.events()) {
    if (e.t > t || !e.text) continue;
    const sp = worldToScreen(c, e);
    const d = Math.hypot(sp.x - p.x, sp.y - 9 - p.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  if (!best) { tip.hidden = true; return; }
  tip.hidden = false;
  tip.textContent = `${clock(best.t)} ${best.text}`;
  tip.style.left = `${p.x + 12}px`;
  tip.style.top = `${p.y + 12}px`;
}

// ── Panels ───────────────────────────────────────────────────────────────────────────────────

/** The log's Alerts (T145): every open alert with a button for each answer, sent as if typed; the tab counts them. */
function showAlerts(): void {
  const box = $("alerts");
  box.replaceChildren(...alertItems(alerts).map((a) => {
    const div = document.createElement("div");
    div.className = a.urgent ? "alert urgent" : "alert";
    div.textContent = a.text;
    if (a.answers.length) {
      const row = document.createElement("div");
      for (const answer of a.answers) {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = answer;
        b.onclick = () => sendCommand(answer);
        row.appendChild(b);
      }
      div.appendChild(row);
    }
    return div;
  }));
  if (!alerts.length) { const none = document.createElement("div"); none.className = "none"; none.textContent = "Nothing open, sir."; box.replaceChildren(none); }
  $("alerts-tab").textContent = alerts.length ? `Alerts (${alerts.length})` : "Alerts";
  const f = store.current();
  if (f) panels(f);
}

/** The log shows the lines, or the open alerts in their place (T145). */
function showLog(which: "all" | "alerts"): void {
  $("log").hidden = which !== "all";
  $("alerts").hidden = which !== "alerts";
  for (const b of document.querySelectorAll<HTMLButtonElement>("#log-filter button")) b.classList.toggle("on", b.dataset.show === which);
}
for (const b of document.querySelectorAll<HTMLButtonElement>("#log-filter button")) {
  b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); showLog(b.dataset.show as "all" | "alerts"); };
}

function logLine(text: string, cls: string, t?: number): void {
  const log = $("log");
  const div = document.createElement("div");
  div.textContent = text;
  if (cls) div.className = cls;
  if (t !== undefined) div.onclick = () => { store.seek(t); replay.playing = false; };
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 30;
  log.appendChild(div);
  while (log.childElementCount > 2000) log.firstElementChild!.remove();
  if (atBottom) log.scrollTop = log.scrollHeight;
}

function timeline(frame: Frame): void {
  const span = store.span();
  const scrub = $<HTMLInputElement>("scrub");
  if (span) { scrub.min = String(span.from); scrub.max = String(span.to); }
  scrub.value = String(frame.t);
  marks(span);
  $("clock").textContent = clock(frame.t);
  const mode = $("mode");
  mode.textContent = store.following ? "live" : replay.playing ? `replay ×${replay.rate}` : "paused at";
  mode.className = store.following ? "pill ok" : "pill replay";
  $("btn-play").textContent = replay.playing ? "❚❚" : "▶";
}

const SIG = ["#6c8a9b", "#9fd3ff", "#ffd166", "#ff6b6b"];
let marksKey = "";

/** Event markers above the scrubber, coloured by significance; a click jumps to the moment. */
function marks(span: { from: number; to: number } | null): void {
  const evs = store.events().filter((e) => e.text);
  const key = `${evs.length}:${span?.from}:${span?.to}`;
  if (key === marksKey || !span) return;
  marksKey = key;
  const box = $("marks");
  box.textContent = "";
  const w = Math.max(1e-9, span.to - span.from);
  for (const e of evs) {
    const i = document.createElement("i");
    i.style.left = `${((e.t - span.from) / w) * 100}%`;
    i.style.background = SIG[Math.min(3, Math.max(0, e.significance ?? 1))]!;
    i.title = `${clock(e.t)} ${e.text}`;
    i.onclick = () => { store.seek(e.t); replay.playing = false; };
    box.appendChild(i);
  }
}

function panels(frame: Frame): void {
  const s = frame.ships[0]!;
  const w = frame.wind;
  const helm = s.crew.helm;
  const helmText = helm.kind === "course" ? `course ${deg3(helm.heading)}` : helm.kind === "wind" ? `by the wind, twa ${signed(helm.twa)}°`
    : helm.kind === "rudder" ? `rudder held ${signed(helm.angle)}°` : `turning ${signed(helm.rate)}°/s`;
  const at = frame.chart?.origin ? toLatLon(frame.chart.origin, s.pose) : null;
  const latLon = at ? `${formatLat(at.lat, 2)} ${formatLon(at.lon, 2)}` : null;
  const hud = [
    `${clock(frame.t)}   step ${frame.step}${latLon ? `   ${latLon}` : ""}`,
    `${s.name}  ${deg3(s.pose.heading)} ${point(s.pose.heading)}   log ${s.motion.speedKn.toFixed(2)} kn   SOG ${s.motion.sogKn.toFixed(2)} kn  COG ${deg3(s.motion.cogDeg)}`,
    `leeway ${signed(s.motion.leewayDeg)}°   heel ${signed(s.pose.heel)}°${s.pose.roll !== undefined ? ` roll ${signed(s.pose.roll)}°` : ""}${s.pose.pitch !== undefined ? ` pitch ${signed(s.pose.pitch)}°` : ""}   yaw ${signed(s.motion.r, 2)}°/s`,
    `rudder ${signed(s.rudder.angle)}° (ordered ${signed(s.rudder.cmd)}°)`,
    `wind ${point(w.dir)} ${deg3(w.dir)} ${(w.speed / KN).toFixed(1)} kn F${w.force}   apparent ${signed(s.apparent.awa, 0)}° ${(s.apparent.aws / KN).toFixed(1)} kn   sea ${frame.sea.waveHeight.toFixed(1)} m`,
    `helm: ${helmText}${s.crew.targetHeading !== null ? `  → ${deg3(s.crew.targetHeading)}` : ""}`,
    `${s.crew.order ?? "no order"}${s.crew.manoeuvre ? `  ·  ${s.crew.manoeuvre.kind}: ${s.crew.manoeuvre.phase}` : ""}`,
  ];
  const cur = frame.current ? Math.hypot(frame.current.east, frame.current.north) : 0;
  if (cur > 0.05) hud.push(`current ${(cur / KN).toFixed(1)} kn setting ${deg3((Math.atan2(frame.current.east, frame.current.north) * 180) / Math.PI)}`);
  const ex = frame.exercise;
  if (ex) {
    const p = ex.progress;
    hud.push(`${ex.title}: ${p.finished ? `finished ${dur(p.total ?? 0)}` : `next ${ex.next ?? "—"}`}`
      + `${p.elapsed !== null && !p.finished ? `  ·  ${dur(p.elapsed)}` : ""}${p.penalties ? `  +${dur(p.penalties)}` : ""}`);
  }
  // The urgent alerts first, before the ship's own state (T145).
  $("hud").textContent = [...hudAlertLines(alerts), ...hud].join("\n");
  trialPanel(frame);

  const c = s.captain!; // ships[0] is ours, and ours always has it
  const mark = s.nav.mark ? rangeBearing(s.pose, s.nav.mark) : null;
  const rows: [string, string, string][] = [
    ["", "truth", "the captain is told"],
    ["heading", `${s.pose.heading.toFixed(1)}°`, `${c.headingName} (${c.heading}°)`],
    ["speed", `${s.motion.speedKn.toFixed(2)} kn`, `${c.speedKn} kn by the log`],
    ["leeway / heel", `${s.motion.leewayDeg.toFixed(1)}° / ${s.pose.heel.toFixed(1)}°`, `${c.leewayDeg}° / ${c.heelDeg}°`],
    ["wind", `${w.dir.toFixed(0)}° ${(w.speed / KN).toFixed(1)} kn`, `${c.wind.dirName} force ${c.wind.force}, ${c.wind.relative}`],
    ["position", `${latLon ? `${latLon}<br>` : ""}${(s.pose.x / 1852).toFixed(2)} E, ${(s.pose.y / 1852).toFixed(2)} N mi from origin`, "dead reckoning only"],
    ["mark", mark ? mark.label : "—", c.mark ? `${c.mark.bearingName}, ${c.mark.distanceNm} mi` : "—"],
    ["sail", `${s.sails.filter((x) => x.set && !x.lost).length} set`, c.sails],
    ["point of sail", `twa ${signed(s.apparent.twa, 0)}°`, c.pointOfSail],
  ];
  $("captain").innerHTML = rows.map((r, i) => `<tr>${r.map((x) => (i === 0 ? `<td><b>${x}</b></td>` : `<td>${x}</td>`)).join("")}</tr>`).join("");

  $("stress").innerHTML = s.sections.map((x) => {
    const col = x.lost ? "#a33c3c" : x.stress > 1 ? "#ff6b6b" : x.stress > 0.8 ? "#ffa94d" : "#51cf66";
    const pct = Math.min(100, (x.stress / 1.5) * 100);
    // A section pressed from ahead by a sail aback is marked: its stress is counted against a weaker mast.
    return `<div class="bar${x.lost ? " lost" : ""}"${x.fromAhead ? ' title="pressed from ahead by a sail aback: weaker so"' : ""}><span>${x.id}${x.fromAhead && !x.lost ? ' <b class="ahead">◂ aback</b>' : ""}</span><span class="track"><span class="fill" style="display:block;width:${pct}%;background:${col}"></span></span><span>${x.lost ? "lost" : x.stress.toFixed(2)}</span></div>`;
  }).join("");

  // Canvas: each sail out of its furl, by how near it is to splitting (1 = at its limit), worst first.
  // Damaged aloft: a new sail being bent (minutes to go), the spares left, and sails the master holds for her balance.
  const aloftNote = (x: (typeof s.sails)[number]) => [x.storm ? "storm canvas" : "", x.bending !== undefined ? `bending ${Math.ceil(x.bending / 60)} min` : "", x.balance ? `${x.balance} for balance` : "", x.spares !== undefined ? `${x.spares} spare` : "", x.roused === 0 ? "spare in the top" : x.roused !== undefined ? `spare coming up ${Math.ceil(x.roused / 60)} min` : ""].filter(Boolean).join(", ");
  const out = s.sails.filter((x) => x.canvas || x.split || x.balance).sort((a, b) => (b.canvas?.ratio ?? 9) - (a.canvas?.ratio ?? 9));
  $("canvas").innerHTML = out.map((x) => {
    const note = aloftNote(x);
    if (!x.canvas) return `<div class="bar lost"><span>${x.id}</span><span class="track"></span><span>${x.split ? "split" : "furled"}${note ? ` (${note})` : ""}</span></div>`;
    const r = x.canvas.ratio, col = r > 1 ? "#ff6b6b" : r > 0.85 ? "#ffa94d" : "#51cf66";
    const how = x.canvas.flogging === "let-fly" ? "let fly" : x.canvas.flogging ?? "drawing";
    return `<div class="bar"><span>${x.id}</span><span class="track"><span class="fill" style="display:block;width:${Math.min(100, (r / 1.5) * 100)}%;background:${col}"></span></span><span>${r.toFixed(2)} ${how}</span></div>`;
  }).join("") || "<div>all canvas furled</div>";

  const job = (j: (typeof s.crew.work)[number]) => `<div>${j.lane}: ${j.kind} ${j.sail} (${j.op}) ${Math.round(j.progress * 100)}%</div>`;
  const deck = s.crew.work.filter((j) => j.where === "deck"), aloft = s.crew.work.filter((j) => j.where === "aloft");
  const work = [deck.length ? `<div><b>deck</b></div>${deck.map(job).join("")}` : "", aloft.length ? `<div><b>aloft</b></div>${aloft.map(job).join("")}` : ""].join("") || "<div>no sail handling in hand</div>";
  $("crew").innerHTML = `<div>order: ${s.crew.order ?? "none"}</div><div>sail order: ${s.crew.sailOrder ?? "none"}</div>`
    + `<div>manoeuvre: ${s.crew.manoeuvre ? `${s.crew.manoeuvre.kind}, ${s.crew.manoeuvre.phase}` : "none"}</div>`
    + `<div>close-hauled ${s.nav.closeHauledTwa.toFixed(1)}°, makes good ${s.nav.madeGoodTwa.toFixed(1)}°</div>${work}`;

  // Boats: each one not on the booms. Hidden while all are stowed.
  const boats = $("boats");
  boats.innerHTML = (s.boats ?? []).map((b) => {
    const mins = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
    const how = b.work ? `${b.work.kind === "hoist-out" ? "hoisting out" : b.work.kind === "clear-away" ? "clearing away" : "hoisting in"}: ${b.work.stage}, ${mins(b.work.left)} left`
      : b.stage !== "afloat" ? b.stage
      : b.duty === "making-sail" ? "alongside, making sail to go away"
      : b.hauling ? "has the ship's line, hauling alongside"
      : b.alongside ? "afloat, alongside on her boat rope"
      : b.towed ? "in tow astern on her painter"
      : `away, ${b.duty === "returning" ? "returning" : b.duty === "lying-to" ? "lying to" : b.duty === "at-work" ? "at her work" : b.duty === "landing" ? "at the shore" : "leading"}`;
    // Her officer's own mind, from her frame: the leg of his course, or how his coming alongside stands.
    const o = frame.ships.find((x) => x.id === b.id)?.officer;
    const mind = !o ? "" : o.duty === "leading" ? ` (leg ${Math.min(o.leg + 1, o.course.length)} of ${o.course.length}, ${o.plan})`
      : o.duty === "returning" ? ` (${o.marks?.runIn ? "running in to her place" : "making for the gate"}, ${o.plan})`
      : o.duty === "lying-to" ? " (course run)" : "";
    // What we signalled or hailed her to do (T38).
    const told = o?.told ? `, ${o.told}` : "";
    return `<div><b>${b.name}</b> ${how}${mind}${told}</div>`;
  }).join("");
  (boats.parentElement as HTMLElement).hidden = !s.boats?.length;

  // Ground tackle (anchoring.md, A11): each anchor in use and how it stands. Hidden while none is.
  const tackle = $("tackle"), lines = tackleLines(s.anchors);
  tackle.innerHTML = lines.map((x) => `<div>${esc(x)}</div>`).join("");
  (tackle.parentElement as HTMLElement).hidden = !lines.length;

  // Ships that touch and what holds them (B4). Hidden when there are none.
  const aboard = $("close"), near = closeLines(frame.close, frame.t, (id) => frame.ships.find((x) => x.id === id)?.name ?? id);
  aboard.innerHTML = near.map((x) => `<div>${esc(x)}</div>`).join("");
  (aboard.parentElement as HTMLElement).hidden = !near.length;

  // Signals: every hoist going up or flying, whose it is, where, and what it says. Hidden when there are none.
  const signals = $("signals");
  const places: Record<string, string> = { masthead: "at her masthead", "main-topgallant": "at the main", "mizzen-topgallant": "at the mizzen" };
  signals.innerHTML = frame.ships.flatMap((x, i) => (x.hoists ?? []).map((h) => {
    const state = h.bendingOn !== undefined ? `bending on, ${Math.ceil(h.bendingOn)} s` : h.kind === "signal" ? (h.preparative ? "flying, preparative up" : "flying, executed") : "flying";
    const glass: Record<string, string> = { unseen: "not yet seen aboard", seen: "seen, the midshipman's glass on it", read: "read", late: "read late", unread: "not made out" };
    return `<div class="finding"><b>${esc(i === 0 ? "ship" : x.name)}</b> ${places[h.place] ?? h.place}: ${esc(h.meaning)}<br><span class="dim">${esc(h.flags.map((f) => f.name).join(", "))}; ${state}${h.answered ? "; answered" : ""}${h.state ? `; ${glass[h.state]}` : ""}</span></div>`;
  })).join("") + frame.ships.filter((x) => x.sight).map((x) => {
    // How her flags show to our glass now: the truth the midshipman's reading depends on.
    const g = x.sight!, cab = (m: number) => (m / 185.2).toFixed(1);
    const how = g.why === "edge-on" ? `edge-on (${Math.round(g.angle)}°): cannot be read at any distance`
      : g.why === "too-far" ? `too far: ${cab(g.range)} cables, readable to ${cab(g.limit)} at ${Math.round(g.angle)}°`
      : g.why ? g.why : `readable: ${Math.round(g.angle)}° to the eye, ${cab(g.range)} cables off, good to ${cab(g.limit)}`;
    return `<div class="finding"><b>${esc(x.name)}</b>'s flags to our glass: ${how}${g.blindFor !== undefined ? `<br><span class="dim">blind ${Math.round(g.blindFor)} s (he warns at 60)</span>` : ""}</div>`;
  }).join("");
  (signals.parentElement as HTMLElement).hidden = !frame.ships.some((x) => x.hoists?.length || x.sight);

  // Guns: each side's guns by stage, what they hold, how many are loading or held in by the sea; the
  // day's powder. Hidden while every gun is secured and empty and no powder is issued.
  const gunsBox = $("guns");
  const side = (name: "starboard" | "larboard") => {
    const mine = (s.guns ?? []).filter((g) => g.side === name);
    if (!mine.length) return "";
    const count = (f: (g: (typeof mine)[number]) => boolean) => mine.filter(f).length;
    const shots = new Map<string, number>();
    for (const g of mine) if (g.loaded) shots.set(g.loaded, (shots.get(g.loaded) ?? 0) + 1);
    const held = [...shots].map(([k, n]) => `${n} ${k}`).join(", ") || "none";
    return `<div><b>${name}</b> ${count((g) => g.stage === "run-out")} out, ${count((g) => g.stage === "cast-loose")} in, ${count((g) => g.stage === "secured")} secured`
      + `<br><span class="dim">loaded: ${held}; loading ${count((g) => !!g.loading)}; ready ${count((g) => !!g.ready)}; awash ${count((g) => g.awash)}</span></div>`;
  };
  const p = s.powder;
  const fired = s.shots ?? [];
  const lastFired = fired.length ? `<div>fired in the last ${Math.ceil(Math.max(...fired.map((x) => x.age)))} s: ${fired.length}`
    + `${fired.some((x) => x.laid) ? ` (${fired.filter((x) => x.laid === "short").length} short, ${fired.filter((x) => x.laid === "over").length} over)` : ""}</div>` : "";
  const fx = frame.effects ?? [], hits = (part: string) => fx.filter((e) => e.kind === "strike" && e.part === part).length;
  const fell = fx.length || frame.projectiles?.length ? `<div>in flight ${frame.projectiles?.length ?? 0}; in the last 10 s struck: hull ${hits("hull")}, sails ${hits("sail")}, masts ${hits("mast")}, rigging ${hits("rigging")}; `
    + `fell in the sea ${fx.filter((e) => e.kind === "splash").length}, grazes ${fx.filter((e) => e.kind === "graze").length}</div>` : "";
  // Each side's gun captains' estimates (fall-of-shot.md): the middle of their errors in range and its spread, their line.
  const estimated = (s.guns ?? []).filter((g) => g.estimate);
  const pct = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)}%`;
  const mid = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
  const estimates = estimated.length ? (() => {
    const e = estimated.map((g) => g.estimate!.error), l = estimated.map((g) => g.estimate!.line);
    return `<div>estimates of the range: ${pct(mid(e))} (${pct(Math.min(...e))} to ${pct(Math.max(...e))}); line ${mid(l).toFixed(2)}°; falls seen ${Math.max(...estimated.map((g) => g.estimate!.seen))}</div>`;
  })() : "";
  const lastFall = s.fell ? `<div>last broadside${s.fell.notional ? " (umpire's call)" : ""}: ${s.fell.decks.map((d) => `${d.deck} ${d.along >= 0 ? "+" : "−"}${Math.abs(d.along).toFixed(0)} m, ${d.across.toFixed(2)}°`).join("; ")}</div>` : "";
  gunsBox.innerHTML = side("starboard") + side("larboard") + lastFired + fell + estimates + lastFall + (p ? `<div>${p.blank ? "blank" : "filled"} powder: ${p.left} of ${p.issued} rounds</div>` : "");
  (gunsBox.parentElement as HTMLElement).hidden = !s.guns && !p;

  officersPanel(frame);
  mindPanel(frame);
  damagePanel(frame);

  const picked = frame.ships.find((x) => x.id === selected);
  if (selected) $("inspector").textContent = JSON.stringify(picked ? shownShip(picked, !!view.captainsEye) : null, (_k, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v), 1);
}

/** An opposing captain's mind (the-opposing-captain.md, P6): his plan and how it goes, the decision in hand, the last taken. */
function mindPanel(frame: Frame): void {
  const box = $("mind");
  const minds = frame.ships.filter((x) => x.mind);
  (box.parentElement as HTMLElement).hidden = !minds.length || !mindPanelShown(!!view.captainsEye);
  const pct = (p: number) => `${Math.round(p * 100)}%`;
  box.innerHTML = minds.map((v) => {
    const m = v.mind!;
    const plan = m.plan ? `<b>${esc(m.plan.kind)}</b> since ${clock(m.plan.since).slice(0, 5)}${m.plan.status ? `, ${esc(m.plan.status)}` : ""}${m.plan.range ? `, range ${Math.round(m.plan.range)} m` : ""}${m.plan.rake ? `, across her ${m.plan.rake}` : ""}` : "no plan";
    const pending = m.pending ? `<div>thinking (${esc(m.pending.why)}), due ${clock(m.pending.due).slice(0, 8)}${m.pending.answered ? `, answered by ${esc(m.pending.answered)}` : ""}: ${m.pending.options.map(esc).join(", ")}</div>` : "";
    const last = m.last ? `<div>last: ${esc(m.last.why)} at ${clock(m.last.at).slice(0, 5)} → <b>${esc(m.last.chosen)}</b> by ${esc(m.last.by)}<br><span class="dim">${Object.entries(m.last.probs).map(([k, p]) => `${esc(k)} ${pct(p)}`).join(", ")}</span></div>` : "";
    const ch = m.character, k = m.learnt;
    const character = ch ? `<div class="dim">character: the rules' choice ${pct(ch.doctrine)}, range ×${ch.range.toFixed(2)}, alarm ${Math.round(ch.alarm)} s ahead, thinks ×${ch.think.toFixed(2)}, his plan holds ${ch.hold.toFixed(1)}</div>` : "";
    const cr = m.crew;
    const crew = cr ? `<div class="dim">crew: guns ${cr.gunnery.toFixed(2)} (a round ×${cr.pace.toFixed(2)} an average crew's), sails ${cr.training.toFixed(2)}, mishandles ${pct(cr.stays)} of tacks; officers ${cr.seamanship.toFixed(2)}, master ${cr.master.toFixed(2)}</div>` : "";
    const learnt = k ? `<div class="dim">learned: she stood to cross him ${k.crossings}×${k.rakedBow !== null ? `, raked his bow ${clock(k.rakedBow).slice(0, 5)}` : ""}${k.rakedStern !== null ? `, raked his stern ${clock(k.rakedStern).slice(0, 5)}` : ""}; looks ${Math.round(k.foresee)} s ahead</div>` : "";
    return `<div class="finding"><b>${esc(v.name)}</b>: ${esc(m.temperament)}, believes the ${esc(m.enemy)} ${esc(m.believes)}${m.fighting ? "" : ", not fighting"}${m.strategy ? `; strategy ${esc(m.strategy)}` : ""}${m.pressing ? "; <b>pressing</b>" : ""}${m.retaking ? `; <b>retaking the ${esc(m.retaking)}</b>` : ""}${m.boards ? `<br>boarding: ${m.boards.comes ? "<b>coming at her</b>" : m.boards.goes ? "would go" : "would not"}, odds ${m.boards.odds.toFixed(1)}${m.boards.reasons.length ? `, for: ${esc(m.boards.reasons.join(", "))}` : ""}${m.boards.against.length ? `, against: ${esc(m.boards.against.join(", "))}` : ""}${m.boards.stands ? "; can't get away, waits at the rail" : m.boards.fears ? "; hauling off from her" : m.boards.lets ? "; would let her come" : ""}` : ""}${character || learnt || crew ? character + crew + learnt : "<br>"}plan: ${plan}${pending}${last}<span class="dim">orders ${m.orders}, inside the half cable ${m.fouls} looks</span></div>`;
  }).join("");
}

/** The umpires' rulings on each ship (gunnery.md, D8). */
function damagePanel(frame: Frame): void {
  const box = $("damage");
  const ruled = frame.ships.filter((x) => x.damage || x.work?.length || x.sweeps || x.nerve || x.fires?.length);
  (box.parentElement as HTMLElement).hidden = !ruled.length;
  box.innerHTML = ruled.map((v) => {
    // The work in hand (ticket T7; absent in older recordings): the parties with their men, the sailmaker's sails.
    const work = v.work?.length ? `<br>work in hand: ${v.work.map((w) => w.id.startsWith("sailmaker:")
      ? `sailmaker, ${esc(w.id.slice(10).replace(/-/g, " "))} (${dur(w.left ?? 0)} of his work)`
      : `${esc(w.id.replace(/[-:]/g, " "))}, ${w.men} men${w.done !== undefined ? ` (done ${clock(w.done).slice(0, 5)})` : ""}`).join("; ")}` : "";
    // Her sweeps (sweeps.md; absent in older recordings): how they stand, all or half manned, the men tired, the push.
    const sw = v.sweeps;
    // Her fires (T125; absent when none): the truth, and for another ship's course what our people have told.
    const fires = v.fires?.length ? `<br>fires: ${v.fires.map((f) => `${esc((f.sail ?? f.place).replace(/-/g, " "))} ${f.aloft ? "aloft" : "on deck"}, ${f.size.toFixed(1)} of 8${f.told ? ` (told ${f.told})` : ""}`).join("; ")}` : "";
    const sweeps = sw ? `<br>sweeps: ${sw.state}${sw.state === "in" ? "" : `, ${sw.manned === "half" ? "half" : "all"} manned${sw.tired ? ", the men tired" : ""}${sw.push ? `, pushing ${(sw.push / 1000).toFixed(1)} kN` : ""}`}${sw.broken ? `, ${sw.broken} shot away` : ""}` : "";
    // Her people's nerve at quarters (the-ships-company-plan.md, K2; only with --nerve): by place, as the first lieutenant
    // names them, how many crews in each state and the lowest nerve there; the playtest of 2026-12-19 found raw ids hard to read.
    const nv = v.nerve;
    const places = new Map<string, { n: Record<string, number>; low: number }>();
    for (const g of nv?.groups ?? []) {
      const p = places.get(g.place) ?? { n: {}, low: 1 };
      p.n[g.state] = (p.n[g.state] ?? 0) + 1;
      p.low = Math.min(p.low, g.nerve);
      places.set(g.place, p);
    }
    const order = ["broken", "breaking", "flagging", "holding"];
    const placeLine = ([place, p]: [string, { n: Record<string, number>; low: number }]) =>
      `${esc(place.replace(/^the /, ""))}: ${order.filter((s) => p.n[s]).map((s) => `${p.n[s]} ${s}`).join(", ")} (low ${Math.round(p.low * 100)}%)`;
    const shaken = [...places].filter(([, p]) => Object.keys(p.n).some((s) => s !== "holding"));
    const nerve = nv ? `<br>nerve: a ${esc(nv.band)} company (${nv.standing >= 0 ? "+" : ""}${nv.standing})${nv.guard ? `, guard ${Math.round(nv.guard * 100)}%` : ""}${shaken.length ? `<br>${shaken.map(placeLine).join("<br>")}` : "; all holding"}${nv.shocks.length ? `<br><span class="dim">shocks: ${nv.shocks.map(esc).join(", ")}</span>` : ""}` : "";
    if (!v.damage) return `<div class="finding"><b>${esc(v.name)}</b>${work}${fires}${sweeps}${nerve}</div>`;
    const d = v.damage!;
    const groups = Object.entries(d.out).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([g, n]) => `${esc(g)} ${n}`).join(", ");
    const cut = d.cut.length ? `; cut: ${d.cut.map((x, i) => `${esc(x.group)}${i === 0 ? ` (knotted ${clock(x.done).slice(0, 5)})` : ""}`).join(", ")}` : "";
    const wounded = Object.entries(d.wounded).map(([id, share]) => `${esc(id)} ${Math.round(share * 100)}%`).join(", ");
    // Real damage: what her captain has been told, beside the truth (absent in the umpires' game and older recordings).
    const told = d.told ? `<br>told her captain: ${d.told.men} men down, ${d.told.guns} guns dismounted${d.told.pending ? `; ${d.told.pending} not yet told` : ""}${d.told.strikeAtMen !== null ? `; strikes at ${d.told.strikeAtMen} men told` : ""}` : "";
    return `<div class="finding"><b>${esc(v.name)}</b>${d.beaten ? ` <b>${d.told ? "struck" : "beaten"}</b> (${esc(d.beaten.why)})` : ""}: ${d.menOut} of ${d.complement} out of action; guns dismounted ${d.dismounted.length}${cut}${d.wheel ? `; wheel shot away (tackles ${clock(d.wheel.tackles).slice(0, 5)})` : ""}${d.leaks ? `; leaks ${d.leaks}` : ""}${wounded ? `; wounded: ${wounded}` : ""}`
      + told + work + fires + sweeps + nerve + `${groups ? `<br><span class="dim">${groups}</span>` : ""}</div>`;
  }).join("");
}

/** What the officers have noticed: each finding's grace clock, its proposal and its state; the master's judgement of sail. */
function officersPanel(frame: Frame): void {
  const o = frame.officers;
  const box = $("officers");
  if (!o) { box.innerHTML = "<div>not in this recording</div>"; return; }
  const j = o.judgement;
  const rows = [
    `<div>sail set: ${o.plan ?? "not a plan"}</div>`,
    `<div>master would carry: <b>${esc(j.preset)}</b>${j.preset === o.plan ? " (as set)" : ""}</div>`,
    `<div class="dim">for F${j.force} at its top, ${j.designKn} kn, twa ${j.twa.toFixed(1)}°: ${j.speedKn.toFixed(1)} kn, stress ${j.maxStress.toFixed(2)}</div>`,
    `<div class="dim">clocks from ${clock(o.changedAt)}</div>`,
    // At quarters (absent in recordings before 2026-12-06).
    ...(o.quarters ? [`<div><b>at quarters</b>, ${o.quarters.cleared ? "cleared for action" : `clearing for action: ${dur(o.quarters.readyAt - frame.t)} more`}</div>`] : []),
    ...(o.silenced?.length ? [`<div>silenced by the captain: ${o.silenced.map((k) => k.replace(/-/g, " ")).join(", ")}</div>`] : []),
  ];
  for (const f of o.findings) {
    const run = Math.max(0, Math.min(f.grace, frame.t - (f.dueAt - f.grace)));
    // Declined: when he may raise it again, or only if it grows worse.
    const again = f.state !== "declined" ? "" : f.againAt === null || f.againAt === undefined ? ", again only if worse" : f.againAt > frame.t ? `, again in ${dur(f.againAt - frame.t)}` : ", may raise it again";
    const clockText = f.state === "watching" ? `${dur(run)} of ${dur(f.grace)}` : `${f.state}${again}`;
    rows.push(`<div class="finding ${f.state}">${f.role}: ${f.kind.replace(/-/g, " ")} (${f.nature}), ${clockText}<br><span class="dim">proposes ${esc(f.proposal)}</span></div>`);
  }
  if (!o.findings.length) rows.push("<div>nothing noticed</div>");
  // The enemy's fire as the first lieutenant judges it from what arrives, beside her captain's choice (T106; absent in older recordings).
  for (const e of o.enemyFire ?? []) {
    rows.push(`<div class="finding">first lieutenant: ${esc(e.name)} firing ${e.judged.shot} at our ${e.judged.aim} (${e.judged.changes} changes told)<br><span class="dim">truth: ${e.truth.shot}, laid at the ${e.truth.aim}</span></div>`);
  }
  // Keeping station (absent in recordings before 2026-12-06).
  const st = frame.ships[0]?.station;
  if (st) {
    const reckoned = st.estimate ? `makes her ${st.estimate.speedKn.toFixed(1)} kn, ${Math.round(st.estimate.course)}°` : "judging her";
    const spill = spillLine(st.spill);
    const gain = st.gainKn === undefined ? "" : ` (${Math.abs(st.gainKn)} kn ${st.gainKn > 0 ? "over" : "under"} her speed)`;
    rows.push(`<div class="finding">${st.lateS ? `officer of the watch (${st.lateS} s late), following` : `master: ${st.mode} on`} ${esc(st.name)}${gain}${st.onStation ? ", on station" : ""}<br><span class="dim">${reckoned}; wants ${st.wantKn.toFixed(1)} kn; ${spill}${st.cannot ? `; ${st.cannot === "heels" ? "she has the heels of us" : st.cannot === "handy" ? "no slower and handy: we overrun her" : "we overrun her"}` : ""}</span></div>`);
  }
  // A speed of our own (absent when he holds none, and in older recordings).
  const sk = frame.ships[0]?.speedKept;
  if (sk) {
    const spill = spillLine(sk.spill);
    rows.push(`<div class="finding">master: holding ${sk.kn} kn<br><span class="dim">${spill}${sk.cannot ? `; ${sk.cannot === "heels" ? "she will not make it" : sk.cannot === "handy" ? "no slower and handy" : "she will not go so slow"}` : ""}</span></div>`);
  }
  // Laying a vessel aboard, or keeping her alongside (absent when he is not, and in older recordings).
  const al = frame.ships[0]?.alongside;
  if (al) {
    const stage = { chasing: "chasing for her quarter", crossing: "crossing under her stern", ranging: "ranging up", dropping: "dropping back", closing: "abreast, edging in", alongside: "alongside" }[al.phase];
    const where = al.phase === "chasing" || al.phase === "crossing" ? "" : `${Math.abs(al.astern).toFixed(0)} m ${al.astern >= 0 ? "astern" : "ahead"} of his place, ${al.gap.toFixed(0)} m rail to rail; `;
    rows.push(`<div class="finding">master: laying ${esc(al.name)} aboard, her ${al.side} side: ${stage}<br><span class="dim">${where}${spillLine(al.spill)}</span></div>`);
  }
  // Steering a vessel's course (absent in recordings before the order existed).
  const hc = frame.ships[0]?.herCourse;
  if (hc) {
    const reckoned = hc.estimate ? `makes her ${hc.estimate.speedKn.toFixed(1)} kn, ${Math.round(hc.estimate.course)}°` : "judging her";
    const helm = hc.helm === "full and by" ? "full and by: she lies closer to the wind than we can" : hc.helm === "her course" ? "the helm on her course" : "the helm as it was";
    rows.push(`<div class="finding">master: steering ${esc(hc.name)}'s course<br><span class="dim">${reckoned}; ${helm}${hc.named === null ? "" : `; named ${hc.named}°`}</span></div>`);
  }
  // The con (absent in recordings before the-con.md): who has the helm and the sails, and what the master means to do with his.
  const con = frame.ships[0]?.con;
  if (con) rows.push(`<div class="finding">con: <span class="dim">${esc(con.words)}</span></div>`);
  // Where the captain is (absent until he first goes below, the-chart-table.md): below, the officer of the watch has the deck.
  const cap = o.captain;
  if (cap && (cap.at === "below" || cap.to)) rows.push(`<div class="finding">captain: <span class="dim">${cap.to ? `on the ladder, going ${cap.to === "below" ? "below" : "on deck"}` : "below at the chart; the officer of the watch has the deck"}</span></div>`);
  // The watch on every vessel in sight (absent in recordings before 2026-12-07): its figure, or the time still wanted for one.
  const watched = frame.ships[0]?.watch ?? [];
  if (watched.length) {
    const each = watched.map((v) => `${esc(v.name)} ${v.estimate ? `${v.estimate.speedKn.toFixed(1)} kn, ${Math.round(v.estimate.course)}°` : `a figure in ${Math.ceil(v.wait)} s`}`);
    rows.push(`<div class="finding">watch: <span class="dim">${each.join("; ")}</span></div>`);
  }
  if (o.inquiry) rows.push(`<div class="finding asked">asked at ${clock(o.inquiry.at)}: ${esc(o.inquiry.question)}</div>`);
  if (o.objectives?.length) {
    rows.push(`<div class="dim" style="margin-top:6px">objectives</div>`);
    for (const x of o.objectives) rows.push(`<div class="objective ${x.state}">${x.kind.replace(/-/g, " ")} (${x.source}): ${x.state.replace("-", " ")}${x.detail ? `<span class="dim">, ${esc(x.detail)}</span>` : ""}</div>`);
  }
  box.innerHTML = rows.join("");
}

let ordersShown = "";

/** The trial in hand: its written orders, the legs, the time on each and penalties (par is never shown, the user 2026-12-11). */
/** Working up: each exercise, how it stands today, and today's results. */
function boardPanel(frame: Frame): void {
  const box = $("board"), b = frame.board; // absent in recordings before 2026-12-04
  (box.parentElement as HTMLElement).hidden = !b;
  if (!b) return;
  const rows = [`<div><b>Day ${b.day}</b>, wind ${point(b.wind)}</div>`];
  if (b.part) rows.push(`<div class="dim">part ${b.part}: ${b.partName ?? ""}</div>`); // absent in recordings before 2026-12-05
  for (const st of b.stations) {
    const mark = st.state === "done today" || st.state === "done" ? "✓" : st.state === "in hand" ? "▶" : "·";
    const best = b.results.filter((r) => r.trial === st.id && r.accomplished).sort((x, y) => (x.total ?? 0) - (y.total ?? 0))[0];
    rows.push(`<div>${mark} ${st.title}${st.grade ? `: ${st.grade}${best ? ` (${dur(best.total ?? 0)})` : ""}` : ""}${st.limit ? ` · allowed ${dur(st.limit)}` : ""}</div>`);
  }
  for (const r of b.results) if (!r.accomplished) rows.push(`<div class="dim">${r.title}: not accomplished, ${r.reason}</div>`);
  if (b.passage.length) rows.push(`<div class="dim">touched on passage: ${b.passage.join(", ")}</div>`);
  box.innerHTML = rows.join("");
}

function trialPanel(frame: Frame): void {
  const box = $("trial"), ex = frame.exercise;
  (box.parentElement as HTMLElement).hidden = !ex;
  boardPanel(frame);
  // At the close of the day the Orders panel shows the day's letters instead.
  const letters = frame.board?.ended && frame.board.letters?.length ? frame.board.letters.flatMap((l) => [`A letter from ${l.from} (day ${l.day}):`, ...l.paragraphs]) : null;
  const paras = letters ?? (ex?.orders?.length && !(frame.board && ex.result) ? ex.orders : frame.board?.orders ?? ex?.orders ?? []);
  const orders = $("orders"), text = paras.join("\n");
  (orders.parentElement as HTMLElement).hidden = !text;
  if (text !== ordersShown) {
    ordersShown = text;
    orders.innerHTML = paras.map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("");
  }
  if (!ex) return;
  const p = ex.progress, t = (s: number) => dur(s);
  const rows: string[] = [`<div><b>${ex.title}</b></div>`];
  if (ex.kind === "course") {
    rows.push(`<div>start: ${p.started ? "crossed" : "<i>next</i>"}</div>`);
    ex.legs.forEach((l, i) => {
      const split = p.splits.find((x) => x.leg === i);
      const what = l.kind === "mark" ? `mark ${l.id}, leave to ${l.side}` : "the gate";
      rows.push(`<div>${i + 1}. ${what}: ${split ? t(split.elapsed) : p.started && p.leg === i ? "<i>next</i>" : "—"}</div>`);
    });
    rows.push(`<div>finish: ${p.finished ? t(p.elapsed ?? 0) : p.started && p.leg >= ex.legs.length ? "<i>next</i>" : "—"}</div>`);
  } else if (ex.kind === "board") {
    const hoy = frame.objects?.find((o) => o.id === ex.boarding?.vessel);
    rows.push(`<div>start: ${p.started ? "crossed" : "<i>next</i>"}</div>`);
    rows.push(`<div>the hoy: ${hoy?.motion?.state ?? "?"}${hoy?.motion?.state === "under way" ? `, ${(hoy.motion.speed / 0.514444).toFixed(1)} kn` : ""}</div>`);
    rows.push(`<div>${ex.boarding?.taken ? "<b>taken</b>" : ex.boarding?.fast ? "fast alongside" : p.started ? "<i>chase her, lay her aboard</i>" : "—"}</div>`);
  } else if (ex.kind === "lead" && ex.leading) {
    const l = ex.leading, cables = (m: number) => (m / 185.2).toFixed(1);
    rows.push(`<div>clock: ${p.started ? "running since the order to hoist her out" : "<i>starts with “hoist out the cutter”</i>"}</div>`);
    rows.push(`<div>station: ${cables(l.station.min)} to ${cables(l.station.max)} cables behind her by her wake, within ${cables(l.station.width)} of it</div>`);
    rows.push(`<div>${l.led > 0 ? `<b>${l.onStation ? "in station" : p.finished ? "done" : "out of station or not leading"}</b>: out of it ${t(Math.round(l.offStation))} of ${t(Math.round(l.led))} led` : "she has not yet drawn her distance ahead"}</div>`);
    rows.push(`<div>turns made where she made them: ${l.turns.filter((x) => x.nearest <= l.station.width).length} of ${l.turns.length}</div>`);
    rows.push(`<div>her signals answered: ${l.answered} of ${l.signals}${l.blows ? `; <b>run foul of her ${l.blows}×</b>` : ""}</div>`);
  } else if (ex.kind === "mark" && ex.mark) {
    const m = ex.mark;
    rows.push(`<div>clock: ${p.started ? "running since the first gun" : "<i>starts with the first gun at the cask</i>"}</div>`);
    rows.push(`<div>firing station ${Math.round(m.range)} m off the cask; shot from within ${Math.round(m.nearest)} m not counted</div>`);
    rows.push(`<div>fired: ${m.fired}${m.near ? ` (${m.near} from too near)` : ""}</div>`);
    rows.push(`<div><b>effective: ${m.effective}</b> (through a frigate's hull set on the cask; ${m.pass} pass)</div>`);
    rows.push(`<div><b>on the mark: ${m.hits}</b> (through the canvas ${m.canvas}, in the cask ${m.cask})</div>`);
  } else if (ex.station) {
    rows.push(`<div>station: within ${Math.round(ex.station.within)} m, under ${ex.station.maxSpeed} m/s, for ${ex.station.hold} s</div>`);
    rows.push(`<div>held: ${Math.round(p.held ?? 0)} s</div>`);
  }
  rows.push(`<div>time: ${p.elapsed !== null ? t(p.elapsed) : "not started"}${p.penalties ? `, penalties ${t(p.penalties)}` : ""}</div>`);
  if (p.finished && p.total !== null) rows.push(`<div><b>total ${t(p.total)}</b></div>`);
  if (ex.limit !== null && ex.limit !== undefined) rows.push(`<div>allowed: ${t(ex.limit)}${p.elapsed !== null && !p.finished ? `, ${t(Math.max(0, ex.limit - p.elapsed - p.penalties))} left` : ""}</div>`);
  const r = ex.result; // absent in recordings before 2026-12-04
  if (r) rows.push(`<div><b>${r.accomplished ? `accomplished: ${r.grade}` : `not accomplished: ${r.reason}`}</b></div>`);
  box.innerHTML = rows.join("");
}

void boot();
