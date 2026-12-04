/**
 * Jev on the first lieutenant's calibration corpus (docs/design/first-lieutenant.md, step L5).
 *
 * Offline (always): every situation in the corpus has Jev's recorded answer, and Jev's judgement
 * agrees with the coded rules where the rules are clear (he asks, or will ask shortly; or there is
 * nothing to raise). Where the user has labelled situations, the coded rules must agree with them.
 * With LIVE_JEV=1 (`./scripts/test.sh live`, which costs a little), Jev is asked about any situation
 * not yet recorded, and answers to situations no longer in the corpus are dropped.
 */
import { describe, expect, it } from "vitest";
import { agreement, askJev, JEV_FILE, lieutenantRequest, readSituations } from "../../src/cli/lieutenant-corpus.ts";
import { hashOf, Recording } from "../../src/command/recorded.ts";

const LIVE = process.env.LIVE_JEV === "1";

describe.skipIf(!LIVE)("asking Jev about the corpus (live)", () => {
  it("records an answer for every situation", async () => {
    await askJev(readSituations());
  }, 600_000);
});

describe("Jev's recorded judgement of the corpus", () => {
  const situations = readSituations();
  const rec = new Recording(JEV_FILE);

  it("covers every situation (regenerating the corpus needs a live run: ./scripts/test.sh live)", () => {
    const missing = situations.filter((s) => rec.get(hashOf(lieutenantRequest(s))) === undefined).map((s) => s.id);
    expect(missing).toEqual([]);
  });

  it("agrees with the coded rules where they are clear: he asks or soon will; or there is nothing to raise", () => {
    const a = agreement(situations.filter((s) => s.coded !== "raised"), rec);
    expect(a.codedVsJev.agree / a.codedVsJev.n).toBeGreaterThanOrEqual(0.9);
    expect(a.byCoded.ask.care!).toBeGreaterThan(0.65);
    expect(a.byCoded.pending.care!).toBeGreaterThan(0.65);
    expect(a.byCoded.leave.care!).toBeLessThan(0.35);
  });

  it("the coded rules agree with the user's labels, where there are any", () => {
    const a = agreement(situations.filter((s) => s.label), rec);
    if (a.codedVsLabel.n === 0) return; // none labelled yet: docs/review/lieutenant-labels.txt
    expect(a.codedVsLabel.agree / a.codedVsLabel.n).toBeGreaterThanOrEqual(0.8);
  });
});
