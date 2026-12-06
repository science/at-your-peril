import { describe, expect, it } from "vitest";
import { detectContacts, type ContactState } from "../../src/contact/contact.ts";
import { createObject } from "../../src/objects/objects.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "../orders/support.ts";
import { ours } from "../../src/orders/world.ts";

const HULL = { lwl: 41.5, beam: 11.68 };
const buoy = (x: number, y: number) => createObject("can", { id: "2", name: "No. 2", x, y });
const north = (y: number, x = 0) => ({ x, y, heading: 0 });
const fresh = (): ContactState => ({ touching: {} });

describe("collisions between the hull and things in the sea", () => {
  it("head-on: the stem strikes a buoy right ahead", () => {
    const r = detectContacts(fresh(), HULL, north(-25), north(-21), 0.5, [buoy(0, 0)]);
    expect(r.started).toHaveLength(1);
    expect(r.started[0]).toMatchObject({ object: "2", part: "stem", side: null });
    expect(r.started[0]!.speedKn).toBeCloseTo((4 / 0.5) / (1852 / 3600), 1);
  });

  it("glancing: a buoy close alongside scrapes down her starboard side", () => {
    const r = detectContacts(fresh(), HULL, north(-2), north(0), 0.5, [buoy(HULL.beam / 2 + 0.4, 0)]);
    expect(r.started[0]).toMatchObject({ part: "side", side: "starboard" });
  });

  it("a miss by a metre is no contact", () => {
    const r = detectContacts(fresh(), HULL, north(-2), north(0), 0.5, [buoy(HULL.beam / 2 + 0.75 + 1, 0)]);
    expect(r.started).toEqual([]);
  });

  it("a step long enough to carry her right past a buoy still finds it", () => {
    const r = detectContacts(fresh(), HULL, north(-40), north(40), 0.5, [buoy(0, 0)]);
    expect(r.started).toHaveLength(1);
  });

  it("one event when a contact starts and one when it ends", () => {
    const st = fresh();
    const b = [buoy(HULL.beam / 2 + 0.4, 0)];
    expect(detectContacts(st, HULL, north(-2), north(0), 0.5, b).started).toHaveLength(1);
    expect(detectContacts(st, HULL, north(0), north(2), 0.5, b).started).toHaveLength(0); // still alongside
    const later = detectContacts(st, HULL, north(40), north(42), 0.5, b);
    expect(later.ended).toEqual(["2"]);
    expect(st.touching).toEqual({});
  });

  it("in the world: sailing onto a buoy raises the contact, reported by the officer of the watch", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 }); // heading east on a beam reach
    sail(w, 30);
    // 60 m dead ahead along her track over the ground (she makes leeway).
    const cog = (ours(w).tel!.cogDeg * Math.PI) / 180;
    w.objects.push(buoy(ours(w).ship.x + 60 * Math.sin(cog), ours(w).ship.y + 60 * Math.cos(cog)));
    const events = sail(w, 120, (types) => types.includes("ContactStarted"));
    const hit = events.find((e) => e.type === "ContactStarted")!;
    expect(hit).toMatchObject({ significance: 2, data: { object: "2" } });
    expect(["stem", "bow"]).toContain(hit.data!.part); // her track over the ground runs off the centreline by the leeway
    expect(describeEvent(hit, w)).toMatch(/No\. 2/);
    expect(snapshot(w).objects[0]!.touching).toBe(true);
  });
});
