/**
 * Mission 2's outcome (mission-2-joined.md, J5; a-particular-service.md, "Outcomes"): par is the four landed, one
 * battery destroyed and the passengers taken off; better is a second battery or a prize as well.
 */
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { pickupEnded } from "../../src/exercise/service.ts";
import { createWeek } from "../../src/exercise/week.ts";

function withWeek(destroyed: string[], prizes: string[] = []): Career {
  const week = createWeek(3);
  for (const b of destroyed) week.targets[b] = "destroyed";
  week.prizes = prizes;
  return { ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "pickup", landed: "landed", week } };
}

describe("mission 2's outcome at the pickup", () => {
  it("taken off with one battery destroyed is par", () => {
    // Approved, not gazetted: nothing of this service goes in the Gazette (J6's UAT).
    expect(pickupEnded(withWeek(["erquy"]), "taken-off").missions["a-particular-service"]!.outcome).toBe("approved");
  });
  it("a second battery, or a prize as well, is better", () => {
    expect(pickupEnded(withWeek(["erquy", "la-latte"]), "taken-off").missions["a-particular-service"]!.outcome).toBe("distinguished");
    expect(pickupEnded(withWeek(["erquy"], ["privateer"]), "taken-off").missions["a-particular-service"]!.outcome).toBe("distinguished");
  });
  it("taken off with nothing destroyed passes, but is empty", () => {
    expect(pickupEnded(withWeek([]), "taken-off").missions["a-particular-service"]!.outcome).toBe("empty");
  });
  it("left ashore on the last night, the 9th, is an attempt, and the night stays ahead (T170: before it, she waits the next)", () => {
    const at = withWeek(["erquy"]);
    const c = pickupEnded({ ...at, service: { ...at.service, pickupNight: 9 } }, "left-ashore");
    expect(c.missions["a-particular-service"]).toMatchObject({ attempts: 1, honest: true });
    expect(c.missions["a-particular-service"]!.outcome).toBeUndefined();
    expect(c.path[0]).toBe("a-particular-service");
  });
});

// J6's UAT: the mission ended with "There is no more of the career yet" and nothing else, and the save said
// "gazetted". It closes at Jersey, then with Captain d'Auvergne's private letter to Sir Edmund (J7 3; T110, whose
// tests are test/exercise/service-close.test.ts).
describe("mission 2's close", () => {
  it("is two scenes after the pickup, the letter in Sir Edmund's answer, then nothing more yet", async () => {
    const { SCENES } = await import("../../src/exercise/interlude.ts");
    const c = pickupEnded(withWeek(["erquy"]), "taken-off");
    expect(c.path).toEqual(["service-close", "carrow-answer"]);
    expect(c.gazetted).toEqual([]);
    const text = SCENES["carrow-answer"](c).beats.flatMap((b) => b.lines).join(" ");
    expect(text).toMatch(/d'Auvergne/);
    expect(text).toMatch(/Cap d'Erquy/);
    expect(text).toMatch(/nothing of it goes in the Gazette/i);
  });

  it("is warm for a distinguished service, plain for par and cold for an empty one", async () => {
    const { SCENES } = await import("../../src/exercise/interlude.ts");
    const letter = (c: Career) => SCENES["carrow-answer"](c).beats.flatMap((b) => b.lines).join(" ");
    const warm = letter(pickupEnded(withWeek(["erquy", "la-latte"]), "taken-off"));
    const plain = letter(pickupEnded(withWeek(["erquy"]), "taken-off"));
    const cold = letter(pickupEnded(withWeek([]), "taken-off"));
    expect(warm).toMatch(/warmest thanks/);
    expect(plain).toMatch(/his thanks/);
    expect(plain).not.toMatch(/warmest/);
    expect(cold).toMatch(/He had hoped for more of the week/);
  });

  it("names the men lost in the week", async () => {
    const { SCENES } = await import("../../src/exercise/interlude.ts");
    const c0 = withWeek(["erquy"]);
    c0.service!.week!.killed = 22;
    const text = SCENES["carrow-answer"](pickupEnded(c0, "taken-off")).beats.flatMap((b) => b.lines).join(" ");
    expect(text).toMatch(/twenty-two/);
  });
});

describe("the anchorage from the week (J4)", () => {
  async function blowDay(): Promise<Career> {
    const week = createWeek(3);
    week.weather[0] = { from: 280, force: 6, blow: true };
    return { ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "week", landed: "landed", week } };
  }

  it("is played in hand, as the anchorage level, with the day's wind and no stranger", async () => {
    const { anchorageOptionsFor, dayInHand, inHandLevel, playedInHand } = await import("../../src/exercise/service.ts");
    expect(playedInHand({ kind: "anchorage" })).toBe(true);
    const c = dayInHand(await blowDay(), { kind: "anchorage" }, false);
    expect(inHandLevel(c.service!.pending!)).toBe("anchorage");
    expect(anchorageOptionsFor(c)).toEqual({ blow: { from: 280 }, stranger: false, day: c.service!.week!.day, ship: c.ship.name });
  });

  it("its end goes into the week: ridden out, the day is done and the evening's words kept", async () => {
    const { anchorageEnded, dayInHand } = await import("../../src/exercise/service.ts");
    const c = anchorageEnded(dayInHand(await blowDay(), { kind: "anchorage" }, false), { outcome: "dragged", killed: 0, cablesLost: 0 });
    expect(c.service!.pending).toBeUndefined();
    expect(c.service!.week!.day).toBe(2);
    expect(c.service!.week!.log[0]).toMatchObject({ how: "in-hand", outcome: "dragged", choice: { kind: "anchorage" } });
    expect(c.service!.evening).toMatch(/^First lieutenant: We rode out the blow at anchor in the cove, sir, but she dragged/);
  });

  it("wrecked, the ship is lost and his career is over; the day is kept as it began, to be gone back to (the user, 2026-12-30)", async () => {
    const { anchorageEnded, dayInHand } = await import("../../src/exercise/service.ts");
    const before = dayInHand(await blowDay(), { kind: "anchorage" }, false);
    const c = anchorageEnded(before, { outcome: "wrecked", killed: 4, cablesLost: 2 });
    expect(c.ended).toMatch(/dismissed the service.*Pelican/); expect(c.service!.evening).toMatch(/ashore.*court martial.*under her lee.*sword/s);
    expect(c.missions["a-particular-service"]).toMatchObject({ attempts: 1, honest: true });
    expect(c.checkpoint!.service!.week!.day).toBe(1); expect(c.checkpoint!.service!.pending).toMatchObject({ choice: { kind: "anchorage" } });
  });
});
