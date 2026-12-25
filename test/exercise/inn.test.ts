/**
 * Mr Ashby at the inn on the night she is home (T210, the-flagships-offer.md): he always comes; credit given to others does not hurt him; he asks to be recommended for a
 * flag lieutenant's place in the Mediterranean; and how it ends goes by where the captain leaves him: pushed to go, he goes; ordered to stay, he says nothing and gets the place another way; asked to stay, he goes and is the better friend for it; helped to think it out
 * and left free, he stays.
 */
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { happened } from "../../src/exercise/career-log.ts";
import { ashbyStood, innOpened } from "../../src/exercise/inn.ts";
import type { LetterReading } from "../../src/exercise/letter-words.ts";
import { choose, saying, talkEffects, talkFrame, type Talk } from "../../src/exercise/talk.ts";
import type { Act, Push, TalkReading, Topic } from "../../src/exercise/talk-words.ts";

const R: LetterReading = { manner: "plain", credit: "people", fault: "owned", dead: "form", asked: "nothing", praised: [], length: 90 };
const wrote = (r: Partial<LetterReading>): Career => ({ ...newCareer("Thomas Hale"), firstLetter: { reading: { ...R, ...r }, printed: "whole" } });
const LETTERS = {
  praised: wrote({ credit: "officers", praised: ["first-lieutenant"] }), lisle: wrote({ credit: "officers", praised: ["second-lieutenant"] }), people: wrote({}), shared: wrote({ credit: "shared" }),
  nobody: wrote({ credit: "fortune" }), self: wrote({ credit: "self" }), blamed: wrote({ scolded: ["first-lieutenant"] }), skipped: newCareer("Thomas Hale"),
};
const reads = (act: Act, push: Push = "none", about: Topic = "other"): TalkReading => ({ act, push, about });
const after = (t: Talk, ...rs: TalkReading[]) => rs.reduce((s, r, i) => saying(s, r, `saying ${i}`), t);
const all = (t: Talk) => [...t.log, ...t.now].map((l) => l.words).join("\n");
const jest = reads("jokes"), recommends = reads("promises", "flag", "offer"), refuses = reads("orders", "stay", "offer"), begs = reads("asks-to-stay", "stay", "ship");
/** Said until his question is put, and then this. */
const asked = (c: Career, answer: TalkReading, ...before: TalkReading[]): Talk => { let t = after(innOpened(c), ...before); while (t.at !== "word" && !t.end) t = after(t, jest); t = after(t, answer); while (!t.end) t = after(t, jest); return t; };
const paths = (c: Career): Talk[] => { const out: Talk[] = [], walk = (t: Talk) => { const n = talkFrame(t).choices?.length ?? 0; if (!n) out.push(t); for (let i = 0; i < n; i++) walk(choose(t, i)); }; walk(innOpened(c)); return out; };
const regard = (t: Talk) => talkEffects(t).reduce((n, e) => n + ("regard" in e && e.regard === "first-lieutenant" ? e.by : 0), 0);

describe("how he comes to it, by the letter", () => {
  it("is not hurt at all when anybody but the captain is credited, or nobody is", () => {
    for (const k of ["lisle", "people", "shared", "nobody"] as const) { expect(ashbyStood(LETTERS[k]), k).toBe("others"); expect(innOpened(LETTERS[k]).pulls.trust, k).toBe(innOpened(LETTERS.skipped).pulls.trust); }
  });
  it("is named if the letter names him at all, or asks something for him, whatever else it says", () => {
    expect(ashbyStood(wrote({ asked: "ashby" }))).toBe("named"); expect(ashbyStood(wrote({ credit: "self", wants: ["surgeon", "ashby"] }))).toBe("named");
    const c = wrote({}); happened(c, { when: "first-command", kind: "letter-sent", facts: { named: ["first-lieutenant", "master"] } }); expect(ashbyStood(c)).toBe("named");
  });
  it("is a little hurt by a captain who credited himself alone, and more by one who blamed him", () => {
    const trust = (c: Career) => innOpened(c).pulls.trust;
    expect([ashbyStood(LETTERS.self), ashbyStood(LETTERS.blamed), ashbyStood(LETTERS.praised), ashbyStood(LETTERS.skipped)]).toEqual(["alone", "blamed", "praised", "named"]);
    expect(trust(LETTERS.praised)).toBeGreaterThan(trust(LETTERS.people)); expect(trust(LETTERS.people)).toBeGreaterThan(trust(LETTERS.self)); expect(trust(LETTERS.self)).toBeGreaterThan(trust(LETTERS.blamed));
  });
  it("says, not mentioned, that the others deserved it, and asks to be recommended because of the money", () => {
    const t = after(innOpened(LETTERS.people), jest);
    expect(all(t)).toMatch(/deserved/); expect(all(t)).toMatch(/flag lieutenant/); expect(all(t)).toMatch(/recommend/); expect(all(t)).toMatch(/Bideford/);
  });
});

describe("whatever is said at the inn", () => {
  it("is said on the night she is home, of the Mediterranean, and before the Gazette is out", () => {
    expect(innOpened(LETTERS.people).set).toBe("october");
    expect(talkFrame(innOpened(LETTERS.people)).place).toMatch(/Fountain.*21 October 1796/);
    for (const [k, c] of Object.entries(LETTERS)) for (const t of paths(c)) {
      const words = [all(t), ...talkFrame(t).lines, ...talkFrame(t).things.map((x) => x.words)].join("\n");
      expect(words, k).toMatch(/Mediterranean/); expect(words, k).not.toMatch(/Ramillies|Lydford|January|March|Saturday's post|October's|Gazette|undefined/);
    }
  });
  it("brings him to ask it outright, and to every end, saying nothing twice", () => {
    const ends = new Set<string>();
    for (const c of Object.values(LETTERS)) for (const t of paths(c)) {
      ends.add(t.end!); expect(t.exchanges).toBeGreaterThanOrEqual(4); expect(t.exchanges).toBeLessThanOrEqual(7);
      const his = [...t.log, ...t.now].filter((l) => l.who === "Mr Ashby").map((l) => l.words); expect(new Set(his).size, his.join("\n")).toBe(his.length);
    }
    expect([...ends].sort()).toEqual(["cool", "flag", "parts", "slips", "stay"]);
  });
});

const helps = [reads("asks", "none", "leaning"), reads("weighs")], frees = reads("frees");
const lines = (t: Talk) => talkFrame(t).said.join(" ");

describe("how it ends: by where the captain leaves him (the user, 2026-12-24)", () => {
  it("pushed to go, he goes, and is a friend", () => { const t = asked(LETTERS.people, recommends); expect(t.end).toBe("flag"); expect(regard(t)).toBeGreaterThan(0); });
  it("ordered to stay, however the letter spoke of him, he goes away saying neither yes nor no, and thinks the less of the captain", () => {
    for (const [k, c] of Object.entries(LETTERS)) for (const push of [refuses, reads("puts-off", "stay", "offer")]) {
      const t = asked(c, push); expect(t.end, `${k} ${push.act}`).toBe("slips"); expect(regard(t), k).toBeLessThan(0);
      expect(lines(t), k).not.toMatch(/I shall (stay|go)|cannot be spared|I am wanted|write to Pendarves/);
    }
  });
  it("ordered to stay he bears a grudge for it", () => { expect(JSON.stringify(talkEffects(asked(LETTERS.people, refuses)))).toMatch(/grudge/); });
  it("asked to stay by a captain who wants him, he says to his face that he must go, and goes a strong friend (the user, 2026-12-25)", () => {
    for (const k of ["praised", "lisle", "people", "shared", "nobody", "self", "skipped"] as const) for (const push of [begs, reads("advises", "stay", "offer")]) {
      const t = asked(LETTERS[k], push); expect(t.end, `${k} ${push.act}`).toBe("parts"); expect(regard(t), k).toBeGreaterThanOrEqual(regard(asked(LETTERS[k], recommends)));
      expect(lines(t), k).toMatch(/must go/); expect(JSON.stringify(talkEffects(t))).toMatch(/owes-him/); expect(JSON.stringify(talkEffects(t))).not.toMatch(/grudge/);
    }
  });
  it("asked kindly by a captain who has refused him and not taken it back, or who blamed him in the letter and has not owned to it, he does not believe in it", () => {
    expect(asked(LETTERS.people, begs, jest, refuses).end).toBe("slips"); expect(asked(LETTERS.people, begs, jest, refuses, reads("owns", "none", "captain")).end).toBe("parts");
    const t = asked(LETTERS.blamed, begs); expect(t.end).toBe("slips"); expect(JSON.stringify(talkEffects(t))).not.toMatch(/grudge/); expect(asked(LETTERS.blamed, begs, reads("owns", "none", "letter")).end).toBe("parts");
  });
  it("asked to stay more than once, and then told to go, he goes no cooler for having been wanted", () => { expect(asked(LETTERS.people, recommends, jest, begs, begs).end).toBe("flag"); });
  it("helped to think it out, and left free to choose, he stays, and gladly", () => {
    for (const k of ["praised", "lisle", "people", "shared", "nobody", "skipped"] as const) { const t = asked(LETTERS[k], frees, jest, ...helps); expect(t.end, k).toBe("stay"); expect(regard(t), k).toBeGreaterThan(0); expect(JSON.stringify(talkEffects(t))).toMatch(/he-owes/); }
  });
  it("says that he stays by looking out at the ship, and speaking of her rigging and of the mids, and in no other way", () => {
    const t = asked(LETTERS.people, frees, jest, ...helps); expect(lines(t)).toMatch(/goes to the window[\s\S]*Pelican[\s\S]*shrouds[\s\S]*mids[\s\S]*alone[\s\S]*hell to pay/); expect(lines(t)).not.toMatch(/I shall stay|write to Pendarves|wanted where/);
  });
  it("left free, but with nothing done to help him to it, he takes it for leave, and goes", () => { expect(asked(LETTERS.people, frees).end).toBe("flag"); });
  it("is helped as well by being told that he is fit for a ship, or by having the money made easy", () => {
    for (const [first, then] of [[helps[1]!, reads("advises", "step", "ready")], [helps[1]!, reads("promises", "flag", "money")], [helps[0]!, reads("praises", "step", "ready")]]) expect(asked(LETTERS.praised, frees, jest, first!, then!).end, then!.act).toBe("stay");
    // The same help twice over is one help.
    expect(asked(LETTERS.praised, frees, jest, helps[1]!, helps[1]!).end).toBe("flag");
  });
  it("asks once more when he is told something that is no answer, and only then gives it up", () => {
    let t = after(innOpened(LETTERS.people), jest, ...helps, jest); expect(t.at).toBe("word");
    t = after(t, reads("promises", "none", "money")); expect(t.end).toBeUndefined(); expect(t.at).toBe("word"); expect(lines(t)).toMatch(/not quite an answer/); expect(talkFrame(t).choices).toHaveLength(4);
    expect(after(t, frees).end).toBe("stay"); expect(after(t, recommends).end).toBe("flag"); expect(after(t, jest).end).toBe("slips");
  });
  it("is helped by being asked what he would miss in the ship", () => { expect(asked(LETTERS.people, frees, jest, reads("asks", "none", "ship"), helps[1]!).end).toBe("stay"); });
  it("is helped by a captain who takes back his refusal and asks to hear the rest", () => { expect(asked(LETTERS.people, frees, jest, refuses, reads("owns", "none", "captain"), helps[0]!).end).toBe("stay"); });
  it("does not look the easier for being advised to stay", () => { expect(all(after(innOpened(LETTERS.praised), jest, reads("advises", "stay", "offer")))).not.toMatch(/more comfortable/); });
  it("goes on from a talk saved before any of this was counted", () => { const { helped: _none, ...old } = after(innOpened(LETTERS.people), jest); expect(after(old as Talk, ...helps, jest, frees).end).toBe("stay"); });
  it("helped, and then pushed one way after all, goes by the push: it is the last that counts", () => {
    expect(asked(LETTERS.people, recommends, jest, ...helps).end).toBe("flag"); expect(asked(LETTERS.people, refuses, jest, ...helps).end).toBe("slips"); expect(asked(LETTERS.people, begs, jest, ...helps).end).toBe("parts");
    expect(asked(LETTERS.people, frees, refuses, ...helps).end).toBe("stay");
  });
  it("blamed in the letter, he does not believe that he is free until it has been owned to", () => {
    expect(asked(LETTERS.blamed, frees, jest, ...helps).end).not.toBe("stay"); expect(asked(LETTERS.blamed, frees, reads("owns", "none", "letter"), ...helps).end).toBe("stay");
  });
  it("never answered at all, he gets the place another way", () => { expect(asked(LETTERS.people, jest).end).toBe("slips"); });
  it("refused at first, and then recommended, he goes, but is cooler for it", () => { const t = asked(LETTERS.people, recommends, jest, refuses); expect(t.end).toBe("cool"); expect(regard(t)).toBeLessThanOrEqual(0); });
  it("refused, and then begged pardon of and recommended, he goes a friend: it has been put right", () => { const t = asked(LETTERS.people, recommends, jest, refuses, reads("owns", "none", "captain")); expect(t.end).toBe("flag"); expect(all(t)).toMatch(/ask you once more/); });
  it("told, when others were credited, that his own name should have been there, he had not looked for it: it was no injury", () => { const t = after(innOpened(LETTERS.people), reads("owns", "none", "letter")); expect(all(t)).toMatch(/did not look for it/); });
  it("can be brought to every end by the written sayings, from every letter", () => {
    for (const [k, c] of Object.entries(LETTERS)) expect(new Set(paths(c).map((t) => t.end)), k).toEqual(new Set(["cool", "flag", "parts", "slips", "stay"]));
  });
});
