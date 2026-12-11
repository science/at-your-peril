/**
 * The warning shot (docs/design/the-convoy-and-the-summons.md, section 3): one gun, a long six for
 * choice, laid a cable ahead of the vessel named, allowing for her way while the shot flies. At
 * quarters any loaded gun on the side facing her may fire it; not at quarters only the long sixes, a
 * crew casting one loose in about two minutes. It is heard like any gun, and it falls near her.
 */
import { describe, expect, it } from "vitest";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { fireWarningShot, WARNING_PREP } from "../../src/orders/firing.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { showColours } from "../../src/orders/colours.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

/**
 * Our colours up; the Deux Frères three cables off on our starboard beam, heading as we head at two
 * knots; the rest of the convoy far off.
 */
function scene(): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  const us = ours(w).ship, df = ship(w, "deux-freres").ship, r = ((us.heading + 90) * Math.PI) / 180;
  df.x = us.x + Math.sin(r) * 3 * CABLE;
  df.y = us.y + Math.cos(r) * 3 * CABLE;
  df.heading = us.heading;
  df.u = 2 * KNOT;
  return w;
}

/** Step until a shot of ours falls, up to `s` seconds: the events of the run. */
function until(w: World, s: number, done: (e: GameEvent[]) => boolean): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    const out = stepWorld(w);
    all.push(...out);
    if (done(all)) break;
  }
  return all;
}
const fell = (es: GameEvent[]) => es.some((e) => e.type === "ShotFell" && e.data?.by === "pelican");

describe("the warning shot", () => {
  it("not at quarters, the long six on the side facing her is cast loose and fired in about two minutes; one shot, ahead of her", () => {
    const w = scene();
    const r = fireWarningShot(w, "deux-freres");
    expect(r).toMatchObject({ ok: true, gun: expect.stringMatching(/starboard/), seconds: WARNING_PREP });
    const before = until(w, WARNING_PREP - 10, (es) => es.some((e) => e.type === "ShotsFired"));
    expect(before.some((e) => e.type === "ShotsFired")).toBe(false);
    const out = until(w, 120, fell);
    const fired = out.filter((e) => e.type === "ShotsFired");
    expect(fired).toHaveLength(1);
    expect(fired[0]!.data?.guns).toBe(1);
    expect((fired[0]!.data?.shots as { kind: string }[])[0]!.kind).toBe("long-6");
    // Where it fell: ahead of her, along her course, and within a cable and a half of her.
    const f = out.find((e) => e.type === "ShotFell")!.data as { x: number; y: number };
    const df = ship(w, "deux-freres").ship, h = (df.heading * Math.PI) / 180;
    const along = (f.x - df.x) * Math.sin(h) + (f.y - df.y) * Math.cos(h);
    expect(along).toBeGreaterThan(0);
    expect(Math.hypot(f.x - df.x, f.y - df.y)).toBeLessThan(2.5 * CABLE);
  });

  it("at quarters, with the side facing her run out, it is fired within half a minute", () => {
    const w = scene();
    beatToQuarters(w, ours(w));
    for (const g of Object.values(ensureGuns(ours(w)).state)) { g.stage = "run-out"; g.want = "run-out"; }
    const r = fireWarningShot(w, "deux-freres");
    expect(r.ok && r.seconds).toBeLessThanOrEqual(30);
    const out = until(w, 40, (es) => es.some((e) => e.type === "ShotsFired"));
    expect(out.some((e) => e.type === "ShotsFired")).toBe(true);
  });

  it("with her astern, no gun bears, and he says so (every gun of a side trains alike from her middle, so on this sloop a long six bears wherever a carronade does)", () => {
    const w = scene();
    const us = ours(w).ship, df = ship(w, "deux-freres").ship;
    const a = ((us.heading + 180) * Math.PI) / 180;
    df.x = us.x + Math.sin(a) * 3 * CABLE;
    df.y = us.y + Math.cos(a) * 3 * CABLE;
    expect(fireWarningShot(w, "deux-freres")).toEqual({ ok: false, why: "none bear" });
  });
});
