/** The corpus of the officers' choices (docs/design/orders-as-aims.md, A7): how it is made, thinned, scored and priced. Nothing is asked here. */
import type { MatterFacts } from "../../src/orders/judged.ts";
import { judgedState } from "../../src/present/judged-words.ts";
import { describe, expect, it } from "vitest";
import { agreementOf, distinct, estimateOf, groupOf, JEV_FILE, readChoices, sampleOf, thinned, type CorpusChoice } from "../../src/cli/officer-corpus.ts";
import { officerKey, officerRequest } from "../../src/command/officer-mind.ts";
import { Recording } from "../../src/command/recorded.ts";
import { playedFor, type CorpusGame } from "../../scripts/officer-corpus.ts";
import { away } from "../support/order-table.ts";

const gun = (id: string, o: Partial<CorpusChoice> = {}, ago = 90): CorpusChoice => ({
  id, game: "g", seed: 3, t: 100, choice: "gun", options: ["fire", "ask"], coded: "fire", ...o,
  facts: { aims: [], quiet: null, roused: false, dark: false, boat: { name: "cutter", seen: true, range: 5556 }, tried: [{ means: "flags", ago }], way: 0, hoveTo: false, ...o.facts },
});
const answered = (c: CorpusChoice, rec: Recording, fire: number, back = fire): void =>
  rec.put(officerKey(officerRequest(c)), c.id, { forward: { a: fire, b: 1 - fire }, backward: { a: back, b: 1 - back } });

describe("the corpus", () => {
  it("is drawn from a game played by the coded rules, each choice with their answer and the words said", () => {
    const g: CorpusGame = { id: "recalled quietly", seed: 3, minutes: 12, make: () => away("leading", () => ({ kind: "follow" }), { m: 5556 }), lines: ["recall the cutter quietly"] };
    const cs = playedFor(g);
    expect(cs.map((c) => c.choice)).toEqual(expect.arrayContaining(["gun", "raise"]));
    expect(cs.find((c) => c.choice === "gun")).toMatchObject({ coded: "ask", settled: true, seed: 3 });
    expect(cs.find((c) => c.choice === "raise")!.facts.matters![0]!.said).toMatch(/recall, sir/);
    expect(playedFor(g)).toEqual(cs);
  });

  it("holds each question once, and a sample takes something of every kind", () => {
    const a = gun("a"), same = gun("b", { t: 999 }), other = gun("c", {}, 1500), quiet = gun("d", { coded: "ask", settled: true, facts: { ...a.facts, quiet: "ordered" } });
    expect(distinct([a, same, other, quiet]).map((c) => c.id)).toEqual(["a", "c", "d"]);
    expect(groupOf(a)).not.toBe(groupOf(quiet));
    const s = sampleOf([a, other, gun("e", {}, 2400), quiet], 2);
    expect(s).toHaveLength(2);
    expect(new Set(s.map(groupOf)).size).toBe(2);
    expect(thinned([a, other, gun("e", {}, 2400), gun("f", {}, 4000), quiet], 2).map((c) => c.id)).toEqual(["a", "e", "d"]);
  });

  it("is scored by his likelier option against the coded answer, those settled told apart, and his leaning to the first measured", () => {
    const rec = new Recording("no/such/file.json"), a = gun("a"), b = gun("b", {}, 1500), q = gun("q", { coded: "ask", settled: true, facts: { ...a.facts, quiet: "ordered" } }), un = gun("u", {}, 4000);
    answered(a, rec, 0.9); answered(b, rec, 0.4, 0.2); answered(q, rec, 0.1);
    const r = agreementOf([a, b, q, un], rec);
    expect(r.open).toEqual({ n: 2, agree: 1 });
    expect(r.settled).toEqual({ n: 1, agree: 1 });
    expect(r.unasked).toBe(1);
    expect(r.rows.find((x) => x.c.id === "b")).toMatchObject({ jev: "ask", agrees: false, coded: expect.closeTo(0.3) });
    expect(r.leaning).toBeCloseTo(0.2 / 3);
  });

  it("is priced before it is asked", () => {
    const e = estimateOf([gun("a"), gun("b", {}, 1500)]);
    expect(e.calls).toBe(2);
    expect(e.tokens).toBeGreaterThan(200);
    expect(e.dollars).toBeCloseTo((e.tokens * 0.042) / 1e6);
  });
});

describe("the corpus as it is kept", () => {
  it("can be put to Jev whole: every question is in words, with no figures and nothing undefined", () => {
    const cs = readChoices();
    expect(cs.length).toBeGreaterThan(50);
    for (const c of cs) {
      const r = officerRequest(c), all = [...Object.values(r.state), r.questions.forward.instructions, ...Object.values(r.questions.forward.criteria)].join(" ");
      expect(all, c.id).not.toMatch(/\d|undefined|null|NaN|\[object/);
      expect(c.options, c.id).toContain(c.coded);
    }
  });

  it("tells the judge the captain's standing rule where it bears: of a gun and a lantern, and not of what is worth saying", () => {
    const { facts } = gun("a", {});
    expect(judgedState("gun", facts).rule).toMatch(/without coming back for leave.*quiet/);
    expect(judgedState("lantern", facts).rule).toBeDefined();
    expect(judgedState("raise", facts).rule).toBeUndefined();
  });

  it("says only what is so: the rule's own examples, a boat under our lee only when she is there, and a matter just refused not called new", () => {
    const f = gun("a", {}).facts;
    expect(judgedState("gun", f).rule).toContain("a gun, a rocket, a blue light");
    const standing = (range: number) => judgedState("raise", { ...f, aims: [{ want: "alongside", name: "cutter", owner: "first-lieutenant", ago: 95, stands: "standing-by" }], boat: { name: "cutter", seen: true, range } }).orders;
    expect(standing(100)).toContain("under our lee");
    expect(standing(2500)).not.toContain("under our lee");
    const m = { key: "k", kind: "way-on-for-boat", role: "master", facts: {}, said: "Shall we heave to, sir?" } as unknown as MatterFacts;
    const raise = (kind: string) => judgedState("raise", { ...f, matters: [m], refused: { kind, ago: 60 } } as typeof f).matter;
    expect(raise("could-carry-more")).toContain("He has not said it to him before.");
    expect(raise("way-on-for-boat")).not.toContain("He has not said it to him before.");
  });

  it("does not hide the captain's no: to the matter told before, or to another since", () => {
    const m = { key: "k", kind: "way-on-for-boat", role: "master", facts: {}, said: "Shall we heave to, sir?" } as unknown as MatterFacts;
    const again = (kind: string, ago: number) => judgedState("raise", { ...gun("a", {}).facts, matters: [m], again: 300, refused: { kind, ago } } as CorpusChoice["facts"]);
    expect(again("way-on-for-boat", 240).matter).toContain("and the captain said no.");
    expect(again("way-on-for-boat", 240).captain).toContain("not lately refused his officers anything else");
    expect(again("way-on-for-boat", 500).matter).toContain("did not take it up");
    expect(again("could-carry-more", 60).matter).toContain("did not take it up");
    expect(again("could-carry-more", 60).captain).toContain("the captain said no to his officers about more sail");
  });

  it("has Jev's recorded answer to every choice (after `generate`: LIVE_JEV=1 npx tsx scripts/officer-corpus.ts jev, which is paid)", () => {
    const a = agreementOf(readChoices(), new Recording(JEV_FILE));
    expect(a.unasked).toBe(0);
    expect(Math.abs(a.leaning)).toBeLessThan(0.1); // the order of the options hardly moves him, and both are asked
    // The user's own ruling, told to him, is the one thing he may be held to: loud, the gun is fired; quiet, he asks.
    const guns = a.rows.filter((r) => r.c.choice === "gun");
    expect(guns.length).toBeGreaterThan(20);
    expect(guns.filter((r) => !r.agrees).map((r) => r.c.id)).toEqual([]);
  });
});
