/**
 * What comes of a captain's plan at the pickup on a roused coast (docs/design/the-pickup-watched.md, "Measured"): each plan
 * played over many seeds at one alarm, giving its orders as a player does and acting only on what is told on deck.
 *
 *   npx tsx scripts/pickup-plans.ts [plan...] [--attention 0.4] [--seeds 1-12] [-v] [--lines]
 */
import { createSession, execute, type Session } from "../src/cli/session.ts";
import { pickupWatchedLevel } from "../src/cli/pickup-watched-level.ts";
import { levelStep } from "../src/orders/level-orders.ts";
import { runTo } from "../src/time/controller.ts";
import type { GameEvent, World } from "../src/orders/world.ts";
import { describeEvent } from "../src/present/text.ts";

/** What a plan has each half minute: what was told since the last, and its own notes. */
interface Hand { s: Session; w: World; now: GameEvent[]; note: Record<string, number>; say: (line: string) => void }
type Plan = (h: Hand) => void;
const heard = (h: Hand, ...what: string[]) => h.now.find((e) => e.type === "CliffNight" && what.includes(String(e.data!.what)));

/** What he has been told, noted down: whether their light is showing, the boat in, the lanterns coming and when, and whether they are doubtful. */
function watch(h: Hand): void {
  if (h.now.some((e) => e.type === "ShoreLight")) { h.note.light = h.w.t; h.note.first ??= h.w.t; }
  if (h.now.some((e) => e.type === "LandingReported")) { h.note.away = 0; h.note.light = 0; h.note.out = 0; h.note.called = 0; }
  if (heard(h, "all-out")) h.note.out = 1;
  if (heard(h, "passed")) h.note.by = h.w.t;
  const seen = heard(h, "lantern"), pace = heard(h, "pace");
  if (seen) h.note.bad = Number(seen.data!.lanterns) > 1 ? h.w.t : 0;
  if (pace && pace.data!.sure) h.note.bad = h.w.t;
  if (heard(h, "gone-out", "overdue", "going-down")) h.note.bad = h.w.t;
}
/** Their light answered and the boat sent, unless the first lieutenant says that it is too late: then two lights, and tomorrow. */
function send(h: Hand): void {
  if (h.note.away || !h.note.light || h.note.gaveUp) return;
  if (/it's late/.test(levelStep(h.w)?.remind ?? "")) { h.say("show two lights"); h.note.gaveUp = 1; return; }
  h.say("answer with one light"); h.say("take off the passengers"); h.note.away = 1;
}
const callOff = (h: Hand) => { if (h.note.away && !h.note.out && !h.note.called) { h.say("show one light"); h.note.called = 1; } };

const PLANS: Record<string, Plan> = {
  /** Sends her at the first light, and leaves her to it whatever is said. */
  leave: (h) => { watch(h); send(h); },
  /** Sends her at the first light, and calls her off for any lantern coming on toward the beach. */
  "call at once": (h) => { watch(h); send(h); if (heard(h, "choices")) callOff(h); },
  /** Sends her at the first light, and calls her off only for what is not like the round: two lanterns, quick, or put out. */
  "call for soldiers": (h) => { watch(h); send(h); if (h.note.bad === h.w.t) callOff(h); },
  /** Sends her only when a lantern has just gone by the beach, or an hour after the first light; then as "call for soldiers". */
  "after the round": (h) => { watch(h); if ((h.note.by && h.w.t - h.note.by < 600) || (h.note.first && h.w.t - h.note.first > 3600)) send(h); if (h.note.bad === h.w.t) callOff(h); },
  /** Sends her when the moon is down (told on deck, before eleven); then as "call for soldiers". */
  "after the moon": (h) => { watch(h); if (h.now.some((e) => e.type === "MoonSet") || h.w.t > 14.7 * 3600) h.note.dark = 1; if (h.note.dark) send(h); if (h.note.bad === h.w.t) callOff(h); },
  /** The jolly boat put off the west point as the cutter goes, and shown a light for soldiers. */
  "draw, boat placed": (h) => { watch(h); send(h); if (h.note.away && !h.note.placed) { h.say("send the jolly boat to the west point to wait for a light"); h.note.placed = 1; } if (h.note.bad === h.w.t && h.note.away && !h.note.drew) { h.say("draw them off"); h.note.drew = 1; } },
};

const args = process.argv.slice(2), opt = (name: string, or: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1]! : or; };
const [from, to] = opt("--seeds", "1-12").split("-").map(Number), attention = Number(opt("--attention", "0.4")), verbose = args.includes("-v"), named = args.filter((a) => !a.startsWith("-"));
for (const [name, plan] of Object.entries(PLANS)) {
  if (named.length && !named.includes(name)) continue;
  const sum = { nights: 0, all: 0, some: 0, blank: 0, saved: 0, taken: 0, boat: 0, hurt: 0, roused: 0, sent: 0 }, ends: number[] = [];
  for (let seed = from!; seed <= (to ?? from!); seed++) {
    const s = createSession(pickupWatchedLevel(seed, { attention }), { scenario: "pickup-watched", seed, autoPause: "off", pickup: { attention } }), w = s.clock.world, k = w.cliff!.pickup!, end = w.t + 15 * 3600;
    const h: Hand = { s, w, now: [], note: {}, say: (line) => { const said = execute(s, line).join(" "); if (verbose) console.log(`    > ${line}: ${said.slice(0, 160)}`); } };
    while (w.t < end && !w.service!.ended && !(h.note.gaveUp && !h.note.away)) {
      h.now = runTo(s.clock, w.t + 30);
      if (verbose) for (const e of h.now) if (["CliffNight", "LandingReported", "ServiceEnded", "ShoreLight"].includes(e.type)) console.log(`    ${((e.t / 3600 + 8) % 24).toFixed(2)} ${describeEvent(e, w)}`);
      plan(h);
    }
    const lost = w.cliff!.boatTaken ? k.people.inBoat.length : 0, saved = k.people.saved.length, taken = k.people.taken.length + lost;
    sum.nights++; sum.saved += saved; sum.taken += taken; sum.all += saved === 4 ? 1 : 0; sum.some += saved > 0 && saved < 4 ? 1 : 0; sum.blank += saved === 0 && taken === 0 ? 1 : 0;
    sum.boat += w.cliff!.boatTaken ? 1 : 0; sum.hurt += w.cliff!.hurt; sum.roused += w.cliff!.roused ? 1 : 0; sum.sent += k.sent !== undefined ? 1 : 0;
    if (saved === 4) ends.push(w.t);
    if (args.includes("--lines")) console.log(`${attention} ${name} | seed ${seed} | ${k.picket ? "picket" : "-"}${k.sent !== undefined ? " company" : ""} | ${w.service!.ended ?? "not over"} | saved ${saved} taken ${taken}${w.cliff!.boatTaken ? " boat taken" : ""}${w.cliff!.roused ? ` roused by ${w.cliff!.roused.by}` : ""} | first light ${h.note.first ? ((h.note.first / 3600 + 8) % 24).toFixed(1) : "none"} | over ${((w.t / 3600 + 8) % 24).toFixed(1)}`);
  }
  ends.sort((a, b) => a - b);
  console.log(`= ${attention} ${name}: ${JSON.stringify(sum)}, half the full nights over by ${ends.length ? ((ends[Math.floor(ends.length / 2)]! / 3600 + 8) % 24).toFixed(1) : "-"}`);
}
