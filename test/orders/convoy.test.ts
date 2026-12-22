/**
 * The scattered convoy of the first command (the-first-command.md; orders/convoy.ts): a first, coded
 * form of what each French master believes of the sloop and does about it, the merchants striking and
 * being taken, and the end of the day. A stand-in for phase 2's convoy, belief and prizes, begun on the
 * user's overnight direction (docs/review/first-command-overnight.md).
 */
import { issueOrder } from "../../src/orders/orders.ts";
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { gunTarget, setGunTarget } from "../../src/orders/firing.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { colours, showColours } from "../../src/orders/colours.ts";
import {
  COLOURS_READ, convoyCount, LOOK_EVERY, parMet, PONDER, ponderOf, SEEN_THROUGH, STANDING_SEEN, STRIKE_RANGE, stepConvoy, TURN_SEEN,
} from "../../src/orders/convoy.ts";
import { knownOf } from "../../src/orders/known.ts";
import { PLAIN_RANGE, SEES_AT } from "../../src/orders/merchant-master.ts";
import { readOurColours } from "./support.ts";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { createFirstCommand, DAY_LENGTH, firstCommandReport, firstCommandVerdict, FRENCH, recordFirstCommand } from "../../src/exercise/first-command.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { describeEvent } from "../../src/present/text.ts";

const vessel = (w: World, id: string): Vessel => w.ships.find((v) => v.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
/** Put a vessel `m` metres from the sloop on bearing `deg`. */
function place(w: World, id: string, deg: number, m: number): void {
  const us = ours(w).ship, v = vessel(w, id).ship, r = (deg * Math.PI) / 180;
  v.x = us.x + Math.sin(r) * m;
  v.y = us.y + Math.cos(r) * m;
}
/** One look of the convoy, now: the events it gives. */
function look(w: World, events: GameEvent[] = []): GameEvent[] {
  w.convoy!.nextLook = w.t;
  return stepConvoy(w, events);
}
const types = (es: GameEvent[]) => es.map((e) => e.type);
/** Sail on, a step at a time, until `done` or `minutes` have passed; the events. */
const until = (w: World, minutes: number, done: () => boolean): GameEvent[] => {
  const out: GameEvent[] = [];
  for (const end = w.t + minutes * 60; w.t < end && !done();) out.push(...stepWorld(w));
  return out;
};
/** Her master's character, set for the test. */
const masterOf = (w: World, id: string, kind: "timid" | "ordinary" | "stubborn") => { cv(w, id).master = { kind, kept: 1 }; };
/** Put a vessel `m` metres off on the sloop's starboard beam, where her starboard guns bear. */
const abeam = (w: World, id: string, m: number) => place(w, id, ours(w).ship.heading + 90, m);
/** Every gun of the sloop run out. */
const runOutAll = (w: World) => { for (const g of Object.values(ensureGuns(ours(w)).state)) { g.stage = "run-out"; g.want = "run-out"; } };
/** A merchant struck to the sloop under our colours: found out abeam within two cables, under our guns run out. */
/** Our boat's report that she has put a prize crew aboard the vessel (boat-officer.ts). */
const boarded = (vessel: string): GameEvent => ({ t: 0, type: "PrizeBoarded", significance: 0, data: { boat: "first-cutter", vessel } });

function struckToUs(w: World, id: string): void {
  showColours(ours(w), "own");
  runOutAll(w);
  abeam(w, id, STRIKE_RANGE - 50);
  readOurColours(w, id);
  look(w);
}

describe("the first command's world", () => {
  it("lays out six French vessels flying French colours: two escorts whose captains wait, and four merchants", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    expect(w.ships.slice(1).map((v) => v.id)).toEqual(FRENCH.map((b) => b.id));
    for (const v of w.ships.slice(1)) {
      expect(v.nation).toBe("french");
      expect(colours(v)).toBe("french");
    }
    const escorts = w.convoy!.vessels.filter((x) => x.role === "escort").map((x) => x.id);
    expect(escorts).toEqual(["vigilante", "furet"]);
    for (const id of escorts) expect(captainOf(vessel(w, id))?.fighting).toBe(false);
    expect(w.convoy!.vessels.every((x) => x.believes === "friend")).toBe(true);
    expect(ours(w).ship.name).toBe("Pelican");
  });

  it("the lugger is sound (T72, the user: pushback 2 dropped for her): her main lug and its topsail can be set", () => {
    const furet = vessel(knowTheFrenchIn(createFirstCommand(1)), "furet");
    expect(furet.ship.sails["main-lug"]!.lost).toBe(false);
    expect(furet.ship.sails["main-lug-topsail"]!.lost).toBe(false);
    expect(furet.ship.sails["fore-lug"]!.lost).toBe(false);
  });
});

describe("what the French believe of the sloop", () => {
  it("British colours made out by her own people (her book: T114): the escort clears for action and her captain fights", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    place(w, "vigilante", 60, NAUTICAL_MILE);
    // Not in the step they go up: when her people have read them.
    expect(look(w).find((e) => e.type === "EscortAlerted")).toBeUndefined();
    expect(cv(w, "vigilante").believes).toBe("friend");
    const out = until(w, 5, () => cv(w, "vigilante").believes === "enemy");
    expect(knownOf(vessel(w, "vigilante"), ours(w).id)!.made!.colours!.nation).toBe("british");
    expect(cv(w, "vigilante").believes).toBe("enemy");
    expect(vessel(w, "vigilante").quarters).toBeTruthy();
    expect(captainOf(vessel(w, "vigilante"))?.fighting).toBe(true);
    expect(out.find((e) => e.type === "EscortAlerted")?.data).toMatchObject({ vessel: "vigilante", why: "colours" });
  });

  it("British colours too far off to be read are not made out, nor streaming edge-on to her (T114)", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    for (const id of ["marie-jeanne", "deux-freres", "sainte-anne", "jeune-adele"]) place(w, id, 270, 5 * NAUTICAL_MILE); // nor their alarm (MM5)
    place(w, "vigilante", 60, 4 * NAUTICAL_MILE);
    place(w, "furet", 22, NAUTICAL_MILE); // dead to leeward: our ensign streams straight at her
    until(w, 3, () => false);
    expect(cv(w, "vigilante").believes).toBe("friend");
    expect(knownOf(vessel(w, "vigilante"), ours(w).id)?.made?.colours).toBeUndefined();
    expect(cv(w, "furet").believes).toBe("friend");
  });

  it("under French colours an escort's officers see through her only within three cables, a merchant's master within his range (T143)", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    masterOf(w, "marie-jeanne", "ordinary"); // a stubborn master is not taken in by her build (merchant-masters.test.ts)
    place(w, "vigilante", 45, SEEN_THROUGH + 50);
    place(w, "marie-jeanne", 10, SEES_AT.ordinary![1] + 50);
    look(w);
    expect(cv(w, "vigilante").believes).toBe("friend");
    expect(cv(w, "marie-jeanne").believes).toBe("friend");
    place(w, "vigilante", 45, SEEN_THROUGH - 50);
    place(w, "marie-jeanne", 10, SEES_AT.ordinary![0] - 50);
    const out = look(w);
    expect(cv(w, "vigilante").believes).toBe("enemy");
    expect(out.find((e) => e.type === "EscortAlerted")?.data?.why).toBe("seen through");
    expect(cv(w, "marie-jeanne").believes).toBe("enemy");
  });

  it("with no colours shown, a stranger is looked at harder: seen through within a mile", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "none");
    place(w, "vigilante", 45, NAUTICAL_MILE - CABLE);
    look(w);
    expect(cv(w, "vigilante").believes).toBe("enemy");
  });

  it("a gun fired is heard: every vessel within five miles knows her an enemy, whatever colours fly", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    const out = stepConvoy(w, [{ t: w.t, type: "ShotsFired", significance: 1, data: {} }]);
    expect(cv(w, "vigilante").believes).toBe("enemy");
    expect(cv(w, "furet").believes).toBe("enemy");
    expect(types(out)).toContain("EscortAlerted");
  });
});

describe("the merchants", () => {
  it("under French colours a merchant nearer the sloop than the gun-brig comes to her, to leeward or to windward, and takes station astern of her; the master remarks on it once", () => {
    const w = knowTheFrenchIn(createFirstCommand(1)); // the wind from the south-south-west
    showColours(ours(w), "french");
    // Off the line our ensign streams along (dead to leeward or windward it is edge-on, and not read: T114).
    place(w, "marie-jeanne", 60, NAUTICAL_MILE); // to leeward of the sloop: she beats up
    place(w, "deux-freres", 160, NAUTICAL_MILE); // to windward: she runs down
    const out = until(w, 15, () => cv(w, "marie-jeanne").state === "closing" && cv(w, "deux-freres").state === "closing");
    expect(cv(w, "marie-jeanne").state).toBe("closing");
    expect(cv(w, "deux-freres").state).toBe("closing");
    expect(vessel(w, "marie-jeanne").order?.spec).toMatchObject({ kind: "keep-station", target: ours(w).id, mode: "station", at: { bearing: 180 } });
    out.push(...until(w, 5, () => false));
    expect(out.filter((e) => e.type === "MerchantsComeToUs")).toHaveLength(1);
    expect(describeEvent(out.find((e) => e.type === "MerchantsComeToUs")!, w)).toMatch(/^Master: Look at 'em come about, sir, like ducklings to the old duck/);
  });

  it("with no colours shown, or once the French colours come down, a merchant makes for the gun-brig instead", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "none");
    place(w, "marie-jeanne", 60, 1.5 * NAUTICAL_MILE); // beyond the mile at which a stranger with no colours is seen through
    look(w);
    expect(cv(w, "marie-jeanne").state).toBe("gathering");
    showColours(ours(w), "french");
    until(w, 15, () => cv(w, "marie-jeanne").state === "closing");
    expect(cv(w, "marie-jeanne").state).toBe("closing");
    showColours(ours(w), "none");
    until(w, 5, () => cv(w, "marie-jeanne").state !== "closing");
    expect(cv(w, "marie-jeanne").state).toBe("gathering");
    expect(vessel(w, "marie-jeanne").order?.spec).toMatchObject({ kind: "keep-station", target: "vigilante" });
  });

  it("coming to us as a friend, she holds her course and way once we keep station on her close by: two masters do not steer by each other (T177)", () => {
    // Found in the ruse at seed 1: she kept station a cable astern of us and our master on her beam, and the two went
    // round each other, slower and slower, for half an hour.
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    place(w, "marie-jeanne", 90, 5 * CABLE);
    until(w, 15, () => cv(w, "marie-jeanne").state === "closing");
    const mj = vessel(w, "marie-jeanne");
    expect(mj.crew.station?.vessel).toBe(ours(w).id); // at a distance she makes for us, as MM3 has it
    issueOrder(w, { kind: "keep-station", target: "marie-jeanne", name: "the Marie-Jeanne", mode: "station", at: { bearing: -90, range: CABLE } });
    place(w, "marie-jeanne", 90, 1.5 * CABLE);
    look(w);
    expect(cv(w, "marie-jeanne").state).toBe("closing");
    expect(mj.crew.station).toBeNull();
    expect(mj.order?.spec.kind).toBe("steer");
    // We draw off from her: she makes for her station on us again.
    place(w, "marie-jeanne", 90, 5 * CABLE);
    look(w);
    expect(mj.crew.station?.vessel).toBe(ours(w).id);
  });

  it("holding her course for us close-hauled, she sails a point freer than the sloop can lie, on her own tack: she would keep our company (T177)", () => {
    // A lugger points higher than a brig: holding on as near the wind as she lay, she left the sloop three cables to
    // leeward within the hour (the ruse at seeds 1 and 2).
    for (const side of [1, -1]) {
      const w = knowTheFrenchIn(createFirstCommand(1));
      showColours(ours(w), "french");
      place(w, "marie-jeanne", 90, 5 * CABLE);
      until(w, 15, () => cv(w, "marie-jeanne").state === "closing");
      issueOrder(w, { kind: "keep-station", target: "marie-jeanne", name: "the Marie-Jeanne", mode: "station", at: { bearing: -90, range: CABLE } });
      place(w, "marie-jeanne", 90, 1.5 * CABLE);
      const mj = vessel(w, "marie-jeanne"), wind = w.wind.meanDir + w.wind.veer;
      mj.ship.heading = norm360(wind + side * 52);
      look(w);
      const spec = mj.order?.spec;
      expect(spec?.kind).toBe("steer");
      const off = norm180((spec as { heading: number }).heading - (w.wind.meanDir + w.wind.veer)) * side;
      expect(off).toBeGreaterThan(ours(w).crew.weatherliness.closeHauledTwa + 10);
      expect(off).toBeLessThan(ours(w).crew.weatherliness.closeHauledTwa + 13);
    }
  });

  it("a merchant nearer the gun-brig than the sloop goes on to the brig, French colours or not", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    look(w);
    expect(cv(w, "sainte-anne").state).toBe("gathering");
  });

  it("found out within a quarter mile under our guns, run out and bearing, a merchant strikes; further off she runs", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    runOutAll(w);
    abeam(w, "marie-jeanne", STRIKE_RANGE - 50);
    place(w, "deux-freres", 70, STRIKE_RANGE + 3 * CABLE);
    readOurColours(w, "marie-jeanne");
    readOurColours(w, "deux-freres");
    const out = look(w);
    expect(cv(w, "marie-jeanne").state).toBe("struck");
    expect(cv(w, "marie-jeanne").struckAt).toBe(w.t); // the first lieutenant reminds of her after ten minutes (T83 d)
    expect(colours(vessel(w, "marie-jeanne"))).toBeNull();
    expect(cv(w, "deux-freres").state).toMatch(/^(running|covering)$/); // fled: for the fog or the brig (MM6)
    expect(types(out)).toContain("MerchantStruck");
    expect(types(out).some((t) => t === "MerchantRuns" || t === "MerchantTakesCover")).toBe(true);
  });

  it("a running merchant overhauled within a quarter mile, our guns bearing, strikes", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    place(w, "deux-freres", 70, STRIKE_RANGE + 3 * CABLE);
    readOurColours(w, "deux-freres");
    look(w);
    expect(cv(w, "deux-freres").state).toMatch(/^(running|covering)$/); // fled: for the fog or the brig (MM6)
    abeam(w, "deux-freres", STRIKE_RANGE - 50);
    look(w);
    expect(cv(w, "deux-freres").state).toMatch(/^(running|covering)$/); // fled: for the fog or the brig (MM6) // our guns housed
    runOutAll(w);
    look(w);
    expect(cv(w, "deux-freres").state).toBe("struck");
  });

  it("a shot of ours falling close by a merchant is a gun across her bows: a timid master strikes", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    masterOf(w, "marie-jeanne", "timid");
    const v = vessel(w, "marie-jeanne").ship;
    const out = stepConvoy(w, [{ t: w.t, type: "ShotFell", significance: 0, data: { by: ours(w).id, x: v.x + 100, y: v.y } }]);
    expect(cv(w, "marie-jeanne").state).toBe("struck");
    expect(out.find((e) => e.type === "MerchantStruck")?.data?.why).toBe("fired on");
  });

  it("struck, she is taken when our boat comes alongside her with a prize crew (the-convoy-and-the-summons.md, 5), and our colours go up over hers", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    struckToUs(w, "marie-jeanne");
    const out = stepConvoy(w, [boarded("marie-jeanne")]);
    expect(cv(w, "marie-jeanne").state).toBe("taken");
    expect(colours(vessel(w, "marie-jeanne"))).toBe("british");
    expect(types(out)).toContain("PrizeTaken");
    expect(convoyCount(w).taken).toBe(1);
  });

  it("possession is taken only under our own colours (the user's UAT, 2026-12-10): she struck to a King's ship", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    struckToUs(w, "marie-jeanne");
    expect(cv(w, "marie-jeanne").state).toBe("struck");
    for (const flying of ["french", "none"] as const) {
      showColours(ours(w), flying);
      stepConvoy(w, [boarded("marie-jeanne")]);
      expect(cv(w, "marie-jeanne").state, flying).toBe("struck");
    }
    showColours(ours(w), "own");
    stepConvoy(w, [boarded("marie-jeanne")]);
    expect(cv(w, "marie-jeanne").state).toBe("taken");
  });

  it("a boat alongside a vessel that has not struck takes nothing", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    stepConvoy(w, [boarded("deux-freres")]);
    expect(cv(w, "deux-freres").state).not.toBe("taken");
  });

  it("a merchant striking to us under French colours: the first lieutenant asks to hoist our own before we take her", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    masterOf(w, "marie-jeanne", "ordinary");
    runOutAll(w);
    abeam(w, "marie-jeanne", PLAIN_RANGE - 20);
    const out = look(w);
    expect(cv(w, "marie-jeanne").state).toBe("struck");
    const asked = out.find((e) => e.type === "Inquiry");
    expect(asked?.data).toMatchObject({ kind: "false-colours", facts: { struck: "Marie-Jeanne" }, proposal: { kind: "colours", show: "own" } });
    expect(describeEvent(asked!, w)).toBe("First lieutenant: Marie-Jeanne has struck to us, sir. We must show our own colours before we take possession of her. Shall I hoist them?");
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "colours", show: "own" });
  });

  it("under our own colours, a merchant striking raises no question", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    runOutAll(w);
    abeam(w, "marie-jeanne", STRIKE_RANGE - 50);
    readOurColours(w, "marie-jeanne");
    const out = look(w);
    expect(types(out)).toContain("MerchantStruck");
    expect(types(out)).not.toContain("Inquiry");
  });
});

describe("an escort beaten", () => {
  it("her colours come down at once, and our guns, laid on her, are no longer laid on her", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    setGunTarget(w, "vigilante");
    const v = vessel(w, "vigilante");
    v.rulings = { ...(v.rulings ?? {}), beaten: { t: 0, why: "men" } } as Vessel["rulings"];
    w.convoy!.nextLook = w.t + 5; // not a look: it is done at once all the same
    stepConvoy(w, []);
    expect(colours(v)).toBeNull();
    expect(gunTarget(w)).toBeNull();
  });

  it("struck, she lies to under bare poles, and is a prize once our boat has put a prize crew aboard her", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    const v = vessel(w, "furet");
    v.rulings = { ...(v.rulings ?? {}), beaten: { t: 0, why: "men" } } as Vessel["rulings"];
    stepConvoy(w, []);
    expect(cv(w, "furet").state).toBe("struck");
    expect(v.sailOrder?.spec).toMatchObject({ kind: "make-sail", preset: "bare poles" });
    showColours(ours(w), "own");
    const out = stepConvoy(w, [boarded("furet")]);
    expect(cv(w, "furet").state).toBe("taken");
    expect(types(out)).toContain("PrizeTaken");
    expect(firstCommandReport(w).join("\n")).toContain("Furet was taken possession of under a prize crew") // named apart from the convoy (T147, 9);
  });
});

describe("false colours and the end of the day", () => {
  it("a gun fired under French colours is told once, and the day's verdict is to be superseded", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    const fired = [{ t: w.t, type: "ShotsFired", significance: 1 as const, data: {} }];
    expect(types(stepConvoy(w, fired))).toContain("FiredUnderFalseColours");
    expect(types(stepConvoy(w, fired))).not.toContain("FiredUnderFalseColours");
    expect(firstCommandVerdict(w)).toBe("superseded");
  });

  it("a gun fired under no colours, with the French in sight, is treated as one under French colours (the-convoy-orders.md, 1)", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "none");
    const fired = [{ t: w.t, type: "ShotsFired", significance: 1 as const, data: {} }];
    const e = stepConvoy(w, fired).find((x) => x.type === "FiredUnderFalseColours")!;
    expect(describeEvent(e, w)).toBe("First lieutenant: We have fired with no colours flying, sir. It will be known; there's no undoing it.");
    expect(firstCommandVerdict(w)).toBe("superseded");
    expect(firstCommandReport(w).join("\n")).toContain("I must also acquaint you that the sloop's guns were fired while no colours were flying.");
    expect(recordFirstCommand(newCareer("Thomas Hale"), w).stains).toEqual(["fired under no colours"]);
  });

  it("the evening fog ends the day: whatever was not taken or struck is lost in it, and the letter says so", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    w.t = DAY_LENGTH;
    const out = look(w);
    expect(out.find((e) => e.type === "ConvoyEnded")?.data?.how).toBe("fog");
    expect(w.convoy!.vessels.filter((x) => x.role === "merchant").every((x) => x.state === "escaped")).toBe(true);
    expect(firstCommandVerdict(w)).toBe("nothing");
    const letter = firstCommandReport(w).join("\n");
    expect(letter).toContain("The evening fog comes down");
    expect(letter).toContain("I regret that I was unable to bring any of them to action");
    expect(letter).toContain("disappointed");
    expect(look(w)).toEqual([]); // ended, the convoy does no more
  });

  it("par (the user's) is both escorts beaten and one merchant taken", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    expect(parMet(w)).toBe(false);
    cv(w, "marie-jeanne").state = "taken";
    for (const id of ["vigilante", "furet"]) vessel(w, id).rulings = { ...(vessel(w, id).rulings ?? {}), beaten: { t: 0, why: "men" } } as Vessel["rulings"];
    expect(parMet(w)).toBe(true);
    expect(firstCommandVerdict(w)).toBe("par");
    expect(firstCommandReport(w).join("\n")).toContain("Vigilante and Furet struck to the sloop");
  });

  it("the day is written into the career: a deed for each vessel beaten or taken, the Gazette at par, a stain for false colours", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    cv(w, "marie-jeanne").state = "taken";
    for (const id of ["vigilante", "furet"]) vessel(w, id).rulings = { ...(vessel(w, id).rulings ?? {}), beaten: { t: 600, why: "men" } } as Vessel["rulings"];
    w.t = 3600;
    const c = recordFirstCommand(newCareer("Thomas Hale"), w);
    expect(c.record.map((d) => d.what)).toEqual(["Vigilante struck to the Pelican", "Furet struck to the Pelican", "Marie-Jeanne taken possession of"]);
    expect(c.record.every((d) => d.level === "first-command" && d.who === "captain")).toBe(true);
    expect(c.gazetted).toEqual(["The Pelican's action with the Vigilante and Furet, off the Breton coast, 1796"]);
    expect(c.stains).toEqual([]);
    w.convoy!.firedUnderFalseColours = true;
    const d = recordFirstCommand(newCareer("Thomas Hale"), w);
    expect(d.gazetted).toEqual([]);
    expect(d.stains).toEqual(["fired under false colours"]);
  });

  it("an hour of the world runs with every vessel sailing and nothing thrown", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    for (let i = 0; i < (3600 / 0.5); i++) stepWorld(w);
    expect(w.t).toBeCloseTo(3600, 5);
    expect(LOOK_EVERY).toBeGreaterThan(0);
  });
});

describe("merchants coming to us, told once (UAT)", () => {
  it("two merchants that turn to us in the same look are one line, the master's remark after it", async () => {
    const { sail } = await import("./support.ts");
    const { showColours } = await import("../../src/orders/colours.ts");
    const { describeEvent } = await import("../../src/present/text.ts");
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    sail(w, 10); // our book kept: both in sight
    // Both bore up a while ago, their people having read our French colours (T114), and are seen to come at the same look.
    for (const id of ["marie-jeanne", "deux-freres"]) {
      cv(w, id).state = "closing";
      cv(w, id).boreUp = { t: w.t - STANDING_SEEN, heading: vessel(w, id).ship.heading };
      (knownOf(vessel(w, id), ours(w).id)!.made ??= {}).colours = { nation: "french", t: 0 };
    }
    const said = look(w).filter((e) => e.type === "MerchantCloses" || e.type === "MerchantsComeToUs");
    const closes = said.filter((e) => e.type === "MerchantCloses");
    expect(new Set(closes.map((e) => e.t)).size).toBe(closes.length);
    const both = closes.find((e) => (e.data!.vessels as string[]).length > 1)!;
    expect(describeEvent(both, w)).toBe("Officer of the watch: Marie-Jeanne and Deux Frères have made sail and are standing towards us, sir. They take us for a friend.");
    expect(said.indexOf(said.find((e) => e.type === "MerchantsComeToUs")!)).toBe(said.indexOf(closes[0]!) + 1);
  });
});

describe("the merchants come to French colours by their own sight, and in their own time (T114, the user's UAT)", () => {
  const seenOfUs = (w: World, id: string) => knownOf(vessel(w, id), ours(w).id)?.made?.colours;

  it("her master's pause before bearing up is drawn for each master, 3 to 8 minutes", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    const drawn = w.convoy!.vessels.filter((x) => x.role === "merchant").map((x) => ponderOf(w, x));
    for (const p of drawn) { expect(p).toBeGreaterThanOrEqual(PONDER[0]); expect(p).toBeLessThanOrEqual(PONDER[1]); }
    expect(PONDER).toEqual([180, 480]);
    expect(new Set(drawn).size).toBe(drawn.length);
    expect(ponderOf(w, cv(w, "marie-jeanne"))).toBe(drawn[w.convoy!.vessels.filter((x) => x.role === "merchant").findIndex((x) => x.id === "marie-jeanne")]);
  });

  it("she does not bear up in the look the French colours go up: only once her people have made them out and her master has thought it over", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    place(w, "marie-jeanne", 60, NAUTICAL_MILE);
    showColours(ours(w), "french");
    look(w);
    expect(cv(w, "marie-jeanne").state).not.toBe("closing");
    until(w, 15, () => cv(w, "marie-jeanne").state === "closing");
    expect(cv(w, "marie-jeanne").state).toBe("closing");
    const seen = seenOfUs(w, "marie-jeanne")!;
    expect(seen.nation).toBe("french");
    expect(w.t - seen.t).toBeGreaterThanOrEqual(ponderOf(w, cv(w, "marie-jeanne")));
    expect(w.t - seen.t).toBeLessThan(ponderOf(w, cv(w, "marie-jeanne")) + 2 * LOOK_EVERY);
  });

  it("coming to us, she goes back to the brig only when her people have seen our French colours come down", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    place(w, "marie-jeanne", 60, NAUTICAL_MILE);
    showColours(ours(w), "french");
    until(w, 15, () => cv(w, "marie-jeanne").state === "closing");
    showColours(ours(w), "none");
    look(w);
    expect(cv(w, "marie-jeanne").state).toBe("closing");
    until(w, 5, () => cv(w, "marie-jeanne").state !== "closing");
    expect(cv(w, "marie-jeanne").state).toBe("gathering");
    expect(seenOfUs(w, "marie-jeanne")!.nation).toBeNull();
  });

  it("she is said to stand towards us, and the master remarks on it, only when our people see her head come round", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    place(w, "marie-jeanne", 60, NAUTICAL_MILE);
    showColours(ours(w), "french");
    const before = until(w, 15, () => cv(w, "marie-jeanne").state === "closing");
    expect(types(before)).not.toContain("MerchantCloses");
    expect(types(before)).not.toContain("MerchantsComeToUs");
    const boreUp = cv(w, "marie-jeanne").boreUp!;
    expect(boreUp.t).toBe(w.t);
    const after = until(w, 10, () => !!cv(w, "marie-jeanne").boreUp?.told);
    const told = after.find((e) => e.type === "MerchantCloses" && (e.data!.vessels as string[]).includes("marie-jeanne"))!;
    expect(told).toBeDefined();
    expect(told.t).toBeGreaterThan(boreUp.t);
    expect(after.filter((e) => e.type === "MerchantsComeToUs")).toHaveLength(1);
    // Then our book has her head come round a point and a half, or she has stood on towards us a good while.
    const k = knownOf(ours(w), "marie-jeanne")!;
    expect(k.deck || k.masthead).toBe(true);
    expect(Math.abs(norm180(k.seen!.heading - boreUp.heading)) >= TURN_SEEN || told.t - boreUp.t >= STANDING_SEEN).toBe(true);
  });

  it("the other ships go on reading our colours when they know us by name (known.ts): our own book does not", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    until(w, 6, () => false);
    const read = w.convoy!.vessels.filter((x) => x.role === "merchant").map((x) => knownOf(vessel(w, x.id), ours(w).id)).filter((k) => k && (k.deck || k.masthead));
    expect(read.some((k) => k!.named && k!.made?.colours?.nation === "french")).toBe(true);
    // Our own book keeps no stages for a ship it knows by name (the captain's frame reads her colours by sight).
    expect(knownOf(ours(w), "vigilante")!.made).toBeUndefined();
  });
});

describe("a shot's result told once, of the vessel it was fired at (T81, 6; T83)", () => {
  /** Our shot fallen `m` metres from the vessel `at`, laid on `target`, from gun `gun`. */
  const fell = (w: World, at: string, m: number, target: string, gun = "upper-starboard-1"): GameEvent => {
    const v = vessel(w, at).ship;
    return { t: w.t, type: "ShotFell", significance: 0, data: { by: ours(w).id, gun, target, x: v.x + m, y: v.y } };
  };
  const tell = (w: World, first: GameEvent[]): GameEvent[] => {
    const out = look(w, first);
    for (let i = 0; i < 12; i++) { w.t += LOOK_EVERY; out.push(...look(w)); }
    return out;
  };

  it("a warning shot fallen wide of her: told that she stands on, the shot wide", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    masterOf(w, "deux-freres", "stubborn");
    ensureGuns(ours(w)).warned = { gun: "upper-starboard-1", target: "deux-freres", t: w.t };
    const said = tell(w, [fell(w, "deux-freres", 5 * CABLE, "deux-freres")]).filter((e) => e.type === "MerchantStandsOn");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toBe("First lieutenant: The shot fell wide of Deux Frères, sir: she stands on.");
  });

  it("shot laid on the Vigilante falling about a merchant near her: no word that the merchant stands on", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    masterOf(w, "sainte-anne", "stubborn");
    const said = tell(w, [fell(w, "sainte-anne", 0.5 * CABLE, "vigilante"), fell(w, "sainte-anne", 0.3 * CABLE, "vigilante")]);
    expect(said.filter((e) => e.type === "MerchantStandsOn")).toEqual([]);
  });
});

describe("the day waits for a struck escort to be taken (T79)", () => {
  /** Every merchant done with, and both escorts struck: each `m` metres off. */
  function bothStruck(w: World, m: number): void {
    for (const x of w.convoy!.vessels) if (x.role === "merchant") x.state = "escaped";
    for (const id of ["vigilante", "furet"]) vessel(w, id).rulings = { ...(vessel(w, id).rulings ?? {}), beaten: { t: w.t, why: "men" } } as Vessel["rulings"];
    place(w, "vigilante", 90, m);
    place(w, "furet", 270, m);
  }

  it("with a struck escort within two miles still to be boarded, the day goes on", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    bothStruck(w, 2 * CABLE);
    expect(types(look(w))).not.toContain("ConvoyEnded");
    expect(w.convoy!.ended).toBeNull();
  });

  it("it ends once she is taken possession of", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    bothStruck(w, 2 * CABLE);
    look(w);
    showColours(ours(w), "own");
    stepConvoy(w, [boarded("vigilante")]);
    expect(w.convoy!.ended).toBeNull(); // the Furet still waits
    expect(look(w, [boarded("furet")]).find((e) => e.type === "ConvoyEnded")?.data?.how).toBe("all-done");
    expect(firstCommandReport(w).join("\n")).not.toContain("could not take possession");
  });

  it("it waits an hour at most from her striking, then ends as before", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    bothStruck(w, 2 * CABLE);
    look(w);
    w.t += 3600 - 10;
    expect(types(look(w))).not.toContain("ConvoyEnded");
    w.t += 20;
    expect(look(w).find((e) => e.type === "ConvoyEnded")?.data?.how).toBe("all-done");
    expect(firstCommandReport(w).join("\n")).toContain("but I could not take possession of them");
  });

  it("beyond two miles of the sloop she does not hold it", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    bothStruck(w, 2.2 * NAUTICAL_MILE);
    expect(look(w).find((e) => e.type === "ConvoyEnded")?.data?.how).toBe("all-done");
  });

  it("the evening fog, coming within the hour, ends it all the same", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    w.t = DAY_LENGTH - 600;
    bothStruck(w, 2 * CABLE);
    look(w);
    w.t = DAY_LENGTH;
    expect(look(w).find((e) => e.type === "ConvoyEnded")?.data?.how).toBe("fog");
  });
});
