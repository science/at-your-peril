/**
 * The T90 agent's UAT of the raid levels (2026-12-17), faults 2 to 10 (batteries.md, "As built", BA9e): the losses
 * capped at the men landed, the recall in the boat, the boat on the boat rope, real damage, who speaks while the first
 * lieutenant is ashore, and what is told of the party.
 */
import { describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute, standInAlert, submit } from "../../src/cli/session.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { carryOn, councilOptions, openCouncil } from "../../src/orders/raid-council.ts";
import { recallRaid, RAIDERS } from "../../src/orders/raid-ashore.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { placeOf, partyOf } from "../../src/orders/landing.ts";
import { describeEvent } from "../../src/present/text.ts";
import { workAnswer } from "../../src/orders/work.ts";
import { raidLetter } from "../../src/present/raid-words.ts";
import { casualtiesOf } from "../../src/orders/damage.ts";
import { strikesWhy } from "../../src/orders/strike.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";

/** The level, hove to a mile off the cove in deep water, with a boat hoisted out and lying alongside. */
function offTheCove(seed = 2, boat = "first-cutter"): World {
  const w = raidLevel(seed);
  w.officers.enabled = false;
  const cove = placeOf(w, "cove")!;
  ours(w).ship.x = cove.x - 1200;
  ours(w).ship.y = cove.y - 775;
  if (!hoistOut(w, boat).ok) throw new Error("no boat");
  for (let i = 0; i < 3600 && ours(w).boats.boats[boat]?.stage !== "afloat"; i++) stepWorld(w);
  return w;
}

function sendTo(w: World, place = "cove"): void {
  openCouncil(w, {});
  w.council!.plan.place = place;
  carryOn(w);
}

describe("the raid after the T90 UAT (BA9e)", () => {
  it("fights under real damage, as the first command does (fault 5)", () => {
    expect(raidLevel(1).damage).toBe("real");
  });

  it("never loses more men than it landed: left on the beach with no boat, they are taken (fault 2)", () => {
    const w = offTheCove();
    sendTo(w);
    for (let i = 0; i < 4 * 7200 && w.raid!.stage !== "beach"; i++) stepWorld(w);
    expect(w.raid!.stage).toBe("beach");
    const boat = w.ships.find((v) => v.id === w.raid!.boat)!;
    delete boat.officer; // the boat lost: nobody comes for them
    w.raid!.alarmAt = w.t - 3600; // the troops are up
    const types: string[] = [];
    for (let i = 0; i < 4 * 7200 && w.raid!.stage !== "over"; i++) types.push(...stepWorld(w).map((e) => e.type));
    expect(w.raid!.lost).toBe(30);
    expect(w.raid!.stage).toBe("over");
    expect(types).toContain("RaidPartyLost");
  });

  it("cut down in the assault, they are lost at the battery when the assault is over, not in its first second (BA9f)", () => {
    const w = offTheCove();
    sendTo(w);
    for (let i = 0; i < 4 * 7200 && w.raid!.stage !== "climbing"; i++) stepWorld(w);
    expect(w.raid!.stage).toBe("climbing");
    w.raid!.alarmAt = w.t - 3600; // the troops are up at the battery
    w.raid!.lost = partyOf(w, RAIDERS)!.count - 1; // and the party nearly spent before it goes in
    const told: { t: number; type: string; where?: unknown }[] = [];
    let assaultAt = -1;
    for (let i = 0; i < 4 * 7200 && w.raid!.stage !== "over"; i++) {
      for (const e of stepWorld(w)) told.push({ t: e.t, type: e.type, where: e.data?.where });
      if (assaultAt < 0 && w.raid!.stage === "assault") assaultAt = w.t;
    }
    expect(w.raid!.lost).toBe(partyOf(w, RAIDERS)!.count);
    const lost = told.find((e) => e.type === "RaidPartyLost")!;
    expect(lost.where).toBe("battery");
    expect(lost.t - assaultAt).toBeGreaterThanOrEqual(150);
    expect(describeEvent({ t: 0, type: "RaidPartyLost", significance: 3, data: { where: "battery" } }, w)).toMatch(/colours are still flying/);
    // The letter tells it in the order it happened: fired on standing in, then the party sent, then overpowered.
    w.batteries!.find((b) => b.id === "erquy-point")!.opened = 0;
    const letter = raidLetter(w).join(" ");
    expect(letter.indexOf("fired upon")).toBeGreaterThan(-1);
    expect(letter.indexOf("fired upon")).toBeLessThan(letter.indexOf("I sent"));
    expect(letter).toMatch(/overpowered in the assault, the troops of the district having come up/);
    expect(letter).not.toMatch(/standing in.*stood in/);
    // With only the gunners to fight, the letter does not bring the troops in.
    w.raid!.lostToTroops = false;
    expect(raidLetter(w).join(" ")).toMatch(/overpowered in the assault\./);
  });

  it("the boat lost on the rocks: the party waiting for her, or in her, is lost, and the raid ends (BA9h, NB15)", () => {
    for (const where of ["beach", "boat"] as const) {
      const w = offTheCove();
      sendTo(w);
      const party = partyOf(w, RAIDERS)!;
      const reached = () => where === "beach" ? w.raid!.stage === "beach" : w.raid!.stage === "beach" && party.where === "boat";
      for (let i = 0; i < 6 * 7200 && !reached() && w.raid!.stage !== "over"; i++) stepWorld(w);
      expect(reached(), where).toBe(true);
      const boat = w.ships.find((v) => v.id === w.raid!.boat)!;
      boatOfficerOf(boat)!.wrecked = w.t; // bilged on a rock
      const types = stepWorld(w).map((e) => e.type);
      expect(w.raid!.stage, where).toBe("over");
      expect(w.raid!.lostAll).toBe(true);
      expect(w.raid!.lostAt).toBe(where);
      expect(types).toContain("RaidPartyLost");
      if (where === "boat") expect(raidLetter(w).join(" ")).toMatch(/the boat bringing them off was lost on the rocks/i);
    }
  });

  it("our own boat never strikes her colours under real damage: striking is the captain's (BA9h)", () => {
    const w = offTheCove();
    expect(w.damage).toBe("real");
    const boat = w.ships.find((v) => v.id === "first-cutter")!;
    casualtiesOf(boat);
    boat.ship.water = 50_000; // swamped
    expect(strikesWhy(w, boat)).toBeNull();
  });

  it("recalled still alongside, they come back up the side and nothing is landed (fault 3)", () => {
    const w = offTheCove();
    sendTo(w);
    for (let i = 0; i < 4; i++) stepWorld(w);
    expect(recallRaid(w)).toBe(true);
    for (let i = 0; i < 600 && w.raid!.stage !== "over"; i++) stepWorld(w);
    expect(w.raid!.stage).toBe("over");
    expect(partyOf(w, RAIDERS)!.where).toBe("ship");
    expect(w.raid!.beats.map((b) => b.beat)).not.toContain("landed");
  });

  it("recalled pulling in, the boat comes back with them and nothing is landed (fault 3)", () => {
    const w = offTheCove();
    sendTo(w);
    for (let i = 0; i < 7200 && partyOf(w, RAIDERS)!.where !== "boat"; i++) stepWorld(w);
    for (let i = 0; i < 240; i++) stepWorld(w);
    expect(recallRaid(w)).toBe(true);
    for (let i = 0; i < 4 * 7200 && w.raid!.stage !== "over"; i++) stepWorld(w);
    expect(w.raid!.stage).toBe("over");
    expect(partyOf(w, RAIDERS)!.where).toBe("ship");
    expect(w.raid!.beats.map((b) => b.beat)).not.toContain("landed");
  });

  it("goes in the boat on the boat rope, as many as she carries (fault 4)", () => {
    const w = offTheCove(2, "jolly-boat");
    openCouncil(w, {});
    expect(w.council!.plan.boats).toEqual(["jolly-boat"]);
    expect(councilOptions(w, "men")).toEqual([10]);
    expect(w.council!.plan.men).toBe(10);
    w.council!.plan.place = "cove";
    expect(carryOn(w).ok).toBe(true);
    expect(w.raid!.boat).toBe("jolly-boat");
    expect(partyOf(w, RAIDERS)!.count).toBe(10);
  });

  it("with no boat alongside, carry on waits for one, and the party goes when she is (faults 4 and 10)", () => {
    const w = raidLevel(2);
    w.officers.enabled = false;
    const s = createSession(w, { autoPause: "off" });
    execute(s, "storm the battery");
    expect(execute(s, "carry on").join("\n")).toMatch(/have the cutter out, and they'll go down into her as soon as she's alongside/);
    expect(w.council).toBeUndefined();
    expect(w.raidDue).toBeDefined();
    hoistOut(w);
    const types: string[] = [];
    for (let i = 0; i < 3600 && !w.raid; i++) types.push(...stepWorld(w).map((e) => e.type));
    expect(w.raid).toBeDefined();
    expect(types).toContain("RaidAway");
    expect(workAnswer(w, ours(w))).toMatch(/raiding party/);
  });

  it("the letter after a fight with the batteries and no landing tells the fight and the ship's loss (fault 8)", () => {
    const w = raidLevel(1);
    w.batteries!.find((b) => b.id === "erquy-point")!.opened = w.t;
    w.batteries!.find((b) => b.id === "erquy-point")!.silenced = w.t;
    Object.assign((ours(w).rulings ??= {} as never), { killed: 2, wounded: 5 });
    w.raidLevel!.ended = "left";
    const letter = raidLetter(w).join(" ");
    expect(letter).toMatch(/fired upon/);
    expect(letter).toMatch(/the gun on the point was silenced/);
    expect(letter).toMatch(/Our loss is two killed and five wounded/);
  });

  it("the boat's own report of the raiding party is not told; the leader's is (fault 7)", () => {
    const e = { t: 0, type: "LandingReported", significance: 2 as const, data: { boat: "first-cutter", name: "first cutter", officer: "Mr Lisle", how: "land", count: 30, party: "the raiding party", done: true, surf: 0 } };
    expect(describeEvent(e, raidLevel(1))).toBeNull();
  });

  it("asked by the captain while he leads the party, the first lieutenant does not answer from the deck (the week played, 2026-12-29)", async () => {
    const w = offTheCove(); sendTo(w); for (let i = 0; i < 4 * 7200 && !w.raid!.beats.some((b) => b.beat === "landed"); i++) stepWorld(w);
    w.officers.enabled = true; const s = createSession(w, { scenario: "raid", seed: 2, autoPause: "off" }), said = (await submit(s, "what do I do now?")).join("\n");
    expect(said).toMatch(/The party is away/); expect(said).not.toMatch(/First lieutenant:/); expect(said).toMatch(/Officer of the watch: /);
  });

  it("and killed in the week, he does not speak on the deck at all: neither in what is said nor in what stands open", async () => {
    const w = raidLevel(2); w.people = [{ role: "second-lieutenant", name: "Mr Thomas Sayle", short: "Mr Sayle" }, { role: "master", name: "Mr Josiah Penhallow", short: "Mr Penhallow" }]; w.peopleChanged = true;
    const s = createSession(w, { scenario: "raid", seed: 2, autoPause: "off" }), said = (await submit(s, "what do I do now?")).join("\n");
    expect(said).toMatch(/Officer of the watch: We're to take the battery/); expect(said).not.toMatch(/First lieutenant:|1st Lieut/);
    expect(standInAlert(w, "First lieutenant")).toBe("Officer of the watch"); expect(standInAlert(w, "Master")).toBe("Master");
    delete w.peopleChanged; expect(standInAlert(w, "First lieutenant")).toBe("First lieutenant");
  });

  it("in the career the orders tell of the guard as d'Auvergne had heard of it when he wrote them: a horseman may have roused the coast since", () => {
    const by = (orders?: "service") => raidLevel(1, orders ? { orders } : {}).levelOrders!.lines.join(" ");
    expect(by("service")).toMatch(/Their guard was a quiet one by the last that I heard of it, and will stay so while you give them no cause\./); expect(by()).toMatch(/Their guard is quiet now/);
  });

  it("by day the deck sees the party land, and is told; by night it is not (BA9g)", () => {
    const w = offTheCove();
    sendTo(w);
    const told: string[] = [];
    for (let i = 0; i < 4 * 7200 && !w.raid!.beats.some((b) => b.beat === "landed"); i++)
      for (const e of stepWorld(w)) if (e.type === "RaidLanded") told.push(describeEvent(e, w) ?? "");
    expect(told).toEqual(["Officer of the watch: The party's ashore at the cove under the cape, sir."]);
    const night = { t: 0, type: "RaidLanded", significance: 2 as const, data: { battery: "erquy", name: "the battery on the cape", place: "the cove under the cape", dark: true } };
    expect(describeEvent(night, w)).toBeNull();
  });

  it("what work is in hand, with the party in the boat coming off: they are in the boat (BA9g)", () => {
    const w = offTheCove();
    sendTo(w);
    w.raid!.stage = "beach";
    partyOf(w, RAIDERS)!.where = "boat";
    expect(workAnswer(w, ours(w))).toMatch(/coming off in the boat/);
  });

  it("at night the party's landing, unseen and untold, does not stop the game (the agent's UAT, 2026-12-19: 'Your orders, sir?' and nothing said)", () => {
    const w = raidLevel(2, { night: true });
    w.officers.enabled = false;
    const cove = placeOf(w, "cove")!;
    ours(w).ship.x = cove.x - 1200;
    ours(w).ship.y = cove.y - 775;
    if (!hoistOut(w).ok) throw new Error("no boat");
    for (let i = 0; i < 3600 && ours(w).boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
    sendTo(w);
    const seen: { type: string; significance: number; told: string | null }[] = [];
    for (let i = 0; i < 4 * 7200 && !w.raid!.beats.some((b) => b.beat === "landed"); i++)
      for (const e of stepWorld(w)) if (e.type === "RaidLanded") seen.push({ type: e.type, significance: e.significance, told: describeEvent(e, w) });
    expect(seen).toEqual([{ type: "RaidLanded", significance: 0, told: null }]);
  });

  it("at night the deck does not see the party come down to the beach (fault 9)", () => {
    const e = { t: 0, type: "RaidAtBeach", significance: 2 as const, data: { battery: "erquy", name: "the battery on the cape", dark: true } };
    expect(describeEvent(e, raidLevel(1))).toBeNull();
  });

  it("while the first lieutenant leads the party, the officer of the watch answers in his place (fault 6)", () => {
    const w = offTheCove();
    const s = createSession(w, { autoPause: "off" });
    sendTo(w);
    for (let i = 0; i < 7200 && partyOf(w, RAIDERS)!.where !== "boat"; i++) stepWorld(w);
    const answer = execute(s, "beat to quarters").join("\n");
    expect(answer).not.toMatch(/^First lieutenant:/m);
    expect(answer).toMatch(/Beat to quarters, aye aye/);
  });
});
