/**
 * Beating up to No. 1 by its lay lines, the master holds his board until he fetches the point a clearance to
 * windward of it, though the mark itself has come out of the dead angle (ticket T69). At seed 4 of windward and
 * leeward he stood for the mark itself once he could lie it, came up below it on the wrong hand for rounding it to
 * larboard, and tacked and wore beside it for 25 minutes, missing stays twice: par 116 minutes, against 98 before
 * T64 and 86 to 91 at seeds 1 to 3. The fault: the mark came out of the dead angle before the point to windward of
 * it, and with that point on the table's lay line a puff took her from his own judgement of it (`laid`) to plain
 * steering for the mark, which tacked by the table. After it, par is 104 minutes: the rest is a header after the
 * lay-line tack, and the slow tacks of par's sail plan (about four minutes each, into sternway).
 */
import { describe, expect, it } from "vitest";
import { computePar, normalWay } from "../../src/exercise/par.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";

/**
 * Par's run: the turns begun between the gate and No. 1, and the minutes from the gate to No. 1 (82.7 at seed 4 before
 * T69, with a wear; 72 after).
 */
function upToNo1(seed: number): { turns: string[]; minutes: number } {
  const w = createTrial("windward-leeward", seed, { par: false }), ex = w.exercise!;
  if (ex.kind !== "course") throw new Error("a course trial");
  w.officers.enabled = false;
  normalWay(ex).begin(w);
  const turns: string[] = [];
  let last: string | undefined, gate: number | null = null;
  for (const end = w.t + 3 * 3600; w.t < end && ex.progress.leg < 2;) {
    stepWorld(w);
    const kind = ours(w).crew.manoeuvre?.kind;
    if (ex.progress.leg === 1) {
      gate ??= w.t;
      if (kind && kind !== last) turns.push(kind);
    }
    last = kind;
  }
  return { turns, minutes: gate === null || ex.progress.leg < 2 ? Infinity : (w.t - gate) / 60 };
}

describe("the master beats up to No. 1 by the point to windward of it (T69)", () => {
  it("at seed 4 he never wears beside No. 1, and par is under 110 minutes", () => {
    const run = upToNo1(4);
    expect(run.turns.filter((k) => k === "wear")).toEqual([]);
    expect(run.minutes).toBeLessThan(78);
    const par = computePar(createTrial("windward-leeward", 4, { par: false })).time!;
    expect(par / 60).toBeLessThan(110);
  });
});
