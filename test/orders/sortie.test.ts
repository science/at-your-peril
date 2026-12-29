/** Three vessels come out from under a battery to look at a King's ship (src/orders/sortie.ts, docs/design/called-on-deck.md). */
import { describe, expect, test } from "vitest";
import { calledOnDeckLevel } from "../../src/cli/called-on-deck-level.ts";
import { rangeTo } from "../../src/core/relative.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { closingOn } from "../../src/orders/lieutenant.ts";
import { showColours } from "../../src/orders/colours.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { canCut, refugeOf, sailingTime, shipOf, sortieShip } from "../../src/orders/sortie.ts";
import { fireAsTheyBear, setGunTarget } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { sortieOutcome } from "../../src/orders/sortie-watch.ts";
import { meetingReport } from "../../src/present/sortie-words.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";

const WEST = { from: 260, kn: 13 };
function runOn(w: World, seconds: number, until?: (w: World) => boolean): GameEvent[] {
  const out: GameEvent[] = [], end = w.t + seconds;
  while (w.t < end && !until?.(w)) out.push(...stepWorld(w));
  return out;
}
const said = (events: GameEvent[], what: string) => events.filter((e) => e.type === "SeaMeeting" && e.data?.what === what);

describe("how they would sail", () => {
  test("a passage to windward takes longer than the same passage before the wind", () => {
    const w = calledOnDeckLevel(1, WEST), brig = shipOf(w, "sentinelle")!, a = { x: -8000, y: -11000 }, b = { x: -4000, y: -11000 };
    expect(sailingTime(w, brig, b, a)).toBeGreaterThan(1.5 * sailingTime(w, brig, a, b));
  });
  test("a sloop between a vessel and her port can cut her off, and one far astern of her cannot", () => {
    const w = calledOnDeckLevel(1, WEST), brig = shipOf(w, "sentinelle")!, us = ours(w), home = refugeOf(w.sortie!, "binic")!;
    Object.assign(brig.ship, { x: -2000, y: -10800 });
    Object.assign(us.ship, { x: -5000, y: -10800 });
    expect(canCut(w, brig, us, home)).not.toBeNull();
    Object.assign(brig.ship, { x: -9300, y: -11000 });
    Object.assign(us.ship, { x: 2000, y: -10800 });
    expect(canCut(w, brig, us, home)).toBeNull();
  });
});

describe("the three of them", () => {
  test("come out toward her, and our officers differ about it", () => {
    const w = calledOnDeckLevel(1, WEST), brig = shipOf(w, "sentinelle")!, d = rangeTo(brig.ship, ours(w).ship);
    const events = runOn(w, 300);
    expect(rangeTo(brig.ship, ours(w).ship)).toBeLessThan(d - 500);
    const counsel = said(events, "counsel").map((e) => e.data!.who);
    expect(counsel).toEqual(["master", "first-lieutenant"]);
  });
  test("follow her when she makes off, and go home when they have come as far as they dare", () => {
    const w = calledOnDeckLevel(1, WEST);
    w.sortie!.daring = 0.7;
    w.sortie!.leash = 4 * NAUTICAL_MILE;
    issueOrder(w, { kind: "steer", heading: 90 });
    const events = runOn(w, 2 * 3600, (x) => x.sortie!.mood === "home");
    expect(w.sortie!.mood).toBe("home");
    expect(w.sortie!.why).toBe("far");
    expect(said(events, "following")).toHaveLength(1);
    w.sortie!.again = 1; // and they are not to come out again
    runOn(w, 3 * 3600, (x) => x.sortie!.ships.every((s) => s.in));
    expect(w.sortie!.ships.every((s) => s.in)).toBe(true);
  });
  test("under French colours the brig asks for an answer, and a careful captain comes no nearer till he has one", () => {
    const w = calledOnDeckLevel(1, WEST);
    w.sortie!.daring = 0.2;
    showColours(ours(w), "french");
    issueOrder(w, { kind: "heave-to" });
    const events = runOn(w, 1500, (x) => x.convoy!.vessels[0]!.believes === "enemy");
    expect(events.some((e) => e.type === "PrivateSignal")).toBe(true);
    expect(w.convoy!.vessels[0]!.believes).toBe("enemy");
    expect(rangeTo(shipOf(w, "sentinelle")!.ship, ours(w).ship)).toBeGreaterThan(0.7 * NAUTICAL_MILE);
  });
  test("beaten close in with his own shore, a captain runs her on the beach and does not strike", () => {
    const w = calledOnDeckLevel(1, WEST), brig = shipOf(w, "sentinelle")!, x = w.sortie!.ships[0]!;
    w.sortie!.mood = "home";
    Object.assign(brig.ship, { x: -4500, y: -16300, u: 2 });
    Object.assign(ours(w).ship, { x: -4500, y: -15700, u: 3 });
    rulingsOf(brig).dismounted.push("a", "b", "c"); // three of her guns
    const events = runOn(w, 1200, () => x.ashore !== undefined).concat(runOn(w, 30));
    expect(x.ashore).toBeDefined();
    expect(brig.ship.aground).toBeTruthy();
    expect(w.convoy!.vessels[0]!.state).not.toBe("struck");
    expect(said(events, "ashore")).toHaveLength(1);
  });
  test("never take the ground, whatever she does, unless they mean to", () => {
    for (const [seed, heading] of [[1, 90], [2, 60], [3, 120]] as const) {
      const w = calledOnDeckLevel(seed);
      issueOrder(w, { kind: "steer", heading });
      runOn(w, 1500);
      issueOrder(w, { kind: "chase", target: "sentinelle", name: "Sentinelle", how: "pursue" });
      for (let i = 0; i < 90 && !w.convoy!.ended; i++) { runOn(w, 60); for (const s of w.sortie!.ships) if (s.beaching === undefined) expect(shipOf(w, s.id)!.ship.aground, `${s.id} at seed ${seed}, ${w.t}`).toBeFalsy(); }
    }
  });
  test("the day is not over while the pilot has only turned her from the chase for a shoal", () => {
    const w = calledOnDeckLevel(1, WEST), s = w.sortie!, home = refugeOf(s, "roselier")!, me = ours(w);
    s.mood = "home"; s.since = w.t - 9000; s.again = 1;
    for (const x of s.ships) { x.in = true; Object.assign(shipOf(w, x.id)!.ship, { x: home.x, y: home.y, u: 0 }); }
    Object.assign(me.ship, { x: home.x + 1.5 * NAUTICAL_MILE, y: home.y + 500 });
    s.watch.done = w.t - 9000; s.watch.doneTold = true;
    issueOrder(w, { kind: "steer", heading: 90 });
    s.ground = { spec: { kind: "chase", target: "bergeronnette", name: "Bergeronnette", how: "pursue" }, own: me.order!.id, heading: 90, since: w.t };
    runOn(w, 20);
    expect(w.convoy!.ended).toBeNull();
    issueOrder(w, { kind: "steer", heading: 60 }); // the captain has given her another course: he is after nobody
    runOn(w, 20);
    expect(w.convoy!.ended).toBeTruthy();
  });
});

describe("the pilot having turned her from a chase", () => {
  test("the first lieutenant does not ask to close the vessel he has turned her from: a yes ended in a minute, and was asked for again, six times running (scripts/yes-man.ts, 2026-12-28)", () => {
    const w = calledOnDeckLevel(1, WEST), her = shipOf(w, "bergeronnette")!, me = ours(w);
    expect(closingOn(w, "bergeronnette")).toBe(false);
    issueOrder(w, { kind: "steer", heading: 90 });
    w.sortie!.ground = { spec: { kind: "keep-station", target: her.id, name: "Bergeronnette", mode: "close" }, own: me.order!.id, heading: 90, since: w.t };
    expect(closingOn(w, "bergeronnette")).toBe(true);
    expect(closingOn(w, "sentinelle")).toBe(false);
  });
});

describe("our own ship on a rock", () => {
  test("bilged, she is lost, and the day ends with it", () => {
    const w = calledOnDeckLevel(1, WEST);
    runOn(w, 60);
    ours(w).ship.aground = { since: w.t, at: "forward", lacking: 2, borne: 1e6, bottom: "rock", bilged: w.t } as never;
    w.sortie!.watch.wrecked = w.t - 1800;
    runOn(w, 5, (x) => !!x.sortie!.watch.over);
    expect(w.sortie!.watch.over?.how).toBe("wrecked");
    expect(sortieOutcome(w).lost).toBe(true);
    expect(meetingReport(w).join(" ")).toMatch(/on the rock.*nobody will come to it/);
  });
});

describe("one of them run ashore by her own people", () => {
  // T276: "We've done with her", he says; and a minute later, the guns still laid on her from far off, he offered to close her.
  const offered = (ashore: boolean): string[] => {
    const w = calledOnDeckLevel(1, WEST), brig = shipOf(w, "sentinelle")!, us = ours(w), out: string[] = [];
    beatToQuarters(w); runOn(w, CLEAR_FOR_ACTION + 1);
    const at = bodyToWorld(us.ship, 0, 4 * CABLE); Object.assign(brig.ship, { x: at.x, y: at.y, heading: us.ship.heading });
    if (ashore) { sortieShip(w, "sentinelle")!.ashore = w.t; (w.sortie!.watch.ashore ??= []).push("sentinelle"); }
    runOut(w, "starboard"); setGunTarget(w, "sentinelle"); fireAsTheyBear(w);
    runOn(w, 100, () => { const k = w.officers.inquiry?.kind; if (k) out.push(k); return false; });
    return out;
  };
  test("is not to be closed, though the guns are laid on her from beyond their good work", () => { expect(offered(false)).toContain("beyond-good-work"); expect(offered(true)).not.toContain("beyond-good-work"); });
});
