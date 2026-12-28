import { describe, expect, it } from "vitest";
import { aimWords, howItStands, keysFor, offers, STROKES } from "../../../tools/cutter/src/told.ts";
import { ashoreCount, give, startRun, STEP, stepRun, type Input, type Run } from "../../../src/exercise/cutter/run.ts";
import { launch, order } from "../../../src/exercise/cutter/boat.ts";
import { reckon } from "../../../src/exercise/cutter/report.ts";

const until = (r: Run, done: (r: Run) => boolean, drive: (r: Run) => Input = () => ({ helm: 0 }), most = 400): void => { for (let t = 0; t < most && !done(r) && !r.finish; t += STEP) stepRun(r, drive(r)); };
/** On the sand, her bow to the beach (or to seaward), with the lantern behind the head. */
const aground = (heading = 0): Run => {
  const r = startRun("easy", 2);
  r.t = r.patrol.until + 1; r.told.push("gone", "in");
  Object.assign(r.boat, launch(16, 0, heading)); r.stage = "in";
  const inward = heading === 0 ? "give way" : "back";
  until(r, (o) => o.stage === "ashore", (o) => ({ helm: 0, orders: o.boat.ordered === inward ? [] : [inward] }));
  expect(r.stage).toBe("ashore");
  return r;
};
const keys = (r: Run): string[] => offers(r).map((o) => o.key), wordsFor = (r: Run, key: string): string | undefined => offers(r).find((o) => o.key === key)?.words;

describe("what the cutter's page offers the player", () => {
  it("always has her bow to either hand, and a look over his shoulder, as things to be held", () => {
    const r = startRun("easy", 2);
    expect(offers(r).filter((o) => o.hold).map((o) => o.key)).toEqual(["A", "D", "Q"]);
  });
  it("tells him how to shove off, whichever end is to seaward, and what is still aboard", () => {
    const r = aground();
    expect(wordsFor(r, "Space")).toBe("shove off stern first, with all four still aboard");
    expect(keys(r)).not.toContain("W");
    for (const p of r.passengers) p.ashore = true;
    expect(wordsFor(r, "Space")).toBe("shove off stern first");
    r.boat.heading = Math.PI;
    expect(wordsFor(r, "W")).toBe("shove off");
    expect(keys(r)).not.toContain("Space");
    give(r, "give way");
    expect(r.left).toBe(true);
    expect(keys(r)).not.toContain("W");
  });
  it("does not offer to shove off when Brand would refuse it, and says what to do instead", () => {
    const r = aground();
    r.boat.heading = 1.2;
    expect(keys(r)).not.toContain("Space");
    expect(aimWords(r)).toMatch(/across the sea.*hold A or D/);
    r.boat.heading = 0;
    give(r, "over");
    expect(keys(r)).not.toContain("Space");
    expect(keys(r)).not.toContain("F");
  });
  it("says what the kedge and a hail are for, when they may be used", () => {
    const r = startRun("moderate", 3);
    expect(keys(r)).not.toContain("K");
    r.stage = "break"; r.t = r.patrol.from + 1;
    expect(wordsFor(r, "H")).toMatch(/friends.*to take her.*may hear/);
    r.t = r.patrol.until + 1;
    expect(wordsFor(r, "H")).not.toMatch(/may hear/);
    expect(wordsFor(r, "K")).toMatch(/kedge, a small anchor.*stern to the seas/);
    r.boat.x = r.outer + 14; give(r, "kedge");
    expect(wordsFor(r, "K")).toMatch(/cut the kedge's line/);
  });
  it("warns him when he is pulling out to sea with them, for that is to give it up", () => {
    const r = startRun("moderate", 3);
    r.stage = "break"; r.t = r.patrol.until + 1; r.boat.x = r.outer + 70;
    r.boat.vx = -1; expect(aimWords(r)).not.toMatch(/give it up/);
    r.boat.vx = 1; expect(aimWords(r)).toMatch(/give it up/);
  });
  it("has keys for each order to the oars that bring that order about, from any other", () => {
    for (const from of STROKES) for (const to of STROKES) {
      let at = from.stroke;
      for (const k of keysFor(to.stroke, at)) at = k === "w" ? (at === "give way" || at === "pull hard" ? "pull hard" : "give way") : k === "s" ? "oars" : "back";
      expect(at, `${to.stroke} from ${from.stroke}`).toBe(to.stroke);
    }
  });
});

describe("how it stands, on the cutter's page", () => {
  it("names those who are aboard and those who are ashore, and where the bag is", () => {
    const r = aground();
    expect(howItStands(r).join(" ")).toMatch(/To be landed: the count, Mademoiselle Corlay, the abbé with the bag, the chevalier\./);
    r.passengers[0]!.ashore = r.passengers[1]!.ashore = true;
    expect(howItStands(r).join(" ")).toMatch(/Ashore: the count, Mademoiselle Corlay\. Still aboard: the abbé with the bag, the chevalier\./);
    r.passengers[2]!.ashore = r.passengers[3]!.ashore = true; r.bag = "lost";
    expect(howItStands(r).join(" ")).toMatch(/All four are ashore\. The bag is lost\./);
  });
  it("does not call him aboard who is in the water", () => {
    const r = aground();
    give(r, "over");
    expect(howItStands(r).join(" ")).toMatch(/^In the water: the count\. Still aboard: Mademoiselle Corlay, the abbé with the bag, the chevalier\./);
    r.passengers[0]!.ashore = true; r.going = { id: "corlay", since: r.t, takes: 5 };
    expect(howItStands(r).join(" ")).toMatch(/^Ashore: the count\. In the water: Mademoiselle Corlay\. Still aboard: the abbé with the bag, the chevalier\./);
  });
  it("says of the lantern what has been seen, and what Brand has said, and no more", () => {
    const r = startRun("easy", 2), of = (): string => howItStands(r).join(" ");
    r.t = 1; expect(of()).not.toMatch(/lantern/i);
    r.t = r.patrol.from + 1; expect(of()).toMatch(/lantern is on the cliff, walking/);
    r.t = r.patrol.looks[0]!.at + 1; expect(of()).toMatch(/lantern has stopped: he is looking to seaward/);
    r.t = r.patrol.until + 20; expect(of()).toMatch(/lantern went behind the head just now\. He is to be five minutes gone\./);
    r.t = r.patrol.until + 130; expect(of()).toMatch(/lantern went behind the head two minutes ago\. He is to be five minutes gone\./);
    r.told.push("soon"); expect(of()).toMatch(/He is on his way back\./);
    r.t = r.patrol.back + 1; expect(of()).toMatch(/lantern is back on the cliff/);
    r.seen = r.t; expect(of()).toMatch(/You have been seen/);
  });
  it("counts the hurt", () => {
    const r = startRun("easy", 2);
    r.hurt.push({ how: "x", t: 1 }); expect(howItStands(r).join(" ")).toMatch(/One man is hurt\./);
    r.hurt.push({ how: "y", t: 1 }); expect(howItStands(r).join(" ")).toMatch(/Two men are hurt\./);
  });
});

describe("the reckoning of a boat that never left the beach", () => {
  it("does not say that he brought them back, when they are ashore", () => {
    const r = aground();
    until(r, (o) => ashoreCount(o) === 4, () => ({ helm: 0, orders: ["over"] }));
    order(r.boat, "oars"); r.t = 601; stepRun(r, { helm: 0 });
    expect(r.finish).toBe("gave up");
    const told = reckon(r).account.join(" ");
    expect(told).toMatch(/All four are ashore/);
    expect(told).not.toMatch(/brought them back/);
  });
});
