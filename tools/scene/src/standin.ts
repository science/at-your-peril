/**
 * Stand-ins for the game, to try the page by itself: `?trial=letter`, the clerk's questions, and `?trial=talk`, a talk at the inn. They take what the
 * page sends and give back frames as the game will; the words here are only to fill the places.
 */
import type { SceneFrame } from "./frame.ts";
import type { Part } from "./hands.ts";

const body = (words: string): Part => ({ kind: "body", words });
export type Answer = (line: string) => SceneFrame;

export function letter(base: SceneFrame): Answer {
  const head: Part[] = [{ kind: "head", words: "Pelican, off Ushant, April 1796" }, { kind: "salute", words: "Sir," }, body("I have the honour to acquaint you that at daybreak this day the Pelican fell in with a French convoy, and that before dark the brig Vigilante had struck to her.")];
  const foot: Part[] = [{ kind: "close", words: "I have the honour to be, sir," }, { kind: "sign", words: "James Darrow" }];
  const matters = [
    { q: "And the Furet, sir?", c: ["That the Furet is not in my hands also is my own fault. I make no excuse for it.", "The Furet hauled off while we were securing the Vigilante, and was lost to sight in the evening fog.", "(Say nothing of her.)"] },
    { q: "To whom is it owing, sir?", c: ["Mr Ashby had the guns, and they were never better served.", "I have never seen people behave better, and I do not know which of them to name.", "Every officer and man did his duty."] },
    { q: "The dead, sir. In form?", c: ["I enclose the surgeon's list of the killed and wounded.", "Eight men are dead who were alive this morning, and I feel the loss of every one.", "(Leave it to the list.)"] },
  ];
  const text: (string | null)[] = [];
  let stopped = "", state: "ask" | "read" | "fair" = "ask", at = 0;
  const parts = (skip = -1) => [...head, ...text.flatMap((t, i) => (t === null || i === skip ? [] : [body(t)]))];
  const { steps: _s, cover: _c, ...plain } = base, frame = (): SceneFrame => {
    const f: SceneFrame = { ...plain, beat: "matter", lines: ["The clerk has his pen in the ink, and does not look up."], sheet: [] };
    if (state === "ask") return { ...f, own: true, question: matters[at]!.q, choices: matters[at]!.c, sheet: parts(at), asks: { at: head.length + text.slice(0, at).filter((t) => t !== null).length, ...(text[at] ? { now: text[at]! } : {}) }, ...(stopped ? { stop: "“I cannot put that to Sir Edmund, sir.”" } : {}) };
    if (state === "read") return { ...f, sheet: [...parts(), ...foot], lines: ["It is all there. Read it over."], question: "Will it do?", choices: ["Have it copied fair.", ...matters.map((m) => `Change that: ${m.q}`)] };
    return { ...f, beat: "seal", hand: "clerk", sheet: [...parts(), ...foot], lines: ["The clerk's fair copy. It wants only your name."], steps: base.steps ?? [], cover: base.cover ?? [] };
  };
  return (line) => {
    if (state === "ask" && line) {
      const own = line[0] === "=", w = own ? line.slice(1) : matters[at]!.c[Number(line) - 1]!;
      if (own && /damn/i.test(w) && stopped !== w) { stopped = w; return frame(); }
      stopped = ""; text[at] = w.startsWith("(") ? null : w;
      if (text.length < matters.length) at++; else state = "read";
    } else if (state === "read" && line) { if (line === "1") state = "fair"; else { at = Number(line) - 2; state = "ask"; } }
    return frame();
  };
}

export function talk(base: SceneFrame): Answer {
  const T: { said: string[]; c: string[]; lines?: string[]; harbour?: SceneFrame["harbour"]; hour?: SceneFrame["hour"] }[] = [
    { lines: ["The upper back room of the Fountain. He has taken the chair with its back to the window."], said: ["It is good of you to see me here, sir, and not aboard. A man cannot hear himself think in a refit.", "I have had an offer. The Ramillies wants a flag lieutenant."], c: ["She is a fine ship. What do you want to do?", "I had hoped to keep you.", "(Look past him at the ship.)"], hour: "day" },
    { said: ["I hoped you would tell me, sir. You see the difficulty.", "My mother has three hundred pounds a year and four of us to find in it. She does not write of it, and I can tell when she is not writing of it."], c: ["A flag lieutenant is known to an admiral. That is worth more than prize money.", "Then take it, and with my good will.", "You will have your own sloop in two years if you stay with me."], hour: "evening" },
    { said: ["That is handsomely said."], lines: ["He turns his glass round by its stem and does not drink from it."], c: ["Well?", "Take a day over it.", "Finish your wine, Mr Ashby."], hour: "dusk" },
    { said: [], lines: ["He has gone down by the stairs, and you have heard the street door. When you look again she has her topsails loose."], c: ["(Sit a while longer.)"], harbour: "flagship-sailing", hour: "dusk" },
  ];
  const log: { who: string; words: string }[] = [];
  let i = 0;
  const frame = (): SceneFrame => {
    const t = T[i]!, end = i === T.length - 1;
    return { ...base, beat: i ? "talk" : "talk-first", place: "The Fountain, Plymouth Dock, February 1797", where: "inn", hour: t.hour ?? "dusk", harbour: t.harbour ?? "flagship-lying", speaker: "Mr Ashby", said: t.said, lines: t.lines ?? [], own: !end, choices: t.c, log: [...log], sheet: [], list: [],
      things: [
        { id: "hat", name: "his hat", words: "The lace is new. He has bought it since the Gazette." }, { id: "gloves", name: "his gloves", words: "Laid one on the other, and squared to the edge of the table." }, { id: "glass", name: "his glass", words: "He has not drunk from it." },
        { id: "wine", name: "your glass", words: "The Fountain's port. It has been worse." }, { id: "bottle", name: "the bottle", words: "More than half full." }, { id: "candle", name: "the candle", words: "The girl lit it without being asked." },
        { id: "paper", name: "the Gazette", words: "Folded to the page. He brought it, and has not mentioned it." }, { id: "chair", name: "his chair", words: "He has set it with its back to her." }, { id: "settle", name: "the settle", words: "Oak, and older than the war before last." }, { id: "window", name: "the window", words: "" },
      ] as SceneFrame["things"] };
  };
  return (line) => {
    if (line) {
      const t = T[i]!, n = Number(line), w = line[0] === "=" ? line.slice(1) : t.c[n - 1] ?? "";
      for (const s of t.said) log.push({ who: "Mr Ashby", words: s });
      if (!w.startsWith("(")) log.push({ who: "You", words: w });
      if (i < T.length - 1) i++;
    }
    return frame();
  };
}
