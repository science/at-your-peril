/**
 * The lee room widened by the master's doubt (J7 4, agreed with 75, 2026-12-18): heaving to off a place in the orders,
 * the room he wants to leeward is LEE_ROOM (or LEE_ROOM_READY where she is to anchor) and half his doubt of her place,
 * at most a mile (doubtMargin).
 */
import { describe, expect, it } from "vitest";
import { ANCHORAGE, anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { beginReckoning, doubtMargin } from "../../src/orders/dead-reckoning.ts";
import { leeRoomPoint } from "../../src/orders/pilotage.ts";
import { ours } from "../../src/orders/world.ts";

describe("the lee room, and his doubt", () => {
  it("in the level's westerly, he lies further out toward the cove's mouth when he is less sure of her place", () => {
    const off = (doubt: number) => {
      const w = anchorageLevel(1), v = ours(w);
      beginReckoning(w);
      w.reckoned!.doubt = { t: w.t, base: doubt, run: 0, by: { kind: "start" } };
      if (doubt) expect(doubtMargin(w)).toBe(doubt / 2);
      const p = leeRoomPoint(w, v, ANCHORAGE);
      return Math.hypot(p.x - ANCHORAGE.x, p.y - ANCHORAGE.y);
    };
    expect(off(1200)).toBeGreaterThan(off(0) + 2 * 185);
  });
});
