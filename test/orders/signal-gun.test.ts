/**
 * A gun to leeward, or to windward (the-convoy-orders.md, 6): a gun fired with no shot, the period's sign
 * of friendship to leeward and a challenge to windward. Under French colours, while the brig's private
 * signal stands, a gun to leeward is a ruse that buys time.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { stepConvoy } from "../../src/orders/convoy.ts";
import { showColours } from "../../src/orders/colours.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { fireSignalGun, SIGNAL_GUN_PREP, SIGNAL_GUN_QUARTERS, stepSignalGun } from "../../src/orders/signal-gun.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const look = (w: World, events: GameEvent[] = []): GameEvent[] => { w.convoy!.nextLook = 0; return stepConvoy(w, events); };

/** The brig `at` off on our starboard beam, the rest far off. */
function scene(at = 0.8 * NAUTICAL_MILE): World {
  const w = createFirstCommand(1);
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  for (const [id, out] of [["vigilante", at], ["sainte-anne", at + CABLE]] as const) {
    const p = bodyToWorld(ours(w).ship, 0, out);
    ship(w, id).ship.x = p.x;
    ship(w, id).ship.y = p.y;
  }
  return w;
}

/** Run the world until the gun is fired; its event. */
function untilFired(w: World): GameEvent {
  for (let i = 0; i < 400; i++) {
    const e = stepWorld(w).find((x) => x.type === "SignalGunFired");
    if (e) return e;
  }
  throw new Error("the gun was never fired");
}

describe("a gun to leeward or to windward", () => {
  it("is fired by the gunner in a minute, at once at quarters, with one round of powder and no shot", () => {
    const w = scene();
    const powder = ensureGuns(ours(w)).powder!.left;
    expect(fireSignalGun(w, "leeward")).toEqual({ ok: true, seconds: SIGNAL_GUN_PREP });
    expect(fireSignalGun(w, "windward")).toEqual({ ok: false, why: "one already" });
    expect(stepSignalGun(w)).toEqual([]);
    const t0 = w.t;
    const e = untilFired(w);
    expect(e.t - t0).toBeCloseTo(SIGNAL_GUN_PREP, 0);
    expect(e.data).toMatchObject({ to: "leeward" });
    expect(["larboard", "starboard"]).toContain(e.data!.side);
    expect(ensureGuns(ours(w)).powder!.left).toBe(powder - 1);
    expect(describeEvent(e, w)).toMatch(/^First lieutenant: The gun to leeward, sir\.$/);

    const q = scene();
    beatToQuarters(q, ours(q));
    expect(fireSignalGun(q, "windward")).toEqual({ ok: true, seconds: SIGNAL_GUN_QUARTERS });
  });

  it("to windward is heard as any gun: every French vessel within hearing knows the sloop an enemy; it is no firing under false colours", () => {
    const w = scene();
    showColours(ours(w), "french");
    const gun: GameEvent = { t: w.t, type: "SignalGunFired", significance: 1, data: { to: "windward", side: "starboard" } };
    look(w, [gun]);
    expect(cv(w, "vigilante").believes).toBe("enemy");
    expect(w.convoy!.firedUnderFalseColours).toBe(false);
  });

  it("to leeward under French colours, with no challenge, tells the French nothing", () => {
    const w = scene(1.5 * NAUTICAL_MILE);
    showColours(ours(w), "french");
    look(w, [{ t: w.t, type: "SignalGunFired", significance: 1, data: { to: "leeward", side: "larboard" } }]);
    expect(cv(w, "vigilante").believes).toBe("friend");
    expect(w.convoy!.firedUnderFalseColours).toBe(false);
  });

  it("to leeward under our own colours, or none, is heard as a gun", () => {
    const w = scene(3 * NAUTICAL_MILE);
    showColours(ours(w), "none");
    look(w, [{ t: w.t, type: "SignalGunFired", significance: 1, data: { to: "leeward", side: "larboard" } }]);
    expect(cv(w, "vigilante").believes).toBe("enemy");
  });

  it("to leeward under French colours while the private signal stands: a ruse that buys a minute, with no flags of ours", () => {
    const w = scene();
    showColours(ours(w), "french");
    look(w);
    const c = w.convoy!.challenge!;
    const due = c.due;
    const out = look(w, [{ t: w.t, type: "SignalGunFired", significance: 1, data: { to: "leeward", side: "larboard" } }]);
    expect(c.due).toBe(due + 60);
    expect(c.ruses).toEqual(["gun"]);
    expect(hoistsOf(ours(w)).some((h) => h.kind === "muddle")).toBe(false);
    const e = out.find((x) => x.type === "GunRuse")!;
    expect(describeEvent(e, w)).toBe("Signal midshipman: She's taken our gun for a friend's, sir: her glass is off us a while. That's another minute.");
    expect(cv(w, "vigilante").believes).toBe("friend");
  });
});
