/** M. de Kergoat left in France (the user, 2027-01-01: "Scenes without him"): he went back to the beach for the rest of his men, or took them all back to it, and she sailed without him. Jersey, the council, the raids and the end go on, and none of them has him in it. */
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { channelNightEnded, landingSkipped, pickupEnded, type ChannelNight } from "../../src/exercise/service.ts";
import { carrowAnswer, carrowLetter, serviceClose } from "../../src/exercise/service-close.ts";
import { raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { raidReportWords } from "../../src/present/raid-words.ts";
import { royalistsAnswer } from "../../src/present/raid-answers.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { dauvergneAs, PASSENGERS } from "../../src/exercise/jersey.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { begin, beginIn, careerAfter, frameOf, say, sayingsOf, type Book, type Play } from "../../src/exercise/lightbox.ts";
import { councilClosed, councilOf } from "../../src/exercise/council.ts";
import { notesOf } from "../../src/exercise/council-notes.ts";
import { PLAN_OF } from "../../src/cli/plan-flow.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { openingWords } from "../../src/exercise/royalists.ts";
import { isStormed } from "../../src/exercise/storming.ts";
import { storming } from "../../src/exercise/storming-words.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { morningReport, raidNightFor, reportDay, weekReport } from "../../src/exercise/week-day.ts";
import { type Choice } from "../../src/exercise/week.ts";
import { DISTRICTS } from "../../src/exercise/week-bay.ts";
import { carryOn, sendIn } from "../../src/exercise/week-carry.ts";
import { endOf } from "../../src/exercise/week-hours.ts";
import { batteryAt, deedOf, lay, reckon } from "../../src/exercise/week-legs.ts";
import { beforeTheyGo, whyWords } from "../../src/exercise/week-plan-words.ts";
import { RESTED } from "../../src/exercise/week-reckless.ts";

const SERVICE = "a-particular-service" as const, LEFT = { leader: "ashore" } as const;
const atNight = (): Career => { const c = newCareer("Thomas Hale"); return { ...c, path: [SERVICE], ashore: [...c.ashore, dauvergneAs(1)], service: { channel: true, pilot: "smuggler", berth: "cabin", nephew: "put-off", told: "some" } }; };
const over = (brought: number, hurt: number, o: Partial<ChannelNight> = {}, seed = 7): Career => channelNightEnded(atNight(), { landed: true, brought, hurt, ...o }, seed);
const regard = (c: Career, who = "dauvergne") => c.ashore.find((p) => p.id === who)?.regard ?? 0;
/** A book played by what is said in it, and all that is told and shown and offered. */
function scene(c: Career, book: string, acts: string[] = []): { told: string; shown: string[]; after: Career } {
  let p = beginIn(BOOKS[book]!, c), told = ""; const shown: string[] = [];
  for (let i = 0; i < 20; i++) {
    const f = frameOf(p); told += ` ${[f.answer?.words ?? "", ...f.lines.map((l) => l.words), ...f.says.map((s) => s.words)].join(" ")}`; shown.push(...f.shows, ...(f.answer?.shows ?? []), ...f.lines.flatMap((l) => l.shows ?? []));
    if (p.end) return { told, shown, after: careerAfter(p, c) };
    const n = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, n < 0 ? 1 : n + 1);
  }
  throw new Error("it does not end");
}
const SOME = [[143, 120], [150, 120], [121, 120]] as const, HURT = [[22, 22], [95, 95], [120, 120]] as const;

describe("the night's result", () => {
  it("is kept with the week's soldiers and in the log; and where it says nothing of him he came, as in every save from before", () => {
    const c = over(143, 120, LEFT); expect(c.service!.week!.royalists).toMatchObject({ came: 23, left: 37, leader: "ashore" }); expect(c.log.events.find((e) => e.kind === "at-gorey")!.facts).toMatchObject({ leader: "ashore" });
    expect(over(143, 120).service!.week!.royalists).not.toHaveProperty("leader"); expect(over(143, 120).log.events.find((e) => e.kind === "at-gorey")!.facts).not.toHaveProperty("leader");
    const t = atNight(); t.missions[SERVICE] = { attempts: 1, honest: true }; expect(landingSkipped(t).service!.week!.royalists).not.toHaveProperty("leader");
  });
  it("moves nobody's opinion: what was lost was lost already", () => {
    for (const o of [{}, { refused: true }] as Partial<ChannelNight>[]) { const [b, h] = o.refused ? [0, 0] : [143, 120], left = over(b, h, { ...o, ...LEFT }), came = over(b, h, o); expect(regard(left)).toBe(regard(came)); expect(left.standing).toEqual(came.standing); expect(left.people).toEqual(came.people); }
  });
});

describe("the passage to Jersey", () => {
  it("he is looked for in her and is not there; the list is with him; and no picture has him in it", () => {
    for (const [b, h] of [...SOME, ...HURT]) for (const o of [{}, { seen: true }, { fetched: false }] as Partial<ChannelNight>[]) {
      const { told, shown } = scene(over(b, h, { ...o, ...LEFT }), "hurt"), at = `${b} ${JSON.stringify(o)}`;
      expect(told, at).toMatch(/asks? for M\. de Kergoat|asked for M\. de Kergoat/); expect(told, at).not.toMatch(/somewhere among them|by M\. de Kergoat's list|undefined|\{/); expect(shown.join(" "), at).not.toMatch(/kergoat/);
    }
    const died = (act: string) => scene(over(143, 120, LEFT), "hurt", [act]).told;
    expect(died("name")).toMatch(/Le Goff, sir, by what the doctor tells me/); expect(died("whom")).toMatch(/M\. de Kergoat has the list/); expect(died("name")).not.toMatch(/Does M\. de Kergoat know of it/);
  });
  it("with him aboard it is as it was", () => { const { told, shown } = scene(over(143, 120), "hurt", ["kergoat"]); expect(told).toMatch(/somewhere among them/); expect(told).toMatch(/against his name/); expect(shown).toContain("kergoat-down"); expect(told).not.toMatch(/asked for M\. de Kergoat/); });
});

describe("the day at Gorey", () => {
  const ASKED = /"Where is Kergoat\?"/;
  it("Captain d'Auvergne asks where he is, once, and the captain answers him, in one way or the other", () => {
    for (const [b, h] of [...SOME, ...HURT]) for (const act of ["went", "sailed"]) {
      const { told } = scene(over(b, h, LEFT), "gorey", [act]); expect(told.match(new RegExp(ASKED, "g")), `${b} ${act}`).toHaveLength(1);
      expect(told).not.toMatch(/Kergoat does not either|he asks me already|with him to command|M\. de Kergoat's people|M\. de Kergoat brings|undefined|\{/); expect(told).not.toMatch(/worse of you|blame|reproach you with him/); expect(told).toMatch(/When do you sail\?/);
    }
    expect(scene(over(143, 120), "gorey").told).not.toMatch(ASKED);
  });
  it("neither answer moves anybody, and the same is done by both", () => {
    const end = (act: string) => scene(over(143, 120, LEFT), "gorey", [act]).after; expect(regard(end("went"))).toBe(regard(over(143, 120, LEFT))); const moved = (c: Career) => ({ standing: c.standing, people: c.people, ashore: c.ashore, service: c.service }); expect(moved(end("went"))).toEqual(moved(end("sailed")));
  });
  it("where he refused them it is told as it was, and is not asked", () => { const t = scene(over(0, 0, { refused: true, ...LEFT }), "gorey").told; expect(t).toBe(scene(over(0, 0, { refused: true }), "gorey").told); });
  it("the sound men have their doctor to speak for them, and nobody of their own to command them; without any, nobody is offered", () => {
    for (const [b, h] of SOME) { const { told } = scene(over(b, h, LEFT), "gorey"); expect(told).toMatch(/at your disposal/); expect(told).toMatch(/doctor/); expect(told).toMatch(/your own officers/); }
    for (const [b, h] of HURT) expect(scene(over(b, h, LEFT), "gorey").told).toMatch(/I have nobody to give you for the raids/);
  });
  it("nobody says what became of him, for nobody knows", () => { for (const [b, h] of [...SOME, ...HURT]) for (const book of ["hurt", "gorey"]) expect(scene(over(b, h, LEFT), book).told).not.toMatch(/Kergoat (?:is|was|has been) (?:taken|dead|shot|killed|safe)/); });
});

/** Every word of a week by hours: the mornings, the chart and the council each time that he is at it, what is said of each landing that is laid off and again before they go, the raids as they are settled and as they are reported, and the end of it. `by`: whether he lands in the dark, or at whatever hour he comes there, or never. */
function weekTold(c: Career, by: "dark" | "day" | "never"): { told: string; shown: string[]; after: Career } {
  const week = structuredClone(c.service!.week!), h = week.hours!, shown: string[] = [], out: string[] = [openingWords(week)], does = (x: Choice) => reportDay(week, x);
  const book = (b: Book, turn: number): Play => { let p = begin(b); for (let i = 0; i < 40; i++) { const f = frameOf(p); out.push(f.answer?.words ?? "", ...f.lines.map((l) => l.words), ...f.says.map((s) => s.words)); shown.push(...f.shows, ...(f.answer?.shows ?? []), ...f.lines.flatMap((l) => l.shows ?? [])); if (p.end || !sayingsOf(p).length) return p; p = say(p, 1 + ((turn + i) % sayingsOf(p).length)); } return p; };
  const why = () => reckon(week).legs.flatMap((r) => [...whyWords(week, r).map((x) => x.words), ...("battery" in r.leg || r.leg.kind === "boats" ? beforeTheyGo(week, r.leg, r.why) : [])]);
  for (let i = 0; i < 120 && !h.back; i++) {
    const company = companyOf(null, week), council = councilOf(week, company); out.push(...morningReport(week), JSON.stringify(weekChart(week)), JSON.stringify(council.notes)); councilClosed(week, council, book(council.book, i));
    if (!h.legs.length) {
      const at = by === "never" ? undefined : DISTRICTS.find((d) => batteryAt(week, d.id) && d.id !== "erquy" && d.id !== "frehel"), rest = Math.max(0, ...week.log.filter((l) => l.led || l.raid).map((l) => l.until! + (by === "day" ? 2 : RESTED)));
      if (rest > h.at + 0.1) h.legs = [{ kind: "wait", until: { at: rest } }];
      else if (at && endOf(week) - h.at > 20) { lay(week, { kind: "sail", to: at.id }); if (by === "dark") lay(week, { kind: "wait", until: "dark" }); lay(week, { kind: "land", district: at.id, battery: batteryAt(week, at.id)! }); }
      else h.legs = endOf(week) - h.at > 36 ? [{ kind: "wait", until: { at: 24 * week.day + 8 } }] : [{ kind: "home" }];
    }
    out.push(...why()); const s = carryOn(week, does); if (s.why === "dark" || s.why === "wind") h.legs = []; if (s.why !== "ask") continue; out.push(...why());
    const no = reckon(week).legs[0]!.why; if (no.includes("sea")) { h.legs.unshift({ kind: "wait", until: { at: 24 * week.day + 8 } }); continue; } if (no.includes("hands") || no.includes("down")) { h.legs = []; continue; }
    const raid = deedOf(s.leg)!; if (raid.kind === "raid" && isStormed(raid.battery)) for (const again of [0, 1]) { const n = raidNightFor(week, raid); out.push(JSON.stringify(storming(n, company, "Wednesday 30 November", { again }).book)); }
    sendIn(week, () => does(raid));
  }
  out.push(...(h.told ?? []), ...week.log.map((l) => l.words), ...weekReport(week));
  return { told: out.join("\n"), shown, after: { ...c, service: { ...c.service!, week } } };
}
/** His name, where it may still be said: that he is in France, or was theirs, or used to tell them of a thing; or that nothing is known of him. */
const MAY = [/M\. de Kergoat, who had the command of them, is in France/g, /the seat that was kept for M\. de Kergoat/g, /M\. de Kergoat (?:had them all in his list|used to tell them of it|would have told you|would have known)/g, /of M\. de Kergoat he had heard nothing/gi];
const present = (told: string) => MAY.reduce((t, m) => t.replace(m, ""), told).match(/.{0,90}Kergoat.{0,60}/g);

describe("the week", () => {
  it("nobody speaks of him as aboard, in any week of it, with raids or without, and he is in no picture", () => {
    // Seven weeks that differ in how many came, in whether she was seen, and in what the captain does with it (all fifty-four of them over six seeds, 2027-01-01: none had him in it).
    for (const [seed, b, o, by] of [[1, 179, {}, "dark"], [2, 143, {}, "day"], [3, 123, { seen: true }, "dark"], [4, 179, { seen: true }, "day"], [5, 143, {}, "never"], [6, 123, {}, "dark"], [7, 0, { refused: true }, "dark"]] as [number, number, Partial<ChannelNight>, "dark" | "day" | "never"][]) {
      const { told, shown } = weekTold(over(b, Math.min(b, 120), { ...o, ...LEFT }, seed), by); expect(present(told), `${seed} ${b} ${JSON.stringify(o)} ${by}`).toBeNull(); expect(told).not.toMatch(/undefined|\bthe doctor's (?:men|people)|\. the doctor/); expect(shown.join(" ")).not.toMatch(/kergoat/);
    }
  });
  it("the doctor sits at the council, in the seat that he had, and says so little as he knows; the soldiers go by their own name", () => {
    const { told, shown } = weekTold(over(179, 120, LEFT, 3), "dark"); expect(shown).toContain("breakfast-doctor-plain"); expect(told).toMatch(/The doctor has the seat that was kept for M\. de Kergoat/); expect(told).toMatch(/says the doctor/); expect(told).toMatch(/the Bretons/);
  });
  it("the doctor's name begins a line with a capital, where a man's own name has one: his notes, and his plan on the chart", () => {
    const week = structuredClone(over(179, 120, LEFT, 7).service!.week!); week.council = { notes: [{ id: "a", at: "frehel", of: "for", by: "the doctor", words: "Would go in.", day: 1 }] } as never;
    expect(notesOf(week).places.frehel!.flatMap((g) => g.said).map((s) => s.by)).toEqual(["The doctor"]); expect(PLAN_OF("the doctor")).toBe("The doctor's plan"); expect(PLAN_OF("Mr Ashby")).toBe("Mr Ashby's plan");
  });
  it("with him aboard he is in it as he was", () => { const { told, shown } = weekTold(over(179, 120, {}, 3), "dark"); expect(shown).toContain("breakfast-kergoat-plain"); expect(shown).not.toContain("breakfast-doctor-plain"); expect(told).toMatch(/M\. de Kergoat/); expect(told).not.toMatch(/says the doctor|The doctor has the seat/); });
});

describe("the end of it at Gorey", () => {
  const close = (o: Partial<ChannelNight>, week: (w: NonNullable<NonNullable<Career["service"]>["week"]>) => void = () => {}, [b, h]: readonly [number, number] = [143, 120]) => {
    const c = applyEffects(over(b, h, { ...o }), PASSENGERS.map((x) => ({ meet: x })), "jersey"); week(c.service!.week!); const done = pickupEnded(c, "taken-off");
    return JSON.stringify([serviceClose(done), carrowLetter(done), carrowAnswer(done)]).replaceAll('","', " ");
  };
  const HAPPENED: ((w: NonNullable<NonNullable<Career["service"]>["week"]>) => void)[] = [() => {}, (w) => { Object.assign(w.royalists!, { fit: 0, dead: 23 }); }, (w) => { Object.assign(w.royalists!, { fit: 12, dead: 6, wounded: 5 }); w.killed = 2; }, (w) => { Object.assign(w.royalists!, { fit: 20, missing: 3 }); }];
  it("nobody has him come home; the men have their doctor, and the abbé writes his name with the others who were left", () => {
    for (const week of HAPPENED) { const t = close(LEFT, week); expect(t).not.toMatch(/M\. de Kergoat's (?:men|people)|M\. de Kergoat goes|Kergoat tells me|Kergoat is the only one|undefined/); expect(t).toMatch(/with M\. de Kergoat's name at the head of it/); expect(t).toMatch(/[Tt]he doctor goes/); expect(t).toMatch(/heard nothing of Kergoat/); }
    const r = close({ ...LEFT, refused: true }, undefined, [0, 0]); expect(r).not.toMatch(/the doctor goes|heard nothing of Kergoat|Kergoat tells me/i);
  });
  it("with him aboard it is as it was", () => { for (const week of HAPPENED) { const t = close({}, week); expect(t).toMatch(/M\. de Kergoat goes/); expect(t).not.toMatch(/at the head of it|heard nothing of Kergoat|the doctor goes/i); } });
});

describe("Erquy's raid, played", () => {
  const LOST = { leader: "first-lieutenant", done: true, destroyed: true, work: "destroy", name: "the battery at Erquy", own: { killed: 0, wounded: 1, taken: 0 }, royalists: { killed: 1, wounded: 2, taken: 1 }, lost: 5 };
  it("they go under our own officer, and nobody says that he is with them", () => {
    const o = raidOptionsFor(over(179, 120, LEFT)); expect(o).toMatchObject({ royalists: 59, unled: true }); expect(raidOptionsFor(over(179, 120))).not.toHaveProperty("unled");
    const w = raidLevel(1, o); expect(w.levelOrders!.lines.join(" ")).toMatch(/royalist soldiers are aboard, with nobody of their own to command them,/); expect(royalistsAnswer(w)).toMatch(/^Fifty-nine, sir, with nobody of their own to command them, and fit to go\./);
    for (const led of [undefined, "killed", "taken"]) for (const taken of [0, 1]) { const t = raidReportWords({ ...LOST, unled: true, ...(led ? { led } : {}), royalists: { ...LOST.royalists, taken } }); expect(t).not.toMatch(/Kergoat|undefined/); expect(raidReportWords({ ...LOST, ...(led ? { led } : {}), royalists: { ...LOST.royalists, taken } })).toMatch(/M\. de Kergoat/); }
  });
});
