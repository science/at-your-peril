/** The first command's written orders on deck (docs/design/all-on-the-page.md, P1): the career's pages' words, and a level's as every other mission's are. */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { introPages } from "../../src/exercise/intro.ts";
import { MISSIONS } from "../../src/exercise/missions.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { writtenOrders } from "../../src/present/written-orders.ts";

/** Every level that a mission of the career is played in: each mission's own, and the parts of the second. */
const LEVELS = [...new Set([...Object.values(MISSIONS).flatMap((m) => (m.level ? [m.level] : [])), "landing", "pickup", "anchorage", "raid", "raid-night"])];

describe("a mission's written orders", () => {
  it.each(LEVELS)("%s has them, from somebody, and an aim before the clock has run", (level) => {
    const w = SCENARIOS[level]!.create(1), o = writtenOrders(w)!;
    expect(o.from).toMatch(/^(Admiral|Commodore|Captain)/);
    expect(o.parts.length).toBeGreaterThan(1);
    expect(chartFrame(w).written!.aim).toMatch(/\w+ \w+/);
  });

  it("the first command's are Sir Edmund's, word for word as his pages have them", () => {
    const page = introPages(newCareer("Jack Morrow")).find((p) => p.title === "Your orders")!.lines.join(" ").replace(/\s+/g, " ");
    const s = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: "off" });
    const o = writtenOrders(s.clock.world)!;
    expect(page).toContain(o.parts.map((p) => p.text.split("\n\n")[0]).join(" "));
    expect(execute(s, "orders").join("\n")).toMatch(/YOUR ORDERS \(from Admiral Sir Edmund Carrow.*cruise between the Île de Batz.*at your peril.*8th of October/s);
    execute(s, "wait 1");
    expect(execute(s, "status").join("\n")).toMatch(/Aim: Beat the convoy's escorts/);
  });

  it("the aim goes with the day: an escort beaten, and then both", () => {
    const w = SCENARIOS["first-command"]!.create(1), aim = () => chartFrame(w).written!.aim;
    const [a, b] = w.convoy!.vessels.filter((v) => v.role === "escort").map((v) => w.ships.find((x) => x.id === v.id)!);
    a!.rulings = { beaten: true } as never;
    expect(aim()).toMatch(/the other of her escorts/);
    b!.rulings = { beaten: true } as never;
    expect(aim()).toMatch(/make for port/);
  });
});
