/**
 * A boat left dry on the sand beside the ship, and shot coming (an independent player's nights, 2027-01-01: the cutter's crew sat in her on dry sand from 19:17, and lost one killed and seven wounded there to
 * the field-piece that was laid on the ship). Her people come up out of her of themselves, and go down again when there is water under her; and no boat is sent, towed or hauled over dry sand.
 */
import { describe, expect, it } from "vitest";
import { depthAt } from "../../src/coast/coast.ts";
import { ropeOf } from "../../src/orders/berths.ts";
import { boatParty, boatVessel, musterBoatCrew, onDrySand } from "../../src/orders/boats.ts";
import { boatsLosses } from "../../src/orders/one-job.ts";
import { crewOut } from "../../src/orders/dry-boat.ts";
import { fieldPiece, placeGun } from "../../src/orders/field-gun.ts";
import { partyOf } from "../../src/orders/parties.ts";
import { menOut, rule } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { boatNow } from "../../src/present/boat-now.ts";
import type { Session } from "../../src/cli/session.ts";
import { keptGame } from "../support/kept.ts";
import { at, say, sessionOf } from "../support/pool.ts";
import { CUTTER, dutyOf, inTow, JOLLY, LAUNCH, threeInTow } from "../support/three-in-tow.ts";

/** The ship on the sand at half past nine, the cutter manned beside her and the others astern on their painters, all dry. */
const dry = keptGame(() => sessionOf(threeInTow()), (s) => { const w = s.clock.world; say(s, "man the cutter"); say(s, "wait 3"); w.t = at(21, 30); say(s, "wait 2"); });
/** The field-piece on the beach, to open in so many minutes. */
function gunIn(w: World, minutes: number): void {
  const g = { found: 0, horseman: 0, team: 0, opens: w.t + minutes * 60, told: 4 };
  w.channel!.night!.gun = g;
  expect(placeGun(w, g)).toBeTruthy();
}
const underFire = keptGame(() => dry().s, (s) => { const w = s.clock.world; gunIn(w, 1); let said = ""; for (let i = 0; i < 12; i++) said += `\n${say(s, "wait 1")}`; return said; });
/** The flood come under her, or nearly: to so many minutes before there is water to float her. */
function floodTo(w: World, id: string, before: number): void {
  let t = w.t + 3 * 3600; while (depthAt(w, boatVessel(w, id)!.ship, t) < 0.3) t += 60;
  w.t = t - before * 60;
}
const waits = (s: Session, n: number): string => { let all = ""; for (let i = 0; i < n; i++) all += `\n${say(s, "wait 1")}`; return all; };
const times = (text: string, what: RegExp): number => (text.match(new RegExp(what.source, "g")) ?? []).length;
/** A ball of the field-piece's through the boat's side amidships. */
const struck = (w: World, id: string) => rule(w, boatVessel(w, id)!, { by: "field-piece", gun: "field-1", target: id, shot: "round", notional: false, speed: 300, from: fieldPiece(w)!, part: "hull", face: "side", side: "starboard", u: 0, z: 0.3, inc: 0 } as never);

describe("the field-piece opens, and the cutter is dry beside the ship with her crew in her", () => {
  it("they are in her till it fires, and out of her after, and the captain is told once", () => {
    const { s } = dry(), w = s.clock.world;
    expect(onDrySand(w, CUTTER)).toBe(true); waits(s, 3); expect(crewOut(w, CUTTER)).toBe(false);
    const { s: t, played } = underFire();
    expect(fieldPiece(t.clock.world)!.opened).toBeDefined(); expect(crewOut(t.clock.world, CUTTER)).toBe(true);
    expect(times(played, /cutter's people (?:have come )?up out of her/)).toBe(1); expect(played).toMatch(/Ashby.*cutter's people.*water under her/);
    expect(played).not.toMatch(/jolly boat's people|launch's people/);
  });
  it("is said and shown to have nobody in her", () => {
    const { s } = underFire(), w = s.clock.world;
    expect(boatNow(w, CUTTER)).toMatch(/on the sand to (larboard|starboard), sir, with nobody in her/); expect(say(s, "status")).toMatch(/cutter is on the sand to \w+, with nobody in her/);
    const seen = captainFrame(w).things.find((x) => x.id === CUTTER)!; expect(seen.alongside).toBeTruthy(); expect(seen.boat!.empty).toBe(true);
    expect(captainFrame(dry().s.clock.world).things.find((x) => x.id === CUTTER)!.boat!.empty).toBeUndefined();
  });
  it("a ball through her hurts nobody, nor one through a boat on her painter; with her crew in her it does", () => {
    const hurt = (w: World, id: string) => { const v = boatVessel(w, id)!, had = v.rulings ? menOut(v) : 0; for (let i = 0; i < 12; i++) struck(w, id); return menOut(v) - had; };
    const manned = dry().s.clock.world; gunIn(manned, 60); expect(hurt(manned, CUTTER)).toBeGreaterThan(0);
    const w = underFire().s.clock.world; expect(hurt(w, CUTTER)).toBe(0); expect(hurt(w, LAUNCH)).toBe(0); expect(boatsLosses(w)).toEqual([]);
  });
  it("at quarters they are at their stations again, and not away in her", () => {
    const { s } = dry(), w = s.clock.world, me = ours(w);
    say(s, "beat to quarters"); waits(s, 8); musterBoatCrew(w, CUTTER, false); expect(partyOf(me, boatParty(CUTTER))).toBeDefined();
    gunIn(w, 1); waits(s, 12); expect(crewOut(w, CUTTER)).toBe(true); expect(partyOf(me, boatParty(CUTTER))).toBeUndefined();
    floodTo(w, CUTTER, 1); waits(s, 6); expect(partyOf(me, boatParty(CUTTER))).toBeDefined();
  });
  it("go down into her again when there is water under her, and it is told once", () => {
    const { s } = underFire(), w = s.clock.world; expect(say(s, "recall the cutter")).toMatch(/with nobody in her\. They'll man her again when there's water under her/); floodTo(w, CUTTER, 2);
    expect(waits(s, 1)).not.toMatch(/her people are in her/); const said = waits(s, 7);
    expect(crewOut(w, CUTTER)).toBe(false); expect(times(said, /water under the cutter/)).toBe(1); expect(boatNow(w, CUTTER)).toMatch(/alongside.*manned/); expect(waits(s, 3)).not.toMatch(/out of her/);
  });
  it("go down into her at the captain's word, dry as she is, and stay there", () => {
    const { s } = underFire(), w = s.clock.world, said = say(s, "man the cutter");
    expect(said).toMatch(/sand/); expect(crewOut(w, CUTTER)).toBe(false); waits(s, 10); expect(crewOut(w, CUTTER)).toBe(false);
  });
});

describe("an order for a boat on the dry sand", () => {
  it("to send her away is answered with what stands in the way, and done when she floats", () => {
    const { s } = dry(), w = s.clock.world, said = say(s, "send the jolly boat to the bar with a light");
    expect(said).toMatch(/sand/); expect(said).toMatch(/dry sand till .*She'll go down to the bar then\.$/); expect(said).not.toMatch(/twenty-eight minutes/); waits(s, 5);
    expect(inTow(w, JOLLY)).toBe(true); expect(w.channel!.guide?.stage ?? "alongside").toBe("alongside"); expect(boatNow(w, JOLLY)).toMatch(/water under her/);
    floodTo(w, JOLLY, 1); const then = waits(s, 4); expect(then).toMatch(/There's water under the jolly boat, sir\.\n.*The jolly boat, sir, with one of my mates/); expect(w.channel!.guide?.stage).toMatch(/lowering|going/);
  });
  it("to veer her astern, or haul her up from there, likewise", () => {
    const { s } = dry(), w = s.clock.world;
    expect(say(s, "veer the cutter astern")).toMatch(/sand/); expect(say(s, "man the launch")).toMatch(/sand/); waits(s, 3);
    expect(ropeOf(ours(w), CUTTER)).toBeTruthy(); expect(ropeOf(ours(w), LAUNCH)).toBeUndefined();
    floodTo(w, LAUNCH, 1); waits(s, 15); expect(dutyOf(w, CUTTER)).toBe("in-tow"); expect(ropeOf(ours(w), LAUNCH)).toBeTruthy();
  });
  it("with her people up out of her, they man her first", () => {
    const { s } = underFire(), w = s.clock.world; expect(say(s, "veer the cutter astern")).toMatch(/sand/);
    floodTo(w, CUTTER, 1); waits(s, 2); expect(inTow(w, CUTTER)).toBe(false); waits(s, 5); expect(inTow(w, CUTTER)).toBe(true);
  });
  it("is belayed like any other, and another takes its place", () => {
    const { s } = dry(), w = s.clock.world; say(s, "send the jolly boat to the bar with a light"); say(s, "belay that");
    expect(ours(w).boats.whenAfloat).toBeUndefined();
    say(s, "send the jolly boat to the bar with a light"); say(s, "man the jolly boat"); expect(ours(w).boats.whenAfloat![JOLLY]!.want).toBe("man");
  });
  it("to hoist her in from the side is done at once, for the davits lift her off the sand", () => {
    const { s } = dry(), w = s.clock.world; expect(say(s, "hoist in the cutter")).toMatch(/aye aye/i); waits(s, 6); expect(boatVessel(w, CUTTER)).toBeFalsy();
  });
});
