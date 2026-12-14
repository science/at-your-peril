/**
 * A boat passes astern of a ship under way, and keeps clear of her own (tickets.md, T39). The user's UAT
 * (2026-12-13, seed 90556): hove to, the cutter was sent to take possession of the Deux Frères, which lay
 * nearly dead astern; the sloop then wore onto 045 and came between them. The cutter chased a point beside
 * the ship that kept pace with her, 50 m off and closing to 29 m, for four minutes, until the officer of
 * the watch called "Cutter close aboard". The journal's lines up to "course 045" are the fixture.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readJournal, type JournalRow } from "../../src/cli/journal.ts";
import { replayJournal } from "../../src/cli/journal-replay.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";

const JOURNAL = join(import.meta.dirname, "..", "fixtures", "journals", "t39-cutter-astern.jsonl");

/** The gap (m) between the boat's centre and the ship's hull, taken as her centreline from stern to bow less half her beam. */
function gapTo(ship: Vessel, boat: Vessel): number {
  const s = ship.ship, h = (s.heading * Math.PI) / 180, half = ship.cls.hull.lwl / 2;
  const fx = Math.sin(h), fy = Math.cos(h);
  const along = Math.max(-half, Math.min(half, (boat.ship.x - s.x) * fx + (boat.ship.y - s.y) * fy));
  return Math.hypot(boat.ship.x - (s.x + fx * along), boat.ship.y - (s.y + fy * along)) - ship.cls.hull.beam / 2;
}

describe("a boat sent to a prize astern while her ship gets under way (T39)", () => {
  // The cutter as the user sent her; the jolly boat, hoisted out and sent at the same moments, goes to a prize by
  // the same steering. (The sloop's second cutter has no crew of her own to send.)
  it.each([
    ["first-cutter", null],
    ["jolly-boat", "the jolly boat"],
  ] as const)("%s passes astern of the sloop and reaches the Deux Frères, never close aboard her own ship", (id, boatName) => {
    const swap = (r: JournalRow, line: string): JournalRow => ({ ...r, line, reply: undefined, tier: "lexicon" });
    const rows = readJournal(readFileSync(JOURNAL, "utf8")).map((r) =>
      !boatName ? r
      : /^put the cutter in the water/.test(r.line) ? swap(r, `hoist out ${boatName}`)
      : /^send the cutter/.test(r.line) ? swap(r, `send ${boatName} to take possession of the deux freres`) : r);
    let closest = Infinity, closestAt = 0, reached = -1, clearAt = -1;
    const seen: string[] = [];
    const observe = (w: World): string[] => {
      const me = ours(w), boat = w.ships.find((v) => v.id === id), o = officerOf(w, id);
      if (!boat) return [];
      if (o?.duty === "possessing" && o.clear && clearAt < 0) clearAt = w.t;
      if (clearAt >= 0 && reached < 0) {
        const gap = gapTo(me, boat);
        if (gap < closest) { closest = gap; closestAt = w.t; }
      }
      if (reached < 0 && o && o.duty !== "possessing" && clearAt >= 0) reached = w.t;
      seen.push(`${Math.round(w.t)} ${o?.duty ?? "-"} gap ${gapTo(me, boat).toFixed(0)}`);
      return [];
    };
    const r = replayJournal(rows, { every: 5, from: 2200, extra: 1200, observe });
    const text = r.lines.join("\n");
    expect(clearAt, seen.join("\n")).toBeGreaterThan(0);
    expect(reached, seen.join("\n")).toBeGreaterThan(0);
    expect(closest, `closest ${closest.toFixed(1)} m at ${closestAt}\n${seen.join("\n")}`).toBeGreaterThanOrEqual(20);
    expect(text).not.toMatch(/(Cutter|[Jj]olly boat) close aboard/);
  }, 600_000);
});
