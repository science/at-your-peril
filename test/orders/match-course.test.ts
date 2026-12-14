/**
 * The order to steer a vessel's course (docs/design/alongside-by-hand.md, A5): a standing helm order
 * of the master's, which runs alongside "match her speed" (a sail order). What it compiles from,
 * what ends it, what the officers say, and that normal auto-pause runs on through his reports.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { underWay } from "../../src/objects/motion.ts";
import { KNOT } from "../../src/core/units.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { belay, issueOrder, issueOrders } from "../../src/orders/orders.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { isRoutine, ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { describeOrder } from "../../src/present/view.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

/** The frigate heading east under topsails, wind north; the hoy 150 m on her starboard beam, steering `course` at 4 knots. */
const at = (course: number) => {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x: 0, y: -150, course, kn: 4 });
  return w;
};
const HER_COURSE: OrderSpec = { kind: "match-course", target: "hoy", name: "the hoy" };
const helm = (w: World) => { const o = ours(w).crew.helm.order; return o.kind === "course" ? o.heading : NaN; };
const hoy = (w: World) => w.objects.find((o) => o.id === "hoy")!;

describe("steer her course: a standing helm order", () => {
  it("replaces the helm order, leaves the sail order be, and brings her head to the hoy's course", () => {
    const w = at(110);
    const sailOrder = issueOrder(w, { kind: "make-sail", preset: "topsails" });
    issueOrder(w, { kind: "steer", heading: 90 });
    const o = issueOrder(w, HER_COURSE);
    expect(ours(w).order).toBe(o);
    expect(ours(w).sailOrder).toBe(sailOrder);
    const events = sail(w, 240);
    expect(Math.abs(norm180(helm(w) - 110))).toBeLessThanOrEqual(2);
    expect(Math.abs(norm180(ours(w).ship.heading - 110))).toBeLessThan(5);
    expect(o.status).toBe("active"); // standing: never "Steady, sir"
    expect(events.some((e) => e.type === "OrderCompleted" && e.data?.kind === "match-course")).toBe(false);
  });

  it("the master names her course once he has it, and again when she alters; neither stops the game", () => {
    const w = at(110);
    issueOrder(w, HER_COURSE);
    const first = sail(w, 240).filter((e) => e.type === "CourseMatched");
    expect(first).toHaveLength(1);
    expect(describeEvent(first[0]!, w)).toMatch(/^Master: Steering the hoy's course, sir: E(SE| by S)\.$/);
    expect(isRoutine(first[0]!)).toBe(true);
    underWay(hoy(w), 150, 4 * KNOT);
    const later = sail(w, 600).filter((e) => e.type === "CourseMatched");
    expect(later).toHaveLength(1);
    expect(describeEvent(later[0]!, w)).toMatch(/^Master: The hoy bears away, sir\. I follow her: S(SE| by E|E by S)\.$/);
    expect(isRoutine(later[0]!)).toBe(true);
    expect(Math.abs(norm180(helm(w) - 150))).toBeLessThanOrEqual(3);
  });

  it("her course closer to the wind than we can lie: he says so, and keeps her full and by", () => {
    const w = at(30);
    issueOrder(w, HER_COURSE);
    const said = sail(w, 300).filter((e) => e.type === "CourseBeyond");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/^Master: The hoy lies closer to the wind than we can, sir\. Full and by: /);
    expect(ours(w).crew.helm.order).toEqual({ kind: "wind", twa: -61.875 }); // by the wind, on the side her course has it
    expect(Math.abs(norm180(ours(w).ship.heading - 62))).toBeLessThan(12); // as the wind stands now
  });

  it("any helm order, a manoeuvre, laying her aboard or a belay ends it", () => {
    for (const spec of [{ kind: "steer", heading: 45 }, { kind: "wear" }, { kind: "heave-to" }, { kind: "lay-aboard", target: "hoy", name: "the hoy" },
      { kind: "keep-station", target: "hoy", name: "the hoy", mode: "close" }] as OrderSpec[]) {
      const w = at(110);
      const o = issueOrder(w, HER_COURSE);
      sail(w, 120);
      issueOrder(w, spec);
      expect(ours(w).crew.herCourse, spec.kind).toBeNull();
      expect(o.status, spec.kind).toBe("belayed");
    }
    const w = at(110);
    issueOrder(w, HER_COURSE);
    sail(w, 120);
    belay(w);
    expect(ours(w).crew.herCourse).toBeNull();
  });

  it("a sail order, and matching her speed, leave it be", () => {
    const w = at(110);
    const o = issueOrder(w, HER_COURSE);
    sail(w, 120);
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    expect(ours(w).crew.herCourse).not.toBeNull();
    expect(ours(w).order).toBe(o);
    expect(ours(w).crew.watch.on.hoy!.est.ready).toBe(true); // the watch's one reckoning of her: he has her speed already
  });

  it("it ends a station the master cons, and leaves his matching of her speed", () => {
    const w = at(110);
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "station", at: { astern: 200 } });
    issueOrder(w, HER_COURSE);
    expect(ours(w).crew.station).toBeNull();
    const w2 = at(110);
    issueOrder(w2, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    issueOrder(w2, HER_COURSE);
    expect(ours(w2).crew.station?.mode).toBe("match");
  });

  it("when she is gone (made fast alongside, or no longer there), the order is done and she holds her head", () => {
    const w = at(110);
    const o = issueOrder(w, HER_COURSE);
    sail(w, 240);
    w.objects.splice(w.objects.indexOf(hoy(w)), 1);
    sail(w, 5);
    expect(o.status).toBe("completed");
    expect(ours(w).order).toBeNull();
    expect(ours(w).crew.herCourse).toBeNull();
    expect(Math.abs(norm180(helm(w) - 110))).toBeLessThanOrEqual(3);
  });

  it("refuses a mark that is no vessel", () => {
    const w = at(110);
    expect(() => issueOrder(w, { kind: "match-course", target: "nothing", name: "nothing" })).toThrow(/no vessel/);
  });
});

describe("the order as the captain gives it", () => {
  it("'match course with the hoy' compiles to the helm order alone", () => {
    const w = at(110);
    expect(compileDirective(w, { intent: { kind: "match-course", target: "hoy" } })).toEqual({ specs: [HER_COURSE] });
  });

  it("'match course and speed with the hoy' compiles to matching her speed and steering her course, issued together", () => {
    const w = at(110);
    const c = compileDirective(w, { intent: { kind: "match-course", target: "hoy", speed: true } });
    expect(c).toEqual({ specs: [{ kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" }, HER_COURSE] });
    if (!("specs" in c)) throw new Error("compiled");
    issueOrders(w, c.specs);
    expect(ours(w).sailOrder?.spec.kind).toBe("keep-station");
    expect(ours(w).order?.spec.kind).toBe("match-course");
    const H = (110 * Math.PI) / 180;
    const aheadOfHer = () => { const dx = ours(w).ship.x - hoy(w).x, dy = ours(w).ship.y - hoy(w).y; return dx * Math.sin(H) + dy * Math.cos(H); };
    sail(w, 300);
    const lay = aheadOfHer();
    // Her course held over ten minutes, by its root mean square. (T50: not her head at one moment, which since the rudder's
    // drag and the helm's dampener was 7 degrees off at the end, in a yaw; over the ten minutes, 2.4 degrees rms, as on
    // the old helm, 2.4.)
    const off: number[] = [];
    for (let i = 0; i < 600; i++) { sail(w, 1); off.push(norm180(ours(w).ship.heading - 110)); }
    expect(Math.sqrt(off.reduce((a, b) => a + b * b, 0) / off.length)).toBeLessThan(3.5);
    // On her course at her speed, with no place on her held (the-con.md, K1): over ten minutes she slides along
    // her side by no more than the watch's figure is out, eight metres a minute.
    expect(Math.abs(aheadOfHer() - lay)).toBeLessThan(80);
  });

  it("a mark that is no vessel, or none in sight, is refused in the officer's words", () => {
    const w = at(110);
    expect(compileDirective(w, { intent: { kind: "match-course", target: "ketch" } })).toEqual({ error: "I see no ketch hereabouts, sir." });
  });

  it("is named as the officers say it back", () => {
    expect(describeOrder(HER_COURSE)).toBe("steer the hoy's course");
  });
});
