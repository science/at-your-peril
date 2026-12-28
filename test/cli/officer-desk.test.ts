/**
 * The officers' choices put to a judge in play (docs/design/orders-as-aims.md, A7): the clock stands still for his answer, the coded rule serves
 * when there is none, a fault or a slow one, and the command log keeps what was answered. The judge here is a stub.
 */
import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli/args.ts";
import { startLevel } from "../../src/cli/game.ts";
import { ANSWER_LIMIT_MS } from "../../src/cli/officer-desk.ts";
import { replayCommands } from "../../src/cli/record.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import type { OfficerMind } from "../../src/command/officer-mind.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import type { JudgedAnswer } from "../../src/orders/judged.ts";
import { away } from "../support/order-table.ts";

const flush = () => new Promise((r) => setTimeout(r, 0));
const last = (options: string[]): JudgedAnswer => ({ probs: { [options.at(-1)!]: 1 }, by: "jev" });
/** The cutter three miles off and recalled aloud: the gun is the first choice that comes. */
function game(o: { officerMind?: OfficerMind; judged?: true; officerWait?: (ms: number, done: () => void) => void } = {}): Session {
  const s = createSession(away("leading", () => ({ kind: "follow" }), { m: 5556 }), { autoPause: "off", seed: 3, ...o });
  s.clock.paused = false;
  return s;
}
async function play(s: Session, seconds: number, between?: () => void): Promise<string> {
  const from = s.clock.world.t, out: string[] = [];
  for (let n = 0; s.clock.world.t < from + seconds - 1e-9 && n < seconds * 6; n++) { out.push(...tick(s, 0.5)); between?.(); await flush(); }
  return out.join("\n");
}
const recalled = (s: Session): Session => { execute(s, "recall the cutter"); s.clock.paused = false; return s; };

describe("a judge of the officers' choices, in play", () => {
  it("is asked, and his answer is what the officer does", async () => {
    const asked: string[] = [];
    const s = recalled(game({ officerMind: { decide: async (j) => { asked.push(j.choice); return last(j.options); } } }));
    const said = await play(s, 200);
    expect(asked[0]).toBe("gun");
    expect(said).not.toMatch(/firing a gun/);
    expect(s.clock.world.judging!.made[0]).toMatchObject({ choice: "gun", coded: "fire", pick: "ask", by: "jev" });
  });

  it("the clock stands still till he answers, and the history is the same however late", async () => {
    const held: (() => void)[] = [];
    const prompt = recalled(game({ officerMind: { decide: async (j) => last(j.options) } }));
    const late = recalled(game({ officerMind: { decide: (j) => new Promise((done) => held.push(() => done(last(j.options)))) }, officerWait: () => {} }));
    await play(prompt, 200);
    await play(late, 150);
    const stood = late.clock.world.t;
    await play(late, 1);
    expect(late.clock.world.t).toBe(stood);
    let n = 0;
    while (late.clock.world.t < prompt.clock.world.t && n++ < 4000) { tick(late, 0.5); if (n % 9 === 0) held.splice(0).forEach((f) => f()); await flush(); }
    expect(JSON.stringify(snapshot(late.clock.world))).toBe(JSON.stringify(snapshot(prompt.clock.world)));
  });

  it("a fault, no answer, or one too slow: the coded rule", async () => {
    const waits: number[] = [];
    const minds: OfficerMind[] = [{ decide: async () => { throw new Error("no service"); } }, { decide: async () => null }, { decide: () => new Promise(() => {}) }];
    for (const officerMind of minds) {
      const s = recalled(game({ officerMind, officerWait: (ms, done) => { waits.push(ms); if (officerMind === minds[2]) setTimeout(done, 0); } }));
      expect(await play(s, 200)).toMatch(/firing a gun with it/);
      expect(s.clock.world.judging!.made[0]).toMatchObject({ pick: "fire", by: "rules" });
    }
    expect(waits.every((ms) => ms === ANSWER_LIMIT_MS)).toBe(true);
  });

  it("the log keeps each answer, and a replay gives the same game and asks nobody", async () => {
    const s = game({ officerMind: { decide: async (j) => last(j.options) } });
    recalled(s);
    await play(s, 300);
    expect(s.history.filter((e) => e.judged).length).toBeGreaterThan(0);
    const again = game({ judged: true });
    replayCommands(again, { header: { type: "commands", v: 3, scenario: "x", seed: 3, autoPause: "off", judged: true }, entries: s.history, end: s.clock.world.t });
    expect(JSON.stringify(snapshot(again.clock.world))).toBe(JSON.stringify(snapshot(s.clock.world)));
  });
});

describe("the option", () => {
  it("is off unless asked for", () => {
    expect(parseArgs([]).officersByJev).toBe(false);
    expect(parseArgs(["--officers-by-jev"]).officersByJev).toBe(true);
    const plain = startLevel("demo", { seed: 1, autoPause: "off", station: null, save: null });
    if ("error" in plain) throw new Error(plain.error);
    expect(plain.session.clock.world.judging).toBeUndefined();
    const on = startLevel("demo", { seed: 1, autoPause: "off", station: null, save: null, officerMind: { decide: async () => null } });
    if ("error" in on) throw new Error(on.error);
    expect(on.session.clock.world.judging?.mode).toBe("ask");
  });
});
