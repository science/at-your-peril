/**
 * The four are put into a boat by the captain's word, and by nothing else (docs/design/berths.md; the user, 2026-12-31: "I'm fighting the automation with the french party again ... We should get a boat
 * ready and the first LT asks 'should we load the french comrades' or whatever once it's ready to go. Answer 'no' and then that boat can be sent off without them").
 */
import { describe, expect, it } from "vitest";
import type { Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatVessel } from "../../src/orders/boats.ts";
import { hasFour } from "../../src/orders/before-light.ts";
import { ropeOf } from "../../src/orders/berths.ts";
import { seatedIn } from "../../src/orders/seats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { copy, four, lightAnswered, say, soldiers, until } from "../support/pool.ts";
import { BOATS, CUTTER, JOLLY, LAUNCH, nameOf, threeInTow } from "../support/three-in-tow.ts";

type Pool = { s: Session; w: World };
const towed = keptWorld(() => threeInTow()), lit = keptWorld(() => { const w = towed(); lightAnswered(w); return w; });
const before = (): Pool => copy(towed()), after = (): Pool => copy(lit());
const asked = (w: World): string | null => { const q = w.officers.inquiry; return q?.kind === "seats-offered" && q.proposal.kind === "embark" ? q.proposal.boat : null; };
const nobodyIn = (w: World) => !seatedIn(w) && !BOATS.some((id) => hasFour(w, id)) && four(w).where === "ship";

describe("a boat got ready", () => {
  it.each(["load", "ready", "man", "prepare"].flatMap((verb) => BOATS.map((id) => [verb, id] as const)))("%s the %s: alongside and manned, nobody in her, and he asks", (verb, id) => {
    const { s, w } = before(), said = say(s, `${verb} the ${nameOf[id]}`);
    expect(said).not.toMatch(/passengers|The four into/); expect(said).toMatch(/alongside to (?:starboard|larboard)/);
    until(s, () => asked(w) !== null, 5);
    expect(asked(w)).toBe(id); expect(boatInPlace(w, id)).toBe(id); expect(nobodyIn(w)).toBe(true);
  });
  it("yes: they go down into her, and she waits with them for the light", () => {
    const { s, w } = before(); say(s, "load the cutter"); until(s, () => asked(w) !== null, 5);
    expect(say(s, "yes")).toMatch(/four down into the cutter.*twelve minutes/s);
    until(s, () => !!seatedIn(w, CUTTER) && !seatedIn(w)!.going, 16);
    say(s, "send the cutter in"); say(s, "no"); say(s, "wait 2");
    expect(boatOfficerOf(boatVessel(w, CUTTER))?.landing).toBeUndefined();
  });
  it("no: she is sent with her crew alone, and he does not ask of her again; asked of a second, and no to that, he asks no more till the light", () => {
    const { s, w } = before(); say(s, "load the cutter"); until(s, () => asked(w) !== null, 5);
    say(s, "no"); say(s, "load the cutter"); say(s, "wait 2"); expect(asked(w)).toBeNull();
    say(s, "load the launch"); until(s, () => asked(w) === LAUNCH, 5); say(s, "no");
    say(s, "load the jolly boat"); say(s, "wait 3"); expect(asked(w)).toBeNull();
    expect(say(s, "send the cutter to shore")).toMatch(/for the soldiers.*The four stay aboard/s);
    until(s, () => boatOfficerOf(boatVessel(w, CUTTER))?.landing?.how === "take-off", 5); expect(nobodyIn(w)).toBe(true);
  });
  it.each(["keep the four on deck", "not the French", "without them", "no, keep the four aboard"])("%s is a no to it", (line) => {
    const { s, w } = before(); say(s, "load the jolly boat"); until(s, () => asked(w) !== null, 5);
    expect(say(s, line)).toMatch(/stay aboard/); expect(w.officers.inquiry).toBeNull(); say(s, "wait 3"); expect(asked(w)).toBeNull(); expect(nobodyIn(w)).toBe(true);
  });
  it.each(["put them into her", "put the four into the jolly boat"])("%s is a yes to it", (line) => {
    const { s, w } = before(); say(s, "load the jolly boat"); until(s, () => asked(w) !== null, 5);
    say(s, line); expect(hasFour(w, JOLLY)).toBe(true); expect(w.officers.inquiry).toBeNull();
  });
});

describe("a boat ordered in once their light is answered, the four aboard and nothing said of them", () => {
  it.each([["send the cutter to shore", CUTTER], ["send the launch to shore", LAUNCH], ["send the jolly boat to shore", JOLLY]] as const)("%s: he asks first", (line, id) => {
    const { s, w } = after(); expect(say(s, line)).toMatch(/Are the(?:y| four) to go in the/); expect(asked(w)).toBe(id);
    const no = copy(w); say(no.s, "no"); until(no.s, () => ["landing", "at-work"].includes(boatOfficerOf(boatVessel(no.w, id))?.duty ?? "") , 6); expect(nobodyIn(no.w)).toBe(true);
    say(s, "yes"); expect(hasFour(w, id)).toBe(true); until(s, () => four(w).where === "boat", 20);
  });
  it.each(["send the cutter for the soldiers", "bring off the soldiers"])("and so when it is for the soldiers that she is ordered in; he asks it once, and yes sends her with the four, to wait for the first of the men: %s", (line) => {
    const { s, w } = after(); expect(say(s, line)).toMatch(/Are they to go in the \w+/);
    const id = asked(w)!; expect(say(s, "yes")).toMatch(/^(?!.*as soon as she's back).*When they're out of her she'll wait on the sand/s); expect(asked(w)).toBeNull(); expect(hasFour(w, id)).toBe(true);
  });
  it("the soldiers and the four both named are not asked about", () => {
    const { s, w } = after(); say(s, "send the passengers in the cutter"); expect(asked(w)).toBeNull(); expect(hasFour(w, CUTTER)).toBe(true);
  });
  it("all the boats at a word: he asks once, and the others go", () => {
    const { s, w } = after(), said = say(s, "send all the boats"); expect(said.match(/Are the(?:y| four) to go in the/g)).toHaveLength(1); expect(asked(w)).toBe(CUTTER);
    say(s, "no"); until(s, () => BOATS.every((id) => !ropeOf(ours(w), id)), 8); expect(nobodyIn(w)).toBe(true);
  });
});

describe("the four to stay", () => {
  it.each(["keep the four aboard", "Do not load the four french onto the jolly boat", "do not load the passengers", "take the four out again"])("%s: up again, if they are going down, and no boat is moved by it", (line) => {
    const { s, w } = before(); say(s, line); say(s, "wait 1");
    expect(BOATS.every((id) => boatOfficerOf(boatVessel(w, id))?.duty === "in-tow")).toBe(true);
    say(s, "put the four into the cutter"); until(s, () => !!seatedIn(w), 5); say(s, line); until(s, () => !seatedIn(w), 16);
    expect(four(w).where).toBe("ship"); expect(hasFour(w, CUTTER)).toBe(false); expect(boatInPlace(w, CUTTER)).toBe(CUTTER);
  });
});

describe("what is said of a boat is so", () => {
  it("the cutter in tow and told to go: hauled up, on which side; asked again, what she waits for", () => {
    const { s, w } = after(); Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiers(w).place = "cove";
    expect(say(s, "send the cutter to shore")).toMatch(/haul the cutter up from astern now to (?:starboard|larboard)/);
    expect(say(s, "send the cutter to shore")).not.toMatch(/at it/);
    until(s, () => boatOfficerOf(boatVessel(w, CUTTER))?.landing?.how === "take-off" && !ropeOf(ours(w), CUTTER), 4);
    expect(say(s, "send the cutter to shore")).toMatch(/The cutter's at it/);
  });
  it("bring the cutter forward: hauled up alongside", () => {
    const { s, w } = before(); expect(say(s, "bring the cutter forward")).toMatch(/Haul the cutter up alongside/); until(s, () => boatInPlace(w, CUTTER) === CUTTER, 3);
  });
  it("four boats' places: all three lie alongside at once, two on a side at most, and none is veered", () => {
    const { s, w } = before(); for (const id of BOATS) say(s, `load the ${nameOf[id]}`); say(s, "no"); until(s, () => BOATS.every((id) => boatInPlace(w, id) === id), 6);
    const sides = BOATS.map((id) => Math.sign(ropeOf(ours(w), id)!.y)); expect(new Set(sides).size).toBe(2);
  });
});
