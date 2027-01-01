/**
 * An order that names a boat goes to that boat and no other; "the boats" are those that lie ready for it; and "send all the boats" is an order whole (T305, second part). With the launch brought out
 * and the cutter at her davits, "send the cutter for the soldiers" sent the launch, and "send both boats" the launch and the jolly boat.
 */
import { describe, expect, it } from "vitest";
import type { Session } from "../../src/cli/session.ts";
import { waitsFor } from "../../src/crew/boats.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatVessel, shoreBoat } from "../../src/orders/boats.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { seatedIn } from "../../src/orders/seats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { at, copy, cutter, four, inPool, lightAnswered, say, until } from "../support/pool.ts";

const CUTTER = "first-cutter", LAUNCH = "launch", JOLLY = "jolly-boat";
const menDown = (w: World): void => { Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove"; };
const inTow = (w: World, id: string) => boatOfficerOf(boatVessel(w, id))?.duty === "in-tow";
const f = (w: World) => soldiersOf(w)!.ferried!;
const sent = (w: World) => [f(w).boat, ...(f(w).jolly ? [JOLLY] : []), ...(f(w).launch ? [LAUNCH] : [])].filter(Boolean);
type Pool = { s: Session; w: World };

/** Each state played once, and copied for each order. */
const kept = new Map<string, Pool>();
const state = (name: string, make: () => Pool): Pool => { if (!kept.has(name)) kept.set(name, make()); return copy(kept.get(name)!.w); };
const LAUNCHES: Record<string, (p: Pool) => void> = {
  "on the booms": () => undefined,
  "in the tackles": ({ s }) => { say(s, "hoist out the launch"); say(s, "wait 2"); },
  "alongside": ({ s, w }) => { say(s, "hoist out the launch"); until(s, () => boatInPlace(w) === LAUNCH && !ours(w).boats.work, 14); },
  "in tow": ({ s, w }) => { say(s, "tow the launch"); until(s, () => inTow(w, LAUNCH) && !ours(w).boats.work, 14); },
  "away for the soldiers": ({ s, w }) => { menDown(w); say(s, "send the launch for the soldiers"); until(s, () => f(w).launch?.stage === "in", 14); },
};
const CUTTERS: Record<string, (p: Pool) => void> = {
  "at her davits": () => undefined,
  "alongside": ({ s, w }) => { say(s, "hoist out the cutter"); until(s, () => boatInPlace(w) === CUTTER && !ours(w).boats.work, 14); },
  "in tow": ({ s, w }) => { say(s, "tow the cutter"); until(s, () => inTow(w, CUTTER) && !ours(w).boats.work, 14); },
};
/** The launch in one state and the cutter in another, the four ashore and the men on the beach, or with `aboard` the four in the ship and the light answered. */
const pool = (launch: string, cut = "at her davits", aboard = false): Pool => state(`${launch}, ${cut}, ${aboard}`, () => {
  const p = inPool(at(16, 45));
  LAUNCHES[launch]!(p); CUTTERS[cut]!(p);
  if (aboard) lightAnswered(p.w); else menDown(p.w);
  return p;
});
const STATES = Object.keys(LAUNCHES).flatMap((l) => Object.keys(CUTTERS).filter((c) => !(l === "in the tackles" && c !== "at her davits") && !(l === "alongside" && c === "alongside")).map((c) => [l, c] as const));

describe("the cutter named for the soldiers is the cutter", () => {
  it.each(STATES)("the launch %s, the cutter %s", (launch, cut) => {
    const { s, w } = pool(launch, cut), had = !!f(w).launch, said = say(s, "send the cutter for the soldiers");
    expect(said).toMatch(/in the cutter/); expect(said).not.toMatch(/in the launch/);
    expect(f(w).boat).toBe(CUTTER); expect(!!f(w).launch).toBe(had);
    until(s, () => boatOfficerOf(cutter(w))?.landing?.how === "take-off", 25);
    expect(boatOfficerOf(boatVessel(w, LAUNCH))?.landing).toBeUndefined();
  }, 120_000);

  it.each(STATES.filter(([, c]) => c === "at her davits"))("and so with the jolly boat besides her: the launch %s, the cutter %s", (launch, cut) => {
    for (const line of ["send the cutter and the jolly boat for the soldiers", "send both boats for the soldiers", "send both boats"]) {
      const { s, w } = pool(launch, cut), had = !!f(w).launch, said = say(s, line);
      expect(said, line).toMatch(/cutter/); expect(f(w).boat, line).toBe(CUTTER); expect(!!f(w).jolly, line).toBe(true); expect(!!f(w).launch, line).toBe(had);
    }
  });
});

describe("the cutter named for the four is the cutter, whichever boat was brought out", () => {
  it.each(["in the tackles", "alongside", "in tow"])("the launch %s", (launch) => {
    const land = pool(launch, "at her davits", true);
    expect(say(land.s, "land the passengers in the cutter")).toMatch(/hoist out the cutter/);
    expect(ours(land.w).boats.landAfter).toMatchObject([{ boat: CUTTER, how: "land" }]);
    until(land.s, () => boatOfficerOf(cutter(land.w))?.landing?.how === "land", 25);
    const seats = pool(launch, "at her davits", true);
    expect(say(seats.s, "put the passengers in the cutter")).toMatch(/into the cutter, aye aye/);
    until(seats.s, () => seatedIn(seats.w)?.boat === CUTTER, 25);
    const crew = pool(launch, "at her davits", true);
    expect(say(crew.s, "man the cutter with her crew only")).toMatch(/The cutter out, with her own crew/);
    until(crew.s, () => !!boatInPlace(crew.w, CUTTER), 25);
  }, 120_000);

  it("with no boat named it is the boat brought out, as before", () => {
    for (const [line, how] of [["land the passengers", "land"], ["send the passengers in the boat", "land"]] as const) {
      const { s, w } = pool("alongside", "at her davits", true); expect(shoreBoat(w)).toBe(LAUNCH);
      say(s, line); expect(boatOfficerOf(boatVessel(w, LAUNCH))?.landing?.how, line).toBe(how);
    }
    for (const line of ["send a boat for the soldiers", "fetch the soldiers", "bring off the soldiers", "fetch the rest"]) {
      const { s, w } = pool("alongside"); say(s, line); expect(sent(w), line).toEqual([LAUNCH]);
    }
  });

  it("the four in the launch, and the cutter named for the soldiers: she is brought out on the other side, and the four are left as they are", () => {
    const { s, w } = pool("alongside", "at her davits", true);
    say(s, "put the passengers in the launch"); until(s, () => seatedIn(w)?.boat === LAUNCH && seatedIn(w)!.in === 4, 12);
    const said = say(s, "send the cutter for the soldiers");
    expect(said).toMatch(/The cutter for the soldiers, aye aye, sir/); expect(seatedIn(w)?.boat).toBe(LAUNCH); expect(f(w).launch).toBeUndefined();
    until(s, () => !!boatOfficerOf(cutter(w)), 12); expect(boatInPlace(w, LAUNCH)).toBe(LAUNCH); expect(seatedIn(w)?.boat).toBe(LAUNCH);
  });

  it("the cutter stove, that is said, and no other goes in her place; with none named, one does", () => {
    const { s, w } = pool("on the booms");
    ours(w).boats.boats[CUTTER]!.stage = "stove";
    for (const line of ["send the cutter for the soldiers", "land the passengers in the cutter", "put the passengers in the cutter"]) expect(say(s, line), line).toMatch(/The cutter's stove, sir: she'll not swim again today/);
    expect(sent(w)).toEqual([]);
    expect(say(s, "send a boat for the soldiers")).not.toMatch(/stove/); expect(sent(w)).toEqual([JOLLY]);
  });
});

describe("the boats, with no number said", () => {
  it.each(["send the boats for the soldiers", "send the boats", "send our boats in", "send the boats in for them", "send the boats back in again"])("%s: the launch with them when she is in the water, and left on the booms", (line) => {
    for (const [launch, goes] of [["on the booms", false], ["alongside", true], ["in tow", true], ["away for the soldiers", true]] as const) {
      const { s, w } = pool(launch), said = say(s, line);
      expect(sent(w).sort(), `${line}: ${launch}`).toEqual([CUTTER, JOLLY, ...(goes ? [LAUNCH] : [])]);
      expect(/launch/i.test(said), `${line}: ${launch}: ${said}`).toBe(goes);
    }
  });
  it("not when he has said no to her, nor when she is wanted for the anchor", () => {
    const no = pool("in tow"); f(no.w).launchNo = true; say(no.s, "send the boats for the soldiers"); expect(sent(no.w)).toEqual([CUTTER, JOLLY]);
    const kedge = pool("in tow"); say(kedge.s, "lay out the kedge to the north"); say(kedge.s, "send the boats for the soldiers"); expect(sent(kedge.w)).toEqual([CUTTER, JOLLY]);
  });
  it("both boats, and the two by name, leave her where she is", () => {
    for (const line of ["send both boats for the soldiers", "send both boats", "send the cutter and the jolly boat for the soldiers"]) { const { s, w } = pool("in tow"); say(s, line); expect(sent(w), line).toEqual([CUTTER, JOLLY]); }
  });
  it.each(["hoist out the boats", "ready the boats"])("%s: those he means are named", (line) => {
    const { s, w } = pool("on the booms"), said = say(s, line);
    expect(said).toMatch(/cutter/); expect(said).toMatch(/jolly boat/); expect(said).not.toMatch(/launch/); expect(waitsFor(ours(w).boats, LAUNCH)).toBeUndefined();
    const all = pool("on the booms"); expect(say(all.s, line.replace("the", "all three"))).toMatch(/launch/);
  });
});

describe("all the boats, with nothing after them", () => {
  it.each(["send all the boats", "send all three boats", "send all of our boats", "send every boat"])("%s: for the soldiers when the four are ashore", (line) => {
    for (const launch of ["on the booms", "in tow"]) {
      const { s, w } = pool(launch), as = pool(launch), said = say(s, line);
      expect(said).toBe(say(as.s, "send all the boats for the soldiers")); expect(sent(w)).toEqual([CUTTER, JOLLY, LAUNCH]);
    }
  });
  it.each(["send all the boats", "send all three boats"])("%s: in to the beach while the four are aboard", (line) => {
    const { s } = pool("on the booms", "alongside", true), as = pool("on the booms", "alongside", true), said = say(s, line);
    expect(said).not.toMatch(/don't understand/); expect(said).toBe(say(as.s, "send all the boats in"));
  });
});
