/** The notes of the council on the chart of the bay, in the terminal and for its page, and in the career's save (docs/design/the-council.md, "The notes"; T309). */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { councilHeard } from "../../src/cli/council-flow.ts";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { openWeek, weekLine, weekOpen, type WeekFlow } from "../../src/cli/week-flow.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { frameOf } from "../../src/exercise/lightbox.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { createWeek } from "../../src/exercise/week.ts";

const text = (ls: string[]) => ls.join(" ").replace(/\s+/g, " "), by = { hours: true, royalists: royalistsOf(60) };
const ask = (f: WeekFlow, ...res: RegExp[]): void => { for (const re of res) { const i = frameOf(f.sitting!.play).says.findIndex((s) => re.test(s.words)); expect(i, String(re)).toBeGreaterThanOrEqual(0); weekLine(f, String(i + 1)); } };
const asked = (o: object = by): WeekFlow => { const { flow } = openWeek(3, o); weekLine(flow, "council"); ask(flow, /What of Bréhat/, /What would you have me do/, /That will do/); return flow; };

describe("the notes of the council, at the chart", () => {
  for (const [how, o] of [["by hours", by], ["by three choices", {}]] as const) it(`are read with a place, and by themselves at a word, in a week ${how}`, () => {
    const f = asked(o), there = text(weekLine(f, "brehat").lines); expect(there).toMatch(/WHAT THEY TOLD YOU OF IT.*The landing and the hours.*Mr Penhallow: .*Rocks for a league round it/); weekLine(f, "chart");
    const all = text(weekLine(f, "notes").lines); expect(all).toMatch(/YOUR NOTES.*wanted at the cove on the night of.*Mr Ashby: The orders are to spend the week making a noise.*BRÉHAT.*Rocks for a league/); expect(all).not.toMatch(/SAINT-BRIEUC|ERQUY/);
    for (const line of ["notes brehat", "notes on Bréhat", "notes 1"]) { const one = text(weekLine(f, line).lines); expect(one, line).toMatch(/BRÉHAT.*Rocks for a league/); expect(one, line).not.toMatch(/The orders are to/); }
    expect(text(weekLine(f, "notes erquy").lines)).toMatch(/nothing of Erquy/); expect(text(weekLine(f, "notes of Paris").lines)).toMatch(/no place/i);
  });
  it("are marked at the places that have them, and the word for them is in the line of what may be typed", () => {
    const fresh = openWeek(3, by), before = text(weekLine(fresh.flow, "chart").lines); expect(before).not.toMatch(/\(Notes\.\)/); expect(before).not.toMatch(/notes reads/);
    const f = asked(), chart = text(weekLine(f, "chart").lines); expect(chart).toMatch(/1\. Bréhat.*?\(Notes\.\)/); expect(chart).not.toMatch(/3\. Saint-Brieuc[^4]*\(Notes\.\)/); expect(chart).toMatch(/notes reads what the officers said/);
  });
  it("before any council are but the night that she is wanted", () => { const { flow } = openWeek(3, by), r = text(weekLine(flow, "notes").lines); expect(r).toMatch(/wanted at the cove on the night of/); expect(r).toMatch(/officers have told you nothing yet/); });
  it("may be read while they sit, so far as they have spoken, and it is not taken for something said to them", async () => {
    const { flow } = openWeek(3, by); flow.own = true; weekLine(flow, "council"); ask(flow, /What of Bréhat/); const said = flow.sitting!.said.length;
    expect(text(weekLine(flow, "notes").lines)).toMatch(/BRÉHAT.*Rocks for a league.*Choose 1 to/); expect(flow.sitting!.said.length).toBe(said); expect(flow.week.council).toBeUndefined();
    ask(flow, /What would you have me do/); expect(await councilHeard(flow, "notes", () => { throw new Error("nobody is to be asked"); })).toBeUndefined();
  });
  it("are kept as far as it had gone when he breaks the council off, which still does not count as held, and settles nothing", () => {
    for (const o of [by, {}]) {
      const { flow } = openWeek(3, o); weekLine(flow, "council"); ask(flow, /What of Bréhat/); weekLine(flow, "leave"); const { week } = flow;
      expect(week.council!.held).toBe(0); expect(week.council!.said).toEqual({}); expect(week.plan).toBeUndefined(); expect(week.put).toBeUndefined();
      const all = text(weekLine(flow, "notes").lines); expect(all).toMatch(/The orders are to spend the week making a noise.*Rocks for a league/); expect(all).not.toMatch(/Would /);
      // Called again the same morning, they begin as if they had not sat; and what is heard then goes with the rest.
      expect(text(weekLine(flow, "council").lines)).toMatch(/made for two/); ask(flow, /What of Fréhel/, /That will do/); expect(week.council!.held).toBe(1);
      const now = text(weekLine(flow, "notes").lines); expect(now).toMatch(/Rocks for a league/); expect(now).toMatch(/deep water to the foot of it/); expect(new Set(week.council!.notes!.map((n) => n.id)).size).toBe(week.council!.notes!.length);
    }
  });
  it("and the jetty that was spoken of before he broke it off is on the chart", () => {
    const { flow } = openWeek(3, by); weekLine(flow, "council"); weekLine(flow, "leave"); expect(flow.week.jetty).toMatchObject({ by: "royalist", day: 1 }); expect(text(weekLine(flow, "saint-quay").lines)).toContain("Le Portrieux");
  });
  it("are sent to the chart's page: those of each place, and those of none", () => {
    const now = weekOpen(asked())!; expect(JSON.stringify(now.notes.places.brehat)).toContain("Rocks for a league"); expect(now.notes.places.erquy).toBeUndefined(); expect(now.notes.cove).toMatch(/^She is wanted at the cove on the night of/); expect(now.notes.general.length).toBeGreaterThan(0);
    expect(weekOpen(openWeek(3, by).flow)!.notes.general).toEqual([]); expect(JSON.parse(JSON.stringify(now))).toEqual(now); expect(weekOpen(asked({}))!.notes.places.brehat).toBeTruthy();
  });
});

describe("in the career's save", () => {
  it("are kept, and read again with it; and a save from before there were any has them worked out", () => {
    const s = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-notes-"))); s.save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "week", week: createWeek(3, 28, by), landed: "landed", pilot: "smuggler" } } as Career);
    const open = (): { flow: ReturnType<typeof openCareer>["flow"]; week: WeekFlow } => { const { flow } = openCareer(s); if (flow.stage.kind !== "week") throw new Error(flow.stage.kind); return { flow, week: flow.stage.flow }; }, now = open();
    flowLine(now.flow, "council"); for (const re of [/What of Bréhat/, /That will do/]) flowLine(now.flow, String(frameOf(now.week.sitting!.play).says.findIndex((y) => re.test(y.words)) + 1));
    const again = (): string => text(flowLine(open().flow, "notes brehat").lines), first = again(); expect(first).toMatch(/Rocks for a league/);
    const off = careerStore("moss", mkdtempSync(join(tmpdir(), "ayp-notes-"))), c = { ...s.load()! }; c.service = { ...c.service!, week: createWeek(3, 28, by) }; off.save(c); const g = openCareer(off).flow; flowLine(g, "council"); flowLine(g, "1"); flowLine(g, "leave"); expect(text(flowLine(openCareer(off).flow, "notes brehat").lines), "broken off").toMatch(/Rocks for a league/);
    // And one saved after a look at a landing, when a look told him nothing (T311): it is told again as the career is opened.
    { const w = createWeek(3, 28, by); w.station = "brehat"; w.hours!.at = 31.5; const words = "First lieutenant: We lay well out off Bréhat."; w.hours!.told = [words]; w.log = [{ day: 1, at: 31, until: 31.5, choice: { kind: "beach", district: "brehat", from: "far" }, how: "reported", outcome: "looked", words }]; const seen = careerStore("pole", mkdtempSync(join(tmpdir(), "ayp-notes-"))), c = { ...s.load()! }; c.service = { ...c.service!, week: w }; seen.save(c);
      const { flow: g, lines } = openCareer(seen); expect(text(lines)).toMatch(/ten minutes' scramble to the guns/); expect(text(flowLine(g, "brehat").lines)).toMatch(/Seen from well out Master: There's a ledge/); }
    const kept = s.load()!; expect(kept.service!.week!.council!.notes!.length).toBeGreaterThan(0); delete kept.service!.week!.council!.notes; s.save(kept); expect(again()).toBe(first);
  });
  it("that holds the hours of a plan from before she moved opens with everything else, and they are written in it no more (T313)", () => {
    const s = careerStore("finch", mkdtempSync(join(tmpdir(), "ayp-notes-"))), w = asked().week; w.hours!.at = 14; w.station = "saint-quay"; expect(w.council!.notes!.some((n) => n.id.startsWith("hours-of-"))).toBe(true); expect(w.put).toBeTruthy();
    s.save({ ...newCareer("Thomas Finch"), path: ["a-particular-service"], service: { part: "week", week: w, landed: "landed", pilot: "smuggler" } } as Career);
    for (const old of ["with them", "with no notes at all"]) {
      if (old !== "with them") { const c = s.load()!; c.service!.week = structuredClone(w); delete c.service!.week!.council!.notes; s.save(c); }
      const { flow } = openCareer(s), all = text(flowLine(flow, "notes").lines); expect(all, old).toMatch(/Rocks for a league/); expect(all, old).toMatch(/Would /); expect(all, old).not.toMatch(/By his plan/);
      if (flow.stage.kind !== "week") throw new Error(flow.stage.kind); expect(flow.stage.flow.week.council!.notes!.filter((n) => n.only === "hour"), old).toEqual([]); expect(flow.stage.flow.week.put, old).toBeUndefined();
    }
  });
});
