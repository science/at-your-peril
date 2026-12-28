/**
 * The question put to Jev about an officer's choice (docs/design/orders-as-aims.md, A7): what he is told, in words and with no figures; both orders of
 * the options, so that a leaning to the first is taken out; and the mind's answer, his or none.
 */
import { describe, expect, it } from "vitest";
import { fromJevOfficer, JevOfficerMind, officerKey, officerRequest, RecordedJevOfficer, type JevOfficerAnswers, type JevOfficerRequest } from "../../src/command/officer-mind.ts";
import { Recording } from "../../src/command/recorded.ts";
import type { Judgement } from "../../src/orders/judged.ts";

const gun: Judgement = {
  id: 1, key: "gun|first-cutter#2", choice: "gun", options: ["fire", "ask"], coded: "fire", raised: 100,
  facts: {
    aims: [{ want: "alongside", name: "cutter", owner: "first-lieutenant", ago: 95, stands: "unanswered" }], quiet: null, roused: false, dark: true,
    boat: { name: "cutter", seen: true, range: 5556 }, tried: [{ means: "flags", ago: 90 }, { means: "lantern", ago: 70 }],
    last: { spec: { kind: "steer", heading: 90 }, ago: 1500 }, refused: { kind: "could-carry-more", ago: 400 }, way: 2.5, hoveTo: false,
  },
};
const first: Judgement = {
  id: 2, key: "first|a & b", choice: "first", options: ["boat-coming-back|coming first-cutter", "could-carry-more|plain sail"], coded: "boat-coming-back|coming first-cutter", raised: 100,
  facts: { aims: [], quiet: "darkened", roused: false, dark: true, way: 0, hoveTo: true, matters: [
    { role: "first-lieutenant", kind: "boat-coming-back", nature: "objective", facts: { name: "cutter", tack: "starboard", lee: "larboard" }, proposal: { kind: "heave-to" }, said: "The cutter's coming back to us, sir, and we're not hove to. Shall we heave to, sir?" },
    { role: "master", kind: "could-carry-more", nature: "opportunity", facts: { pointOfSail: "reaching", tack: "starboard", proposed: "plain sail", gainKn: "1.2" }, proposal: { kind: "make-sail", preset: "plain sail" }, said: "She'll bear more sail than this, sir. Shall I make sail?" },
  ] },
};
const text = (r: JevOfficerRequest) => JSON.stringify(r);
const answers = (a: Record<string, number>, b: Record<string, number>): JevOfficerAnswers => ({ forward: a, backward: b });

describe("what Jev is told", () => {
  it("is in words, with no figures and none of the game's own names for things", () => {
    for (const j of [gun, first]) expect(Object.values(officerRequest(j).state).join(" ")).not.toMatch(/\d|undefined|null|first-cutter|could-carry|boat-coming/);
    const s = Object.values(officerRequest(gun).state).join(" ");
    expect(s).toMatch(/cutter/);
    expect(s).toMatch(/flags.*lantern/);
    expect(s).toMatch(/dark/i);
  });

  it("does not hold what the coded rule would do", () => {
    const other: Judgement = { ...gun, coded: "ask", settled: true };
    expect(text(officerRequest(other))).toBe(text(officerRequest(gun)));
  });

  it("says a boat out of sight is out of sight, and gives no distance", () => {
    const s = Object.values(officerRequest({ ...gun, facts: { ...gun.facts, boat: { name: "cutter", seen: false } } }).state).join(" ");
    expect(s).toMatch(/out of sight/);
    expect(s).not.toMatch(/miles|cable/);
  });

  it("puts the options both ways about, with the same words", () => {
    const q = officerRequest(first).questions;
    expect(Object.keys(q.backward.criteria)).toEqual(Object.keys(q.forward.criteria).reverse());
    expect(Object.fromEntries(Object.entries(q.backward.criteria))).toEqual(q.forward.criteria);
  });
});

describe("his answer", () => {
  it("is the mean of the two, by the game's options", () => {
    expect(fromJevOfficer(gun, answers({ a: 0.8, b: 0.2 }, { a: 0.4, b: 0.6 }))!.probs).toEqual({ fire: expect.closeTo(0.6), ask: expect.closeTo(0.4) });
  });

  it("is none when there are no odds in it", () => {
    expect(fromJevOfficer(gun, answers({}, {}))).toBeNull();
  });

  it("is played again from the record, and a changed question is not", async () => {
    const rec = new Recording("no/such/file.json"), r = officerRequest(gun);
    rec.put(officerKey(r), "x", answers({ a: 1, b: 0 }, { a: 1, b: 0 }));
    expect((await new RecordedJevOfficer(rec).ask(r)).forward).toEqual({ a: 1, b: 0 });
    await expect(new RecordedJevOfficer(rec).ask(officerRequest(first))).rejects.toThrow(/No recorded answer/);
    expect((await new JevOfficerMind(new RecordedJevOfficer(rec)).decide(gun))!.probs.fire).toBe(1);
  });
});
