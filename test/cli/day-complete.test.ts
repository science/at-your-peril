/**
 * T149 (the user's decision, through the coordinator, 2026-12-20): "we tell the player at a certain point (no warships
 * still fighting within say 1/2 mile) that the level is completed with a positive result unless they want to play for
 * additional accolades. We don't tell them what the result is (above/below par)." Once the day is a success (one escort
 * beaten and a prize taken, or par) and no unstruck enemy man-of-war is within half a mile, the first lieutenant says
 * so, with a plain note that the level is complete; `status` says it while it holds; never above or below par.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { firstCommandOutcome } from "../../src/exercise/first-command.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");

/** The Vigilante struck long since and the Marie-Jeanne ours; the Furet unbeaten, `miles` from us. */
function oneBeaten(w: World, miles: number): void {
  rulingsOf(w.ships.find((v) => v.id === "vigilante")!).beaten = { t: 0, why: "men" };
  const x = w.convoy!.vessels.find((v) => v.id === "vigilante")!;
  x.state = "struck";
  x.struckAt = w.t - 2 * 3600;
  w.convoy!.vessels.find((v) => v.id === "marie-jeanne")!.state = "taken";
  takePrize(w, w.ships.find((v) => v.id === "marie-jeanne")!);
  const me = ours(w).ship, f = w.ships.find((v) => v.id === "furet")!.ship;
  f.x = me.x; f.y = me.y + miles * NAUTICAL_MILE;
}

const OFFER = "The day's work may be counted a success, sir. Shall we gather the prizes and make for the rendezvous, or is there more to be done?";
const NOTE = "(The level is complete. You may end it now, or play on for more.)";

describe("the day complete with a success (T149)", () => {
  it("one escort beaten and a prize taken, the other escort beyond half a mile: offered, with the plain note; yes ends it below par", () => {
    const s = play(), w = s.clock.world;
    oneBeaten(w, 3);
    const asked = say(s, "wait 2");
    expect(asked).toContain(OFFER);
    expect(asked).toContain(NOTE);
    expect(asked).not.toMatch(/\bpar\b/);
    const out = say(s, "yes");
    expect(w.convoy!.ended).toBe("made-port");
    expect(out).toContain("Your letter to Admiral Sir Edmund Carrow");
    expect(firstCommandOutcome(w)).toBe("gazetted-below");
  });

  it("not while an unstruck enemy man-of-war is within half a mile", () => {
    const s = play(), w = s.clock.world;
    oneBeaten(w, 0.4);
    const asked = say(s, "wait 2");
    expect(asked).not.toContain(OFFER);
    expect(say(s, "status")).not.toMatch(/counted a success/);
  });

  it("status says so while it holds, and never above or below par", () => {
    const s = play(), w = s.clock.world;
    oneBeaten(w, 3);
    const status = say(s, "status");
    expect(status).toMatch(/The day's work may be counted a success: you may end it now \(make for port, or quit\), or play on for more\./);
    expect(status).not.toMatch(/\bpar\b/);
  });

  it("told no, he asks again in half an hour, not at once", () => {
    const s = play(), w = s.clock.world;
    oneBeaten(w, 3);
    expect(say(s, "wait 2")).toContain(OFFER);
    say(s, "no");
    expect(w.convoy!.ended ?? null).toBeNull();
    expect(say(s, "wait 20")).not.toContain(OFFER);
    expect(say(s, "wait 15")).toContain(OFFER);
  });
});
