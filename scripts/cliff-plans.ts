/**
 * What comes of a captain's plan with lanterns on the cliff path (docs/design/the-cliff-path.md, "Measured"): each plan played
 * over many seeds, giving its orders as a player does and acting only on what is told on deck.
 *
 *   npx tsx scripts/cliff-plans.ts [plan...] [--seeds 1-24] [-v] [--lines]
 */
import { createSession, execute, type Session } from "../src/cli/session.ts";
import { cliffLevel } from "../src/cli/cliff-level.ts";
import { runTo } from "../src/time/controller.ts";
import type { GameEvent, World } from "../src/orders/world.ts";
import { describeEvent } from "../src/present/text.ts";

/** What a plan has each half minute: what was told since the last, all of it so far, and its own notes. */
interface Hand { s: Session; w: World; now: GameEvent[]; told: GameEvent[]; note: Record<string, number>; say: (line: string) => void }
type Plan = (h: Hand) => void;
const cliff = (e: GameEvent, ...what: string[]) => e.type === "CliffNight" && what.includes(String(e.data!.what));
const heard = (h: Hand, ...what: string[]) => h.now.find((e) => cliff(e, ...what));

/** The light answered and the boat sent, each time the light is seen. */
function land(h: Hand): void { if (h.now.some((e) => e.type === "ShoreLight") && !h.note.away) { h.say("answer with one light"); h.say("land the passengers at the cove"); h.note.away = 1; } if (h.now.some((e) => e.type === "LandingReported")) h.note.away = 0; }
/** The boat still in, by what is told: sent, and her two flashes not seen. */
const boatIn = (h: Hand) => h.note.away === 1 && !h.note.out;
/** What the watch has said since the lanterns now coming were first seen: whether they look like soldiers (two or more, and quick), and whether they have gone dark. */
function watch(h: Hand): void {
  if (heard(h, "all-out")) h.note.out = 1;
  if (heard(h, "on-sand")) h.note.sand = h.w.t;
  const seen = heard(h, "lantern"); if (seen) { h.note.many = Number(seen.data!.lanterns); h.note.dark = 0; }
  const pace = heard(h, "pace"); if (pace) { h.note.fast = pace.data!.fast ? 1 : 0; h.note.at = h.w.t + Number(pace.data!.mins) * 60; }
  if (heard(h, "gone-out", "overdue")) h.note.dark = 1;
  if (heard(h, "passed", "going-down")) h.note.at = 0;
}
const soldiers = (h: Hand) => (h.note.many ?? 0) > 1 && h.note.fast === 1;
/** By his own sum they are over the beach before the last of the four is off the sand (nine minutes' walk, by eight o'clock). */
const tooLate = (h: Hand) => !!h.note.at && (h.note.sand ? h.note.sand + 12 * 60 : h.w.t + 1200) + 540 > h.note.at;
const callOff = (h: Hand) => { if (boatIn(h) && !h.note.called) { h.say("show one light"); h.note.called = 1; } };

const PLANS: Record<string, Plan> = {
  /** Leaves her to it, whatever is said. */
  leave: land,
  /** Calls her off for any lantern that comes on toward the beach. */
  "call at once": (h) => { land(h); watch(h); if (heard(h, "choices")) callOff(h); },
  /** Calls her off when the lanterns go out. */
  "call when dark": (h) => { land(h); watch(h); if (h.note.dark) callOff(h); },
  /** Draws off two or more lanterns coming quickly, or any that go out. */
  draw: (h) => { land(h); watch(h); if (boatIn(h) && !h.note.drew && (soldiers(h) || h.note.dark)) { h.say("draw them off"); h.note.drew = 1; } },
  /** The jolly boat put off the west point before the cutter goes in, and shown a light for the same. */
  "draw, boat placed": (h) => { land(h); watch(h); if (h.note.away && !h.note.placed) { h.say("send the jolly boat to the west point to wait for a light"); h.note.placed = 1; } if (boatIn(h) && !h.note.drew && (soldiers(h) || h.note.dark)) { h.say("draw them off"); h.note.drew = 1; } },
  /** Works the sum: two or more and quick, or gone dark, and the four not off the sand in time: calls her off if none can be saved by waiting. Else leaves her. */
  judge: (h) => { land(h); watch(h); if ((soldiers(h) || h.note.dark) && tooLate(h)) callOff(h); },
  /** The same sum, and the jolly boat placed: draws them off if two or more should be ashore by now, and otherwise calls her off. */
  "judge, boat placed": (h) => {
    land(h); watch(h);
    if (h.note.away && !h.note.placed) { h.say("send the jolly boat to the west point to wait for a light"); h.note.placed = 1; }
    if (!(soldiers(h) || h.note.dark) || !tooLate(h) || !boatIn(h)) return;
    if (h.note.sand && h.w.t - h.note.sand > 360) { if (!h.note.drew) { h.say("draw them off"); h.note.drew = 1; } } else callOff(h);
  },
  /** Sends her in only when a lantern has gone by, or when an hour has passed with none; then as "judge". */
  "wait, then judge": (h) => {
    watch(h);
    if (h.now.some((e) => cliff(e, "passed"))) h.note.by = 1;
    if (h.now.some((e) => e.type === "ShoreLight")) h.note.light ??= h.w.t;
    if (!h.note.away && h.note.light && (h.note.by || h.w.t - h.note.light > 3600) && !soldiers(h) && !h.note.dark) { h.say("answer with one light"); h.say("land the passengers at the cove"); h.note.away = 1; }
    if ((soldiers(h) || h.note.dark) && tooLate(h)) callOff(h);
  },
};

const args = process.argv.slice(2), at = args.indexOf("--seeds"), [from, to] = (at >= 0 ? args[at + 1]! : "1-12").split("-").map(Number);
const verbose = args.includes("-v"), named = args.filter((a, i) => !a.startsWith("-") && i !== at + 1);
for (const [name, plan] of Object.entries(PLANS)) {
  if (named.length && !named.includes(name)) continue;
  const sum = { nights: 0, all: 0, free: 0, taken: 0, hunted: 0, boat: 0, hurt: 0, roused: 0 };
  for (let seed = from!; seed <= (to ?? from!); seed++) {
    const s = createSession(cliffLevel(seed), { scenario: "cliff-path", seed, autoPause: "off" }), w = s.clock.world, kinds = w.cliff!.parties.map((p) => p.kind).join("+"), end = w.t + 7 * 3600;
    const h: Hand = { s, w, now: [], told: [], note: {}, say: (line) => { const said = execute(s, line).join(" "); if (verbose) console.log(`    > ${line}: ${said.slice(0, 160)}`); } };
    while (w.t < end && !w.service!.ended) {
      h.now = runTo(s.clock, w.t + 30);
      h.told.push(...h.now);
      if (verbose) for (const e of h.now) if (["CliffNight", "LandingReported", "ServiceEnded", "ShoreLight"].includes(e.type)) console.log(`    ${((e.t / 3600 + 8) % 24).toFixed(2)} ${describeEvent(e, w)}`);
      plan(h);
    }
    const letter = h.told.find((e) => cliff(e, "letter"))?.data as { free: string[]; hunted: string[]; taken: string[]; boatTaken: boolean; roused?: string } | undefined;
    const free = letter?.free.length ?? w.cliff!.landed.filter((x) => !x.taken).length;
    sum.nights++; sum.free += free; sum.all += free === 4 ? 1 : 0; sum.taken += letter?.taken.length ?? 0; sum.hunted += letter?.hunted.length ?? 0; sum.boat += w.cliff!.boatTaken ? 1 : 0; sum.hurt += w.cliff!.hurt; sum.roused += w.cliff!.roused ? 1 : 0;
    if (args.includes("--lines")) console.log(`${name} | seed ${seed} | ${kinds} | ${w.service!.ended ?? "not over"} | free ${free} taken ${letter?.taken.length ?? 0} hunted ${letter?.hunted.length ?? 0} boat ${w.cliff!.boatTaken ? "taken" : "home"} roused ${w.cliff!.roused?.by ?? "no"}`);
  }
  console.log(`= ${name}: ${JSON.stringify(sum)}`);
}
