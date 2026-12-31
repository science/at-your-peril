/**
 * The game stuck in a collision, and vessels run down unwarned (tickets.md, T23; the playtest's item 3,
 * docs/review/first-command-playtest.md). At seed 6 the sloop ran down the Deux Frères and every resume came
 * back half a second later with "We've struck the Deux Frères with the starboard bow, sir": a touch that goes on
 * is now told once, and again only for a harder blow or after she has been clear a while, so the game runs on.
 * The officer of the watch cries out before we touch a vessel we overtake slowly (he judged by when the two
 * centres would pass, which for a slow overtake is minutes after the bow meets her stern), and the master's
 * chase steers round a vessel lying in the way.
 */
import { describe, expect, it } from "vitest";
import { possess } from "../../src/orders/boat-officer.ts";
import { FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { interrupts } from "../../src/time/controller.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    all.push(...stepWorld(w));
    if (done(all)) break;
  }
  return all;
}

/**
 * The first command at seed 6, our colours up, the convoy sent far off but for those named, each placed
 * `ahead` cables dead ahead of us (and `out` cables to starboard) on our course, struck and under the
 * sail given: a struck merchant does not run, so she keeps the course and sail she is given.
 */
function scene(place: { id: string; ahead: number; out?: number; sail: string }[]): World {
  const w = createFirstCommand(6);
  showColours(ours(w), "own");
  const named = new Set(place.map((p) => p.id));
  for (const v of w.ships.slice(1)) if (!named.has(v.id)) v.ship.x += 60 * NAUTICAL_MILE;
  const heading = ours(w).ship.heading;
  for (const p of place) {
    const v = ship(w, p.id), at = bodyToWorld(ours(w).ship, p.ahead * CABLE, (p.out ?? 0) * CABLE);
    Object.assign(v.ship, { x: at.x, y: at.y, u: 0, heading });
    cv(w, p.id).state = "struck";
    cv(w, p.id).believes = "enemy";
    showColours(v, "none");
    issueOrder(w, { kind: "make-sail", preset: p.sail }, v);
    issueOrder(w, { kind: "steer", heading: Math.round(heading) }, v);
  }
  return w;
}

const touches = (es: GameEvent[], id: string) => es.filter((e) => e.type === "ContactStarted" && e.data?.object === id);
const stops = (es: GameEvent[]) => es.filter((e) => interrupts(e, 1, "normal"));

describe("a vessel run down and pushed along under our bows", () => {
  it("is told once, and the game runs on under normal auto-pause while she rubs along the side", () => {
    const w = scene([{ id: "deux-freres", ahead: 0.5, sail: "plain sail" }]);
    issueOrder(w, { kind: "steer", heading: Math.round(ours(w).ship.heading) });
    const es = run(w, 200), hits = touches(es, "deux-freres");
    // She is struck again and again as we push her along (ten times or more before T141; the recalibrated sloop, nine).
    expect(hits.length).toBeGreaterThanOrEqual(8);
    // Told once, and again only after she has lain clear of us a while (twenty seconds): a new touch.
    const told = stops(hits);
    expect(told[0]).toBe(hits[0]);
    for (const h of told.slice(1)) {
      const cleared = es.filter((e) => e.type === "ContactEnded" && e.data?.object === "deux-freres" && e.t < h.t).at(-1)!;
      expect(hits.filter((x) => x.t > cleared.t && x.t < h.t)).toHaveLength(0);
      expect(h.t - cleared.t).toBeGreaterThanOrEqual(20);
    }
    expect(told.length).toBeLessThanOrEqual(2);
    expect(describeEvent(hits[0]!, w)).toBe("Officer of the watch: We've run down the Deux Frères, sir, fair on the stem!");
    for (const h of hits.slice(1)) if (!stops([h]).length) expect(describeEvent(h, w)).toBeNull();
  });
});

describe("a vessel we overtake slowly", () => {
  it("is cried out by the officer of the watch well before we touch her", () => {
    const w = scene([{ id: "deux-freres", ahead: 1, sail: "lugs" }]);
    issueOrder(w, { kind: "steer", heading: Math.round(ours(w).ship.heading) });
    const es = run(w, 900, (all) => touches(all, "deux-freres").length > 0);
    const hit = touches(es, "deux-freres")[0];
    expect(hit).toBeDefined();
    const cry = es.find((e) => e.type === "CloseQuarters" && e.data?.object === "deux-freres");
    expect(cry).toBeDefined();
    expect(hit!.t - cry!.t).toBeGreaterThanOrEqual(20);
    expect(describeEvent(cry!, w)).toBe("Officer of the watch: Deux Frères close aboard, ahead, sir! We'll be into her on this course.");
  });
});

describe("a struck prize lying in the way of a chase", () => {
  it("the master steers round her and does not run her down", () => {
    const w = scene([
      { id: "marie-jeanne", ahead: 1.5, sail: "bare poles" },
      { id: "deux-freres", ahead: 6, sail: "reefed lugs" },
    ]);
    issueOrder(w, { kind: "chase", target: "deux-freres", name: "Deux Frères", how: "intercept" });
    const es = run(w, 600);
    expect(touches(es, "marie-jeanne")).toHaveLength(0);
  });
});

describe("our own boat sent to a prize on the far side of the ship", () => {
  it("passes clear round her own ship, and is not run down", () => {
    const w = createFirstCommand(6);
    showColours(ours(w), "own");
    for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
    ours(w).ship.heading = 264; // hove to as she was in seed 2 at 10:15
    issueOrder(w, { kind: "heave-to" });
    w.officers.enabled = false;
    expect(hoistOut(w).ok).toBe(true);
    run(w, 1200, (es) => es.some((e) => e.type === "BoatHoistedOut"));
    // The cutter lies under our lee and sheers off forward; the struck merchant lies two cables off on our other
    // quarter, so that her straight way to her, once clear of the side, runs back across our bows (seed 2, 10:21).
    const lee = Math.sign(ours(w).boatRope!.y) || 1;
    const mj = ship(w, "marie-jeanne"), at = bodyToWorld(ours(w).ship, -2 * CABLE, -lee * 2 * CABLE);
    Object.assign(mj.ship, { x: at.x, y: at.y, u: 0 });
    cv(w, "marie-jeanne").state = "struck";
    cv(w, "marie-jeanne").believes = "enemy";
    showColours(mj, "none");
    issueOrder(w, { kind: "make-sail", preset: "bare poles" }, mj);
    expect(possess(w, "marie-jeanne")).toEqual({ ok: true, how: "away" });
    const es = run(w, 2400, (all) => all.some((e) => e.type === "PrizeTaken"));
    expect(es.some((e) => e.type === "PrizeTaken" && e.data?.vessel === "marie-jeanne")).toBe(true);
    expect(touches(es, FIRST_CUTTER)).toHaveLength(0);
  });
});
