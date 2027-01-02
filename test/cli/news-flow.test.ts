import { describe, expect, it } from "vitest";
import { betweenPaper } from "../../src/cli/between.ts";
import { carriedOut, newsSaid, onShore, openNews, type NewsFlow, type NewsResult } from "../../src/cli/news-flow.ts";
import type { Sailing } from "../../src/core/passage.ts";
import { FIGHT, type PassageOrder } from "../../src/exercise/news.ts";
import { PORTS } from "../../src/exercise/news-road.ts";

const BRIG: Sailing = { lies: 67.5, made: 71.3, speeds: [[67.5, 6.7], [90, 9.1], [112.5, 9.6], [135, 9.2], [180, 7.5]] }, LUGGER: Sailing = { lies: 50.6, made: 56.3, speeds: [[50.6, 6], [90, 8], [135, 8], [180, 6.5]] };
const sails = () => BRIG, lugs = () => LUGGER, at = (id: string) => PORTS.find((p) => p.id === id)!, GOREY = { lat: 49.192, lon: -1.998 };
const order = (craft: PassageOrder["craft"], from: PassageOrder["from"], id: string, by: PassageOrder["points"] = []): PassageOrder => ({ craft, from, points: [...by, at(id)], ends: at(id).id });
/** The first answer that begins so, by its number. */
const answer = (f: NewsFlow, r: NewsResult, words: RegExp): NewsResult => {
  const all = r.lines.join("\n").split(/\n(?= *\d\. )/).slice(1), k = all.findIndex((c) => words.test(c.replace(/\s+/g, " ")));
  if (k < 0) throw new Error(`no such answer as ${words} in:\n${r.lines.join("\n")}`);
  return newsSaid(f, String(k + 1));
};
const title = (r: NewsResult) => betweenPaper(r.lines)?.title;
/** Every page read, to the next that asks something, or the chart. */
const read = (f: NewsFlow, r: NewsResult, seen: string[] = []): NewsResult => { while (/\(Enter to go on/.test(r.lines.join("\n"))) { seen.push(title(r)!); r = newsSaid(f, ""); } return r; };

describe("the road home, between one chart and the next", () => {
  it("straight to Plymouth: the passage, the letter, the admiral, what came of it, and the level again", () => {
    const f = openNews(1);
    let r = carriedOut(f, order("ship", FIGHT, "plymouth"), sails);
    expect(title(r)).toBe("THE PASSAGE");
    r = newsSaid(f, "");
    r = answer(f, r, /seven of the line/);
    r = answer(f, r, /don't know it/);
    const seen: string[] = [];
    r = read(f, r, seen);
    expect(seen[0]).toBe("PLYMOUTH");
    expect(seen.at(-1)).toMatch(/^A NEWSPAPER/);
    expect(seen.some((t) => /CARROW/.test(t))).toBe(true);
    r = answer(f, r, /Begin again/);
    expect(r.then).toEqual({ chart: true });
    expect(f.news).toEqual(openNews(1).news);
  });

  it("by Jersey: two vessels sent with two letters, and then he lies there for orders", () => {
    const f = openNews(2, { hurt: true });
    let r = read(f, carriedOut(f, order("ship", FIGHT, "jersey", [{ lat: 49.3, lon: -3.2 }]), sails));
    expect(title(r)).toBe("GOREY");
    expect(r.lines.join(" ")).not.toMatch(/Lie here for orders/);
    r = answer(f, r, /window/);
    expect(title(r)).toBe("THE WINDOW");
    expect(r.lines.join(" ")).not.toMatch(/should|faster|Portsmouth/);
    expect(answer(f, r, /to the chart/).then).toEqual({ chart: true });
    for (const [vessel, port, yes, who] of [["aristocrat", "portsmouth", /Let him read/, /Lisle/], ["privateer", "plymouth", /your name/, /Hext/]] as const) {
      r = answer(f, carriedOut(f, order(vessel, GOREY, port, [{ lat: 49.5, lon: -2.9 }]), lugs), yes);
      r = answer(f, r, who);
      r = answer(f, answer(f, r, /seven of the line/), /don't know it/);
      expect(title(r)).toBe("AWAY");
      r = read(f, r);
      expect(title(r)).toBe("GOREY");
    }
    expect(f.news.sent.map((s) => [s.vessel, s.port, s.bearer])).toEqual([["aristocrat", "portsmouth", "lisle"], ["privateer", "plymouth", "hext"]]);
    const seen: string[] = [];
    r = read(f, answer(f, r, /Lie here/), seen);
    expect(seen[0]).toMatch(/^MR LISLE TO YOU, PORTSMOUTH/);
    expect(seen.join()).toMatch(/AGENT/);
    expect(answer(f, r, /Leave it/).then).toEqual({ menu: true });
  });

  it("an owner told no leaves him at the chart, and ashore brings him to the room again", () => {
    const f = openNews(1);
    read(f, carriedOut(f, order("ship", FIGHT, "jersey", [{ lat: 49.3, lon: -3.2 }]), sails));
    expect(answer(f, carriedOut(f, order("privateer", GOREY, "plymouth"), lugs), /good evening/).then).toEqual({ chart: true });
    expect(title(onShore(f))).toBe("GOREY");
    expect(newsSaid(f, "nine").lines).toEqual(["(Choose 1 to 2.)"]);
  });

  it("looking for the admiral at sea finds nobody, and at last he is told of it by others", () => {
    const f = openNews(1);
    let from: PassageOrder["from"] = FIGHT, r: NewsResult = { lines: [] };
    for (let k = 0; k < 30 && !/COURT MARTIAL/.test(r.lines.join()); k++) {
      const to = { lat: 48.5, lon: k % 2 ? -6 : -7.5 };
      r = carriedOut(f, { craft: "ship", from, points: [to], ends: null }, sails);
      expect(title(r)).toBe("THE PASSAGE");
      r = newsSaid(f, "");
      from = to;
    }
    expect(title(r)).toMatch(/^A COURT MARTIAL/);
  });
});

describe("the painting of a page on its way to the paper", () => {
  const shown = (f: NewsFlow, r: NewsResult) => betweenPaper(r.lines, f.shown)?.shows;
  it("goes with its own page, and is gone with the next", () => {
    const f = openNews(1); f.news = { ...f.news, t: 29, at: { kind: "port", port: "jersey" }, came: [{ t: 29, at: { kind: "port", port: "jersey" } }] };
    let r = onShore(f); expect([title(r), shown(f, r)]).toEqual(["GOREY", "m3-gorey"]);
    r = answer(f, r, /window/); expect([title(r), shown(f, r)]).toEqual(["THE WINDOW", undefined]);
  });
});
