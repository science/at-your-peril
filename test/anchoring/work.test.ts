import { describe, expect, it } from "vitest";
import { FATHOM } from "../../src/ship/ground-tackle.ts";
import { BEND_MEN, CAPSTAN_SHARE, bendCable, tackleOf, veerTo, weigh } from "../../src/orders/anchors.ts";
import { partyMen, partyOf } from "../../src/orders/parties.ts";
import { describeEvent } from "../../src/present/text.ts";
import { rideFor, riding, sloopOnTheAnchorage } from "./support.ts";

const minutesTo = (events: { t: number; type: string }[], type: string, from: number): number => {
  const e = events.find((x) => x.type === type);
  return e ? (e.t - from) / 60 : Infinity;
};

describe("bending the cables (anchoring.md, M6 and A4)", () => {
  it("a bower takes ten men ten minutes, and ends cock-billed and ready to let go; the sheet takes longer", () => {
    const w = sloopOnTheAnchorage();
    const v = w.ships[0]!;
    expect(bendCable(w, v, "best-bower")).toEqual({ ok: true, seconds: 600 });
    expect(bendCable(w, v, "sheet")).toEqual({ ok: true, seconds: 900 });
    expect(partyMen(partyOf(v, "anchor:best-bower"))).toBe(BEND_MEN);
    expect(bendCable(w, v, "best-bower")).toEqual({ ok: false, why: "in hand" });
    let events = rideFor(w, 9);
    expect(tackleOf(v)[0]!.bent).toBe(false);
    events = rideFor(w, 2);
    const bower = tackleOf(v)[0]!;
    expect(bower).toMatchObject({ bent: true, where: "cock-billed" });
    expect(partyOf(v, "anchor:best-bower")).toBeUndefined();
    const said = events.find((e) => e.type === "CableBent");
    expect(describeEvent(said!, w)).toBe("First lieutenant: The best bower's cable is bent and the anchor cock-billed, sir.");
    expect(tackleOf(v).find((a) => a.id === "sheet")!.bent).toBe(false);
    rideFor(w, 5);
    expect(tackleOf(v).find((a) => a.id === "sheet")!.bent).toBe(true);
    expect(bendCable(w, v, "best-bower")).toEqual({ ok: false, why: "already" });
  });
});

describe("veering and weighing (anchoring.md, M6 and A4)", () => {
  it("veering from fifty fathoms to a hundred takes a couple of minutes, and is reported", () => {
    const { w, a } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 10);
    const from = a.out;
    expect(veerTo(w, w.ships[0]!, "best-bower", from + 50 * FATHOM)).toEqual({ ok: true });
    rideFor(w, 0.5);
    expect(a.out).toBeGreaterThan(from + 5);
    expect(a.out).toBeLessThan(from + 50 * FATHOM);
    const t0 = w.t, events = rideFor(w, 4);
    expect(a.out).toBeCloseTo(from + 50 * FATHOM, 3);
    expect(minutesTo(events, "CableVeered", t0)).toBeLessThan(3);
  });

  it("weighing from fifty fathoms in fair weather takes about half an hour, with the capstan's party", () => {
    const { w, v, a } = riding({ windKn: 10, scope: 6 });
    rideFor(w, 15);
    a.out = 50 * FATHOM;
    rideFor(w, 5);
    const t0 = w.t;
    expect(weigh(w, v, "best-bower")).toEqual({ ok: true });
    expect(partyMen(partyOf(v, "anchor:best-bower"))).toBe(Math.round(CAPSTAN_SHARE * v.cls.complement));
    const events = rideFor(w, 45);
    const upAndDown = minutesTo(events, "AnchorUpAndDown", t0), aweigh = minutesTo(events, "AnchorAweigh", t0), catted = minutesTo(events, "AnchorCatted", t0);
    expect(upAndDown).toBeLessThan(aweigh);
    expect(aweigh).toBeLessThan(catted);
    expect(catted).toBeGreaterThan(20);
    expect(catted).toBeLessThan(40);
    expect(a).toMatchObject({ where: "stowed", bent: true, out: 0 });
    expect(partyOf(v, "anchor:best-bower")).toBeUndefined();
    expect(v.ship.pulls?.some((p) => p.from === "cable") ?? false).toBe(false);
  });

  it("against a strain the capstan heaves more slowly: in a strong breeze she weighs later", () => {
    const time = (windKn: number) => {
      const { w, v, a } = riding({ windKn, scope: 6 });
      rideFor(w, 15);
      const t0 = w.t;
      weigh(w, v, "best-bower");
      return minutesTo(rideFor(w, 90), "AnchorAweigh", t0) + 0 * a.out;
    };
    expect(time(22)).toBeGreaterThan(1.2 * time(8));
  });

  it("an anchor not down cannot be weighed or veered", () => {
    const w = sloopOnTheAnchorage();
    const v = w.ships[0]!;
    expect(weigh(w, v, "best-bower")).toEqual({ ok: false, why: "not down" });
    expect(veerTo(w, v, "best-bower", 100)).toEqual({ ok: false, why: "not down" });
  });
});
