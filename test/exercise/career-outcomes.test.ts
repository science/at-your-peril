/**
 * The first command's outcomes and where each leads (the-career-frame.md, CF2): the outcome read from the
 * day, the standing it moves, the letter kept, the career's path moved on, or ended.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand, firstCommandOutcome, firstCommandReport, recordFirstCommand } from "../../src/exercise/first-command.ts";
import { acquaintance, newCareer, personIn, type Career } from "../../src/exercise/career.ts";
import { recordAttempt, recordOutcome, skipMission } from "../../src/exercise/standing.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";

const vessel = (w: World, id: string): Vessel => w.ships.find((v) => v.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const rulings = (w: World, id: string) => (vessel(w, id).rulings ??= { out: {}, dismounted: [], cut: [], leaks: 0, log: [], touched: { sails: [], sections: [] } } as unknown as NonNullable<Vessel["rulings"]>);
const beat = (w: World, id: string) => { rulings(w, id).beaten = { t: 600, why: "men" }; };
const harm = (w: World, id: string) => { rulings(w, id).log.push({} as never); };

describe("the first command's outcome (the-career-frame.md, 'The mission graph')", () => {
  it("par is gazetted; par with two merchants and a light loss is distinguished", () => {
    const w = createFirstCommand(1);
    beat(w, "vigilante"); beat(w, "furet");
    cv(w, "marie-jeanne").state = "taken";
    expect(firstCommandOutcome(w)).toBe("gazetted");
    cv(w, "deux-freres").state = "taken";
    expect(firstCommandOutcome(w)).toBe("distinguished");
    const us = rulings(w, ours(w).id);
    us.killed = 10; us.wounded = 4; // a tenth of her people or more
    expect(firstCommandOutcome(w)).toBe("gazetted");
  });

  it("an escort beaten and the other escaped is driven off", () => {
    const w = createFirstCommand(1);
    beat(w, "furet");
    expect(firstCommandOutcome(w)).toBe("driven-off");
  });

  it("merchants taken with the escorts engaged and escaped is driven off; with them never engaged, the prize-hunter", () => {
    const w = createFirstCommand(1);
    cv(w, "marie-jeanne").state = "taken";
    expect(firstCommandOutcome(w)).toBe("prize-hunter");
    harm(w, "vigilante");
    expect(firstCommandOutcome(w)).toBe("driven-off");
  });

  it("one escort beaten and a merchant taken is gazetted below par (T149, the user); the fog in that state the same", () => {
    const w = createFirstCommand(1);
    beat(w, "vigilante");
    cv(w, "marie-jeanne").state = "taken";
    expect(firstCommandOutcome(w)).toBe("gazetted-below");
    w.convoy!.ended = "fog";
    expect(firstCommandOutcome(w)).toBe("gazetted-below");
    const c = recordFirstCommand(newCareer("Thomas Hale"), w);
    expect(c.gazetted).toEqual([`The ${ours(w).ship.name}'s action with the Vigilante, off the Breton coast, 1796`]);
    const answer = firstCommandReport(w).find((l) => l.startsWith("The Admiral's answer:"))!;
    expect(answer).toMatch(/Gazette/);
    expect(answer).not.toMatch(/great satisfaction/);
  });

  it("nothing struck and nothing taken is empty", () => {
    expect(firstCommandOutcome(createFirstCommand(1))).toBe("empty");
  });

  it("false colours supersede him", () => {
    const w = createFirstCommand(1);
    w.convoy!.firedUnderFalseColours = true;
    expect(firstCommandOutcome(w)).toBe("superseded");
  });
});

describe("the outcome written into the career", () => {
  it("gazetted below par: a small rise in the admiral's regard, less than par's; the scenes then mission 2 (T149)", () => {
    const fresh = newCareer("Thomas Hale"), carrow = (c: Career) => acquaintance(c, "carrow")?.regard ?? 0;
    const below = recordOutcome(fresh, "first-command", "gazetted-below", {}), par = recordOutcome(fresh, "first-command", "gazetted", {});
    expect(carrow(below)).toBe(carrow(fresh) + 1);
    expect(below.standing.seamanship).toBeLessThan(par.standing.seamanship);
    expect(below.path).toEqual(par.path);
  });

  const letter = { date: "April 1796", from: "Thomas Hale", to: "Admiral Sir Edmund Carrow", lines: ["Sir, ..."] };

  it("gazetted: the admiral thinks better of him, the letter is kept, and the scenes then mission 2 lie ahead", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", { letter });
    expect(c.missions["first-command"]).toEqual({ attempts: 1, honest: true, outcome: "gazetted" });
    expect(acquaintance(c, "carrow")!.regard).toBe(1);
    expect(c.letters).toEqual([letter]);
    expect(c.path).toEqual(["inn", "flagship", "letters", "dockyard", "jersey", "passengers", "council", "a-particular-service"]);
    expect(c.ended).toBeUndefined();
  });

  it("distinguished: the admiral warmer still, his seamanship spoken of, his officers' regard up", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "distinguished", {});
    expect(acquaintance(c, "carrow")!.regard).toBe(2);
    expect(c.standing.seamanship).toBe(2); // T83, S1
    for (const p of c.people) expect(p.regard, p.role).toBe(1);
  });

  it("the prize-hunter: the admiral cooler and the stain kept", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "prize-hunter", {});
    expect(acquaintance(c, "carrow")!.regard).toBe(-1);
    expect(c.stains).toContain("the prize-hunter");
    expect(c.path[0]).toBe("inn");
  });

  it("a heavy loss costs his officers' regard", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", { heavyLoss: true });
    expect(personIn(c, "first-lieutenant")!.regard).toBe(-1);
  });

  it("lost and acquitted: the admiral cooler, his seamanship doubted; the career goes on", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "lost", {});
    expect(acquaintance(c, "carrow")!.regard).toBe(-1);
    expect(c.standing.seamanship).toBe(-1);
    expect(c.path[0]).toBe("letters");
  });

  it("empty does not pass: the first command stays at the head of the path", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "empty", {});
    expect(c.missions["first-command"]).toMatchObject({ attempts: 1, honest: true, outcome: "empty" });
    expect(c.path[0]).toBe("first-command");
  });

  it("dismissed ends the career", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "dismissed", {});
    expect(c.path).toEqual([]);
    expect(c.ended).toMatch(/dismissed/);
  });

  it("a second attempt counts", () => {
    const once = recordOutcome(newCareer("Thomas Hale"), "first-command", "empty", {});
    expect(recordOutcome(once, "first-command", "gazetted", {}).missions["first-command"]!.attempts).toBe(2);
  });

  it("an honest attempt quit before the day's end is counted, and moves nothing else", () => {
    const c0: Career = newCareer("Thomas Hale");
    const c = recordAttempt(c0, "first-command");
    expect(c.missions["first-command"]).toEqual({ attempts: 1, honest: true });
    expect(c.path).toEqual(c0.path);
  });

  it("the career given is left as it was", () => {
    const c0 = newCareer("Thomas Hale");
    const before = structuredClone(c0);
    recordOutcome(c0, "first-command", "distinguished", {});
    expect(c0).toEqual(before);
  });
});

describe("the skip (the-career-frame.md, 'The skip and the honest attempt')", () => {
  it("after an honest attempt, skipping counts as par: the par letter, the action gazetted, the admiral as par moves him, and nothing better", () => {
    const tried = recordOutcome(newCareer("Thomas Hale"), "first-command", "empty", {});
    const c = skipMission(tried, "first-command");
    expect(c.missions["first-command"]).toEqual({ attempts: 1, honest: true, outcome: "skipped", skipped: true });
    expect(c.gazetted).toEqual(["The Pelican's action with the Vigilante and Furet, off the Breton coast, 1796"]);
    expect(c.letters.at(-1)!.from).toBe("Admiral Sir Edmund Carrow");
    expect(c.letters.at(-1)!.lines.join(" ")).toMatch(/great satisfaction.*Gazette/);
    expect(c.letters.at(-1)!.lines.join(" ")).toMatch(/stands for the day/);
    expect(acquaintance(c, "carrow")!.regard).toBe(1);
    expect(c.standing.seamanship).toBe(1); // as par's (T83, S1)
    expect(c.path).toEqual(["inn", "flagship", "letters", "dockyard", "jersey", "passengers", "council", "a-particular-service"]);
  });

  it("is refused before an honest attempt", () => {
    expect(() => skipMission(newCareer("Thomas Hale"), "first-command")).toThrow(/honest attempt/);
  });

  it("an attempt quit after 30 minutes is honest enough to skip", () => {
    const c = skipMission(recordAttempt(newCareer("Thomas Hale"), "first-command"), "first-command");
    expect(c.missions["first-command"]!.outcome).toBe("skipped");
  });
});
