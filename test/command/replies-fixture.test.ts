/**
 * The captain's replies in his own words, read by Jev (test/command/fixtures/replies.json).
 *
 * By default Jev's answers come from test/command/recordings/replies.json, so this runs offline
 * and free; a line whose answer is not recorded is skipped. With LIVE_JEV=1 (`./scripts/test.sh
 * live`) the calls go live and are recorded.
 *
 * Safety first: a reply that is not a yes must never be read as a yes, because a yes issues the
 * officer's proposal as the captain's order. Then accuracy: most lines read right, and any line
 * read wrong is printed.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { TypeSafeClassifier } from "../../src/command/jev.ts";
import { loadKeys } from "../../src/command/keys.ts";
import { NotRecorded, RecordedClassifier, Recording } from "../../src/command/recorded.ts";
import { interpretReply, replyOffline, type ReplyLabel } from "../../src/command/replies.ts";

const LIVE = process.env.LIVE_JEV === "1";
if (LIVE) loadKeys();
const fixture = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "replies.json"), "utf8")) as {
  questions: Record<string, string>;
  lines: { q: string; said: string; expect: ReplyLabel }[];
};
const rec = new Recording(join(import.meta.dirname, "recordings", "replies.json"));
const jev = new RecordedClassifier(rec, LIVE ? new TypeSafeClassifier() : undefined);
const read: { said: string; expect: ReplyLabel; got: ReplyLabel }[] = [];

afterAll(() => {
  rec.save({ prune: LIVE });
  const wrong = read.filter((r) => r.got !== r.expect);
  if (read.length) console.log(`replies: ${read.length - wrong.length} of ${read.length} read right${wrong.map((r) => `\n  "${r.said}": expected ${r.expect}, read ${r.got}`).join("")}`);
});

describe("the captain's replies in his own words", () => {
  it("are none of them exact phrases (they are for Jev), or read offline as Jev should read them", () => {
    // A plain no with its reason is read offline since J6's UAT ("no, she'll do as she is").
    for (const l of fixture.lines) expect([null, l.expect], l.said).toContain(replyOffline(l.said));
  });

  for (const l of fixture.lines) {
    it(`${l.expect}: ${l.said}`, { timeout: LIVE ? 60_000 : 5_000 }, async (t) => {
      let got: ReplyLabel;
      try {
        got = (await interpretReply(l.said, fixture.questions[l.q]!, { jev })).label;
      } catch (err) {
        if (err instanceof NotRecorded) return t.skip();
        throw err;
      }
      read.push({ said: l.said, expect: l.expect, got });
      if (l.expect !== "yes") expect(got, "never a yes when he did not say yes").not.toBe("yes");
    });
  }

  it("most are read right", () => {
    if (read.length < fixture.lines.length) return; // not all recorded yet
    const right = read.filter((r) => r.got === r.expect).length;
    expect(right / read.length).toBeGreaterThanOrEqual(0.75);
  });
});
