/**
 * Mr Ashby at the inn on the night she is home (T210, the-flagships-offer.md): he always comes; credit given to others does not hurt him; he asks to be recommended for a
 * flag lieutenant's place in the Mediterranean; and what hurts him is to be refused it and kept.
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
    expect([...ends].sort()).toEqual(["cool", "flag", "hurt", "stay"]);
  });
});

describe("how it ends", () => {
  it("recommended, he goes, and is a friend", () => { const t = asked(LETTERS.people, recommends); expect(t.end).toBe("flag"); expect(regard(t)).toBeGreaterThan(0); });
  it("refused and kept, he stays, hurt, and is less the captain's man; and that however the letter spoke of him", () => {
    for (const [k, c] of Object.entries(LETTERS)) { const t = asked(c, refuses); expect(t.end, k).toBe("hurt"); expect(regard(t), k).toBeLessThan(0); expect(JSON.stringify(talkEffects(t))).toMatch(/grudge/); expect(talkFrame(t).lines.join(" ")).not.toMatch(/another ship/); }
  });
  it("refused at first, and then recommended, he goes, but is cooler for it", () => { const t = asked(LETTERS.people, recommends, jest, refuses); expect(t.end).toBe("cool"); expect(regard(t)).toBeLessThanOrEqual(0); });
  it("refused, and then begged pardon of and recommended, he goes a friend: it has been put right", () => { const t = asked(LETTERS.people, recommends, jest, refuses, reads("owns", "none", "captain")); expect(t.end).toBe("flag"); expect(all(t)).toMatch(/ask you once more/); });
  it("refused again after that, he does not thank the captain for his handsome words", () => { const t = asked(LETTERS.people, refuses, jest, refuses, reads("owns", "none", "captain")); expect(t.end).toBe("hurt"); expect(all(t)).not.toMatch(/handsome of you/); });
  it("told, when others were credited, that his own name should have been there, he had not looked for it: it was no injury", () => { const t = after(innOpened(LETTERS.people), reads("owns", "none", "letter")); expect(all(t)).toMatch(/did not look for it/); expect(all(t)).not.toMatch(/given back to him/); });
  it("asked to stay is not refused: he may stay, and gladly", () => { const t = asked(LETTERS.praised, begs); expect(t.end).toBe("stay"); expect(regard(t)).toBeGreaterThan(0); });
});
