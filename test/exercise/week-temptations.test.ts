/**
 * Temptations and what the captain learns (docs/design/the-week.md, models 7 and 8; WK8).
 */
import { describe, expect, it } from "vitest";
import { createWeek, type Temptation, type Week } from "../../src/exercise/week.ts";
import { morningChoices, morningReport, reportDay } from "../../src/exercise/week-day.ts";
import { REST } from "../../src/exercise/week-attention.ts";

function westerly(seed = 1): Week {
  const w = createWeek(seed);
  w.weather = w.weather.map(() => ({ from: 270, force: 4 }));
  return w;
}

/** A week with one temptation, placed by hand. */
function tempted(t: Omit<Temptation, "state">, seed = 1): Week {
  const w = westerly(seed);
  w.temptations = [{ ...t, state: "there" }];
  return w;
}

const PRIVATEER = { id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay" } as const;

describe("the week's temptations", () => {
  it("are drawn by its seed, each in one of its own places, none in the same harbour", () => {
    expect(createWeek(3).temptations).toEqual(createWeek(3).temptations);
    const places = { convoy: ["le-legue", "erquy"], privateer: ["saint-quay", "brehat"], "gun-boat": ["saint-quay", "le-legue", "erquy", "brehat"] };
    let any = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const ts = createWeek(seed).temptations;
      any += ts.length;
      for (const t of ts) {
        expect(places[t.kind]).toContain(t.harbour);
        expect(t.known).toBeUndefined();
      }
      expect(new Set(ts.map((t) => t.harbour)).size).toBe(ts.length);
    }
    expect(any).toBeGreaterThan(50);
  });

  it("is not offered until known; looking into her harbour finds her, and she is offered the next morning", () => {
    const w = tempted(PRIVATEER);
    expect(morningChoices(w).some((c) => c.kind === "take")).toBe(false);
    const r = reportDay(w, { kind: "look", district: "saint-quay", harbour: "saint-quay" });
    expect(r.words).toMatch(/a privateer lugger at anchor/);
    expect(w.temptations[0]!.known).toBe(1);
    expect(morningChoices(w)).toContainEqual({ kind: "take", district: "saint-quay", temptation: "privateer" });
    expect(morningReport(w).join(" ")).toMatch(/a privateer lugger at anchor in Saint-Quay/);
  });

  it("a privateer left to the officers is cut out some days and not others; taken, she is a prize and noise in her district", () => {
    let taken = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const w = tempted(PRIVATEER, seed);
      w.temptations[0]!.known = 1;
      const before = w.attention["saint-quay"];
      const r = reportDay(w, { kind: "take", district: "saint-quay", temptation: "privateer" });
      if (r.outcome === "taken") {
        taken++;
        expect(w.temptations[0]!.state).toBe("taken");
        expect(w.prizes).toEqual(["privateer"]);
        expect(w.attention["saint-quay"]).toBeGreaterThan(before);
      } else expect(w.temptations[0]!.state).toBe("there");
    }
    expect(taken).toBeGreaterThan(20);
    expect(taken).toBeLessThan(90);
  });

  it("the convoy under a corvette's guard: the officers will not, the orders forbid it, and the first lieutenant says so", () => {
    const w = tempted({ id: "convoy", kind: "convoy", district: "saint-brieuc", harbour: "le-legue" });
    w.temptations[0]!.known = 1;
    const r = reportDay(w, { kind: "take", district: "saint-brieuc", temptation: "convoy" });
    expect(r.outcome).toBe("avoided");
    expect(r.words).toMatch(/orders/);
    expect(w.temptations[0]!.state).toBe("there");
  });
});

describe("what the captain learns", () => {
  it("a fisherman questioned, some days, says where the soldiers have gone, in words and never the number", () => {
    let told = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const w = westerly(seed);
      w.attention.brehat = 0.8;
      const r = reportDay(w, { kind: "look", district: "saint-quay", harbour: "saint-quay" });
      if (/fisherman/.test(r.words)) {
        told++;
        expect(r.words).toMatch(/soldiers .*Bréhat|Bréhat.*soldiers/);
        expect(w.known).toContainEqual(expect.objectContaining({ day: 1, how: "fisherman" }));
        expect(r.words).not.toMatch(/\d\.\d/);
      }
    }
    expect(told).toBeGreaterThan(5);
    expect(told).toBeLessThan(40);
  });

  it("the coast at its ordinary watch: the fisherman has seen no soldiers, unless he says what is not so (week-stand.test.ts)", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const w = westerly(seed);
      const r = reportDay(w, { kind: "look", district: "saint-quay", harbour: "binic" });
      if (/fisherman/.test(r.words) && !w.known.some((k) => k.false)) expect(r.words).toMatch(/no soldiers/);
    }
    expect(REST).toBe(0.2);
  });
});
