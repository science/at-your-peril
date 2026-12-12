/**
 * Tow by signal (towing.md Q5; the user, 2026-12-11): a prize master signalled to take a vessel in tow closes her,
 * lies to, passes the hawser and, the tow fast, goes on to the next step signalled.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { prizeDuty, prizeFlags, setPrizeDuty, takePrize } from "../../src/orders/prizes.ts";
import { stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";

const vessel = (w: World, id: string) => w.ships.find((v) => v.id === id)!;

function scene(): { w: World; mj: Vessel; df: Vessel } {
  const w = createFirstCommand(1);
  const mj = vessel(w, "marie-jeanne"), df = vessel(w, "deux-freres");
  for (const id of ["vigilante", "furet", "sainte-anne", "jeune-adele"]) { const v = vessel(w, id); v.ship.x += 30 * NAUTICAL_MILE; v.ship.y += 30 * NAUTICAL_MILE; }
  Object.assign(df.ship, { x: mj.ship.x + 4 * CABLE, y: mj.ship.y, u: 0, v: 0 });
  for (const cv of w.convoy!.vessels) if (cv.id === "marie-jeanne" || cv.id === "deux-freres") cv.state = "taken";
  takePrize(w, mj);
  takePrize(w, df);
  for (const s of Object.values(df.ship.sails)) s.lost = true;
  return { w, mj, df };
}

describe("tow by signal", () => {
  it("the prize master closes her, passes the hawser, and with the tow fast takes the next step", () => {
    const { w, mj, df } = scene();
    setPrizeDuty(w, mj, [{ kind: "tow", vessel: df.id }, { kind: "follow" }]);
    const said: string[] = [];
    let fast = -1;
    for (let i = 0; i < 2 * 3600 && fast < 0; i++) {
      for (const e of stepWorld(w)) if (e.type === "TowFast") { fast = w.t; said.push(String(describeEvent(e, w))); }
    }
    expect(fast).toBeGreaterThan(0);
    expect(w.tows?.find((t) => t.by === mj.id)?.towed).toBe(df.id);
    for (let i = 0; i < 40; i++) stepWorld(w);
    expect(said[0]).toContain("The Marie-Jeanne has the Deux Frères in tow, sir.");
    expect(prizeDuty(mj).kind).toBe("follow");
  });

  it("the flags: the private number, then the vessel's pendant", () => {
    const { w, mj, df } = scene();
    const flags = prizeFlags(w, [mj], [{ kind: "tow", vessel: df.id }]);
    expect(flags.at(-1)).toBe("pendant-2");
  });

  it("the signal midshipman says what he hoists", () => {
    const { w, df } = scene();
    const out = carryOutDeck(w, { kind: "signal-vessel", to: ["marie-jeanne"], steps: [{ kind: "tow", vessel: df.id }] }).join("\n");
    expect(out).toContain("our private signal to take a vessel in tow, the Deux Frères's pendant");
  });
});
