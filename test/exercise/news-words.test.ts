import { describe, expect, it } from "vitest";
import { afterThePicket, newNews, type News, type NewsLetter } from "../../src/exercise/news.ts";
import { clockWords, dayWords, inPort, onTheTable, whatCameOfIt, whenWords } from "../../src/exercise/news-words.ts";
import type { PortId } from "../../src/exercise/news-road.ts";

describe("the hours in words", () => {
  it("are of the day and its date", () => {
    expect(whenWords(11)).toBe("eleven in the forenoon of the 17th");
    expect(whenWords(42)).toBe("six in the evening of the 18th");
    expect(whenWords(60)).toBe("noon on the 19th");
    expect([clockWords(23.8), dayWords(23.8)]).toEqual(["midnight", "the 18th"]);
  });
});

describe("what lies on his table", () => {
  it("names Jersey, Portsmouth and the cutter only in the papers that would name them anyhow, and advises nothing", () => {
    for (const o of [{}, { hurt: true }, { hermine: true }]) {
      const notes = onTheTable(newNews(1, afterThePicket(o)));
      for (const n of notes) {
        if (!["Mr Penhallow's log", "A newspaper", "A note of Captain d'Auvergne's"].includes(n.head)) expect(n.text).not.toMatch(/Jersey|Portsmouth|St Helier|Gorey|cutter|lugger|faster/);
        expect(n.text).not.toMatch(/\bshould (go|send|take|make)\b|\bbest (road|way)\b|\bquicker\b/);
      }
    }
  });
});

describe("what came of it", () => {
  const letters: NewsLetter[] = (["counted", "all", "some"] as const).flatMap((number) => (["unknown", "papers", "ireland", "portugal"] as const).map((bound) => ({ number, bound })));
  it("is told whole for every road and every letter, with no score in it", () => {
    for (const hurt of [false, true]) for (const letter of letters) for (const port of ["plymouth", "portsmouth", "falmouth"] as PortId[]) for (const t of [55, 90, 110, 140, 200]) {
      const n: News = { ...newNews(1, afterThePicket({ hurt, hermine: letter.bound === "papers" })), t, came: [{ t, at: { kind: "port", port } }], own: { port, left: 11, arrives: t, letter } };
      const pages = [inPort(n, port), ...whatCameOfIt(n)], all = pages.flatMap((p) => [p.title, ...p.lines]).join("\n");
      expect(all).not.toMatch(/undefined|NaN|null|\s{2}|\bscore|distinguished|approved\b.*\bgrade/);
      expect(pages.at(-1)!.title).toMatch(/NEWSPAPER/);
      expect(/COURT MARTIAL/.test(all)).toBe(t === 200 || (t === 140 && port !== "portsmouth"));
    }
  });
  it("is the same for a vessel sent, with her bearer's letter first", () => {
    for (const bearer of ["ashby", "lisle", "hext"] as const) for (const vessel of ["aristocrat", "mail", "privateer"] as const) {
      const n: News = { ...newNews(1, afterThePicket()), t: 40, stays: true, came: [{ t: 34, at: { kind: "port", port: "jersey" } }], sent: [{ vessel, bearer, letter: letters[0]!, port: "portsmouth", left: 36, arrives: 70 }] };
      const pages = whatCameOfIt(n);
      expect(pages[0]!.title).toMatch(new RegExp(`^MR ${bearer.toUpperCase()} TO YOU, PORTSMOUTH`));
      expect(pages.some((p) => /AGENT/.test(p.title))).toBe(vessel !== "aristocrat");
      expect(pages.flatMap((p) => p.lines).join("\n")).not.toMatch(/undefined|NaN|\s{2}/);
    }
  });
});
