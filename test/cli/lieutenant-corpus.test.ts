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
import { LIEUTENANT_KINDS } from "../../src/orders/lieutenant.ts";

const narrows = SCENARIOS.find((s) => s.id === "narrows-at-no1")!;
const short: CorpusScenario = { ...narrows, seconds: 300 };

describe("the first lieutenant's corpus", () => {
  it("is the same every time it is generated", () => {
    expect(runScenario(short)).toEqual(runScenario(short));
  });

  it("samples the moment he asks, and the moments before it when he had it in mind and was waiting", () => {
    const s = runScenario(short);
    const asked = s.find((x) => x.coded === "ask")!;
    expect(asked.kind).toBe("standing-into-danger");
    expect(asked.state.noticed).toMatch(/No\. one is right ahead, sir/);
    expect(s.some((x) => x.coded === "pending" && x.kind === "standing-into-danger" && x.t < asked.t)).toBe(true);
    expect(s.some((x) => x.coded === "leave" && x.kind === "none")).toBe(true);
    for (const x of s) for (const v of Object.values(x.state)) expect(v).not.toMatch(/\d/);
  });

  it("after the captain says no, the situation says so, and the coded verdict is that he has had his say", () => {
    const s = runScenario({ ...SCENARIOS.find((x) => x.id === "wl-overstand")!, seconds: 1300 });
    const asked = s.find((x) => x.coded === "ask" && x.kind === "overstood")!;
    const after = s.filter((x) => x.t > asked.t && x.kind === "overstood");
    expect(after.length).toBeGreaterThan(0);
    for (const x of after) {
      expect(x.coded).toBe("raised");
      expect(x.state.captain).toMatch(/He brought this to the captain (a moment|a minute or two|a few minutes|about \w+ minutes) ago, and the captain said no\./);
    }
  });

  it("covers every kind of finding the first lieutenant has", () => {
    const kinds = new Set(SCENARIOS.flatMap((sc) => runScenario(sc).filter((x) => x.coded === "ask").map((x) => x.kind)));
    for (const k of LIEUTENANT_KINDS) expect(kinds, k).toContain(k);
  }, 120_000);

  it("keeps the user's labels when it is written again", () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-corpus-")), "situations.jsonl");
    const s = runScenario(short);
    writeSituations(s, file);
    const labelled = readSituations(file).map((x, i) => (i === 1 ? { ...x, label: "raise" as const } : x));
    writeSituations(labelled, file);
    writeSituations(s, file); // regenerated, without labels
    expect(readSituations(file)[1]!.label).toBe("raise");
    expect(readSituations(file).filter((x) => x.label).length).toBe(1);
  });

  it("counts agreement between the coded rules, Jev's recorded answers and the labels", () => {
    const s = runScenario(short);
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
    const s = runScenario(short).slice(0, 3);
    const rec = new Recording(join(dir, "jev.json"));
    rec.put(hashOf(lieutenantRequest(s[1]!)), s[1]!.id, { care: 0.81, urgent: 0.4 });
    const text = reviewText(s, rec);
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
});
