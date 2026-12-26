/**
 * What comes of a captain's plan on the night of the false lights (docs/design/the-false-lights.md, "Measured"): each plan
 * played over many seeds, giving its orders as a player types them and acting only on what is told or answered on deck.
 *
 *   npx tsx scripts/false-lights.ts [plan...] [--seeds 1-16] [-v]
 */
import { createSession, execute, type Session } from "../src/cli/session.ts";
import { falseLightsLevel } from "../src/cli/false-lights-level.ts";
import { runTo } from "../src/time/controller.ts";
import { ours, type GameEvent } from "../src/orders/world.ts";
import { describeEvent } from "../src/present/text.ts";
import { eventSpeaker, SPEAKER_NAMES } from "../src/present/speaker.ts";
import { betterPlace, tally, weSee, wouldBelieve } from "../src/orders/night-fleet-watch.ts";
import { flagship, followers, nightShipOf } from "../src/orders/night-fleet.ts";
import { corvette, hunterOf } from "../src/orders/night-hunter.ts";
import { bearingTo, rangeTo } from "../src/core/relative.ts";
import { norm180, norm360 } from "../src/core/angles.ts";

/** What a plan sees each quarter of a minute: what was told, and its own notes. */
interface Hand { s: Session; told: GameEvent[]; note: Record<string, number>; say: (line: string) => void }
type Plan = (h: Hand) => void;

const W = (h: Hand) => h.s.clock.world, N = (h: Hand) => W(h).nightFleet!, now = (h: Hand) => W(h).t;
const heard = (h: Hand, what: string) => h.told.find((e) => e.type === "FleetNight" && e.data!.what === what);
/** The number of guns for a turn that is on the slate. */
const knows = (h: Hand, m: string) => Object.entries(N(h).watch.learned).find(([, x]) => x === m)?.[0];
const lie = (h: Hand) => W(h).wind.meanDir;

function steer(h: Hand, deg: number): void {
  // As near as she lies.
  const off = norm180(deg - lie(h)), d = Math.round(norm360(Math.abs(off) < 72 ? lie(h) + (Math.sign(off) || 1) * 72 : deg));
  if (h.note.steering !== undefined && Math.abs(norm180(d - h.note.steering)) < 8) return;
  h.note.steering = d;
  h.say(`steer ${d}`);
}
const sail = (h: Hand, plan: string) => { const k = plan === "plain sail" ? 2 : 1; if (h.note.sail !== k) { h.note.sail = k; h.say(`set ${plan}`); } };

/** With the fleet, a mile and a half on its weather side, dark. */
function shadow(h: Hand): void {
  const me = ours(W(h)).ship, a = N(h).watch.admiral, d = rangeTo(me, a);
  sail(h, "topsails");
  steer(h, a.course + (d > 5000 ? Math.max(-30, Math.min(30, norm180(bearingTo(me, a) - a.course) / 3)) : 0));
}

/** Toward the place the first lieutenant names when asked who would be taken in; along with them when we are there. */
function toPlace(h: Hand): number {
  const w = W(h), me = ours(w).ship, n = wouldBelieve(w, me).length;
  if (h.note.asked !== undefined && now(h) - h.note.asked < 120) return n;
  h.note.asked = now(h);
  const p = betterPlace(w), a = N(h).watch.admiral;
  sail(h, "plain sail");
  if (p && p.n > n) { const far = p.nm * 1852, lead = far / 3.7; steer(h, bearingTo(me, { x: me.x + far * Math.sin(p.bearing / 57.3) + lead * a.speed * Math.sin(a.course / 57.3), y: me.y + far * Math.cos(p.bearing / 57.3) + lead * a.speed * Math.cos(a.course / 57.3) })); }
  else { sail(h, "topsails"); steer(h, a.course); }
  return n;
}

/** The corvette told of, coming at us: dark, away from her by the quarter that takes us off. True while he runs. */
function runs(h: Hand): boolean {
  const w = W(h), v = corvette(w)!, me = ours(w).ship, t = heard(h, "corvette-toward") ?? heard(h, "engages");
  if (t && Number(t.data!.range ?? 0) <= 1) h.note.flee = now(h);
  if (h.note.flee === undefined || now(h) - h.note.flee > 420) return false;
  if (!h.note.fled || h.note.fled !== h.note.flee) { h.note.fled = h.note.flee; h.say("darken ship"); sail(h, "plain sail"); const b = bearingTo(v.ship, me); steer(h, b + (norm180(b - v.ship.heading) >= 0 ? 50 : -50)); }
  if (heard(h, "hail")) h.say("hail her in French");
  return true;
}

/** The turn that takes them furthest from where their admiral is going, of those on the slate: his last undone, or added to. */
function wrongWay(h: Hand): string | null {
  const last = [...N(h).watch.slate].reverse().find((l) => l.by === "admiral" && N(h).watch.learned[l.guns] !== undefined && N(h).watch.learned[l.guns] !== "hold");
  const lastMeant = last && N(h).watch.learned[last.guns];
  const a = N(h).watch.admiral.course, off = norm180(a - 225);
  const want = off > 20 ? ["starboard", "larboard"] : off < -20 ? ["larboard", "starboard"] : lastMeant === "starboard" ? ["starboard", "larboard"] : ["larboard", "starboard"];
  return want.find((m) => knows(h, m)) ?? (knows(h, "bring-to") ? "bring-to" : null);
}
const ORDER: Record<string, string> = { starboard: "turn to starboard", larboard: "turn to larboard", "bring-to": "bring to", hold: "hold their course" };

function signals(h: Hand, every: number, needs: number, then: (h: Hand) => void): void {
  const n = wouldBelieve(W(h), ours(W(h)).ship).length, m = wrongWay(h);
  if (!m || n < needs || N(h).rockets <= 0 && m !== "hold" || now(h) - (h.note.sent ?? -1e9) < every) return;
  const open = N(h).watch.slate.at(-1);
  if (open && !open.summed) return;
  h.say(`make their signal to ${ORDER[m]}`);
  h.note.sent = now(h);
  then(h);
}
/** Off across their line for five minutes, dark, before anything else. */
function moves(h: Hand): boolean {
  if (h.note.sent === undefined || now(h) - h.note.sent > 330) return false;
  if (h.note.moved !== h.note.sent && now(h) - h.note.sent > 50) {
    h.note.moved = h.note.sent;
    sail(h, "plain sail");
    const v = corvette(W(h))!, me = ours(W(h)).ship, side = norm180(bearingTo(v.ship, me) - N(h).watch.admiral.course) >= 0 ? 1 : -1;
    steer(h, N(h).watch.admiral.course + 60 * side);
  }
  return true;
}

const PLANS: Record<string, Plan> = {
  /** Keeps with them, dark, and makes no signal. */
  "shadows, dark": shadow,
  /** Reads the slate, and then makes signal after signal without shifting his ground, a light showing. */
  "all from one place": (h) => {
    const n = h.note;
    if (!n.lit) { n.lit = 1; h.say("show lights"); }
    if (!wrongWay(h)) { toPlace(h); return; }
    if (n.stays === undefined && (toPlace(h) >= 2 || now(h) > 37_800)) { n.stays = 1; sail(h, "topsails"); }
    if (n.stays) { steer(h, 225); const open = N(h).watch.slate.at(-1); if ((!open || open.summed) && N(h).rockets > 0 && now(h) - (n.sent ?? -1e9) > 200) { h.say(`make their signal to ${ORDER[wrongWay(h)!]}`); n.sent = now(h); } }
    if (heard(h, "hail")) h.say("hail her in French");
  },
  /** Works in between them and their admiral, dark; signals when some would be taken in; is somewhere else before the corvette comes. */
  "signals and moves": (h) => {
    if (runs(h) || moves(h)) return;
    toPlace(h);
    signals(h, 420, 2, () => {});
  },
  /** The same, with a lantern left on a cask where he made it. */
  "leaves a cask": (h) => {
    if (runs(h)) return;
    if (h.note.sent !== undefined && !h.note.cask && now(h) - h.note.sent > 55 && now(h) - h.note.sent < 120) { h.note.cask = 1; if (N(h).casksLeft > 0) h.say("put a cask over with a lantern"); }
    if (moves(h)) return;
    delete h.note.cask;
    toPlace(h);
    signals(h, 420, 2, () => {});
  },
  /** Spends no rocket: lies between them and their admiral and puts one gun more on the tail of each signal of his. */
  "one gun more": (h) => {
    if (runs(h)) return;
    const s = heard(h, "signal");
    if (s && s.data!.call && wouldBelieve(W(h), ours(W(h)).ship).length >= 1) { h.say("fire another gun"); h.note.sent = now(h); return; }
    if (moves(h)) return;
    toPlace(h);
  },
  /** Gives the rearmost a light to follow: "hold your course" first, answered, then the turn, and goes along with them, ahead, and says it again. */
  "leads the rear": (h) => {
    if (runs(h)) return;
    const n = h.note, mine = [...N(h).watch.slate].reverse().find((l) => l.by === "ours" && l.summed);
    if (mine) for (const x of [...mine.saw.starboard, ...mine.saw.larboard]) n[`led:${x}`] = 1;
    const led = followers(W(h)).filter((v) => n[`led:${v.id}`] && weSee(W(h), v));
    if (led.length) {
      // Ahead of those he has turned, on their course.
      const me = ours(W(h)).ship, v = led[0]!, k = rangeTo(me, v.ship), b = norm180(bearingTo(v.ship, me) - v.ship.heading);
      sail(h, Math.abs(b) < 40 && k > 1200 ? "topsails" : "plain sail");
      steer(h, v.ship.heading + (Math.abs(b) > 40 ? (b > 0 ? -25 : 25) : 0));
      if (knows(h, "hold") && now(h) - (n.sent ?? 0) > 600 && k < 2200) { h.say("make their signal to hold their course with lanterns"); n.sent = now(h); }
      if (now(h) - (n.sent ?? 0) > 1500) for (const x of Object.keys(n)) if (x.startsWith("led:")) delete n[x];
      return;
    }
    toPlace(h);
    signals(h, 300, 2, () => {});
  },
};

interface Night { seed: number; plan: string; astray: number; led: number; end: string; nearest: number; sent: number; decide: number; longest: number; hours: number }
function clock(t: number): string { const m = Math.floor(t / 60) + 480; return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }

export function playNight(plan: string, seed: number, verbose = false): Night {
  const s = createSession(falseLightsLevel(seed), { scenario: "false-lights", seed, autoPause: "normal" }), w = s.clock.world, from = w.t;
  const h: Hand = { s, told: [], note: {}, say: (line) => { const out = execute(s, line); if (verbose) console.log(`${clock(w.t)} > ${line}\n        ${out.filter(Boolean).join(" | ").slice(0, 300)}`); } };
  let decide = 0, longest = 0, lastTold = w.t, was = "";
  const n = w.nightFleet!;
  while (!n.ended && w.t < from + 4 * 3600) {
    h.told = runTo(s.clock, w.t + 15);
    for (const e of h.told) {
      const line = describeEvent(e, w);
      if (e.type === "FleetNight" && (e.data!.stop || e.significance === 3)) decide++;
      if (line && e.significance > 0) { longest = Math.max(longest, e.t - lastTold); lastTold = e.t; if (verbose) console.log(`${clock(e.t)} ${SPEAKER_NAMES[eventSpeaker(e, w)]}: ${line}`); }
    }
    if (verbose && Math.floor(w.t) % 120 === 0) {
      const c = corvette(w)!, now = `corvette ${hunterOf(c)!.phase} ${(rangeTo(c.ship, ours(w).ship) / 1852).toFixed(2)} nm; ${followers(w).map((v) => `${v.ship.name[0]}${v.ship.name[1]} ${Math.round(v.ship.heading)} ${(rangeTo(v.ship, flagship(w).ship) / 1852).toFixed(1)}${nightShipOf(v)!.obeyed?.ours ? "*" : ""}${nightShipOf(v)!.doubt ? "?" : ""}${nightShipOf(v)!.follow ? "f" : ""}`).join(", ")}; believe ${wouldBelieve(w, ours(w).ship).length}; admiral ${Math.round(nightShipOf(flagship(w))!.course)}`;
      if (now !== was) { was = now; console.log(`${clock(w.t)}   [${now}]`); }
    }
    if (!n.ended) PLANS[plan]!(h);
  }
  const t = tally(w);
  return { seed, plan, astray: t.astray.length, led: t.astray.filter((a) => a.led).length, end: n.ended?.why ?? "none", nearest: t.nearest ?? Infinity, sent: n.sent, decide, longest: longest / 60, hours: (w.t - from) / 3600 };
}

export const PLAN_NAMES = Object.keys(PLANS);

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), at = args.indexOf("--seeds"), verbose = args.includes("-v");
  const [a, b] = (at >= 0 ? args[at + 1]! : "1-16").split("-").map(Number), named = args.filter((x, i) => !x.startsWith("-") && i !== at + 1);
  for (const plan of named.length ? named : PLAN_NAMES) {
    const nights: Night[] = [];
    for (let seed = a!; seed <= (b ?? a!); seed++) {
      const r = playNight(plan, seed, verbose);
      nights.push(r);
      if (verbose || at >= 0) console.log(`${plan}, seed ${seed}: ${r.end === "taken" ? "TAKEN; " : ""}${r.astray} of 10 out of company; corvette's nearest ${r.nearest === Infinity ? "never hunted" : `${(r.nearest * 10).toFixed(1)} cables`}; ${r.sent} signals; ${r.decide} moments to decide on, longest quiet ${Math.round(r.longest)} min`);
    }
    const mean = (f: (r: Night) => number) => nights.reduce((x, r) => x + f(r), 0) / nights.length, counts = nights.map((r) => r.astray).sort((x, y) => x - y);
    console.log(`== ${plan}, ${nights.length} nights: ${mean((r) => r.astray).toFixed(1)} of 10 out of company (${counts[0]} to ${counts.at(-1)}); taken ${nights.filter((r) => r.end === "taken").length}; the corvette within three cables ${nights.filter((r) => r.nearest < 0.3).length}; ${mean((r) => r.sent).toFixed(1)} signals, ${mean((r) => r.decide).toFixed(1)} moments to decide on, longest quiet ${Math.round(mean((r) => r.longest))} min\n`);
  }
}
