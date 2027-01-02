import { describe, expect, it } from "vitest";
import { afterThePicket, london, newNews, type News, type NewsLetter } from "../../src/exercise/news.ts";
import { awayPage, boundAsked, clockWords, dayWords, fromTheWindow, gorey, inPort, onTheTable, theSlate, whatCameOfIt, whenWords } from "../../src/exercise/news-words.ts";
import type { PortId } from "../../src/exercise/news-road.ts";

describe("the hours in words", () => {
  it("are of the day and its date", () => {
    expect(whenWords(11)).toBe("eleven in the forenoon of the 17th");
    expect(whenWords(42)).toBe("six in the evening of the 18th");
    expect(whenWords(60)).toBe("noon on the 19th");
    expect([clockWords(23.8), dayWords(23.8)]).toEqual(["midnight", "the 17th"]);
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

describe("the papers against one another (an independent play, 2027-01-01)", () => {
  const at = (port: PortId, t: number, o: Partial<News> = {}, seed = 1): News => ({ ...newNews(seed, afterThePicket({ hurt: true })), t, at: { kind: "port", port }, came: [{ t, at: { kind: "port", port } }], ...o }), letter: NewsLetter = { number: "counted", bound: "unknown" };
  const words = (n: News) => onTheTable(n).map((x) => x.text).join(" "), all = (n: News) => [inPort(n, n.own!.port!), ...whatCameOfIt(n)].flatMap((p) => p.lines).join(" ");
  it("the wounded taken on shore at Gorey are no longer in the cockpit, and whoever died on the way is told of there and not for the first time afterwards", () => {
    const first = newNews(1, afterThePicket({ hurt: true })), n = at("jersey", 37);
    expect(words(first)).toMatch(/Nine men are dead, and Mr Rennie has thirty-one in the cockpit/);
    expect(gorey(n, true).lines.join(" ")).toMatch(/One of the wounded died on the way here\. Mr Rennie .* has taken four of his people up/);
    expect(words(n)).toMatch(/Ten men are dead, of whom one died of his wounds since the fight\. Mr Rennie has twenty-six in the cockpit, and four on shore in the hospital at Gorey\./);
    expect(whatCameOfIt({ ...n, stays: true, sent: [{ vessel: "aristocrat", bearer: "hext", letter, port: "portsmouth", left: 39, arrives: 70 }] }).flatMap((p) => p.lines).join(" ")).toMatch(/One more of the wounded died before you could bring him to Jersey and a bed on shore/);
  });
  it("the packet is looked for this evening when it is Sunday, and the pumps are not still at the first hour's work", () => {
    expect(fromTheWindow(at("jersey", 20)).join(" ")).toMatch(/by dark on Sunday/); expect(fromTheWindow(at("jersey", 36)).join(" ")).toMatch(/by dark this evening/);
    const wet = { ...afterThePicket(), well: 4 }; expect(words(newNews(1, wet))).toMatch(/have not stopped for this hour/); expect(words({ ...newNews(1, wet), t: 21 })).not.toMatch(/this hour/);
  });
  it("Sir Edmund is knocked up in the night, and nobody lands soldiers in the dark", () => {
    const own = (t: number) => inPort(at("plymouth", t, { own: { port: "plymouth", left: 12, arrives: t, letter } }), "plymouth").lines.join(" ");
    expect(own(66)).toMatch(/The soldiers are being landed at the Barbican/); expect(own(73)).toMatch(/lantern.*as soon as it is light/); expect(own(73)).not.toMatch(/being landed/);
  });
  it("a letter that goes up from Portsmouth by the road says why it did not go by the telegraph", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 12; seed++) for (const t of [70, 74, 78, 82, 86, 93]) {
      const own = at("portsmouth", t, { own: { port: "portsmouth", left: 12, arrives: t, letter } }, seed), sent: News = { ...at("jersey", 30, {}, seed), stays: true, sent: [{ vessel: "aristocrat", bearer: "lisle", letter, port: "portsmouth", left: 32, arrives: t }] };
      const by = london(own)!.by, dark = t % 24 < 8 || t % 24 > 16, mine = all(own), his = whatCameOfIt(sent)[0]!.lines.join(" ");
      seen.add(`${by} ${dark}`);
      if (by === "telegraph") { expect(his).toMatch(/up on the hill/); continue; }
      expect(mine).toMatch(dark ? /nothing to be done with it in the dark, so he sends for a chaise/ : /there is a haze.*in a chaise and four/);
      expect(his).toMatch(dark ? /too dark to work the telegraph/ : /There was a haze/);
      expect(mine).not.toMatch(/by your officer's hand/);
    }
    expect([...seen].sort()).toEqual(expect.arrayContaining(["chaise false", "chaise true", "telegraph false"]));
  });
  it("what he may write of Portugal he has read, in the newspaper", () => {
    const n = newNews(1, afterThePicket()); expect(boundAsked(n).choices.at(-1)!.words).toMatch(/the newspaper has from Paris/); expect(onTheTable(n).find((x) => x.head === "A newspaper")!.text).toMatch(/Paris.*Portugal/);
  });
});

describe("the paintings over the pages (judged by the user, 2027-01-01)", () => {
  const letter: NewsLetter = { number: "counted", bound: "unknown" }, at = (t: number, o: Partial<News> = {}): News => ({ ...newNews(1, afterThePicket()), t, at: { kind: "port", port: "jersey" }, came: [{ t, at: { kind: "port", port: "jersey" } }], ...o });
  it("Mr Hext and his slate are seen on deck, and not by a captain who lies below", () => {
    const n = newNews(1, afterThePicket()); expect(theSlate(n).shows).toBe("m3-hext-slate"); expect(theSlate({ ...n, after: { ...n.after, captain: true } }).shows).toBeUndefined();
  });
  it("Captain d'Auvergne is seen in his nightshirt only where the words have him in it: as you come in, by night", () => {
    for (let t = 12; t < 60; t += 0.5) { const p = gorey(at(t), true); expect(p.shows, String(t)).toBe(/nightshirt/.test(p.lines.join(" ")) ? "m3-gorey" : undefined); expect(gorey(at(t), false).shows).toBeUndefined(); }
    expect(gorey(at(29), true).shows).toBe("m3-gorey"); expect(gorey(at(36), true).shows).toBeUndefined();
  });
  it("the cutter is seen going out by daylight, and is no picture of a lugger, or of the prize", () => {
    const away = (vessel: "mail" | "privateer" | "aristocrat" | "hermine", left: number) => awayPage(at(left), { vessel, bearer: "lisle", letter, port: "portsmouth", left, arrives: left + 20 }).shows;
    expect(away("mail", 57)).toBe("m3-cutter-away"); expect(away("privateer", 35)).toBe("m3-cutter-away");
    for (const left of [42.5, 47, 53, 55]) expect(away("mail", left), String(left)).toBeUndefined();
    expect(away("aristocrat", 35)).toBeUndefined(); expect(away("hermine", 35)).toBeUndefined();
  });
  it("Sir Edmund is seen ringing for his secretary where he rings for him, with the sky as it is painted: at dusk, or as it begins to be light", () => {
    const of = (t: number, sent: News["sent"] = []) => inPort(at(t, { at: { kind: "port", port: "plymouth" }, sent }), "plymouth").shows;
    for (const t of [41, 41.5, 55.2, 65]) expect(of(t), String(t)).toBe("m3-dock");
    for (const t of [39, 42.5, 47, 53, 56.5, 60]) expect(of(t), String(t)).toBeUndefined();
    expect(of(41.5, [{ vessel: "mail", bearer: "lisle", letter, port: "plymouth", left: 20, arrives: 38 }])).toBeUndefined();
  });
  it("Lord Spencer is seen writing where the letter is his own, and not where his secretary writes it", () => {
    const of = (t: number) => whatCameOfIt(at(t, { at: { kind: "port", port: "portsmouth" }, came: [{ t, at: { kind: "port", port: "portsmouth" } }], own: { port: "portsmouth", left: 11, arrives: t, letter } }));
    const seen = [55, 90, 110, 120].flatMap(of); expect(seen.some((p) => /SPENCER/.test(p.title))).toBe(true); expect(seen.some((p) => /SECRETARY/.test(p.title))).toBe(true);
    for (const p of seen) expect(p.shows, p.title).toBe(/^LORD SPENCER/.test(p.title) ? "m3-spencer" : undefined);
  });
});
