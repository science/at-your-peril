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
    expect(pickupEnded(withWeek(["erquy"]), "taken-off").missions["a-particular-service"]!.outcome).toBe("gazetted");
  });
  it("a second battery, or a prize as well, is better", () => {
    expect(pickupEnded(withWeek(["erquy", "la-latte"]), "taken-off").missions["a-particular-service"]!.outcome).toBe("distinguished");
    expect(pickupEnded(withWeek(["erquy"], ["privateer"]), "taken-off").missions["a-particular-service"]!.outcome).toBe("distinguished");
  });
  it("taken off with nothing destroyed passes, but is empty", () => {
    expect(pickupEnded(withWeek([]), "taken-off").missions["a-particular-service"]!.outcome).toBe("empty");
  });
  it("left ashore is an attempt, and the night stays ahead", () => {
    const c = pickupEnded(withWeek(["erquy"]), "left-ashore");
    expect(c.missions["a-particular-service"]).toMatchObject({ attempts: 1, honest: true });
    expect(c.missions["a-particular-service"]!.outcome).toBeUndefined();
    expect(c.path[0]).toBe("a-particular-service");
  });
});
