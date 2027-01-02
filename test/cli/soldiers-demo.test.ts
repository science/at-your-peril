/** Soldiers aboard in a fight, played as a player types it (docs/design/boarding-while-fighting.md, B8): the option and its replay, the orders to them, what is told of them. */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { handToHandLevel } from "../../src/cli/hand-to-hand-level.ts";
import { main } from "../../src/cli/play.ts";
import { readCommandLog, replayCommands } from "../../src/cli/record.ts";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { parseClause } from "../../src/command/lexicon.ts";
import { normalise } from "../../src/command/normalise.ts";
import { partyBy } from "../../src/orders/deck-fight.ts";
import { boardingReport } from "../../src/present/boarding-words.ts";
import { fitSoldiers, SOLDIERS, strikeSoldiers } from "../../src/orders/soldiers.ts";
import { ours } from "../../src/orders/world.ts";

const start = (o: { soldiers?: number; herSoldiers?: number }, seed = 1, level = "hand-to-hand"): Session => { const r = startLevel(level, { seed, autoPause: "normal", station: null, save: null, ...o }); if ("error" in r) throw new Error(r.error); return r.session; };
const say = (s: Session, l: string) => execute(s, l).join("\n");
const NOT_READ = /don't (follow|understand)|didn't (catch|follow)|I see no|Which|not sure/i;

describe("soldiers aboard, played", () => {
  it("are aboard when they are asked for, in any of the three levels; the paper says so; and without the option there are none and nothing is said", () => {
    const s = start({ soldiers: 60, herSoldiers: 30 }), w = s.clock.world;
    expect(fitSoldiers(ours(w))).toBe(60); expect(fitSoldiers(w.ships[1]!)).toBe(30);
    expect(say(s, "orders")).toMatch(/sixty soldiers/i);
    for (const l of ["boarders", "boarders-repel"]) expect(fitSoldiers(ours(start({ soldiers: 40 }, 1, l).clock.world))).toBe(40);
    const none = start({}); expect(ours(none.clock.world).soldiers).toBeUndefined(); expect(say(none, "orders")).not.toMatch(/soldiers/i);
    expect(say(none, "soldiers on deck")).not.toMatch(/Soldiers on deck/);
  });
  it("are kept in the header, and the game replays the same", () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-")), "g.jsonl"), a = start({ soldiers: 60, herSoldiers: 30 }, 4);
    say(a, `record ${file}`); say(a, "soldiers on deck"); say(a, "board her on the quarter"); say(a, "wait 6"); say(a, "record off");
    const log = readCommandLog(readFileSync(file, "utf8")); expect(log.header).toMatchObject({ soldiers: 60, herSoldiers: 30 });
    const r = startLevel(log.header.scenario, { seed: log.header.seed, autoPause: log.header.autoPause, station: null, save: null, replay: log }); if ("error" in r) throw new Error(r.error);
    replayCommands(r.session, log);
    const w = r.session.clock.world, v = a.clock.world;
    expect(w.t).toBe(v.t); expect(w.ships.map((x) => [x.ship.x, x.ship.y, x.soldiers])).toEqual(v.ships.map((x) => [x.ship.x, x.ship.y, x.soldiers]));
    expect(readFileSync(file, "utf8")).not.toMatch(/undefined/);
  });
  it("play.ts takes them, and a move later they are still there", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-")), "g.jsonl");
    await main(["new", "hand-to-hand", "--seed", "1", "--soldiers", "50", "--game", file]);
    expect(readCommandLog(readFileSync(file, "utf8")).header).toMatchObject({ soldiers: 50 });
    expect((await main(["move", file, "how are the soldiers", "--for", "1", "--no-picture"])).join("\n")).toMatch(/fifty/i);
  });

  it("at the guns they are sent on deck, to the rail and below, and each is answered by how it stands", () => {
    const s = start({ soldiers: 60 }), me = ours(s.clock.world);
    expect(say(s, "how are the soldiers?")).toMatch(/below/);
    expect(say(s, "soldiers on deck")).toMatch(/minute/); expect(say(s, "wait 2")).toMatch(/soldiers are (up|on deck)/i); expect(me.soldiers!.at).toBe("lying");
    expect(say(s, "soldiers to the rail")).toMatch(/nearer/); expect(me.soldiers!.at).toBe("rail");
    expect(say(s, "soldiers lie down")).toMatch(/lie down/i); expect(me.soldiers!.at).toBe("lying");
    Object.assign(s.clock.world.ships[1]!.ship, { x: me.ship.x + 250, y: me.ship.y }); expect(say(s, "soldiers to the rail")).toMatch(/count them/); expect(say(s, "what do I do now?")).toMatch(/soldiers lie down/);
    expect(say(s, "keep the soldiers below")).toMatch(/below/i); for (let i = 0; i < 4; i++) say(s, "wait 1"); expect(me.soldiers!.at).toBe("below");
    expect(say(s, "soldiers away")).toMatch(/not alongside/);
    expect(say(s, "soldiers, man the guns")).toMatch(/don't know one end|not seamen/i);
  });
  it("with her fast they come up, fire, go over and are asked after, and their fallen are told apart from ours", () => {
    let went = 0;
    // One fight to its end (seed 3, forty minutes of it): seeds 1 and 2 before it took the test to four minutes and more, and past its five on a busy machine.
    for (const seed of [3, 4, 5, 6]) {
      if (went > 0) break;
      const s = start({ soldiers: 60 }, seed), w = s.clock.world; say(s, "soldiers on deck"); say(s, "stand by to board"); say(s, "board her on the quarter");
      for (let i = 0; i < 60 && !s.dayEnded && w.handToHand!.guns !== undefined; i++) say(s, "next");
      if (s.dayEnded || w.wounded) continue; // with the captain below, the first lieutenant has them
      const p = () => partyBy(w.handToHand!.fight, SOLDIERS)!;
      expect(p().lying).toBe(true);
      expect(say(s, "soldiers, fire at her waist")).toMatch(/Soldiers.*waist/i); expect(p().lying).toBeFalsy();
      expect(say(s, "soldiers over")).toMatch(/Soldiers away/i); say(s, "wait 1");
      expect(say(s, "how are the soldiers doing?")).toMatch(/soldiers/i); expect(say(s, "soldiers, hold what you have")).not.toMatch(NOT_READ);
      for (let i = 0; i < 200 && !s.dayEnded; i++) say(s, "next");
      if (!s.dayEnded) continue;
      expect(boardingReport(w).join(" ")).toMatch(/Of the sixty soldiers/); went++;
    }
    expect(went).toBeGreaterThan(0);
  });
  it("asked how many are lost, the first lieutenant answers for the soldiers in a sentence of their own", () => {
    const s = start({ soldiers: 60 }); strikeSoldiers(s.clock.world, ours(s.clock.world), 7);
    expect(say(s, "how many men have we lost?")).toMatch(/of the soldiers/i);
  });
  it("every order an officer puts in the captain's mouth about them is read, in three fights", () => {
    const all: string[] = [];
    for (const seed of [1, 2, 3]) {
      const s = start({ soldiers: 60, ...(seed === 2 ? { herSoldiers: 30 } : {}) }, seed), seen = new Set<string>(), known = new Set<string>();
      say(s, seed === 1 ? "board her on the quarter" : "keep her on our starboard beam, a cable off");
      for (let i = 0; i < 45 && !s.dayEnded; i++) {
        const read = say(s, i % 4 === 3 ? "what do I do now?" : "next");
        for (const l of read.split("\n")) if (/Ashby/.test(l)) for (const m of l.matchAll(/\(([^()]*)\)/g)) for (const o of m[1]!.split("; or ")) if (!/^1st|^a new order|^yes; no$/.test(o)) { seen.add(o.trim()); if (parseClause(normalise(o).text, contextFor(s.clock.world)).status === "exact") known.add(o.trim()); }
        const a = alertsOf(s).flatMap((x) => x.answers).find((x) => /^(fire at|stand by to board|soldiers|boarders away|yes)/.test(x)); if (a) say(s, a);
      }
      const t = start({ soldiers: 60 }, seed); say(t, "next");
      all.push(...seen);
      for (const o of seen) if (!known.has(o)) expect([say(t, o), say(s, o)].some((r) => !NOT_READ.test(r)), o).toBe(true);
    }
    expect(all.some((o) => /soldiers/.test(o)), all.join("; ")).toBe(true);
  });
});
