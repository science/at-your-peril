/** The passage from the pilot's beach to Jersey (books/hurt.ts; docs/design/the-wounded-first.md): told by what the night left, for every kind of night, with nothing of it told again at Gorey. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { channelNightEnded, pickupEnded, type ChannelNight } from "../../src/exercise/service.ts";
import { broughtOff } from "../../src/exercise/esteem.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { dauvergneAs } from "../../src/exercise/jersey.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { beginIn, careerAfter, frameOf, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import { bookEnded, bookOpen, flowLine, openCareer } from "../../src/cli/career-flow.ts";

const SERVICE = "a-particular-service" as const;
const atNight = (): Career => { const c = newCareer("Thomas Hale"); return { ...c, path: [SERVICE], ashore: [...c.ashore, dauvergneAs(1)], service: { channel: true, pilot: "smuggler", berth: "cabin", nephew: "put-off", told: "some" } }; };
const over = (brought: number, hurt: number, o: Partial<ChannelNight> = {}): Career => channelNightEnded(atNight(), { landed: true, brought, hurt, ...o }, 7);
/** A book of it played, and all that is told and offered. */
function scene(c: Career, book = "hurt", acts: string[] = []): { told: string; after: Career } {
  let p = beginIn(BOOKS[book]!, c), told = "";
  for (let i = 0; i < 20; i++) { const f = frameOf(p); told += ` ${[f.answer?.words ?? "", ...f.lines.map((l) => l.words), ...f.says.map((s) => s.words)].join(" ")}`; if (p.end) return { told, after: careerAfter(p, c) }; const n = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, n < 0 ? 1 : n + 1); }
  throw new Error("it does not end");
}
const NIGHTS: Record<"none" | "few" | "hurt" | "some" | "all", [brought: number, hurt: number]> = { none: [0, 0], few: [22, 22], hurt: [120, 120], some: [143, 120], all: [180, 120] };

describe("the passage from the beach to Jersey", () => {
  it("the officer tells of the man who put another into the boat in his own place, and what became of him by who was brought off", () => {
    const t = (k: keyof typeof NIGHTS) => scene(over(...NIGHTS[k])).told;
    for (const k of ["few", "hurt", "some", "all"] as const) expect(t(k)).toMatch(/He came back with another of them upon his back/);
    expect(t("all")).toMatch(/under the fore shrouds, asleep/); expect(t("some")).toMatch(/He isn't here/); for (const k of ["few", "hurt"] as const) { expect(t(k)).toMatch(/in the water yet when we shoved off/); expect(t(k)).not.toMatch(/sound men/); }
    expect(t("none")).toMatch(/men under the trees/); expect(t("none")).not.toMatch(/upon his back|sister|doctor|Kergoat|died/);
  });
  // The user, 2026-12-31 (T313), of the empty lower deck: "Cut that moment".
  it("with nobody brought off he does not go below: he walks the deck until the morning, and the straw that had been laid for them goes over the side", () => {
    for (const o of [{}, { refused: true }, { seen: true }] as Partial<ChannelNight>[]) {
      const { told } = scene(over(0, 0, o)); expect(told).not.toMatch(/go down yourself|follow him below|Go on deck again|mess tables|soup|lanterns/);
      expect(told).toMatch(/You walk the quarterdeck until Jersey is in sight\. .*straw brought up that was laid along the lower deck for the soldiers/); expect(told.match(/until Jersey is in sight/g)).toHaveLength(1);
    }
  });
  it("she is crowded or not by how many there are", () => { expect(scene(over(143, 120)).told).toMatch(/a hundred and forty-three men in her/); expect(scene(over(22, 22)).told).toMatch(/twenty-two in all, are below/); expect(scene(over(0, 0)).told).toMatch(/nobody in her but her own people/); });
  it("one of the hurt dies, whatever he did, and is told of once and plainly; none, if there were none, or only the one", () => {
    for (const k of ["few", "hurt", "some", "all"] as const) for (const o of [{}, { seen: true, shelled: true }] as Partial<ChannelNight>[]) { const { told } = scene(over(...NIGHTS[k], o)); expect(told.match(/has died/g)).toHaveLength(1); expect(told).not.toMatch(/fault|blame|if we had|sooner/); }
    for (const [b, h] of [[0, 0], [1, 1]] as const) expect(scene(over(b, h)).told).not.toMatch(/died|Goff|sailmaker/);
    expect(scene(over(143, 120), "hurt", ["name"]).told).toMatch(/Le Goff/); expect(scene(over(143, 120), "hurt", ["kergoat"]).told).toMatch(/against his name/);
  });
  it("after a night among the sands it is by day", () => {
    const day = scene(over(143, 120, { seen: true, afloat: true })).told; expect(day).toMatch(/forenoon of the 29th/); expect(day).toMatch(/salt has dried/); expect(day).not.toMatch(/that night|a little before eight|two in the morning/);
    const night = scene(over(143, 120)).told; expect(night).toMatch(/that night/); expect(night).not.toMatch(/forenoon|afternoon|noon\b/);
  });
  it("and so it is if the morning's tide let her out before it was light: it is late when she comes to Jersey, but nobody has seen her (a night on the sand till five, played from the page, 2026-12-31)", () => {
    const c = over(143, 120, { late: true, shelled: true }), day = scene(c).told, gorey = scene(c, "gorey").told;
    expect(day).toMatch(/forenoon of the 29th/); expect(day).not.toMatch(/that night|a little before eight|two in the morning/);
    expect(gorey).toMatch(/late in the afternoon of the 29th/); expect(gorey).toMatch(/still dark/); expect(gorey).not.toMatch(/by daylight|double guard/);
  });
  it("those in the launch are told of where there were any, and others to change with them", () => {
    expect(scene(over(180, 120, { launch: 25 })).told).toMatch(/the launch is hauled up/); for (const o of [{}, { launch: 60 }]) expect(scene(over(180, 120, o)).told).not.toMatch(/launch/);
  });
  it("he is told by whoever had the cutter: the officer of the night, or the second lieutenant, or a midshipman", () => {
    expect(scene(over(143, 120, { cutter: "Mr Hext" })).told).toMatch(/Presently Mr Hext comes aft/); expect(scene(over(143, 120)).told).toMatch(/Presently Mr Lisle comes aft/);
    const c = atNight(); c.people = c.people.filter((p) => p.role !== "second-lieutenant"); expect(scene(channelNightEnded(c, { landed: true, brought: 143, hurt: 120 }, 7)).told).toMatch(/Presently a midshipman comes aft/);
  });
  it("the cutter's officer tells of loading the soldiers only where she brought any off: else he saw them as he landed the four (a newcomer's night: the launch and the jolly boat had them all)", () => {
    const { told } = scene(over(95, 95, { fetched: false }));
    expect(told).toMatch(/men under the trees/); expect(told).toMatch(/Mr Rennie and the doctor/); expect(told).not.toMatch(/room for one more|upon his back/);
    expect(scene(over(95, 95)).told).toMatch(/upon his back/);
  });
  it("few of them aboard, they have not had to be laid in his cabin", () => { expect(scene(over(22, 22)).told).not.toMatch(/floor of your cabin/); expect(scene(over(143, 120)).told).toMatch(/floor of your cabin/); });
  it("whichever way it is come to there is nothing in it that is not filled in", () => { for (const n of Object.values(NIGHTS)) for (const o of [{}, { seen: true }, { launch: 9 }] as Partial<ChannelNight>[]) expect(scene(over(...n, o)).told).not.toMatch(/\{|undefined|score/); });
});

describe("the picture that each of the two scenes begins with", () => {
  it("is named by the first thing told, for the page keeps the one of the title until a line names another", () => {
    const first = (book: string, c: Career) => frameOf(beginIn(BOOKS[book]!, c)).lines[0]!.shows?.[0];
    for (const n of Object.values(NIGHTS)) for (const o of [{}, { seen: true }] as Partial<ChannelNight>[]) for (const b of ["hurt", "gorey"]) expect(first(b, over(...n, o)), `${b} ${n}`).toBeTruthy();
    expect(first("hurt", over(143, 120))).toBe("wounded-deck"); expect(first("gorey", over(143, 120))).toBe("gorey-landing"); expect(first("gorey", over(143, 120, { seen: true }))).toBe("deck-evening");
  });
});

describe("the doctor and the three sisters among those on the deck (T298)", () => {
  /** What is told of them on the deck, and the picture it is told with. */
  const deck = (c: Career) => frameOf(beginIn(BOOKS["hurt"]!, c)).lines.find((l) => l.shows?.includes("doctor-sisters"));
  it("are seen by night, when the hurt lie between the guns", () => { for (const k of ["hurt", "some", "all"] as const) { const l = deck(over(...NIGHTS[k])); expect(l?.words, k).toMatch(/doctor/); expect(l?.words, k).toMatch(/sisters/); } });
  it("and not by day, nor when all the hurt are below, nor when there are none", () => { for (const c of [over(143, 120, { seen: true }), over(22, 22), over(0, 0)]) expect(deck(c)).toBeUndefined(); });
});

describe("M. de Kergoat goes back to his men, and they help to weigh her (T298)", () => {
  const seen = (book: string, picture: string, c: Career) => frameOf(beginIn(BOOKS[book]!, c)).lines.find((l) => l.shows?.includes(picture))?.words;
  it("the captain had seen him go down the side again, where more than one boat went in for them, and it is told by night", () => {
    for (const k of ["hurt", "some", "all"] as const) expect(seen("hurt", "kergoat-down", over(...NIGHTS[k])), k).toMatch(/M\. de Kergoat .*down the side again into the empty boat/);
    for (const c of [over(...NIGHTS.none), over(...NIGHTS.few), over(143, 120, { seen: true })]) expect(seen("hurt", "kergoat-down", c)).toBeUndefined();
  });
  it("his sound men are at the capstan beside her own when she weighs; with none of them aboard her own people weigh her", () => {
    const weighs = (c: Career) => { let p = beginIn(BOOKS["gorey"]!, c); for (let i = 0; i < 20; i++) { const l = frameOf(p).lines.find((x) => /still quite dark when/.test(x.words)); if (l) return l; const n = sayingsOf(p).findIndex((s) => s.act === "sails"); p = say(p, n < 0 ? 1 : n + 1); } throw new Error("she never weighs"); };
    for (const k of ["some", "all"] as const) { const l = weighs(over(...NIGHTS[k])); expect(l.shows, k).toEqual(["gorey-weighing"]); expect(l.words, k).toMatch(/Kergoat's people .*capstan/); expect(l.words, k).toMatch(/midshipm/); }
    for (const k of ["none", "few", "hurt"] as const) { const l = weighs(over(...NIGHTS[k])); expect(l.shows ?? [], k).not.toContain("gorey-weighing"); expect(l.words, k).not.toMatch(/Kergoat|capstan/); }
  });
});

describe("the hurt were got in at the gangway in a chair (T298)", () => {
  const chair = (c: Career) => frameOf(beginIn(BOOKS["hurt"]!, c)).lines.filter((l) => l.shows?.includes("wounded-side"));
  it("is told once, by night, wherever there were any, and before M. de Kergoat is spoken of", () => {
    for (const k of ["few", "hurt", "some", "all"] as const) { const l = chair(over(...NIGHTS[k])); expect(l, k).toHaveLength(1); expect(l[0]!.words, k).toMatch(/could not climb.*chair.*tackle/); }
    const { told } = scene(over(143, 120)); expect(told.indexOf("slung from a tackle")).toBeLessThan(told.indexOf("M. de Kergoat is somewhere among them"));
  });
  it("and not by day, nor when there were none", () => { for (const c of [over(143, 120, { seen: true }), over(...NIGHTS.none)]) expect(chair(c)).toEqual([]); });
});

describe("those who were left on the beach (T298)", () => {
  /** What is told with the picture of them, wherever in the book it comes. */
  const left = (c: Career): string[] => { let p = beginIn(BOOKS["hurt"]!, c); const out: string[] = []; for (let i = 0; i < 20; i++) { const f = frameOf(p); out.push(...f.lines.filter((l) => l.shows?.includes("beach-last")).map((l) => l.words)); if (p.end) break; p = say(p, 1); } return out; };
  it("were seen by the captain himself, from the ship, through the night glass", () => { for (const k of ["few", "hurt", "some"] as const) { const l = left(over(...NIGHTS[k])); expect(l, k).toHaveLength(1); expect(l[0], k).toMatch(/You had looked .*night glass.* getting under way/); } });
  it("before the ship could go, if she lay there till the day", () => { const l = left(over(143, 120, { seen: true, afloat: true })); expect(l).toHaveLength(1); expect(l[0]).toMatch(/night glass/); expect(l[0]).not.toMatch(/under way/); });
  it("and there was nobody to see, if he brought them all, or none were ever told of", () => { expect(left(over(180, 120))).toEqual([]); expect(left(over(0, 0))).toEqual([]); });
  it("what the officer says of the man is told with no picture of its own before it", () => { expect(scene(over(143, 120)).told).toMatch(/He isn't here.*You had looked/); expect(scene(over(120, 120)).told).toMatch(/I looked for him.*You had looked/); });
});

describe("the one who died", () => {
  it("is not landed at Gorey, nor counted there or upon the stair at the end; what is thought of the captain goes by all whom he brought off", () => {
    const c = over(143, 120), gorey = scene(c, "gorey").told; expect(broughtOff(c)).toBe(143); expect(gorey).toMatch(/a hundred and forty-two/); expect(gorey).not.toMatch(/a hundred and forty-three|a hundred and twenty\b(?! men)/);
    c.service!.jersey = "sailed"; c.service!.part = "pickup"; const close = SCENES["service-close"](pickupEnded(c, "taken-off")).beats.map((b) => b.lines.join(" ")).join(" ").replace(/\s+/g, " "); expect(close).toMatch(/You put a hundred and forty-two men on that pier/);
  });
});

describe("in the career", () => {
  const kept = (c: Career) => { let now = c; return { where: "", load: () => now, save: (x: Career) => { now = structuredClone(x); } }; };
  it("it is played before the day at Gorey, once, and the day follows it", () => {
    const store = kept(over(143, 120)), { flow } = openCareer(store as never); expect(bookOpen(flow)?.book).toBe("hurt");
    for (const n of ["1", "1", "1"]) flowLine(flow, n); expect(bookOpen(flow)?.book).toBe("hurt"); expect(store.load().service!.jersey).toBe("passage");
    const r = flowLine(flow, "1"); expect(r.told).toBeGreaterThan(0); expect(bookEnded(flow)?.book).toBe("hurt"); expect(bookOpen(flow)?.book).toBe("gorey"); expect(store.load().service!.jersey).toBe("due"); expect(store.load().path).toEqual([SERVICE]);
    expect(bookOpen(openCareer(store as never).flow)?.book).toBe("gorey");
  });
  it("a night that did not tell the hurt apart has none of it", () => { const c = channelNightEnded(atNight(), { landed: true, brought: 88 }, 7); expect(c.service!.jersey).toBeUndefined(); expect(bookOpen(openCareer(kept(c) as never).flow)?.book).not.toBe("hurt"); });
});

/** The user, 2027-01-01, of her picture: "she's not quite asleep by the pose of her right hand - she's tired and winding clean cloth (presumably after it was boiled by the cook)". */
describe("the youngest sister in the morning", () => {
  it("is awake and winding the cloth that the cook has boiled, in the words as in the picture, by whichever light it is", () => {
    for (const k of ["hurt", "all"] as const) for (const o of [{}, { seen: true }] as Partial<ChannelNight>[]) {
      const { told } = scene(over(...NIGHTS[k], o)), her = told.slice(told.indexOf("The youngest of the three sisters")); expect(her, k).toMatch(/^The youngest of the three sisters [^.]*winding[^.]*the cook has boiled[^.]*\. [^.]*hands go on/);
    }
    for (const m of Object.values(BOOKS["hurt"]!.moments)) for (const l of m.lines) if (/youngest/.test(l.words)) expect(l.words).not.toMatch(/asleep|to sleep|sleeps/);
    const cards = JSON.parse(readFileSync("tools/scene/cards.json", "utf8")); expect(cards.pictures["sister-asleep"].seen).not.toMatch(/gone to sleep|her mouth is a little open/); expect(cards.pictures["sister-asleep"].seen).toMatch(/winds clean cloth/);
  });
});
