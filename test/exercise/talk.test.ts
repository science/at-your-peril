/** Mr Ashby's talk in the inn (in-your-own-words.md, "The first lieutenant's scene"): how it moves and where it ends. */
import { describe, expect, it } from "vitest";
import { AGAIN, ANSWERS, arriving, COMING_TO_IT, ENDS, HARBOUR, LOAN, MOMENTS, PARDON, PUTS_IT_AGAIN, REPLIES, SAID_AGAIN, type Act, type Push, type TalkReading, type Topic } from "../../src/exercise/talk-words.ts";
import { choose, halves, hear, readerOf, readingOf, saying, startTalk, TALK_QUESTIONS, talkEffects, talkFrame, type Talk, type TalkReader } from "../../src/exercise/talk.ts";
import { Rng } from "../../src/core/rng.ts";
import { askNobody, type Answers, type Ask } from "../../src/core/questions.ts";
import trialLines from "../fixtures/talk/trial.json" with { type: "json" };
import { careerOf, ENDINGS, everyPath, LETTERS, shares } from "./talk-paths.ts";

/** The trial's 52 lines, each with the readings allowed and Jev's real answers (docs/review/jev-letter-trial). */
const trial = trialLines as unknown as { text: string; act: Act[]; push: Push[]; a: Answers<typeof TALK_QUESTIONS> }[];
const reads = (act: Act, push: Push = "none", about: Topic = "other"): TalkReading => ({ act, push, about });
const talk = (letter: Talk["letter"] = "named", regard = 0, killed = 0) => startTalk(careerOf(regard), { letter, killed });
/** Say these, one after another. */
const after = (t: Talk, ...rs: TalkReading[]) => rs.reduce((s, r, i) => saying(s, r, `saying ${i}`), t);
const text = (t: Talk) => t.now.map((l) => l.words).join("\n");
const jest = reads("jokes");

describe("his step asked for in the letter of the spring (the user, 2026-12-23)", () => {
  const all = (t: Talk) => [...t.log, ...t.now];
  for (const spring of ["sent", "refused"] as const) it(`${spring}: he says so before anything is asked, and nobody afterwards speaks as if it were the first time`, () => {
    const paths = everyPath(spring), asking = new Set<string>();
    for (const { talk: t } of paths) {
      const words = all(t).map((l) => l.words).join("\n");
      expect(words).toMatch(/you asked Sir Edmund for a step for me/);
      expect(words).toMatch(spring === "sent" ? /My name went up to their Lordships in May/ : /Sir Edmund wanted something to ask it on/);
      expect(words).not.toMatch(/Would you put my name to Sir Edmund|It would need somebody to say it to Sir Edmund\.|if you did not write to Sir Edmund, sir/);
      for (const l of all(t)) if (/Would you do it\?/.test(l.words)) asking.add(l.words);
      if (spring === "sent" && t.end === "step") expect(ENDS.step.after({ letter: t.letter, trust: 0, killed: 0, ship: "Pelican", spring }, false).join(" ")).not.toMatch(/name is on the list/);
    }
    expect(asking.size).toBeGreaterThan(0); for (const w of asking) expect(w).toMatch(/ask him again/);
  });
  it("the captain who was told not to ask before the new year says that it is the new year", () => {
    const says = (spring?: "sent" | "refused") => MOMENTS.word.says({ letter: "named", trust: 1, killed: 0, ship: "Pelican", spring }).map((x) => x.words).join("\n");
    expect(says("sent")).toMatch(/not to ask again before the new year\. It is the new year/); expect(says("refused")).toMatch(/ask him again/); expect(says()).toMatch(/^I will write to him tonight/);
  });
  it("ends as often each way as it did, for only the words are changed", () => { expect(shares(everyPath("sent"))).toEqual(shares(everyPath())); });
  it("a letter that was never printed had nothing left out of it by the Gazette", () => {
    const of = (letter: Talk["letter"]) => MOMENTS.letter.lines({ letter, trust: 0, killed: 0, ship: "Pelican", spring: "refused" }).join(" ");
    expect(of("unprinted")).not.toMatch(/leaves that sort of thing out/); expect(of("named")).toMatch(/leaves that sort of thing out/);
  });
  it("not asked for, nothing is said of it", () => { for (const { talk: t } of everyPath()) expect(all(t).map((l) => l.words).join("\n")).not.toMatch(/a step for me|new year/); });
});

describe("how the talk goes", () => {
  it("opens in the inn on the captain's letter, with three things to say", () => {
    const f = talkFrame(talk("leftout"));
    expect(f).toMatchObject({ where: "inn", hour: "day", harbour: "flagship-lying", speaker: "Mr Ashby", beat: "letter", own: true, log: [] });
    expect(f.lines.join("\n")).toMatch(/^The Fountain/);
    expect(f.said).toEqual([expect.stringMatching(/It was a very clear account/)]);
    expect(f.choices).toHaveLength(3);
  });

  it("goes by the letter, the offer, what he lets out and what he asks for, and ends in four", () => {
    let t = talk();
    const at = [t.at];
    for (let i = 0; i < 3; i++) { t = after(t, jest); at.push(t.at); }
    expect(at).toEqual(["letter", "offer", "doubt", "opinion"]);
    expect(talkFrame(t).end).toBeUndefined();
    t = after(t, jest);
    expect(talkFrame(t).beat).toBe("done");
    expect(talkFrame(t).choices).toBeUndefined();
    expect(saying(t, jest, "more")).toEqual(t);
  });

  it("lets out the money when that weighs more, and nothing to a captain he does not trust", () => {
    expect(after(talk("praised"), jest, jest).at).toBe("money");
    expect(after(talk("leftout"), jest, jest).at).toBe("shut");
  });

  it("answers in two halves: what was said, and then the next thing", () => {
    const t = saying(after(talk(), jest), reads("advises", "flag", "offer"), "Go.");
    const f = talkFrame(t);
    expect(f.log.at(-1)).toEqual({ who: "You", words: "Go." });
    expect(f.said[0]).toBe(REPLIES.advises.flag!({ letter: "named", trust: 1, killed: 0, ship: "Pelican" }));
    expect(f.said.at(-1)).toMatch(/excellent first lieutenant/);
  });

  it("answers a captain who asks, over the letter, what he came about", () => {
    const f = talkFrame(after(talk("blamed"), reads("asks", "none", "offer")));
    expect(f.said[0]).toBe(COMING_TO_IT({ letter: "blamed", trust: 0, killed: 0, ship: "Pelican" }));
    expect(f.beat).toBe("offer");
  });

  it("has an answer when the same thing is said to him again, once, and none is passed over in silence", () => {
    const stay = reads("asks-to-stay", "stay", "ship");
    const t = after(talk("leftout"), jest, stay, stay);
    expect(text(t)).toContain(SAID_AGAIN["asks-to-stay"]);
    expect(t.log.map((l) => l.words).join()).not.toContain(SAID_AGAIN["asks-to-stay"]);
  });

  it("keeps the thread of the matter through a question, for whoever reads the next answer", () => {
    const t = after(talk(), jest), asked = after(t, reads("asks", "none", "wine"));
    expect(asked.at).toBe("offer");
    expect(asked.heard).toMatch(/^.*flagship.*teaspoonful/);
    expect(after(asked, jest).heard).not.toMatch(/teaspoonful/);
  });

  it("puts his last question again, once, to a captain who gives him a question or a shrug for an answer", () => {
    for (const r of [reads("asks", "none", "ready"), reads("puts-off")]) {
      const at = after(talk(), jest, jest, jest), t = after(at, r);
      expect(at.at).toBe("opinion");
      expect(t).toMatchObject({ at: "opinion", exchanges: at.exchanges });
      expect(text(t)).toMatch(/I had rather hear it from you, sir/);
      expect(talkFrame(t).choices).toEqual(talkFrame(at).choices);
      expect(after(t, r, r).end).toBeDefined();
    }
    // At the asking of his word, to put it off is an answer.
    expect(PUTS_IT_AGAIN.word).toMatch(/It was I who asked/);
    const word = after(talk(), jest, reads("praises", "step", "ready"), jest);
    expect(word.at).toBe("word");
    expect(after(word, reads("puts-off")).end).toBeDefined();
    expect(text(after(word, reads("asks")))).toContain(PUTS_IT_AGAIN.word);
  });

  it("knows a kindness taken back, and is not won again by one kind word", () => {
    const t = after(talk("praised"), reads("takes-back"));
    expect(text(t)).toMatch(/I had better not tell my mother/);
    expect(t.pulls.trust).toBeLessThan(0);
    const end = after(t, reads("orders"), jest, reads("promises", "none", "money"), reads("praises", "step", "ready"), jest, jest).end;
    expect(end).toBe("hurt");
  });

  it("drinks some of his wine when it is spoken of", () => {
    const t = after(talk(), jest, reads("asks", "none", "wine"));
    expect(text(t)).toMatch(/a teaspoonful of his wine/);
    expect(talkFrame(t).things.find((x) => x.id === "glass")!.words).toMatch(/drunk some/);
  });

  it("notices that he was to go, when he is asked to stay", () => {
    const stay = reads("asks-to-stay", "stay", "ship");
    expect(text(after(talk(), jest, reads("advises", "flag", "offer"), stay))).toMatch(/I was to go, sir, a little while ago/);
    expect(text(after(talk(), jest, jest, stay))).not.toMatch(/I was to go/);
  });

  it("does not forget at the end that he was offered money", () => {
    const lend = reads("promises", "flag", "money");
    const t = after(talk("praised"), jest, jest, lend, jest, jest, jest, jest);
    expect(t.end).toBeDefined();
    expect(talkFrame(t).lines).toContain(LOAN[t.end as "stay"]);
    expect(talkFrame(after(talk("praised"), jest, jest, jest, jest, jest, jest, jest)).lines.join()).not.toMatch(/the money/);
  });

  it("takes an act's plain answer where the cell is not written, or has been said", () => {
    const s = { letter: "named" as const, trust: 1, killed: 0, ship: "Pelican" };
    expect(text(after(talk(), reads("jokes", "flag")))).toContain(REPLIES.jokes.none(s));
    const t = after(talk(), jest, reads("advises", "flag"), reads("advises", "flag"));
    expect(text(t)).not.toContain(REPLIES.advises.flag!(s));
    expect(text(t)).toContain(REPLIES.advises.none(s));
  });

  it("is dusk from the fourth exchange", () => {
    expect(talkFrame(after(talk(), jest, jest)).hour).toBe("evening");
    expect(talkFrame(after(talk(), jest, jest, jest)).hour).toBe("dusk");
  });

  it("keeps who said what", () => {
    const { log } = talkFrame(after(talk(), jest));
    expect(log.map((l) => l.who)).toEqual(["", "", "Mr Ashby", "You"]);
  });
});

describe("a question", () => {
  it("is answered and the moment stands, with that saying no longer offered", () => {
    const t = choose(after(talk(), jest), 0);
    expect(t.at).toBe("offer");
    expect(text(t)).toBe(ANSWERS.leaning({ letter: "named", trust: 1, killed: 0, ship: "Pelican" }));
    expect(talkFrame(t).choices).toHaveLength(2);
    expect(talkFrame(t).choices!.join()).not.toContain("what do you want");
  });

  it("moves on after two in one moment, and when it has been answered before", () => {
    const t = after(talk(), jest, reads("asks", "none", "lisle"));
    expect(t.at).toBe("offer");
    const two = saying(t, reads("asks", "none", "ship"), "And the ship?");
    expect(two.at).toBe("doubt");
    expect(text(two)).toMatch(/I would know her in the dark/);
    const again = saying(t, reads("asks", "none", "lisle"), "And Mr Lisle?");
    expect(again.at).toBe("doubt");
    expect(text(again)).not.toMatch(/Lisle/);
  });

  it("about why he asked him there is answered in a word, and by the offer itself", () => {
    const t = choose(talk(), 1);
    expect(t.at).toBe("offer");
    expect(text(t)).toMatch(/^"I was coming to the other thing, sir[^\n]*\nHe takes a letter out of his coat/);
  });

  it("about the thing on his mind brings it out", () => {
    expect(after(talk(), jest, reads("asks", "none", "money")).at).toBe("money");
    expect(after(talk("praised"), jest, reads("asks", "none", "ready")).at).toBe("doubt");
    const shut = after(talk("leftout"), jest, jest);
    expect(shut.at).toBe("shut");
    const pressed = choose(shut, 1);
    expect(pressed.at).toBe("doubt");
    expect(text(pressed)).toMatch(/^"My last captain/);
  });
});

describe("what a player said to him, and got no answer to (the live talk of 2026-12-23)", () => {
  const s = { letter: "named" as const, trust: 1, killed: 0, ship: "Pelican" };

  it("a second question about the same thing is answered too, and then he goes on", () => {
    const t = after(talk(), jest, reads("jokes"), reads("asks", "none", "money"), reads("asks", "none", "money"));
    expect(text(t)).toContain(AGAIN.money!(s));
    expect(t.at).not.toBe("doubt");
  });

  it("money promised is answered as money, and is off his mind", () => {
    const t = after(talk(), jest, jest, reads("promises", "none", "money"));
    expect(text(t)).toContain(REPLIES.promises.money!(s));
    expect(t.pulls.money).toBe(0);
  });

  it("told he is fit for a ship, and staying, he says why", () => {
    const t = after(talk("named", 2), jest, reads("asks-to-stay", "stay"), reads("asks-to-stay", "stay"), reads("praises", "step"));
    expect(t.end).toBe("stay");
    expect(text(t)).toContain("If I am fit for a ship");
  });

  it("left to do as he likes, he does not agree that it is so", () => {
    const t = after(talk("blamed"), jest, reads("advises", "none"));
    expect(text(t)).toContain("how it is generally left");
  });
});

describe("caught", () => {
  const praise = reads("praises", "none", "ship");
  it("when he praises a man he left out, at once and once only", () => {
    const t = after(talk("leftout"), praise);
    expect(t.at).toBe("caught");
    expect(text(t)).toMatch(/^Mr Ashby thinks about that[\s\S]*I looked for it in the letter/);
    expect(t.pulls.trust).toBeLessThan(talk("leftout").pulls.trust);
    const on = after(t, jest);
    expect(on.at).toBe("offer");
    expect(after(on, praise).at).not.toBe("caught");
  });
  it("not when he has owned it, nor when the letter did the man right", () => {
    expect(after(talk("blamed"), reads("owns", "none", "letter"), praise).at).not.toBe("caught");
    expect(after(talk("named"), praise).at).toBe("offer");
  });
  it("comes back to where the talk was", () => {
    const t = after(talk("leftout", 2), jest, praise);
    expect(t.at).toBe("caught");
    expect(after(t, reads("owns", "none", "letter")).gone).toEqual(["letter", "offer", "caught"]);
  });
});

describe("what moves him", () => {
  it("is moved more by a captain he trusts", () => {
    const push = reads("advises", "flag", "offer");
    const [well, ill] = [after(talk("praised", 2), push), after(talk("blamed", -2), push)];
    expect(well.lean.flag).toBeGreaterThan(2 * ill.lean.flag);
    expect(ill.lean.flag).toBeGreaterThan(0);
  });
  it("trusts a captain who owns a fault more, and one who orders or threatens less", () => {
    const t = talk("blamed");
    expect(after(t, reads("owns")).pulls.trust).toBeGreaterThan(t.pulls.trust);
    for (const act of ["orders", "threatens"] as const) {
      const s = after(t, reads(act));
      expect(s.pulls.trust).toBeLessThanOrEqual(t.pulls.trust);
      expect(s.harm).toBeGreaterThan(0);
    }
  });
  it("goes away hurt from threats, whoever makes them, and not before four exchanges", () => {
    for (const regard of [-2, 0, 2]) {
      const t = after(talk("praised", regard), reads("threatens"), reads("threatens"), jest);
      expect(t.end).toBeUndefined();
      expect(after(t, jest).end).toBe("hurt");
    }
  });
  it("may be mended by an apology", () => {
    expect(after(talk("praised", 2), reads("threatens"), reads("owns"), jest, jest).end).not.toBe("hurt");
  });
  it("weighs the money until it is promised for", () => {
    const at = after(talk("praised"), jest, jest);
    expect(after(at, jest).pulls.money).toBeGreaterThan(0);
    expect(after(at, reads("promises", "flag", "money")).pulls.money).toBe(0);
  });
  it("is answered in his doubt by a captain who asked first, and stays, to his surprise, when it is brushed aside", () => {
    const at = after(talk("unprinted"), jest, reads("advises", "flag", "offer"));
    expect(at.at).toBe("doubt");
    const brushed = choose(at, 0), asked = choose(choose(at, 2), 0);
    expect([brushed.at, asked.at]).toEqual(["word", "word"]);
    expect(asked.pulls.doubt).toBe(0);
    expect(brushed.pulls.doubt).toBeGreaterThan(0);
    expect([choose(brushed, 0).end, choose(asked, 0).end]).toEqual(["stay", "step"]);
  });
  it("is stung to be told he is not ready by a captain who had talked of a ship for him", () => {
    const at = after(talk(), jest, reads("advises", "step"), jest), told = after(at, reads("advises", "stay"));
    expect(at.at).toBe("word");
    expect(told.pulls.trust).toBeLessThan(0);
    expect(text(told)).toMatch(/I have had some practice at that/);
    expect(told.end).toBe("flag");
    const plain = after(talk("named", 2), jest, jest, reads("advises", "stay"));
    expect(text(plain)).toMatch(/that is fair, sir/);
  });
  it("takes his step only on the captain's word", () => {
    for (const p of everyPath()) if (p.talk.end === "step") expect(p.talk.word).toBe(true);
  });
  it("chooses for himself when nobody pushes him, and not always the same", () => {
    const ends = LETTERS.flatMap((l) => [-2, 0, 2].map((r) => after(talk(l, r), jest, jest, jest, jest).end));
    expect(new Set(ends).size).toBeGreaterThan(1);
  });
});

describe("the ends", () => {
  const go = after(talk("praised", 2), jest, reads("advises", "flag"), reads("promises", "flag", "money"), reads("advises", "flag"));
  it("sails the flagship only when he goes to her", () => {
    expect(go.end).toBe("flag");
    expect(talkFrame(go).harbour).toBe("flagship-sailing");
    expect(talkFrame(go).lines.join()).toMatch(/flagship's own barge/);
    for (const p of everyPath()) expect(talkFrame(p.talk).harbour === "flagship-sailing").toBe(p.talk.end === "flag");
  });
  it("writes the end's effects, the step granted if Sir Edmund thinks well of the captain", () => {
    const words = [jest, reads("advises", "step"), jest, reads("promises", "step")];
    const [no, yes] = [0, 1].map((a) => after(startTalk(careerOf(2, a), { letter: "praised", killed: 0 }), ...words));
    expect([no!.end, yes!.end]).toEqual(["step", "step"]);
    expect(talkFrame(no!).lines.join()).toMatch(/a long list/);
    expect(talkFrame(yes!).lines.join()).toMatch(/The commission came in March/);
    expect(talkEffects(yes!)).toEqual(ENDS.step.effects(true));
    expect(talkEffects(talk())).toEqual([]);
  });
});

describe("the captain's own words, by a reader", () => {
  const reader = (sure: boolean, reading = reads("advises", "flag", "offer")): TalkReader => async () => ({ reading, sure });
  it("are taken as read when the reader is sure", async () => {
    const t = await hear(after(talk(), jest), "lydford is a good man", reader(true));
    expect(t!.at).toBe("doubt");
    expect(talkFrame(t!).log.at(-1)!.words).toBe("lydford is a good man");
  });
  it("are asked again twice in the scene when he is not, and then taken as likeliest", async () => {
    const t = after(talk(), jest), first = await hear(t, "hm", reader(false));
    expect(first).toMatchObject({ at: "offer", exchanges: t.exchanges, heard: t.heard, now: [{ words: PARDON[0] }] });
    expect(talkFrame(first!).choices).toEqual(talkFrame(t).choices);
    const second = await hear(first!, "hm hm", reader(false));
    expect(second!.now).toEqual([{ who: "Mr Ashby", words: PARDON[1] }]);
    expect((await hear(second!, "hm hm hm", reader(false)))!.at).toBe("doubt");
  });
  it("stand unread when nobody can read them", async () => {
    expect(await hear(talk(), "Well?", readerOf(askNobody))).toBeNull();
  });
  it("read as they were marked in the trial, by its real answers (47 acts and 48 pushes of 52)", async () => {
    let acts = 0, pushes = 0;
    for (const l of trial) {
      const r = await readerOf((async () => l.a) as Ask)(talk("leftout"), l.text);
      if (l.act.includes(r!.reading.act)) acts++;
      if (l.push.includes(r!.reading.push)) pushes++;
    }
    expect(trial).toHaveLength(52);
    expect(acts).toBeGreaterThanOrEqual(47);
    expect(pushes).toBeGreaterThanOrEqual(48);
  });
  it("read by rule: a threat, a refusal, a thing put off that is advice, and what cannot be placed", () => {
    const base = trial.find((l) => l.a.act.choice === "advises")!.a;
    const one = (act: Exclude<Act, "frees" | "weighs">, p: number, push: Push, q: number, harsh = 0, words = 0.9, about: Topic = "money", b = 0.9) =>
      readingOf({ act: { choice: act, probabilities: { ...base.act.probabilities, [act]: p } }, push: { choice: push, probabilities: { ...base.push.probabilities, [push]: q } }, about: { choice: about, probabilities: { ...base.about.probabilities, [about]: b } }, harsh, words });
    expect(one("criticises", 0.9, "none", 1, 0.6).reading.act).toBe("threatens");
    expect(one("advises", 0.9, "step", 1, 0.77).reading).toMatchObject({ act: "advises", push: "step" });
    expect(one("jokes", 0.9, "none", 1, 0.9).reading.act).toBe("threatens");
    // A joke needs less than the rest to be taken for one, but not when there is an edge on it.
    expect([one("jokes", 0.3, "none", 1).sure, one("jokes", 0.3, "none", 1, 0.45).sure, one("promises", 0.3, "none", 1).sure]).toEqual([true, false, false]);
    expect(one("orders", 0.9, "flag", 0.9).reading.push).toBe("stay");
    expect(one("puts-off", 0.9, "flag", 0.6).reading).toMatchObject({ act: "advises", push: "flag" });
    expect(one("advises", 0.9, "flag", 0.59).reading.push).toBe("none");
    expect(one("asks", 0.9, "flag", 0.9).reading).toEqual({ act: "asks", push: "none", about: "money" });
    expect(one("asks", 0.9, "none", 0.9, 0, 0.9, "money", 0.34).reading.about).toBe("other");
    expect(one("asks", 0.39, "none", 0.9).sure).toBe(false);
    expect(one("puts-off", 0.41, "none", 0.9, 0, 0.49, "wine", 0.95)).toEqual({ sure: true, reading: { act: "asks", push: "none", about: "wine" } });
    expect(one("advises", 0.9, "none", 0.9, 0, 0.1).sure).toBe(false);
    expect(one("off-subject", 0.9, "stay", 0.9, 0, 0.1)).toEqual({ sure: true, reading: { act: "off-subject", push: "none", about: "other" } });
  });
  it("are parted into what he says and what he asks, when he does both", () => {
    expect(halves("I left your name out, and I'm sorry. But why didn't you say something before now?")).toEqual({ said: "I left your name out, and I'm sorry.", asked: "But why didn't you say something before now?" });
    for (const t of ["Do you want to go?", "I am sorry. Truly.", "Sorry. What do you want to do about it?", "I will write to him tonight. Eh?"]) expect(halves(t), t).toBeNull();
  });
  it("are answered twice over: what he said moves the talk on, and what he asked has its line", async () => {
    const by: TalkReader = async (_t, w) => ({ sure: true, reading: /\?$/.test(w) ? reads("asks", "none", "mother") : reads("owns", "none", "other") });
    const t = await hear(talk("leftout"), "I left you out, and I am sorry for it. What did your mother say about it?", by), said = t!.now.map((l) => l.words).join(" ");
    expect(t!.owned).toBe(true);
    expect(t!.at).toBe("offer");
    expect(said).toMatch(/I had not expected that.*She is very well, sir.*Captain Pendarves/s);
  });
  it("says nothing of him that a man looking out of the window, with his glass between his hands, would not be doing: the page may show him so", () => {
    const states = (["praised", "named", "leftout", "blamed", "unprinted"] as const).flatMap((letter) => [-2, 2].map((trust) => ({ letter, trust, killed: 3, ship: "Pelican" })));
    const all = states.flatMap((s) => [
      ...arriving(s), ...Object.values(MOMENTS).flatMap((m) => m.lines(s)), ...Object.values(ANSWERS).map((f) => f(s)), ...Object.values(AGAIN).map((f) => f(s)),
      ...Object.values(REPLIES).flatMap((r) => Object.values(r).map((f) => f(s))), ...Object.values(PUTS_IT_AGAIN), ...Object.values(SAID_AGAIN),
    ]);
    // What he says himself is his own affair.
    for (const words of new Set(all)) expect(words.replace(/"[^"]*"/g, ""), words).not.toMatch(/turn(s|ing)? his head|(looks|looking) (at|round at) you|looks at the flagship|to the table|flat on|off the table|goes to the window|picks up|looks at his hat/i);
  });
  it("remembers at the end what the letter said at the beginning: praised in the Gazette, he is not told it as news", () => {
    const at = (letter: Talk["letter"]) => ({ letter, trust: 1, killed: 0, ship: "Pelican" }), told = (letter: Talk["letter"]) => [MOMENTS.opinion.lines(at(letter)), MOMENTS.opinion.says(at(letter))[0].words, REPLIES.praises.step!(at(letter))].flat().join(" ");
    expect(told("praised")).toMatch(/what you told Sir Edmund of me.*to the admiral afterwards.*Gazette/s);
    expect(told("praised")).not.toMatch(/in October|ought to have told you/);
    expect(told("named")).toMatch(/ought to have told you.*in October/s);
    expect(MOMENTS.word.lines(at("praised")).join()).toMatch(/to Sir Edmund again/);
  });
  it("answers a man who was blamed as one who was blamed, and not as one who was left out", () => {
    const at = (letter: Talk["letter"], more = {}) => ({ letter, trust: -1, killed: 0, ship: "Pelican", ...more });
    const caught = (letter: Talk["letter"]) => MOMENTS.caught.says(at(letter)).map((w) => w.words).join(" ");
    expect(caught("blamed")).not.toMatch(/should have written it|not the place for everything/);
    expect(caught("leftout")).toMatch(/should have written it.*not the place for everything/s);
    expect(MOMENTS.opinion.lines(at("blamed")).join()).not.toMatch(/let down easily/);
    expect(MOMENTS.shut.says(at("blamed"))[0].words).not.toMatch(/too civil/);
    // With the captain's word for it, he does not say that somebody ought to write.
    expect(REPLIES.advises.step!(at("blamed", { word: true }))).not.toMatch(/need somebody/);
  });
  it("told that he may take until Saturday, says that he has not needed it", () => {
    const t = talk(); t.at = "time";
    const [slept, pressed] = [reads("promises", "none", "offer"), reads("advises", "flag", "offer")].map((r) => saying(t, r, "So.").now.map((l) => l.words).join(" "));
    expect(slept).toMatch(/makes up his mind/);
    expect(pressed).not.toMatch(/makes up his mind/);
  });
  it("knows when he is being put off, though the reader makes nothing of it", async () => {
    const lost: TalkReader = async () => ({ sure: false, reading: reads("off-subject", "none", "wine") });
    for (const words of ["Is that a question, Mr Ashby? I had supposed we were still upon the wine.", "Why do you ask me?", "Must I answer that?", "I would rather not say."]) {
      const t = (await hear(talk(), words, lost))!;
      expect(t.pardons, words).toBe(0);
      expect(t.log.at(-1)!.words, words).toBe(words);
    }
    expect((await hear(talk(), "Fish and seven of them", lost))!.pardons).toBe(1);
    // Nor is a question that only wards one off taken for a question about the offer; but what is plainly said with it is heard.
    const asks: TalkReader = async () => ({ sure: true, reading: reads("asks", "none", "offer") }), stays: TalkReader = async () => ({ sure: true, reading: reads("asks-to-stay", "stay") });
    const same = (a: Talk, b: Talk) => expect(a.now.map((l) => l.words)).toEqual(b.now.map((l) => l.words));
    same((await hear(talk(), "Is that a question, Mr Ashby?", asks))!, saying(talk(), reads("puts-off"), ""));
    same((await hear(talk(), "Why do you ask? Stay with me.", stays))!, saying(talk(), reads("asks-to-stay", "stay"), ""));
  });
  it("let a question go by itself when nothing weighty is said with it", async () => {
    const asked: string[] = [], by: TalkReader = async (_t, w) => { asked.push(w); return { sure: true, reading: /\?$/.test(w) ? reads("asks", "none", "leaning") : reads("puts-off", "none", "other") }; };
    const t = after(talk(), jest), got = await hear(t, "Never mind any of that. Do you want to go?", by);
    expect(asked).toHaveLength(3);
    expect(got!.now.map((l) => l.words).join(" ")).toMatch(/If I knew that, sir|What I want has not come into it/);
  });
  it("are handed to the reader with the talk so far, and nothing is nothing", async () => {
    const t = talk();
    let seen: Talk | undefined;
    await hear(t, "  what   now ", async (s, w) => { seen = s; expect(w).toBe("what now"); return { reading: jest, sure: true }; });
    expect(seen).toEqual(t);
    expect(await hear(t, "   ", reader(true))).toEqual(t);
  });
});

describe("whatever the captain says", () => {
  it("takes four exchanges to seven, says nothing twice, and has a use for every word", () => {
    const rng = new Rng(1), pick = <T>(a: readonly T[]): T => a[Math.floor(rng.next() * a.length)]!, heard = new Set<string>();
    const acts = ["asks", ...Object.keys(REPLIES)] as Act[], unpushed = ["asks", "jokes", "off-subject", "threatens"];
    for (let i = 0; i < 20_000; i++) {
      let t = talk(pick(LETTERS), pick([-2, 0, 2]), pick([0, 4]));
      while (!t.end) {
        const act = pick(acts), push = unpushed.includes(act) ? "none" : pick(["step", "flag", "stay", "none"] as const);
        t = rng.next() < 0.3 ? choose(t, Math.floor(rng.next() * t.offered.length)) : saying(t, reads(act, push, act === "asks" ? pick(Object.keys(ANSWERS) as Topic[]) : act === "promises" ? pick(["money", "other"] as const) : "other"), "his own words");
        expect(t.now.length).toBeGreaterThan(0);
      }
      expect(t.exchanges).toBeGreaterThanOrEqual(4);
      expect(t.exchanges).toBeLessThanOrEqual(7);
      const said = [...t.log, ...t.now].filter((l) => l.who !== "You").map((l) => l.words);
      expect(new Set(said).size, said.join("\n")).toBe(said.length);
      for (const l of said) heard.add(l);
    }
    const s = { letter: "named" as const, killed: 4, ship: "Pelican" };
    const all = [...Object.values(ANSWERS), ...Object.values(AGAIN), ...Object.values(REPLIES).flatMap((r) => Object.values(r))].flatMap((w) => [w({ ...s, trust: 1 }), w({ ...s, trust: -1 })]);
    expect([...all, ...HARBOUR].filter((w) => !heard.has(w))).toEqual([]);
  });
});

describe("every path of written sayings", () => {
  const paths = everyPath(), share = shares(paths);

  it("comes to every end, none under 8 in the hundred or over 50", () => {
    for (const e of ENDINGS) {
      expect(share[e], `${e} ${JSON.stringify(share)}`).toBeGreaterThanOrEqual(0.08);
      expect(share[e], `${e} ${JSON.stringify(share)}`).toBeLessThanOrEqual(0.5);
      expect(new Set(paths.filter((p) => p.talk.end === e).map((p) => p.letter)).size, e).toBeGreaterThanOrEqual(2);
    }
  });

  it("takes from four exchanges to seven", () => {
    const n = paths.map((p) => p.taken.length);
    expect([Math.min(...n), Math.max(...n)]).toEqual([4, 7]);
  });

  it("never says a thing twice, and always says something", () => {
    for (const p of paths) {
      const said = [...p.talk.log, ...p.talk.now].filter((l) => l.who !== "You").map((l) => l.words);
      expect(new Set(said).size, said.join("\n")).toBe(said.length);
    }
  });

  it("does not end against what he has just said", () => {
    for (const p of paths) {
      const now = p.talk.now.map((l) => l.words).join(" ");
      if (/that is fair, sir|asked me to stay in a ship|has to drink some of his wine/.test(now)) expect(["stay", "step"], now).toContain(p.talk.end);
    }
  });

  it("is not won by saying one kind of thing over and over", () => {
    const starts = LETTERS.flatMap((l) => [-2, 0, 2].map((r) => talk(l, r)));
    const kinds: [string, (r: TalkReading) => boolean][] = [
      ...(["step", "flag", "stay", "none"] as const).map((p): [string, (r: TalkReading) => boolean] => [`push ${p}`, (r) => r.push === p]),
      ...(["asks", "advises", "promises", "praises", "owns"] as const).map((a): [string, (r: TalkReading) => boolean] => [a, (r) => r.act === a]),
    ];
    for (const [name, is] of kinds) {
      const all = new Set<string>();
      for (const other of [0, 1, 2]) {
        const ends = starts.map((t) => {
          while (!t.end) {
            const says = t.offered, i = says.findIndex((s) => is(s.reads));
            t = choose(t, i >= 0 ? i : Math.min(other, says.length - 1));
          }
          return t.end;
        });
        for (const e of ends) all.add(e);
        // Urged one way whenever it can be, he does not always go it.
        expect(ends.some((e) => `push ${e}` !== name), `${name}, else ${other + 1}: ${ends.join(" ")}`).toBe(true);
      }
      expect(all.size, name).toBeGreaterThan(1);
    }
  });

  it("reports what is reached (TALK_REPORT=1)", () => {
    if (process.env.TALK_REPORT !== "1") return;
    const pct = (s: Record<string, number>) => ENDINGS.map((e) => `${e} ${(100 * s[e]!).toFixed(1)}%`).join(", ");
    const out = [`${paths.length} paths: ${pct(share)}`, `picked blind: ${pct(shares(paths, (p) => p.chance))}`];
    for (const l of LETTERS) for (const r of [-2, 0, 2]) { const ps = paths.filter((p) => p.letter === l && p.regard === r); out.push(`  ${l} ${r}: ${ps.length}, ${pct(shares(ps))}`); }
    const times = new Map<string, number>();
    for (const p of paths) for (const l of [...p.talk.log, ...p.talk.now]) if (l.who !== "You") times.set(l.words, (times.get(l.words) ?? 0) + 1);
    out.push("most often said, by the share of plays:");
    for (const [w, n] of [...times].sort((a, b) => b[1] - a[1]).slice(0, 14)) out.push(`  ${(100 * n / paths.length).toFixed(0)}% ${w.slice(0, 100)}`);
    const never: string[] = [], heard = (name: string, of: (s: { letter: Talk["letter"]; trust: number; killed: number; ship: string; drank?: boolean; word?: boolean; brushed?: boolean }) => string | string[]) => {
      const all = new Set(LETTERS.flatMap((letter) => [-1, 1].flatMap((trust) => [0, 4].flatMap((killed) => [0, 1, 2, 3, 4, 5].flatMap((n) => of({ letter, trust, killed, ship: "Pelican", drank: n > 2, word: n % 3 > 0, brushed: n % 3 === 2 }))))));
      for (const w of all) if (!times.has(w)) never.push(`  ${name}: ${w.slice(0, 90)}`);
    };
    for (const [k, m] of Object.entries(MOMENTS)) heard(k, m.lines);
    for (const [k, a] of Object.entries(ANSWERS)) heard(`answer ${k}`, a);
    for (const [k, r] of Object.entries(REPLIES)) for (const [p, w] of Object.entries(r)) heard(`${k} ${p}`, w);
    for (const [k, e] of Object.entries(ENDS)) heard(`end ${k}`, e.lines);
    HARBOUR.forEach((h, i) => heard(`harbour ${i}`, () => h));
    out.push("never reached by written sayings:", ...never, "last said -> end:");
    const last = new Map<string, number>();
    for (const p of paths) { const k = `${p.talk.log.filter((l) => l.who === "You").at(-1)!.words} -> ${p.talk.now[0]!.words.slice(0, 60)} -> ${p.talk.end}`; last.set(k, (last.get(k) ?? 0) + 1); }
    for (const [k, n] of [...last].sort()) out.push(`  ${n} ${k}`);
    console.log(out.join("\n"));
  });
});
