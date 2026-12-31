/**
 * One run of the cutter in to the beach and off again (docs/design/the-cutter-game.md): the friends' two lights to be kept in one, the patrol on the cliff path,
 * the wait outside the break, the run in, the four passengers over the end of her, and the pull out. Pure: `startRun` draws the night from a seed, `stepRun`
 * takes a fixed step, and everything the page shows or the closing words tell is in the `Run`.
 */
import * as Maths from "../../core/maths.ts";
import { Rng } from "../../core/rng.ts";
import { CUTTER_BOAT, launch, order, speedAhead, stepBoat, type Boat, type Stroke } from "./boat.ts";
import { breakLine, depthOff, drawSeas, SEA_STATES, startSeas, stepSeas, type Crest, type Drawn, type SeaName, type SeaState, type Seas } from "./seas.ts";

/** The step the rules are played at (s). */
export const STEP = 1 / 30;

/** The friends' lights: the lower on the sand, the upper on the path behind it. In one, they lead in between the rocks. */
export const LIGHTS = { lower: { x: -16, y: 0, up: 3 }, upper: { x: -120, y: 0, up: 23 } } as const;
/** Rocks (m): where each is, how far it reaches, and whether it shows. The gut between the ledges is sixty metres wide. */
export const ROCKS: readonly { x: number; y: number; r: number; dry: boolean }[] = [
  { x: 172, y: 33, r: 5, dry: false }, { x: 138, y: -25, r: 5, dry: true }, { x: 116, y: 40, r: 6, dry: true },
  { x: 70, y: -38, r: 8, dry: true }, { x: 52, y: -46, r: 10, dry: true }, { x: 30, y: -50, r: 11, dry: true }, { x: 12, y: -52, r: 12, dry: true },
  { x: 62, y: 42, r: 8, dry: true }, { x: 40, y: 47, r: 10, dry: true }, { x: 18, y: 50, r: 12, dry: true },
];

export type Order = Stroke | "hail" | "over" | "kedge" | "after it" | "let it go";
export interface Input { helm: number; orders?: readonly Order[] }

/** Who is speaking. `you`: the officer's own words. */
export type Voice = "you" | "Brand" | "stroke oar" | "bowman" | "the count" | "Mademoiselle Corlay" | "the abbé" | "the chevalier" | "a voice ashore" | "";
export interface Said { t: number; who: Voice; words: string; /** An alarm: said loud. */ loud?: boolean }

export type PassengerId = "count" | "corlay" | "abbe" | "chevalier";
export interface Passenger { id: PassengerId; name: string; ashore: boolean; knocked: boolean }

/** A sea that went by her: how it found her, and what it did (`water`: what it put into her, kg). `off`: how far she was from end on to it (deg). `ahead`: her way toward the beach (m/s). */
export interface Blow { t: number; x: number; y: number; height: number; broken: boolean; heavy: boolean; off: number; toward: number; stroke: Stroke; seaward: "bow" | "stern"; water: number; ran: number; slew: number; heel: number }

export type Stage = "lights" | "break" | "in" | "ashore" | "out" | "done";
export interface Patrol { /** When he comes in sight, and when he goes behind the head. */ from: number; until: number; looks: { at: number; for: number }[]; back: number }
export type Finish = "off" | "over" | "gave up" | "lost on the rocks";

export interface Run {
  seed: number; sea: SeaState; t: number; seas: Seas; boat: Boat; stage: Stage; rng: Rng;
  /** Where a set breaks, and where the small ones do (m off). */
  outer: number; inner: number;
  patrol: Patrol; /** How much of her the man on the cliff has made out, 0 to 1. */ noticed: number; seen: number | null; nextShot: number;
  helpers: boolean; hailed: number | null;
  passengers: Passenger[]; going: { id: PassengerId; since: number; takes: number } | null;
  bag: "aboard" | "ashore" | "adrift" | "lost"; adrift: number; fetching: number | null; soaked: boolean;
  grounded: number | null; shoving: number; left: boolean;
  kedge: { x: number; y: number; length: number; end: 1 | -1; weighing: number } | null; kedges: number; cut: boolean;
  hurt: { how: string; t: number }[]; drowned: number; struck: { t: number; x: number }[];
  blows: Blow[]; meeting: { n: number; blow: Blow; from: number; had: number }[]; called: number[]; /** The big ones Brand has counted by her in this set, and the last he counted. */ count: number; counted: number;
  track: { x: number; y: number; heading: number; t: number }[];
  said: Said[]; told: string[]; finish: Finish | null; /** `landing`: the most water in her while any of the passengers sat in it. */ worst: { slew: number; water: number; landing: number };
}

const DEG = 180 / Math.PI;
const PASSENGERS: readonly { id: PassengerId; name: string }[] = [
  { id: "count", name: "the count" }, { id: "corlay", name: "Mademoiselle Corlay" }, { id: "abbe", name: "the abbé" }, { id: "chevalier", name: "the chevalier" },
];

/** The seas of a night, let run on till there is quiet water where she begins: none under her, and none that comes to her in the first few seconds. */
function quietAt(coming: readonly Drawn[], x: number): Seas {
  for (let later = 0; ; later++) {
    const s = startSeas(coming.map((d) => ({ ...d, at: d.at + later })));
    if (!s.crests.some((c) => c.x > x - 22 && c.x < x + 22 + 4 * c.speed)) return s;
  }
}

export function startRun(sea: SeaName, seed: number): Run {
  const state = SEA_STATES[sea], rng = new Rng(seed), coming = drawSeas(rng, state, 130);
  const side = rng.next() < 0.5 ? -1 : 1, first = rng.range(17, 23), second = first + rng.range(23, 30);
  const outer = breakLine(state.set * 1.05), boat = launch(outer + 128, 0, 0);
  boat.y = side * rng.range(14, 20);
  const seas = quietAt(coming, boat.x);
  boat.vx = -1.3; boat.stroke = boat.ordered = "give way";
  const r: Run = {
    seed, sea: state, t: 0, seas, boat, stage: "lights", rng, outer, inner: breakLine(state.lull),
    patrol: { from: 6, until: second + 22, looks: [{ at: first, for: rng.range(7, 9) }, { at: second, for: rng.range(7, 10) }], back: second + 22 + rng.range(275, 310) },
    noticed: 0, seen: null, nextShot: 0, helpers: false, hailed: null,
    passengers: PASSENGERS.map((p) => ({ ...p, ashore: false, knocked: false })), going: null,
    bag: "aboard", adrift: 0, fetching: null, soaked: false, grounded: null, shoving: 0, left: false,
    kedge: null, kedges: 1, cut: false, hurt: [], drowned: 0, struck: [], blows: [], meeting: [], called: [], count: 0, counted: -1, track: [], said: [], told: [], finish: null,
    worst: { slew: 0, water: 0, landing: 0 },
  };
  say(r, "Brand", "There's their two lights, sir, one above the other. In one, they lead us in clear of the rocks.");
  return r;
}

export function say(r: Run, who: Voice, words: string, loud = false): void { r.said.push({ t: r.t, who, words, ...(loud ? { loud } : {}) }); }
/** Says a thing once in a run. */
function once(r: Run, key: string, who: Voice, words: string, loud = false): boolean {
  if (r.told.includes(key)) return false;
  r.told.push(key); say(r, who, words, loud); return true;
}

/** Whether her bow, and not her stern, is toward the sea. */
export const bowToSea = (b: Boat): boolean => Maths.cos(b.heading) < 0;
/** How far she is from end on to a sea that runs so (rad, 0 to a right angle). */
export function offSquare(b: Boat, slant = 0): number { return Math.abs(Maths.asin(Maths.sin(b.heading - slant))); }
/** The man on the cliff has stopped, and looks to seaward. */
export const looking = (r: Run): boolean => r.patrol.looks.some((l) => r.t >= l.at && r.t < l.at + l.for);
/** The lantern on the path: where along the shore it is, or null when it is behind the head. */
export function lantern(r: Run): { x: number; y: number; up: number } | null {
  const p = r.patrol, on = (t0: number, y0: number, speed: number): { x: number; y: number; up: number } => {
    const stood = p.looks.reduce((s, l) => s + Math.max(0, Math.min(l.for, r.t - l.at)) * (l.at >= t0 ? 1 : 0), 0);
    return { x: 20, y: y0 + speed * (r.t - t0 - stood), up: 21 };
  };
  if (r.t >= p.back) { const l = on(p.back, -88, -1.1); return { ...l, y: Math.max(-170, l.y) }; }
  return r.t >= p.from && r.t < p.until ? on(p.from, -126, 0.75) : null;
}
export const ashoreCount = (r: Run): number => r.passengers.filter((p) => p.ashore).length;
/** Who is to go next. */
export const nextOver = (r: Run): Passenger | null => r.passengers.find((p) => !p.ashore && p.id !== r.going?.id) ?? null;
/** She lies in water that the men can stand in, with next to no way on her. */
export const inHand = (r: Run): boolean => r.stage === "ashore" && r.shoving <= 0;

const ORDERED: Readonly<Record<Stroke, string>> = { back: "Back together!", oars: "Oars!", "give way": "Give way together.", "pull hard": "Pull, men! Pull hard!" };

export function give(r: Run, o: Order): void {
  if (r.finish) return;
  const b = r.boat;
  switch (o) {
    case "hail": {
      if (r.hailed !== null || r.stage === "lights") { if (r.stage === "lights") once(r, "far", "Brand", "They'd never hear us from here, sir, and he might."); return; }
      r.hailed = r.t;
      say(r, "you", "Hail them, sir, if you please.");
      say(r, "the count", "Ohé, la plage! Saint-Malo!", true);
      if (lantern(r)) r.noticed += 0.45;
      return;
    }
    case "over": {
      if (!inHand(r) || r.going || r.bag === "adrift") return;
      const p = nextOver(r);
      if (!p) return;
      r.going = { id: p.id, since: r.t, takes: (p.id === "abbe" ? 7 : 5) * (r.helpers ? 0.65 : 1) };
      say(r, "you", p.id === "corlay" ? "Now, mademoiselle!" : p.id === "count" ? "Now, sir! Over with you!" : p.id === "abbe" ? "Now, father, and mind the bag!" : "Now, chevalier!");
      return;
    }
    case "after it": case "let it go": {
      if (r.bag !== "adrift" || r.fetching !== null) return;
      if (o === "after it") { r.fetching = r.t; say(r, "you", "After it, Pascoe!", true); } else { r.bag = "lost"; say(r, "you", "Let it go! Stand by the boat!", true); say(r, "the abbé", "Monsieur, there are letters in it, and names."); }
      return;
    }
    case "kedge": {
      if (r.kedge) { r.kedge = null; r.cut = true; say(r, "you", "Cut the line!", true); say(r, "bowman", "Cut it is, sir."); return; }
      if (r.kedges === 0 || r.left) return;
      if (b.x < r.outer - 4) { once(r, "late", "Brand", "No use letting it go inside the break, sir. It wants to lie outside of it."); return; }
      r.kedges = 0;
      r.kedge = { x: b.x, y: b.y, length: 6, end: bowToSea(b) ? 1 : -1, weighing: 0 };
      say(r, "you", "Let go the kedge."); say(r, r.kedge.end === 1 ? "bowman" : "Brand", "It's gone, sir. I'll veer as she goes in, and hold on when they lie on their oars.");
      return;
    }
    default: {
      if (r.stage === "ashore" && o !== "oars") {
        if (r.going || r.fetching !== null) { once(r, `hold${r.t.toFixed(0)}`, "Brand", "There's one still in the water, sir!"); return; }
        const seaward = bowToSea(b) ? o === "give way" || o === "pull hard" : o === "back";
        if (!seaward || offSquare(b) > 0.8) { say(r, "Brand", offSquare(b) > 0.8 ? "She's across the sea, sir. We must have her end on before we shove." : "She lies the wrong way for that, sir. Turn her with the hands in the water, or back her off."); return; }
        const left = nextOver(r);
        if (left && once(r, "aboard", "Brand", `${left.name.charAt(0).toUpperCase()}${left.name.slice(1)}'s still aboard, sir. Do we take ${ashoreCount(r) === 3 ? (left.id === "corlay" ? "her" : "him") : "them"} off again?`)) return;
        r.left = true; r.shoving = 5; r.stage = "out";
        say(r, "you", "Shove off!", true);
        if (left) say(r, left.id === "corlay" ? "Mademoiselle Corlay" : left.id === "abbe" ? "the abbé" : left.id === "count" ? "the count" : "the chevalier", "Monsieur! I am not ashore!");
        order(b, o); return;
      }
      if (b.ordered === o) return;
      say(r, "you", ORDERED[o], o === "back" || o === "pull hard");
      order(b, o);
    }
  }
}

/** Seconds till a crest comes to her, as she goes now; less than nothing when it has gone by. */
export function arrives(b: Boat, c: Crest): number { return (c.x + b.y * Maths.tan(c.angle * 0.6) - b.x) / Math.max(1, c.speed + b.vx); }

function hurt(r: Run, how: string, words: string): void { r.hurt.push({ how, t: r.t }); say(r, "Brand", words, true); }

export function stepRun(r: Run, input: Input, dt = STEP): void {
  for (const o of input.orders ?? []) give(r, o);
  if (r.finish) return;
  r.t += dt;
  const b = r.boat;
  stepSeas(r.seas, dt);
  const hands = r.stage === "ashore" || r.shoving > 0;
  // They run her out till she floats, and tumble in over the sides.
  if (r.shoving > 0) r.shoving = b.aground ? Math.max(1.5, r.shoving - dt) : r.shoving - dt;
  const line = r.kedge ? hauls(r, dt) : undefined;
  stepBoat(b, r.seas, { helm: input.helm, along: r.sea.along, ...(hands ? { hands } : {}), ...(r.shoving > 0 ? { shove: 0.75 } : {}), ...(line ? { line } : {}) }, dt);
  r.worst.slew = Math.max(r.worst.slew, r.stage === "in" || r.stage === "out" ? offSquare(b) : 0);
  r.worst.water = Math.max(r.worst.water, b.water);
  if (b.passengers > 0) r.worst.landing = Math.max(r.worst.landing, b.water);
  if (r.track.length === 0 || r.t - r.track.at(-1)!.t >= 1) r.track.push({ x: b.x, y: b.y, heading: b.heading, t: r.t });
  theSeas(r); theCount(r); theRocks(r); thePatrol(r, dt); theStages(r); theLanding(r); theEnd(r);
}

/** The kedge's line: veered while she backs in, held while they lie on their oars, and hauled in with the oars when they pull to it. */
function hauls(r: Run, dt: number): { end: 1 | -1; x: number; y: number } | undefined {
  const b = r.boat, k = r.kedge!, ex = b.x - k.end * 3.4 * Maths.cos(b.heading), ey = b.y + k.end * 3.4 * Maths.sin(b.heading);
  const dx = k.x - ex, dy = k.y - ey, d = Maths.hypot(dx, dy) || 1, seawardStroke = k.end === 1 ? b.stroke === "give way" || b.stroke === "pull hard" : b.stroke === "back";
  const veers = !seawardStroke && b.stroke !== "oars" && r.stage !== "ashore";
  if (veers) { k.length = Math.max(k.length, d + 0.3); return { end: k.end, x: (0.03 * dx) / d, y: (0.03 * dy) / d }; }
  if (seawardStroke || r.shoving > 0) k.length = Math.max(4, Math.min(k.length, d + 0.5) - 1.1 * dt);
  if (r.left && d < 9 && b.x > r.outer) { r.kedge = null; say(r, "bowman", "Up and down, sir. The kedge is aboard."); return undefined; }
  const away = (b.vx * dx + b.vy * dy) / d, stretch = d - k.length;
  if (stretch <= 0) return undefined;
  const a = Math.min(4, Math.max(0, 1.4 * stretch - 0.9 * away));
  return { end: k.end, x: (a * dx) / d, y: (a * dy) / d };
}

/** Each sea as it comes to her: called, met, and set down for the closing words. */
function theSeas(r: Run): void {
  const b = r.boat;
  for (const c of r.seas.crests) {
    const wait = arrives(b, c);
    if (c.heavy && wait < 7.5 && wait > 3 && b.x < r.outer + 45 && !r.called.includes(c.n)) {
      r.called.push(c.n);
      const ahead = bowToSea(b), after = r.seas.crests.some((o) => o.n === c.n + 1 && o.heavy);
      say(r, ahead ? "bowman" : "stroke oar", c.broken || c.x < r.outer + 25 ? `${ahead ? "Big one ahead, sir" : "Big one astern, sir"}${after ? ", and another behind it" : ""}!` : ahead ? "Sea ahead, sir." : "Sea astern, sir.", true);
    }
    // How she lay, and what way she had, is set down before the sea has hold of her: what it does with her after is its own doing.
    const gap = c.x + b.y * Maths.tan(c.angle * 0.6) - b.x;
    if (gap < 10 && gap > -1 && !r.meeting.some((m) => m.n === c.n)) {
      r.meeting.push({ n: c.n, from: r.t, had: b.water, blow: { t: r.t, x: b.x, y: b.y, height: c.height, broken: c.broken || c.height > 0.62 * depthOff(b.x), heavy: c.heavy, off: offSquare(b, -c.angle * 0.5) * DEG, toward: -b.vx, stroke: b.stroke, seaward: bowToSea(b) ? "bow" : "stern", water: 0, ran: 0, slew: 0, heel: 0 } });
      if (r.meeting.length > 8) r.meeting.shift();
    }
  }
  for (const m of r.meeting) {
    if (r.blows.includes(m.blow)) continue;
    const c = r.seas.crests.find((o) => o.n === m.n), gone = !c || c.x + b.y * Maths.tan(c.angle * 0.6) - b.x < -5 || r.t - m.from > 14, w = m.blow;
    if (c) { w.height = Math.max(w.height, c.height); w.broken ||= c.broken; }
    w.ran = Math.max(w.ran, b.carried); w.heel = Math.max(w.heel, Math.abs(b.heel) * DEG);
    // On the sand the men turn her as they like, and no sea has done it.
    if (r.stage !== "ashore" && r.shoving <= 0) w.slew = Math.max(w.slew, offSquare(b) * DEG);
    w.water = Math.max(w.water, b.water - m.had);
    if (gone) { r.blows.push(w); aftermath(r, w); }
  }
  if (b.carried > 0.5) once(r, `carried${r.meeting.at(-1)?.n}`, "Brand", offSquare(b) > 0.35 ? "She's broaching, sir! I can't hold her!" : "She's running with it, sir!", true);
}

/** What the boat's people say of the sea that has just gone. */
function aftermath(r: Run, w: Blow): void {
  const b = r.boat;
  if (r.stage !== "in" && r.stage !== "out") return;
  if (b.water > 900) once(r, "awash", "Brand", "She's half full, sir! She'll not lift to another like that!", true);
  else if (b.water > 350) once(r, "wet", "Brand", "There's a deal of water in her, sir. Bail, there! Use your hats!", true);
  else if (w.heavy && w.broken && w.ran < 0.5 && w.off < 20 && Math.abs(w.toward) < 0.9) once(r, "well", "stroke oar", "Went under us like a lamb, sir.");
  if (b.water > 700 && w.water > 0 && r.hurt.length === 0 && w.heel > 38 && r.rng.chance(0.5, "a man hurt in the boat")) hurt(r, "thrown across the thwarts when she lay down", "Tulley's down, sir! The loom of his oar took him in the ribs!");
}

function theRocks(r: Run): void {
  const b = r.boat;
  for (const k of ROCKS) {
    const d = Maths.hypot(b.x - k.x, b.y - k.y);
    if (d < k.r + 24 && d >= k.r + 8 && r.stage !== "ashore") once(r, `rock${k.x}`, "bowman", `Rocks, sir! ${side(b, k.x, k.y)}`, true);
    if (d > k.r + 2.2) continue;
    // She is thrown off it, and whatever way she had goes into her planks.
    const into = Maths.hypot(b.vx, b.vy), nx = (b.x - k.x) / (d || 1), ny = (b.y - k.y) / (d || 1);
    b.x = k.x + nx * (k.r + 2.5); b.y = k.y + ny * (k.r + 2.5);
    b.vx = nx * 0.7; b.vy = ny * 0.7; b.turning += r.rng.range(-0.3, 0.3);
    if (r.struck.length > 0 && r.t - r.struck.at(-1)!.t < 3) continue;
    r.struck.push({ t: r.t, x: b.x });
    b.water += 220 + 260 * into;
    say(r, "Brand", r.struck.length === 1 ? "She's struck, sir! There's a strake gone forward!" : "She's struck again!", true);
    if (into > 1.2 && r.rng.chance(0.4, "a man hurt on the rock")) hurt(r, "caught between his oar and the rock", "Hobbs has his hand crushed, sir.");
    if (r.struck.length >= 3) { r.finish = "lost on the rocks"; b.over = "filled"; }
  }
}
/** Where a thing lies from her, as a bowman says it. */
export function side(b: Boat, x: number, y: number): string {
  const dx = x - b.x, dy = y - b.y, ahead = -dx * Maths.cos(b.heading) + dy * Maths.sin(b.heading), right = dx * Maths.sin(b.heading) + dy * Maths.cos(b.heading);
  const a = Maths.atan2(right, ahead) * DEG, s = a > 0 ? "starboard" : "larboard";
  return Math.abs(a) < 12 ? "Right ahead!" : Math.abs(a) < 60 ? `On the ${s} bow!` : Math.abs(a) < 120 ? `On the ${s} beam!` : `On the ${s} quarter!`;
}

function thePatrol(r: Run, dt: number): void {
  const b = r.boat, p = r.patrol, l = lantern(r);
  if (r.t >= p.from) once(r, "patrol", "bowman", "There's a lantern on the cliff, sir, to larboard. A man walking.");
  for (const look of p.looks) {
    if (r.t >= look.at) once(r, `stops${look.at}`, "bowman", "He's stopped, sir. He's looking this way.", true);
    if (r.t >= look.at + look.for) once(r, `walks${look.at}`, "bowman", "He's walking on, sir.");
  }
  if (r.t >= p.until) once(r, "gone", "Brand", "He's behind the head, sir. He'll be five minutes gone, by what they told us, and not much more.");
  if (r.t >= p.back - 45 && !r.finish) once(r, "soon", "Brand", "He'll be on his way back by now, sir.");
  if (r.t >= p.back) once(r, "back", "bowman", "The lantern's back, sir! On the cliff!", true);
  if (r.seen === null && l) {
    // He sees the oars and the white water they make; a boat lying still is one dark thing among the rocks. In the surf there is white water everywhere.
    const stare = looking(r) ? 1 : r.t >= p.back ? 0.35 : 0.02, moves = b.stroke === "oars" ? 0.06 : b.stroke === "pull hard" ? 1.6 : 1;
    const near = Math.max(0.35, 1 - Maths.hypot(b.x - l.x, b.y - l.y) / 420), hidden = b.x < r.outer && r.t < p.back ? 0.4 : 1;
    r.noticed = Math.max(0, r.noticed + (stare > 0.3 ? stare * moves * near * hidden * 0.3 : -0.035) * dt);
    if (r.noticed > 0.55) once(r, "stir", "bowman", "He's holding the lantern up, sir!", true);
    if (r.noticed >= 1) {
      r.seen = r.t; r.nextShot = r.t + 1.2;
      say(r, "a voice ashore", "Qui vive? Qui vive là-bas?", true);
    }
  }
  if (r.seen !== null && r.t >= r.nextShot && b.x < 260) {
    r.nextShot = r.t + r.rng.range(9, 16) / (r.t - r.seen > 70 ? 2 : 1);
    const far = l ? Maths.hypot(b.x - l.x, b.y - l.y) : 150;
    r.told.push(`shot${r.t.toFixed(2)}`);
    // A musket in the dark at a hundred yards and more: ESTIMATE.
    if (r.rng.chance(0.05 * Math.max(0.2, 1 - far / 300), "a musket ball finds a man")) hurt(r, "hit by a musket ball", "Pascoe's hit, sir! In the arm!");
    else once(r, "firing", "Brand", "Musketry, sir. He'll bring the rest of them down on us.");
  }
}

const FAR = 110, TALLY = ["That's one, sir.", "Two.", "Three.", "Four.", "Five.", "Six."] as const;
/** While they lie waiting, outside the break or inside of it, Brand counts the big ones as they go by, and says when he can see no other behind. A sea farther off than he can see may still be coming. */
function theCount(r: Run): void {
  const b = r.boat;
  if (r.stage !== "break" && !(r.stage === "out" && b.x < r.outer * 0.75)) { r.count = 0; return; }
  for (const c of r.seas.crests) {
    if (!c.heavy || c.n <= r.counted || c.x > b.x - 6) continue;
    if (c.x < b.x - 30) { r.counted = c.n; continue; }
    r.count = r.counted >= 0 && r.seas.crests.some((o) => o.n === c.n - 1 && !o.heavy) ? 1 : r.count + 1;
    r.counted = c.n;
    const more = r.seas.crests.some((o) => o.heavy && o.x > b.x && o.x < b.x + FAR), words = TALLY[Math.min(5, r.count - 1)]!;
    // One by itself is not a set, and he has told them they come three or more together.
    if (!more && r.count === 1) { say(r, "Brand", "That's one by itself, sir. I'd wait for a set of them."); continue; }
    say(r, "Brand", more ? words : `${words.replace(", sir.", ".")} And I see nothing behind it, sir.`, !more);
  }
}

function theStages(r: Run): void {
  const b = r.boat;
  if (r.stage === "lights" && r.t > 7) {
    // Brand reads the lights for him till he has the way of it.
    const wide = Math.abs(b.y) > 9, s = b.y > 0 ? "starboard" : "larboard";
    if (wide) once(r, `line${s}`, "Brand", `We're to ${s} of the line, sir: they're open. Steer for the lower light till they close.`);
    if (Math.abs(b.y) < 3) once(r, "one", "Brand", "In one, sir. The tide's setting us to starboard: keep her head a little to larboard of them.");
  }
  if (r.stage === "lights" && b.x < r.outer + 42) {
    r.stage = "break";
    say(r, "bowman", "There's the break, sir, forty yards ahead.");
    say(r, "Brand", "They come three, four or five big ones together, sir, and then a smooth. We'd best lie here and count them.");
  }
  if (r.stage === "break" && !r.left && b.x < r.outer + 10 && (b.stroke === "oars" || b.stroke === "back") && !bowToSea(b)) once(r, `down${Math.floor(r.t / 25)}`, "Brand", "They're setting us down into the break, sir. Shall we back her off a little?");
  if (r.stage === "break" && !r.left && b.x > r.outer + 27 && b.vx > -0.4 && r.t > r.patrol.until) once(r, `far${Math.floor(r.t / 40)}`, "Brand", "We're a long way off, sir. We'd use up the half of a smooth before we were in it.");
  if (r.stage === "break" && b.x < r.outer - 2) { r.stage = "in"; once(r, "in", "Brand", bowToSea(b) ? "We're in it, sir. Back her down, and pull up to the big ones." : "We're in it, sir. Keep her stern square to them."); }
  if (r.stage === "in" && b.x > r.outer + 12 && r.grounded === null) r.stage = "break";
  if (r.stage === "out" && r.outer > 40 && b.x > r.outer * 0.42 && r.seas.crests.some((c) => c.heavy && !c.broken && c.x > b.x && c.x < b.x + 110)) once(r, "smooth", "Brand", "There's a set coming, sir. If we lie here inside of it, it spends itself before it comes to us. Then pull, in the smooth.");
  if (r.hailed !== null && !r.helpers && r.t - r.hailed > 4) { r.helpers = true; say(r, "a voice ashore", "Et Saint-Cast! Venez, venez!"); say(r, "the count", "They are ours. They will come into the water to take her."); }
  if ((r.stage === "in" || r.stage === "break") && b.aground && Maths.hypot(b.vx, b.vy) < 1.1) {
    r.stage = "ashore"; r.grounded = r.t; order(b, "oars");
    const hit = Math.max(0, ...r.blows.slice(-1).map((w) => (w.ran > 1 ? w.slew : 0)));
    say(r, "Brand", "She's aground! Out, you two, and hold her!", true);
    if (hit > 50 && r.rng.chance(0.5, "a man under her side as she came in across the sea")) hurt(r, "caught under her side as she drove in across the sea", "She's come down on Hobbs's leg, sir!");
  }
}

function theLanding(r: Run): void {
  if (r.stage !== "ashore") return;
  const b = r.boat, sea = r.seas.crests.find((c) => Math.abs(c.x - (b.x - 3)) < 1.4 && c.height > 0.27), away = offSquare(b);
  if (sea && away > 0.9 && !r.told.includes(`crush${sea.n}`)) {
    r.told.push(`crush${sea.n}`);
    if (sea.height > 0.3 && r.rng.chance(0.35, "a man under her as she lies across the sea")) hurt(r, "caught under the boat while she lay across the sea", "She's rolled on Hobbs, sir! Get her end on!");
  }
  if (r.going) {
    const p = r.passengers.find((o) => o.id === r.going!.id)!;
    if (sea && !p.knocked) {
      p.knocked = true; r.going.takes += 3;
      if (p.id === "abbe") { r.bag = "adrift"; r.adrift = r.t; say(r, "the abbé", "The bag! Monsieur, the bag!", true); } else {
        say(r, "bowman", p.id === "corlay" ? "She's down, sir! No, I have her!" : p.id === "count" ? "The old gentleman's under! I have him, sir!" : "He's down, sir! He's up again, and swearing.", true);
        if (p.id === "count" && sea.heavy && r.rng.chance(0.3, "the count hurt")) { r.hurt.push({ how: "struck by the gunwale as he went down in the surf", t: r.t }); say(r, "bowman", "He's cut his head, sir."); }
      }
    }
    if (r.t - r.going.since >= r.going.takes) {
      p.ashore = true; r.going = null; b.passengers--;
      if (p.id === "abbe" && r.bag === "aboard") r.bag = "ashore";
      if (p.id === "count" && !p.knocked) say(r, "the count", "Dry to the knee, monsieur. I am obliged to you.");
      if (ashoreCount(r) === 4 && r.bag !== "adrift") say(r, "Brand", bowToSea(b) ? "That's all four, sir. Shove off when you like." : "That's all four, sir. Shall we turn her, or back her off?");
      else if (ashoreCount(r) < 4 && r.bag !== "adrift") once(r, `went${p.id}`, "bowman", p.id === "abbe" ? "He's up, sir, bag and all." : "Up the sand, sir.");
    }
  }
  if (r.bag === "adrift") {
    if (r.fetching !== null) {
      if (sea && sea.height > 0.32 && !r.told.includes("fetched")) { r.told.push("fetched"); if (r.rng.chance(0.4, "the man after the bag is hurt")) hurt(r, "thrown down in the surf, going after the bag", "He's been thrown down, sir! He can't stand on it!"); }
      if (r.t - r.fetching > (r.helpers ? 7 : 10)) { r.fetching = null; r.bag = "ashore"; r.soaked = true; say(r, "bowman", "I have it, sir! It's ashore, and wet through."); if (ashoreCount(r) === 4) say(r, "Brand", "Now let us be off, sir."); }
    } else if (r.t - r.adrift > 11) { r.bag = "lost"; say(r, "bowman", "It's gone, sir. I can't see it."); }
  }
}

function theEnd(r: Run): void {
  const b = r.boat;
  if (b.over) {
    if (r.finish !== "lost on the rocks") r.finish = "over";
    say(r, "", r.finish === "over" ? (b.over === "filled" ? "She fills, and goes down under you to the thwarts." : b.over === "end over end" ? "Her bow goes under, and her stern goes over it." : "She goes over.") : "She breaks up on the rocks.", true);
    // In water he can stand in a man comes ashore; beyond that it is the oars and luck. ESTIMATE.
    const deep = Math.min(1, Math.max(0, (depthOff(b.x) - 0.9) / 1.3));
    for (let i = 0; i < 10; i++) if (r.rng.chance(0.02 + 0.17 * deep, "a man drowned")) r.drowned++;
    for (const p of r.passengers) if (!p.ashore) { p.knocked = true; if (r.rng.chance(0.03 + 0.25 * deep, "a passenger drowned")) r.drowned++; else p.ashore = true; }
    if (r.bag !== "ashore") r.bag = deep > 0.1 || r.rng.chance(0.5, "the bag lost") ? "lost" : "ashore";
    r.stage = "done"; return;
  }
  if (r.stage === "out" && b.x > r.outer + 14) { r.finish = "off"; r.stage = "done"; say(r, "Brand", "That's the last of it, sir. We're outside."); return; }
  if (!r.left && b.x > 285) { r.finish = "gave up"; r.stage = "done"; return; }
  if (r.t > 600) { r.finish = r.left ? "off" : "gave up"; r.stage = "done"; }
}

/** Her speed the way she points, in knots, for those who print it. */
export const wayOn = (b: Boat): number => speedAhead(b) / 0.5144;
export const FREEBOARD = CUTTER_BOAT.side;
