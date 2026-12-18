/**
 * Free fire and range limits (T96 item 4, the user's UAT of the first command): "fire as they bear on any enemy" has each
 * side fire at the nearest armed enemy its guns bear on, not only the guns' target; "fire only within effective range"
 * holds each gun till she is within its good work with the shot it holds (gun-range.ts, `shotRange`).
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { fireAsTheyBear, setGunTarget, type Shot } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

function run(w: World, s: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + s; w.t < end;) out.push(...stepWorld(w));
  return out;
}
const shots = (events: GameEvent[]): Shot[] => events.filter((e) => e.type === "ShotsFired").flatMap((e) => e.data!.shots as Shot[]);

/** The Pelican at quarters, both sides run out, with the Vigilante `starboard` cables on her starboard beam and the Furet `larboard` on her larboard, both idle. */
function between(starboard: number, larboard?: number): World {
  const w = createFirstCommand(1);
  const keep = larboard === undefined ? ["vigilante"] : ["vigilante", "furet"];
  for (const v of w.ships.slice(1)) if (!keep.includes(v.id)) v.ship.x += 100_000;
  const us = ours(w);
  for (const id of keep) {
    w.convoy!.vessels.find((x) => x.id === id)!.believes = "enemy";
    captainOf(w.ships.find((v) => v.id === id)!)!.fighting = false;
  }
  us.colours = "british";
  beatToQuarters(w);
  run(w, CLEAR_FOR_ACTION + 1);
  const place = (id: string, cables: number) => {
    const at = bodyToWorld(us.ship, 0, cables * CABLE), v = w.ships.find((x) => x.id === id)!;
    Object.assign(v.ship, { x: at.x, y: at.y, heading: us.ship.heading });
  };
  place("vigilante", starboard);
  if (larboard !== undefined) place("furet", -larboard);
  runOut(w, "starboard");
  runOut(w, "larboard");
  setGunTarget(w, "vigilante");
  return w;
}

describe("fire only within effective range", () => {
  it("four cables off: as they bear the carronades fire; within effective range they hold, beyond their good work", () => {
    const free = between(4);
    fireAsTheyBear(free);
    const any = shots(run(free, 90)).filter((s) => s.kind.startsWith("carronade"));
    expect(any.length).toBeGreaterThan(0);

    const held = between(4);
    fireAsTheyBear(held, ours(held), { within: "effective" });
    expect(shots(run(held, 90)).filter((s) => s.kind.startsWith("carronade"))).toEqual([]);
  });

  it("two cables off, within it: they fire", () => {
    const w = between(2);
    fireAsTheyBear(w, ours(w), { within: "effective" });
    expect(shots(run(w, 90)).length).toBeGreaterThan(0);
  });

  it("the first lieutenant does not say she is beyond our good work: the captain has said to hold till she is within it", () => {
    const w = between(4);
    fireAsTheyBear(w, ours(w), { within: "effective" });
    run(w, 65);
    expect(w.officers.inquiry?.kind).not.toBe("beyond-good-work");
  });
});

describe("fire as they bear on any enemy", () => {
  it("the Furet on the larboard beam: the larboard guns fire at her, the starboard at the Vigilante", () => {
    const w = between(2, 2);
    fireAsTheyBear(w, ours(w), { any: true });
    const fired = shots(run(w, 90));
    expect(fired.some((s) => s.side === "larboard" && s.target === "furet")).toBe(true);
    expect(fired.some((s) => s.side === "starboard" && s.target === "vigilante")).toBe(true);
  });

  it("as they bear on the target alone: the larboard guns are silent", () => {
    const w = between(2, 2);
    fireAsTheyBear(w);
    expect(shots(run(w, 90)).filter((s) => s.side === "larboard")).toEqual([]);
  });

  it("with no target named: free fire needs none", () => {
    const w = between(2, 2);
    delete ours(w).guns!.target;
    expect(fireAsTheyBear(w, ours(w), { any: true }).ok).toBe(true);
    expect(shots(run(w, 90)).length).toBeGreaterThan(0);
  });
});
