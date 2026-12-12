/**
 * The first lieutenant's calibration corpus (step L5), offline: the situations are generated the
 * same way every time, labels survive regeneration, and agreement is counted from recorded answers.
 * Asking Jev is never done here (it costs money; LIVE_JEV=1 and the user's approval).
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agreement, lieutenantRequest, readReview, readSituations, reviewText, runScenario, SCENARIOS, writeSituations, type CorpusScenario } from "../../src/cli/lieutenant-corpus.ts";
import { hashOf, Recording } from "../../src/command/recorded.ts";
import { COURSE_KINDS } from "../../src/orders/lieutenant.ts";

const narrows = SCENARIOS.find((s) => s.id === "narrows-at-no1")!;
const short: CorpusScenario = { ...narrows, seconds: 300 };
/** The short scenario run once for the tests that only read it (T16); the first test runs it twice of its own. */
let shortRun: ReturnType<typeof runScenario> | undefined;
const shortOnce = () => (shortRun ??= runScenario(short));

describe("the first lieutenant's corpus", () => {
  it("is the same every time it is generated", () => {
    expect(runScenario(short)).toEqual(runScenario(short));
  });

  it("samples the moment he asks, and the moments before it when he had it in mind and was waiting", () => {
    const s = shortOnce();
    const asked = s.find((x) => x.coded === "ask")!;
    expect(asked.kind).toBe("standing-into-danger");
    expect(asked.state.noticed).toMatch(/No\. one is right ahead, sir/);
    expect(s.some((x) => x.coded === "pending" && x.kind === "standing-into-danger" && x.t < asked.t)).toBe(true);
    expect(s.some((x) => x.coded === "leave" && x.kind === "none")).toBe(true);
    for (const x of s) for (const v of Object.values(x.state)) expect(v).not.toMatch(/\d/);
  });

  it("after the captain says no, nothing more is sampled about that matter: whether he speaks again is the re-raise rule's, not Jev's", () => {
    const s = runScenario({ ...SCENARIOS.find((x) => x.id === "wl-overstand")!, seconds: 2400 });
    const asked = s.find((x) => x.coded === "ask" && x.kind === "overstood")!;
    const after = s.filter((x) => x.t > asked.t && x.kind === "overstood");
    for (const x of after) expect(x.coded).toBe("ask"); // only as it grows worse, by the rule
    expect(s.map((x) => x.coded as string)).not.toContain("raised");
  });

  it("covers every kind of finding the first lieutenant has", async () => {
    // Scenario by scenario, yielding between them: a minute of simulation without a break starves
    // the test worker's messages to vitest under a loaded full run (its 60 s RPC timeout).
    const kinds = new Set<string>();
    for (const sc of SCENARIOS) {
      for (const x of runScenario(sc)) if (x.coded === "ask") kinds.add(x.kind);
      await new Promise((r) => setImmediate(r));
    }
    for (const k of COURSE_KINDS) expect(kinds, k).toContain(k);
  });

  it("keeps the user's labels when it is written again", () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-corpus-")), "situations.jsonl");
    const s = shortOnce();
    writeSituations(s, file);
    const labelled = readSituations(file).map((x, i) => (i === 1 ? { ...x, label: "raise" as const } : x));
    writeSituations(labelled, file);
    writeSituations(s, file); // regenerated, without labels
    expect(readSituations(file)[1]!.label).toBe("raise");
    expect(readSituations(file).filter((x) => x.label).length).toBe(1);
  });

  it("counts agreement between the coded rules, Jev's recorded answers and the labels", () => {
    const s = shortOnce();
    const asked = s.find((x) => x.coded === "ask")!, quiet = s.find((x) => x.coded === "leave")!;
    const rec = new Recording(join(mkdtempSync(join(tmpdir(), "ayp-corpus-")), "jev.json"));
    rec.put(hashOf(lieutenantRequest(asked)), asked.id, { care: 0.9, urgent: 0.8 });
    rec.put(hashOf(lieutenantRequest(quiet)), quiet.id, { care: 0.7, urgent: 0.1 }); // Jev would have spoken
    const a = agreement([{ ...asked, label: "raise" }, { ...quiet, label: "leave" }], rec);
    expect(a.codedVsJev).toEqual({ n: 2, agree: 1 });
    expect(a.byCoded.ask).toEqual({ n: 1, care: 0.9, urgent: 0.8 });
    expect(a.codedVsLabel).toEqual({ n: 2, agree: 2 });
    expect(a.jevVsLabel).toEqual({ n: 2, agree: 1 });
  });
});

describe("the review document", () => {
  it("lists each situation for the user to label, and reads the labels and notes back", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-review-"));
    const s = shortOnce().slice(0, 3);
    const rec = new Recording(join(dir, "jev.json"));
    rec.put(hashOf(lieutenantRequest(s[1]!)), s[1]!.id, { care: 0.81, urgent: 0.4 });
    const text = reviewText(s, rec, { all: true });
    expect(text).toMatch(new RegExp(`=== 2\\. ${s[1]!.id.replace(".", "\\.")} ===`));
    expect(text).toMatch(/Jev: raise \(care 0\.81, urgent 0\.40\)/);
    expect(text).toMatch(/Jev: not asked/);
    expect(text).toMatch(/Noticed: /);
    expect(text.match(/^LABEL \(raise, leave or skip\):\s*$/gm)?.length).toBe(3);
    // The user fills in two of them.
    const filled = text
      .replace(/(=== 1\.[^\n]*===[\s\S]*?LABEL \(raise, leave or skip\):)[^\n]*/, "$1 leave")
      .replace(/(=== 2\.[^\n]*===[\s\S]*?LABEL \(raise, leave or skip\):)[^\n]*\nNOTE:[^\n]*/, "$1 Raise\nNOTE: a frigate's first lieutenant would speak\nat once here.");
    const read = readReview(filled);
    expect(read.get(s[0]!.id)).toEqual({ label: "leave" });
    expect(read.get(s[1]!.id)).toEqual({ label: "raise", note: "a frigate's first lieutenant would speak at once here." });
    expect(read.has(s[2]!.id)).toBe(false);
  });

  it("by default lists only the situations worth the user's time: Jev unsure, Jev and the rules at odds, or Jev not asked", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-review-"));
    const s = shortOnce();
    const asked = s.find((x) => x.coded === "ask")!, q = s.find((x) => x.coded === "leave")!;
    const quiet = [q, { ...q, id: `odds-${q.id}`, state: { ...q.state, captain: "The captain has declined his officers' advice once lately." } }];
    const rec = new Recording(join(dir, "jev.json"));
    rec.put(hashOf(lieutenantRequest(asked)), asked.id, { care: 0.55, urgent: 0.4 }); // unsure
    rec.put(hashOf(lieutenantRequest(quiet[0]!)), quiet[0]!.id, { care: 0.1, urgent: 0.1 }); // sure, and agrees
    rec.put(hashOf(lieutenantRequest(quiet[1]!)), quiet[1]!.id, { care: 0.8, urgent: 0.2 }); // sure, and at odds
    const text = reviewText([asked, quiet[0]!, quiet[1]!], rec);
    expect(text).toContain(`=== 1. ${quiet[1]!.id} ===`); // at odds: first
    expect(text).toContain(`=== 2. ${asked.id} ===`);
    expect(text).toMatch(/Why it is here: Jev is unsure \(care 0\.55\)\./);
    expect(text).not.toContain(`. ${quiet[0]!.id} ===`);
    expect(text).toMatch(/1 situation where the rules and Jev agree with confidence is left out/);
  });
});
