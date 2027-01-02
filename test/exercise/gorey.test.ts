/** Jersey on the 29th, between the channel's night and the week (docs/design/the-wounded-first.md; the user, 2026-12-30): whom he has brought, what he is told of them, his one choice, and the week begun under way from Gorey. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { spiritsOf } from "../../src/exercise/treatment.ts";
import { channelNightEnded, landingSkipped, lieAtGorey, pickupEnded, servicePart, type ChannelNight } from "../../src/exercise/service.ts";
import { broughtOff } from "../../src/exercise/esteem.ts";
import { carrowLetter } from "../../src/exercise/service-close.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { dauvergneAs } from "../../src/exercise/jersey.ts";
import { openingWords } from "../../src/exercise/royalists.ts";
import { dayName, morningReport, weekReport } from "../../src/exercise/week-day.ts";
import { OFFING, passageFrom } from "../../src/exercise/week-bay.ts";
import { whereNow } from "../../src/exercise/week-legs.ts";
import { shipWords } from "../../src/exercise/week-plan-words.ts";
import { weekDays, type Week } from "../../src/exercise/week.ts";
import { weekOver } from "../../src/exercise/week-three.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { beginIn, careerAfter, frameOf, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import { councilOf } from "../../src/exercise/council.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { royalistsAboard } from "../../src/cli/career-day.ts";
import { bookEnded, bookOpen, flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { hoursLines } from "../../src/cli/plan-flow.ts";
import { BAY } from "../../tools/scene/src/week/sheet.ts";

const SERVICE = "a-particular-service" as const;
const atNight = (): Career => { const c = newCareer("Thomas Hale"); return { ...c, path: [SERVICE], ashore: [...c.ashore, dauvergneAs(1)], service: { channel: true, pilot: "smuggler", berth: "cabin", nephew: "put-off", told: "some" } }; };
const over = (brought: number, hurt: number, o: Partial<ChannelNight> = {}, seed = 7): Career => channelNightEnded(atNight(), { landed: true, brought, hurt, ...o }, seed);
const weekOf = (c: Career): Week => c.service!.week!;
const regard = (c: Career, who = "dauvergne") => c.ashore.find((p) => p.id === who)?.regard ?? 0;
/** The scene played by what is said in it, and all that is told and offered. */
function scene(c: Career, acts: string[] = []): { told: string; after: Career; end: string } {
  let p = beginIn(BOOKS.gorey!, c), told = "";
  for (let i = 0; i < 20; i++) { const f = frameOf(p); told += ` ${[f.answer?.words ?? "", ...f.lines.map((l) => l.words), ...f.says.map((s) => s.words)].join(" ")}`; if (p.end) return { told, after: careerAfter(p, c), end: p.end }; const n = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, n < 0 ? 1 : n + 1); }
  throw new Error("it does not end");
}
const board = (c: Career): string => { const w = weekOf(c); return `${hoursLines({ week: w }).join(" ")}`.replace(/\s+/g, " "); };

describe("the night over, with the hurt told apart", () => {
  it("they are landed at Jersey on the 29th, and the week begins on the 30th with the sound men alone, in her way from Gorey", () => {
    const c = over(143, 120), w = weekOf(c);
    expect(w.royalists).toMatchObject({ came: 23, fit: 23, wounded: 0, hurt: 120, left: 37 }); expect(broughtOff(c)).toBe(143); expect(c.service!.jersey).toBe("passage"); expect(servicePart(c)).toBe("week");
    expect(dayName(1, false, w.first)).toBe("Wednesday 30 November"); expect(weekDays(w)).toBe(6); expect(w.gorey).toBe(true); expect(w.hours).toMatchObject({ at: 8, legs: [] });
  });
  it("she is to the south of Jersey at eight, on the sheet of the chart, with something of the way still to go", () => {
    for (let seed = 1; seed <= 60; seed++) { const w = weekOf(over(143, 120, {}, seed)), at = whereNow(w); expect(at.lat).toBeLessThan(BAY.north); expect(at.lon).toBeLessThan(BAY.east); expect(at.lat).toBeGreaterThan(49.05); expect(passageFrom(at, OFFING, w.weather[0]!).nm).toBeGreaterThan(1); }
    expect(shipWords(weekOf(over(143, 120)))).toMatch(/way from Gorey/);
  });
  it("without them told apart everything is as it was", () => {
    const c = channelNightEnded(atNight(), { landed: true, brought: 88 }, 7), w = weekOf(c);
    expect(w.royalists).toEqual({ came: 88, fit: 88, wounded: 0, dead: 0, missing: 0, left: 32 }); expect(w.gorey).toBeUndefined(); expect(w.hours!.here).toBeUndefined(); expect(c.service!.jersey).toBeUndefined(); expect(w.first).toBe(29); expect(c.log.events.some((e) => e.kind === "at-gorey")).toBe(false);
  });
  it("not landed, she goes to no Jersey, and the night has failed", () => { const c = channelNightEnded(atNight(), { landed: false, brought: 0, hurt: 0 }, 7); expect(c.service!.week).toBeUndefined(); expect(c.service!.jersey).toBeUndefined(); expect(c.service!.evening).toMatch(/hundred and eighty/); });
  it("skipped, it is taken for an ordinary good one, and she goes to Jersey all the same", () => { const c = atNight(); c.missions[SERVICE] = { attempts: 1, honest: true }; const s = landingSkipped(c); expect(s.service!.jersey).toBe("passage"); expect(weekOf(s).royalists).toMatchObject({ hurt: 120, came: 30 }); });
});

describe("the scene at Gorey", () => {
  // The captain would not have the hurt before the sound (orders/kergoat-leave.ts; the user, 2026-12-31).
  it("where he refused them, it is the refusal that is spoken of: by the officer of the cutter, at the castle and on the stair", () => {
    const c = over(0, 0, { refused: true }), told = scene(c).told, none = scene(over(0, 0)).told;
    expect(weekOf(c).royalists).toMatchObject({ came: 0, hurt: 0, refused: true });
    expect(told).toMatch(/what you said to him, and what he answered/); expect(told).toMatch(/Kergoat could have given you no other answer/); expect(told).not.toMatch(/You'll have had your reasons/);
    expect(none).toMatch(/You'll have had your reasons/); expect(none).not.toMatch(/no other answer/);
    const aboard = (x: Career) => { let p = beginIn(BOOKS.hurt!, x), out = ""; for (let i = 0; i < 20 && !p.end; i++) { out += frameOf(p).lines.map((l) => l.words).join(" "); p = say(p, 1); } return out; };
    expect(aboard(c)).toMatch(/when we took them back to it, sir/); expect(aboard(over(0, 0))).not.toMatch(/took them back/);
  });
  // The user, 2026-12-31 (T313): it is worse than failing, for he chose to leave them.
  it("Captain d'Auvergne thinks worse of it than of a night that brought none off, and so he does to the end; Sir Edmund, the service and her own people do not", () => {
    const c = over(0, 0, { refused: true }), none = over(0, 0); expect(regard(c)).toBe(regard(none) - 2);
    expect(regard(c, "carrow")).toBe(regard(none, "carrow")); expect(c.standing).toEqual(none.standing); expect(c.people.map((x) => x.regard)).toEqual(none.people.map((x) => x.regard)); expect(spiritsOf(c)).toBe(spiritsOf(none));
    const end = (x: Career) => pickupEnded({ ...x, service: { ...x.service, jersey: "sailed", part: "pickup" } }, "taken-off"); expect(regard(end(c))).toBe(regard(end(none)) - 2); expect(regard(end(c), "carrow")).toBe(regard(end(none), "carrow"));
  });
  it("the four not landed, it is the attempt that is lost, and the refusal is counted no more than the rest", () => { const lost = (o: Partial<ChannelNight>) => channelNightEnded(atNight(), { landed: false, brought: 0, hurt: 0, ...o }, 7); expect(regard(lost({ refused: true }))).toBe(regard(lost({}))); });
  it("and he says why, to his face: neither the sea nor the French kept them from him; and he is cold with him until he goes", () => {
    const { told } = scene(over(0, 0, { refused: true })), none = scene(over(0, 0)).told;
    expect(told).toMatch(/Neither the sea nor the French kept them from me/); expect(told).toMatch(/I think worse of you for that than if you had never got in to them at all/); expect(told).toMatch(/rings for the corporal/); expect(told).not.toMatch(/gives you his hand|so that you need not leave it|score|regard/);
    expect(none).toMatch(/gives you his hand/); expect(none).not.toMatch(/worse of you/);
    // On the stair at the end he keeps his word, and says no more of it; but he does not take the captain's hand upon it.
    const stair = (x: Career) => { const b = SCENES["service-close"](pickupEnded({ ...x, service: { ...x.service, jersey: "sailed", part: "pickup" } }, "taken-off")).beats.at(-1)!; return [...b.lines, ...b.choices!.flatMap((a) => a.reply)].join(" "); };
    expect(stair(over(0, 0, { refused: true }))).toMatch(/I should not speak of it again, and I won't/); expect(stair(over(0, 0, { refused: true }))).not.toMatch(/gives you his hand/); expect(stair(over(0, 0))).toMatch(/gives you his hand/);
  });
  it("is told by whom he brought: nobody, the hurt alone, some sound men, or all of them", () => {
    const none = scene(over(0, 0)).told, hurt = scene(over(22, 22)).told, some = scene(over(143, 120)).told, all = scene(over(180, 120)).told;
    expect(none).toMatch(/[Nn]obody/); expect(none).not.toMatch(/stretcher|Kergoat's people|at your disposal/);
    expect(hurt).toMatch(/twenty-one/); expect(hurt).not.toMatch(/twenty-two/); expect(hurt).toMatch(/own seamen/); expect(hurt).not.toMatch(/at your disposal/);
    expect(some).toMatch(/a hundred and forty-two/); expect(some).toMatch(/the last of the hundred and nineteen/); expect(some).toMatch(/twenty-three/); expect(some).toMatch(/at your disposal/); expect(some).toMatch(/Kergoat/);
    expect(all).toMatch(/a hundred and seventy-nine/); expect(all).toMatch(/sixty/); 
    for (const t of [none, hurt, some, all]) { expect(t).not.toMatch(/\{|undefined|not a moment|score|esteem/); expect(t).toMatch(/the 6th/); }
  });
  it("in the evening of the 29th, if she was kept in the pool by daylight; and he is told what is thought of the gun", () => {
    const day = scene(over(143, 120)).told, late = scene(over(143, 120, { seen: true, afloat: true, shelled: true })).told;
    expect(day).toMatch(/nine in the morning/); expect(late).not.toMatch(/in the morning/); expect(late).toMatch(/afternoon/); expect(late).toMatch(/gun/); expect(day).not.toMatch(/gun upon|a gun down/);
  });
  it("Captain d'Auvergne is among them on the pier, in a picture of his own, when she comes in by the morning with sound men and M. de Kergoat; and nowhere else is he told of there", () => {
    const roads = (c: Career) => frameOf(beginIn(BOOKS.gorey!, c)).lines, his = (c: Career) => roads(c).filter((l) => l.shows?.includes("gorey-captain"));
    const lines = roads(over(143, 120)), at = lines.findIndex((l) => l.shows?.includes("gorey-captain")); expect(his(over(143, 120))).toHaveLength(1);
    expect(lines[at]!.words).toMatch(/^Captain d'Auvergne has come down to them himself, with his hat under his arm/); expect(lines[at + 1]!.words).toMatch(/are given soup/);      // the hurt are carried by still, before anybody sits down
    for (const c of [over(120, 120), over(0, 0), over(143, 120, { seen: true, afloat: true }), over(143, 120, { leader: "ashore" })]) { expect(his(c)).toEqual([]); expect(roads(c).map((l) => l.words).join(" ")).not.toMatch(/d'Auvergne/); }
  });
  it("has the one choice in it, and to lie at Gorey must be said twice", () => {
    const c = over(143, 120), sail = scene(c), stay = scene(c, ["lies", "holds"]), thought = scene(c, ["lies", "sails"]);
    expect(sail.end).toBe("sailed"); expect(stay.end).toBe("lay"); expect(thought.end).toBe("sailed");
    expect(sail.after.service!.jersey).toBe("sailed"); expect(stay.after.service!.jersey).toBe("lay"); expect(stay.told).toMatch(/Sir Edmund/); expect(stay.told).toMatch(/"He's shy\."/); expect(regard(sail.after)).toBe(regard(c));
  });
});

describe("to lie at Gorey till the 6th", () => {
  const c = over(143, 120), lay = lieAtGorey({ ...c, service: { ...c.service, jersey: "lay" } });
  it("costs him most with his own officers and people, and much with d'Auvergne and the Admiralty (the user, 2026-12-30)", () => {
    expect(regard(lay)).toBeLessThan(regard(c)); expect(regard(lay, "carrow")).toBeLessThan(regard(c, "carrow")); expect(lay.standing.seamanship).toBeLessThan(c.standing.seamanship); for (const p of lay.people) expect(p.regard).toBe(c.people.find((x) => x.role === p.role)!.regard - 3);
    for (const who of ["dauvergne", "carrow"]) expect(regard(lay, who)).toBe(regard(c, who) - 2); expect(spiritsOf(lay)).toBe(Math.max(-3, spiritsOf(c) - 3));
    expect(weekOf(lay)).toMatchObject({ killed: 0, royalists: { fit: 23, came: 23 } });
  });
  it("and M. de Kergoat's people stay on shore there, and are not in the ship on the night of the pickup", () => { expect(royalistsAboard(lay)).toBeUndefined(); expect(royalistsAboard(c)).toBe(23); });
  it("and the week is over, and the pickup is the next thing", () => { expect(weekOver(weekOf(lay))).toBe(true); expect(servicePart(lay)).toBe("pickup"); expect(lay.service!.evening).toBeUndefined(); expect(weekReport(weekOf(lay)).join(" ")).toMatch(/Gorey/); });
  it("it is known at the end for what it was", () => {
    const end = pickupEnded(lay, "taken-off"), close = SCENES["service-close"](end).beats.map((b) => b.lines.join(" ")).join(" ").replace(/\s+/g, " ");
    expect(carrowLetter(end).lines.join(" ").replace(/\s+/g, " ")).toMatch(/lay at Gorey.*more steel/); expect(close).not.toMatch(/castle sends its own boats/); expect(close).not.toMatch(/undefined|raid along/);
  });
});

describe("in the career", () => {
  const kept = (c: Career) => { let now = c; return { where: "", load: () => now, save: (x: Career) => { now = structuredClone(x); } }; };
  /** The passage there, played before it (from-the-beach.test.ts). */
  const past = (flow: ReturnType<typeof openCareer>["flow"]) => { for (let i = 0; i < 9 && bookOpen(flow)?.book === "hurt"; i++) flowLine(flow, "1"); };
  it("the scene is played as he opens it, once; and its page has the end of it, with the chart come to", () => {
    const store = kept(over(143, 120)), { flow } = openCareer(store as never); past(flow); expect(bookOpen(flow)?.book).toBe("gorey");
    for (const n of ["1", "1"]) flowLine(flow, n); const r = flowLine(flow, "1"); expect(flow.stage.kind).toBe("week"); expect(r.told).toBeGreaterThan(0); expect(bookEnded(flow)?.book).toBe("gorey"); expect(bookOpen(flow)).toBeNull();
    expect(openCareer(store as never).flow.stage.kind).toBe("week"); expect(store.load().path).toEqual([SERVICE]);
  });
  it("lying there, the pickup's night is what comes next", () => {
    const store = kept(over(143, 120)), { flow } = openCareer(store as never); past(flow); for (const n of ["1", "1", "2"]) flowLine(flow, n);
    expect(flowLine(flow, "2").then).toEqual({ level: "pickup-bay", service: true }); expect(servicePart(store.load())).toBe("pickup");
  });
});

describe("the first morning, under way from Gorey", () => {
  it("nobody says that she is in the offing, or that anybody was landed last night, or sleeps on her deck", () => {
    for (const [b, h] of [[0, 0], [22, 22], [143, 120], [180, 120]] as const) {
      const c = over(b, h), t = board(c); expect(t).toMatch(/Gorey/); expect(t).not.toMatch(/in the offing at first light|last night|asleep|cable tier|undefined/); expect(t).toMatch(/six days/);
      if (b > h) expect(t).toMatch(/Kergoat/);
    }
  });
  it("of a coast that was warned it is said that it was yesterday", () => { const w = weekOf(over(143, 120, { seen: true, afloat: true })); expect(morningReport(w).join(" ")).toMatch(/yesterday at daybreak/); expect(openingWords(w)).not.toMatch(/until it was light/); });
  it("the council meets at sea, crowded into the cabin", () => { const c = over(143, 120), w = weekOf(c), first = councilOf(w, companyOf(c, w)).book.moments.table!.lines.map((l) => l.words).join(" "); expect(first).toMatch(/Gorey/); expect(first).toMatch(/cabin/); });
  it("those left on the beach are heard of as what they were, the hurt and the sound", () => {
    const told = (b: number, h: number) => { const w = weekOf(over(b, h)); w.day = 4; w.weather = w.weather.map((x) => ({ ...x, force: 3 })); return morningReport({ ...w, hours: undefined, three: undefined } as Week).join(" "); };
    expect(told(100, 100)).toMatch(/twenty .*hurt/); expect(told(143, 120)).toMatch(/thirty-seven/); expect(told(143, 120)).not.toMatch(/hurt/);
  });
});

describe("the end of the mission", () => {
  const end = (b: number, h: number, o: Partial<ChannelNight> = {}) => { const c = over(b, h, o); weekOf(c).targets.brehat = "destroyed"; c.service!.jersey = "sailed"; c.service!.part = "pickup"; return pickupEnded(c, "taken-off"); };
  const text = (c: Career) => SCENES["service-close"](c).beats.map((b) => b.lines.join(" ")).join(" ").replace(/\s+/g, " ");
  it("d'Auvergne's esteem goes by all who were brought to him, the hurt among them", () => { expect(regard(end(180, 120))).toBeGreaterThan(regard(end(120, 120))); expect(regard(end(120, 120))).toBeGreaterThan(regard(end(80, 80))); expect(regard(end(80, 80))).toBeGreaterThan(regard(end(22, 22))); });
  it("and only those who fought come home on the 6th; the others he had on the 29th", () => {
    const some = text(end(143, 120)), hurt = text(end(120, 120)), none = text(end(0, 0));
    expect(some).toMatch(/twenty-three of them/); expect(some).toMatch(/on the 29th/); expect(hurt).toMatch(/on the 29th/); expect(hurt).not.toMatch(/castle sends its own boats/); expect(none).toMatch(/[Nn]obody/);
    for (const t of [some, hurt, none]) expect(t).not.toMatch(/There were a hundred and twenty of them|undefined/);
  });
  it("each of its pages names a picture for the head of it (docs/design/night-pictures.md): the four as they were taken off, unless one is dead; the log at his window; the stair, unless he was brought few", () => {
    const shown = (c: Career) => SCENES["service-close"](c).beats.map((b) => b.shows), cards = JSON.parse(readFileSync("tools/scene/cards.json", "utf8")) as Record<"pictures" | "planned", object>;
    expect(shown(end(143, 120))).toEqual(["fetched-four", "dauvergne-weighing", "castle-stair"]); expect(shown(end(12, 12))).toEqual(["fetched-four", "dauvergne-weighing", undefined]);
    const c = end(143, 120); c.service!.nephewKilled = true; expect(shown(c)[0]).toBe("castle-window");
    for (const n of ["fetched-four", "castle-window", "dauvergne-weighing", "castle-stair"]) expect({ ...cards.pictures, ...cards.planned }).toHaveProperty(n);
  });
  it("and the last page of all has the sands below the castle, where there are soldiers of theirs upon them to wave their hats", () => {
    const last = (c: Career) => SCENES["carrow-answer"](c).beats.at(-1)!;
    expect(last(end(143, 120))).toMatchObject({ title: "Under way", shows: "sands-drill" }); expect(last(end(143, 120)).lines.join(" ").replace(/\s+/g, " ")).toMatch(/wave their hats/);
    for (const c of [end(120, 120), end(0, 0)]) { expect(last(c).title).toBe("Under way"); expect(last(c).shows).toBeUndefined(); }
  });
  it("with the nephew dead it opens on a short page under the castle's window, and the rest of it follows with nothing lost; the four, whose picture is not there yet, have it all on one", () => {
    const c = end(143, 120), all = SCENES["service-close"](c).beats; c.service!.nephewKilled = true; const dead = SCENES["service-close"](c).beats, words = (ls: string[]) => ls.join(" ").replace(/\s+/g, " ").trim();
    expect(dead.map((b) => b.title)).toEqual(["Gorey roads", ...all.map((b) => b.title)]); expect(dead[0]!.shows).toBe("castle-window"); expect(dead[0]!.choices).toBeUndefined(); expect(dead[0]!.question).toBeUndefined();
    expect(words(dead[0]!.lines)).toMatch(/^The Pelican comes to an anchor in Gorey roads .* in the clothes that they landed in\.$/); expect(dead[1]!.shows).toBeUndefined(); expect(words(dead[1]!.lines)).toMatch(/^The count has his nephew's hat/); expect(dead[1]!.choices).toHaveLength(3);
    expect(words(all[0]!.lines)).toMatch(/^The Pelican comes to an anchor .* in the clothes that they landed in\. \S/); expect(all[0]!.choices).toHaveLength(3);
  });
  it("he has spoken of the gun already, and says no more than that it is told of", () => { const t = text(end(143, 120, { shelled: true })); expect(t).toMatch(/that gun/); expect(t).not.toMatch(/The French brought a gun down/); });
});
