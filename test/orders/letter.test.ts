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
    expect(letter).toContain("The escort fired on the sloop, but I was unable to make any of them strike, or to take possession of any.");
  });

  // Ticket T30, the playtest: "We exchanged fire" with not a gun of ours fired; "the fog came down before I could take
  // possession of all of them" with one of two taken, or with the day ended by work done; the loss under the umpires
  // "no loss in men" with 47 ruled out and the sloop ruled beaten; "six killed and 9 wounded"; the Admiral silent on
  // 33 killed and 57 wounded.
  it("we exchanged fire only when our guns fired", () => {
    const letter = ended((w) => { w.convoy!.lastShot = 100; rulingsOf(ours(w)).killed = 1; });
    expect(letter).toContain("We exchanged fire with the escort, but I was unable to make any of them strike, or to take possession of any.");
  });

  it("of two escorts struck, the one not boarded is named; and the fog only if the fog ended the day", () => {
    const one = ended((w) => {
      for (const id of ["vigilante", "furet"]) rulingsOf(w.ships.find((v) => v.id === id)!).beaten = { t: 0, why: "men" };
      cv(w, "vigilante").state = "taken";
    });
    expect(one).toContain("After an action, Vigilante and Furet struck to the sloop, but the fog came down before I could take possession of the Furet.");
    const w = createFirstCommand(1);
    rulingsOf(w.ships.find((v) => v.id === "vigilante")!).beaten = { t: 0, why: "men" };
    w.convoy!.ended = "all-done";
    const done = firstCommandReport(w).join("\n");
    expect(done).not.toContain("fog came down");
    expect(done).toContain("After an action, Vigilante struck to the sloop, but I could not take possession of her.");
  });

  it("with the umpires: our loss is the men they ruled out of action, and their ruling us beaten is told", () => {
    const letter = ended((w) => {
      w.damage = "umpires";
      const r = rulingsOf(ours(w));
      r.out = { "upper-starboard-2": 40, "upper-larboard-3": 7 };
      r.beaten = { t: 0, why: "men" };
    });
    expect(letter).toContain("The umpires ruled forty-seven of our people out of action, and the sloop beaten.");
    expect(letter).not.toContain("no loss in men");
  });

  it("the loss in words, and the Admiral speaks of a heavy one", () => {
    const small = ended((w) => { const r = rulingsOf(ours(w)); r.killed = 6; r.wounded = 9; });
    expect(small).toContain("Our loss is six killed and nine wounded.");
    expect(small).not.toContain("heavy loss");
    const heavy = ended((w) => { const r = rulingsOf(ours(w)); r.killed = 33; r.wounded = 57; });
    expect(heavy).toContain("Our loss is thirty-three killed and fifty-seven wounded.");
    expect(heavy).toMatch(/The Admiral's answer: [^\n]*He regrets the sloop's heavy loss\./);
  });

  it("the Admiral speaks of the escort crippled only when an escort struck", () => {
    const some = ended((w) => { cv(w, "marie-jeanne").state = "taken"; });
    expect(some).not.toContain("escort crippled");
  });

  it("an escort taken is named apart from the vessels of the convoy (T147, 9)", () => {
    const letter = ended((w) => {
      rulingsOf(w.ships.find((v) => v.id === "furet")!).beaten = { t: 0, why: "men" };
      for (const id of ["furet", "marie-jeanne"]) { cv(w, id).state = "taken"; takePrize(w, w.ships.find((v) => v.id === id)!); }
    });
    expect(letter).toContain("Furet was taken possession of under a prize crew, and is in company.");
    expect(letter).toContain("A vessel of the convoy, Marie-Jeanne, was taken possession of under a prize crew, and is in company.");
    expect(letter).not.toMatch(/vessels of the convoy, [^.]*Furet/);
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

