/**
 * A harbour looked into is drawn as the rule of sight has it (docs/design/the-captain-aloft.md): the bay goes to the page in blocks of 200 m, each at its highest point, and over the low land before Bréhat such blocks hid
 * the hull of a lugger that the game said was in sight.
 */
import { describe, expect, it } from "vitest";
import { lookInLevel, LOOK_HARBOURS } from "../../src/cli/look-in-level.ts";
import { curvatureDrop } from "../../src/core/horizon.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { thingSeen } from "../../src/orders/harbour-look.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { eyeOf } from "../../src/orders/clarity.ts";
import { landOf, landPlace } from "../../src/present/land.ts";
import { ground } from "../../tools/deck/src/fine/ground.ts";
import { meshGround } from "../../tools/deck/src/woods.ts";

const look = (h: string) => lookInLevel(h, 1, { day: 3, t: 7200, wind: { from: 250, kn: 10 }, contents: { guns: true, soldiers: 1, lying: "privateer" } });

describe("the land of a harbour looked into", () => {
  it.each(LOOK_HARBOURS)("%s: a vessel whose hull is in sight from the masthead shows it in the picture, in both views", (h) => {
    const w = look(h); goTo(w, "aloft"); for (let i = 0; i < 480; i++) stepWorld(w);
    const me = ours(w), v = w.look!.things.find((t) => t.id === "vessel")!, seen = thingSeen(w, v)!, sheet = landOf(w)!, at = landPlace(w)!, eye = eyeOf(me, "masthead");
    if (!seen?.plain) return;
    const east = v.x - me.ship.x, north = v.y - me.ship.y, d = Math.hypot(east, north), to = 2.5 - curvatureDrop(d);
    for (const [view, of] of [["older", meshGround(sheet)], ["new", ground(sheet)]] as const) for (let m = 100; m < d - 100; m += 20) {
      const k = m / d, land = of(east * k - at.dx, north * k - at.dy) - at.tide - curvatureDrop(m);
      expect(land, `${view} view, ${m} m off of ${Math.round(d)}`).toBeLessThan(eye + (to - eye) * k);
    }
  });

  it("over the low land of Bréhat, where her hull opens and shuts as she drifts, no hull is made out that the picture hides", () => {
    for (const hour of [9, 10, 13, 15]) {
      const w = lookInLevel("brehat", 1, { day: 3, t: (hour - 8) * 3600, wind: { from: 250, kn: 10 }, contents: { guns: true, soldiers: 1, lying: "privateer" } }), sheet = landOf(w)!, v = w.look!.things.find((t) => t.id === "vessel")!; goTo(w, "aloft");
      for (let i = 1; i <= 2400; i++) { stepWorld(w); if (i < 360 || i % 60 || !thingSeen(w, v)?.plain) continue;
        const me = ours(w), at = landPlace(w)!, eye = eyeOf(me, "masthead"), east = v.x - me.ship.x, north = v.y - me.ship.y, d = Math.hypot(east, north), of = meshGround(sheet); let hides = 0;
        for (let m = 100; m < d - 100; m += 20) { const z = of(east * m / d - at.dx, north * m / d - at.dy) - at.tide; if (z > 0) hides = Math.max(hides, eye + (z - curvatureDrop(m) - eye) * d / m + curvatureDrop(d)); }
        expect(hides, `${hour} h, ${i / 120} min`).toBeLessThan(2); }
    }
  });
  it("is no great thing to send, and the bay's own sheet is as it was", () => {
    const w = look("brehat"), sheet = landOf(w)!, bay = landOf({ ...w, look: undefined } as typeof w)!;
    expect(sheet.beach).toBeDefined(); expect(bay.beach).toBeUndefined(); expect(landOf(w)).toBe(sheet);
    expect(sheet.height).toEqual(bay.height); expect(JSON.stringify(sheet).length).toBeLessThan(JSON.stringify(bay).length + 500_000);
  });
});
