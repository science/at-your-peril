/**
 * Ticket T41 in the first command, through the REPL at seed 1, as sent-from-tow.test.ts plays it from the davits:
 * the T40 session found the cutter, two and a half minutes after she was away, in irons by her own ship, and the
 * sloop, keeping station on the Marie-Jeanne, turning onto her with nothing giving way. The cutter takes her prize,
 * is never left in irons, and the sloop gives her room.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { worldToBody } from "../../src/ship/outline.ts";
import { ours, type World } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};
const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;

/** The cutter's centre from the box of our waterline and beam (m). */
function clearOfHull(w: World): number {
  const me = ours(w), b = boatVessel(w)!.ship, at = worldToBody(me.ship, b);
  return Math.hypot(Math.max(0, Math.abs(at.x) - me.cls.hull.lwl / 2), Math.max(0, Math.abs(at.y) - me.cls.hull.beam / 2));
}

describe("the cutter sent from the davits in the first command (T41)", () => {
  it("she takes her prize, is never in irons above 20 s and a little, and the sloop never comes within 20 m of her", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, log: string[] = [];
    for (const line of ["hoist French colours", "beat to quarters", "close the Marie-Jeanne", "next 20", "run out the guns", "keep station on the Marie-Jeanne's larboard beam, half a cable off"]) say(s, line, log);
    const end = s.clock.world.t + 3600;
    while (state(s.clock.world, "marie-jeanne") !== "struck" && s.clock.world.t < end) say(s, "wait 1", log);
    say(s, "yes", log);
    const from = log.length;
    say(s, "send the cutter to take possession of the Marie-Jeanne", log);

    let least = Infinity, stopped = 0, longest = 0;
    s.clock.onStep = (w) => {
      const b = boatVessel(w);
      if (!b?.officer || b.officer.kind !== "boat" || b.officer.duty !== "possessing" || !b.officer.clear) return;
      least = Math.min(least, clearOfHull(w));
      const close = b.crew.weatherliness.closeHauledTwa, inIrons = Math.abs(norm180(w.wind.meanDir - b.ship.heading)) < close && b.ship.u < 0.25 && !b.officer.oars;
      stopped = inIrons ? stopped + 0.5 : 0;
      longest = Math.max(longest, stopped);
    };
    const until = s.clock.world.t + 30 * 60;
    while (state(s.clock.world, "marie-jeanne") !== "taken" && s.clock.world.t < until) say(s, "wait 1", log);
    s.clock.onStep = undefined;
    const after = log.slice(from).join("\n");
    expect(after).toContain("is ours, sir");
    expect(least).toBeGreaterThanOrEqual(20);
    expect(longest).toBeLessThanOrEqual(25);
  });
});
