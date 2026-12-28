/**
 * The officers' choices that may be judged (docs/design/orders-as-aims.md, A7): what is asked, what the officers know as they choose, what is
 * never asked, and how an answer is drawn and acted on. No judge is called here: the answers are put on by hand.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { answerJudgement, judge, openJudgements, startJudging, STANDS, type Asked, type Judgement } from "../../src/orders/judged.ts";
import { quietService } from "../../src/orders/loudness.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import { cloneWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { away, cutter } from "../support/order-table.ts";

const FAR = 5556; // three miles: too far to read a flag
const follow = () => ({ kind: "follow" }) as const;
const out = (o: Parameters<typeof away>[2] = { m: FAR }): World => away("leading", follow, o);
const order = (w: World, l: string): string => execute(createSession(w, { autoPause: "off" }), l).join("\n");
const gunFired = (w: World): boolean => hoistsOf(ours(w)).some((h) => h.gun !== undefined) || !!ours(w).guns?.signalGun;

/** Step on for `seconds`, each choice raised answered at once by `answer` (undefined: nobody answers it); what was asked. */
function run(w: World, seconds: number, answer?: (j: Judgement) => string | undefined): { asked: Judgement[]; said: string[] } {
  const asked: Judgement[] = [], said: string[] = [];
  for (let i = 0; i < seconds * 2; i++) {
    for (const e of stepWorld(w)) if (e.type === "Inquiry" || e.type === "NextMeans") said.push(e.type === "Inquiry" ? String(e.data!.kind) : String(e.data!.means));
    for (const j of openJudgements(w)) {
      if (asked.some((x) => x.id === j.id)) continue;
      asked.push(structuredClone(j));
      const pick = answer?.(j);
      if (pick) answerJudgement(w, j.id, { probs: { [pick]: 1 }, by: "jev" });
    }
  }
  return { asked, said };
}

const sample: Asked = { choice: "gun", about: "x", options: ["fire", "ask"], coded: "fire" };

describe("a choice", () => {
  it("is the coded rule's, and nothing is kept, with no judge", () => {
    const w = out();
    expect(judge(w, sample)).toBe("fire");
    expect(w.judging).toBeUndefined();
  });

  it("is raised for a judge, waits the one step, and is drawn from what he answers, to stand a while", () => {
    const w = out();
    startJudging(w, "ask");
    expect(judge(w, sample)).toBeNull();
    const [j] = openJudgements(w);
    expect(answerJudgement(w, j!.id, { probs: { ask: 1 }, by: "jev" })).toBe(true);
    expect(answerJudgement(w, j!.id, { probs: { fire: 1 }, by: "jev" })).toBe(false);
    expect(judge(w, sample)).toBe("ask");
    expect(judge(w, sample)).toBe("ask"); // it stands, and is not asked again
    expect(w.judging!.made).toMatchObject([{ choice: "gun", coded: "fire", pick: "ask", by: "jev" }]);
    w.t += STANDS + 1;
    expect(judge(w, sample)).toBeNull();
  });

  it("falls to the coded rule when nobody has answered by the next step, or the answer is no answer", () => {
    const w = out();
    startJudging(w, "ask");
    judge(w, sample);
    w.t += 0.5;
    expect(judge(w, sample)).toBe("fire");
    judge(w, { ...sample, about: "y" });
    answerJudgement(w, openJudgements(w)[0]!.id, { probs: {}, by: "rules" });
    expect(judge(w, { ...sample, about: "y" })).toBe("fire");
    expect(w.judging!.made.map((m) => m.by)).toEqual(["rules", "rules"]);
  });

  it("is drawn with the officers' own dice: by the seed the same, by the odds given, and nothing else's chance moved", () => {
    const draws = (seed: number): string[] => {
      const w = out(), before = w.rng.getState();
      startJudging(w, "ask", seed);
      const picks = Array.from({ length: 200 }, (_, i) => {
        const q = { ...sample, about: `n${i}` };
        judge(w, q);
        answerJudgement(w, openJudgements(w)[0]!.id, { probs: { fire: 0.25, ask: 0.75 }, by: "jev" });
        return judge(w, q)!;
      });
      expect(w.rng.getState()).toEqual(before);
      return picks;
    };
    const a = draws(5);
    expect(draws(5)).toEqual(a);
    expect(draws(6)).not.toEqual(a);
    expect(a.filter((x) => x === "ask").length).toBeGreaterThan(125);
    expect(a.filter((x) => x === "ask").length).toBeLessThan(175);
  });

  it("is never asked where it is settled, nor in a copy of the world", () => {
    const w = out();
    startJudging(w, "ask");
    expect(judge(w, { ...sample, settled: true })).toBe("fire");
    expect(openJudgements(w)).toEqual([]);
    expect(cloneWorld(w).judging).toBeUndefined();
  });
});

describe("the gun with a signal unread", () => {
  it("held back by the judge: he asks the captain instead, and fires none", () => {
    const w = out();
    startJudging(w, "ask");
    order(w, "recall the cutter");
    const r = run(w, 300, (j) => (j.choice === "gun" ? "ask" : j.coded));
    expect(r.asked.filter((j) => j.choice === "gun")).toHaveLength(1);
    expect(r.said).toContain("recall-unanswered");
    expect(r.said).not.toContain("gun");
    expect(gunFired(w)).toBe(false);
  });

  it("nobody answering, he fires it as the coded rule has it, a step later", () => {
    const w = out();
    startJudging(w, "ask");
    order(w, "recall the cutter");
    expect(run(w, 240).said).toContain("gun");
  });

  it("is not a judge's to fire under a quiet order", () => {
    const w = out();
    startJudging(w, "ask");
    order(w, "recall the cutter quietly");
    const r = run(w, 300, (j) => (j.choice === "gun" ? "fire" : j.coded));
    expect(r.asked.filter((j) => j.choice === "gun")).toEqual([]);
    expect(gunFired(w)).toBe(false);
  });
});

describe("a matter come due", () => {
  it("left by the judge is not spoken of, and is judged again when a while has gone by", () => {
    const w = out();
    startJudging(w, "ask");
    order(w, "recall the cutter quietly");
    const r = run(w, 90 + STANDS + 60, (j) => (j.choice === "raise" ? "leave" : j.coded));
    expect(r.said).not.toContain("recall-unanswered");
    const raise = r.asked.filter((j) => j.facts.matters?.[0]?.kind === "recall-unanswered");
    expect(raise).toHaveLength(2);
    expect(raise[1]!.raised - raise[0]!.raised).toBeGreaterThanOrEqual(STANDS);
  });
});

describe("noted, for the corpus", () => {
  it("each choice is written down once with the coded answer, and the game is the same game", () => {
    const a = out(), b = out();
    startJudging(b, "note");
    for (const w of [a, b]) order(w, "recall the cutter quietly");
    const ra = run(a, 600), rb = run(b, 600);
    expect(rb.said).toEqual(ra.said);
    expect(rb.asked).toEqual([]);
    expect({ ...b, judging: undefined }).toEqual({ ...a, judging: undefined });
    const gun = b.judging!.made.filter((m) => m.choice === "gun");
    expect(gun).toHaveLength(1);
    expect(gun[0]).toMatchObject({ coded: "ask", settled: true, facts: { quiet: "ordered", tried: [{ means: "flags" }], aims: [{ want: "alongside", stands: "unanswered" }] } });
  });
});

describe("what the officers know as they choose", () => {
  const facts = (w: World) => { startJudging(w, "note"); judge(w, { ...sample, boat: "first-cutter" }); return w.judging!.made[0]!.facts; };

  it("a boat in sight has a distance; one out of sight has none, and nobody can say how she does", () => {
    expect(facts(out({ m: 926 })).boat).toMatchObject({ name: "cutter", seen: true });
    const w = away("returning", null, { m: 926 });
    stepWorld(w);
    Object.assign(cutter(w)!.ship, { x: 60_000, y: 0 });
    const f = facts(w);
    expect(f.boat).toEqual({ name: "cutter", seen: false });
    expect(f.aims).toMatchObject([{ stands: "unseen", own: true }]);
    expect(f.aims[0]!.still).toBeUndefined();
  });

  it("an alarm along the coast is known only once it has been seen from the ship, whatever the coded rule goes by", () => {
    const w = out({ m: 926, hour: 23 });
    ours(w).lights = "darkened";
    const post = { id: "x", name: "x", x: 0, y: 0, height: 0, district: "x", neighbours: [], alarmedAt: 0 };
    w.alarm = { posts: [post], due: [] };
    expect(quietService(w)).toBe(false); // the game knows
    expect(facts(w)).toMatchObject({ roused: false, quiet: "darkened", dark: true }); // they do not
    w.alarm.posts = [{ ...post, seenTold: true }];
    expect(facts(w).roused).toBe(true);
  });
});
