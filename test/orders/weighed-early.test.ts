/**
 * The anchor ordered up in the channel with boats of ours away, where boats lie on both sides of her (berths.md): which of them are not back. One made fast to her, on either side or astern on her painter, is back;
 * one that is away is away, whoever else lies alongside; and all that are away are named.
 */
import { describe, expect, it } from "vitest";
import { say, sessionOf } from "../support/pool.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { castOff, makeFast } from "../../src/orders/berths.ts";
import { manAtSide } from "../../src/orders/boat-at-work.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { weighedEarly } from "../../src/orders/channel.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { CUTTER, JOLLY, LAUNCH, threeInTow } from "../support/three-in-tow.ts";

const start = keptWorld(() => threeInTow());
/** She is brought up to the ship's side and made fast, to starboard or to larboard. */
function alongside(w: World, id: string, hand: 1 | -1): void { boatVessel(w, id)!.officer = null; makeFast(ours(w), { vessel: id, x: 0, y: hand * 5 }); }
/** She is away from the ship, half way in, with her officer about his errand. */
function away(w: World, id: string): void {
  const v = boatVessel(w, id)!; castOff(ours(w), id);
  Object.assign(boatOfficerOf(v)!, { duty: "standing-by" }); delete boatOfficerOf(v)!.towedBy; Object.assign(v.ship, onTheLine(-500, 0));
}
const notBack = (w: World) => weighedEarly(w)?.boats ?? [];

describe("weighed with boats away", () => {
  it("the three astern on their painters, or made fast on both sides, are all back", () => {
    const w = start(); expect(notBack(w)).toEqual([]);
    alongside(w, CUTTER, 1); alongside(w, JOLLY, -1); expect(notBack(w)).toEqual([]);
  });
  it("one away is named, though another lies alongside and a third is in tow", () => {
    const w = start(); alongside(w, CUTTER, 1); away(w, LAUNCH); expect(notBack(w)).toEqual(["launch"]);
  });
  it("all that are away are named", () => {
    const w = start(); alongside(w, JOLLY, -1); away(w, CUTTER); away(w, LAUNCH); expect(notBack(w).sort()).toEqual(["cutter", "launch"]);
  });
  it("a boat at the soldiers' work is back while she is held at the side, and away when she has left it", () => {
    const w = start(); manAtSide(w, true, JOLLY); expect(notBack(w)).toEqual([]);
    const o = boatOfficerOf(boatVessel(w, JOLLY))!; delete o.work!.side; Object.assign(boatVessel(w, JOLLY)!.ship, onTheLine(-500, 0)); expect(notBack(w)).toEqual(["jolly boat"]);
  });
  it("the pilot warns of them both by name", () => {
    const w = start(), s = sessionOf(w); w.officers.silenced = []; ours(w).ship.heading = w.wind.meanDir + w.wind.veer; // head to wind
    alongside(w, JOLLY, -1); away(w, CUTTER); away(w, LAUNCH);
    expect(`${say(s, "weigh anchor")}${w.officers.inquiry?.kind === "turn-first" ? say(s, "no") : ""}`).toMatch(/Pilot: The cutter and the launch are not back yet, Captain.*Better she waits for the boats at anchor/s);
  });
});
