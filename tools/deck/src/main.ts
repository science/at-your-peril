/**
 * The captain's view (docs/design/the-captains-view.md): the game seen from the quarterdeck of his
 * own ship. It reads only the captain's frame from the /pov channel, which holds nothing he could
 * not see or be told, and the ships' shapes. Orders are typed in the order line and go to the game
 * as if typed at the terminal.
 */
import * as THREE from "three";
import type { PovFrame, SeenThing, Ghost } from "../../../src/present/captain-frame.ts";
import type { ShipShape } from "../../../src/ship/shape.ts";
import type { ChartTool } from "./chart.ts";
import { briefPaper, ordersPage, ordersPaper } from "./orders-panel.ts";
import { deck, goTo, keepDeck } from "./follow.ts";
import { CHART, DECK, inWords, onSite } from "../../../src/present/place.ts";
import { keep, kept } from "./kept.ts";
import { wordsFor } from "./site.ts";
import { asks, asRead, between, Sheet, waits, withoutPapers, type Paper, type SaidPaper } from "./paper.ts";
import { createFeed } from "./feed.ts";
import { fogDensity, glassAim, horizonDip, lowerGlass, nextPitchSetting, offsetToScene, pitchShown, raiseGlass, relativeBearing, steadyStep, swayFactor, type P3, trueBearing, yawOf, type PitchSetting, type Steadying } from "./geometry.ts";
import { buildShip, type RigState, type SailLook, type ShipModel, wheelPlace } from "./ship3d.ts";
import { flagLabels } from "../../../src/core/labels.ts";
import { edgeText, inPicture, markHeight, offView, placeMarkers, type Edge } from "./edges.ts";
import { EdgeHold, type Sighted } from "./edge-hold.ts";
import { dialPoint, horizontalField, noGoZone, onDial, viewWedge, windArrow, windWords } from "./wind.ts";
import { studyPlot, type Plot } from "./plot.ts";
import { courseGlide, ribbonAt, ribbonTicks, type Glide } from "./ribbon.ts";
import { clampPanel, collapsedLines, NARROW, readPanel, type PanelState } from "./panel.ts";
import { buildSea, dryHull, DRY_MAX, SUN, type DryHull, type DryPlace } from "./sea.ts";
import { daylight, lightLabels, sailGlow, shortOfLand, skyVector, smallAtNight, sunStrength } from "./night.ts";
import { bandQuads, bandStrength, chartedOpacity, chartedReach, chartedSegments, chartedWords, lineSharpness } from "./charted.ts";
import { CHARTED_ORDER, ChartedShore } from "./charted3d.ts";
import { centred, GlassHold, MarkInGlass, studyAlpha, studyLines, StudyShown } from "./study.ts";
import { calmed, calmTarget, duskOf, easeToward, motionStep, steadySway, swaySize } from "./pace.ts";
import { buildFogWall } from "./fog.ts";
import { buildGhost, buildShot, buildSplash, splashAt, type Fadeable } from "./things.ts";
import { Book } from "./book.ts";
import type { Passage } from "./passage.ts";
import type { BookFrame } from "../../../src/learn/types.ts";
import { byUrgency, type Alert } from "../../../src/present/alerts.ts";
import { createShow, didWords, ourSignalAt, slateOf } from "./night-signals.ts";
import { glow, NightShow } from "./night3d.ts";
import { alertParts, compassPoint, slateLines, clockLine, shownIn, gunsOut, aloftOrder, inShrouds, ladderOrder, ladderRefusal, ladderWords, markName, mastheadMark, orderName, WORDS_FILTERS, type WordsFilter } from "./words.ts";
import { rangeWords } from "../../../src/core/distance.ts";
import type { ByAccount } from "../../../src/present/by-account.ts";
import type { ChartFrame } from "../../../src/present/chart-frame.ts";
import type { ChartCoast } from "../../../src/present/chart-coast.ts";
import type { Reading } from "../../../src/present/reading.ts";
import type { LandSheet } from "../../../src/present/land.ts";
import { Glimpse } from "./glimpse.ts";
import { LandView } from "./land3d.ts";
import { ground } from "./fine/ground.ts";
import { meshGround } from "./woods.ts";
import { WoodsView } from "./woods3d.ts";
import { ChartPage, type RuledLeg } from "./chart-view.ts";
import { STATIONS, aloftAt, aloftSide, sideFor, goWords, nextStation, shroudsStep, stationAt, stationForKey, weatherSide } from "./stations.ts";
import { blockersOf, firstShown, hiddenBehind, inTheWay, stopped, type Blockers } from "./blocked.ts";
import { HiddenMarks, hidWords, sailWord } from "./hidden.ts";
import { landAway, landBySight, type LandBySight } from "./ashore.ts";
import { fadeStep, seeThroughHole, wantsFade, REST_S, type Hole } from "./sail-fade.ts";
import { buildCrew, type Crew } from "./figures.ts";
import { Folk, Wardrobe } from "./fine/folk.ts";
import { Band } from "./band.ts";
import { FineBand } from "./fine/band.ts";
import { LIMITS, Melee, type Noise } from "./melee.ts";
import { Tackle } from "./tackle.ts";
import { TackleMesh } from "./tackle3d.ts";
import { sinksBy } from "./fine/boatmen.ts";
import { asideOf, dwellStep, roomAt } from "./crew.ts";
import { mastAt } from "./rigging.ts";
import { BowMesh, Track, WakeMesh, wakeMaterial } from "./wake.ts";
import { DeckSound, soundsWanted, type Sounds } from "./sound.ts";
import { FineSound } from "./fine/sound.ts";
import { WHEEL, wheelChoice } from "./wheel.ts";
import { newRounds } from "./boat-guns3d.ts";
import { muzzleOf, Puffs } from "./puffs.ts";
import { HoleBook } from "./holes.ts";
import { Due } from "./due.ts";
import { cardOf, chooseView, instead, type Failure } from "./which-view.ts";
import { Harm, HarmBook } from "./fine/harm.ts";
import { paceAside, UP } from "./fine/aside.ts";
import { Handing } from "./fine/handing.ts";
import { Flights } from "./fine/flights.ts";
import { Wreck } from "./fine/wreck.ts";
import { bodyToScene, sailLook } from "./geometry.ts";
import { buildMarkModel, floatOn } from "./marks3d.ts";
import { compassWords, halfPointName } from "../../../src/core/angles.ts";
import { drawnGround, foundMarks, landmarkGrid, LandmarksView, takenAgo } from "./landmarks3d.ts";
import { angleSet, sextantWords, turnArm } from "./sextant.ts";
import { AnchorGear } from "./anchors3d.ts";
import { reportLines, type BenchReport, type Layer } from "./bench.ts";
import { projected } from "./projected.ts";
import { GRADES, type Grade } from "./fine/grade.ts";
import { firedBy, firedClose, ourFire, type Fired } from "./fine/fired.ts";
import { hullMaker } from "./fine/hull.ts";
import { beforeLand, shownAt } from "./fine/clear.ts";
import { HOY, hoyTrim } from "./fine/hoy.ts";
import { sailMaker } from "./fine/sails.ts";
import { FineView } from "./fine/view.ts";
import { BenchRun, type BenchOptions } from "./bench-run.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const RAD = Math.PI / 180;
const FOV = 60, GLASS_GAIN = 8;

// --- The scene ---------------------------------------------------------------------------------
const canvas = $<HTMLCanvasElement>("view");
/** The new view (docs/design/the-naval-view.md) opens unless the address asks for the old, or this computer cannot draw the new (which-view.ts, T201). */
const choice = chooseView(location.search, cardOf());
const NEW_VIEW = choice.view === "new";
/** Said before the view is begun, which on a slow machine takes a minute: what the browser's console has to say of a page that shows nothing. */
console.info(`The deck: the ${choice.view} view.`);
if (choice.why) { $("view-why").textContent = choice.why; $("view-note").hidden = false; }
$("view-close").onclick = () => { $("view-note").hidden = true; $("cmd-input").focus(); };
if (choice.view === "none") throw new Error(choice.why);
/** The new view has failed as it started: over to the old one, which says why. */
function toOldView(f: Failure): void { location.replace(instead(location.search, f)); }
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !NEW_VIEW, logarithmicDepthBuffer: !NEW_VIEW, reversedDepthBuffer: NEW_VIEW, preserveDrawingBuffer: true });
if (NEW_VIEW) {
  renderer.debug.onShaderError = (gl, _program, vs, fs) => {
    console.error("A shader of the new view was not taken:", gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)); toOldView("shader");
  };
  // Lost in the first half minute, the card could not hold it. Later it is some other mishap (the computer slept, the driver was changed): three.js sees to that.
  canvas.addEventListener("webglcontextlost", () => { if (performance.now() < 30_000) toOldView("lost"); });
}
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
/** The land on a coast (the-coast.md, CS11): sent once as a sheet, placed by each frame. */
const landView = new LandView(scene);
const woodsView = new WoodsView((sheet) => (fine ? ground(sheet) : meshGround(sheet)));
scene.add(woodsView.root);
const landmarksView = new LandmarksView(scene, (id) => { const s = shapeDrawn(id); return s ? buildShip(s, fine ? { sails: sailMaker, hull: hullMaker } : {}) : null; });
/** The pilot's marks are on the chart, and the chart and the sextant are on deck for them; not so the things of a harbour looked into (T312). */
const onPaper = (f: PovFrame | null | undefined): boolean => !!f?.landmarks && !f.harbour;
/** The ground under the marks: the lower of the two that the new view draws, its own near at hand and the blocks beyond. */
let groundOf: { sheet: LandSheet; h: (x: number, y: number) => number } | null = null;
function groundDrawn(sheet: LandSheet): (x: number, y: number) => number {
  if (groundOf?.sheet !== sheet) { const mesh = meshGround(sheet), near = fine ? ground(sheet) : null; groundOf = { sheet, h: near ? (x, y) => Math.min(near(x, y), mesh(x, y)) : mesh }; }
  return groundOf.h;
}
/** The sextant raised in place of the glass, its arm's angle (deg), and the chart held up on deck: in the pilot's channel alone (the-pilots-channel.md, PC5). */
const sextant = { up: false, deg: 0 };
let chartUp = false;
/** A sextant's telescope is of less power than the captain's glass, and its field the wider. ESTIMATE. */
const SEXTANT_GAIN = 4;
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
// Lights seen in the dark (night-and-boats.md, model 10): a ship's lantern or one ashore, each a round point with a little glow. The new view brightens a light sevenfold.
const nightLights = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glow(), color: new THREE.Color(0xffd36a).multiplyScalar(NEW_VIEW ? 1 / 7 : 1), size: 13, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
nightLights.frustumCulled = false; nightLights.renderOrder = CHARTED_ORDER + 0.1;
scene.add(nightLights);
/** The false lights (night3d.ts): the signals of a fleet by night, and when each is shown (night-signals.ts). */
const nightShow = new NightShow(scene, NEW_VIEW ? 7 : 1), flashShow = createShow();
/** When the page began (ms): the captain's own clock. */
const pageStart = performance.now();
/** Whether the midshipman's slate is opened to the whole night's signals. */
let nightSlateOpen = false, nightT = -1;
/**
 * The coast as the captain knows it, faint on the sea at night (charted.ts): the chart's shore and drying edge, laid
 * off from where the master reckons she is. Worked again when the reckoning has moved or a second has passed.
 */
let chartedCoast: ChartCoast | null = null, chartedKey = "", chartedNearest: { dx: number; dy: number } | null = null, chartedShown = false;
let chartedDoubt: number | undefined, chartedFar: number | null = null;
/** For the browser test's comparison: the picture without it. */
let chartedOff = false;
function drawCharted(f: PovFrame, dark: number): void {
  const opacity = chartedOpacity(dark), below = offDeck(f.captain);
  // None in the pilot's channel: she is taken in by the marks on the land, over ground the chart has wrong (the user's UAT, 2026-12-27).
  chartedShown = !!chartedCoast && !!f.reckoned && !onPaper(f) && opacity > 0 && !below;
  // The master's doubt (ce's field, `reckoned.doubt`, metres, his "within so much"): optional, so read loosely.
  chartedDoubt = (f.reckoned as { doubt?: number } | undefined)?.doubt;
  const plain = opacity / chartedOpacity(1);
  charted.show({
    shown: chartedShown && !chartedOff, line: plain * lineSharpness(chartedDoubt), hatching: plain * bandStrength(chartedDoubt),
    reach: chartedReach(f.things.filter((t) => t.kind === "vessel").map((t) => Math.hypot(t.dx, t.dy))), fov: camera.fov, height: window.innerHeight, glass: look.glass,
  });
  if (!chartedShown) { chartedNearest = null; return; }
  const key = `${Math.round(f.reckoned!.lat * 1e4)},${Math.round(f.reckoned!.lon * 1e4)},${chartedDoubt ?? ""},${Math.floor(performance.now() / 1000)}`;
  if (key === chartedKey) return;
  chartedKey = key;
  const shore = chartedSegments(chartedCoast!.shore, f.reckoned!), dry = chartedSegments(chartedCoast!.drying, f.reckoned!);
  charted.lay(shore.points, dry.points, bandQuads(shore.points, chartedDoubt ?? 0));
  chartedNearest = shore.nearest;
  chartedFar = shore.nearest ? Math.hypot(shore.nearest.dx, shore.nearest.dy) : null;
}
/** The night's colours: the haze at the horizon, the sky overhead and the sea. */
const NIGHT_HAZE = new THREE.Color(0x0b1018), NIGHT_ZENITH = new THREE.Color(0x03060c), NIGHT_SEA = new THREE.Color(0x020507), GLASS_SKY = new THREE.Color(0x141b26);
/** A grade asked for in the address (`&quality=low`, `medium` or `full`), or none: then the view finds its own. */
const asGrade = (s: string | null): Grade | null => (s === "low" ? "plain" : s !== null && s in GRADES ? (s as Grade) : null);
const fine = NEW_VIEW ? startFine() : null;
function startFine(): FineView {
  const q = new URLSearchParams(location.search);
  try { return new FineView(renderer, sun, asGrade(q.get("quality") ?? q.get("fine"))); } catch (e) { toOldView("error"); throw e; }
}
/** The charted shore's line and hatching (charted3d.ts). */
const charted = new ChartedShore(scene, fine ? fine.light.u.uEyeNow! : null);
/** The new view's people, made by the tailor (tools/deck/fine/people). */
const wardrobe = NEW_VIEW ? new Wardrobe() : null;
const sea = fine ? fine.ocean : buildSea();
if (fine) scene.add(fine.smoke.mesh);
scene.add(sea.sky, sea.mesh);
/** Her anchor gear: cables, buoys, the launch's hawser (anchoring.md, A11). */
const anchorGear = new AnchorGear(scene);
const fogWall = buildFogWall();
scene.add(fogWall.root);
scene.fog = new THREE.FogExp2(0xbac8d1, fogDensity(7400));
const fogColour = new THREE.Color(0xbac8d1);

// --- What the page holds -----------------------------------------------------------------------
const feed = createFeed({ catchUp: NEW_VIEW });
let shapes: Record<string, ShipShape> = {};
let own: ShipModel | null = null;
let flagWind: number | null = null; // see __deck.flagWind
let eyeOff: [number, number, number] | null = null; // see __deck.eyeOff
const vessels = new Map<string, { model: ShipModel; shape: string; scale: number; bow: BowMesh; crew?: Crew }>();
/** In the new view, the sail each other ship is taking in (fine/handing.ts). */
const handing = new Map<string, Handing>();
/** The sails' glow as last drawn (night.ts, `sailGlow`), for a ship built after it; and whether the moon is drawn. */
let glowNow = 1, moonUp = false;
/** Within this range (m) another ship's people are drawn on her deck. */
const PEOPLE_RANGE = 450;
const marks = new Map<string, { model: Fadeable; shape: string }>();
const ghosts = new Map<string, ReturnType<typeof buildGhost>>();
const shots: THREE.Mesh[] = [], splashes: THREE.Mesh[] = [];
const words: string[] = [];
let connected = false, renders = 0, framesIn = 0;
/** The level the game is in, from its greeting (for the graphics bench's report). */
let scenario: string | undefined;
let ws: WebSocket | null = null;
/** Where the ship has run through the water since the page opened (m east, m north): for the waves' phase only. */
let run = { east: 0, north: 0, t: -1 };

/** Her people, the wakes (ours and each vessel's, kept in the water), and the deck's sounds (the-deck-drawn.md). */
let crew: Crew | null = null;
/** The people of a fight on deck, ours and hers (`PovFrame.fight`, B9): the men (melee.ts), and what draws them on each deck. Null: there is none. */
let fray: { enemy: string; men: Melee; ours: Band | FineBand; hers: Band | FineBand } | null = null;
/** The ropes between us and a ship close aboard (`PovFrame.ropes`, B9): how each runs (tackle.ts), and what draws them. Null: there have been none. */
let tackle: { ship: ShipShape; ropes: Tackle; mesh: TackleMesh; were: boolean } | null = null;
let dwell = { gaze: 0, held: 0 };
/** The captain's eye last drawn, in her body axes (x forward, y starboard). */
let eyeAt = { x: 0, y: 0 };
let lastWall = 0;
const wakeMat = wakeMaterial();
let ownWake: { track: Track; mesh: WakeMesh } | null = null;
let ownBow: BowMesh | null = null;
const wakes = new Map<string, { track: Track; mesh: WakeMesh }>();
const sound: Sounds = fine ? new FineSound() : new DeckSound(soundsWanted(location.search));
let lastShot: PovFrame["shot"] = [];
/** Sails drawn split though the game has them whole: set only by the browser test's `tear`, to judge the look. */
const torn = new Set<string>();
/** Shot holes seen in a hull, ours and others' (holes.ts), kept while the page is open. */
const holes = new HoleBook();
/** What else is struck, and what is drawn of it: the new view's only. */
const blows = new HarmBook(), harms = new WeakMap<ShipModel, Harm>();
/** What hangs of our own spars shot away (fine/wreck.ts). */
let wreck: Wreck | null = null;
/** Harm told and not yet come to in the picture (the new view's). */
const harmDue = new Due();
function showHarm(id: string, m: ShipModel, f: PovFrame, heading: number, wall: number, lost: readonly string[] = []): void {
  let h = harms.get(m); if (!h) harms.set(m, h = new Harm(m, id === "own"));
  const a = (f.wind.from + 180 - heading) * RAD, v = id === "own" ? f.wind.apparentSpeed : f.wind.speed; h.show(blows.of(id), holes.of(id), f.t, wall, { x: Math.cos(a) * v, z: Math.sin(a) * v }, lost);
}
/** The guns' smoke: decoration where each gun fires, kept in the water (puffs.ts). */
const puffs = new Puffs(scene, camera);

// --- Looking -----------------------------------------------------------------------------------
const look = { yaw: 0, pitch: -2, glass: false, eyePitch: -2, station: 0, ribbon: true, names: true, steadied: storedPitchSetting() };
/** The pitch setting (T4), kept in the browser between visits; F8 goes round full, eased and steady. */
function storedPitchSetting(): PitchSetting {
  const v = kept("deck.pitch");
  return v === "eased" || v === "steady" ? v : "full";
}
const PITCH_WORDS: Record<PitchSetting, string> = {
  full: "(Her pitch shown as it is: F8 to ease it.)",
  eased: "(Her pitch eased to a third: F8 to steady it.)",
  steady: "(Her pitch steadied: the deck level fore and aft. F8 to show it as it is.)",
};
/** The left button held on the picture, and the glass's steadying (geometry.ts, `STEADY`), last stepped at `steadyAt` (wall s). */
let buttonDown = false;
let steady: Steadying = { heldFor: 0, effort: 0 };
let steadyAt = 0;
/**
 * The glass held on a vessel in its middle (study.ts), last stepped at `holdAt` (real ms); and when each study was
 * first shown, or shown again by a hold: its lines and the study's plot fade by it.
 */
const glassHold = new GlassHold();
/** One of the pilot's marks in the middle of the glass: its bearing is offered, and measured by Alt+B. */
const markInGlass = new MarkInGlass();
let holdAt = 0;
/** The parts of our own ship that stand in the glass's way (blocked.ts, T117), gathered when she is built. */
let ownBlockers: Blockers | null = null;
/** The pilot's marks hidden from the captain by our own sails and spars (hidden.ts), looked for so often (ms). */
let hiddenMarks = new HiddenMarks(), hiddenAt = -Infinity;
const HIDDEN_EVERY = 400;
/** The land in each direction as it was last worked out, and for where (ashore.ts); and the nearest, when none is in the picture. */
let landSeen: { key: string; land: LandBySight } | null = null, landNear: { dx: number; dy: number } | null = null;
/** The vessel last told hidden behind our ship, so the line comes once a hold. */
let toldHidden: string | null = null;
const studyShown = new StudyShown();
/**
 * The deck's pace (pace.ts): the motion clock the waves and her sway run on, quickened at most a little
 * however fast the game runs; how far her roll and pitch are the steady sway (`calm`); the remembered size of
 * her roll and pitch; the dusk at the picture's edges; and the wall time and game time they were last stepped.
 */
const pace = { motion: 0, calm: 0, dusk: 0, roll: 0, pitch: 0, wall: -1, t: -1 };
/** Set when the first frame puts him on the weather side of the quarterdeck, or he has moved before it came. */
let stationChosen = false;
/** Which shrouds he is in, +1 starboard or −1 larboard, kept from the first frame up there (stations.ts, `shroudsStep`). */
let shroudSide: 1 | -1 | null = null;
/** Our sails faded where his gaze rests, 0 whole to 1 faded (sail-fade.ts), and the ray along his gaze. */
let sailFade = 0;
let lastHole: Hole | null = null;
/** For the browser test's comparison: our sails drawn whole whatever the captain does. */
let seeThroughOff = false, gazeOnSails = false;
const gazeRay = new THREE.Raycaster(), MIDDLE = new THREE.Vector2(0, 0);

/** In the new view, with the glass up he steps round his own mast (fine/aside.ts); `aside` is how far he has gone (m). */
let aside = 0;
/** How far he has got up to look through the glass (m). */
let gotUp = 0;
function stepAside(shape: ShipShape, station: THREE.Vector3, dt: number, serving: ReadonlySet<string>): void {
  const half = Math.atan(Math.tan((FOV / GLASS_GAIN / 2) * RAD) * camera.aspect) / RAD, onDeck = station.y < shape.hull.deck + 3.2;
  // The men who will not step out of his way themselves: those who keep a post, and a gun's crew serving it.
  const where = look.glass && onDeck ? crew?.where() ?? {} : {}, men = look.glass && onDeck ? (crew?.posts() ?? []).filter((p) => where[p.id] && p.z > shape.hull.deck - 3 && (p.fixed || (p.gun && serving.has(p.gun)))).map((p) => ({ ...where[p.id]!, r: 0.28 })) : [];
  const want = look.glass && onDeck ? paceAside({ x: station.x, y: station.z }, look.yaw, half, [...shape.masts.map((m) => ({ x: mastAt(shape, m, station.y), r: 0.24 })), ...men], aside) : 0;
  aside = Math.abs(want - aside) < 0.002 ? want : aside + (want - aside) * Math.min(1, Math.max(0, dt) * 5);
  gotUp += ((look.glass && onDeck ? UP : 0) - gotUp) * Math.min(1, Math.max(0, dt) * 5); station.y += gotUp;
  const a = look.yaw * RAD, room = roomAt(shape, station.x) + 0.05;
  station.x -= Math.sin(a) * aside; station.z = Math.max(-room, Math.min(room, station.z + Math.cos(a) * aside));
}
/** Below, or on the ladder there: nothing of the sea before him. In the shrouds and at the crosstrees it is. */
function offDeck(c: PovFrame["captain"] | undefined): boolean { return !!c && (c.at === "below" ? !inShrouds(c) : c.to !== null && !inShrouds(c)); }
/** How far up he is drawn, brought smoothly to where the game has him, and the side of the mast he is on: the weather side as he goes up (T312). */
let upShown = 0, aloftOn: 1 | -1 | null = null, roundMast = 1;
const toUp = new THREE.Vector3(), upTurn = new THREE.Quaternion();
function stepAloft(f: PovFrame, dt: number): void {
  const up = f.captain?.up ?? 0;
  const was = aloftOn;
  aloftOn = up > 0 || upShown > 0 ? aloftOn ?? (f.wind.apparentAngle >= 0 ? 1 : -1) : null;
  // At the crosstrees he puts his head to the side of the mast that he looks out on; in the shrouds he keeps to those he is climbing.
  if (aloftOn !== null && up >= 1) aloftOn = sideFor(look.yaw, aloftOn);
  roundMast = was === null ? aloftOn ?? 1 : roundMast + ((aloftOn ?? 1) - roundMast) * Math.min(1, 7 * Math.max(0, dt));
  upShown = up === 0 && upShown < 0.04 ? 0 : upShown + (up - upShown) * Math.min(1, 4 * dt);
  // He wants both hands for the shrouds.
  if (look.glass && inShrouds(f.captain)) { lowerSextant(); Object.assign(look, lowerGlass(look)); $("glass-ring").hidden = true; }
}
function stationPoint(shape: ShipShape, frame: PovFrame): THREE.Vector3 {
  if (upShown > 0) { const p = aloftAt(shape, roundMast, upShown, frame.own.masthead); return new THREE.Vector3(p.x, p.z, p.y); }
  // Body axes to the ship's local: x forward, y up, z starboard (ship3d.ts).
  const p = stationAt(shape, look.station, frame.own.eye, shroudSide ?? (frame.wind.apparentAngle >= 0 ? 1 : -1));
  return new THREE.Vector3(p.x, p.z, p.y);
}

// --- The game's messages -----------------------------------------------------------------------
function connect(): void {
  const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}${onSite("/pov", location.pathname)}`;
  ws = new WebSocket(url);
  ws.onopen = () => { connected = true; status(); };
  ws.onclose = () => { connected = false; if (between(sheet.shown)) sheet.clear(); status(); setTimeout(connect, 1500); };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(String(ev.data)) as { type: string; [k: string]: unknown };
    if (msg.type === "shapes") shapes = msg.shapes as Record<string, ShipShape>;
    else if (msg.type === "pov") {
      framesIn++;
      const frame = msg.frame as PovFrame;
      // He comes on deck on the weather side of the quarterdeck.
      if (!stationChosen) { look.station = weatherSide(frame.wind.apparentAngle); stationChosen = true; }
      latestAccount = (msg.account as ByAccount | null | undefined) ?? null;
      feed.push(frame, msg.rate as number, msg.paused as boolean);
      noteNight(frame);
      // A ball newly in flight is a gun fired where it first appears: heard when its sound has crossed the water.
      const fresh: { dx: number; dy: number }[] = [];
      for (const sh of frame.shot) {
        if (lastShot.some((p) => Math.hypot(p.dx - sh.dx, p.dy - sh.dy) < 600)) continue;
        sound.gun(`${Math.round(frame.t)}:${Math.round(sh.dx / 25)}:${Math.round(sh.dy / 25)}`, Math.hypot(sh.dx, sh.dy), (msg.rate as number) || 1, aboutHer(sh, frame.own.heading));
        // Its flash and smoke at the side of the ship that fired it, kept where it was in the water.
        // Each ship's outline along her heading, so a ball from her bow or stern chasers smokes at her bow or stern.
        const ownHull = shapes[frame.own.shape]?.hull;
        const near = [{ dx: 0, dy: 0, half: (ownHull?.beam ?? 10) / 2, ...(ownHull ? { length: ownHull.lwl, heading: frame.own.heading } : {}) },
          ...frame.things.filter((t) => t.kind === "vessel" && shapes[t.shape]).map((t) => ({ dx: t.dx, dy: t.dy, half: shapes[t.shape]!.hull.beam / 2, length: shapes[t.shape]!.hull.lwl, heading: t.heading }))];
        const m = muzzleOf(sh, near);
        if (fine) fresh.push(sh); else puffs.fire({ dx: m.dx + run.east, dy: m.dy + run.north, z: Math.min(sh.z, 4) }, frame.t);
      }
      lastShot = frame.shot;
      if (fine) fineGuns(frame, fresh);
      boatsFired(frame, (msg.rate as number) || 1);
      // Strikes seen on a hull become holes in it.
      const ownShape = shapes[frame.own.shape];
      if (ownShape) {
        const others = frame.things.filter((t) => t.kind === "vessel" && shapes[t.shape]).map((t) => ({ id: t.id, dx: t.dx, dy: t.dy, heading: t.heading, lwl: shapes[t.shape]!.hull.lwl, beam: shapes[t.shape]!.hull.beam }));
        const us = { heading: frame.own.heading, lwl: ownShape.hull.lwl, beam: ownShape.hull.beam, east: run.east, north: run.north };
        // In the new view the mark of a ball is not seen before the picture comes to its moment (T188).
        if (!fine) holes.see(frame.t, frame.falls, us, others);
        else if (frame.falls.length) harmDue.at(frame.t, () => { holes.see(frame.t, frame.falls, us, others); blows.see(frame.t, frame.falls, us, others); });
      }
    }
    else if (msg.type === "log") {
      // On connecting the server tells the page everything said so far: it replaces what the page had.
      if (msg.backlog) { words.length = 0; $("words").replaceChildren(); }
      const papers = addWords(msg.lines as string[], msg.kinds as string[] | undefined, msg.papers as SaidPaper[] | undefined);
      // A question between levels gives place to the next, wherever that was answered; what he is to read before he goes on lies there until he has.
      const lay = sheet.shown?.on ? undefined : papers.filter((p) => p.open || (between(sheet.shown) && between(p.paper))).at(-1);
      if (lay && (!away || asWords)) sheet.open({ ...lay.paper, ...(away && between(lay.paper) ? { also: elsewhere(away) } : {}) });
      const no = msg.backlog ? null : ladderRefusal(msg.lines as string[]);
      if (no) ladderNo = { words: no, until: performance.now() + LADDER_NO_MS };
    }
    else if (msg.type === "book") book.set(msg.book as BookFrame | null);
    else if (msg.type === "alerts") { alerts = msg.alerts as Alert[]; showAlerts(); }
    else if (msg.type === "chart") { chartPage.set(msg.chart as ChartFrame); showOrders(); openAtChart(); layOrders(); }
    else if (msg.type === "legs") chartPage.setLegs(msg.legs as RuledLeg[]);
    else if (msg.type === "passages") chartPage.passages.take(msg.passages as Passage[]);
    else if (msg.type === "chart-coast") { chartPage.setCoast(msg.coast as ChartCoast); chartedCoast = msg.coast as ChartCoast; chartedKey = ""; }
    else if (msg.type === "land") landView.set(msg.land as LandSheet);
    else if (msg.type === "go") follow(msg.to as string, msg.read as Reading | undefined);
    else if (msg.type === "hello") { setAshore(!!msg.ashore); scenario = msg.scenario as string | undefined; sheet.clear(); ordersDue = !!msg.fresh; clearWorld(); if (msg.fresh) { look.yaw = 0; if (!look.glass) look.pitch = -2; } briefed = inCabin = false; chartPage.setCoast(null); chartPage.setLegs([]); chartPage.close(); chartPage.passages.take([]); landView.set(null); chartedCoast = null; chartedKey = ""; hiddenMarks = new HiddenMarks(); landSeen = null; }
  };
}

/** The page that has the game just now, if it is not this one (all-on-the-page.md, P4); and whether he asked to have it here in words. */
let away: string | null = null, asWords = inWords(location.search);
const elsewhere = (to: string) => ({ words: to === CHART ? "The chart itself" : "In paintings", act: () => goTo(to) });
/** He is to be at `to`: this page goes there, when he has read what there is to read first. */
function follow(to: string, read?: Reading): void {
  away = to === DECK ? null : to;
  if (!away && asWords) { asWords = false; history.replaceState(null, "", deck()); }
  if (read && !asWords) sheet.open({ ...read, on: away ? { words: "Go on", act: () => goTo(to) } : { words: "Go on deck", act: layOrders } });
  else if (away && !asWords) goTo(away);
  else if (sheet.shown?.on) sheet.clear();
}

function send(line: string): void {
  glimpse.putAway();
  book.given();
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "command", line }));
}

function status(): void {
  const el = $("conn");
  el.textContent = connected ? "on deck" : wordsFor("no game: start it with npm start", "the game has stopped: load this page again");
  el.className = connected ? "ok" : "bad";
}

/** Between levels, and before the first (all-on-the-page.md, P3): there is no ship, and the page is the paper, what has been said and the line he answers in. */
function setAshore(is: boolean): void {
  document.body.classList.toggle("ashore", is);
  const input = $<HTMLInputElement>("cmd-input");
  aboardHint ||= input.placeholder;
  input.placeholder = is ? "Choose above, or answer here (Enter)." : aboardHint;
  // The ship is not drawn meanwhile (boot's loop), and not heard.
  if (is && heardBefore === null) { heardBefore = sound.muted; sound.setMuted(true); }
  else if (!is && heardBefore !== null) { sound.setMuted(heardBefore); heardBefore = null; }
}
let aboardHint = "", heardBefore: boolean | null = null;

/** Whatever is to be read and is not said aboard, on paper over the deck (paper.ts; all-on-the-page.md, P2). */
const sheet = new Sheet($("paper"), { send, closed: () => $<HTMLInputElement>("cmd-input").focus() });
/** What he sees through the glass when he is told of it, painted (glimpse.ts). */
const glimpse = new Glimpse($("glimpse"));
/** The book beside a lesson or a trial (book.ts). */
const book = new Book($("book"), { take: (tool) => chartPage.setTool(tool as Parameters<typeof chartPage.setTool>[0]), back: () => $<HTMLInputElement>("cmd-input").focus(), send: (line) => { send(line); $<HTMLInputElement>("cmd-input").focus(); }, fill: (line) => { const input = $<HTMLInputElement>("cmd-input"); input.value = line; input.focus(); }, look: (id) => {
  const f = feed.latest(), t = f?.things.find((x) => x.id === id);
  if (t && f) { look.yaw = relativeBearing(t.dx, t.dy, f.own.heading); if (!look.glass) look.pitch = -2; }
} });
/** The least room the open book is left at the foot of the page, its tab and the order line counted (px). */
const BOOK_LEAST = 200;
addEventListener("resize", () => book.fit());
/** Under the slate; at the chart, at its foot. */
function placeBook(f: PovFrame): void {
  const el = $("book"), below = f.captain?.at === "below", foot = Math.max($("slate").getBoundingClientRect().bottom, $("signals").hidden ? 0 : $("signals").getBoundingClientRect().bottom) + 6;
  // Open, it keeps room for the words to be pressed, over the foot of a slate that would leave it none.
  const top = below ? "" : `${el.classList.contains("open") ? Math.min(foot, innerHeight - BOOK_LEAST) : foot}px`;
  if (el.hidden) return;
  el.classList.toggle("at-chart", below);
  // Not from under his hand: the slate grows and shrinks as she sails, and the button he was about to press went with it.
  if (!below && el.style.top && book.held) return;
  if (el.style.top !== top) { el.style.top = top; el.style.setProperty("--book-top", top || "50vh"); book.fit(); }
}
/** The level has just begun, and his orders are still to be laid before him (P1). */
let ordersDue = false;
function layOrders(): void {
  const c = chartPage.chart;
  if (!ordersDue || !c || sheet.shown?.on) return;
  ordersDue = false;
  if (c.written && !c.plan) readOrders(true);
}
/** His written orders on the paper: as the level begins, by Alt+R, or from the Orders tab. Where he has the chart to work first, they are laid over it as they were. */
function readOrders(opening = false): void {
  const c = chartPage.chart;
  if (c?.plan) { showBrief(0); return; }
  if (c?.written) sheet.open({ title: "Your orders", lines: [], made: () => ordersPaper(chartPage.chart!), ...(opening ? { opening: true as const } : {}) });
  else addWords(["(There are no written orders, sir.)"]);
}

/** The last paper told that asks him something; and whether one taken up again from the words may still be answered, or only read: what was asked between levels is past when he is at sea. */
let asking: Paper | null = null;
const liveYet = (p: Paper): boolean => !asks(p) || (p === asking && (!waits(p) || document.body.classList.contains("ashore")));

/** Lines for the officers' words, each with who it is from (the server's kinds; the page's own notes are the ship's); a long reading is put away under its title, and all of them are given back. */
function addWords(lines: string[], kinds?: string[], said?: SaidPaper[]): { paper: Paper; open: boolean }[] {
  const box = $("words"), { entries, papers } = withoutPapers(lines, kinds, said);
  words.push(...lines.filter((l) => l.trim()));
  asking = papers.filter((p) => asks(p.paper)).at(-1)?.paper ?? asking;
  for (const { text, kind, paper } of entries) {
    if (!text.trim()) continue;
    const p = document.createElement("p");
    p.textContent = text;
    p.dataset.kind = kind ?? "ship";
    if (text.startsWith("> ")) p.className = "typed";
    if (paper) { p.className = "paper"; p.title = "Read it again"; p.addEventListener("click", () => sheet.open(liveYet(paper) ? paper : asRead(paper))); }
    box.appendChild(p);
  }
  while (box.childElementCount > 500) box.firstElementChild!.remove();
  $("log").hidden = box.childElementCount === 0 && !chartPage.chart?.written;
  showWords();
  return papers;
}

/** The filter on the officers' words (the user, 2026-12-10): the bar above them, or F4 for the next. */
let wordsFilter: WordsFilter = "all";
function setWordsFilter(f: WordsFilter): void {
  wordsFilter = f;
  for (const b of $("log-tabs").querySelectorAll("button")) b.classList.toggle("on", b.dataset.filter === f);
  showWords();
}
/**
 * Which lines show: those the filter shows; folded, only the newest few of them and every question since
 * the captain last spoke, whatever the filter (panel.ts: the game's questions are never hidden).
 */
function showWords(): void {
  const box = $("words"), ps = [...box.querySelectorAll("p")];
  // The Alerts filter (T145): the open alerts in the log's place.
  box.hidden = wordsFilter === "alerts" || wordsFilter === "orders";
  $("written").hidden = wordsFilter !== "orders";
  $("alerts").hidden = wordsFilter !== "alerts";
  const shown = ps.map((p) => shownIn(wordsFilter, p.dataset.kind));
  if (!panel.collapsed) ps.forEach((p, i) => { p.hidden = !shown[i]; });
  else {
    const keep = new Set(collapsedLines(ps.map((p) => ({ kind: p.dataset.kind ?? "ship", text: p.textContent ?? "" })), shown));
    ps.forEach((p, i) => { p.hidden = !keep.has(i); });
  }
  box.scrollTop = box.scrollHeight;
}
/** What is asked of him just now, for the slate. */
const aim = (): string | undefined => chartPage.chart?.written?.aim;
/** The Orders tab (the user's UAT, 2026-12-26): what is asked of him just now, and his written orders whole; made again only when they change, and he is left at the place where he was reading. */
let ordersShown = "";
function showOrders(): void {
  const c = chartPage.chart, says = JSON.stringify([c?.orders ?? null, c?.written ?? null]);
  if (says === ordersShown) return;
  ordersShown = says;
  const box = $("written"), top = box.scrollTop;
  box.replaceChildren(...ordersPage(c, () => readOrders()));
  box.scrollTop = top;
}
/** What is open and wants the captain (T145), as the server last sent it. */
let alerts: Alert[] = [];
/**
 * The alerts, the urgent first, each with a button for each of its answers: a click sends the answer through the order
 * line, as if typed, so it is in the command log. The Alerts tab counts them; the slate shows the urgent ones.
 */
function showAlerts(): void {
  const box = $("alerts");
  box.replaceChildren();
  const open = byUrgency(alerts);
  for (const a of open) {
    const div = document.createElement("div");
    div.className = `alert ${a.kind}${a.urgent ? " urgent" : ""}`;
    const { text, answers } = alertParts(a);
    for (const line of text) { const p = document.createElement("p"); p.textContent = line; div.appendChild(p); }
    for (const { line: answer, words: said, long } of answers) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = said;
      if (long) b.className = "long";
      b.addEventListener("click", () => { send(answer); $<HTMLInputElement>("cmd-input").focus(); });
      div.appendChild(b);
    }
    box.appendChild(div);
  }
  if (!open.length) { const p = document.createElement("p"); p.className = "none"; p.textContent = "Nothing open, sir."; box.appendChild(p); }
  const tab = $("log-tabs").querySelector<HTMLButtonElement>('button[data-filter="alerts"]');
  if (tab) {
    tab.querySelector(".long")!.textContent = open.length ? `Alerts (${open.length})` : "Alerts";
    tab.querySelector(".short")!.textContent = open.length ? `⚑${open.length}` : "⚑";
    tab.classList.toggle("urgent", open.some((a) => a.urgent));
  }
  const now = feed.latest();
  if (now) $("slate").textContent = slateLines(now.told, now.anchors?.slate, alerts, now.soundings, aim()).join("\n");
}
function buildWordsTabs(): void {
  const bar = $("log-tabs");
  for (const f of WORDS_FILTERS) {
    const b = document.createElement("button");
    b.type = "button";
    b.title = f.label;
    b.innerHTML = `<span class="long">${f.label}</span><span class="short">${f.short}</span>`;
    b.dataset.filter = f.id;
    b.addEventListener("click", () => { setWordsFilter(f.id); $<HTMLInputElement>("cmd-input").focus(); });
    bar.appendChild(b);
  }
  setWordsFilter(wordsFilter);
}

/** The words panel's size and fold (panel.ts), kept in the browser as F8's setting is. */
const PANEL_KEY = "deck.words";
let panel: PanelState = readPanel(kept(PANEL_KEY));
function applyPanel(save = false): void {
  panel = clampPanel(panel, { w: window.innerWidth, h: window.innerHeight });
  const log = $("log");
  log.style.setProperty("--log-w", `${panel.w}px`);
  log.style.setProperty("--words-h", `${panel.h}px`);
  log.classList.toggle("narrow", panel.w < NARROW);
  log.classList.toggle("collapsed", panel.collapsed);
  $("log-fold").textContent = panel.collapsed ? "▸" : "▾";
  showWords();
  if (save) keep(PANEL_KEY, JSON.stringify(panel));
}
function foldWords(): void {
  panel = { ...panel, collapsed: !panel.collapsed };
  applyPanel(true);
}
/** The grips: the left edge sets the width (the panel stands against the right), the foot the height, the corner both. */
function wirePanel(): void {
  $("log-fold").addEventListener("click", () => { foldWords(); $<HTMLInputElement>("cmd-input").focus(); });
  const grip = (id: string, w: boolean, h: boolean) => {
    const el = $(id);
    let from: { x: number; y: number; w: number; h: number } | null = null;
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, w: panel.w, h: panel.h }; });
    el.addEventListener("pointermove", (e) => {
      if (!from) return;
      panel = { ...panel, w: w ? from.w - (e.clientX - from.x) : panel.w, h: h ? from.h + (e.clientY - from.y) : panel.h };
      applyPanel();
    });
    const done = () => { if (from) { from = null; applyPanel(true); $<HTMLInputElement>("cmd-input").focus(); } };
    el.addEventListener("pointerup", done);
    el.addEventListener("pointercancel", done);
  };
  grip("log-grip-w", true, false);
  grip("log-grip-h", false, true);
  grip("log-grip", true, true);
  window.addEventListener("resize", () => applyPanel());
  applyPanel();
}

function clearWorld(): void {
  for (const v of vessels.values()) { scene.remove(v.model.root); v.model.dispose(); v.bow.dispose(); v.crew?.dispose(); }
  for (const m of marks.values()) { scene.remove(m.model.root); m.model.dispose(); }
  for (const g of ghosts.values()) scene.remove(g.root);
  vessels.clear(); marks.clear(); ghosts.clear();
  puffs.clear();
  fine?.smoke.clear();
  holes.clear(); blows.clear(); harmDue.clear(); flights.clear(); theirFire = -99; ballsNew = null; toFire = [];
  if (own) { scene.remove(own.root); own.dispose(); own = null; ownBow?.dispose(); ownBow = null; }
  if (crew) { crew.dispose(); crew = null; }
  endFray();
  for (const w of [...wakes.values(), ...(ownWake ? [ownWake] : [])]) { scene.remove(w.mesh.mesh); w.mesh.dispose(); }
  wakes.clear(); ownWake = null;
  run = { east: 0, north: 0, t: -1 };
}

// --- Drawing a frame ---------------------------------------------------------------------------
function drawFrame(f: PovFrame, wall: number): void {
  const shape = shapes[f.own.shape];
  if (!shape) return;
  harmDue.upTo(f.t);
  if (!own || own.shape.id !== shape.id) {
    if (own) { scene.remove(own.root); own.dispose(); ownBow?.dispose(); }
    if (crew) crew.dispose();
    own = buildShip(shape, { own: true, ...(fine ? { sails: sailMaker, hull: hullMaker } : {}) });
    ownBlockers = blockersOf(own.root);
    ownBow = new BowMesh(wakeMat, shape.hull.outline, shape.hull.lwl);
    own.root.add(ownBow.mesh);
    wreck = fine ? new Wreck(own.root, shape) : null;
    crew = wardrobe ? new Folk(shape, { shadows: true }, wardrobe) : buildCrew(shape, { shadows: true });
    own.root.add(crew.root);
    scene.add(own.root);
  }
  // The air: clear haze or fog, from how far one can see round her.
  const seen = [...f.seeTo].sort((a, b) => a - b)[Math.floor(f.seeTo.length / 2)]!;
  const fogginess = Math.max(0, Math.min(1, 1 - seen / 7400));
  // By night everything is darkened by the light of the sky; by day (or with no sky in the frame) nothing changes.
  const day = f.sky ? daylight(f.sky.lux) : 1, dark = 1 - day;
  fogColour.set(0xbac8d1).lerp(new THREE.Color(0xc7cbcc), fogginess).lerp(NIGHT_HAZE, dark);
  (scene.fog as THREE.FogExp2).color.copy(fogColour);
  (scene.fog as THREE.FogExp2).density = fogDensity(seen);
  // The mill was as black as the sky behind it: with the glass to his eye, which gathers light, a little more is seen of the sky over the pilot's marks (2026-12-29).
  const over = !fine && look.glass && f.landShapes ? dark : 0;
  sea.colour(over ? fogColour.clone().lerp(GLASS_SKY, over) : fogColour, new THREE.Color(0x4f7fae).lerp(new THREE.Color(0xb9bfc2), fogginess).lerp(NIGHT_ZENITH, dark).lerp(GLASS_SKY, over), new THREE.Color(0x1b4541).lerp(new THREE.Color(0x4b5a5c), fogginess).lerp(NIGHT_SEA, dark), fogginess);
  const toSun = f.sky ? new THREE.Vector3(...skyVector(f.sky.sun.bearing, f.sky.sun.altitude)) : SUN;
  sea.sun(toSun, day);
  // The moon where the frame has her above the horizon; her phase drawn from the sun's place (night.ts, moonLit).
  sea.moon(f.sky && f.sky.moon.altitude > 0 ? new THREE.Vector3(...skyVector(f.sky.moon.bearing, f.sky.moon.altitude)) : null);
  moonUp = !!f.sky && f.sky.moon.altitude > 0;
  // The sails' own pale glow, by the light: faint on a dark night (night.ts).
  glowNow = sailGlow(day);
  own?.glow(glowNow);
  for (const v of vessels.values()) v.model.glow(glowNow);
  sun.position.copy(toSun).multiplyScalar(120);
  sun.intensity = 1.9 * (f.sky ? sunStrength(f.sky.sun.altitude) : 1);
  hemi.intensity = 1.6 * (0.03 + 0.97 * day);
  drawCharted(f, dark);
  sea.fog(fogColour, fogDensity(seen));
  wakeMat.uniforms.uFogColour!.value.copy(fogColour);
  wakeMat.uniforms.uFogDensity!.value = fogDensity(seen);
  renderer.setClearColor(fogColour);
  fogWall.update(f.seeTo, Math.max(...f.seeTo), fogColour);

  // Her own run through the water, for the waves.
  if (run.t >= 0 && f.t > run.t) {
    const dt = f.t - run.t;
    run.east += f.own.speed * dt * Math.sin(f.own.heading * RAD);
    run.north += f.own.speed * dt * Math.cos(f.own.heading * RAD);
  }
  run.t = f.t;
  stepPace(f, wall);
  sea.update(pace.motion, f.sea.waveHeight, f.sea.period, f.sea.from, run.east, run.north, f.wind.force);
  // Her wake, laid in the water from her stern.
  if (!ownWake) { ownWake = { track: new Track(), mesh: new WakeMesh(wakeMat) }; scene.add(ownWake.mesh.mesh); }
  const water = { x: run.east, z: -run.north };
  const stern = bodyToScene(-shape.hull.lwl / 2, 0, 0, yawOf(f.own.heading));
  ownWake.track.add(stern[0] + water.x, stern[2] + water.z, f.t);
  ownBow?.update(f.own.speed);
  // In the new view the wake is in the water's own foam, and to work the ribbon out as well took most of the page's time.
  if (!fine) ownWake.mesh.update(ownWake.track, { x: stern[0] + water.x, z: stern[2] + water.z }, shape.hull.beam, f.t, water, waterLine);

  // Her own ship, from her heading, heel and roll, and her pitch (bow up turns her body's forward x toward y).
  // Her roll and pitch: the game's own at x1; at speed a steady sway of the same size, so the deck does not shake (pace.ts).
  const roll = calmed(f.own.roll, steadySway(pace.roll, f.sea.period, pace.motion), pace.calm);
  const pitch = calmed(f.own.pitch ?? 0, steadySway(pace.pitch, f.sea.period, pace.motion, Math.PI / 2), pace.calm);
  own.root.rotation.set((f.own.heel + roll) * RAD, yawOf(f.own.heading), pitchShown(pitch, look.steadied) * RAD);
  // In the new view she rises and falls with the water she lies in.
  own.root.position.set(0, fine ? fineHeave(shape, f) : 0, 0);
  own.update(ownRig(f, wall));
  // Her own ensign is not in her captain's glass (the user's seed replayed, 2026-12-18): looking aft, it streamed across
  // half the glass's field and hid the Furet. He would step round it; the picture leaves it out while the glass is up.
  own.flagsRoot.visible = own.sparsRoot.visible = !look.glass;
  own.holes(holes.of("own"));
  if (fine) { showHarm("own", own, f, f.own.heading, wall, f.own.lost); wreck?.show(f.own.lost, f.t, wall, f.own.roll + f.own.heel, f.wind.apparentAngle >= 0 ? -1 : 1); }
  own.root.updateMatrixWorld(true);

  // In the weather shrouds, a tack or wear brings him down to the weather side of the quarterdeck (T119), the glass
  // lowered. Each picture, so the side he went up on is the one drawn when he went, whether or not a frame has come.
  const up = shroudsStep({ station: look.station, side: shroudSide }, f.wind.apparentAngle);
  shroudSide = up.side;
  if (up.station !== look.station) {
    if (look.glass) { Object.assign(look, lowerGlass(look)); $("glass-ring").hidden = true; }
    look.station = up.station;
    if (up.words) addWords([up.words]);
  }
  // The eye: at its station, looking where the captain looks, the glass swaying with her.
  stepAloft(f, Math.max(0, Math.min(1, wall - lastWall)));
  const station = stationPoint(shape, f), aloft = upShown > 0;
  if (fine) stepAside(shape, station, wall - lastWall, new Set(f.own.working ?? []));
  const eye = own.root.localToWorld(station.clone());
  camera.position.copy(eye);
  if (eyeOff) camera.position.add(new THREE.Vector3(...eyeOff));
  const lit = f.night ? (f.lights ?? []).filter((l) => l.kind !== "ship") : (f.lights ?? []), from: P3 = [camera.position.x, camera.position.y, camera.position.z];
  nightLights.geometry.setAttribute("position", new THREE.Float32BufferAttribute(lit.flatMap((l) => { const p = offsetToScene(l.dx, l.dy), at: P3 = [p[0], p[1] + l.height, p[2]]; return l.kind === "lantern" ? shortOfLand(from, at) : at; }), 3));
  nightLights.visible = lit.length > 0;
  // Her people: anyone in the captain's way steps aside once his eye has rested a moment.
  const dt = Math.max(0, Math.min(1, wall - lastWall));
  lastWall = wall;
  dwell = dwellStep(dwell, look.yaw, dt);
  // Nobody on deck is in the way of an eye above their heads; the lookout at the same mast gives him his side of it.
  eyeAt = { x: station.x, y: station.z };
  if (crew instanceof Folk) { crew.helm = f.own.rudder ?? 0; crew.lost = f.own.lost; crew.out = gunsOut(f.told.quarters); blowOver(crew, f, f.own.heading); }
  crew?.update({
    weather: f.wind.apparentAngle >= 0 ? 1 : -1, quarters: !!f.told.quarters, time: wall, dt,
    eye: eyeAt, gaze: look.yaw, ...(aloft && aloftOn === 1 ? { beside: "lookout-main" } : {}), held: dwell.held, onDeck: f.captain?.at !== "below" && !aloft,
    working: new Set(f.own.working ?? []), brought: f.own.brought ?? 0, ...(f.fight ? { fight: fray?.men.wheelLost ? "hers" as const : "ours" as const } : {}), // the lookouts alone, when the enemy has the quarterdeck
  });
  // The left button held with the glass up steadies it for a while (swayFactor), until the arms tire.
  // Up to a second a picture, so a slow page steadies and tires at the same pace as a quick one.
  steady = steadyStep(steady, buttonDown && look.glass, Math.max(0, Math.min(1, wall - steadyAt)));
  steadyAt = wall;
  const k = swayFactor(steady);
  const sway = look.glass ? { y: k * (0.35 * Math.sin(wall * 1.1) + 0.04 * f.own.roll), p: k * 0.25 * Math.sin(wall * 1.7 + 1) } : { y: 0, p: 0 };
  camera.rotation.set((look.pitch + sway.p) * RAD, yawOf(f.own.heading) - (90 + look.yaw + sway.y) * RAD, 0);
  if (sextant.up && (!look.glass || !onPaper(f))) lowerSextant();
  const fov = look.glass ? FOV / (sextant.up ? SEXTANT_GAIN : GLASS_GAIN) : FOV;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // Our sails seen through (T119, sail-fade.ts): inside the glass's field, or where his gaze has rested on sea they hide.
  const onDeck = f.captain?.at !== "below";
  let onSails = false;
  if (onDeck && !look.glass && dwell.held >= REST_S) {
    camera.updateMatrixWorld(true);
    gazeRay.setFromCamera(MIDDLE, camera);
    onSails = own.sailHit(gazeRay);
  }
  gazeOnSails = onSails;
  sailFade = fadeStep(sailFade, onDeck && !look.glass && wantsFade({ held: dwell.held, onSails, elevation: look.pitch }), dt);
  lastHole = onDeck && !seeThroughOff ? seeThroughHole({ glass: look.glass, amount: sailFade, fov: camera.fov, width: window.innerWidth, height: window.innerHeight, dpr: renderer.getPixelRatio(), drawn: fine?.finish.scale, aloft: Math.min(1, 3 * upShown) }) : null;
  own.seeThrough(lastHole, toUp.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(upTurn).invert()), Math.tan((camera.fov * Math.PI) / 360));

  drawThings(f, wall);
  drawFray(f, shape, onDeck && !aloft && look.station < 4 ? { x: station.x, y: station.z } : null);
  drawTackle(f, shape);
  nightShow.update(f, onDeck ? f.night : undefined, flashShow.at(wall), camera, window.innerHeight, (x, z) => sea.heightAt(x, z));
  anchorGear.update(f.anchors?.gear ?? [], f.things, shape.hull.lwl, f.own.heading, (x, z) => sea.heightAt(x, z), (id) => shapeDrawn(id)?.hull.lwl ?? 7);
  landView.place(f.land);
  woodsView.place(landView.sent, f.land);
  // The light gone, they are drawn still, and that is all: no names, and nothing for the glass (the user, 2026-12-28). The light that falls on the rock is for his own eye (2026-12-29).
  landmarksView.starlight = fine ? 3.2 : 1; landmarksView.traced = !fine; landmarksView.lit = !!fine;
  landmarksView.place(f.landShapes ?? f.landmarks, fogColour, day, landView.sent && f.land ? drawnGround(groundDrawn(landView.sent), f.land) : null, look.glass);
  if (f.landmarks && onDeck) lookForMarks(f, shape);
  landNear = onDeck ? landOutOfPicture(f, seen, day) : null;
  const dry = dryPlaces(eye, shape);
  dryNow = dry.length;
  sea.dry(dry);
  drawGhosts(f.ghosts);
  drawShot(f);
  if (fine) {
    splashes.forEach((m) => { m.visible = false; });
    fineFire(f);
    // A strike belongs to its own moment: the newest frame's are told before the picture has come to it.
    const told = Math.max(f.t, feed.latest()?.t ?? f.t);
    for (const e of f.falls) { const age = f.t - (told - e.age); if (age < 0) continue; const at = offsetToScene(e.dx, e.dy); const fresh = fine.smoke.fall(at[0] + run.east, at[2] - run.north, () => (e.kind === "strike" ? (e.z ?? 2) : sea.heightAt(at[0], at[2])), age, f.t, e.kind); if (fresh) { const q = aboutHer(e, f.own.heading); sound.fall?.(e.kind, q.ahead, q.right); } }
    drawFine(f, toSun, seen, fogginess, dt);
  }
  const toward = (f.wind.from + 180) * RAD, density = fogDensity(seen);
  puffs.update(f.t, f.wind.speed, { x: Math.sin(toward), z: -Math.cos(toward) }, (dx, dy) => offsetToScene(dx - run.east, dy - run.north), (d) => Math.exp(-((density * d) ** 2)));
}

/** Left out, to measure what they cost (the page's handle). */
const frayOff = (): boolean => !!(window as unknown as { __deck?: { frayOff: boolean } }).__deck?.frayOff;
function endFray(): void { if (!fray) return; for (const b of [fray.ours, fray.hers]) { b.root.removeFromParent(); b.dispose(); } fray = null; }

/** The ropes that hold two ships together (B9), and what is left of them for a while when they have gone. */
function drawTackle(f: PovFrame, shape: ShipShape): void {
  if (!own || (!f.ropes && !tackle?.were)) return;
  if (tackle && (tackle.ship !== shape || tackle.mesh.root.parent !== own.root)) { tackle.mesh.dispose(); tackle = null; }
  if (!tackle) { tackle = { ship: shape, ropes: new Tackle(shape), mesh: new TackleMesh(), were: false }; own.root.add(tackle.mesh.root); }
  own.root.updateMatrixWorld(true); const up = own.root, fresh = new Set<string>();
  const strands = tackle.ropes.step(f.ropes, {
    shape: (id) => vessels.get(id)?.model.shape,
    inOurs: (p, id) => { const m = vessels.get(id)!.model.root; if (!fresh.has(id)) { m.updateMatrixWorld(true); fresh.add(id); } const q = up.worldToLocal(m.localToWorld(new THREE.Vector3(p[0], p[2], p[1]))); return [q.x, q.z, q.y]; },
  }, f.t);
  tackle.were = !!f.ropes || strands.length > 0; tackle.mesh.draw(strands);
}

/** The fight on deck (B9): the men of both sides where the frame has them, their smoke and the noise of it. */
function drawFray(f: PovFrame, shape: ShipShape, eye: { x: number; y: number } | null): void {
  const t = f.fight && f.things.find((x) => x.id === f.fight!.enemy), v = t && vessels.get(t.id);
  if (!f.fight || !t || !v || !own || !crew || frayOff()) { endFray(); return; }
  const band = () => (wardrobe?.ready ? new FineBand({ shadows: true }, wardrobe) : new Band({ shadows: true }));
  if (fray?.enemy !== t.id) { endFray(); fray = { enemy: t.id, men: new Melee({ ours: shape, hers: v.model.shape }, fine ? LIMITS.fine : LIMITS.plain), ours: band(), hers: band() }; own.root.add(fray.ours.root); }
  if (fray.hers.root.parent !== v.model.root) v.model.root.add(fray.hers.root);
  const at = aboutHer(t, f.own.heading), kept = Object.values(crew.where());
  fray.men.step(f.fight, { ahead: at.ahead, right: at.right, turned: ((t.heading - f.own.heading + 540) % 360) - 180 }, f.t, eye, kept);
  // His eye in her own axes, for how nearly each man is drawn.
  own.root.updateMatrixWorld(true); v.model.root.updateMatrixWorld(true); const his = own.root.worldToLocal(camera.position.clone()), hers = v.model.root.worldToLocal(camera.position.clone());
  fray.ours.update(fray.men.on("ours"), pace.motion, { x: his.x, y: his.z }); fray.hers.update(fray.men.on("hers"), pace.motion, { x: hers.x, y: hers.z }); fray.hers.fade(Math.sqrt(t.air), fogColour);
  for (const n of fray.men.noises()) frayNoise(n, n.deck === "ours" ? own.root : v.model.root, f);
}
function frayNoise(n: Noise, on: THREE.Object3D, f: PovFrame): void {
  const p = on.localToWorld(new THREE.Vector3(n.x, n.z, n.y)), at = { dx: p.x, dy: -p.z }, off = Math.hypot(at.dx - camera.position.x, at.dy + camera.position.z), q = aboutHer(at, f.own.heading);
  const d = new THREE.Vector3(Math.cos(n.toward), 0, Math.sin(n.toward)).transformDirection(on.matrixWorld);
  if (n.kind === "gun") {
    if (sound instanceof FineSound) sound.fired(off, q, latestRate); else sound.gun(`grape:${f.t.toFixed(1)}:${n.x.toFixed(1)}`, off, latestRate, q);
    if (fine) fine.smoke.gun({ x: p.x + run.east, y: p.y, z: p.z - run.north }, d, 0.13, f.t); else puffs.fire({ dx: at.dx + d.x + run.east, dy: at.dy - d.z + run.north, z: p.y }, f.t, 0.55);
    return;
  }
  sound.fray(n.kind, off, q, latestRate); if (n.kind === "steel") sound.fray("cries", off, q, latestRate);
  if (n.kind === "musket" || n.kind === "pistol") {
    const long = n.kind === "musket" ? 1.2 : 0.5; if (!fine) puffs.fire({ dx: at.dx + d.x * long + run.east, dy: at.dy - d.z * long + run.north, z: p.y }, f.t, n.kind === "musket" ? 0.13 : 0.09);
  }
}

/** What of ours stands between the eye and each of the pilot's marks, from where he stands and from every other place on deck (hidden.ts). */
function lookForMarks(f: PovFrame, shape: ShipShape): void {
  const now = performance.now();
  if (!own || !ownBlockers || now - hiddenAt < HIDDEN_EVERY) return;
  hiddenAt = now;
  const side = shroudSide ?? (f.wind.apparentAngle >= 0 ? 1 : -1);
  const eyes = STATIONS.map((_, i) => { if (i === look.station || upShown > 0) return camera.position; const p = stationAt(shape, i, f.own.eye, side); return own!.root.localToWorld(new THREE.Vector3(p.x, p.z, p.y)); });
  // Those he has found; and with the glass up any other, for he is told if a mast is in the way.
  const wanted = (f.landmarks ?? []).filter((m) => m.found || look.glass);
  hiddenMarks.look(now / 1000, new Map(wanted.map((m) => {
    const points = landmarkGrid(m).map((g) => { const [x, y, z] = offsetToScene(g.dx, g.dy); return new THREE.Vector3(x, y + g.up, z); });
    return [m.id, eyes.map((eye) => { const sails: (string | null)[] = upShown > 0 ? points.map(() => null) : own!.sailsTo(eye, points); /* from aloft they are seen through (sail-fade.ts) */ return points.map((p, i) => (sails[i] !== null ? sailWord(shape, sails[i]!) : stopped(eye, [p], ownBlockers!)[0]!)); })];
  })));
}

/** The nearest land by day when none of it is in the picture (ashore.ts); worked again when she has run some way. With the glass up he is looking for something. */
function landOutOfPicture(f: PovFrame, seen: number, day: number): { dx: number; dy: number } | null {
  const sheet = landView.sent;
  if (!sheet || !f.land || look.glass || chartedOpacity(1 - day) > 0) return null;
  const key = `${Math.round(f.land.dx / 60)},${Math.round(f.land.dy / 60)},${Math.round(f.land.tide)},${Math.round(seen / 200)}`;
  if (landSeen?.key !== key) landSeen = { key, land: landBySight(sheet, f.land, seen) };
  return landAway(landSeen.land, f.own.heading + look.yaw, horizontalField(camera.fov, camera.aspect) / 2);
}

/** What of the French signals has come in this frame: to be shown in its turn, and each gun heard when it is. */
function noteNight(f: PovFrame): void {
  if (!f.night) return;
  const wall = (performance.now() - pageStart) / 1000, added = flashShow.note(f.night.flashes, wall, f.t < nightT - 1, f.t);
  nightT = f.t;
  for (const s of added) if (s.what === "gun") {
    const d = Math.max(12, Math.hypot(s.dx, s.dy));
    setTimeout(() => sound.gun(s.key, d, 4, aboutHer(s, f.own.heading)), Math.max(0, (s.at - wall) * 1000));
  }
}

/** The midshipman's slate of their signals: a few lines, and the whole of it when it is clicked. */
function drawNightSlate(f: PovFrame): void {
  const el = $("signals"), below = !!f.captain && f.captain.at === "below";
  el.hidden = !f.night?.slate;
  if (!f.night?.slate) return;
  el.classList.toggle("open", nightSlateOpen); el.classList.toggle("at-chart", below);
  const html = `<b>Their signals</b> <span class="more">${nightSlateOpen ? "less" : "all of them"}</span>${slateOf(f.night.slate, f.t, nightSlateOpen).map((l) => `<p>${esc(l)}</p>`).join("")}`;
  if (el.innerHTML !== html) el.innerHTML = html;
  el.style.top = below ? "" : `${$("slate").getBoundingClientRect().bottom + 6}px`;
}

/** The wind along a deck, for the clothes of the people on it. */
function blowOver(c: Folk, f: PovFrame, heading: number): void { const to = (f.wind.from + 180 - heading) * RAD; c.wind.set(Math.cos(to), 0, Math.sin(to)).multiplyScalar(f.wind.speed); }

/** The new view's own work for the moment, once everything is in its place (docs/design/the-naval-view.md). */
function drawFine(f: PovFrame, toSun: THREE.Vector3, seen: number, fogginess: number, dt: number): void {
  const v = fine!, shape = own!.shape, down = (f.wind.from + 180) * RAD;
  v.dress(own!.root, true);
  // As plain to the eye as in the old view, whose fog was darker: hence the power. In clear weather no paler than the air itself makes her.
  const clearOf = (id: string) => { const t = f.things.find((x) => x.id === id); return t ? Math.max(shownAt(t.air, fogginess), Math.exp(-((Math.hypot(t.dx, t.dy) * fogDensity(seen)) ** 2))) : 1; };
  // A boat or a mark by night thins into what is behind her, which is the sea: no haze of the sky's colour over her.
  const smalls = new Map(f.things.map((t) => [t.id, smallOf(f, t)]));
  for (const [id, x] of vessels) { const small = smalls.get(id), clear = THREE.MathUtils.lerp(clearOf(id), 1, small?.lift ?? 0); if (x.shape === "sail") { v.unknown(x.model.root, x.model.shape.masts[0]!.tops.at(-1)!, clear); continue; } v.dress(x.model.root, false, clear, small); x.model.fade(1, fogColour); x.crew?.fade(1, fogColour); x.bow.mesh.visible = false; }
  for (const [id, x] of marks) { const small = smalls.get(id); v.dress(x.model.root, false, THREE.MathUtils.lerp(clearOf(id), 1, small?.lift ?? 0), small); x.model.fade(1, fogColour); }
  for (const [id, root] of landmarksView.roots) { const m = (f.landShapes ?? f.landmarks)?.find((x) => x.id === id); if (m) v.dress(root, false, m.kind === "vessel" ? Math.max(shownAt(m.air, fogginess), Math.exp(-((Math.hypot(m.dx, m.dy) * fogDensity(seen)) ** 2))) : shownAt(m.air, fogginess), undefined, m.kind === "vessel" ? beforeLand(fogginess) : 0); }
  v.land(landView.wide, landView.rocks, landView.sent, f.land, scene, woodsView.root);
  // Their wakes are in the water's own foam.
  for (const w of [...wakes.values(), ...(ownWake ? [ownWake] : [])]) w.mesh.mesh.visible = false;
  if (ownBow) ownBow.mesh.visible = false;
  fogWall.root.visible = false;
  v.prepare({
    sun: toSun, sunAltitude: f.sky?.sun.altitude ?? 40, moon: f.sky && f.sky.moon.altitude > 0 ? new THREE.Vector3(...skyVector(f.sky.moon.bearing, f.sky.moon.altitude)) : null, day: f.sky ? daylight(f.sky.lux) : 1, force: f.wind.force, windFrom: f.wind.from, t: f.t, seen, density: fogDensity(seen), fogginess, eye: camera.position, seaTime: pace.motion,
    lamp: lampAt(), glass: look.glass ? glassAt(f) : null, shift: { x: -run.east, z: run.north }, wind: { x: Math.sin(down) * f.wind.speed, z: -Math.cos(down) * f.wind.speed },
    hulls: [
      { x: 0, z: 0, heading: f.own.heading, length: shape.hull.lwl, beam: shape.hull.beam, speed: f.own.speed, ...above(shape) },
      ...f.things.filter((t) => t.kind === "vessel" && !t.alongside && vessels.has(t.id) && t.shape !== "sail").sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy)).slice(0, 3).map((t) => {
        const m = vessels.get(t.id)!, at = offsetToScene(t.dx, t.dy);
        return { x: at[0], z: at[2], heading: t.heading, length: m.model.shape.hull.lwl, beam: m.model.shape.hull.beam, speed: wakes.get(t.id)?.track.speed() ?? 0, ...above(m.model.shape) };
      }),
    ],
  }, dt);
}

/** The lamp in our binnacle, in the scene. */
function lampAt(): { x: number; y: number; z: number; way: THREE.Vector3 } {
  const w = wheelPlace(own!.shape), p = own!.root.localToWorld(new THREE.Vector3(w.x + 0.90, w.z + 0.72, 0)), q = own!.root.localToWorld(new THREE.Vector3(w.x - 0.10, w.z + 0.82, 0));
  return { x: p.x, y: p.y, z: p.z, way: q.sub(p).normalize() };
}
/** A place so far east and north of us, as forward and to starboard of us. */
function aboutHer(p: { dx: number; dy: number }, heading: number): { ahead: number; right: number } { const h = heading * RAD; return { ahead: p.dx * Math.sin(h) + p.dy * Math.cos(h), right: p.dx * Math.cos(h) - p.dy * Math.sin(h) }; }
/** How high her side stands above the water and how high her sails, for what the sea shows of her. */
function above(s: ShipShape): { rail: number; tall: number } { return { rail: s.hull.open ? s.hull.rail : (s.hull.raised?.rail ?? s.hull.rail), tall: Math.max(2, ...s.masts.map((m) => m.tops.at(-1)! * 0.72)) }; }
/** Where on the sea the glass is looking: a cable or two off, or the vessel nearest the middle of it. */
function glassAt(f: PovFrame): { x: number; z: number } {
  const a = (f.own.heading + look.yaw) * RAD, on = f.things.filter((t) => t.kind === "vessel").map((t) => ({ d: Math.hypot(t.dx, t.dy), off: Math.abs(Math.atan2(Math.sin(Math.atan2(t.dx, t.dy) - a), Math.cos(Math.atan2(t.dx, t.dy) - a))) })).filter((x) => x.off < 0.12).sort((p, q) => p.off - q.off)[0], d = Math.min(1500, Math.max(120, on?.d ?? 350));
  return { x: Math.sin(a) * d, z: -Math.cos(a) * d };
}

/** Our boats firing on soldiers at a beach (T292), and a vessel's gun with no ball in it (orders/picket.ts): each round heard when its sound has come, and seen where the flash was in sight, from the boat's bow for the carronade. */
const roundsTold = new Set<string>();
const BOAT_BORE = { carronade: 0.115, swivel: 0.04, signal: 0.1 }, BOAT_LOUD = { carronade: 0.6, swivel: 0.25, signal: 1 };
function boatsFired(frame: PovFrame, rate: number): void {
  for (const s of newRounds(roundsTold, frame.boatGuns)) {
    const h = s.heading * RAD, dx = s.dx + Math.sin(h) * 3.5, dy = s.dy + Math.cos(h) * 3.5, off = Math.hypot(dx, dy), at = aboutHer({ dx, dy }, frame.own.heading);
    if (sound instanceof FineSound) sound.fired(off, at, rate, BOAT_LOUD[s.gun]);
    else sound.gun(`boat:${s.t}:${s.gun}`, off, rate, at, BOAT_LOUD[s.gun]);
    if (!s.flash) continue;
    const up = s.gun === "signal" ? 2.4 : 1.2;
    if (!fine) { puffs.fire({ dx: dx + run.east, dy: dy + run.north, z: up }, frame.t); continue; }
    const p = offsetToScene(dx, dy);
    fine.smoke.gun({ x: p[0] + run.east, y: up + sea.heightAt(p[0], p[2]) * 0.6, z: p[2] - run.north }, { x: Math.sin(h), y: 0.02, z: -Math.cos(h) }, BOAT_BORE[s.gun], frame.t);
  }
}

/** The guns fired, for the new view: found from two sightings of each ball (fine/fired.ts), and shown when the picture comes to their moment. */
/** The new view's balls (fine/flights.ts): each leaves its gun with the flash. */
const flights = new Flights(), flown: THREE.Mesh[] = [];
let theirFire = -99, ballsNew: { t: number; balls: { dx: number; dy: number }[]; working: string[] } | null = null, toFire: { t: number; g: Fired }[] = [];
function fineGuns(frame: PovFrame, fresh: { dx: number; dy: number }[]): void {
  // A frame told while the clock stands is no moment passing.
  if (latestPaused) { ballsNew = { t: frame.t, balls: [], working: frame.own.working }; return; }
  flights.note(frame.t, frame.shot, frame.falls);
  const ships = [{ id: "own", dx: 0, dy: 0, heading: frame.own.heading, shape: frame.own.shape }, ...frame.things.filter((t) => t.kind === "vessel")].flatMap((t) => { const s = shapes[t.shape]; return s ? [{ id: t.id, dx: t.dx, dy: t.dy, heading: t.heading ?? 0, length: s.hull.lwl, guns: s.guns }] : []; });
  const was = ballsNew && frame.t > ballsNew.t && frame.t < ballsNew.t + 3 ? ballsNew : null, t = was?.t ?? frame.t, once: { dx: number; dy: number }[] = [];
  // Our own guns by which of them have gone back to loading, with shot about; whatever its track, no ball of ours is then another's.
  const now = frame.falls.filter((e) => e.age < 0.6), loading = was ? frame.own.working.filter((g) => !was.working.includes(g)) : [], ours = loading.length > 0 && (was!.balls.length > 0 || now.length > 0) && ships[0]?.id === "own";
  if (ours) for (const g of ourFire(loading, ships[0]!, t)) toFire.push({ t, g });
  if (was?.balls.length) {
    // Both sightings from where we are now: she has sailed on between them.
    const sailed = frame.own.speed * (frame.t - was.t), h = frame.own.heading * RAD, first = was.balls.map((b) => ({ dx: b.dx - Math.sin(h) * sailed, dy: b.dy - Math.cos(h) * sailed }));
    // Shown as soon as told, though she fired up to a second ago: a flash already over would never be seen.
    for (const g of firedBy(first, was.t, frame.shot, frame.t, ships, once)) if (!(ours && g.ship === "own")) { toFire.push({ t, g }); if (g.ship !== "own") theirFire = frame.t; }
  }
  if (was && !ours) {
    const struck = now.filter((e) => e.kind === "strike" && Math.hypot(e.dx, e.dy) < 20);
    if (once.length || (frame.t - theirFire > 3 && !fresh.length && !frame.shot.length)) for (const g of firedClose(once, struck, t, ships)) { toFire.push({ t, g }); theirFire = frame.t; }
  }
  ballsNew = { t: frame.t, balls: fresh, working: frame.own.working };
}
function fineFire(f: PovFrame): void {
  toFire = toFire.filter(({ t, g }) => {
    if (t > f.t) return t < f.t + 90;
    const p = offsetToScene(g.east, g.north);
    if (sound instanceof FineSound) {
      sound.fired(Math.hypot(g.east, g.north), aboutHer({ dx: g.east, dy: g.north }, f.own.heading));
      if (g.pass) sound.passed(aboutHer({ dx: g.pass.east, dy: g.pass.north }, f.own.heading), g.pass.t - f.t);
    }
    flights.launch(g, f.t);
    fine!.smoke.gun({ x: p[0] + run.east, y: g.up + sea.heightAt(p[0], p[2]) * 0.6, z: p[2] - run.north }, { x: g.de, y: 0.02, z: -g.dn }, g.bore, f.t);
    return false;
  });
}

/** How far the sea lifts her (m): the height of the water along her keel, the short waves evened out by her length. */
function fineHeave(shape: ShipShape, f: PovFrame): number {
  const a = f.own.heading * RAD, L = shape.hull.lwl;
  let s = 0;
  for (const k of [-0.36, -0.12, 0.12, 0.36]) s += sea.heightAt(Math.sin(a) * k * L, -Math.cos(a) * k * L);
  return 0.8 * (s / 4) * (1 - pace.calm * 0.5);
}

/**
 * Step the deck's pace (pace.ts) by the wall time since the last picture: the motion clock, `calm` and the dusk
 * eased toward the rate's, and the size of her roll and pitch from the game's samples.
 */
function stepPace(f: PovFrame, wall: number): void {
  const dt = pace.wall < 0 ? 0 : Math.max(0, Math.min(1, wall - pace.wall));
  const gameDt = pace.t < 0 ? 0 : Math.max(0, f.t - pace.t);
  pace.wall = wall;
  pace.t = f.t;
  pace.motion += motionStep(dt, latestRate, latestPaused);
  pace.calm = easeToward(pace.calm, latestPaused ? pace.calm : calmTarget(latestRate), dt);
  pace.dusk = easeToward(pace.dusk, duskOf(latestRate, latestPaused), dt);
  pace.roll = swaySize(pace.roll, f.own.roll, gameDt);
  pace.pitch = swaySize(pace.pitch, f.own.pitch ?? 0, gameDt);
  const el = $("dusk"), o = pace.dusk.toFixed(3);
  if (el.style.opacity !== o) el.style.opacity = o;
}

function ownRig(f: PovFrame, wall: number): RigState {
  const sails: Record<string, SailLook> = {};
  for (const s of f.own.sails) sails[s.id] = sailLook(torn.has(s.id) ? { ...s, split: true } : s);
  return {
    braces: Object.fromEntries(Object.entries(f.own.trim).map(([g, t]) => [g, t.brace])), sails, lost: f.own.lost,
    windFrom: f.wind.apparentAngle, windSpeed: flagWind ?? f.wind.apparentSpeed, time: wall,
    rudder: f.own.rudder, gunsOut: gunsOut(f.told.quarters), hoists: f.own.hoists, colours: f.own.colours ?? null, pennant: f.own.nation ?? "british",
    chase: Object.fromEntries((f.own.chase ?? []).map((c) => [c.gun, { port: c.port, out: c.out }])),
    ...(f.own.boatsOut ? { boatsOut: f.own.boatsOut } : {}),
  };
}

/** The hulls near the eye, nearest first, for the sea to keep its water out of (T29). */
const dryTables = new WeakMap<ShipShape, DryHull>();
const DRY_WITHIN = 600;
let dryNow = 0;
const dryAxis = new THREE.Vector3(), dryAt = new THREE.Vector3();
function dryPlaces(eye: THREE.Vector3, ownShape: ShipShape): DryPlace[] {
  const hulls = [{ root: own!.root, shape: ownShape, scale: 1 }, ...[...vessels.values()].map((v) => ({ root: v.model.root, shape: v.model.shape, scale: v.scale }))];
  const out: (DryPlace & { d: number })[] = [];
  for (const h of hulls) {
    if (!h.root.visible || h.shape.hull.open) continue;
    h.root.updateWorldMatrix(false, false);
    dryAt.setFromMatrixPosition(h.root.matrixWorld);
    const d = Math.hypot(dryAt.x - eye.x, dryAt.z - eye.z);
    if (d > DRY_WITHIN + h.shape.hull.lwl * h.scale) continue;
    let table = dryTables.get(h.shape);
    if (!table) { table = dryHull(h.shape.hull.outline); dryTables.set(h.shape, table); }
    // Her forward and starboard axes laid flat on the water, in her own metres.
    dryAxis.set(1, 0, 0).transformDirection(h.root.matrixWorld);
    const f = Math.hypot(dryAxis.x, dryAxis.z) || 1, fx = dryAxis.x / f, fz = dryAxis.z / f;
    out.push({ x: dryAt.x, z: dryAt.z, fx: fx / h.scale, fz: fz / h.scale, sx: -fz / h.scale, sz: fx / h.scale, hull: table, d });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, DRY_MAX);
}

/** In the new view another ship lies in the sea along her whole length, and pitches to it a little, where a small thing takes the height under its middle. */
function lieInSea(m: ShipModel, heading: number, at: readonly [number, number, number], y: number): void {
  const a = heading * RAD, L = m.shape.hull.lwl, w = [-0.42, -0.21, 0, 0.21, 0.42].map((k) => sea.heightAt(at[0] + Math.sin(a) * k * L, at[2] - Math.cos(a) * k * L)), mean = w.reduce((s, h) => s + h, 0) / 5;
  m.root.position.y = L < 14 ? y + (fine && m.shape.hull.open ? 0.16 : 0) : mean - 0.12; m.root.rotation.z = Math.atan((0.42 * (w[4]! - w[0]!) + 0.21 * (w[3]! - w[1]!)) / (0.441 * L)) * (L < 14 ? 0.8 : 0.45);
}

function drawThings(f: PovFrame, wall: number): void {
  const here = new Set<string>();
  for (const t of f.things) {
    here.add(t.id);
    const at = offsetToScene(t.dx, t.dy);
    const shape = t.kind === "vessel" ? shapeDrawn(t.shape) : undefined;
    // A boat rides the waves, deeper for those she carries, and tilts with their slope (T288).
    const y = at[1] + (Math.hypot(t.dx, t.dy) < 1400 ? sea.heightAt(at[0], at[2]) - at[1] : 0) - (shape?.hull.open && t.boat?.aboard ? sinksBy(shape, t.boat.aboard) : 0);
    if (shape) { drawVessel(t, at[0], y, at[2], f, wall); if ((fine || shape.hull.open) && !t.alongside && Math.hypot(t.dx, t.dy) < 2500) lieInSea(vessels.get(t.id)!.model, t.heading, at, y); }
    else drawMark(t, at[0], y, at[2], f);
  }
  for (const [id, v] of vessels) if (!here.has(id)) { scene.remove(v.model.root); v.model.dispose(); v.bow.dispose(); v.crew?.dispose(); vessels.delete(id); }
  for (const [id, w] of wakes) if (!here.has(id)) { scene.remove(w.mesh.mesh); w.mesh.dispose(); wakes.delete(id); }
  for (const [id, m] of marks) if (!here.has(id)) { scene.remove(m.model.root); m.model.dispose(); marks.delete(id); }
}

/** How a boat or a mark is drawn by night (night.ts, `smallAtNight`); a ship, which stands against the sky, is left as she is. */
function smallOf(f: PovFrame, t: SeenThing): { lift: number; seen: number } {
  return t.kind === "vessel" && !shapeDrawn(t.shape)?.hull.open ? { lift: 0, seen: 1 } : smallAtNight(f.sky ? daylight(f.sky.lux) : 1, t.air);
}
/** The older view's share of it: how pale she is showing faintly, and no colour, as the eye sees none by starlight. */
const STARLIT = 0.05;
function starlit(root: THREE.Object3D, small: { lift: number; seen: number }): void {
  const k = STARLIT * small.lift * small.seen;
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    // Sails have a glow of their own (sailGlow).
    if (!(m instanceof THREE.MeshLambertMaterial) || !(m.userData.starlit || (k > 0 && m.emissive.getHex() === 0))) return;
    m.userData.starlit = true; m.emissive.setScalar((0.15 * m.color.r + 0.55 * m.color.g + 0.30 * m.color.b) * k);
  });
}

/** A vessel's shape: the game's, or for the hoy, which it sends none for, the new view's own (fine/hoy.ts). */
function shapeDrawn(id: string): ShipShape | undefined { return shapes[id] ?? (fine && id === "hoy" ? HOY : undefined); }

function drawVessel(t: SeenThing, x: number, y: number, z: number, f: PovFrame, wall: number): void {
  let v = vessels.get(t.id);
  if (!v || v.shape !== t.shape) {
    if (v) { scene.remove(v.model.root); v.model.dispose(); v.bow.dispose(); v.crew?.dispose(); }
    const shape = shapeDrawn(t.shape)!;
    // A sail not made out is drawn from the plain shape, as tall as what is seen of her.
    const scale = t.shape === "sail" ? t.height / Math.max(...shape.masts.map((m) => m.tops.at(-1)!)) : 1;
    v = { model: buildShip(shape, fine ? { sails: sailMaker, hull: hullMaker } : {}), shape: t.shape, scale, bow: new BowMesh(wakeMat, shape.hull.outline, shape.hull.lwl) };
    v.model.glow(glowNow);
    v.model.root.add(v.bow.mesh);
    v.model.root.scale.setScalar(scale);
    scene.add(v.model.root);
    vessels.set(t.id, v);
  }
  const model = v.model;
  // An open boat floats with her gunwale clear of the chop the new view draws on the waves.
  const float = fine && model.shape.hull.open ? 0.16 : 0;
  model.root.position.set(x, y + float, z);
  model.root.rotation.set((t.heel ?? 0) * RAD, yawOf(t.heading), 0);
  // Her wake, from her stern, kept in the water; none for a sail too far off to show one.
  let w = wakes.get(t.id);
  if (!w) { w = { track: new Track(), mesh: new WakeMesh(wakeMat) }; wakes.set(t.id, w); scene.add(w.mesh.mesh); }
  const water = { x: run.east, z: -run.north };
  const sternAt = bodyToScene(-(model.shape.hull.lwl / 2) * v.scale, 0, 0, yawOf(t.heading));
  const sx = x + sternAt[0] + water.x, sz = z + sternAt[2] + water.z;
  w.track.add(sx, sz, f.t);
  // Alongside on her boat rope she makes no wake of her own (T122): she goes as we go, in our water.
  v.bow.update(t.shape === "sail" || t.alongside ? 0 : w.track.speed());
  w.mesh.mesh.visible = !t.alongside && Math.hypot(t.dx, t.dy) < 9000;
  if (!fine && w.mesh.mesh.visible) w.mesh.update(w.track, { x: sx, z: sz }, model.shape.hull.beam * v.scale, f.t, water, waterLine);
  const sails: Record<string, SailLook> = {};
  const set = new Set(t.set ?? model.shape.sails.map((s) => s.id));
  const inGear = new Set(fine ? (handing.get(t.id) ?? handing.set(t.id, new Handing()).get(t.id)!).inGear([...set], f.t) : []);
  for (const s of model.shape.sails) sails[s.id] = { shown: set.has(s.id), reef: 0, gear: inGear.has(s.id), flogging: false };
  const braces: Record<string, number> = {};
  if (t.shape === "hoy") Object.assign(braces, hoyTrim(((f.wind.from - t.heading + 540) % 360) - 180));
  if (t.trim) for (const [g, b] of Object.entries(t.trim)) if (b !== undefined) braces[g] = b;
  // A boat's oars, out while she is pulled or lies on them; her mast stepped only under sail (T167). Before update, which hides the mast.
  // On her boat rope alongside her oars are boated: she is held by the rope, not her oars.
  // Nor has she them out at the sand, where her bowmen hold her and people wade beside her (T288).
  const boated = !!t.alongside || !!t.towed || !!t.boat?.held;
  if (t.boat) oarsDrawn.set(t.id, model.oars(t.alongside || t.towed ? "sail" : boated ? "lying" : t.boat.going, boated ? 0 : t.boat.oars, wall, t.boat.sides));
  if (t.boat) model.boatGuns(t.boat);
  model.update({ braces, sails, lost: [], windFrom: ((f.wind.from - t.heading + 540) % 360) - 180, windSpeed: flagWind ?? f.wind.speed, time: wall, ...(t.hoists ? { hoists: t.hoists } : {}), near: -t.dx * Math.cos(t.heading * RAD) + t.dy * Math.sin(t.heading * RAD) >= 0 ? 1 : -1, colours: t.colours ?? null, pennant: t.colours ?? null });
  model.holes(holes.of(t.id));
  if (fine) showHarm(t.id, model, f, t.heading, wall);
  model.fade(Math.sqrt(t.air), fogColour);
  model.detail(Math.hypot(t.dx, t.dy) / (look.glass ? GLASS_GAIN : 1));
  // Her people, when she is near enough to make them out (or the glass brings her so near).
  const near = t.shape !== "sail" && (!t.towed || !!t.boat?.aboard) && !t.boat?.empty && // nobody is in a boat towed astern, but for the launch with her last load (launch-full.ts)
    Math.hypot(t.dx, t.dy) / (look.glass ? GLASS_GAIN : 1) < PEOPLE_RANGE;
  if (near && !v.crew) { v.crew = wardrobe ? new Folk(model.shape, {}, wardrobe) : buildCrew(model.shape); model.root.add(v.crew.root); }
  if (!near && v.crew) { model.root.remove(v.crew.root); v.crew.dispose(); v.crew = undefined; }
  if (v.crew) {
    // Her weather side from the wind and her heading. Not her gun crews: the frame does not yet say
    // whether her guns are run out.
    const off = ((f.wind.from - t.heading + 540) % 360) - 180;
    if (t.boat) v.crew.boat = { ...t.boat, going: boated ? "sail" : t.boat.going, oars: t.boat.oars || 8 };
    if (v.crew instanceof Folk) { v.crew.away = Math.hypot(t.dx, t.dy) / (look.glass ? GLASS_GAIN : 1); blowOver(v.crew, f, t.heading); }
    v.crew.update({
      weather: off >= 0 ? 1 : -1, quarters: false, time: wall, dt: Math.max(0, Math.min(1, wall - lastWall)),
      eye: { x: 0, y: 0 }, gaze: 0, held: 0, onDeck: false, ...(f.fight?.enemy === t.id ? { fight: "hers" as const } : {}),
    });
    v.crew.fade(Math.sqrt(t.air), fogColour);
  }
  if (!fine && model.shape.hull.open) starlit(model.root, smallOf(f, t));
}

function drawMark(t: SeenThing, x: number, y: number, z: number, f: PovFrame): void {
  let m = marks.get(t.id);
  if (!m || m.shape !== t.shape) {
    if (m) { scene.remove(m.model.root); m.model.dispose(); }
    m = { model: buildMarkModel(t.shape, t.height), shape: t.shape };
    scene.add(m.model.root);
    marks.set(t.id, m);
  }
  m.model.root.position.set(x, y, z);
  // Near enough to see it, it rides the waves and tilts with their slope.
  const lie = Math.hypot(t.dx, t.dy) < 1400 ? floatOn((a, b) => sea.heightAt(a, b), x, z, t.shape === "hoy" ? 5 : 1.2) : { y: 0, rx: 0, rz: 0 };
  m.model.root.rotation.set(lie.rx, yawOf(t.heading), lie.rz);
  m.model.fade(Math.sqrt(t.air), fogColour);
  if (!fine) starlit(m.model.root, smallOf(f, t));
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

const FORWARD = new THREE.Vector3(0, 0, 1), FORWARD_TO = new THREE.Vector3();
function drawShot(f: PovFrame): void {
  if (fine) {
    const at = flights.at(f.t);
    while (flown.length < at.length) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: 0x0b0b0c, transparent: true, opacity: 0.8 })); flown.push(m); scene.add(m); }
    flown.forEach((m, i) => {
      const s = at[i]; m.visible = !!s; if (!s) return;
      const q = offsetToScene(s.dx, s.dy), v = offsetToScene(s.de, s.dn); m.position.set(q[0], q[1] + s.z, q[2]); m.quaternion.setFromUnitVectors(FORWARD, FORWARD_TO.set(v[0], 0, v[2]).normalize());
      // As small as it is, but never smaller than an eye that looks for it can find; and drawn out by its speed.
      const r = Math.max(0.055, m.position.distanceTo(camera.position) * 0.0011 / (look.glass ? GLASS_GAIN : 1)); m.scale.set(r, r, Math.max(r, 1.1));
    });
  }
  else while (shots.length < f.shot.length) { const m = buildShot(); shots.push(m); scene.add(m); }
  if (!fine) shots.forEach((m, i) => {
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
/** Where each name stood over its thing in the last picture, so that it does not jump about as she rolls (flagLabels). */
const labelsKept = new Map<string, { dx: number; up: number }>();
/** The thin lines from the names down to what they name (the user's UAT, 2026-12-28). */
const leaders = document.createElementNS("http://www.w3.org/2000/svg", "svg");
leaders.id = "leaders";
$("labels").appendChild(leaders);
/**
 * Where a thing's name stands (scene): over her truck; but a vessel whose truck is out of the picture while some of her
 * is in it (the glass on her close aboard, T129: at a cable the Vigilante's name went to the top edge and what the
 * glass made out of her with it) has it on the highest part of her in the picture, nearest her middle.
 */
function nameAt(t: SeenThing, top: number, w: number, h: number): THREE.Vector3 {
  const [x, y, z] = offsetToScene(t.dx, t.dy), first = new THREE.Vector3(x, y + top, z);
  if (t.kind !== "vessel" || inPicture(projected(first.clone(), camera), look.glass, w, h)) return first;
  const len = shapes[t.shape]?.hull.lwl ?? 0, hd = t.heading * RAD, tall = Math.max(t.height, 3);
  for (const up of [0.75, 0.5, 0.25, 0.1]) {
    for (const k of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) {
      const [a, b, c] = offsetToScene(t.dx + k * len * Math.sin(hd), t.dy + k * len * Math.cos(hd));
      const v = new THREE.Vector3(a, b + up * tall, c);
      if (inPicture(projected(v.clone(), camera), look.glass, w, h)) return v;
    }
  }
  return first;
}

/** What an edge marker says: the thing's name, its range or how long since seen, and its kind of label. */
interface EdgeWords { name: string; words: string; cls: string }
/** The edge markers kept from one picture to the next (T123). */
const edgeHold = new EdgeHold<EdgeWords>();
/** A shore light reported by its bearing alone is marked this far off along it (m): on the horizon, not at a range. */
const SEEN_LIGHT_AT = 3000;
/** How far below the top of the window the labels keep: clear of the compass ribbon (px). */
const LABELS_TOP = 38;
/** One line from a name to its thing; broken, where the thing is behind our own sails. */
function leaderOf(l: { x1: number; y1: number; x2: number; y2: number }, broken: boolean): SVGLineElement {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "line");
  if (broken) el.classList.add("broken");
  for (const [k, v] of Object.entries(l)) el.setAttribute(k, v.toFixed(1));
  return el;
}
/** How wide a thing shows from the deck (m): a vessel by her length and the way she lies to our line of sight. */
function widthSeen(t: SeenThing): number {
  const len = t.kind === "vessel" ? shapes[t.shape]?.hull.lwl ?? 0 : 0;
  return Math.max(3, len * Math.abs(Math.sin(t.heading * RAD - Math.atan2(t.dx, t.dy))), len * 0.3);
}
function drawLabels(f: PovFrame): void {
  const box = $("labels"), w = window.innerWidth, h = window.innerHeight, used = new Set<string>();
  const wanted: { key: string; el: HTMLDivElement; x: number; y: number; order: number; thing: { x: number; y: number; w: number; h: number } }[] = [];
  const pinned: { key: string; el: HTMLDivElement; edge: Edge; x: number; order: number }[] = [];
  const labelOf = (key: string, cls: string) => {
    let el = labels.get(key);
    if (!el) {
      el = document.createElement("div"); box.appendChild(el); labels.set(key, el);
      if (key.startsWith("edge:")) el.addEventListener("click", () => turnToMarker(el!));
    }
    el.className = `label ${cls}`;
    used.add(key);
    return el;
  };
  const centre = f.own.heading + look.yaw;
  // Only a thing whose mark (above her) is in the picture is named (T29: one hidden under the bow was
  // named at the top edge); with the glass up, within its round field. A vessel out of the picture is
  // pinned to the edge nearest her instead (edges.ts). Nearest first, so that the nearest keeps her place.
  // Out of the picture, a thing goes to the keeper of the edge markers (T123, edge-hold.ts), by its id whether seen or
  // last seen, which says which markers are drawn, on which edge and in what order.
  const sighted: Sighted<EdgeWords>[] = [];
  const place = (key: string, x: number, y: number, z: number, html: string, cls: string, order: number, edge?: { id: string; name: string; words: string; dx: number; dy: number; stage?: string }, size?: { foot: number; wide: number }) => {
    const p = projected(new THREE.Vector3(x, y, z), camera);
    const shown = inPicture(p, look.glass, w, h);
    if (edge) {
      sighted.push({ id: edge.id, off: offView(trueBearing(edge.dx, edge.dy), centre), p: { x: p.x, y: p.y, z: p.z }, inPicture: shown,
        x: ((Math.max(-1, Math.min(1, p.x)) + 1) / 2) * w, data: { name: edge.name, words: edge.words, cls: cls === "hidden-mark" ? "" : cls }, ...(edge.stage !== undefined ? { stage: edge.stage } : {}) });
    }
    if (!shown) return;
    const had = labels.get(key)?.classList.contains("hidden-mark"), el = labelOf(key, cls);
    // A mark come out from behind a sail, or gone behind it, has its name placed afresh.
    if (had !== undefined && had !== (cls === "hidden-mark")) labelsKept.delete(key);
    if (el.innerHTML !== html) el.innerHTML = html;
    // The box the thing fills in the picture, from the mark over it to its foot and as wide as it shows: no name is laid on it.
    const px = ((p.x + 1) / 2) * w, py = ((1 - p.y) / 2) * h;
    const foot = size ? projected(new THREE.Vector3(x, size.foot, z), camera) : p, tall = Math.max(4, ((1 - foot.y) / 2) * h - py), wide = Math.max(8, size && y > size.foot ? (tall * size.wide) / (y - size.foot) : 8);
    wanted.push({ key, el, x: px, y: py, order, thing: { x: px - wide / 2, y: py, w: wide, h: tall } });
  };
  if (look.names) {
    for (const t of f.things) {
      if (t.mute) continue;
      // The range as the deck judges it, never the true one; none when she is hull down.
      // Our boat alongside (T122): which side of us she lies, plain at a glance, not a range.
      const at = offsetToScene(t.dx, t.dy), range = t.alongside ? `alongside to ${t.alongside}${t.doing ? `, ${t.doing}` : ""}` : t.towed ? "in tow" : t.range === null ? "hull down" : rangeWords(t.range);
      const top = markHeight(t);
      // Every thing the ship knows, vessel or mark, is marked at the edge when out of the picture or the glass.
      const did = f.night?.did[t.id], inLine = !!f.night?.inLine.includes(t.id);
      const edge = { id: t.id, name: markName(t), words: did ? `${range}, ${didWords(did)}` : range, dx: t.dx, dy: t.dy, ...(t.stage !== undefined ? { stage: t.stage } : {}) };
      const mark = nameAt(t, top, w, h);
      place(t.id, mark.x, mark.y, mark.z, `${esc(markName(t))} <small>${range}</small>${did ? `<span class="did">${didWords(did)}</span>` : ""}${inLine ? `<span class="in-line" title="She has us and their admiral on much the same bearing">in line with him</span>` : ""}${studyHtml(t)}`, "", Math.hypot(t.dx, t.dy), edge, { foot: at[1], wide: widthSeen(t) });
    }
    // The charted shore at night, where it is nearest her by the chart and the reckoning (charted.ts).
    if (chartedShown && chartedNearest) {
      const at = offsetToScene(chartedNearest.dx, chartedNearest.dy);
      const far = rangeWords((chartedFar ?? 0) / 1852);
      const edge = { id: "charted", name: "Charted shore", words: far, dx: chartedNearest.dx, dy: chartedNearest.dy };
      place("charted", at[0], at[1] + 6, at[2], `The shore, as charted <small>${chartedWords(chartedDoubt)}</small>`, "ghost", 2e9, edge);
    }
    // The land, when he looks away from all of it: which way it lies, and nothing more; a mark he has found upon it tells him that already.
    if (landNear && !foundMarks(f.landmarks).length) {
      const at = offsetToScene(landNear.dx, landNear.dy), b = trueBearing(landNear.dx, landNear.dy), p = projected(new THREE.Vector3(...at), camera);
      sighted.push({ id: "land", off: offView(b, centre), p: { x: p.x, y: p.y, z: p.z }, inPicture: false, x: ((Math.max(-1, Math.min(1, p.x)) + 1) / 2) * w, data: { name: "The land,", words: compassWords(b), cls: "land" } });
    }
    // The pilot's marks that he has found, each with the bearing last taken of it; and one behind our own sails so named, with the way to see it.
    for (const m of foundMarks(f.landmarks)) {
      const at = offsetToScene(m.dx, m.dy), words = m.taken ? `${halfPointName(m.taken.bearing)}, ${String(m.taken.bearing).padStart(3, "0")}°, ${takenAgo(f.t - m.taken.t)}` : "";
      // In the sextant's right half is the mirror's picture, which has its own names (drawSextant).
      if (sextant.up && offView(trueBearing(m.dx, m.dy), centre) > 0) continue;
      const hid = hiddenMarks.of(m.id, look.station);
      place(`landmark:${m.id}`, at[0], at[1] + m.top + 2, at[2], `${esc(capital(m.name))}${words ? ` <small>${words}</small>` : ""}${hid ? `<span class="hid">${hidWords(hid)}</span>` : ""}`, hid ? "hidden-mark" : "", Math.hypot(m.dx, m.dy) + (hid ? 1e6 : 0), /* those in sight have the best places */ { id: `landmark:${m.id}`, name: capital(m.name), words, dx: m.dx, dy: m.dy }, { foot: at[1] + m.foot, wide: (m.top - m.foot) * 0.8 });
    }
    // Lights in the dark, named as the ship knows them, or "a light" (night.ts; knowledge, not sight).
    for (const l of lightLabels(f.lights ?? [], f.things)) {
      const at = offsetToScene(l.light.dx, l.light.dy), d = Math.hypot(l.light.dx, l.light.dy);
      const edge = l.light.id ? { id: l.light.id, name: capital(l.name), words: l.words || (/light|lantern|fire/i.test(l.name) ? "" : "a light"), dx: l.light.dx, dy: l.light.dy } : undefined;
      place(l.key, at[0], at[1] + l.light.height + 3, at[2], `${esc(capital(l.name))}${l.words ? ` <small>${l.words}</small>` : ""}`, "light", d, edge);
    }
    // The signals: each by its name while it shows and a little after, and at the edge when it is out of the picture.
    for (const s of f.night ? flashShow.named((performance.now() - pageStart) / 1000) : []) {
      // Above its light, whatever the distance: the words must not hide what they name.
      const o = s.of === "ours" ? ourSignalAt(f) : s, d = Math.hypot(o.dx, o.dy), at = offsetToScene(o.dx, o.dy), high = (s.what === "rocket" ? 96 : s.what === "lanterns" ? 25 : 8) + (s.heard ? 0.02 : 0.085) * d * (look.glass ? 1 / GLASS_GAIN : 1);
      place(`flash:${s.key}`, at[0], at[1] + high, at[2], esc(s.words), "signal", 0, { id: `flash:${s.key}`, name: s.words, words: s.of === "admiral" ? "their admiral" : "", dx: o.dx, dy: o.dy });
    }
    for (const k of f.night?.casks ?? []) {
      const at = offsetToScene(k.dx, k.dy);
      place(`cask:${k.id}`, at[0], at[1] + 6, at[2], "Our cask", "light", Math.hypot(k.dx, k.dy), { id: `cask:${k.id}`, name: "Our cask", words: "", dx: k.dx, dy: k.dy });
    }
    // A shore light between its flashes: on the horizon where the watch reported it (the coordinator, 2026-12-18).
    for (const s of f.lightsSeen ?? []) {
      const b = (s.bearing * Math.PI) / 180, dx = Math.sin(b) * SEEN_LIGHT_AT, dy = Math.cos(b) * SEEN_LIGHT_AT;
      const at = offsetToScene(dx, dy), words = `${s.character}, ${minutes(s.ago)} ago`;
      const edge = { id: s.id, name: capital(s.name), words, dx, dy }; // one marker for it, showing or not
      place(`seen:${s.id}`, at[0], at[1] + 12, at[2], `${esc(capital(s.name))} <small>${words}</small>`, "ghost", 1e9, edge);
    }
    for (const g of f.ghosts) {
      const at = offsetToScene(g.dx, g.dy), ago = `last seen ${minutes(g.ago)} ago`;
      const edge = { id: g.id, name: markName(g), words: ago, dx: g.dx, dy: g.dy, ...(g.stage !== undefined ? { stage: g.stage } : {}) };
      place(`ghost:${g.id}`, at[0], at[1] + 30, at[2], `${esc(markName(g))} <small>${ago}</small>`, "ghost", 1e9 + Math.hypot(g.dx, g.dy), edge);
    }
  }
  if (look.names) {
    edgeHold.update(performance.now() / 1000, sighted, w, h).forEach((m, i) => {
      const el = labelOf(`edge:${m.id}`, `edge ${m.data.cls}`);
      const text = edgeText(m.edge, m.data.name, m.data.words);
      if (el.textContent !== text) el.textContent = text;
      el.dataset.id = m.id;
      el.dataset.ghost = m.data.cls === "ghost" ? "1" : "";
      el.style.opacity = m.opacity < 1 ? m.opacity.toFixed(2) : "";
      pinned.push({ key: `edge:${m.id}`, el, edge: m.edge, x: m.x, order: i });
    });
  } else edgeHold.clear();
  for (const [k, el] of labels) if (!used.has(k)) { el.remove(); labels.delete(k); }
  // The markers pinned to the edges first; the names in the picture are then kept off them (the user's seed, replayed
  // 2026-12-18: the Furet's name lay over the Vigilante's marker at the right edge).
  const markerBoxes = drawMarkers(f, pinned, w, h);
  // And off the panels: the slate, the words, the clock, the binnacle (the Sainte-Anne's name lay over the slate's foot).
  // Each kept whole in the window and clear of the others (src/core/labels.ts). The boxes are measured
  // as drawn: the style centres a label over its mark and stands it on it.
  wanted.sort((a, b) => a.order - b.order);
  const sizes = wanted.map((l) => ({ w: l.el.offsetWidth, h: l.el.offsetHeight }));
  const at = flagLabels(wanted.map((l, i) => ({ key: l.key, ax: l.x, ay: l.y, ...sizes[i]!, thing: l.thing })), { left: 4, top: LABELS_TOP, right: w - 4, bottom: h - 4 }, { blocked: [...panelBoxes(), ...markerBoxes], kept: labelsKept });
  for (const k of labelsKept.keys()) if (!at.has(k)) labelsKept.delete(k);
  leaders.replaceChildren(...[...at].flatMap(([k, p]) => (p.line ? [leaderOf(p.line, labels.get(k)!.classList.contains("hidden-mark"))] : [])));
  wanted.forEach((l, i) => {
    const p = at.get(l.key)!;
    l.el.style.left = `${p.x + sizes[i]!.w / 2}px`;
    l.el.style.top = `${p.y + sizes[i]!.h}px`;
  });
}

/**
 * The glass held on a vessel (the-captains-view.md, "Studying a ship through the glass"): the vessel in the middle of
 * the raised glass, held there 2 s of real time, is studied by the game, and her harm at 5 s (study.ts). The page
 * only asks; what is made out comes back on her in the frame.
 */
function stepHold(f: PovFrame, now: number): void {
  const dt = holdAt ? Math.min(0.5, (now - holdAt) / 1000) : 0;
  holdAt = now;
  const onDeck = !f.captain || (f.captain.at !== "below" && f.captain.to === null);
  let middle: string | null = null;
  if (look.glass && onDeck && !sextant.up) {
    // Any part of her in the middle holds her (T129): her hull along her length, and her masts' height over the
    // middle of it, as points in the scene and in the picture.
    const scene = new Map<string, THREE.Vector3[]>();
    const seenOf: { id: string; pts: { x: number; y: number }[]; range: number }[] = [];
    for (const t of f.things) {
      if (t.kind !== "vessel") continue;
      const on: THREE.Vector3[] = [], pts: { x: number; y: number }[] = [];
      for (const v of herGrid(t)) {
        const p = projected(v.clone(), camera);
        if (p.z > 1) continue;
        on.push(v);
        pts.push({ x: ((p.x + 1) / 2) * window.innerWidth, y: ((1 - p.y) / 2) * window.innerHeight });
      }
      if (!on.length) continue;
      scene.set(t.id, on);
      seenOf.push({ id: t.id, range: Math.hypot(t.dx, t.dy), pts });
    }
    // The pilot's marks too: held in the middle, one is found; and found, its bearing is offered.
    for (const m of f.landmarks ?? []) {
      const on = landmarkGrid(m).map((g) => { const [x, y, z] = offsetToScene(g.dx, g.dy); return new THREE.Vector3(x, y + g.up, z); });
      const pts = on.map((v) => projected(v.clone(), camera)).filter((q) => q.z <= 1).map((q) => ({ x: ((q.x + 1) / 2) * window.innerWidth, y: ((1 - q.y) / 2) * window.innerHeight }));
      if (pts.length !== on.length) continue;
      scene.set(m.id, on);
      seenOf.push({ id: m.id, range: Math.hypot(m.dx, m.dy), pts });
    }
    const held = centred(seenOf, window.innerWidth, window.innerHeight), seen = held?.id ?? null;
    // Hidden behind our own hull, a mast, a yard or the bowsprit, she is not studied (T117): rays from the eye to the
    // parts of her in the middle of the glass (the nearest few), every one struck short of her. Told once a hold.
    const t = seen === null ? undefined : f.things.find((x) => x.id === seen) ?? f.landmarks?.find((x) => x.id === seen);
    const inMiddle = held ? held.inside.slice(0, HIDE_RAYS).map((i) => scene.get(held.id)![i]!) : [];
    const hidden = t && ownBlockers ? hiddenBehind(camera.position, inMiddle, ownBlockers) : null;
    if (hidden !== null) {
      if (toldHidden !== seen) { addWords([inTheWay(hidden, hiddenMarks.of(seen!, look.station)?.go)]); toldHidden = seen; }
    } else {
      toldHidden = null;
      middle = seen;
    }
  } else toldHidden = null;
  // Her study gone from the frame while she is held (the game dropped it as she altered), the hold asks again (T126).
  const mark = middle === null ? undefined : f.landmarks?.find((m) => m.id === middle), gone = !look.glass || sextant.up || !onDeck;
  const found = markInGlass.update(dt, gone || !mark ? null : { id: mark.id, found: !!mark.found && !mark.more });
  if (found !== null && ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "study", line: `study ${found} found` }));
  $("glass-ask").hidden = markInGlass.offered === null || gone || !onPaper(f); // a thing in a harbour looked into is on no chart, and a bearing of it is no use
  if (mark) middle = null;
  const studied = middle !== null && !!f.things.find((t) => t.id === middle)?.study;
  const her = middle === null ? undefined : f.things.find((t) => t.id === middle);
  const line = glassHold.update(dt, look.glass && onDeck, middle, buttonDown, studied, her ? Math.hypot(her.dx, her.dy) : undefined);
  // A hold completed shows what was made out of her afresh, even the same study with the clock stopped.
  if (line) studyShown.asked(line.split(" ")[1]!, now);
  if (line && ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "study", line }));
}

/** Alt+B: the bearing of the mark in the glass, asked of the game; or, where there are such marks and none is in it, what to do. */
function measureBearing(): void {
  if (feed.latest()?.harbour) { addWords(["(Nothing ashore here is laid down on your chart, and a bearing of it would be of no use.)"]); return; }
  const id = $("glass-ask").hidden ? null : markInGlass.offered;
  if (id !== null) { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "study", line: `study ${id}` })); } else if (feed.latest()?.landmarks?.length) addWords([look.glass ? "(Nothing that you know is in the middle of the glass. Hold it upon a thing on the shore for a moment, to make out what it is.)" : "(The glass first: Tab, and a mark that you know in the middle of it.)"]);
}

/** The rays to the parts of her in the middle of the glass that T117's rule looks along, nearest its centre first. */
const HIDE_RAYS = 9;
/**
 * The points of a vessel the glass looks for (scene, T129): her hull at the waterline and her rail, bow to stern; her
 * masts from a quarter of her height to her truck, over the middle 70% of her length. Her shape gives her length;
 * a sail not made out is a line of points up from where she floats.
 */
function herGrid(t: SeenThing): THREE.Vector3[] {
  const hull = shapes[t.shape]?.hull, len = hull?.lwl ?? 0, rail = hull?.rail ?? 2.5, h = Math.max(t.height, 3);
  const hd = t.heading * RAD, out: THREE.Vector3[] = [];
  const at = (along: number, up: number) => {
    const [x, y, z] = offsetToScene(t.dx + along * Math.sin(hd), t.dy + along * Math.cos(hd));
    out.push(new THREE.Vector3(x, y + up, z));
  };
  for (let i = 0; i <= 8; i++) for (const up of [0.3, rail]) at(len * (i / 8 - 0.5), up);
  for (let i = 0; i <= 6; i++) for (const up of [0.25, 0.5, 0.75, 1]) at(0.7 * len * (i / 6 - 0.5), up * h);
  return out;
}

/** What the glass made out of her, under her name, for 30 s of real time from when it first came (study.ts). */
function studyHtml(t: SeenThing): string {
  const s = t.study, now = performance.now();
  const since = studyShown.since(t.id, s ? `${s.t}:${s.harm ?? ""}` : null, now);
  if (!s || since === null) return "";
  const a = studyAlpha((now - since) / 1000);
  return a > 0 ? `<span class="study" style="opacity:${a.toFixed(2)}">${studyLines(s).map(esc).join("<br>")}</span>` : "";
}

/** The panels over the picture that the edge markers keep clear of. */
const PANELS = ["slate", "book", "signals", "log", "clock", "binnacle", "wind", "plot", "cmd"];
/** The panels' boxes on the screen as drawn (px), for the names and the markers to keep off. */
function panelBoxes(): { x: number; y: number; w: number; h: number }[] {
  return PANELS.map((id) => $(id).getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0)
    .map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height }));
}
/**
 * The markers of vessels out of the picture, on its edges (edges.ts): the left and right ones at the
 * horizon, stacked nearest first, all clear of the panels and of each other.
 */
function drawMarkers(f: PovFrame, pinned: { key: string; el: HTMLDivElement; edge: Edge; x: number; order: number }[], w: number, h: number): { x: number; y: number; w: number; h: number }[] {
  if (!pinned.length) return [];
  pinned.sort((a, b) => a.order - b.order);
  const panels = panelBoxes();
  // The horizon on the bearing the eye looks along: where the left and right markers stand.
  const b = (f.own.heading + look.yaw) * RAD, far = offsetToScene(4000 * Math.sin(b), 4000 * Math.cos(b));
  const horizonY = ((1 - projected(new THREE.Vector3(...far), camera).y) / 2) * h;
  const markers = pinned.map((m) => ({ key: m.key, edge: m.edge, x: m.x, w: m.el.offsetWidth, h: m.el.offsetHeight }));
  const at = placeMarkers(markers, { left: 4, top: LABELS_TOP, right: w - 4, bottom: h - 4 }, panels, horizonY);
  return pinned.map((m, i) => {
    const p = at.get(m.key)!;
    m.el.style.left = `${p.x}px`;
    m.el.style.top = `${p.y}px`;
    return { x: p.x, y: p.y, w: markers[i]!.w, h: markers[i]!.h };
  });
}

/** A marker clicked: her name goes into the order line, as a click on her would put it, and the eye turns to her. */
function turnToMarker(el: HTMLDivElement): void {
  const f = feed.latest(), input = $<HTMLInputElement>("cmd-input");
  if (!f) return;
  // The charted shore's marker: the eye turns to where the chart and the reckoning put it; nothing to name.
  if (el.dataset.id === "charted") {
    if (chartedNearest) look.yaw = relativeBearing(chartedNearest.dx, chartedNearest.dy, f.own.heading);
    if (!look.glass) look.pitch = -2;
    return;
  }
  // The land, or one of the pilot's marks: the eye turns to it, and the mark is named in the order.
  const mark = f.landmarks?.find((m) => `landmark:${m.id}` === el.dataset.id), to = el.dataset.id === "land" ? landNear : mark;
  if (to) {
    look.yaw = relativeBearing(to.dx, to.dy, f.own.heading);
    if (!look.glass) look.pitch = -2;
    if (mark) nameInOrder(input, mark.name);
    input.focus();
    return;
  }
  // A shore light between its flashes: the eye turns to the bearing it was reported on.
  const seen = f.lightsSeen?.find((s) => s.id === el.dataset.id);
  if (seen) {
    look.yaw = ((seen.bearing - f.own.heading + 540) % 360) - 180;
    if (!look.glass) look.pitch = -2;
    return;
  }
  // A light showing now: the lanterns on a cliff, or one he has been told to look for.
  const lit = f.lights?.find((l) => l.id !== undefined && l.id === el.dataset.id && !f.things.some((x) => x.id === l.id));
  if (lit) {
    look.yaw = relativeBearing(lit.dx, lit.dy, f.own.heading);
    if (!look.glass) look.pitch = -2;
    return;
  }
  // A signal, or our cask: the eye turns to it, and to a rocket's height; nothing to name.
  const signal = flashShow.all().find((s) => `flash:${s.key}` === el.dataset.id), flash = signal ? (signal.of === "ours" ? ourSignalAt(f) : signal) : f.night?.casks.find((k) => `cask:${k.id}` === el.dataset.id);
  if (flash) {
    look.yaw = relativeBearing(flash.dx, flash.dy, f.own.heading);
    if (!look.glass) look.pitch = 2;
    return;
  }
  const t = el.dataset.ghost ? f.ghosts.find((g) => g.id === el.dataset.id) : f.things.find((x) => x.id === el.dataset.id);
  if (!t) return;
  nameInOrder(input, orderName(t));
  look.yaw = relativeBearing(t.dx, t.dy, f.own.heading);
  if (!look.glass) look.pitch = -2;
  input.focus();
}

/** Her head and the course she steers as last marked on the ribbon, for the browser test. */
let ribbonDrawn: { head: { x: number; pinned: number }; course: { x: number; pinned: number } | null } | null = null;
/** Whose course the ribbon marks (T165), for the browser test. */
let ribbonCourseBy: "captain" | "master" | null = null;
/**
 * The glass's aim mark (the user's UAT, 2026-12-17): a thin cross where the glass will centre when raised, on the
 * horizon on the bearing the eye looks along (geometry.ts, `glassAim`). Shown with the ribbon (F2); not with the
 * glass up, nor below.
 */
function drawAim(f: PovFrame): void {
  const el = $("aim");
  const below = offDeck(f.captain);
  const at = look.ribbon && !look.glass && !below ? glassAim(look, camera.position.y, camera.fov, window.innerWidth, window.innerHeight) : null;
  el.hidden = !at;
  if (at) { el.style.left = `${at.x}px`; el.style.top = `${at.y}px`; }
}

/** How many oars each boat in sight has drawn out (T167), for the browser test. */
const oarsDrawn = new Map<string, number>();

/** The course mark's glide (T165 item 6, ribbon.ts): kept from one picture to the next. */
let courseGlideState: Glide | null = null;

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
  const hfov = horizontalField(camera.fov, camera.aspect);
  const xOf = (bearing: number) => w / 2 + ((((bearing - centre) % 360) + 540) % 360 - 180) * (w / hfov);
  g.font = "12px Georgia, serif";
  g.textAlign = "center";
  // The points, and with the glass up the degrees too (ribbon.ts), so bearings are not lost in the glass.
  for (const t of ribbonTicks(centre, hfov)) {
    const x = xOf(t.bearing), major = t.size === "major";
    g.strokeStyle = "#e9e6dc";
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, major ? 12 : t.size === "degree" ? 4 : t.size === "five" ? 8 : 6); g.stroke();
    if (t.label) { g.fillStyle = major ? "#ffd98a" : t.size === "five" ? "#c9cdc6" : "#e9e6dc"; g.fillText(t.label, x, 25); }
  }
  // Her head (a solid bow, gold) and the course she steers (a hollow caret), each pinned to the nearer end with an arrow when out of the span.
  // Both pinned to one end are written as one, "head, course 045° ▶", or they overprint (the user's seed replayed, 2026-12-18).
  const headAt = ribbonAt(f.own.heading, centre, hfov, w);
  // The course mark glides to the aim (T165 item 6): a new order moves it at once, the master's working of her slowly.
  const master = f.own.courseBy === "master";
  const key = f.own.course === undefined ? null : master ? `master:${f.own.steering ?? ""}` : `captain:${f.own.course}`;
  let course: number | undefined;
  if (key === null) courseGlideState = null;
  else { const r = courseGlide(courseGlideState, f.own.course!, key, performance.now() / 1000); courseGlideState = r.glide; course = r.shown; }
  const courseAt = course === undefined ? null : ribbonAt(course, centre, hfov, w);
  const together = courseAt !== null && headAt.pinned !== 0 && courseAt.pinned === headAt.pinned;
  const mark = (bearing: number, colour: string, solid: boolean, name: string | null) => {
    const at = ribbonAt(bearing, centre, hfov, w);
    g.fillStyle = colour; g.strokeStyle = colour; g.lineWidth = 2;
    if (at.pinned) {
      if (name === null) return at;
      g.textAlign = at.pinned < 0 ? "left" : "right";
      g.fillText(at.pinned < 0 ? `◀ ${name}` : `${name} ▶`, at.pinned < 0 ? 4 : w - 4, h - 2);
      g.textAlign = "center";
      return at;
    }
    g.beginPath(); g.moveTo(at.x - 7, h); g.lineTo(at.x, h - 11); g.lineTo(at.x + 7, h); g.closePath();
    if (solid) g.fill(); else g.stroke();
    return at;
  };
  // The captain's course in its own colour; the master's heading pale blue, with his word (T165).
  const courseName = f.own.course === undefined ? "" : master ? `master: ${f.own.steering ?? "steering"}` : `course ${String(f.own.course).padStart(3, "0")}°`;
  const courseColour = master ? "#9fd3ff" : "#ff9f7a";
  ribbonDrawn = {
    head: mark(f.own.heading, "#ffd98a", true, together ? `head, ${courseName}` : "head"),
    course: course === undefined ? null : mark(course, courseColour, false, together ? null : courseName),
  };
  if (ribbonDrawn.course && ribbonDrawn.course.pinned === 0 && master && f.own.steering) {
    g.font = "10px Georgia, serif"; g.textAlign = "left"; g.fillStyle = courseColour;
    g.fillText(f.own.steering, ribbonDrawn.course.x + 9, h - 1);
    g.font = "12px Georgia, serif"; g.textAlign = "center";
  }
  ribbonCourseBy = course === undefined ? null : master ? "master" : "captain";
  g.lineWidth = 1;
  // What the masthead reports.
  g.fillStyle = "#9fe8b0";
  for (const r of f.reported) {
    const x = xOf(r.bearing);
    g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x + 5, 0); g.lineTo(x, 9); g.fill();
    g.fillText(mastheadMark(r), x, h - 2);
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
  drawWindDial(f);
  drawStudyPlot(f);
}

/** The wind dial as last drawn, for the browser test; and the key of what it shows, so it is drawn again only when that changes. */
let windDrawn: { wind: number; wedge: { from: number; to: number }; zone: { from: number; to: number } | null; north: number; words: string; relative: string } | null = null;
let windKey = "";
/**
 * The wind dial by the binnacle (wind.ts; the user's UAT, 2026-12-17): her outline seen from above,
 * bow up; the points she cannot sail, a soft red zone about the wind's eye (T121; none in a calm); where the
 * captain looks, as wide as the picture or the glass, as two pale lines to the rim and an arc (T121: a filled
 * wedge read as the zone); a tick for north; the true wind's arrow from where it comes, against her; under it its
 * knots and force, and where it is from her, as the slate words them.
 */
function drawWindDial(f: PovFrame): void {
  const field = horizontalField(camera.fov, camera.aspect), view = f.own.heading + look.yaw;
  const drawn = {
    wind: onDial(f.wind.from, f.own.heading), wedge: viewWedge(view, f.own.heading, field),
    zone: noGoZone(f.wind.from, f.own.heading, f.wind.close ?? 0), north: onDial(0, f.own.heading),
    words: windWords(f.wind.kn, f.told.wind.force), relative: f.told.wind.relative,
  };
  windDrawn = drawn;
  const key = [drawn.wind, drawn.wedge.from, drawn.wedge.to, drawn.zone?.from ?? -1, drawn.zone?.to ?? -1, drawn.north].map((a) => Math.round(a * 2)).join(":") + drawn.words + drawn.relative;
  if (key === windKey) return;
  windKey = key;
  $("wind-words").textContent = drawn.words;
  $("wind-rel").textContent = drawn.relative;
  const c = $<HTMLCanvasElement>("wind-dial"), g = c.getContext("2d")!, r = c.width / 2 - 3, cx = c.width / 2, cy = c.height / 2;
  g.clearRect(0, 0, c.width, c.height);
  // The dial's face: dark and faint, so it sits quietly on sea or sky.
  g.fillStyle = "rgba(20, 26, 30, 0.45)"; g.strokeStyle = "rgba(233, 230, 220, 0.45)"; g.lineWidth = 1;
  g.beginPath(); g.arc(cx, cy, r, 0, 2 * Math.PI); g.fill(); g.stroke();
  // Angles clockwise from the top; the canvas's from the right.
  const toCanvas = (a: number) => ((a - 90) * Math.PI) / 180;
  // The points she cannot sail: the one thing filled, soft red about the wind's eye.
  if (drawn.zone) {
    g.fillStyle = "rgba(214, 92, 80, 0.32)";
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, toCanvas(drawn.zone.from), toCanvas(drawn.zone.to)); g.closePath(); g.fill();
  }
  // Where he looks: the picture's two edges as thin pale lines to the rim, and a short arc there between them.
  g.strokeStyle = "rgba(233, 230, 220, 0.55)"; g.lineWidth = 1;
  for (const a of [drawn.wedge.from, drawn.wedge.to]) {
    const p = dialPoint(a, r);
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + p.x, cy + p.y); g.stroke();
  }
  g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, r - 1.5, toCanvas(drawn.wedge.from), toCanvas(drawn.wedge.to)); g.stroke();
  // North: a tick on the rim.
  const n0 = dialPoint(drawn.north, r), n1 = dialPoint(drawn.north, r - 7);
  g.strokeStyle = "#ffd98a"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx + n0.x, cy + n0.y); g.lineTo(cx + n1.x, cy + n1.y); g.stroke();
  g.fillStyle = "#ffd98a"; g.font = "9px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const nl = dialPoint(drawn.north, r - 13);
  g.fillText("N", cx + nl.x, cy + nl.y);
  // Her outline from above, bow up.
  const L = r * 0.62, B = r * 0.2;
  g.fillStyle = "rgba(233, 230, 220, 0.5)";
  g.beginPath();
  g.moveTo(cx, cy - L);
  g.quadraticCurveTo(cx + B * 1.1, cy - L * 0.35, cx + B, cy + L * 0.25);
  g.lineTo(cx + B * 0.75, cy + L * 0.8); g.lineTo(cx - B * 0.75, cy + L * 0.8); g.lineTo(cx - B, cy + L * 0.25);
  g.quadraticCurveTo(cx - B * 1.1, cy - L * 0.35, cx, cy - L);
  g.fill();
  // The true wind: an arrow flying in from the rim where it comes from.
  const a = windArrow(f.wind.from, f.own.heading, r - 1);
  const tx = cx + a.tail.x, ty = cy + a.tail.y, hx = cx + a.head.x, hy = cy + a.head.y, ang = Math.atan2(hy - ty, hx - tx);
  g.strokeStyle = "#9fd3ff"; g.fillStyle = "#9fd3ff"; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke();
  g.beginPath(); g.moveTo(hx + 7 * Math.cos(ang), hy + 7 * Math.sin(ang));
  g.lineTo(hx + 7 * Math.cos(ang + 2.5), hy + 7 * Math.sin(ang + 2.5)); g.lineTo(hx + 7 * Math.cos(ang - 2.5), hy + 7 * Math.sin(ang - 2.5));
  g.closePath(); g.fill();
}

/** The glass study's plot as last drawn, for the browser test: whose study, the plot (plot.ts) and how plain it is. */
let plotDrawn: { id: string; plot: Plot; alpha: number } | null = null;
let plotKey = "";
/**
 * The glass study's plot by the binnacle (plot.ts; T118, the user's UAT, 2026-12-19): how the ship last studied and
 * ours stand, bow up, drawn once as the study comes in, from what the captain knows then (her course and speed as
 * studied, her bearing and judged range, ours by the compass and the log), and fading with the study's lines. Not
 * drawn for a ship hull down, whose range the deck cannot judge.
 */
function drawStudyPlot(f: PovFrame): void {
  const el = $("plot"), now = performance.now();
  let best: { t: SeenThing; key: string; since: number } | null = null;
  for (const t of f.things) {
    const since = t.study ? studyShown.since(t.id, `${t.study.t}:${t.study.harm ?? ""}`, now) : null, showing = studyShown.showing(t.id);
    if (t.kind !== "vessel" || !t.study || since === null || showing === null || t.range === null) continue;
    if (!best || since > best.since) best = { t, key: `${t.id}:${showing}`, since };
  }
  const alpha = best ? studyAlpha((now - best.since) / 1000) : 0;
  if (!best || alpha <= 0) { el.hidden = true; plotDrawn = null; plotKey = ""; return; }
  el.hidden = false;
  el.style.opacity = alpha.toFixed(2);
  if (best.key === plotKey && plotDrawn) { plotDrawn.alpha = alpha; return; }
  plotKey = best.key;
  const c = $<HTMLCanvasElement>("plot-dial"), g = c.getContext("2d")!, r = c.width / 2 - 3, cx = c.width / 2, cy = c.height / 2;
  const t = best.t, s = t.study!;
  const plot = studyPlot({ ourHeading: f.told.heading, ourKn: f.told.speedKn, bearing: ((Math.atan2(t.dx, t.dy) / RAD) + 360) % 360, rangeNm: t.range!, herCourse: s.course, herKn: s.speedKn }, r);
  plotDrawn = { id: t.id, plot, alpha };
  $("plot-name").textContent = t.name;
  $("plot-near").textContent = plot.words[0]!;
  $("plot-meet").textContent = plot.words[1]!;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = "rgba(20, 26, 30, 0.45)"; g.strokeStyle = "rgba(233, 230, 220, 0.45)"; g.lineWidth = 1;
  g.beginPath(); g.arc(cx, cy, r, 0, 2 * Math.PI); g.fill(); g.stroke();
  // North: a tick on the rim, as on the wind dial.
  const north = onDial(0, f.told.heading), n0 = dialPoint(north, r), n1 = dialPoint(north, r - 6);
  g.strokeStyle = "#ffd98a"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(cx + n0.x, cy + n0.y); g.lineTo(cx + n1.x, cy + n1.y); g.stroke();
  g.save(); g.beginPath(); g.arc(cx, cy, r - 1, 0, 2 * Math.PI); g.clip();
  /** An arrow from one point to another (dial points), its head at the second. */
  const arrow = (a: { x: number; y: number }, b: { x: number; y: number }, colour: string) => {
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    g.strokeStyle = colour; g.fillStyle = colour; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(cx + a.x, cy + a.y); g.lineTo(cx + b.x, cy + b.y); g.stroke();
    g.beginPath(); g.moveTo(cx + b.x + 4 * Math.cos(ang), cy + b.y + 4 * Math.sin(ang));
    g.lineTo(cx + b.x + 4 * Math.cos(ang + 2.5), cy + b.y + 4 * Math.sin(ang + 2.5)); g.lineTo(cx + b.x + 4 * Math.cos(ang - 2.5), cy + b.y + 4 * Math.sin(ang - 2.5));
    g.closePath(); g.fill();
  };
  // The course to meet her: dashed from us to the meeting.
  if (plot.meet) {
    g.strokeStyle = "#9fd3ff"; g.lineWidth = 1.2; g.setLineDash([3, 3]);
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + plot.meet.at.x, cy + plot.meet.at.y); g.stroke();
    g.setLineDash([]);
  }
  // Where each will be when nearest, joined.
  const nu = plot.nearest.us, nh = plot.nearest.her;
  g.strokeStyle = "#ff9a8a"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(cx + nu.x, cy + nu.y); g.lineTo(cx + nh.x, cy + nh.y); g.stroke();
  for (const p of [nu, nh]) { g.beginPath(); g.arc(cx + p.x, cy + p.y, 2.2, 0, 2 * Math.PI); g.stroke(); }
  // Us at the centre, and her, each with her course arrow by speed; she lying still, a dot.
  g.fillStyle = "#e9e6dc"; g.beginPath(); g.arc(cx, cy, 2.5, 0, 2 * Math.PI); g.fill();
  if (plot.ourArrow) arrow({ x: 0, y: 0 }, plot.ourArrow, "#e9e6dc");
  g.fillStyle = "#f4c27a"; g.beginPath(); g.arc(cx + plot.her.x, cy + plot.her.y, 2.5, 0, 2 * Math.PI); g.fill();
  if (plot.herArrow) arrow(plot.her, plot.herArrow, "#f4c27a");
  g.restore();
}

// --- Input -------------------------------------------------------------------------------------
function wireInput(): void {
  const input = $<HTMLInputElement>("cmd-input");
  $<HTMLFormElement>("cmd").addEventListener("submit", (e) => {
    e.preventDefault();
    const line = input.value.trim();
    // The sextant's arm is the page's own: "set the sextant to 84" goes no further (the-pilots-channel.md, PC5).
    const arm = onPaper(feed.latest()) ? angleSet(line) : null;
    if (arm !== null) { sextant.deg = arm; if (!sextant.up) raiseSextant(); showArm(); }
    else if (!line && sheet.enter()) { /* he has read it, and goes on */ }
    else if (line || sheet.takesEnter) { sheet.typed(); send(line); }
    input.value = "";
  });
  // Its arm by the mouse's wheel: a degree, or with Shift a tenth.
  canvas.addEventListener("wheel", (e) => {
    if (!sextant.up) return;
    e.preventDefault();
    const d = e.deltaY || e.deltaX;
    if (d) turnSextant((d < 0 ? 1 : -1) * (e.shiftKey ? 0.1 : 1));
  }, { passive: false });
  let drag: { x: number; y: number } | null = null;
  let pressed: { x: number; y: number; moved: number } | null = null;
  // The quick-order wheel: the right button held on the picture opens it where the pointer is.
  // Put away for now (the user's UAT, 2026-12-26: "don't bring it back until I ask for it"): the right button does nothing on the picture.
  const WHEEL_SHOWN = false as boolean;
  const wheelEl = $("wheel");
  let wheel: { x: number; y: number; on: number | null } | null = null;
  const drawWheel = () => {
    if (!wheel) { wheelEl.hidden = true; return; }
    wheelEl.hidden = false;
    wheelEl.style.left = `${wheel.x}px`; wheelEl.style.top = `${wheel.y}px`;
    if (!wheelEl.childElementCount) {
      WHEEL.forEach((o, i) => {
        const a = (i / WHEEL.length) * 2 * Math.PI, s = document.createElement("span");
        s.textContent = o.label;
        s.style.left = `${150 + 92 * Math.sin(a)}px`; s.style.top = `${150 - 92 * Math.cos(a)}px`;
        wheelEl.appendChild(s);
      });
    }
    [...wheelEl.children].forEach((c, i) => c.classList.toggle("on", i === wheel!.on));
  };
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("pointerdown", (e) => {
    sound.start();
    if (e.button === 2 && !WHEEL_SHOWN) return;
    if (e.button === 2) {
      wheel = { x: e.clientX, y: e.clientY, on: null };
      canvas.setPointerCapture(e.pointerId);
      drawWheel();
      return;
    }
    drag = { x: e.clientX, y: e.clientY }; pressed = { x: e.clientX, y: e.clientY, moved: 0 };
    buttonDown = e.button === 0; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (wheel) {
      const chosen = wheelChoice(e.clientX - wheel.x, e.clientY - wheel.y);
      wheel = null;
      drawWheel();
      if (chosen !== null) send(WHEEL[chosen]!.order);
      input.focus();
      return;
    }
    // A click on a thing, not a drag: its name goes into the order line (first-person-view.md, P9).
    if (pressed && pressed.moved < 5 && e.button === 0) { const name = pick(e.clientX, e.clientY); if (name) nameInOrder(input, name); }
    drag = null; pressed = null; buttonDown = false; input.focus();
  });
  canvas.addEventListener("pointercancel", () => { drag = null; buttonDown = false; wheel = null; drawWheel(); });
  canvas.addEventListener("pointermove", (e) => {
    if (wheel) { wheel.on = wheelChoice(e.clientX - wheel.x, e.clientY - wheel.y); drawWheel(); return; }
    if (!drag) return;
    if (pressed) pressed.moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
    const k = camera.fov / window.innerHeight;
    look.yaw = norm(look.yaw - (e.clientX - drag.x) * k);
    look.pitch = Math.max(upShown > 0 ? -88 : -60, Math.min(70, look.pitch + (e.clientY - drag.y) * k));
    drag = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bench?.running) { e.preventDefault(); bench.stop(); return; }
    sound.start();
    const typing = document.activeElement === input && input.value.length > 0;
    if (sheet.key(e, typing)) return;
    if (e.key === "Escape" && glimpse.putAway()) { e.preventDefault(); return; }
    // The book is in a lesson or a trial, and the pilot's marks in his channel: never both. Alt+B can be reached by the left hand with the right upon the mouse (the user, 2026-12-31).
    if (e.altKey && e.code === "KeyB") { e.preventDefault(); if (book.shown) book.turn(); else measureBearing(); return; }
    if (e.altKey && e.code === "KeyR") { e.preventDefault(); readOrders(); return; }
    // F6, the ladder: below to the chart or up on deck, sent as typed so it is in the log (the user, 2026-12-17).
    if (e.key === "F6") { e.preventDefault(); send(ladderOrder(feed.latest()?.captain)); return; }
    // F7: aloft, or down again (T312).
    if (e.key === "F7") { e.preventDefault(); send(aloftOrder(feed.latest()?.captain)); return; }
    if (e.key === "F9") { e.preventDefault(); sound.setMuted(!sound.muted); addWords([sound.muted ? "(The deck's sounds silenced: F9 for them again.)" : "(The deck's sounds again.)"]); return; }
    if (e.key === "F8") {
      e.preventDefault();
      look.steadied = nextPitchSetting(look.steadied);
      keep("deck.pitch", look.steadied);
      addWords([PITCH_WORDS[look.steadied]]);
      return;
    }
    const step = look.glass ? 1 : 5;
    if (e.key === "Tab") {
      // The glass comes up level on the horizon, on the bearing the eye was looking; lowered, the eye looks where it did.
      e.preventDefault();
      if (!look.glass && inShrouds(feed.latest()?.captain)) { addWords(["(You want both hands for the shrouds.)"]); return; }
      Object.assign(look, look.glass ? lowerGlass(look) : raiseGlass(look, camera.position.y));
      $("glass-ring").hidden = !look.glass;
      return;
    }
    if (e.key === "F1" || (e.key === "Escape" && !$("keys").hidden)) { e.preventDefault(); $("keys").hidden = !$("keys").hidden; return; }
    // At the chart Ctrl+Z rules again the last of his own legs rubbed out (T228); while he is typing an order it is the order line's.
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && document.body.classList.contains("at-chart") && (!typing || input.value === chartPage.filled)) {
      if (chartPage.bringBack()) e.preventDefault();
      return;
    }
    // The sextant raised or lowered, and the chart held up on deck, where the pilot's channel has them (the-pilots-channel.md, PC5).
    if (e.altKey && e.code === "KeyX") { e.preventDefault(); if (sextant.up) lowerSextant(true); else raiseSextant(); return; }
    if (e.altKey && e.code === "KeyC") { e.preventDefault(); holdChart(!chartUp); return; }
    if (e.key === "Escape" && !$("brief").hidden) { e.preventDefault(); showBrief(null); return; }
    if (e.key === "Escape" && chartUp) { e.preventDefault(); holdChart(false); return; }
    if (e.key === "F2") { e.preventDefault(); look.ribbon = !look.ribbon; return; }
    if (e.key === "F3") { e.preventDefault(); look.names = !look.names; return; }
    // Alt+O folds the officers' words to the newest lines, or opens them again (panel.ts).
    if (e.altKey && e.code === "KeyO") { e.preventDefault(); foldWords(); return; }
    if (e.key === "F4") {
      e.preventDefault();
      const i = WORDS_FILTERS.findIndex((f) => f.id === wordsFilter);
      setWordsFilter(WORDS_FILTERS[(i + 1) % WORDS_FILTERS.length]!.id);
      return;
    }
    // At the chart, Page Up and Page Down turn the chart book and Alt+I opens its index (the-chart-book.md).
    if (document.body.classList.contains("at-chart") && chartPage.key(e, typing)) return;
    // Crossing the deck: Alt with W, A, S, D; the number pad's 8, 4, 5, 6 with the order line empty;
    // Page Up and Page Down in turn (stations.ts). Not while he is below.
    const to = e.key === "PageUp" || e.key === "PageDown"
      ? nextStation(look.station, e.key === "PageDown" ? 1 : -1)
      : stationForKey(e, input.value.length === 0);
    if (to !== null) {
      e.preventDefault();
      if (!$("below").hidden) return;
      if (upShown > 0) {
        const side = aloftSide(to);
        if (side !== null && side !== aloftOn) { aloftOn = side; addWords([`(You shift to the ${side > 0 ? "starboard" : "larboard"} side of the ${inShrouds(feed.latest()?.captain) ? "mast" : "crosstrees"}.)`]); }
        else if (side === null) addWords(["(You are aloft: F7 to come down.)"]);
        return;
      }
      if (to === look.station) return;
      // The glass is lowered first, as its own key lowers it, the eye looking where it did; it stays down there (T116).
      if (look.glass) { Object.assign(look, lowerGlass(look)); $("glass-ring").hidden = true; }
      look.station = to;
      stationChosen = true;
      addWords([goWords(look.station)]);
      return;
    }
    if (typing) return;
    if (e.key === "ArrowLeft") { look.yaw = norm(look.yaw - step); e.preventDefault(); }
    else if (e.key === "ArrowRight") { look.yaw = norm(look.yaw + step); e.preventDefault(); }
    else if (e.key === "ArrowUp") { look.pitch = Math.min(70, look.pitch + step); e.preventDefault(); }
    else if (e.key === "ArrowDown") { look.pitch = Math.max(upShown > 0 ? -88 : -60, look.pitch - step); e.preventDefault(); }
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

/** The sea's surface at a point of the scene: the waves near her, lowered by the curve of the sea as everything is. */
function waterLine(x: number, z: number): number {
  const d = Math.hypot(x, z), drop = offsetToScene(x, -z)[1];
  return d < 1400 ? sea.heightAt(x, z) : drop;
}

/** The name of the thing nearest a point of the picture, within a little of it, as our people speak of it. */
function pick(px: number, py: number): string | null {
  const f = feed.latest();
  if (!f) return null;
  let best: { d: number; name: string } | null = null;
  for (const t of f.things) {
    const at = offsetToScene(t.dx, t.dy);
    for (const h of [0.3, 0.6, 0.9]) {
      const p = projected(new THREE.Vector3(at[0], at[1] + Math.max(t.height, 3) * h, at[2]), camera);
      if (p.z > 1) continue;
      const sx = ((p.x + 1) / 2) * window.innerWidth, sy = ((1 - p.y) / 2) * window.innerHeight;
      const d = Math.hypot(sx - px, sy - py);
      // "A strange sail" is "the strange sail" in an order.
      if (d < 36 && (!best || d < best.d)) best = { d, name: orderName(t) };
    }
  }
  for (const m of f.landmarks ?? []) for (const g of landmarkGrid(m)) {
    const [x, y, z] = offsetToScene(g.dx, g.dy), p = projected(new THREE.Vector3(x, y + g.up, z), camera);
    const d = p.z > 1 ? Infinity : Math.hypot(((p.x + 1) / 2) * window.innerWidth - px, ((1 - p.y) / 2) * window.innerHeight - py);
    if (d < 24 && (!best || d < best.d)) best = { d, name: m.name };
  }
  return best?.name ?? null;
}

/** Put a name into the order line where the caret is, spaced from the words about it. */
function nameInOrder(input: HTMLInputElement, name: string): void {
  const at = input.selectionStart ?? input.value.length;
  const before = input.value.slice(0, at), after = input.value.slice(at);
  const text = (before && !before.endsWith(" ") ? " " : "") + name + (after.startsWith(" ") ? "" : " ");
  input.value = before + text + after;
  const caret = before.length + text.length;
  input.setSelectionRange(caret, caret);
}

// --- Helpers -----------------------------------------------------------------------------------
const norm = (d: number) => ((d + 540) % 360) - 180;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const minutes = (s: number) => (s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);

/** The walk to the cabin or the climb to the deck, counted down in game seconds while he is on the ladder (T152). */
let ladderLast: string | null = null;
/** The walk refused with the clock stopped (T231): shown in the same place this long (ms), or until the clock goes on. */
const LADDER_NO_MS = 7000;
let ladderNo: { words: string; until: number } | null = null;
function showLadder(f: PovFrame | null): void {
  const walk = f ? ladderWords(f.captain, f.t) : null, el = $("ladder");
  if (walk) ladderLast = walk;
  if (ladderNo && (walk || !latestPaused || performance.now() > ladderNo.until)) ladderNo = null;
  const words = walk ?? ladderNo?.words ?? null;
  el.hidden = !words;
  if (words && el.textContent !== words) el.textContent = words;
}

// --- The loop ----------------------------------------------------------------------------------
function boot(): void {
  resize();
  window.addEventListener("resize", resize);
  wireInput();
  buildWordsTabs();
  wirePanel();
  $("log").hidden = true;
  status();
  keepDeck(location.search);
  connect();
  let lastSlate = 0, drawnAt = 0;
  const start = pageStart;
  renderer.setAnimationLoop(() => {
    if (document.body.classList.contains("ashore")) return;
    const now = performance.now();
    const wall = (now - start) / 1000;
    const f = feed.at(wall);
    const drawing = !!f && !!shapes[f.own.shape];
    if (drawing) bench?.frame(now);
    if (f && drawing) {
      drawFrame(f, wall);
      sound.update({
        wind: f.wind.apparentSpeed, speed: f.own.speed, waveHeight: f.sea.waveHeight, period: f.sea.period,
        flogging: f.own.sails.some((x) => x.flogging), t: f.t, running: !latestPaused, below: f.captain?.at === "below", wall, roll: f.own.roll, pitch: f.own.pitch ?? 0, yaw: look.yaw, force: f.wind.force,
      });
      stepHold(f, now);
      camera.updateMatrixWorld(true); // the names are laid by where the camera looks in this picture, not the last
      drawLabels(f);
      drawRibbon(f);
      drawAim(f);
      drawInstruments(f);
      if (wall - lastSlate > 0.25) {
        lastSlate = wall;
        const latest = feed.latest()!;
        showStation(latest.captain);
        chartPage.setTime(latest.t);
        chartPage.setAccount(latestAccount);
        chartPage.setSpeed(latest.told.speedKn);
        $("slate").textContent = slateLines(latest.told, latest.anchors?.slate, alerts, latest.soundings, aim()).join("\n");
        $("time").textContent = clockLine(latest.t, latestRate, latestPaused);
        drawNightSlate(latest);
        placeBook(latest);
      }
    }
    showLadder(f);
    if (!$("chart").hidden && !$("below").hidden) chartPage.draw(); else chartPage.putAway();
    if (drawing && sextant.up) drawMirror(f!, Math.min(0.2, wall - drawnAt), wall);
    const renderAt = performance.now();
    if (drawing) bench?.beforeRender();
    // Nothing of the deck shows behind the chart, which covers the window: it is not drawn there.
    const covered = !$("below").hidden;
    if (fine) { if (drawing && !covered) fine.draw(scene, camera, Math.min(0.2, wall - drawnAt), wall); drawnAt = wall; }
    else if (!covered) renderer.render(scene, camera);
    if (drawing) bench?.afterRender(now, renderAt, performance.now());
    renders++;
  });
  $("signals").addEventListener("click", () => { nightSlateOpen = !nightSlateOpen; const f = feed.latest(); if (f) drawNightSlate(f); });
  // The graphics bench, asked for in the address: ?bench, ?bench=quick, &only=glass,layers.
  const q = new URLSearchParams(location.search);
  if (q.has("bench")) {
    const opts: BenchOptions = { quick: q.get("bench") === "quick", ...(q.get("only") ? { only: q.get("only")!.split(",") } : {}) };
    const wait = setInterval(() => {
      // Once the deck has been drawn a while: her shape, the ships in sight and their wakes all there.
      if (!own || renders < 10 || !feed.latest()) { benchProgress("Graphics bench: waiting for the game…"); return; }
      clearInterval(wait);
      benchProgress("Graphics bench: starting in 3 s…");
      setTimeout(() => void runBench(opts), 3000);
    }, 500);
  }
}

// --- The graphics bench (bench.ts, bench-run.ts) -----------------------------------------------
let bench: BenchRun | null = null;
function benchProgress(line: string): void {
  $("bench-progress").textContent = line;
  $("bench-progress").hidden = !line;
}
const benchHost = {
  look,
  view: NEW_VIEW ? "new" as const : "old" as const,
  stations: STATIONS,
  targetBearing: () => {
    const f = feed.latest();
    const near = f?.things.filter((t) => t.kind === "vessel").sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))[0];
    return f && near ? relativeBearing(near.dx, near.dy, f.own.heading) : null;
  },
  horizon: () => -horizonDip(camera.position.y),
  layer: (l: Layer): THREE.Object3D[] => {
    switch (l) {
      case "sea": return [sea.mesh];
      case "sky": return [sea.sky];
      case "fog-wall": return [fogWall.root];
      case "own-ship": return own ? [own.root] : [];
      case "own-people": return crew ? [crew.root, ...(fray ? [fray.ours.root] : [])] : [];
      case "other-ships": return [...vessels.values()].map((v) => v.model.root);
      case "wakes": return [...[...wakes.values(), ...(ownWake ? [ownWake] : [])].map((w) => w.mesh.mesh), ...(ownBow ? [ownBow.mesh] : []), ...[...vessels.values()].map((v) => v.bow.mesh)];
      case "marks": return [...marks.values()].map((m) => m.model.root);
      case "smoke": return puffs.meshes();
    }
  },
  shadows: () => sun.castShadow,
  setShadows: (on: boolean) => { sun.castShadow = on; },
  pixelRatio: () => renderer.getPixelRatio(),
  setPixelRatio: (r: number) => { renderer.setPixelRatio(r); resize(); },
  setGlass: (on: boolean) => { $("glass-ring").hidden = !on; },
  smoke: (n: number) => {
    const f = feed.latest();
    if (!f) return;
    const near = f.things.filter((t) => t.kind === "vessel").sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))[0];
    const head = f.own.heading * RAD;
    const at = near ?? { dx: 300 * Math.sin(head), dy: 300 * Math.cos(head) };
    // Spread along her side and at all ages, the same each run.
    for (let i = 0; i < n; i++) puffs.fire({ dx: at.dx + 40 * Math.sin(i * 2.4) + run.east, dy: at.dy + 15 * Math.cos(i * 1.7) + run.north, z: 3 }, f.t - (i % 9));
  },
  clearSmoke: () => puffs.clear(),
  info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
  gl: renderer.getContext(),
  game: (): BenchReport["game"] => {
    const f = feed.latest();
    return { scenario, t: f?.t ?? 0, paused: latestPaused, rate: latestRate, vessels: f?.things.filter((t) => t.kind === "vessel").length ?? 0, marks: f?.things.filter((t) => t.kind !== "vessel").length ?? 0 };
  },
  gpuName: () => {
    const gl = renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : null;
  },
  size: () => ({ width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio || 1 }),
};

/** Run the bench, show its report, and send it to the game to keep (bench/deck-bench-<time>.json where the game runs). */
async function runBench(opts: BenchOptions): Promise<BenchReport & { saved: string | null }> {
  if (bench?.running) throw new Error("the bench is already running");
  if (feed.latest()?.captain?.at === "below") { benchProgress("Graphics bench: go on deck first."); throw new Error("below"); }
  $("bench-report").hidden = true;
  bench = new BenchRun(benchHost, opts, benchProgress);
  const report = await bench.done;
  const text = reportLines(report).join("\n");
  $("bench-text").textContent = text;
  $("bench-saved").textContent = "Sending it to the game…";
  $("bench-report").hidden = false;
  let saved: string | null = null;
  try {
    const res = await fetch("/deck/bench", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(report) });
    saved = res.ok ? ((await res.json()) as { saved: string }).saved : null;
    $("bench-saved").textContent = saved ? `Kept where the game runs: ${saved}` : `The game did not keep it (${res.status}): copy or download it.`;
  } catch {
    $("bench-saved").textContent = "The game could not be reached: copy or download it.";
  }
  $("bench-copy").onclick = () => void navigator.clipboard.writeText(text);
  $("bench-download").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
    a.download = `deck-bench-${report.at.replace(/[:.]/g, "-")}.json`;
    a.click();
  };
  $("bench-close").onclick = () => { $("bench-report").hidden = true; $<HTMLInputElement>("cmd-input").focus(); };
  return { ...report, saved };
}

let latestRate = 1, latestPaused = false;
/** Her place by the master's reckoning, for the chart (by-account.ts). */
let latestAccount: ByAccount | null = null;

/** Off the deck, the sea gives way to the cabin, and at the table the chart (the-chart-table.md, models 1 and 7). */
const chartPage = new ChartPage($<HTMLCanvasElement>("chart"), $("chart-orders"), $("chart-tools"), $("chart-readout"), $<HTMLFormElement>("chart-name"), {
  send: (line) => send(line),
  fill: (line) => { const input = $<HTMLInputElement>("cmd-input"); input.value = line; input.focus(); },
  plan: (what) => {
    if (what === "read") showBrief(0);
    else if (what === "help") send("ask the master for help");
    else send("resume");
  },
  named: () => $<HTMLInputElement>("cmd-input").focus(),
  passages: (list) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "passages", passages: list })); },
  ruled: (legs) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "legs", legs })); },
});

/**
 * Where a level begins at the chart (the-pilots-channel.md, B2): he is in his cabin with the chart before him when the page opens, and his orders and then
 * his notes laid over it, to be read first. Once for each game the page is told of. When the clock runs he is on deck, and the chart goes down.
 */
let briefed = false, inCabin = false;
function showBrief(page: 0 | 1 | null): void {
  const c = chartPage.chart, box = $("brief");
  if (page !== null && c) { box.replaceChildren(...briefPaper(c, page, showBrief)); box.scrollTop = 0; }
  box.hidden = page === null;
  if (page === null) $<HTMLInputElement>("cmd-input").focus();
}
function openAtChart(): void {
  const plan = chartPage.chart?.plan;
  if (plan?.waiting) {
    if (briefed || !onPaper(feed.latest())) return;
    briefed = true;
    if (feed.latest()!.captain?.at !== "below") { holdChart(true); inCabin = true; }
    showStation(feed.latest()!.captain);
    if (chartPage.chart!.written) showBrief(0);
  } else if (inCabin) { inCabin = false; if (!$("brief").hidden) showBrief(null); holdChart(false); }
}
/** The chart held up on deck, or put back by the binnacle: only where the pilot has it there. */
function holdChart(up: boolean): void {
  if (!up && inCabin) { addWords(["(You are in your cabin. Press \"Go on deck\" at the left, or give an order to the ship.)"]); return; }
  const f = feed.latest();
  if (up && upShown > 0) { addWords(["(The chart is on deck: F7 to come down.)"]); return; }
  if (up && (!onPaper(f) || f?.captain?.at === "below")) { addWords([f?.captain?.at === "below" ? "(You are at the chart.)" : "(The chart is below: F6.)"]); return; }
  chartUp = up;
  if (up && look.glass) { lowerSextant(); Object.assign(look, lowerGlass(look)); $("glass-ring").hidden = true; }
  showStation(f?.captain);
}

function raiseSextant(): void {
  const f = feed.latest();
  if (!f || !onPaper(f) || f.captain?.at === "below" || chartUp) { addWords(["(There is nothing here to use the sextant on.)"]); return; }
  if (!look.glass) Object.assign(look, raiseGlass(look, camera.position.y));
  sextant.up = true;
  $("glass-ring").hidden = false;
  $("sextant").hidden = $("sextant-arm").hidden = false;
  showArm();
}

/** The sextant put down; with `glass`, the glass goes down with it, and the eye looks where it did. */
function lowerSextant(glass = false): void {
  sextant.up = false;
  $("sextant").hidden = $("sextant-arm").hidden = true;
  if (glass && look.glass) { Object.assign(look, lowerGlass(look)); $("glass-ring").hidden = true; }
}

function showArm(): void { $("sextant-deg").textContent = sextantWords(sextant.deg); }
function turnSextant(by: number): void { sextant.deg = turnArm(sextant.deg, by); showArm(); }
$("sextant-arm").querySelectorAll<HTMLButtonElement>("button[data-by]").forEach((b) => b.addEventListener("click", () => { turnSextant(Number(b.dataset.by)); $<HTMLInputElement>("cmd-input").focus(); }));

/**
 * The mirror's half: the same picture with the eye turned right by the arm's angle, drawn first and copied into the right half of
 * the glass, which lies over the picture straight ahead. The ship's motion moves both alike, as it does in the instrument.
 */
function drawMirror(f: PovFrame, dt: number, wall: number): void {
  const over = $<HTMLCanvasElement>("sextant"), view = renderer.domElement, w = window.innerWidth, h = window.innerHeight, dpr = view.width / w, r = 0.4 * h;
  if (over.width !== view.width || over.height !== view.height) { over.width = view.width; over.height = view.height; }
  const was = camera.rotation.y;
  camera.rotation.y = was - sextant.deg * RAD;
  camera.updateMatrixWorld(true);
  if (fine) fine.draw(scene, camera, dt, wall); else renderer.render(scene, camera);
  const g = over.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, over.width, over.height);
  g.save();
  g.beginPath();
  g.arc(over.width / 2, over.height / 2, r * dpr, -Math.PI / 2, Math.PI / 2);
  g.closePath();
  g.clip();
  g.drawImage(view, 0, 0);
  g.restore();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.strokeStyle = "rgba(20, 16, 10, 0.55)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(w / 2, h / 2 - r); g.lineTo(w / 2, h / 2 + r); g.stroke();
  if (look.names) for (const m of foundMarks(f.landmarks)) {
    const [x, y, z] = offsetToScene(m.dx, m.dy), p = projected(new THREE.Vector3(x, y + m.top + 2, z), camera), px = ((p.x + 1) / 2) * w, py = ((1 - p.y) / 2) * h - 8;
    if (p.z > 1 || px < w / 2 || Math.hypot(px - w / 2, py - h / 2) > r) continue;
    g.font = "13px Georgia, serif"; g.textAlign = "left";
    g.lineWidth = 3; g.strokeStyle = "rgba(0, 0, 0, 0.6)"; g.fillStyle = "#f4ecd8";
    const hid = hiddenMarks.of(m.id, look.station), says = `${capital(m.name)}${hid ? `, behind the ${hid.by}` : ""}`;
    if (hid) g.fillStyle = "#c9cdc8";
    g.strokeText(says, px + 4, py); g.fillText(says, px + 4, py);
  }
  camera.rotation.y = was;
  camera.updateMatrixWorld(true);
}
function showStation(c: PovFrame["captain"] | undefined): void {
  // Wounded (--nerve), he is in the cockpit: no chart there (the-captain-wounded.md).
  if (chartUp && (!onPaper(feed.latest()) || !c || c.at === "below" || c.to !== null)) chartUp = false;
  const below = chartUp || offDeck(c), atTable = chartUp || (!!c && c.at === "below" && c.to === null && !c.wounded);
  $("below").hidden = !below;
  if (!below && connected) $("conn").textContent = "on deck";
  const moved = document.body.classList.contains("at-chart") !== atTable;
  document.body.classList.toggle("at-chart", atTable);
  if (moved) showWords(); // the box of words is another size there: at its foot again
  if (connected) $("conn").textContent = inCabin ? "in your cabin" : chartUp ? "on deck, at the chart" : below ? "below" : inShrouds(c) ? "in the shrouds" : c?.at === "aloft" ? "aloft" : "on deck";
  if (!below) return;
  $("chart").hidden = !atTable;
  $("chart-orders").hidden = !atTable;
  $("chart-tools").hidden = !atTable;
  $("below-words").hidden = atTable;
  $("below-words").textContent = c!.wounded
    ? (c!.to ? "Carried below…" : "In the cockpit, under the surgeon's hands. Your orders go up to the first lieutenant.")
    : c!.to === "below" ? "Going below…" : "Going on deck…";
}
const push = feed.push.bind(feed);
feed.push = (frame, rate, paused) => { latestRate = rate; latestPaused = paused; sheet.clock(paused); glimpse.frame(frame.painting, paused); push(frame, rate, paused); if (!briefed) openAtChart(); };

/** For the browser test (test/deck/e2e.test.ts). */
(window as unknown as { __deck: object }).__deck = {
  sound, sceneOf: () => scene,
  gpu: fine ? () => fine.gpu() : undefined, exposure: () => fine?.finish.exposure(), fine,
  get connected() { return connected; },
  get renders() { return renders; },
  get framesIn() { return framesIn; },
  get shapes() { return Object.keys(shapes); },
  latest: () => feed.latest(),
  /** The chart as the page last had it, and how many times it has drawn the sheet. */
  chart: () => chartPage.chart,
  /** Her place by account as the chart shows it, or null. */
  chartAccount: () => chartPage.shownAccount,
  /** The coast as the chart prints it, or null (the-coast.md, CS9). */
  chartCoast: () => chartPage.coast,
  /** The land on a coast: how many rocks show and break now (the-coast.md, CS11). */
  get land() { return landView.shown; },
  /** How many trees are drawn (e2e-land.test.ts). */
  woods: () => woodsView.shown,
  /** What the last picture cost the card: its batches and its triangles. */
  cost: () => benchHost.info(),
  /** Whether the moon is drawn now, and the sails' glow (night.ts). */
  get night() { return { moon: moonUp, glow: glowNow }; },
  get chartDraws() { return chartPage.draws; },
  /** The page of the chart book that lies open. */
  get chartBook() { return chartPage.bound ? chartPage.page : null; },
  /** His passages, each with its miles and hours as the list has them. */
  chartPassages: () => chartPage.passages.list.map((p) => { const l = chartPage.passages.laid(p); return { name: p.name, of: p.of, miles: l?.sailed ?? null, hours: l?.hours ?? null, about: l?.about ?? null }; }),
  chartTool: (t: ChartTool) => chartPage.setTool(t),
  chartScreen: (id: string) => chartPage.screenOf(id),
  chartAt: (at: { lat: number; lon: number }) => chartPage.screenAt(at),
  chartAngles: () => chartPage.measured(),
  chartTacks: () => chartPage.tacksShown(),
  chartStation: () => chartPage.stationShown(),
  get chartLegs() { return chartPage.legs.length; },
  words: () => [...words],
  /** Where each of her people stands now (body x, y), and how long the captain's eye has rested. */
  crew: () => crew?.where() ?? {},
  /** The men of a fight on deck as drawn, by the deck they are on (B9); null when there is none. */
  frayOff: false,
  /** How many pieces of rope are drawn between us and a ship close aboard (B9). */
  tackle: () => tackle?.mesh.drawn ?? 0,
  fray: () => {
    // Plainly what each is and where: a man with a hurt man in his care holds him, and is held by him, which is not to be sent out of the page.
    const plain = (deck: "ours" | "hers") => fray!.men.on(deck).map(({ id, side, act, x, y, z }) => ({ id, side, act, x, y, z }));
    return fray ? { ours: plain("ours"), hers: plain("hers") } : null;
  },
  /** How many hulls the sea keeps its water out of now (T29): ours, and others near the eye. */
  get dryHulls() { return dryNow; },
  get dwell() { return dwell.held; },
  /** Our sails seen through (T119): the fade where the gaze rests, 0 to 1, and the hole last given the sails, or null. */
  get sailFade() { return sailFade; },
  get seeThrough() { return lastHole; },
  /** The wind (m/s) the flags are told, for pictures of them (tools/deck/bunting/shoot.ts); null for the true one. */
  set flagWind(w: number | null) { flagWind = w; },
  /** The eye moved so far (m: east, up, south) from the captain's own, for pictures of our own ship from outside her; null for his own. */
  set eyeOff(o: [number, number, number] | null) { eyeOff = o; },
  set seeThroughOff(on: boolean) { seeThroughOff = on; },
  get gazeOnSails() { return gazeOnSails; },
  /** Whether our sails lie on the line of sight at this yaw and pitch (deg) from where the eye is now, the eye not moved. */
  sailsOn: (yaw: number, pitch: number) => {
    const f = feed.latest();
    if (!f || !own) return false;
    const c = camera.clone();
    c.rotation.set(pitch * RAD, yawOf(f.own.heading) - (90 + yaw) * RAD, 0);
    c.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(MIDDLE, c);
    return own.sailHit(ray);
  },
  /** The captain's eye in her body axes (m: x forward, y starboard, z up) and his place (stations.ts). */
  get eyeBody() { const f = feed.latest(), shape = f && shapes[f.own.shape]; if (!f || !shape) return null; const p = stationPoint(shape, f); return { x: p.x, y: p.z, z: p.y, station: look.station }; },
  /** Her people standing in the captain's line of sight now, by id (their posts, not where they have stepped to); a gun's crew crouched by the gun is not standing in it (T142). */
  inTheWay: () => {
    const f = feed.latest(), shape = f && shapes[f.own.shape];
    if (!f || !shape || !crew) return [];
    const where = crew.where(), low = crew.crouched();
    return crew.posts().filter((p) => !p.fixed && (low[p.id] ?? 0) < 1 && asideOf(shape, { ...p, ...where[p.id]! }, eyeAt.x, eyeAt.y, look.yaw) !== null).map((p) => p.id);
  },
  /** How far down each of her people is, by id (0 standing, 1 crouched by his gun; T142). */
  crouched: () => crew?.crouched() ?? {},
  /** The last walk shown on the ladder (T152): the way is short with no gun worked, so a test may come after it. */
  ladder: () => ladderLast,
  /** Where a thing the deck sees is in the picture (px), or null when behind the eye. */
  screenOfThing: (id: string) => {
    const t = feed.latest()?.things.find((x) => x.id === id);
    if (!t) return null;
    const at = offsetToScene(t.dx, t.dy);
    const p = projected(new THREE.Vector3(at[0], at[1] + Math.max(t.height, 3) * 0.6, at[2]), camera);
    return p.z > 1 ? null : { x: ((p.x + 1) / 2) * window.innerWidth, y: ((1 - p.y) / 2) * window.innerHeight };
  },
  /** The charted shore at night: whether drawn, and how many points (charted.ts). */
  charted: () => ({ band: charted.points.hatching, doubt: chartedDoubt ?? null, shown: chartedShown, points: charted.points.shore, dry: charted.points.dry, nearest: chartedNearest }),
  set chartedOff(on: boolean) { chartedOff = on; },
  /** The glass held on a vessel: how far toward her study, 0 to 1, or null when nothing is in its middle (study.ts). */
  hold: () => glassHold.progress(),
  /** The deck's pace (pace.ts): the motion clock, how calmed her roll and pitch are, and the dusk at the edges. */
  pace: () => ({ ...pace }),
  /** The words panel's size and fold, as the page keeps them. */
  panel: () => ({ ...panel }),
  /** The wind dial as last drawn: angles clockwise from her bow (wind.ts) and its words. */
  windDial: () => windDrawn,
  /** The glass study's plot as last drawn (plot.ts), or null when none is shown. */
  studyPlot: () => plotDrawn,
  /** Each of the pilot's marks hidden from where he stands (hidden.ts); and the nearest land when none is in the picture (ashore.ts). */
  marksDrawn: () => landmarksView.roots.map(([id]) => id).sort(),
  hiddenMarks: () => Object.fromEntries((feed.latest()?.landmarks ?? []).map((m) => [m.id, hiddenMarks.of(m.id, look.station)])),
  landAway: () => landNear,
  /** The sextant: whether it is up, and its arm's angle (deg). */
  sextant: () => ({ ...sextant }),
  /** Her head and the course she steers as last marked on the ribbon (x in px; pinned −1, 0 or 1), and whether the ribbon is shown. */
  ribbon: () => ({ shown: !$("ribbon").hidden, ...ribbonDrawn, by: ribbonCourseBy }),
  /** The name a click at a point of the picture would put in the order line. */
  pick: (x: number, y: number) => pick(x, y),
  /** Draw one of our sails split (the page only; the game is not told), to judge the look. */
  tear: (id: string) => { torn.add(id); },
  /** The puffs of smoke now. */
  puffs: () => puffs.seen(),
  /** Fire a puff of smoke at an offset from our ship (m east, m north), `age` s ago, to see how it looks. */
  firePuff: (dx: number, dy: number, age = 0) => { const f = feed.latest(); if (f) puffs.fire({ dx: dx + run.east, dy: dy + run.north, z: 3 }, f.t - age); },
  /** How many points each wake has, ours first. */
  wakes: () => ({ own: ownWake?.track.points.length ?? 0, ...Object.fromEntries([...wakes].map(([id, w]) => [id, w.track.points.length])) }),
  /** What of her own ship is drawn at a point of the picture: the point in her body axes (x forward, y starboard, z up) and the colour of its stuff. */
  hitAt: (px: number, py: number) => {
    if (!own) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((px / window.innerWidth) * 2 - 1, 1 - (py / window.innerHeight) * 2), camera);
    const hit = firstShown(ray.intersectObject(own.root, true));
    if (!hit) return null;
    const p = own.root.worldToLocal(hit.point.clone());
    const m = (hit.object as THREE.Mesh).material as THREE.MeshLambertMaterial;
    return { x: p.x, y: p.z, z: p.y, colour: m?.color?.getHexString?.() ?? null, kind: hit.object.type };
  },
  /** Run the graphics bench (bench.ts): the report, with where the game kept it. */
  bench: (opts: BenchOptions) => runBench(opts),
  /** The lines shown under the filter now. */
  shownWords: () => [...$("words").querySelectorAll("p")].filter((p) => !p.hidden).map((p) => p.textContent ?? ""),
  send,
  look,
  steadiness: () => swayFactor(steady),
  /** What a ship's model draws ("own" for ours): visible meshes and lines, by kind, for the page's speed (T17). */
  drawn: (id: string) => {
    const root = id === "own" ? own?.root : vessels.get(id)?.model.root;
    const out: Record<string, number> = {};
    root?.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh && !(o as THREE.Line).isLine && !(o as THREE.Points).isPoints) return;
      const kind = o.type + ":" + ((Array.isArray(m.material) ? m.material[0] : m.material)?.type ?? "?") + (o.parent && o.parent !== root ? "@" + (o.parent.name || o.parent.type) : "");
      out[kind] = (out[kind] ?? 0) + 1;
    });
    return out;
  },
  /** The shot holes the page has seen, by ship ("own" for ours) (T17). */
  holes: (id: string) => holes.of(id),
  oars: (id: string) => oarsDrawn.get(id) ?? 0,
  /** Her guns that may go to a chase port, as drawn (T17). */
  chaseDrawn: () => own?.chaseDrawn() ?? [],
  /** Her pitch as the picture shows it (deg), under the F8 setting. */
  shownPitch: () => (own ? own.root.rotation.z / RAD : null),
  vessels: () => [...vessels.keys()],
  marks: () => [...marks.keys()],
  ghosts: () => [...ghosts.keys()],
  bearingOf: (id: string) => {
    const t = feed.latest()?.things.find((x) => x.id === id);
    return t ? { true: trueBearing(t.dx, t.dy), relative: relativeBearing(t.dx, t.dy, feed.latest()!.own.heading) } : null;
  },
};

boot();
