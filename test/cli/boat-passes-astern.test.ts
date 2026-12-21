/**
 * A boat passes astern of a ship under way, and keeps clear of her own (tickets.md, T39). The user's UAT
 * (2026-12-13, seed 90556): hove to, the cutter was sent to take possession of the Deux Frères, which lay
 * nearly dead astern; the sloop then wore onto 045 and came between them. The cutter chased a point beside
 * the ship that kept pace with her, 50 m off and closing to 29 m, for four minutes, until the officer of
 * the watch called "Cutter close aboard". The journal's lines up to "course 045" are the fixture.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readJournal, type JournalRow } from "../../src/cli/journal.ts";
import { replayJournal } from "../../src/cli/journal-replay.ts";
import { norm180, toDeg } from "../../src/core/angles.ts";
import { isSet } from "../../src/ship/ship.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { colours } from "../../src/orders/colours.ts";
import { knownOf } from "../../src/orders/known.ts";

const JOURNAL = join(import.meta.dirname, "..", "fixtures", "journals", "t39-cutter-astern.jsonl");

/** The gap (m) between the boat's centre and the ship's hull, taken as her centreline from stern to bow less half her beam. */
function gapTo(ship: Vessel, boat: Vessel): number {
  const s = ship.ship, h = (s.heading * Math.PI) / 180, half = ship.cls.hull.lwl / 2;
  const fx = Math.sin(h), fy = Math.cos(h);
  const along = Math.max(-half, Math.min(half, (boat.ship.x - s.x) * fx + (boat.ship.y - s.y) * fy));
  return Math.hypot(boat.ship.x - (s.x + fx * along), boat.ship.y - (s.y + fy * along)) - ship.cls.hull.beam / 2;
}

/**
 * The journal was played before T114, when every merchant knew our colours at once and bore up at once. Since T114 each
 * reads them by her own sight and her master ponders first, and the Deux Frères no longer comes within hail before the
 * user's own colours go up (2.8 km off when the cutter is sent, not 420 m). This test is of the boat's steering, so the
 * merchants are held to the old way: our colours known to each that has us in her book, no pause. The scene comes back as
 * it was (she struck at 08:28, 460 m astern when the cutter was sent). And since T143 a master sees through our build at
 * about half a mile and runs: held, as then, to seeing it only within hail.
 */
function asBeforeT114(w: World): void {
  const us = ours(w), flying = colours(us);
  for (const cv of w.convoy?.vessels ?? []) {
    if (cv.role !== "merchant") continue;
    cv.ponder = 0;
    if (cv.master) cv.master.seesAt = 0;
    const v = w.ships.find((x) => x.id === cv.id), k = v && knownOf(v, us.id);
    if (k && flying) (k.made ??= {}).colours = { nation: flying, t: w.t - 600 };
  }
}

describe("a boat sent to a prize astern while her ship gets under way (T39)", () => {
  // The cutter as the user sent her; the jolly boat, hoisted out and sent at the same moments, goes to a prize by
  // the same steering. (The sloop's second cutter has no crew of her own to send.)
  it.each([
    ["first-cutter", null],
    ["jolly-boat", "the jolly boat"],
  ] as const)("%s passes astern of the sloop and reaches the Deux Frères, never close aboard her own ship", (id, boatName) => {
    const swap = (r: JournalRow, line: string): JournalRow => ({ ...r, line, reply: undefined, tier: "lexicon" });
    // T50: since the rudder's drag she closes the convoy a little slower, and the alarm (with the first lieutenant's
    // "Shall I hoist our own?") comes a few seconds after the "yes" that answered it: our colours are ordered outright.
    const rows = readJournal(readFileSync(JOURNAL, "utf8")).map((r) =>
      r.inquiry?.kind === "false-colours" ? { ...swap(r, "hoist our colours"), kind: "order" as const, inquiry: undefined, answer: undefined }
      : !boatName ? r
      : /^put the cutter in the water/.test(r.line) ? swap(r, `hoist out ${boatName}`)
      : /^send the cutter/.test(r.line) ? swap(r, `send ${boatName} to take possession of the deux freres`) : r);
    let closest = Infinity, closestAt = 0, reached = -1, clearAt = -1, irons = 0, worstIrons = 0;
    const seen: string[] = [];
    const observe = (w: World): string[] => {
      asBeforeT114(w);
      knowTheFrenchIn(w); // the journal names the Deux Frères from the start (T144)
      knowTheFrenchIn(w); // the journal names the Deux Frères from the start (T144)
      const me = ours(w), boat = w.ships.find((v) => v.id === id), o = officerOf(w, id);
      if (!boat) return [];
      if (o?.duty === "possessing" && o.clear && clearAt < 0) clearAt = w.t;
      if (clearAt >= 0 && reached < 0) {
        const gap = gapTo(me, boat);
        if (gap < closest) { closest = gap; closestAt = w.t; }
      }
      if (reached < 0 && o && o.duty !== "possessing" && clearAt >= 0) reached = w.t;
      seen.push(`${Math.round(w.t)} ${o?.duty ?? "-"} gap ${gapTo(me, boat).toFixed(0)}`);
      // T42: in irons, the wind within 35° of her bow, no way on her and her head not coming round.
      const b = boat.ship, inIrons = Math.abs(norm180(w.wind.meanDir - b.heading)) < 35 && Math.abs(b.u) < 0.25 && Math.abs(toDeg(b.r)) < 2;
      irons = inIrons && o?.duty === "possessing" && boat.cls.sails.some((x) => isSet(b.sails[x.id]!)) ? irons + 0.5 : 0;
      worstIrons = Math.max(worstIrons, irons);
      return [];
    };
    const r = replayJournal(rows, { every: 0.5, from: 0, extra: 1200, observe }); // observed from the start, for asBeforeT114
    const text = r.lines.join("\n");
    expect(clearAt, seen.join("\n")).toBeGreaterThan(0);
    expect(reached, seen.join("\n")).toBeGreaterThan(0);
    expect(closest, `closest ${closest.toFixed(1)} m at ${closestAt}\n${seen.join("\n")}`).toBeGreaterThanOrEqual(20);
    expect(text).not.toMatch(/(Cutter|[Jj]olly boat) close aboard/);
    expect(worstIrons, "the longest she lay in irons under sail (s)").toBeLessThanOrEqual(5);
  }, 600_000);
});
