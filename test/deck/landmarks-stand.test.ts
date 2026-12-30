/** The pilot's marks stand on the land as the page draws it (the user, 2026-12-29, a picture from the channel: "the ruined church/spire appears to be floating above the land"). The new view smooths the hills, and its trees were stood on them so, but not the marks. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { ours } from "../../src/orders/world.ts";
import { landOf, landPlace } from "../../src/present/land.ts";
import { landmarksSeen } from "../../src/present/landmarks.ts";
import { ground } from "../../tools/deck/src/fine/ground.ts";
import { drawnGround, stoodOn, takenAgo } from "../../tools/deck/src/landmarks3d.ts";
import { meshGround } from "../../tools/deck/src/woods.ts";

const w = pilotsLevel(1), sheet = landOf(w)!;

describe("a mark on the land", () => {
  for (const [view, drawn] of [["the new view", ground(sheet)], ["the older one", meshGround(sheet)]] as const) it(`has its foot on the ground and not above it, wherever she is, in ${view}`, () => {
    for (const along of [-3800, -2100, -1400, -900, -400, 0]) {
      Object.assign(ours(w).ship, onTheLine(along), { heading: PILOTS_LINE }); w.t = 8.1 * 3600;
      const up = drawnGround(drawn, landPlace(w)!), marks = landmarksSeen(w)!; expect(marks).toHaveLength(4);
      for (const m of marks) {
        const s = stoodOn(m, up);
        // All round its foot, for it is broad.
        for (const [e, n] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]] as const) expect(s.foot, `${m.id} from ${along}`).toBeLessThanOrEqual(up(m.dx + e, m.dy + n));
        expect(Math.abs(s.top - m.top), `${m.id}'s top`).toBeLessThan(3); expect(s.foot).toBeGreaterThan(m.foot - 14);
      }
    }
  });
  it("on no drawn land stands as the frame says", () => expect(stoodOn({ dx: 0, dy: 1000, foot: 10, top: 40 }, null)).toMatchObject({ foot: 10 }));
});

describe("how long ago its bearing was taken", () => {
  it("is never less than nothing, though the picture is a moment behind the word", () => { expect(takenAgo(-1)).toBe("just now"); expect(takenAgo(0.4)).toBe("just now"); expect(takenAgo(40)).toBe("40 s ago"); expect(takenAgo(300)).toBe("5 min ago"); });
});
