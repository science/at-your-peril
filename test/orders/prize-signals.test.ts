/**
 * Our signals to the prizes (docs/design/signalling-prizes.md, PS2 to PS5): a hoist under her pendant (or the
 * Rendezvous flag for all), noticed and read by the prize master with his glass, answered with the jack at
 * her main, and obeyed; unanswered after a minute and a half, the signal midshipman says why.
 */
import { describe, expect, it } from "vitest";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { prizeDuty, prizeFlags, signalPrizes, takePrize } from "../../src/orders/prizes.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { sail } from "./support.ts";

const vessel = (w: World, id: string) => w.ships.find((v) => v.id === id)!;

/** Two prizes near the sloop, the escorts far off. */
function twoPrizes(): { w: World; mj: Vessel; df: Vessel } {
  const w = createFirstCommand(1);
  const us = ours(w), mj = vessel(w, "marie-jeanne"), df = vessel(w, "deux-freres");
  for (const id of ["vigilante", "furet"]) { const v = vessel(w, id); v.ship.x = us.ship.x + 30 * NAUTICAL_MILE; v.ship.y = us.ship.y + 30 * NAUTICAL_MILE; }
  mj.ship.x = us.ship.x + 0.4 * NAUTICAL_MILE; mj.ship.y = us.ship.y;
  df.ship.x = us.ship.x - 0.4 * NAUTICAL_MILE; df.ship.y = us.ship.y;
  for (const cv of w.convoy!.vessels) if (cv.id === "marie-jeanne" || cv.id === "deux-freres") cv.state = "taken";
  takePrize(w, mj);
  takePrize(w, df);
  return { w, mj, df };
}

describe("signals to the prizes", () => {
  it("the flags: her pendant, 87 with the west quarter flag, 3 under the number pendant; all prizes, the Rendezvous flag", () => {
    const { w, mj } = twoPrizes();
    expect(prizeFlags(w, [mj], [{ kind: "course", heading: 270 }])).toEqual(["pendant-1", "n8", "n7", "compass-w", "n3", "number-pendant"]);
    expect(prizeFlags(w, "all", [{ kind: "port" }])).toEqual(["rendezvous", "n7", "n6", "n1"]);
    expect(prizeFlags(w, [mj], [{ kind: "heave-to" }])[0]).toBe("pendant-1");
  });

  it("a prize in sight reads the signal, answers with the jack, and obeys it; the hoist comes down", () => {
    const { w, mj, df } = twoPrizes();
    const r = signalPrizes(w, [mj.id], [{ kind: "close" }]);
    expect(r.ok).toBe(true);
    const events = sail(w, 120);
    expect(events.some((e) => e.type === "PrizeAnswers" && e.data?.vessel === mj.id)).toBe(true);
    expect(hoistsOf(mj).some((h) => h.kind === "answer" && h.flags[0] === "jack")).toBe(true);
    expect(prizeDuty(mj).kind).toBe("close");
    expect(prizeDuty(df).kind).toBe("standing");
    sail(w, 60);
    expect(r.ok && r.hoist.down).toBeDefined();
  });

  it("all prizes: every one answers and obeys", () => {
    const { w, mj, df } = twoPrizes();
    signalPrizes(w, "all", [{ kind: "follow" }]);
    sail(w, 150);
    expect(prizeDuty(mj).kind).toBe("follow");
    expect(prizeDuty(df).kind).toBe("follow");
  });

  it("too far for her glass: no answer, and after a minute and a half the signal midshipman says why", () => {
    const { w, mj } = twoPrizes();
    mj.ship.x = ours(w).ship.x + 6 * NAUTICAL_MILE;
    signalPrizes(w, [mj.id], [{ kind: "heave-to" }]);
    const events = sail(w, 200);
    expect(events.some((e) => e.type === "PrizeAnswers")).toBe(false);
    expect(events.filter((e) => e.type === "PrizeSignalUnread").map((e) => e.data?.why)).toEqual(["too-far"]);
  });

  it("a vessel not ours is refused; with no prizes, all prizes is refused", () => {
    const { w } = twoPrizes();
    expect(signalPrizes(w, ["vigilante"], [{ kind: "heave-to" }])).toMatchObject({ ok: false, why: "not a prize" });
    const fresh = createFirstCommand(1);
    expect(signalPrizes(fresh, "all", [{ kind: "heave-to" }])).toMatchObject({ ok: false, why: "no prizes" });
  });

  it("a new signal to her replaces the one still flying", () => {
    const { w, mj } = twoPrizes();
    const a = signalPrizes(w, [mj.id], [{ kind: "close" }]);
    const b = signalPrizes(w, [mj.id], [{ kind: "heave-to" }]);
    expect(a.ok && a.hoist.down).toBe(w.t);
    sail(w, 120);
    expect(b.ok).toBe(true);
    expect(prizeDuty(mj).kind).toBe("heave-to");
  });
});
