/**
 * The belay manager (docs/design/alongside-by-hand.md, A6; the user's decision 4): one list of what
 * is in hand that the captain could stop, each with a name, and a way to stop each alone.
 */
import { describe, expect, it } from "vitest";
import { belayables, belayThing, type BelayKey } from "../../src/orders/belay.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { underWay } from "../../src/objects/motion.ts";
import { fireAsTheyBear } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { grapple } from "../../src/orders/grapnels.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { isSet } from "../../src/ship/ship.ts";
import { engaged, frigateAtSea, hoyUnderWay, sail } from "./support.ts";

const keys = (w: World) => belayables(w).map((b) => b.key);
const labels = (w: World) => belayables(w).map((b) => b.label);

describe("what can be belayed", () => {
  it("is nothing when no order is in hand", () => {
    expect(belayables(frigateAtSea())).toEqual([]);
  });

  it("a course, named for what it is", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 120 });
    expect(belayables(w)).toEqual([{ key: "course", label: "the course", at: 0 }]);
    issueOrder(w, { kind: "wear" });
    expect(labels(w)).toEqual(["wearing ship"]);
    issueOrder(w, { kind: "tack" });
    expect(labels(w)).toEqual(["the tack"]);
    issueOrder(w, { kind: "heave-to" });
    expect(labels(w)).toEqual(["heaving to"]);
  });

  it("a course and sail work in hand: two things, the last given first", () => {
    const w = frigateAtSea({ preset: "topsails" });
    issueOrder(w, { kind: "steer", heading: 120 });
    sail(w, 10);
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    expect(belayables(w).map((b) => [b.key, b.label])).toEqual([["sail", "the sail"], ["course", "the course"]]);
    // The sail set and reported: it is no longer in hand.
    sail(w, 900, () => ours(w).sailOrder === null);
    expect(ours(w).sailOrder).toBeNull();
    expect(keys(w)).not.toContain("sail");
  });

  it("standing sail orders by what they are: carrying sail, matching her speed", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
    issueOrder(w, { kind: "carry-sail" });
    expect(labels(w)).toEqual(["carrying sail"]);
    hoyUnderWay(w, { x: 300, y: 0, course: 90, kn: 4 });
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    expect(labels(w)).toEqual(["matching the hoy's speed"]);
  });

  it("the master's work under a helm order: a station, laying her aboard, steering her course", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
    hoyUnderWay(w, { x: 300, y: 0, course: 90, kn: 4 });
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "station", at: { bearing: 180, range: 185.2 } });
    expect(labels(w)).toEqual(["the station on the hoy"]);
    issueOrder(w, { kind: "match-course", target: "hoy", name: "the hoy" });
    expect(labels(w)).toEqual(["steering the hoy's course"]);
    issueOrder(w, { kind: "lay-aboard", target: "hoy", name: "the hoy" });
    expect(labels(w)).toEqual(["laying the hoy aboard"]);
  });

  it("the rest of a sequence is a thing of its own", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "wear" }, { kind: "steer", heading: 180 }]);
    expect(belayables(w).map((b) => [b.key, b.label])).toEqual([["course", "wearing ship"], ["sequence", "what was to follow"]]);
  });

  it("the grapnels while they are being thrown and none holds; the guns firing as they bear", () => {
    const t = createTrial("hoy", 1, { par: false });
    const ex = t.exercise!;
    if (ex.kind !== "board") throw new Error("a boarding");
    ex.progress.started = true;
    const me = ours(t), h = me.ship.heading, r = (h * Math.PI) / 180, hoy = t.objects.find((o) => o.kind === "hoy")!;
    const abeam = me.cls.hull.beam / 2 + 3 + 7.5;
    hoy.x = me.ship.x + abeam * Math.cos(r);
    hoy.y = me.ship.y - abeam * Math.sin(r);
    underWay(hoy, h, me.ship.u);
    expect(grapple(t)).toEqual({ ok: true });
    expect(belayables(t).map((b) => [b.key, b.label])).toEqual([["grapnels", "the grapnels"]]);
    t.grapple!.fore = 1; // a line holds: only "cast off" lets her go
    expect(keys(t)).toEqual([]);

    const w = engaged();
    runOut(w, "starboard"); // an order to fire stands only with guns run out (every-order-understood.md, O1)
    expect(fireAsTheyBear(w)).toMatchObject({ ok: true });
    expect(belayables(w).map((b) => [b.key, b.label])).toContainEqual(["firing", "the firing"]);
  });
});

describe("belaying one thing", () => {
  it("the course: the helm order ends and she holds her head; the sail order stands", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 90 });
    issueOrder(w, { kind: "steer", heading: 150 });
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    sail(w, 5);
    belayThing(w, "course");
    expect(ours(w).order).toBeNull();
    expect(ours(w).sailOrder?.spec.kind).toBe("make-sail");
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course" });
    expect(keys(w)).toEqual(["sail"]);
  });

  it("the sail: the work in hand stops and each sail is left as it is; the course stands (the journal's \"take sails in\", belayed)", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 90 });
    issueOrder(w, { kind: "steer", heading: 100 });
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    sail(w, 6); // six seconds, as in the journal: nothing is yet spilled
    belayThing(w, "sail");
    const me = ours(w);
    expect(me.sailOrder).toBeNull();
    expect(me.order?.spec.kind).toBe("steer");
    sail(w, 300);
    for (const id of ["fore-topsail", "main-topsail", "mizzen-topsail"]) expect(me.ship.sails[id]!.stage, id).toBe("set");
    expect(me.crew.sails.plan).toBeNull();
  });

  it("the sail, with canvas already spilled for the clew-up: it is sheeted home again; what is in its gear stays there", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 90 });
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    sail(w, 30); // past the fifteen seconds' spill: the sails are flying, the quickest of them in their gear
    const me = ours(w);
    const before = Object.fromEntries(Object.entries(me.ship.sails).map(([id, s]) => [id, s.stage]));
    expect(Object.values(before)).toContain("flying");
    belayThing(w, "sail");
    sail(w, 300);
    for (const [id, stage] of Object.entries(before)) {
      const now = me.ship.sails[id]!.stage;
      if (stage === "flying" || stage === "set") expect(isSet(me.ship.sails[id]!), id).toBe(true);
      else expect(now, id).toBe(stage);
    }
    expect(me.crew.sails.plan).toBeNull();
  });

  it("matching her speed: the master's station ends and the sails he spilled are filled", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 6 });
    hoyUnderWay(w, { x: 100, y: 0, course: 90, kn: 3 });
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    sail(w, 180);
    expect(Object.values(ours(w).ship.trim).some((g) => g.mode !== "auto")).toBe(true);
    belayThing(w, "sail");
    expect(ours(w).crew.station).toBeNull();
    expect(ours(w).sailOrder).toBeNull();
    expect(Object.values(ours(w).ship.trim).every((g) => g.mode === "auto")).toBe(true);
  });

  it("what was to follow: the manoeuvre goes on, and nothing comes after it", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "wear" }, { kind: "steer", heading: 180 }]);
    belayThing(w, "sequence");
    expect(ours(w).order?.spec.kind).toBe("wear");
    expect(ours(w).queue).toBeNull();
    expect(keys(w)).toEqual(["course"]);
  });

  it("the grapnels: the men leave off, and say nothing more", () => {
    const t = createTrial("hoy", 1, { par: false });
    const ex = t.exercise!;
    if (ex.kind !== "board") throw new Error("a boarding");
    ex.progress.started = true;
    const me = ours(t), h = me.ship.heading, r = (h * Math.PI) / 180, hoy = t.objects.find((o) => o.kind === "hoy")!;
    const abeam = me.cls.hull.beam / 2 + 3 + 7.5;
    hoy.x = me.ship.x + abeam * Math.cos(r);
    hoy.y = me.ship.y - abeam * Math.sin(r);
    underWay(hoy, h, me.ship.u);
    grapple(t);
    belayThing(t, "grapnels");
    expect(t.grapple).toBeNull();
    expect(sail(t, 60).some((e) => e.type.startsWith("Grapnel"))).toBe(false);
  });

  it("a thing not in hand is left alone", () => {
    const w = frigateAtSea();
    for (const key of ["course", "sail", "sequence", "grapnels", "firing"] as BelayKey[]) expect(() => belayThing(w, key)).not.toThrow();
    expect(belayables(w)).toEqual([]);
  });
});
