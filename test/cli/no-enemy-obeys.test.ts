/**
 * No enemy obeys us (tickets.md, T62; the user, 2026-12-14): a vessel that has not struck, or has been retaken,
 * honours no hail, signal or order of ours, and never arranges herself to be boarded as the hoy or a struck vessel
 * does. Every order that names a vessel is given about each free enemy in the first command, and each enemy's
 * orders, sail, course and colours are as they were: nothing of ours reaches her.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { colours, showColours } from "../../src/orders/colours.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { CABLE } from "../../src/core/units.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

/** Every order of ours that names a vessel. */
const ORDERS = [
  "lay the * aboard", "hail the * to send her boat", "order the * to send her captain across", "signal the * to heave to",
  "send the cutter to take possession of the *", "board the *", "take the * in tow",
];

function firstCommand(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  // Under our own colours, where a struck vessel would be taken: the case most open to a wrong obedience.
  execute(r.session, "hoist our colours");
  return r.session;
}

/** What of her could our orders move: her orders, her sail, her course and her colours, and anything of ours in her. */
function herState(w: World, id: string) {
  const v = w.ships.find((x) => x.id === id)!, cv = w.convoy!.vessels.find((x) => x.id === id)!;
  return {
    order: JSON.stringify(v.order?.spec ?? null), sailOrder: JSON.stringify(v.sailOrder?.spec ?? null),
    sails: JSON.stringify(Object.entries(v.ship.sails).map(([k, s]) => [k, s.stage, s.reef, !!s.letFly])), heading: v.ship.heading, rudder: v.ship.rudder,
    colours: colours(v), state: cv.state ?? null, herBoat: cv.herBoat ?? null, prize: !!v.prize,
    towed: (w.tows ?? []).some((t) => t.towed === id || t.by === id),
  };
}

describe("no enemy obeys us (T62)", () => {
  it("every order naming a vessel, given about each escort and merchant still free, changes nothing of hers", () => {
    const s = firstCommand(), w = s.clock.world;
    const free = w.convoy!.vessels.filter((x) => x.state !== "struck" && x.state !== "taken").map((x) => x.id);
    expect(free.length).toBeGreaterThanOrEqual(5);
    for (const id of free) {
      const v = w.ships.find((x) => x.id === id)!, name = v.ship.name;
      // Within hail and close aboard, where a hail or a boat would reach her.
      const at = bodyToWorld(ours(w).ship, 0, 0.6 * CABLE);
      v.ship.x = at.x; v.ship.y = at.y;
      const before = herState(w, id);
      for (const order of ORDERS) {
        execute(s, order.replace("*", name));
        expect(herState(w, id), `${order.replace("*", name)}`).toEqual(before);
      }
    }
  });

  it("a prize retaken by an escort is French again, and obeys none of them either", () => {
    const s = firstCommand(), w = s.clock.world;
    const cv = w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!, v = w.ships.find((x) => x.id === "marie-jeanne")!;
    // As retake.ts leaves her: no prize master, French colours, lying to, retaken by the Vigilante.
    cv.state = "lying-to";
    cv.retakenBy = "Vigilante";
    showColours(v, "french");
    const before = herState(w, "marie-jeanne");
    for (const order of ORDERS) {
      execute(s, order.replace("*", "Marie-Jeanne"));
      expect(herState(w, "marie-jeanne"), order).toEqual(before);
    }
    expect(execute(s, "hail the Marie-Jeanne to send her boat").join("\n")).toContain("Marie-Jeanne has not struck, sir: she'll send no boat at our bidding.");
  });
});
