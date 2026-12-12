/**
 * Playtest (2026-12-11, games 2, 4, 9): the letter to the Admiral said struck vessels lying to "made off in the
 * fog"; left out an escort that neither struck nor fled; regretted never bringing the enemy to action when the
 * sloop had lost men to their fire; and the Admiral spoke of "its escort crippled" when no escort was fought.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand, firstCommandReport } from "../../src/exercise/first-command.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";

function ended(set: (w: World) => void): string {
  const w = createFirstCommand(1);
  set(w);
  w.convoy!.ended = "fog";
  return firstCommandReport(w).join("\n");
}
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

describe("the letter to the Admiral", () => {
  it("struck vessels not boarded were not boarded before the fog came down: they did not make off", () => {
    const letter = ended((w) => { cv(w, "marie-jeanne").state = "struck"; });
    expect(letter).toContain("Marie-Jeanne struck, but could not be boarded before the fog came down.");
    expect(letter).not.toContain("made off");
  });

  it("an escort that neither struck nor fled is named", () => {
    const letter = ended((w) => { rulingsOf(w.ships.find((v) => v.id === "vigilante")!).beaten = { t: 0, why: "men" }; });
    expect(letter).toContain("Vigilante struck to the sloop");
    expect(letter).toContain("Furet did not strike, and was lost to sight in the fog.");
  });

  it("men lost to their fire: the sloop was in action, though none struck", () => {
    const letter = ended((w) => { const r = rulingsOf(ours(w)); r.killed = 3; r.wounded = 8; });
    expect(letter).not.toContain("unable to bring any of them to action");
    expect(letter).toContain("We exchanged fire with the escort, but I was unable to make any of them strike, or to take possession of any.");
  });

  it("the Admiral speaks of the escort crippled only when an escort struck", () => {
    const some = ended((w) => { cv(w, "marie-jeanne").state = "taken"; });
    expect(some).not.toContain("escort crippled");
  });

  it("prizes kept in company are in company under prize crews; only one signalled to a port was sent in (ticket T24)", () => {
    const letter = ended((w) => {
      for (const id of ["marie-jeanne", "deux-freres"]) { cv(w, id).state = "taken"; takePrize(w, w.ships.find((v) => v.id === id)!); }
      w.ships.find((v) => v.id === "deux-freres")!.prize!.sentIn = 100;
    });
    expect(letter).toContain("Two vessels of the convoy, Marie-Jeanne and Deux Frères, were taken possession of under prize crews: Deux Frères I sent in, and Marie-Jeanne is in company.");
    expect(letter).not.toContain("were taken possession of and sent in");
  });
});

