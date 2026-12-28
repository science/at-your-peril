/**
 * Recovering the cutter from tow (the user, 2026-12-11: "try to collect the cutter by boarding it, which
 * should be possible"): with her last crew gone aboard a prize she is towed astern of it, empty. Laid within
 * hail of that prize with little way on either, the prize crew veer her down to us on her painter; we take her
 * line as we do a returning boat's, and she can be hoisted in. Farther off, the first lieutenant says how.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { CABLE } from "../../src/core/units.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { hoistOnHerBeam } from "./ruse.ts";
import { keptGame } from "../support/kept.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");

function seedOne(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}

/** At seed 1 the Marie-Jeanne taken; then the cutter put in tow astern of her, as when her last crew goes aboard. Played once, each test given its own copy. */
const inTowOnce = keptGame(seedOne, (s) => {
  for (const line of ["hoist French colours", "beat to quarters", "close the Marie-Jeanne", "next 20", "run out the guns",
    "keep station on the Marie-Jeanne's larboard beam, half a cable off"]) execute(s, line);
  hoistOnHerBeam(s);
  for (const line of ["send the cutter to take possession of the Marie-Jeanne", "next 20"]) execute(s, line);
  const w = s.clock.world;
  const boat = boatVessel(w, "first-cutter")!, o = boatOfficerOf(boat)!;
  // Stand-in for her last crew gone aboard: the boat in tow astern of the Marie-Jeanne.
  o.duty = "in-tow";
  o.towedBy = "marie-jeanne";
});
const cutterInTow = (): Session => inTowOnce().s;
const prize = (w: World) => w.ships.find((v) => v.id === "marie-jeanne")!;

describe("recovering the cutter from tow", () => {
  it("far from her prize: the first lieutenant says how she can be got back", () => {
    const s = cutterInTow();
    const w = s.clock.world, mj = prize(w);
    ours(w).ship.x = mj.ship.x + 8 * CABLE;
    expect(say(s, "recall the cutter")).toContain("she's in tow astern of the Marie-Jeanne, with nobody in her. Lay us within hail of the Marie-Jeanne, with the way off both, and her people will veer the cutter down to us; or signal her to close.");
  });

  it("within hail of her prize with the way off: the prize veers her down, we take her line, and she is hoisted in", () => {
    const s = cutterInTow();
    const w = s.clock.world, us = ours(w), mj = prize(w);
    say(s, "heave to");
    say(s, "wait 3");
    // The prize laid within hail, her cutter on her painter moved with her.
    const cutter = boatVessel(w, "first-cutter")!.ship, dx = us.ship.x + 0.6 * CABLE - mj.ship.x, dy = us.ship.y - mj.ship.y;
    cutter.x += dx; cutter.y += dy;
    mj.ship.x = us.ship.x + 0.6 * CABLE; mj.ship.y = us.ship.y; mj.ship.u = 0; mj.ship.v = 0;
    us.ship.u = 0; us.ship.v = 0;
    const answer = say(s, "recover the cutter");
    expect(answer).toContain("Aye aye, sir: the Marie-Jeanne's people are veering the cutter down to us on her painter.");
    expect(answer).toContain("We'll hoist her in when she's there."); // and he does, with no second order (T247)
    expect(boatOfficerOf(boatVessel(w, "first-cutter")!)).toBeNull();
    const after = say(s, "wait 5");
    expect(after).toContain("The cutter's alongside, sir");
    expect(after).toContain("We're hooking on to the cutter, sir, to hoist her in as you ordered.");
    expect(w.ships[0]!.boats.boats["first-cutter"]!.stage).toBe("stowed");
  });

  it("'collect the cutter', 'get the cutter back' and 'retrieve the cutter' are read as the recall", () => {
    const s = cutterInTow();
    const w = s.clock.world;
    ours(w).ship.x = prize(w).ship.x + 8 * CABLE;
    for (const line of ["collect the cutter", "get the cutter back", "retrieve the cutter", "take back the cutter"]) expect(say(s, line)).toContain("in tow astern of the Marie-Jeanne");
  });
});
