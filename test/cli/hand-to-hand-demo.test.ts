/** The level `hand-to-hand` played as a player types it (docs/design/boarding-while-fighting.md, B6): what the officers advise can be done, and is an order that is understood. */
import { describe, expect, it } from "vitest";
import { handToHandLevel } from "../../src/cli/hand-to-hand-level.ts";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { woundCaptain } from "../../src/orders/wounded.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { boardingReport, boardingWords } from "../../src/present/boarding-words.ts";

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
  it("asked while she keeps away from us, or waits for us at her rail, he says what is to be done about it; and his people's order is read", () => {
    const s = fresh(1), w = s.clock.world, m = captainOf(w.ships[1]!)!.mind!;
    say(s, "board her on the quarter"); m.fears = { since: w.t, last: w.t };
    expect(say(s, ASK)).toMatch(/hauling off|keeps away/);
    m.stands = true;
    expect(say(s, ASK)).toMatch(/at her rail[^()]*\(load with grape/);
  });
  it("while she tries and can't get hold of us, he says so once; and when she gives it up, why he thinks it is", () => {
    const w = handToHandLevel(5), v = w.ships[1]!, c = captainOf(v)!, m = c.mind!, what: Record<string, unknown>[] = [];
    const run = (secs: number) => { for (let i = 0; i < 2 * secs; i++) for (const e of stepWorld(w)) if (e.type === "DeckFight") what.push(e.data!); };
    const beside = () => Object.assign(v.ship, { x: w.ships[0]!.ship.x + 130, y: w.ships[0]!.ship.y });
    c.boarding = true; m.comes = w.t; m.began = { odds: 0, below: 1 };
    for (let i = 0; i < 25; i++) { beside(); run(10); }
    expect(what.filter((x) => x.what === "cannot-reach")).toHaveLength(1);
    m.comes = w.t - 2000; run(15); // the time he gives it is up
    const end = what.find((x) => x.what === "sheers-off")!;
    expect(end.why).toBe("time"); expect(boardingWords(end, w)).toMatch(/couldn't get alongside/);
    expect(boardingWords({ what: "sheers-off", why: "weaker" }, w)).toMatch(/thought better of it/);
  });
  it("the god view has what her captain makes of boarding: the odds as he counts them, and his reasons", () => {
    const w = handToHandLevel(1);
    for (let i = 0; i < 30; i++) stepWorld(w);
    const mind = snapshot(w).ships.find((x) => x.id === w.ships[1]!.id)!.mind!;
    expect(mind.boards!.odds).toBeGreaterThan(0.5); expect(mind.boards!.goes).toBe(false); expect(mind.boards!.reasons).toEqual([]);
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
