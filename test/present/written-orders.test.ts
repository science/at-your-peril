/** The captain's written orders as the page has them (docs/design/all-on-the-page.md, P1; the user's UAT, 2026-12-26): whole, in parts with a heading each, and from the first moment. */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { writtenOrders } from "../../src/present/written-orders.ts";

const LEVELS = ["landing", "pickup", "landing-patrol", "pilots-channel", "cliff-path", "pickup-watched", "false-lights", "called-on-deck", "boarders", "boarders-repel", "hand-to-hand", "picket", "anchorage", "raid", "raid-night"];

describe("the written orders on the page", () => {
  it.each(LEVELS)("%s: every paragraph has its heading, no two alike, and nothing that `orders` prints is left out", (name) => {
    const w = SCENARIOS[name]!.create(1), o = writtenOrders(w)!, lo = w.levelOrders!;
    expect(o.from).toBe(lo.from);
    expect(o.parts.map((p) => p.text)).toEqual(lo.lines);
    expect(new Set(o.parts.map((p) => p.head)).size).toBe(lo.lines.length);
    for (const p of o.parts) { expect(p.head.length).toBeGreaterThan(3); expect(p.head.length).toBeLessThan(34); }
    const printed = execute(createSession(w, { scenario: name, seed: 1, autoPause: "off" }), "orders").join("\n");
    for (const p of [...o.parts, ...(o.notes ?? [])]) expect(printed).toContain(p.text);
    expect(o.notes).toEqual(lo.notes);
  });

  it("are on the chart's frame with the aims before the clock has run", () => {
    const f = chartFrame(SCENARIOS["pilots-channel"]!.create(1));
    expect(f.written!.parts.length).toBeGreaterThan(2);
    // What he is ordered to do is one thing, and how he stands and what he has to go by another (the user, 2026-12-28).
    const order = f.written!.parts.map((p) => p.text).join(" "), notes = f.written!.notes!.map((p) => p.text).join(" ");
    expect(order).toMatch(/required and directed.*at your peril.*Given under my hand/s); expect(order).not.toMatch(/degrees|spire/);
    expect(notes).toMatch(/down in your cabin.*tide tables.*Renouf.*ruined spire/s);
    expect(f.orders.flatMap((s) => s.parts.map((p) => p.words)).join()).toMatch(/pilot's marks/);
  });

  it("of a trial are whole too, and a level with none has none", () => {
    expect(writtenOrders(SCENARIOS["triangle"]!.create(1, { par: false }))!.parts.map((p) => p.text).join(" ")).toMatch(/Port Admiral.*required and directed/s);
    expect(writtenOrders(SCENARIOS["sail-drill"]!.create(1))).toBeNull();
  });
});
