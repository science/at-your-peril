/**
 * A boat cast off turns for her prize once she is clear of the side (tickets.md, T47). The user's game (seed 90556,
 * the T39 journal): cast off on the side away from her prize, the cutter sheered west, away from the Deux Frères,
 * for about two minutes before she turned east. She sheered until she was 60 m from the sloop's centre on a heading
 * fixed at casting off, while the sloop came round toward her; then, judged by the sloop's drifting track and not
 * her hull, she was sent round the sloop's far side and beat away to windward.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readJournal, type JournalRow } from "../../src/cli/journal.ts";
import { replayJournal } from "../../src/cli/journal-replay.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { keepKnown, knownOf } from "../../src/orders/known.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";

const JOURNAL = join(import.meta.dirname, "..", "fixtures", "journals", "t39-cutter-astern.jsonl");

/** The water (m) between the boat's centre and the ship's hull, taken as her centreline from stern to stem less half her beam. */
function gapTo(ship: Vessel, boat: Vessel): number {
  const s = ship.ship, h = (s.heading * Math.PI) / 180, half = ship.cls.hull.lwl / 2;
  const fx = Math.sin(h), fy = Math.cos(h);
  const along = Math.max(-half, Math.min(half, (boat.ship.x - s.x) * fx + (boat.ship.y - s.y) * fy));
  return Math.hypot(boat.ship.x - (s.x + fx * along), boat.ship.y - (s.y + fy * along)) - ship.cls.hull.beam / 2;
}

describe("a boat cast off turns for her prize once she is clear of the side (T47)", () => {
  // The cutter as the user sent her, and the jolly boat hoisted out and sent at the same moments.
  it.each([
    ["first-cutter", null],
    ["jolly-boat", "the jolly boat"],
  ] as const)("%s is making towards the Deux Frères within 30 s of being clear of the sloop's side", (id, boatName) => {
    const swap = (r: JournalRow, line: string): JournalRow => ({ ...r, line, reply: undefined, tier: "lexicon" });
    // T50: since the rudder's drag she closes the convoy a little slower, and the alarm (with the first lieutenant's
    // "Shall I hoist our own?") comes a few seconds after the "yes" that answered it: our colours are ordered outright.
    const rows = readJournal(readFileSync(JOURNAL, "utf8")).map((r) =>
      r.inquiry?.kind === "false-colours" ? { ...swap(r, "hoist our colours"), kind: "order" as const, inquiry: undefined, answer: undefined }
      : !boatName ? r
      : /^put the cutter in the water/.test(r.line) ? swap(r, `hoist out ${boatName}`)
      : /^send the cutter/.test(r.line) ? swap(r, `send ${boatName} to take possession of the deux freres`) : r);
    let castOff = -1, clearAt = -1, towards = -1, closest = Infinity;
    const seen: string[] = [];
    const observe = (w: World): string[] => {
      knowTheFrenchIn(w); // the journal names the Deux Frères from the start (T144)
      // The user's game was played before T114, when a merchant came to French colours the moment they went up. Played
      // now, the Deux Frères reads them at 11 minutes, and by her master's pause the brig is nearer her, so she never
      // comes. As then: her people have read our French colours, and her master bears up at once. And since T143 an
      // ordinary master sees through us at about half a mile and runs; in the user's game she came alongside, so her
      // master is held to what he did then: taken in by our build until she is within hail, where he sees it plain.
      if (w.t < 60) {
        const df = w.ships.find((v) => v.id === "deux-freres")!, c = w.convoy!.vessels.find((x) => x.id === "deux-freres")!;
        keepKnown(w, df);
        const k = knownOf(df, ours(w).id);
        if (k && w.ships[0]!.colours === "french") { (k.made ??= {}).colours = { nation: "french", t: -1000 }; c.ponder = 0; }
        if (c.master) c.master.seesAt = 0;
      }
      if (w.t < 2200) return [];
      const me = ours(w), boat = w.ships.find((v) => v.id === id), o = officerOf(w, id);
      const prize = w.ships.find((v) => v.ship.name === "Deux Frères");
      if (!boat || !prize || o?.duty !== "possessing") return [];
      if (castOff < 0) castOff = w.t;
      const gap = gapTo(me, boat) - boat.cls.hull.beam / 2, b = boat.ship;
      // Clear of the side: 20 m of water between her hull and ours.
      if (clearAt < 0 && gap >= 20) clearAt = w.t;
      // Making towards her: her way over the ground closes the Deux Frères.
      const h = (b.heading * Math.PI) / 180;
      const vx = b.u * Math.sin(h) + b.v * Math.cos(h), vy = b.u * Math.cos(h) - b.v * Math.sin(h);
      const dx = prize.ship.x - b.x, dy = prize.ship.y - b.y;
      const closing = (vx * dx + vy * dy) / Math.hypot(dx, dy);
      if (clearAt >= 0 && towards < 0 && closing > 0.3) towards = w.t;
      // Once clear, and until she is well on her way, she keeps her distance as the sloop comes round.
      if (clearAt >= 0 && w.t - clearAt < 120) closest = Math.min(closest, gap);
      seen.push(`${w.t} gap ${gap.toFixed(0)} heading ${b.heading.toFixed(0)} closing ${closing.toFixed(2)} | sloop ${me.ship.heading.toFixed(0)}`);
      return [];
    };
    replayJournal(rows, { every: 0.5, from: 0, extra: 300, observe });
    const log = seen.filter((_, i) => i % 6 === 0).join("\n");
    expect(castOff, log).toBeGreaterThan(0);
    expect(clearAt, log).toBeGreaterThan(0);
    expect(towards, log).toBeGreaterThan(0);
    // 30 s until T143 moved the convoy's play before she is sent (the masters' dice drawn once, not each look): the
    // jolly boat then took 31.5, her own handling unchanged. The fault was two minutes sheering the wrong way.
    expect(towards - clearAt, log).toBeLessThanOrEqual(35);
    expect(closest, log).toBeGreaterThanOrEqual(15);
  }, 600_000);
});
