/**
 * Mission 2's opening scenes (tickets.md, T84; a-particular-service.md, "The interlude before it", 4 to 7): Jersey,
 * the passengers, and the council on the pilot and the night, each choice written to the career's `service` for the
 * mission's phases to read; the hour the boat goes in read by the landing level through `serviceHour` (T170).
 */
import { describe, expect, it } from "vitest";
import { acquaintance, migrateCareer, newCareer, serviceHour, type Career } from "../../src/exercise/career.ts";
import { MISSIONS } from "../../src/exercise/missions.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { beginIn, careerAfter, frameOf, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import type { Outcome } from "../../src/exercise/missions.ts";

/** A career past the first command with this outcome. */
function after(outcome: Outcome): Career {
  const c = newCareer("Thomas Hale");
  c.missions["first-command"] = { attempts: 1, honest: true, outcome };
  c.path = MISSIONS["first-command"].route(outcome).next;
  return c;
}
/** The scene's book played as the career comes to it, by what each thing said does (the first that is offered, where none of these is), and written to the career; and all that was told. */
function playBook(c: Career, id: "castle" | "passengers" | "council", acts: string[]): { c: Career; told: string } {
  let p = beginIn(BOOKS[id]!, c), told = "";
  for (let i = 0; i < 40; i++) {
    const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words), ...f.says.map((s) => s.words)].join(" ") + " ";
    if (f.end) return { c: careerAfter(p, c), told };
    const says = sayingsOf(p), want = acts.find((a) => says.some((s) => s.act === a)), n = says.findIndex((s) => s.act === want);
    acts = acts.filter((a) => a !== want); p = say(p, n < 0 ? 1 : n + 1);
  }
  throw new Error("it does not end");
}
const regardOf = (c: Career, id: string) => acquaintance(c, id)!.regard;

describe("mission 2's opening scenes (T84, T219)", () => {
  it("follow the yard: Jersey, the passengers and the council, then the mission", () => {
    const path = after("gazetted").path;
    expect(path.slice(path.indexOf("dockyard"))).toEqual(["dockyard", "jersey", "passengers", "council", "a-particular-service"]);
  });

  it("at Jersey, d'Auvergne gives the cove, the signals, the nights, the cargo, and no Gazette; and no names", () => {
    const { told } = playBook(after("gazetted"), "castle", ["done", "takesLate"]);
    for (const x of [/Erquy/, /three flashes/, /one light/, /by the evening of the twenty-eighth/, /for three nights/, /on that signal and no other/, /sixth of next month, a day before the half moon/, /three nights more/, /gold/, /did away with it in the spring/, /Gazette/, /I give you no names/]) expect(told).toMatch(x);
    expect(told).not.toMatch(/Kerhallec|Corlay|Le Moal/);
  });

  it("their friends are on the beach from dusk on each of the three nights, till nine if they are not answered, and no word can be sent to them (the user, 2026-12-25)", () => {
    const all = (["castle", "council"] as const).map((b) => playBook(after("gazetted"), b, []).told).join(" ");
    expect(all).toMatch(/there at dusk\. If they have had no light from you by nine o'clock they will go home, and come down again the next night/); expect(all).toMatch(/nobody can alter it now/); expect(all).not.toMatch(/[Ww]ord goes over/);
  });

  it("how the first command went colours how he is received", () => {
    const met = (o: Outcome) => playBook(after(o), "castle", ["done", "takesLate"]);
    expect(regardOf(met("gazetted").c, "dauvergne")).toBe(0); expect(regardOf(met("driven-off").c, "dauvergne")).toBe(-1); expect(regardOf(met("prize-hunter").c, "dauvergne")).toBe(-2);
    expect(met("prize-hunter").told).toMatch(/a nose for prizes/); expect(met("lost").told).toMatch(/a prisoner in France/);
  });

  it("asked for a pilot he thinks the better of the captain, and the worse if he has to offer one (the user, 2026-12-25)", () => {
    const from = after("gazetted"), asked = playBook(from, "castle", ["asksPilot", "takes", "done"]).c, late = playBook(from, "castle", ["done", "takesLate"]).c, never = playBook(from, "castle", ["done", "declinesLate"]).c, changed = playBook(from, "castle", ["asksPilot", "declines", "done"]).c;
    expect([asked, changed, late, never].map((c) => regardOf(c, "dauvergne"))).toEqual([2, 1, 0, -1]);
    expect([asked, changed, late, never].map((c) => c.service!.pilot)).toEqual(["smuggler", "master", "smuggler", "master"]);
  });

  it("the passengers are seen before they are known: nothing is told at the gangway but what can be seen (the user, 2026-12-25)", () => {
    const f = frameOf(beginIn(BOOKS.passengers!, after("gazetted"))), told = f.lines.map((l) => l.words).join(" ");
    expect(told).not.toMatch(/Kerhallec|Armand|Le Moal|Corlay|count\b|chevalier|abb[eé]|priest|lieutenant in|1791|twice/i);
  });

  it("the passengers met; where they berth, the nephew's wish and what the gunroom is told are written to the career", () => {
    const from = after("gazetted"), { c } = playBook(from, "passengers", ["tier", "goodnight", "promises", "tellsNone"]);
    expect(c.ashore.map((p) => p.id)).toEqual(expect.arrayContaining(["kerhallec", "armand", "le-moal", "corlay"]));
    expect(c.service).toEqual({ berth: "cable-tier", nephew: "promised", told: "none" });
    expect(regardOf(c, "kerhallec")).toBe(-2);
  });

  it("who they are they tell him themselves, if he asks", () => {
    const from = after("gazetted"), quiet = playBook(from, "passengers", ["cabin", "goodnight"]).told, asked = playBook(from, "passengers", ["cabin", "asksCount", "asksArmand", "asksAbbe", "asksCorlay", "goodnight"]).told;
    for (const x of [/five hundred people who would know me/, /regiment of Penthièvre/, /desired me to take an oath/, /I have been over twice/]) { expect(asked).toMatch(x); expect(quiet).not.toMatch(x); }
  });

  it("the nephew asks to stay in the ship; referred to his uncle, he lands with the rest and nobody is offended", () => {
    const { c, told } = playBook(after("gazetted"), "passengers", ["cabin", "goodnight", "refers"]);
    expect(told).toMatch(/I would stay in this ship, and go in with your people when they land to fight/); expect(told).toMatch(/under the Articles of War/);
    expect(c.service!.nephew).toBe("referred"); expect(regardOf(c, "armand")).toBe(0); expect(regardOf(c, "kerhallec")).toBe(2);
  });

  it("at the council the hours of the tide are certain, and only the pilot knows how fast the water leaves the beach", () => {
    const at = (pilot: "smuggler" | "master") => playBook({ ...after("gazetted"), service: { pilot } }, "council", []).told;
    for (const p of ["smuggler", "master"] as const) { expect(at(p)).toMatch(/high water all along that coast at six o'clock, morning and evening, and low water at midnight/); expect(at(p)).toMatch(/dark before six/); }
    expect(at("smuggler")).toMatch(/a quarter of a mile of wet sand/); expect(at("smuggler")).not.toMatch(/What I cannot tell you/); expect(at("master")).toMatch(/What I cannot tell you is how fast the water leaves it/); expect(at("master")).not.toMatch(/Renouf/);
  });

  it("the hour the boat goes in is written for the landing (serviceHour), and Renouf is met if he is shipped", () => {
    const base = after("gazetted"), own = (pilot: "smuggler" | "master") => ({ ...base, service: { pilot } });
    expect(serviceHour(base)).toBe("flood"); expect(serviceHour(undefined)).toBe("flood");
    const night = playBook(own("smuggler"), "council", ["shares", "night"]).c, evening = playBook(own("master"), "council", ["trusts", "evening"]).c;
    expect(night.service).toEqual({ pilot: "smuggler", hour: "middle-watch" }); expect(serviceHour(night)).toBe("middle-watch"); expect(acquaintance(night, "renouf")).toBeTruthy();
    expect(evening.service).toEqual({ pilot: "master", hour: "flood" }); expect(serviceHour(evening)).toBe("flood"); expect(acquaintance(evening, "renouf")).toBeFalsy();
  });

  it("wherever they are berthed somebody is the better pleased and somebody the worse (T219)", () => {
    const with_ = (berth: string) => { const { c } = playBook(after("gazetted"), "passengers", [berth, "goodnight", "putsOff", "tellsSome"]); return ["kerhallec", "armand", "corlay"].map((id) => regardOf(c, id)); };
    expect(with_("cabin")).toEqual([1, 0, -1]); expect(with_("gunroom")).toEqual([0, 1, 0]); expect(with_("tier")).toEqual([-1, 0, 1]);
  });

  it("whatever he asks at supper, he goes to bed knowing whom they call the count, the chevalier and the abbé (a newcomer's play, 2026-12-30)", () => {
    const { told } = playBook(after("gazetted"), "passengers", ["cabin", "goodnight"]);
    expect(told).toMatch(/Monsieur le Comte/); expect(told).toMatch(/his nephew the chevalier/); expect(told).toMatch(/Monsieur l'Abbé/);
    // Berthed in the cable tier, they are not behind the captain's bulkhead.
    expect(playBook(after("gazetted"), "passengers", ["tier", "goodnight", "putsOff"]).told).not.toMatch(/bulkhead/);
  });

  it("a reproach of Sir Edmund's may be owned to or excused, and he thinks the better or the worse of the captain for it (T219)", () => {
    const as = (o: Outcome, act: string) => regardOf(playBook(after(o), "castle", [act, "asksPilot", "takes", "done"]).c, "dauvergne");
    expect([as("driven-off", "owns"), as("driven-off", "ready"), as("driven-off", "excuses")]).toEqual([2, 1, 0]);
    expect(sayingsOf(beginIn(BOOKS.castle!, after("gazetted"))).map((s) => s.act)).toEqual(["ready", "discreet"]);
  });

  it("what Mademoiselle Corlay says at supper may be passed on to the first lieutenant, and he acts on it before they sail (T219)", () => {
    const from = { ...after("gazetted"), service: { pilot: "master" as const } }, heard = playBook(from, "passengers", ["cabin", "asksCorlay", "goodnight", "refers", "passesOn"]).c, deaf = playBook(from, "passengers", ["cabin", "goodnight", "refers", "passesOn"]).c;
    expect(heard.service!.told).toBe("some"); expect(playBook(heard, "council", []).told).toMatch(/She held up her hand twice/); expect(playBook(deaf, "council", []).told).not.toMatch(/held up her hand/);
    expect(playBook(playBook(from, "passengers", ["cabin", "goodnight", "refers", "tellsNone"]).c, "council", []).told).toMatch(/for the second time, whether there is any boat/);
  });

  it("Renouf asks for his money beforehand; the captain who asked what he was paid is not taken in, and the others pay for it in money or his good opinion (T219)", () => {
    const from = after("gazetted"), knows = playBook(from, "castle", ["asksPilot", "asksFee", "takes", "done"]).c, not = playBook(from, "castle", ["asksPilot", "takes", "done"]).c;
    const end = (c: Career, act: string) => { const x = playBook(c, "council", ["shares", act, "evening"]).c; return { regard: regardOf(x, "renouf"), spent: from.money.private + from.money.paid - from.money.debt - (x.money.private + x.money.paid - x.money.debt), owes: x.ledger.some((e) => e.who === "renouf") }; };
    expect(end(knows, "kings")).toEqual({ regard: 1, spent: 0, owes: false }); expect(end(not, "kings")).toEqual({ regard: -1, spent: 0, owes: false });
    expect(end(not, "pays")).toEqual({ regard: 1, spent: 21, owes: false }); expect(end(not, "owes")).toEqual({ regard: 0, spent: 0, owes: true });
    expect(playBook({ ...from, service: { pilot: "master" } }, "council", []).told).not.toMatch(/twenty guineas/);
  });

  it("of the tide's stream along that shore, which is in no book, only the pilot can tell him (T224)", () => {
    const at = (pilot: "smuggler" | "master") => playBook({ ...after("gazetted"), service: { pilot } }, "council", []).told;
    expect(at("smuggler")).toMatch(/to the eastward until seven or so and to the westward after/); expect(at("master")).not.toMatch(/eastward/);
  });

  it("the hour is the master's or the pilot's, and cannot please both (T219)", () => {
    const from = { ...after("gazetted"), service: { pilot: "smuggler" as const } }, of = (act: string) => { const { c } = playBook(from, "council", ["shares", "owes", act]); return [c.people.find((p) => p.role === "master")!.regard - from.people.find((p) => p.role === "master")!.regard, regardOf(c, "renouf")]; };
    expect(of("evening")).toEqual([1, 0]); expect(of("night")).toEqual([-1, 1]);
  });

  it("a career that was at Jersey before a pilot could be asked for is offered one at the council", () => {
    const { c, told } = playBook(after("gazetted"), "council", ["ships"]);
    expect(told).toMatch(/He is yours for the voyage, if you want him/); expect(c.service!.pilot).toBe("smuggler"); expect(told).toMatch(/a quarter of a mile of wet sand/);
  });

  it("a career saved waiting at mission 2, before these scenes, is given them", () => {
    const c = after("gazetted");
    c.path = ["a-particular-service"];
    const back = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(back.path).toEqual(["jersey", "passengers", "council", "a-particular-service"]);
    const done = migrateCareer(JSON.parse(JSON.stringify({ ...c, service: { night: "dark" } })));
    expect(done.path).toEqual(["a-particular-service"]);
  });
});
