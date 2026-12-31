/** The level `hand-to-hand` played as a player types it (docs/design/boarding-while-fighting.md, B6): what the officers advise can be done, and is an order that is understood. */
import { describe, expect, it } from "vitest";
import { handToHandLevel } from "../../src/cli/hand-to-hand-level.ts";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { woundCaptain } from "../../src/orders/wounded.ts";
import { boardingReport } from "../../src/present/boarding-words.ts";

const fresh = (seed: number) => createSession(handToHandLevel(seed), { scenario: "hand-to-hand", seed, autoPause: "normal" });
const say = (s: Session, l: string) => execute(s, l).join("\n");
const NOT_READ = /don't (follow|understand)|didn't (catch|follow)|I see no|Which|not sure/i;
const ASK = "what do I do now?";
/** So many of the Hermine's people down. */
const herLoss = (s: Session, n: number) => { rulingsOf(s.clock.world.ships[1]!).out["upper-1"] = n; };

describe("an open-sea fight, played", () => {
  it("asked what to do, the first lieutenant names orders to give, and not the aim alone", () => {
    const s = fresh(1), first = say(s, ASK);
    expect(first).toMatch(/Ashby/); expect(first).toMatch(/fire as they bear/); expect(first).toMatch(/keep her on our starboard beam/);
    say(s, "keep her on our starboard beam, a cable off"); say(s, "fire as they bear"); say(s, "yes");
    expect(say(s, ASK)).not.toMatch(/\(fire as they bear/);
  });
  it("with a good many of hers down he says that she might be boarded; and with her coming at us, what will meet her", () => {
    const s = fresh(1);
    say(s, "fire as they bear"); say(s, "yes");
    s.clock.world.handToHand!.open!.judge = 1; herLoss(s, 40);
    expect(say(s, ASK)).toMatch(/board her on the quarter/);
    captainOf(s.clock.world.ships[1]!)!.boarding = true;
    expect(say(s, ASK)).toMatch(/load with grape/);
  });
  it("every order he puts in a captain's mouth is read, in three fights", () => {
    for (const seed of [1, 2, 3]) {
      const s = fresh(seed), seen = new Set<string>();
      say(s, seed === 1 ? "board her on the quarter" : "keep her on our starboard beam, a cable off");
      for (let i = 0; i < 45 && !s.dayEnded; i++) {
        const read = say(s, i % 5 === 4 ? ASK : "next");
        for (const m of read.replace(/\s+/g, " ").matchAll(/Ashby[^⚑]*?\(([^()]*)\)/g)) for (const o of m[1]!.split("; or ")) if (!/^1st/.test(o)) seen.add(o.trim());
        const a = alertsOf(s).flatMap((x) => x.answers).find((x) => /^(fire at|stand by to board|boarders away|yes)/.test(x));
        if (a) say(s, a);
      }
      const t = fresh(seed); say(t, "next");
      // Read at the guns or, once she is fast, there: one or the other must know it.
      for (const o of seen) expect([say(t, o), say(s, o)].some((r) => !NOT_READ.test(r)), o).toBe(true);
    }
  }, 240_000);
  it("two orders sent up from the cockpit close together are each told once, in their order, with one time to a line", () => {
    const s = fresh(1); say(s, "next"); woundCaptain(s.clock.world, "hermine");
    say(s, "load with grape"); say(s, "stand by to board");
    let read = "";
    for (let i = 0; i < 12 && !/stand by to board\./.test(read); i++) read += `\n${say(s, "next")}`;
    expect(read).not.toMatch(/\] \[/);
    expect(read.indexOf("Your order, sir: load with grape")).toBeGreaterThan(-1);
    expect(read.indexOf("Your order, sir: stand by to board")).toBeGreaterThan(read.indexOf("Your order, sir: load with grape"));
  });
  it("the end of it does not say that there are none or so hurt", () => {
    const s = fresh(1), b = s.clock.world.handToHand!;
    b.ended = { how: "lost", t: s.clock.world.t };
    expect(boardingReport(s.clock.world).join(" ")).not.toMatch(/\bno or so/);
    delete b.guns; woundCaptain(s.clock.world, "hermine"); // below, he is not on deck to be looked at
    expect(boardingReport(s.clock.world).join(" ")).toMatch(/cockpit/);
  });
});
