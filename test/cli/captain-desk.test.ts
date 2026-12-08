import { describe, expect, it } from "vitest";
import { WAITING_ALERT, type CaptainMind, type CaptainRequest } from "../../src/cli/captain-desk.ts";
import { replayCommands } from "../../src/cli/record.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { captainOf, type Answer } from "../../src/orders/captain.ts";
import { ours } from "../../src/orders/world.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { shamFight } from "../orders/support.ts";

/** An answer that is not the coded rules': the last option offered, all the weight on it. */
const lastOption = (req: CaptainRequest): Answer => ({ probs: { [req.decision.options.at(-1)!]: 1 }, by: "jev" });

/** A mind whose answers wait until `release` is called; or come at once. */
function stubMind(opts: { late?: boolean; claude?: boolean } = {}) {
  const held: (() => void)[] = [];
  const asked: CaptainRequest[] = [];
  const mind: CaptainMind = {
    decide(req, notify) {
      asked.push(req);
      if (opts.claude) notify.escalating();
      return new Promise((done) => {
        const give = () => done(lastOption(req));
        if (opts.late) held.push(give); else give();
      });
    },
  };
  return { mind, asked, release: () => { while (held.length) held.shift()!(); } };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

/** Play to game time `seconds` a step at a time, as the terminal does, giving the provider its chance between ticks. */
async function play(s: Session, seconds: number, between?: () => void): Promise<string[]> {
  const out: string[] = [];
  let guard = 0;
  while (s.clock.world.t < seconds - 1e-9 && guard++ < seconds * 20) {
    out.push(...tick(s, 0.5));
    between?.();
    await flush();
  }
  return out;
}

function session(mind?: CaptainMind): Session {
  const { w } = shamFight();
  const s = createSession(w, { autoPause: "off", ...(mind ? { captainMind: mind } : {}) });
  s.clock.paused = false;
  return s;
}

describe("the opposing captain's answers in time (the-opposing-captain.md, P4)", () => {
  it("sends each decision as it is raised, and takes the answer that comes", async () => {
    const stub = stubMind();
    const s = session(stub.mind);
    await play(s, 120);
    const c = captainOf(s.clock.world.ships[1])!;
    expect(stub.asked.length).toBeGreaterThanOrEqual(2);
    expect(c.decided[0]!.by).toBe("jev");
    expect(c.strategy).toBe("close"); // the last option offered for his strategy
  });

  it("stands the clock still when an answer is late, and plays the same history as one that came at once", async () => {
    const prompt = stubMind(), late = stubMind({ late: true });
    const a = session(prompt.mind), b = session(late.mind);
    await play(a, 300);
    // Late: released only every 80 ticks, so each decision falls due before its answer comes.
    let n = 0;
    await play(b, 300, () => { if (++n % 80 === 0) late.release(); });
    expect(ours(b.clock.world).ship).toEqual(ours(a.clock.world).ship);
    expect(b.clock.world.ships[1]!.ship).toEqual(a.clock.world.ships[1]!.ship);
    expect(captainOf(b.clock.world.ships[1])!.decided.map((d) => d.chosen)).toEqual(captainOf(a.clock.world.ships[1])!.decided.map((d) => d.chosen));
  });

  it("says so while the clock waits on Claude", async () => {
    const stub = stubMind({ late: true, claude: true });
    const s = session(stub.mind);
    const out = await play(s, 60, () => {});
    expect(out).toContain(WAITING_ALERT);
    expect(out.filter((l) => l === WAITING_ALERT)).toHaveLength(1); // once for the decision, not every tick
    expect(s.clock.world.t).toBeLessThan(31); // stood still at the strategy's due time
  });

  it("writes each answer to the command log, so a replay gives the same game and asks nothing", async () => {
    const stub = stubMind();
    const s = session(stub.mind);
    execute(s, "steer east");
    await play(s, 400);
    const entries = s.history.filter((e) => e.decision);
    expect(entries.length).toBeGreaterThanOrEqual(2);
    const again = session(); // no mind attached
    replayCommands(again, { header: { type: "commands", v: 3, scenario: "x", seed: 1, autoPause: "off" }, entries: s.history, end: s.clock.world.t });
    expect(JSON.stringify(snapshot(again.clock.world))).toBe(JSON.stringify(snapshot(s.clock.world)));
  });

  it("takes up a \"wait\" again once the late answer has come", async () => {
    const late = stubMind({ late: true });
    const s = session(late.mind);
    execute(s, "wait 5");
    expect(s.resume).not.toBeNull(); // stood still at the strategy's due time
    expect(s.clock.world.t).toBeLessThan(31);
    let n = 0;
    while (s.clock.world.t < 299 && n++ < 2000) { if (n % 3 === 0) late.release(); tick(s, 0); await flush(); }
    expect(s.clock.world.t).toBeCloseTo(300, 0);
    expect(captainOf(s.clock.world.ships[1])!.decided[0]!.by).toBe("jev");
  });
});

