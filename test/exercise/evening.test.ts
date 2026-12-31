/**
 * The evening after the first command (docs/design/scenes-in-pictures.md): what the cabin may show, and the letter to
 * the admiral written a matter at a time. Tried on two real days, played by tools/scene/days/play.ts and trimmed.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newCareer } from "../../src/exercise/career.ts";
import { askNobody, type Ask } from "../../src/core/questions.ts";
import { dayOf, eveningFrame, eveningKept, eveningOpened, eveningText, LETTER_ENDED, playEvening, sayEvening, startEvening, typed, type Evening } from "../../src/exercise/evening.ts";
import type { World } from "../../src/orders/world.ts";
import { miscounted, noticesIn, saysBoarded } from "../../src/exercise/letter.ts";

const world = (name: string): World => JSON.parse(readFileSync(new URL(`../../tools/scene/days/${name}.json`, import.meta.url), "utf8")).world;
const career = () => newCareer("James Darrow", "parson");
const evening = (name: string) => startEvening(career(), dayOf(world(name))!);
const play = (e: Evening, ...lines: string[]) => lines.reduce((x, l) => sayEvening(x, l), e);
const words = (e: Evening) => eveningFrame(e).sheet.map((p) => p.words).join(" ");

describe("the day as the cabin shows it", () => {
  it("shows a hole only when a ball's line crossed the after bulkhead, where it crossed, and whose it was", () => {
    const d = dayOf(world("costly"))!;
    expect(d.through).toMatchObject({ side: "starboard", by: "Vigilante", pounder: 6 });
    expect(d.through!.off).toBeCloseTo(0.63, 1);
    expect(dayOf(world("clean"))!.through).toBeUndefined();
  });
  it("shows no hole on a costly day whose balls all struck elsewhere", () => {
    const w = world("costly");
    for (const r of w.ships[0]!.rulings!.log) if (r.sweep) r.sweep = { from: { x: 5, y: 4 }, to: { x: 4, y: -4 } };
    expect(dayOf(w)!.through).toBeUndefined();
  });
  it("counts the killed and wounded as the game has them, and says when the loss was heavy", () => {
    expect(dayOf(world("costly"))).toMatchObject({ killed: 15, wounded: 38, heavy: true, struck: ["Vigilante"], boarded: ["Vigilante"], away: ["Furet"] });
    expect(dayOf(world("clean"))).toMatchObject({ killed: 7, wounded: 10, heavy: false, verdict: "par", struck: ["Vigilante", "Furet"], boarded: ["Vigilante"], away: [], merchants: ["Marie-Jeanne"] });
  });
  it("has an ensign and a sword only from an escort a boat took possession of", () => {
    const w = world("costly");
    expect(eveningFrame(evening("costly")).room).toMatchObject({ ensign: true, sword: true, hole: true, stove: false });
    expect(eveningFrame(evening("clean")).room).toMatchObject({ ensign: true, sword: true, hole: false, stove: true });
    w.convoy!.vessels[0]!.state = "struck";
    expect(eveningFrame(startEvening(career(), dayOf(w)!)).room).toMatchObject({ ensign: false, sword: false });
  });
  it("has one sword when both escorts were boarded, as the picture has, and tells of the other", () => {
    const w = world("clean");
    for (const x of w.convoy!.vessels) if (x.role === "escort") x.state = "taken";
    const f = eveningFrame(sayEvening(startEvening(career(), dayOf(w)!), "")), sword = f.things.find((t) => t.id === "sword")!;
    expect(f.room.sword).toBe(true);
    expect(sword.name).toBe("a sword");
    expect(sword.words).toMatch(/Vigilante.*Furet/);
  });
  it("never says which side the hole is on, since the picture has it always to starboard", () => {
    const w = world("costly");
    for (const r of w.ships[0]!.rulings!.log) if (r.sweep) { r.sweep.from.y *= -1; r.sweep.to.y *= -1; }
    expect(dayOf(w)!.through!.side).toBe("larboard");
    for (let e = startEvening(career(), dayOf(w)!); e.beat !== "done"; e = sayEvening(e, eveningFrame(e).choices ? "1" : "")) expect(eveningText(e).join(" ")).not.toMatch(/larboard|starboard/);
  });
  it("is not off Ushant when she had made for port", () => {
    const w = world("clean");
    w.convoy!.ended = "made-port";
    const e = play(startEvening(career(), dayOf(w)!), "", "");
    expect(eveningText(e).join(" ")).not.toContain("Ushant");
    expect(eveningText(play(evening("clean"), "", "")).join(" ")).toContain("Ushant");
  });
  it("has the days when nobody was boarded, with a hole and without", () => {
    expect(eveningFrame(evening("unboarded")).room).toMatchObject({ ensign: false, sword: false, hole: false });
    expect(eveningFrame(evening("unboarded-hole")).room).toMatchObject({ ensign: false, sword: false, hole: true });
  });
  it("is not his cabin any more once the sloop is taken", () => {
    const w = world("costly");
    w.convoy!.ended = "taken";
    expect(dayOf(w)).toBeNull();
  });
});

/** Jev's answers made up: an insult where the word "fool" is, and a boast everywhere. */
const asks: string[][] = [];
const jev: Ask = async (about, q) => {
  asks.push(Object.keys(q));
  if ("insult" in q) return { insult: /fool/.test(Object.values(about)[0]!) ? 0.95 : 0.02, threat: 0, nonsense: 0 } as never;
  const sure = (x: string) => ({ choice: x, probabilities: { [x]: 0.95 } });
  return { chief: sure("self"), boast: 1.9, humble: 0, ask: sure("nothing"), fault: sure("denied"), dead: 1 } as never;
};
const played = async (e: Evening, ...lines: string[]) => { for (const l of lines) e = await playEvening(e, l, jev); return e; };
const answer = (e: Evening) => eveningFrame(e).answer!.map((p) => p.words).join(" ");
const again = () => asks.splice(0);

describe("the letter, a matter at a time", () => {
  it("goes from the ladder to the answer by what a player could type, and asks Jev nothing for the clerk's wordings", async () => {
    again();
    let e = evening("costly");
    const beats = [e.beat], questions: string[] = [];
    for (const l of ["", "", "1", "2", "1", "2", "1", "1", "", "", ""]) { e = await playEvening(e, l, jev); if (beats.at(-1) !== e.beat) beats.push(e.beat); const q = eveningFrame(e).question; if (q) questions.push(q); }
    expect(beats).toEqual(["below", "about", "letter", "whole", "seal", "answer", "done"]);
    expect(questions).toHaveLength(5);
    expect(asks).toEqual([]);
    expect(e.reading).toMatchObject({ manner: "plain", credit: "people", fault: "owned", dead: "felt", asked: "nothing" });
  });
  it("asks of the fault only when there was one, and of the dead only when there were any", () => {
    const w = world("clean");
    w.ships[0]!.rulings!.killed = 0;
    const said = (e: Evening) => { let n = 0; for (e = play(e, "", ""); e.beat === "letter"; e = sayEvening(e, "1")) n++; return n; };
    expect(said(evening("costly"))).toBe(5);
    expect(said(startEvening(career(), dayOf(w)!))).toBeLessThan(5);
  });
  it("has its close and his name on the sheet from the first question", () => {
    const f = eveningFrame(play(evening("costly"), "", ""));
    expect(f.sheet.map((p) => p.kind)).toEqual(["head", "salute", "body", "close", "sign"]); expect(f.asks).toEqual({ at: 3 });
  });
  it("offers whole wordings, and an act in brackets where nothing goes on the paper", () => {
    const f = eveningFrame(play(evening("costly"), "", "", "1", "1"));
    expect(f).toMatchObject({ own: true, hand: "captain", asks: { at: f.sheet.length - 2 } });
    expect(f.choices![0]).toMatch(/Furet/);
    expect(f.choices![2]).toBe("(Leave it out.)");
  });
  it("puts his own words on the paper as he wrote them, asking first only whether an officer could send them, and reads the whole once", async () => {
    again();
    const e = await played(evening("costly"), "", "", "= I beat her   alone. ", "1", "3", "1", "1");
    expect(words(e)).toContain("I beat her alone.");
    expect(asks).toEqual([["insult", "threat", "nonsense"]]);
    const sealed = await played(e, "1");
    expect(asks).toHaveLength(2);
    expect(sealed.reading).toMatchObject({ manner: "boastful", fault: "denied" });
    expect(answer(await played(sealed, ""))).not.toMatch(/Phaeton|drawer|Furet/);
    expect((await played(sealed, "", "")).career).toMatchObject({ firstLetter: { printed: "not", reading: { fault: "denied" }, aboard: expect.arrayContaining([expect.stringMatching(/begun to have the log signed/)]) } });
  });
  it("stops him once at words no officer could send, and sends them if he insists: superseded, and his career ended", async () => {
    const at = await played(evening("costly"), "", ""), stopped = await played(at, "=You old fool.");
    expect(eveningFrame(stopped)).toMatchObject({ beat: "letter", stop: expect.stringContaining("stopped writing"), asks: { now: "You old fool." } });
    expect(words(stopped)).not.toContain("fool");
    expect(eveningFrame(await played(stopped, "=I closed with her, and she struck.")).stop).toBeUndefined();
    const on = await played(stopped, "=You old fool.");
    expect(eveningFrame(on).lines.join(" ")).toMatch(/writes it out very fair/);
    const end = await played(on, "1", "1", "1", "1", "1", "");
    expect(answer(end)).toMatch(/superseded in the command of the Pelican/);
    expect((await played(end, "")).career).toMatchObject({ ended: LETTER_ENDED, path: [] });
  });
  it("has a clerk who is seen to notice the captain's own words, each thing once, and nothing of his own wordings", async () => {
    let e = await played(evening("costly"), "", "", "=We went straight at the brig and she struck to us in the end.");
    expect(eveningFrame(e).question).toMatch(/^Mr Kitto puts his own beginnings away under the log/);
    e = await played(e, "=The gunners.");
    expect(eveningFrame(e).question).toMatch(/^Mr Kitto waits, in case there is some more of it\. .*Furet/);
    e = await played(e, "1");
    expect(eveningFrame(e).question).toMatch(/^Mr Kitto has Mr Rennie's list under his hand/);
    e = await played(e, "=They were good men, and I would give the brig back to have them.");
    expect(eveningFrame(e).question).toMatch(/^Mr Kitto takes longer over that/);
    e = await played(e, "=Nothing at all.");
    expect(eveningFrame(e).lines[0]).toMatch(/^It is written/);
  });
  it("notices words with an edge before anything else, and writes them", () => {
    const guard = (insult: number, nonsense = 0) => ({ insult, threat: 0, nonsense });
    expect(noticesIn("You will have had better letters than this one, and worse.", "telling", guard(0.4))[0]).toBe("sharp");
    expect(noticesIn("Something for the cat, if you please, sir.", "ask", guard(0, 0.8))[0]).toBe("strange");
    expect(noticesIn("We took her, sir, and she is a fine brig.", "telling", guard(0.1))).toEqual(["own"]);
    // And a hard word of an officer.
    const of = (p: number) => noticesIn("Mr Ashby will learn to fire them when he is told.", "credit", { ...guard(0.1), "scold_first-lieutenant": p });
    expect([of(0.8)[0], of(0.3)[0]]).toEqual(["officer", "own"]);
  });
  it("asks him once about a number of dead that is not the surgeon's, writes it if it stands, and the admiral has believed the surgeon", async () => {
    const at = await played(evening("costly"), "", "", "1", "1", "1"), few = "=A trifling loss, one killed and three wounded.";
    const query = await played(at, few);
    expect(eveningFrame(query)).toMatchObject({ beat: "letter", stop: expect.stringMatching(/Mr Rennie has fifteen, sir.*You have given me one\./), asks: { now: few.slice(1) } });
    const mended = await played(query, "=We lost fifteen killed.");
    expect(eveningFrame(mended).stop).toBeUndefined();
    const stood = await played(query, few);
    expect(stood.insisted).toBeUndefined();
    expect(eveningFrame(stood).question).toMatch(/asking for anything/);
    const end = await played(stood, "1", "1", "");
    expect(answer(end)).toMatch(/You write that you had one killed\. Your surgeon writes fifteen\. I have believed the surgeon\./);
  });
  it("reads how many he says were killed, and is not misled by the wounded", () => {
    const n = (t: string) => miscounted(t, 15);
    for (const t of ["15 dead and 38 hurt. too many.", "I lost 15 good men today and 38 hurt", "thirty-eight wounded and fifteen killed", "Fifteen of our people are dead.", "I lost good men.", "The surgeon's list goes with this.", "We lost our foretopmast and 2 guns", "killed and wounded as in the list"]) expect(n(t), t).toBeNull();
    expect(n("trifling, one killed and three wounded")).toBe(1);
    expect(n("Nobody was killed.")).toBe(0);
    expect(n("We had no men killed")).toBe(0);
    expect(n("lost twenty-two men")).toBe(22);
    expect(n("Killed: 4")).toBe(4);
  });
  it("asks about a false number of dead in any part of the letter, and lets the enemy's, and a lost mast, alone", async () => {
    const at = await played(evening("costly"), "", "", "1", "1"), stop = async (t: string) => eveningFrame(await played(at, `=${t}`)).stop;
    expect(await stop("One killed.")).toMatch(/Mr Rennie has fifteen, sir.*You have given me one\./);
    for (const t of ["We had fifteen killed, and could not follow.", "She had forty killed, and still she got away.", "We lost two topmasts and could not follow.", "Our boats were dead astern of one another."]) expect(await stop(t), t).toBeUndefined();
    const stood = await played(at, "=One killed.", "=One killed.", "3", "1", "1", "");
    expect(answer(stood)).toMatch(/You write that you had one killed\./);
  });
  it("asks about a passage that stops at a comma, and a fight that was over sooner than the log has it", async () => {
    const at = await played(evening("costly"), "", ""), stop = async (t: string) => eveningFrame(await played(at, `=${t}`)).stop;
    expect(await stop("I hope somebody will put it to Mr Lisle,")).toMatch(/There is a comma, sir/);
    expect(await stop("The affair was over in ten minutes, and she struck.")).toMatch(/The log makes it .*, sir.*Mr Ashby had his watch out/);
    for (const t of ["We had her in an hour and more.", "After ten minutes I raked her, and in the end she struck.", "We were in the thick of it all day."]) expect(await stop(t), t).toBeUndefined();
  });
  it("is not a place to talk to the clerk in: he answers for himself, once", async () => {
    const at = await played(evening("costly"), "", "", "1");
    for (const t of ["What would you put, Mr Kitto? I don't want to hide it from him.", "What should I say?"]) expect(eveningFrame(await played(at, `=${t}`)).stop, t).toMatch(/I should put what happened, sir, and stop/);
    expect(eveningFrame(await played(at, "=I asked them what I should do, and they did it.")).stop).toBeUndefined();
    expect(eveningFrame(await played(at, "=The gun crews deserve as much credit as h")).stop).toMatch(/'H', sir\?/);
  });
  it("asks him about a bare figure, and a sentence left in the middle", async () => {
    const at = await played(evening("costly"), "", "");
    expect(eveningFrame(await played(at, "=2")).stop).toMatch(/I have '2' here, sir.*and nothing else/);
    expect(eveningFrame(await played(at, "=We took her, and I sent Mr Lisle in the boat with")).stop).toMatch(/"'With', sir\?"/);
    expect(eveningFrame(await played(at, "=We took her at noon")).stop).toBeUndefined();
  });
  it("knows a claim to have boarded from the want of a boat", () => {
    for (const t of ["We carried her by boarding, myself at the head.", "I took possession of her at noon.", "She is in my possession."]) expect(saysBoarded(t), t).toBe(true);
    for (const t of ["I could not take possession of her.", "No boat could swim, so nobody boarded her.", "She struck, and hauled off before we could take possession."]) expect(saysBoarded(t), t).toBe(false);
  });
  it("may be mended in any matter when it is all written, begun from the words that stand there", async () => {
    const e = await played(evening("costly"), "", "", "1", "1", "1", "1", "1", "3"), f = eveningFrame(e);
    expect(f.beat).toBe("letter");
    expect(f.asks!.now).toMatch(/I owe the day to Mr Ashby/);
    expect(f.sheet[f.asks!.at]!.words).toMatch(/Furet/);
    const mended = await played(e, "2");
    expect(mended.beat).toBe("whole");
    expect(words(mended)).toMatch(/The people stood to their guns/); expect(words(mended)).not.toMatch(/I owe the day/);
  });
  it("never loses what he wrote when nobody answers: it goes as it is, read by the clerk's nearest wording", async () => {
    let e = evening("costly");
    for (const l of ["", "", "1", "=The people stood to their guns, and it is to them that she struck.", "1", "1", "1", "1"]) e = await playEvening(e, l, askNobody);
    expect(e.beat).toBe("seal"); expect(words(e)).toContain("it is to them that she struck"); expect(e.reading!.credit).toBe("people");
  });
  it("Mr Kitto offers to write what the captain says only where there is somebody to read it", () => {
    for (const day of ["costly", "clean"] as const) for (const own of [true, false]) {
      const asked = play(startEvening(career(), dayOf(world(day))!, own), "", "");
      expect(eveningFrame(asked).question).toMatch(/from the log, sir/);
      expect(/as fast as you can talk/.test(eveningFrame(asked).question!)).toBe(own);
    }
  });
  it("with nobody to read his own words takes the clerk's wordings only, and offers him nothing else (2026-12-31: no prompt in play speaks of a key)", () => {
    const e = play(startEvening(career(), dayOf(world("costly"))!, false), "", "");
    expect(eveningFrame(e).own).toBe(false); expect(sayEvening(e, "=Mine.")).toBe(e); expect(eveningText(e).join(" ")).not.toMatch(/own words|key|Jev/);
  });
  it("lets the clerk copy it fair before it is sealed", async () => {
    const f = eveningFrame(await played(evening("costly"), "", "", "1", "1", "1", "1", "1", "1"));
    expect(f).toMatchObject({ beat: "seal", hand: "clerk" }); expect(f.sheet.at(-1)).toMatchObject({ kind: "sign", words: "James Darrow" }); expect(f.steps).toHaveLength(4);
  });
  it("keeps both letters in his papers, and a fault left out is remembered by the man who kept the log", async () => {
    const e = await played(evening("costly"), "", "", "2", "1", "3", "1", "2", "1", "", "");
    expect(e.career.letters.map((l) => l.from)).toEqual(["James Darrow", "Admiral Sir Edmund Carrow"]);
    expect(e.career.letters[0]!.lines.join(" ")).toContain("fifteen killed");
    expect(e.career.ledger.some((x) => x.when === "first-command-evening" && /Furet/.test(x.cause))).toBe(true);
  });
  it("can be put down between any two lines and taken up again", async () => {
    let e = evening("costly");
    for (const l of ["", "", "=I took her.", "2", "1", "1", "1", "1", "", ""]) e = await playEvening(eveningOpened(JSON.parse(JSON.stringify(eveningKept(e))), true), l, jev);
    expect(e.beat).toBe("done"); expect(e.career.evening).toBeUndefined(); expect(e.career.letters).toHaveLength(2);
  });
  it("takes words typed at the terminal as his own, and = alone as the same words again", async () => {
    const at = await played(evening("costly"), "", "");
    expect([typed(at, "2"), typed(at, ""), typed(at, "She struck."), typed(at, "=She struck.")]).toEqual(["2", "", "=She struck.", "=She struck."]);
    expect(typed(await played(at, "=You fool."), "=")).toBe("=You fool.");
  });
  it("fits on the sheet, at its longest in the clerk's words", () => {
    for (const name of ["costly", "clean"]) expect(words(play(evening(name), "", "", "2", "1", "2", "2", "3")).split(/\s+/).length).toBeLessThan(245);
  });
});

describe("what the page is sent", () => {
  const every = (name: string) => {
    const seen: Evening[] = [];
    const go = (e: Evening) => {
      seen.push(e);
      const f = eveningFrame(e);
      if (e.beat === "done") return;
      // Each choice of each matter, the rest taken as they come: every frame there can be, and not every letter.
      if (e.beat !== "letter") return go(sayEvening(e, f.choices ? "1" : ""));
      for (const [i] of f.choices!.entries()) { const next = sayEvening(e, String(i + 1)); if (i) seen.push(next); else go(next); }
    };
    go(evening(name));
    return seen;
  };
  it("carries no regard, standing, spirits, favour or effect, in any frame there can be", () => {
    for (const e of [...every("costly"), ...every("clean")]) {
      const keys: string[] = [];
      JSON.stringify(eveningFrame(e), (k, v) => { keys.push(k); return v; });
      expect(keys.filter((k) => /regard|standing|social|seamanship|spirits|yards|effect|ledger|treatment|career/i.test(k))).toEqual([]);
    }
  });
  it("can be read without the picture: the text has the sheet, the list, the things and the choices", () => {
    const t = eveningText(play(evening("costly"), "", "")).join("\n");
    expect(t).toContain("1. ");
    expect(eveningText(play(evening("costly"), "")).join("\n")).toMatch(/six-pounder/);
    expect(eveningText(play(evening("costly"), "", "", "1", "1", "1", "1", "1", "1", "")).join("\n")).toContain("E. Carrow");
  });
});
