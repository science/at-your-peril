import { describe, expect, it } from "vitest";
import { afterThePicket, atPlymouth, cameOfIt, deliver, isIn, isOver, london, newNews, PELLEW, sailOwn, send, type News, type NewsLetter } from "../../src/exercise/news.ts";
import type { Sailing } from "../../src/core/passage.ts";

const BRIG: Sailing = { lies: 67.5, made: 71.3, speeds: [[67.5, 6.7], [90, 9.1], [112.5, 9.5], [135, 9.2], [180, 7.5]] };
const LUGGER: Sailing = { lies: 50.6, made: 56.25, speeds: [[50.6, 5.5], [67.5, 7.5], [90, 9], [112.5, 9.5], [180, 7]] };
const PLYMOUTH = { lat: 50.33, lon: -4.15 }, GOREY = { lat: 49.19, lon: -2.0 }, PORTSMOUTH = { lat: 50.76, lon: -1.1 };
const FACTS: NewsLetter = { number: "counted", bound: "unknown" };
const begun = (o = {}) => newNews(1, afterThePicket(o));
const own = (n: News, to: { lat: number; lon: number }, port: "plymouth" | "jersey" | null) => sailOwn(n, () => BRIG, n.at.kind === "sea" ? n.at : GOREY, [to], port).news;

describe("the news carried by the captain himself", () => {
  it("is over when he has given it in at an English port", () => {
    const at = own(begun(), PLYMOUTH, "plymouth");
    expect(isOver(at)).toBe(false);
    const n = deliver(at, FACTS), c = cameOfIt(n);
    expect(isOver(n)).toBe(true);
    expect(london(n)!.at).toBeCloseTo(at.t + 30, 5);
    expect(c).toMatchObject({ martial: false, carrow: "distinguished", landed: true });
    expect(c.admiralty).not.toBe("empty");
  });
});

describe("the news sent on from Jersey", () => {
  const at = own(begun(), GOREY, "jersey");
  const sent = send(at, "aristocrat", () => LUGGER, GOREY, [PORTSMOUTH], "portsmouth", "hext", FACTS).news;

  it("is in London sooner than by Plymouth in the brig, and Sir Edmund has it from others", () => {
    const direct = deliver(own(begun(), PLYMOUTH, "plymouth"), FACTS), stays = { ...sent, stays: true as const };
    expect(london(stays)!.at).toBeLessThan(london(direct)!.at - 8);
    expect(cameOfIt(stays)).toMatchObject({ admiralty: "distinguished", carrow: "empty" });
    expect(isOver(stays)).toBe(true);
  });

  it("with a second letter to Plymouth has both", () => {
    const both = send(sent, "privateer", () => LUGGER, GOREY, [PLYMOUTH], "plymouth", "lisle", FACTS).news;
    expect(atPlymouth(both)).not.toBeNull();
    expect(cameOfIt({ ...both, stays: true })).toMatchObject({ admiralty: "distinguished", carrow: "distinguished" });
  });

  it("goes in the packet only when she is in, and in no vessel twice", () => {
    expect(isIn(at, "mail")).toBe(false);
    expect(isIn({ ...at, t: 42 }, "mail")).toBe(true);
    expect(isIn(sent, "aristocrat")).toBe(false);
  });
});

describe("what it is worth", () => {
  const at = (t: number, letter: NewsLetter): News => ({ ...begun(), t, at: { kind: "port", port: "plymouth" }, own: { port: "plymouth", left: 11, arrives: t, letter } });
  it("goes by the hour and by what was in the letter", () => {
    expect(cameOfIt(at(60, FACTS)).admiralty).toBe("distinguished");
    expect(cameOfIt(at(75, FACTS)).admiralty).toBe("approved");
    expect(cameOfIt(at(75, { number: "counted", bound: "papers" })).admiralty).toBe("distinguished");
    expect(cameOfIt(at(101, FACTS)).admiralty).toBe("empty");
  });
  it("remembers a guess that was put down as a fact", () => {
    expect(cameOfIt(at(60, { number: "all", bound: "ireland" }))).toMatchObject({ admiralty: "approved", guessed: ["number", "ireland"] });
    expect(cameOfIt(at(60, { number: "counted", bound: "portugal" })).admiralty).toBe("empty");
  });
  it("is a court martial when he knew it first and nobody had it from him", () => {
    expect(cameOfIt({ ...begun(), t: 150 }).martial).toBe(true);
    expect(cameOfIt(at(PELLEW.london + 24, FACTS)).martial).toBe(true);
  });
  it("counts those whom a hurt ship was too long in bringing to a surgeon's bed on shore", () => {
    expect(cameOfIt(deliver(own(begun({ hurt: true }), PLYMOUTH, "plymouth"), FACTS)).died).toBeGreaterThan(0);
    expect(cameOfIt(deliver(own(begun(), PLYMOUTH, "plymouth"), FACTS)).died).toBe(0);
  });
});

describe("looking for the admiral at sea", () => {
  it("finds nobody and costs the hours, till he is met with and ordered home", () => {
    let n = own(begun(), { lat: 48.5, lon: -7.2 }, null);
    expect(n.looked).toBe(1);
    expect(n.t).toBeGreaterThan(17);
    expect(isOver(n)).toBe(false);
    for (let k = 0; k < 12; k++) n = own(n, { lat: 48.5, lon: k % 2 ? -7.2 : -6 }, null);
    expect(isOver(n)).toBe(true);
    expect(cameOfIt(n).martial).toBe(true);
  });
});
