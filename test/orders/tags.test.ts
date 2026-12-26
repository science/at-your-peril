/**
 * T150 (the user's interview, 2026-12-20): every sail not known by name gets a letter, in the order she is first
 * sighted; never used again in one game; shown while she is neither named nor supposed (docs/design/strange-sails-lettered.md).
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { tagLetter, tagShown } from "../../src/orders/known.ts";
import { ours } from "../../src/orders/world.ts";

describe("the letters (T150)", () => {
  it("run A, B, C, D, F...: the compass points, I, O and X skipped; then doubled", () => {
    expect(Array.from({ length: 19 }, (_, i) => tagLetter(i)).join("")).toBe("ABCDFGHJKLMPQRTUVYZ");
    expect(tagLetter(19)).toBe("AA");
    expect(tagLetter(20)).toBe("BB");
  });

  it("each stranger in our book has one, in the order first sighted, none twice; a sail named shows none", () => {
    const s = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
    execute(s, "wait 100");
    const w = s.clock.world, list = Object.values(ours(w).known!.list).filter((k) => k.kind === "vessel" && k.tag);
    expect(list.length).toBeGreaterThan(2);
    const byFirst = [...list].sort((a, b) => a.first.t - b.first.t || a.tag!.length - b.tag!.length || a.tag!.localeCompare(b.tag!));
    expect(byFirst.map((k) => k.tag)).toEqual(byFirst.map((_, i) => tagLetter(i)));
    const k = list[0]!;
    expect(tagShown(k)).toBe(k.tag);
    k.named = true;
    expect(tagShown(k)).toBeNull();
    k.named = false; k.supposed = "vigilante";
    expect(tagShown(k)).toBeNull();
    // A supposed name dropped brings her letter back.
    delete k.supposed;
    expect(tagShown(k)).toBe(k.tag);
  });

  it("our own boats and the vessels known from the start have none", () => {
    const s = createSession(SCENARIOS["hoy"]!.create(1), { scenario: "hoy", seed: 1, autoPause: false });
    execute(s, "wait 5");
    expect(Object.values(ours(s.clock.world).known!.list).filter((k) => k.tag)).toEqual([]);
  });
});

describe("the letters on the pages' frames (T150)", () => {
  it("the captain's frame, the chart's pencil and the god view carry her letter while it is shown", async () => {
    const { captainFrame } = await import("../../src/present/captain-frame.ts");
    const { chartFrame } = await import("../../src/present/chart-frame.ts");
    const { snapshot } = await import("../../src/inspect/frame.ts");
    const s = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
    execute(s, "wait 100");
    const w = s.clock.world, book = ours(w).known!.list;
    const tagOf = (id: string) => { const k = book[id]; return k ? tagShown(k) : null; };
    const pov = captainFrame(w);
    const things = [...pov.things.filter((t) => t.kind === "vessel"), ...pov.reported, ...pov.ghosts];
    expect(things.some((t) => t.tag)).toBe(true);
    for (const t of things) expect(t.tag ?? null).toBe(tagOf(t.id));
    const god = snapshot(w).ships.slice(1);
    expect(god.some((f) => f.tag)).toBe(true);
    for (const f of god) expect(f.tag ?? null).toBe(tagOf(f.id));
    // The master pencils what is seen while the captain is below.
    execute(s, "resume"); // the walk takes time (T231)
    execute(s, "go below");
    execute(s, "wait 30");
    const pencil = chartFrame(w)!.pencil.filter((m) => m.kind === "vessel");
    expect(pencil.length).toBeGreaterThan(0);
    for (const m of pencil) expect(m.tag ?? null).toBe(tagOf(m.of));
  });
});
