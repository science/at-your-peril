/**
 * The first lieutenant's calibration corpus (step L5), offline: the situations are generated the
 * same way every time, labels survive regeneration, and agreement is counted from recorded answers.
 * Asking Jev is never done here (it costs money; LIVE_JEV=1 and the user's approval).
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agreement, lieutenantRequest, readSituations, runScenario, SCENARIOS, writeSituations, type CorpusScenario } from "../../src/cli/lieutenant-corpus.ts";
import { hashOf, Recording } from "../../src/command/recorded.ts";

const narrows = SCENARIOS.find((s) => s.id === "narrows-at-no1")!;
const short: CorpusScenario = { ...narrows, seconds: 300 };

describe("the first lieutenant's corpus", () => {
  it("is the same every time it is generated", () => {
    expect(runScenario(short)).toEqual(runScenario(short));
  });

  it("samples the moment he asks, and the moments before it when he had it in mind", () => {
    const s = runScenario(short);
    const asked = s.find((x) => x.coded === "ask")!;
    expect(asked.kind).toBe("standing-into-danger");
    expect(asked.state.noticed).toMatch(/No\. one is right ahead, sir/);
    expect(s.some((x) => x.coded === "watch" && x.kind === "standing-into-danger" && x.t < asked.t)).toBe(true);
    expect(s.some((x) => x.coded === "leave" && x.kind === "none")).toBe(true);
    for (const x of s) for (const v of Object.values(x.state)) expect(v).not.toMatch(/\d/);
  });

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
    expect(a.codedVsLabel).toEqual({ n: 2, agree: 2 });
    expect(a.jevVsLabel).toEqual({ n: 2, agree: 1 });
  });
});
