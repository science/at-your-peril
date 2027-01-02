/**
 * A boat left dry on the sand beside the ship, and shot coming (an independent player's nights, 2027-01-01: the cutter's crew sat in her on dry sand from 19:17, and lost one killed and seven wounded there to
 * the field-piece that was laid on the ship). Her people come up out of her of themselves, and stay in the ship till the captain wants the boat or the gun is done (the user: "Stay aboard"); and no boat is sent, towed or hauled over dry sand.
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
  if (w.channel!.night) w.channel!.night.gun = g;
  expect(placeGun(w, g)).toBeTruthy();
}
const underFire = keptGame(() => dry().s, (s) => { const w = s.clock.world; gunIn(w, 1); let said = ""; for (let i = 0; i < 12; i++) said += `\n${say(s, "wait 1")}`; return said; });
/** The flood come under her, or nearly: to so many minutes before there is water to float her. */
function floodTo(w: World, id: string, before: number): void {
  let t = w.t + 3 * 3600; while (depthAt(w, boatVessel(w, id)!.ship, t) < 0.3) t += 60;
  const passed = t - before * 60 - w.t; w.t += passed;
  const b = fieldPiece(w); if (b?.fired !== undefined) { b.fired += passed; for (const g of b.guns) if (g.readyAt !== undefined) g.readyAt += passed; } // it has been firing meanwhile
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
    expect(times(played, /cutter's people (?:have come )?up out of her/)).toBe(1); expect(played).toMatch(/Ashby.*cutter's people.*They'll go down again when you want her, or when that gun's done/); expect(played).not.toMatch(/water under her/);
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
    say(s, "recall the cutter"); waits(s, 3); expect(crewOut(w, CUTTER)).toBe(false); expect(partyOf(me, boatParty(CUTTER))).toBeDefined();
  });
  it("stay in the ship when the boat floats and the gun is firing yet, and nobody says that they are in her", () => {
    const { s } = underFire(), w = s.clock.world; floodTo(w, CUTTER, 2); const said = waits(s, 12);
    expect(onDrySand(w, CUTTER)).toBe(false); expect(crewOut(w, CUTTER)).toBe(true); expect(said).not.toMatch(/people are in (her|them)|cutter's manned/);
    expect(boatNow(w, CUTTER)).toMatch(/alongside to \w+, sir, with nobody in her/); expect(say(s, "status")).toMatch(/cutter lies alongside \w+ \w+, with nobody in her/);
  });
  it("go down when the gun has not fired for a quarter of an hour, and it is told once; and not in a lull shorter than that", () => {
    const { s } = underFire(), w = s.clock.world, b = fieldPiece(w)!, last = b.fired!; expect(last).toBeGreaterThan(w.t - 300);
    b.slackUntil = w.t + 7200; let said = ""; while (w.t < last + 840) said += `\n${say(s, "wait 1")}`;
    expect(crewOut(w, CUTTER)).toBe(true); said += waits(s, 5); expect(crewOut(w, CUTTER)).toBe(false);
    expect(times(said, /That gun's not fired this quarter of an hour, sir, and the cutter's people are in her again/)).toBe(1); expect(waits(s, 5)).not.toMatch(/cutter's people/);
  });
  it("go down as soon as the gun is knocked out", () => {
    const { s } = underFire(), w = s.clock.world; fieldPiece(w)!.silenced = w.t; expect(waits(s, 4)).toMatch(/That gun's done for, sir, and the cutter's people are in her again/); expect(crewOut(w, CUTTER)).toBe(false);
  });
  it("go down at the captain's word, dry as she is or afloat, and stay there", () => {
    for (const [line, floats] of [["man the cutter", false], ["recall the cutter", false], ["man the cutter", true]] as const) {
      const { s } = underFire(), w = s.clock.world; if (floats) { floodTo(w, CUTTER, 0); waits(s, 2); }
      const said = say(s, line); expect(said).toMatch(/go(?:ing)? down into the cutter/); if (!floats) expect(said).toMatch(/dry sand/); else expect(said).not.toMatch(/sand/);
      expect(crewOut(w, CUTTER)).toBe(true); expect(waits(s, 3)).toMatch(/The cutter's people are in her again, sir/); expect(crewOut(w, CUTTER)).toBe(false); waits(s, 8); expect(crewOut(w, CUTTER)).toBe(false);
    }
  });
});

describe("an order for a boat on the dry sand", () => {
  it("to send her away is answered with what stands in the way, and done when she floats", () => {
    const { s } = dry(), w = s.clock.world, said = say(s, "send the jolly boat to the bar with a light");
    expect(said).toMatch(/sand/); expect(said).toMatch(/dry sand till .*She'll go down to the bar then\.$/); expect(said).not.toMatch(/twenty-eight minutes/); waits(s, 5);
    expect(inTow(w, JOLLY)).toBe(true); expect(w.channel!.guide?.stage ?? "alongside").toBe("alongside"); expect(boatNow(w, JOLLY)).toMatch(/water under her/);
    floodTo(w, JOLLY, 1); let then = waits(s, 5); expect(w.channel!.guide?.stage ?? "alongside").toBe("alongside"); // water under her, and the sands nearer the bar dry yet
    for (let i = 0; i < 40 && !/There's water for/.test(then); i++) then += `\n${say(s, "wait 1")}`; expect(then).toMatch(/There's water for the jolly boat, sir\.\n.*The jolly boat, sir, with one of my mates/); expect(w.channel!.guide?.stage).toMatch(/lowering|going/);
  });
  it("to veer her astern, or haul her up from there, likewise", () => {
    const { s } = dry(), w = s.clock.world;
    expect(say(s, "veer the cutter astern")).toMatch(/sand/); expect(say(s, "man the launch")).toMatch(/sand/); waits(s, 3);
    expect(ropeOf(ours(w), CUTTER)).toBeTruthy(); expect(ropeOf(ours(w), LAUNCH)).toBeUndefined();
    floodTo(w, LAUNCH, 1); waits(s, 15); expect(dutyOf(w, CUTTER)).toBe("in-tow"); expect(ropeOf(ours(w), LAUNCH)).toBeTruthy();
  });
  it("to veer her astern wants nobody in her, and her people stay in the ship; to send her away they man her first", () => {
    const { s } = underFire(), w = s.clock.world; expect(say(s, "veer the cutter astern")).toMatch(/sand/);
    floodTo(w, CUTTER, 1); const said = waits(s, 3); expect(inTow(w, CUTTER)).toBe(true); expect(crewOut(w, CUTTER)).toBe(false); expect(said).not.toMatch(/people are in her/);
    const { s: t } = underFire(), x = t.clock.world; floodTo(x, CUTTER, 0); waits(t, 2);
    expect(say(t, "away the cutter")).toMatch(/going down into the cutter/); waits(t, 1); expect(dutyOf(x, CUTTER)).toBeUndefined(); waits(t, 3); expect(dutyOf(x, CUTTER)).toBeDefined();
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

describe("the jolly boat at the bar with her light, and the sands dry between her and the ship", () => {
  const atBar = keptGame(() => sessionOf(threeInTow()), (s) => {
    const w = s.clock.world; w.t = at(18, 5); say(s, "send the jolly boat to the bar with a light");
    for (let i = 0; i < 60 && w.channel!.guide?.stage !== "lying"; i++) say(s, "wait 0.5");
    w.t = at(23, 0); say(s, "wait 2");
  });
  const depthUnder = (w: World) => depthAt(w, boatVessel(w, JOLLY)!.ship);
  it("she is called, and lies where she is with her light till there is water, as the captain is told; then she comes, and never over dry sand", () => {
    const { s } = atBar(), w = s.clock.world, said = say(s, "recall the jolly boat");
    expect(said).toMatch(/dry sand between us till .*lie where she is/); waits(s, 20);
    expect(w.channel!.guide!.stage).toBe("lying"); expect(say(s, "where is the jolly boat?")).toMatch(/at the bar.*showing us her light, till there's water for her to come back\.$/); expect(captainFrame(w).lights?.map((l) => l.id)).toContain(JOLLY);
    w.t = at(25, 15); let all = ""; for (let i = 0; i < 120 && w.channel!.guide!.stage !== "alongside"; i++) { all += `\n${say(s, "wait 1")}`; if (boatVessel(w, JOLLY)) expect(depthUnder(w), `${w.t}`).toBeGreaterThan(0.2); }
    expect(w.channel!.guide!.stage).toBe("alongside"); expect(times(all, /There's water over the sand for the jolly boat, sir, and she's coming back to us/)).toBe(1);
  });
  it("and told to stay at the bar after all, she stays", () => {
    const { s } = atBar(), w = s.clock.world; say(s, "recall the jolly boat"); expect(say(s, "send the jolly boat to the bar with a light")).toMatch(/she's to stay where she is/); w.t = at(27); waits(s, 3); expect(w.channel!.guide!.stage).toBe("lying");
  });
  it("is not sent down while the way to the bar will be dry before she is there", () => {
    const { s } = dry(), w = s.clock.world; w.t = at(21, 5); say(s, "wait 0.5"); expect(onDrySand(w, JOLLY)).toBe(false);
    expect(say(s, "send the jolly boat to the bar with a light")).toMatch(/between us and the bar.*dry sand till/); expect(w.channel!.guide?.stage ?? "alongside").toBe("alongside");
  });
});

describe("the gun opens with boats afloat at the ship's side (the user: \"Nobody sits in an idle boat under fire\")", () => {
  /** At anchor in the pool at about six, the cutter and the launch manned alongside with no orders, and the jolly boat astern. */
  const afloat = keptGame(() => sessionOf(threeInTow()), (s) => { const w = s.clock.world; w.t = at(18, 5); say(s, "man the cutter"); say(s, "man the launch"); waits(s, 4); });
  const up = (w: World) => [CUTTER, JOLLY, LAUNCH].filter((id) => crewOut(w, id));
  it("the people of every idle one come up, told once for them all, and go down again when one is wanted, she alone", () => {
    const { s } = afloat(), w = s.clock.world; expect(onDrySand(w, CUTTER)).toBe(false); gunIn(w, 1); const said = waits(s, 6);
    expect(up(w)).toEqual([CUTTER, LAUNCH]); expect(times(said, /people are up out of them/)).toBe(1);
    expect(said).toMatch(/The launch's and the cutter's people are up out of them, sir, with that gun firing at us\. They'll go down again when you want them, or when that gun's done/);
    say(s, "man the launch"); waits(s, 4); expect(up(w)).toEqual([CUTTER]); waits(s, 5); expect(up(w)).toEqual([CUTTER]);
  });
  it("one that men are getting into keeps her people, and so does one with an errand", () => {
    const { s } = afloat(), w = s.clock.world; gunIn(w, 1); say(s, "put the passengers in the cutter"); say(s, "send the launch for the soldiers"); say(s, "yes"); const said = waits(s, 6);
    expect(up(w)).toEqual([]); expect(said).not.toMatch(/up out of (her|them)/);
  });
  it("one hauled up and manned by the captain's word under fire keeps hers; one come back from her work with nothing more to do does not", () => {
    const { s } = afloat(), w = s.clock.world; gunIn(w, 1); waits(s, 5); say(s, "man the jolly boat"); waits(s, 8); expect(inTow(w, JOLLY)).toBe(false); expect(up(w)).toEqual([CUTTER, LAUNCH]);
    say(s, "send the jolly boat to the bar with a light"); waits(s, 5); expect(w.channel!.guide?.stage).toBe("going"); say(s, "recall the jolly boat");
    for (let i = 0; i < 40 && !crewOut(w, JOLLY); i++) waits(s, 1); expect(crewOut(w, JOLLY)).toBe(true); expect(w.channel!.guide?.stage).toBe("alongside");
  });
});
