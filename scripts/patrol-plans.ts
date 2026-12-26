/**
 * What comes of a captain's plan on the night with the patrol lugger about (docs/design/the-patrol-lugger.md, "Measured"):
 * each plan played over many seeds, giving its orders as a player does and acting only on what is told on deck.
 *
 *   npx tsx scripts/patrol-plans.ts [plan...] [--seeds 1-24] [-v]
 */
import { createSession, execute, type Session } from "../src/cli/session.ts";
import { BERTHS, patrolLevel } from "../src/cli/patrol-level.ts";
import { norm180, norm360 } from "../src/core/angles.ts";
import { runTo } from "../src/time/controller.ts";
import { ours, type GameEvent } from "../src/orders/world.ts";
import { describeEvent } from "../src/present/text.ts";
import { eventSpeaker, SPEAKER_NAMES } from "../src/present/speaker.ts";
import { patrolOf, patrolVessel } from "../src/orders/patrol.ts";
import { nightFacts } from "../src/orders/patrol-counsel.ts";
import { errandBoat } from "../src/orders/landing.ts";

/** What a plan sees each half minute: what was told, and its own notes. */
interface Hand { s: Session; told: GameEvent[]; note: Record<string, number>; say: (line: string) => void }
type Plan = (h: Hand) => void;

const heard = (h: Hand, what: string) => h.told.find((e) => e.type === "NightPatrol" && e.data!.what === what);
const t = (h: Hand) => h.s.clock.world.t;
const boatIn = (h: Hand) => !!errandBoat(h.s.clock.world);
/** The landing itself, the same in every plan: the light answered and the boat sent. */
function land(h: Hand): void {
  if (h.note.shore && !h.note.sent) { h.say("answer with one light"); h.say("land the passengers at the cove"); h.note.sent = t(h); }
}
/** She is somewhere about and coming: said of her, and not yet said to be gone by or out of sight. */
function about(h: Hand): boolean {
  if (heard(h, "sighted") || heard(h, "again") || heard(h, "altered") || heard(h, "passing")) h.note.about = t(h);
  if (heard(h, "by") || heard(h, "drawn-off")) h.note.about = 0;
  return !!h.note.about && t(h) - h.note.about < 2400;
}

/** The boat told by lantern when the lugger is about, and when she has gone. */
function warn(h: Hand): void {
  const is = about(h);
  if (is && boatIn(h) && (!h.note.warned || t(h) - h.note.warned > 1200)) { h.say("show three lights"); h.note.warned = t(h); }
  if (!is && h.note.warned && boatIn(h)) { h.say("show one light"); h.note.warned = 0; }
}

/** How far off the captain takes her to be (nm), her lights in sight: the truth, for the guess told him is of the same size. */
function judged(h: Hand): number {
  const w = h.s.clock.world, me = ours(w).ship, v = patrolVessel(w)!.ship;
  return Math.hypot(v.x - me.x, v.y - me.y) / 1852;
}

/** Back off the cove by the master's care, told again each quarter of an hour, and at an anchor when she is near where she lay or the boat is seen; a light shown for the boat now and then and whenever hers is seen. */
function comesBack(h: Hand): void {
  const w = h.s.clock.world, me = ours(w).ship;
  if (!h.note.back) return;
  if (!h.note.lies && (Math.hypot(me.x - 200, me.y - 1500) < 900 || heard(h, "boat-seen"))) { h.say("come to an anchor"); h.note.lies = t(h); }
  if (!h.note.lies && t(h) - (h.note.asked ?? 0) > 900) { h.say("make for eight cables north of the cove"); h.note.asked = t(h); }
  if (boatIn(h) && (heard(h, "boat-light") || (h.note.lies && !about(h) && t(h) - (h.note.lit ?? 0) > 900))) { h.say("show one light"); h.note.lit = t(h); }
}

/** Which berth a plan is played from: the inner, the outer, or else the middle one. */
const berthOf = (plan: string) => BERTHS[/closer in/.test(plan) ? 2 : /further out/.test(plan) ? 0 : 1]!;
/** Put about by the master for shoaling water, or by anything else short of the berth, he stands off ten minutes and makes for it again. */
function goesOn(h: Hand, name: string): void {
  const o = ours(h.s.clock.world).order;
  if (h.note.there || ours(h.s.clock.world).crew.moored || (o?.spec.kind === "make-for" && o.status === "active")) { h.note.idle = 0; return; }
  h.note.idle ||= t(h);
  if (h.note.bound && t(h) - h.note.idle > 600) { h.say(`make for ${name}`); h.note.idle = 0; }
}
/** To his berth so as to be there as it grows quite dark, and to an anchor; or, leading her off, hove to on it. */
function settlesIn(h: Hand, plan: string): boolean {
  const w = h.s.clock.world, night = nightFacts(w), b = plan === "reads the night" ? BERTHS[night.overcast && !night.onshore ? 2 : 0]! : berthOf(plan);
  if (h.note.lying) return true;
  // To the middle or the inner berth he crosses the lugger's road: he lies off at the outer till she has gone by, or an hour has passed.
  if (b.id !== "outer-berth" && !/straight in/.test(plan) && !h.note.bound) {
    if (!h.note.lurk) { h.say("make for the outer berth"); h.note.lurk = t(h); }
    if (heard(h, "by") || heard(h, "drawn-off")) h.note.gone = t(h);
    if (!h.note.gone && t(h) - h.note.lurk < 3600) return false;
  }
  // Told on his way in that she will pass close, he goes back to seaward till she has gone by.
  if (/gives her the road/.test(plan) && h.note.bound && !h.note.there && h.told.some((e) => e.type === "NightPatrol" && e.data!.what === "passing" && /aboard|close/.test(String(e.data!.band)))) {
    h.say("make for the outer berth");
    h.note.lurk = t(h); h.note.bound = h.note.gone = 0;
    return false;
  }
  if (!h.note.bound) { h.say(`make for ${b.name}`); h.note.bound = t(h); }
  if (h.note.bound && h.told.some((e) => e.type === "OrderCompleted" && e.data!.kind === "make-for")) {
    if (!/leads her off/.test(plan)) h.say("come to an anchor");
    h.note.there = t(h);
  }
  goesOn(h, b.name);
  if (ours(w).crew.moored || (h.note.there && /leads her off/.test(plan))) h.note.lying = t(h);
  return false;
}
/** The coast roused with the passengers aboard: out of sight till near two, and in again to the same berth for the friends' second hour. */
function triesAgain(h: Hand, plan: string): boolean {
  const w = h.s.clock.world, n = w.patrol!, AT = 18 * 3600;
  if (!h.note.again) {
    if (!n.roused || boatIn(h) || w.shoreParties![0]!.where !== "ship") return false;
    h.note.again = t(h);
    if (ours(w).crew.moored) h.say("slip the cable");
    h.say("stand out to sea");
    return true;
  }
  if (!h.note.halted && ours(w).ship.y > 9500) { h.say("heave to"); h.note.halted = t(h); }
  if (!h.note.in && t(h) > AT - 5400) { h.say(`make for ${berthOf(plan).name}`); h.note.in = t(h); }
  if (h.note.in && h.told.some((e) => e.type === "OrderCompleted" && e.data!.kind === "make-for")) h.say("come to an anchor");
  if (h.note.in && h.told.some((e) => e.type === "ShoreLight") && !h.note.sent2) { h.say("answer with one light"); h.say("land the passengers at the cove"); h.note.sent2 = t(h); }
  if (h.note.sent2) warn(h);
  return true;
}

const PLANS: Record<string, Plan> = {
  /** Lies at his anchor, dark, and does nothing whatever he is told. */
  nothing: land,
  /** The same, but run straight in under sail as soon as he has the choice, not waiting to see the lugger go by. */
  "nothing, straight in": land,
  "nothing, closer in, straight in": land,
  /** The same, going back to seaward when he is told on his way in that she will pass close; the boat warned. */
  "warns the boat, gives her the road": (h) => { land(h); warn(h); },
  "warns the boat, closer in, gives her the road": (h) => { land(h); warn(h); },
  /** The same from the inner berth, and from the outer. */
  "nothing, closer in": land,
  "nothing, further out": land,
  /** The same, but tells the boat by lantern when the lugger is about, and when she has gone. */
  "warns the boat": (h) => { land(h); warn(h); },
  "warns the boat, closer in": (h) => { land(h); warn(h); },
  "warns the boat, further out": (h) => { land(h); warn(h); },
  /** Keeps the boat alongside till the lugger has been seen and has gone by, or an hour has passed without her; then as "warns the boat". */
  "waits for her to pass": (h) => {
    if (h.note.shore) h.note.light ??= t(h);
    if (heard(h, "by") || heard(h, "drawn-off")) h.note.clear = t(h);
    if (h.note.light && !h.note.sent && (h.note.clear || t(h) - h.note.light > 3600)) { h.say("answer with one light"); h.say("land the passengers at the cove"); h.note.sent = t(h); }
    if (h.note.sent) warn(h);
  },
  /** Gets out of her way: slips when told she will pass close, stands out to sea, and comes back in half an hour; lights shown to the boat off the cove. */
  "stands off": (h) => {
    land(h);
    const p = heard(h, "passing"), near = heard(h, "altered") || (p && (p.data!.band === "aboard" || p.data!.band === "close")), me = ours(h.s.clock.world).ship;
    if (near && !h.note.off) { h.say("slip the cable"); h.say("set topsails"); h.say("steer north"); h.note.off = t(h); }
    if (h.note.off && !h.note.out && me.y > 4300) { h.say("heave to"); h.note.out = t(h); }
    if (h.note.out && !h.note.back && (!about(h) || t(h) - h.note.off! > 2400)) { h.note.back = t(h); }
    comesBack(h);
  },
  /** Draws her off: slips when the boat has gone and lies a mile and a half out; when the lugger is about shows his lights and leads her to sea, darkens, and comes back round her. */
  "draws her off": (h) => {
    land(h);
    const w = h.s.clock.world, me = ours(w).ship;
    if (h.note.sent && boatIn(h) && !h.note.under && t(h) - h.note.sent > 1200) { h.say("slip the cable"); h.say("set topsails"); h.say("steer north"); h.note.under = t(h); }
    if (h.note.under && !h.note.led && me.y > 3500 && !h.note.waits) { h.say("heave to"); h.note.waits = t(h); }
    if (h.note.under && about(h) && !h.note.led && me.y > 2800) { h.say("show lights"); h.say("set plain sail"); h.say("steer north"); h.note.led = t(h); }
    if (heard(h, "altered") && h.note.led) h.note.bites ??= t(h);
    // Dark again before she can make out our hull: when he judges her within a mile and three quarters.
    if (h.note.led && !h.note.dark && (t(h) - h.note.led > 1800 || (h.note.bites && judged(h) < 1.75))) { h.say("darken ship"); h.say("steer east"); h.note.dark = t(h); }
    if (h.note.dark && !h.note.back && t(h) - h.note.dark > 1200) { h.note.back = t(h); }
    comesBack(h);
  },
  /**
   * A better way of it, and never anchored: the boat put in from the middle berth, where her pull is short; then the ship out to
   * the outer one, hove to. When the lugger is about he shows his lights and stands off on the reach that takes him most to
   * seaward (so that the way home is a reach too), and keeps them showing for the better part of half an hour, or till she is a mile off: she goes to where a light was
   * last seen, so the further from the cove it is put out the better, and she cannot make out a hull beyond six cables. Then
   * dark, square off his track ten minutes, and back to an anchor in the middle berth for the boat.
   */
  "leads her off": (h) => PLANS["leads her off, from and to"]!(h),
  /** The same with the boat put in from the outer berth and looked for there: a longer pull, and no road to cross with sail set. */
  "leads her off, further out": (h) => { h.note.outer = 1; PLANS["leads her off, from and to"]!(h); },
  "leads her off, from and to": (h) => {
    const w = h.s.clock.world, me = ours(w).ship, wind = w.wind.meanDir, arrived = h.told.some((e) => e.type === "OrderCompleted" && e.data!.kind === "make-for");
    land(h);
    if (heard(h, "boat-light") && (!h.note.lit || t(h) - h.note.lit > 600)) { h.say("show one light"); h.note.lit = t(h); }
    if (!h.note.sent || !boatIn(h)) return;
    if (!h.note.out && t(h) - h.note.sent > 1200) { h.say("make for the outer berth"); h.note.out = t(h); }
    const free = !!h.note.out && !h.note.led;
    if (free && about(h) && judged(h) < 3.5 && judged(h) > 1.3 && me.y > 2300) {
      h.note.course = Math.round([90, -90].map((d) => norm360(wind + d)).reduce((x, y) => (Math.cos((y * Math.PI) / 180) > Math.cos((x * Math.PI) / 180) ? y : x)));
      h.say("show lights"); h.say("set plain sail"); h.say(`steer ${h.note.course}`); h.note.led = t(h); h.note.dark = 0;
    }
    if (h.note.led && !h.note.dark && (judged(h) < 1.1 || t(h) - h.note.led > 1500)) {
      const off = [90, -90].map((d) => norm360(h.note.course! + d)).sort((x, y) => Math.abs(norm180(y - wind)) - Math.abs(norm180(x - wind)))[0]!; // square off, down the wind
      h.say("darken ship"); h.say(`steer ${Math.round(off)}`); h.note.dark = t(h);
    }
    if ((h.note.dark && t(h) - h.note.dark > 600 || (free && t(h) - h.note.sent > 3000)) && !h.note.home) { h.say(`make for ${h.note.outer ? "the outer berth" : "the middle berth"}`); h.note.home = t(h); h.note.led ??= t(h); }
    if (h.note.home && arrived) { h.say("come to an anchor"); if (!about(h)) h.say("show one light"); }
  },
  /**
   * Chooses by what he is told: the inner berth on a covered night with the wind off the land, the outer on any other. The boat is warned
   * from the inner only: at the outer the lugger lies between him and the cove, and would see the lantern first.
   */
  "reads the night": (h) => { land(h); if (ours(h.s.clock.world).ship.y < 1500) warn(h); },
  /** Lies dark, warns the boat, and brazens it out when she is challenged. */
  "warns and bluffs": (h) => {
    PLANS["warns the boat"]!(h);
    if (heard(h, "challenge")) h.say("show two lights");
    if (heard(h, "hail")) h.say("hail her in French");
  },
  /** Keeps the boat, and the count with his good French, till she has gone by; brazens it out when she is challenged. */
  "waits and bluffs": (h) => {
    if (heard(h, "satisfied")) h.note.clear = t(h);
    PLANS["waits for her to pass"]!(h);
    if (heard(h, "challenge")) h.say("show two lights");
    if (heard(h, "hail")) h.say("hail her in French");
  },
};

interface Night { seed: number; plan: string; end: string; landed: boolean; home: boolean; seen: boolean; roused: boolean; taken: boolean; overtaken: boolean; nearest: number; hours: number; told: number; decide: number; longest: number; alarm?: string }

function clock(t: number): string { const m = Math.round(t / 60) + 480; return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }

export function playNight(plan: string, seed: number, verbose = false): Night {
  const s = createSession(patrolLevel(seed), { scenario: "landing-patrol", seed, autoPause: "normal" }), w = s.clock.world, from = w.t;
  const h: Hand = { s, told: [], note: {}, say: (line) => { const out = execute(s, line); if (verbose) console.log(`${clock(w.t)} > ${line}\n        ${out.filter(Boolean).join(" | ").slice(0, 300)}`); } };
  let alarm: string | undefined, told = 0, decide = 0, longest = 0, lastTold = w.t, phase = "";
  const day = 23 * 3600;
  while (w.t < day && !w.service!.ended && !w.patrol!.taken) {
    h.told = runTo(s.clock, w.t + 30);
    for (const e of h.told) {
      const line = describeEvent(e, w);
      // How it first went wrong: whose eyes, and whether she was under sail on her way in, or lay at her berth.
      if (e.type === "NightPatrol" && /^(challenge|alarm|shore-alarm)$/.test(String(e.data!.what))) alarm ??= `${e.data!.what === "shore-alarm" ? "watch-house" : e.data!.by === "boat" ? "lugger, the boat" : "lugger"}, ${ours(w).crew.moored ? "at anchor" : h.note.lying ? "under way again" : "going in"}`;
      if (e.type === "NightPatrol") { told++; if (e.data!.stop || e.significance === 3) decide++; }
      if (line && e.significance > 0) { longest = Math.max(longest, e.t - lastTold); lastTold = e.t; if (verbose) console.log(`${clock(e.t)} ${line.startsWith(SPEAKER_NAMES[eventSpeaker(e, w)]) ? "" : `${SPEAKER_NAMES[eventSpeaker(e, w)]}: `}${line}`); }
    }
    if (verbose) {
      const v = w.ships.find((x) => x.id === "patrol")!, c = patrolOf(v)!, b = errandBoat(w), o = b?.officer?.kind === "boat" ? b.officer : null;
      const now = `${c.phase}${o ? ` / boat ${o.landing?.stage ?? o.duty}${o.night?.close ? " close" : ""}${o.night?.waiting ? " waiting" : ""}` : ""}`;
      if (now !== phase) { phase = now; console.log(`${clock(w.t)}   [${now}; lugger ${Math.round(v.ship.x)},${Math.round(v.ship.y)} ${(v.ship.u * 1.944).toFixed(1)} kn; ship ${Math.round(ours(w).ship.x)},${Math.round(ours(w).ship.y)}${b ? `; boat ${Math.round(b.ship.x)},${Math.round(b.ship.y)}` : ""}]`); }
    }
    if (h.told.some((e) => e.type === "ShoreLight")) h.note.shore = t(h);
    const again = plan.endsWith(", again at two"), way = plan.replace(", again at two", "");
    if (!(again && triesAgain(h, way)) && settlesIn(h, way)) PLANS[way]!(h);
    // Roused with the passengers aboard and the boat in: the first hour is lost, and the plans but the last sort end there.
    if (!again && w.patrol!.roused && !errandBoat(w) && w.shoreParties![0]!.where === "ship") break;
  }
  const n = w.patrol!, p = w.shoreParties![0]!, landed = p.where === "ashore";
  const home = !errandBoat(w) && !n.taken;
  const end = n.taken ? "boat taken" : landed && home ? (n.roused ? (n.landed?.overtaken ? "landed, soldiers on them" : "landed, coast roused") : "landed unseen") : landed ? "landed, boat not back" : "not landed";
  return { seed, plan, end, landed, home, seen: n.shipSeen !== undefined, roused: !!n.roused, taken: !!n.taken, overtaken: !!n.landed?.overtaken, nearest: n.nearest ?? Infinity, hours: (w.t - from) / 3600, told, decide, longest: longest / 60, ...(alarm ? { alarm } : {}) };
}

export const PLAN_NAMES = [...Object.keys(PLANS).filter((p) => p !== "leads her off, from and to"), "nothing, closer in, again at two", "warns the boat, again at two", "warns the boat, further out, again at two"];

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), at = args.indexOf("--seeds"), verbose = args.includes("-v");
  const [a, b] = (at >= 0 ? args[at + 1]! : "1-24").split("-").map(Number), named = args.filter((x, i) => !x.startsWith("-") && i !== at + 1);
  for (const plan of named.length ? named : PLAN_NAMES) {
    const nights: Night[] = [];
    for (let seed = a!; seed <= (b ?? a!); seed++) {
      const r = playNight(plan, seed, verbose);
      nights.push(r);
      console.log(`${plan}, seed ${seed}: ${r.end}${r.seen ? "; the ship seen" : ""}; nearest ${Math.round(r.nearest)} m; ${r.hours.toFixed(1)} h; told of her ${r.told} times, ${r.decide} to decide on; longest quiet ${Math.round(r.longest)} min${r.alarm ? `; found by ${r.alarm}` : ""}`);
    }
    const count = new Map<string, number>();
    for (const r of nights) count.set(r.end, (count.get(r.end) ?? 0) + 1);
    const mean = (f: (r: Night) => number) => nights.reduce((x, r) => x + f(r), 0) / nights.length;
    console.log(`== ${plan}, ${nights.length} nights: ${[...count].sort((x, y) => y[1] - x[1]).map(([k, n]) => `${k} ${n}`).join(", ")}; the ship seen ${nights.filter((r) => r.seen).length}; ${mean((r) => r.hours).toFixed(1)} h, ${mean((r) => r.decide).toFixed(1)} moments to decide on, longest quiet ${Math.round(mean((r) => r.longest))} min on the average\n`);
  }
}
