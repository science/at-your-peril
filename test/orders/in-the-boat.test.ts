/** Who is in a boat of ours beside her crew, a man at a time as they get in and out (docs/design/our-boats.md, T288, piece 4), as it is seen from the deck. */
import { describe, expect, it } from "vitest";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { inHer } from "../../src/orders/in-the-boat.ts";
import { FIRST_CUTTER } from "../../src/orders/boats.ts";
import type { World } from "../../src/orders/world.ts";
import type { Session } from "../../src/cli/session.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { at, bothOut, four, inPool, jolly, say, leave } from "../support/pool.ts";

const boatSeen = (w: World, id: string) => captainFrame(w).things.find((t) => t.id === id);
const steps = (s: Session, minutes: number, done: () => boolean, look: () => void) => { for (let i = 0; i < minutes * 12 && !done(); i++) { say(s, "wait 0.0834"); leave(s); look(); } expect(done()).toBe(true); };

describe("who is in a boat beside her crew", () => {
  it("the soldiers get into the jolly boat one after another, are nine on the way off, and go up the side one after another", () => {
    const { s, w } = inPool(at(16, 30));
    Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    say(s, "send the jolly boat for the soldiers");
    const j = () => soldiersOf(w)!.ferried!.jolly, now = () => (jolly(w) ? inHer(w, jolly(w)!).count : 0);
    const filling: number[] = [], emptying: number[] = [], getting = new Set<string>();
    steps(s, 30, () => j()?.stage === "loading", () => expect(now()).toBe(0));
    steps(s, 5, () => j()?.stage === "out", () => { if (j()?.stage === "loading") { filling.push(now()); const g = boatSeen(w, "jolly-boat")?.boat; if (g?.getting) getting.add(`${g.getting} ${g.who}`); } });
    expect(new Set(filling).size).toBeGreaterThan(4); expect(filling).toEqual([...filling].sort((a, b) => a - b)); expect(getting).toEqual(new Set(["in soldiers"]));
    steps(s, 30, () => j()?.stage === "emptying", () => { if (j()?.stage === "out") expect(now()).toBe(9); });
    steps(s, 6, () => soldiersOf(w)!.ferried!.aboard === 9, () => { if (j()?.stage === "emptying") emptying.push(now()); });
    expect(new Set(emptying).size).toBeGreaterThan(4); expect(emptying).toEqual([...emptying].sort((a, b) => b - a));
  }, 120_000);

  it("the passengers sit in the cutter on the way in, and are out of her on the beach", () => {
    const { s, w } = bothOut(at(17, 0));
    const cutter = () => w.ships.find((v) => v.id === FIRST_CUTTER)!, stage = () => boatOfficerOf(cutter())?.landing?.stage;
    say(s, "land the passengers at the cove");
    expect(inHer(w, cutter())).toMatchObject({ count: 0 });
    steps(s, 20, () => stage() === "pulling", () => {});
    expect(inHer(w, cutter())).toMatchObject({ count: 4, who: "passengers" }); expect(boatSeen(w, FIRST_CUTTER)!.boat).toMatchObject({ aboard: 4, who: "passengers" });
    steps(s, 60, () => four(w).where === "ashore", () => {});
    expect(inHer(w, cutter()).who).not.toBe("passengers");
  }, 120_000);

  it("the jolly boat held at the side is seen to lie alongside, with her oars boated", () => {
    const { s, w } = inPool(at(16, 30));
    Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    say(s, "send the jolly boat for the soldiers");
    steps(s, 6, () => !!jolly(w) && !!boatOfficerOf(jolly(w)!)?.work?.side && !boatOfficerOf(jolly(w)!)!.work!.side!.to, () => {});
    expect(boatSeen(w, "jolly-boat")!.alongside).toMatch(/larboard|starboard/);
  }, 60_000);
});
