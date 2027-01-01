/** The week by hours at the terminal (docs/design/the-weeks-plan-as-built.md; T290, WP3): the plan laid off in words, altered, and carried out; and the same for the chart's page. */
import { describe, expect, it } from "vitest";
import { openWeek, weekLine, weekLines, weekOpen, type WeekFlow } from "../../src/cli/week-flow.ts";
import { PLAN_OF } from "../../src/cli/plan-flow.ts";
import { readPlan } from "../../src/cli/plan-said.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { lay } from "../../src/exercise/week-legs.ts";
import { frameOf } from "../../src/exercise/lightbox.ts";
import type { Jetty } from "../../src/exercise/week-jetty.ts";
import { endOf, type Leg } from "../../src/exercise/week-hours.ts";

const WSW = { from: 247, force: 4 };
/** Seed 3 with a hundred and twenty soldiers, and the wind held where the user had it on his first morning. */
function open(seed = 3): { flow: WeekFlow; lines: string[] } { const r = openWeek(seed, { hours: true, royalists: royalistsOf(120) }); r.flow.week.weather = r.flow.week.weather.map(() => ({ ...WSW })); return r; }
const text = (l: string[]) => l.join(" ").replace(/\s+/g, " ");
const say = (flow: WeekFlow, line: string) => text(weekLine(flow, line).lines);
const kinds = (flow: WeekFlow) => flow.week.hours!.legs.map((l) => l.kind);

describe("what is typed at the plan", () => {
  const { flow } = open(); lay(flow.week, { kind: "sail", to: "saint-quay" }); // there late in the evening
  const read = (s: string) => readPlan(flow.week, weekChart(flow.week), s), legs = (s: string): Leg[] => { const o = read(s); return o?.do === "lay" ? o.legs : []; };
  it.each<[string, Leg[]]>([
    ["land for 4 hours", [{ kind: "land", district: "saint-quay", battery: "saint-quay", allow: 4 }]],
    ["land at Bréhat for three hours and a half", [{ kind: "land", district: "brehat", battery: "brehat", allow: 3.5 }]],
    ["raid Bréhat after dark", [{ kind: "sail", to: "brehat" }, { kind: "wait", until: "dark" }, { kind: "land", district: "brehat", battery: "brehat" }]],
    ["wait till the light goes", [{ kind: "wait", until: "dusk" }]], ["wait until first light", [{ kind: "wait", until: "light" }]], ["wait for the moon to set", [{ kind: "wait", until: "moon" }]], ["stand off till the tide serves", [{ kind: "wait", until: "tide" }]],
    ["look at the beach at Erquy from close in", [{ kind: "look", district: "erquy", from: "near" }]], ["look at the landing", [{ kind: "look", district: "saint-quay", from: "far" }]],
    ["look into Binic", [{ kind: "harbour", district: "saint-quay", harbour: "binic" }]], ["show her off Fréhel", [{ kind: "show", district: "frehel" }]], ["back to the cove", [{ kind: "home" }]], ["lie in the offing", [{ kind: "sail", to: "offing" }]],
  ])("%s", (s, want) => expect(legs(s)).toEqual(want));
  it("show her, with no place named, is off the place where the plan has her; and in the offing he is asked where", () => {
    expect(legs("show her")).toEqual([{ kind: "show", district: "saint-quay" }]); expect(legs("show ourselves")).toEqual([{ kind: "show", district: "saint-quay" }]);
    const out = open().flow; expect(readPlan(out.week, weekChart(out.week), "show her")).toEqual({ do: "told", words: "(Show her off which place?)" });
  });
  it.each(["use the jetty at Le Portrieux", "land the party at the jetty", "land the marines at the jetty", "go in by the jetty"])("%s: a landing at Saint-Quay, laid off once, and he is told where the jetty comes into it", (s) => {
    const { flow } = open(), { week } = flow; week.weather = week.weather.map(() => ({ from: 180, force: 3 }));
    const jetty: Jetty = week.jetty = { by: "royalist" } as Jetty; expect(say(flow, s)).toMatch(/Nobody has spoken to the man who keeps it/); expect(kinds(flow)).toEqual([]);
    jetty.paid = { at: 0, louis: 25 }; week.hours!.at = 40; week.day = 2; say(flow, s); expect(kinds(flow)).toEqual(["sail", "land"]);
    expect(say(flow, s)).toMatch(/The landing at Saint-Quay is laid off already.*Whether it is to be at the jetty is settled with your officers when the boats are alongside/); expect(kinds(flow)).toEqual(["sail", "land"]);
  });
  it("an hour is the next one of that name after the plan's end", () => {
    expect(legs("wait till half past nine at night")).toEqual([{ kind: "wait", until: { at: 21.5 } }]); expect(legs("wait till 4 am")).toEqual([{ kind: "wait", until: { at: 28 } }]); expect(legs("land at midnight")[0]).toEqual({ kind: "wait", until: { at: 24 } });
    expect(legs("wait till noon on Friday")).toEqual([{ kind: "wait", until: { at: 60 } }]); expect(legs("sail to Bréhat by 3 pm")).toEqual([{ kind: "sail", to: "brehat", by: 39 }]);
  });
  it("legs are rubbed out and altered by their numbers", () => {
    expect(read("rub out")).toEqual({ do: "rub", n: "last" }); expect(read("rub out leg 2")).toEqual({ do: "rub", n: 2 }); expect(read("rub it all out")).toEqual({ do: "rub", n: "all" });
    expect(read("allow 3½ hours")).toEqual({ do: "allow", hours: 3.5 }); expect(read("allow 5 hours for 4")).toEqual({ do: "allow", hours: 5, n: 4 }); expect(read("wait till dark before 1")).toMatchObject({ before: 1 });
  });
});

describe("the week by hours, played", () => {
  it("goes upwind, stands off till the dark, looks at the landing by daylight, waits, lands, and goes home", () => {
    const { flow, lines } = open(); expect(text(lines)).toContain("Will you lay off on the chart what we're to do first?"); expect(text(lines)).not.toMatch(/three things|three choices/);
    expect(say(flow, "sail to saint-quay")).toMatch(/1\. Sail to Saint-Quay\. About [\w -]+ hours, beating to windward\. There at .* in the (dark|half light)/);
    say(flow, "wait till daylight"); say(flow, "look at the landing"); say(flow, "wait till dark"); expect(say(flow, "land for 4 hours")).toMatch(/5\. Land the party against the battery at Saint-Quay\..*Four hours for it/);
    expect(kinds(flow)).toEqual(["sail", "wait", "look", "wait", "land"]);
    let said = say(flow, "go"); expect(said).toMatch(/We lay well out off Saint-Quay/); expect(kinds(flow)).toEqual(["wait", "land"]);
    said = say(flow, "go"); expect(said).toMatch(/Will you settle with us how it's to be done\?/); expect(flow.week.hours!.at % 24).toBeGreaterThan(17);
    // Settled, in the cabin: no hour is asked, for it is laid off already.
    said = say(flow, "1"); expect(said).toContain("THE BATTERY AT SAINT-QUAY"); expect(said).not.toContain("three in the afternoon"); said = say(flow, "1"); expect(said).toMatch(/1\. .* in the (afternoon|evening), then, (half )?an hour from now\./); expect(said).not.toContain("At midnight.");
    for (let i = 0; i < 20 && flow.boats; i++) said = say(flow, "1");
    expect(flow.week.log.at(-1)).toMatchObject({ choice: { kind: "raid", battery: "saint-quay" }, raid: { settled: true } }); expect(kinds(flow)).toEqual([]);
    say(flow, "home"); const end = weekLine(flow, "go"); expect(text(end.lines)).toContain("THE WEEK'S END"); expect(end.then).toEqual({ menu: true }); expect(flow.week.hours!.at).toBe(endOf(flow.week));
  });
  it("is warned of a landing by daylight when it is laid off, and once more before the boats go, and may stand off till dark", () => {
    const { flow } = open(); flow.week.station = "saint-quay"; flow.week.hours!.at = 10;
    expect(say(flow, "land")).toContain("At that hour it is broad day, Captain."); const said = say(flow, "go"); expect(said).toContain("We shall be cut to pieces if we land now."); expect(said).toMatch(/1\. Stand off until it is dark\. 2\. Go in all the same\./);
    expect(say(flow, "1")).toContain("Will you settle with us"); expect(say(flow, "back")).toContain("THE PLAN"); expect(kinds(flow)).toEqual(["land"]); expect(flow.week.log).toEqual([]);
  });
  it("goes in by daylight at his word, and is told what came of it", () => {
    const { flow } = open(); flow.week.station = "saint-quay"; flow.week.hours!.at = 10; say(flow, "land"); say(flow, "go"); expect(say(flow, "2")).toContain("by daylight"); expect(flow.week.log[0]!.choice.kind).toBe("raid");
  });
  it("sends nobody in too much sea, and says why", () => {
    const { flow } = open(); flow.week.station = "saint-quay"; flow.week.hours!.at = 20; flow.week.weather = flow.week.weather.map(() => ({ from: 247, force: 6 })); say(flow, "land"); expect(say(flow, "go")).toContain("No boat can land on this coast in today's wind"); expect(flow.week.log).toEqual([]); expect(kinds(flow)).toEqual(["land"]);
  });
  it("puts a council's plan on the chart in legs", () => {
    const { flow } = open(); say(flow, "council"); for (let i = 0; i < 40 && flow.sitting; i++) say(flow, "1");
    if (flow.week.plan) expect(kinds(flow).length).toBeGreaterThan(0);
  });
  it("has the officers' plans pencilled in one after another, to be looked at with their hours, and settled only when it is carried out", () => {
    const { flow } = open(); say(flow, "council"); say(flow, "What would you have me do?"); const out = say(flow, "Pencil them on the chart for me, and I'll look at them there."); expect(flow.sitting).toBeUndefined(); expect(flow.week.plan).toBeUndefined(); expect(kinds(flow)).toEqual([]);
    const their = weekOpen(flow)!.hours!.theirs!; expect(their.length).toBeGreaterThan(1); for (const t of their) expect(t.words).toMatch(/ over at the end\.$/); expect(out).toContain(their[0]!.line); expect(weekOpen(flow)!.says).toContain(their[1]!.line);
    const seen = their.map((t) => { say(flow, t.line); const h = weekOpen(flow)!.hours!; expect(h.theirs!.filter((y) => y.on).map((y) => y.line)).toEqual([t.line]); expect(h.legs.length).toBeGreaterThan(0); expect(h.legs.some((l) => l.why.some((w) => w.wrong))).toBe(false); expect(h.strip.blocks.length).toBe(h.legs.length); return JSON.stringify(h.legs); }); expect(new Set(seen).size).toBe(seen.length); expect(flow.week.plan).toBeUndefined();
    say(flow, "go"); expect(PLAN_OF(flow.week.plan!.name)).toBe(their.at(-1)!.line); expect(flow.week.counsel).toHaveLength(1); expect(weekOpen(flow)?.hours?.theirs).toBeUndefined();
  });
  it("keeps what he had laid off himself, beside theirs, and leaves it as it is if he lets it stand", () => {
    const { flow } = open(); say(flow, "sail to saint-quay"); say(flow, "wait till dark"); say(flow, "land"); const mine = structuredClone(flow.week.hours!.legs); say(flow, "council"); expect(say(flow, "I have laid something off already. What do you say to it?")).toMatch(/says (Mr|M\.) /); say(flow, "I have heard you, and it stands as I have it.");
    expect(flow.week.hours!.legs).toEqual(mine); expect(flow.week.plan!.by).toBe("captain");
    const b = open().flow; b.week.hours!.legs = structuredClone(mine); say(b, "council"); say(b, "What would you have me do?"); say(b, "Pencil them on the chart for me, and I'll look at them there."); expect(b.week.hours!.legs).toEqual(mine);
    say(b, weekOpen(b)!.hours!.theirs![0]!.line); expect(b.week.hours!.legs).not.toEqual(mine); say(b, "My own plan"); expect(b.week.hours!.legs).toEqual(mine); say(b, "go"); expect(b.week.plan).toBeUndefined();
  });
  it("says of a plan of theirs that begins with a day out of sight that it does", () => {
    const { flow } = open(); flow.week.put = { at: flow.week.hours!.at, plans: [{ plan: { by: "surgeon", name: "Mr Rennie", role: "surgeon", aims: [{ kind: "offing" }, { kind: "raid", district: "saint-quay", battery: "saint-quay" }], day: 1 } }] };
    expect(weekOpen(flow)!.hours!.theirs![0]!.words).toMatch(/^Mr Rennie's plan: lie in the offing, out of sight, then go in against the battery at Saint-Quay\. /);
  });
  it("calls them once in the forenoon, when it is light, and at no other hour", () => {
    const { flow } = open(); expect(weekOpen(flow)!.council).toBeDefined(); say(flow, "council"); say(flow, "leave"); expect(weekOpen(flow)!.council).toBeDefined();
    say(flow, "council"); say(flow, "That will do, gentlemen. I am obliged to you."); expect(flow.sitting).toBeUndefined(); expect(weekOpen(flow)!.council).toBeUndefined();
    for (const [at, may] of [[14, false], [22, false], [29, false], [31.6, true], [33, true]] as const) { flow.week.hours!.at = at; flow.week.day = at < 32 ? 1 : 2; expect(!!weekOpen(flow)!.council, String(at)).toBe(may); } expect((flow.week.hours!.at = 22, say(flow, "council"))).toContain("before noon");
  });
  it("is taken up again as it was left, with what was told last", () => {
    const { flow } = open(); say(flow, "look at the landing at saint-quay"); say(flow, "wait till daylight before 2"); say(flow, "go"); const kept = JSON.parse(JSON.stringify(flow.week)), again = text(weekLines({ week: kept }));
    expect(again).toContain("We lay well out off Saint-Quay"); expect(kept).toEqual(JSON.parse(JSON.stringify(flow.week)));
  });
});

describe("the plan for the chart's page", () => {
  it("has the legs, the strip, the line and what may be laid off, each taken as it is sent back", () => {
    const { flow } = open(); let at = weekOpen(flow)!; expect(at.hours!.hint).toMatch(/^Master: Where are we to go first/); expect(at.hours!.strip.to).toBe(endOf(flow.week));
    for (const o of ["Sail to Saint-Quay.", "Stand off and wait until daylight.", "Look at the landing at Saint-Quay, from well out.", "Stand off and wait until it is dark."]) { at = weekOpen(flow)!; const all = [...at.hours!.anywhere, ...Object.values(at.hours!.places).flatMap((p) => p.offers)]; expect(all).toContain(o); weekLine(flow, o); }
    at = weekOpen(flow)!; expect(at.hours!.legs.length).toBe(4); expect(at.hours!.strip.blocks.map((b) => b.work)).toEqual(["sail", "wait", "seen", "wait"]); expect(at.hours!.line.to.length).toBe(1); expect(at.hours!.strip.nights.length).toBeGreaterThan(5);
    // The hours altered half an hour at a time, and what is wrong with a leg put right, each by a line of its own.
    const till = at.hours!.legs[3]!.till!, was = at.hours!.strip.blocks[3]!.to; weekLine(flow, till.more); expect(weekOpen(flow)!.hours!.strip.blocks[3]!.to).toBeGreaterThan(was + 0.2); expect(weekOpen(flow)!.hours!.strip.blocks[3]!.to).toBeLessThan(was + 0.8);
    weekLine(flow, "land"); const allow = weekOpen(flow)!.hours!.legs[4]!.allow!; weekLine(flow, allow.more); expect(weekOpen(flow)!.hours!.legs[4]!.allow!.words).not.toBe(allow.words);
    weekLine(flow, "rub out all"); weekLine(flow, "sail to erquy"); weekLine(flow, "land"); const mend = weekOpen(flow)!.hours!.legs[1]!.mend!; expect(mend.label).toBe("Wait for the dark first"); weekLine(flow, mend.line); expect(kinds(flow)).toEqual(["sail", "wait", "land"]); expect(weekOpen(flow)!.hours!.legs[2]!.mend?.label).not.toBe(mend.label);
    weekLine(flow, "what now, then"); expect(weekOpen(flow)!.hours!.reply).toContain("not understood"); weekLine(flow, "rub out"); expect(weekOpen(flow)!.hours!.reply).toBeUndefined();
    for (const b of at.hours!.strip.blocks) expect(b.to).toBeGreaterThanOrEqual(b.from);
  });
  it("says at the word to carry it out how far she goes, and beside the officers' plans that the first part may be done and the rest altered; and both in the terminal", () => {
    const { flow } = open(); say(flow, "sail to brehat"); say(flow, "wait till daylight"); const laid = say(flow, "look at the landing"), until = "She goes as far as the look at the landing at Bréhat, and then waits for your orders.";
    expect(weekOpen(flow)!.hours!.until).toBe(until); expect(laid).toContain(until); say(flow, "home"); expect(weekOpen(flow)!.hours!.until).toContain("alter the rest"); say(flow, "rub out all"); expect(weekOpen(flow)!.hours!.until).toBeUndefined();
    expect(weekOpen(flow)!.hours!.first).toBeUndefined(); say(flow, "council"); say(flow, "What would you have me do?"); say(flow, "Pencil them on the chart for me, and I'll look at them there.");
    const first = "You may carry out the first part of any of them, and alter the rest when you see what comes of it."; expect(weekOpen(flow)!.hours!.first).toBe(first); expect(say(flow, "plan")).toContain(first);
  });
  it("asked to go on deck, says why not, and what he can do from the chart", () => {
    const { flow } = open(); for (const line of ["go on deck", "Go on deck.", "on deck", "let me go up on deck"]) expect(say(flow, line), line).toMatch(/There is nothing for you to do on deck now: .*your officers sail her.*Sail to a place first/);
    say(flow, "sail to saint-quay"); say(flow, "go"); expect(say(flow, "go on deck")).toMatch(/To learn more of Saint-Quay, look at the landing, from well out or from close in, or look into Saint-Quay or Binic/); expect(weekOpen(flow)!.hours!.reply).toMatch(/nothing for you to do on deck/);
  });
  it("changes its key with the plan, and tells of nothing that he cannot know", () => {
    const { flow } = open(), key = weekOpen(flow)!.key; weekLine(flow, "sail to saint-quay"); expect(weekOpen(flow)!.key).not.toBe(key); expect(JSON.stringify(weekOpen(flow)!.hours)).not.toMatch(/attention|corvette/);
  });
  it("is absent in a week of three choices, which plays as it did", () => { const { flow } = openWeek(3); expect(weekOpen(flow)!.hours).toBeUndefined(); expect(flow.week.hours).toBeUndefined(); });
});

describe("the fishermen's jetty at Saint-Quay (T290, WP7)", () => {
  it("is spoken of at the council, arranged for on one night, and landed at on a later one", () => {
    const { flow } = open(), { week } = flow; week.weather = week.weather.map(() => ({ from: 180, force: 3 }));
    expect(say(flow, "speak with the fishermen")).not.toContain("louis"); say(flow, "council"); expect(week.jetty).toBeUndefined(); for (let i = 0; i < 3 && flow.sitting; i++) say(flow, "that will do, gentlemen. i am obliged to you."); expect(flow.sitting).toBeUndefined(); expect(week.jetty).toMatchObject({ by: "royalist" });
    expect(say(flow, "saint-quay")).toContain("Put a man ashore at Le Portrieux with five louis, to speak with the fishermen."); say(flow, "back"); say(flow, "sail to saint-quay"); say(flow, "wait till dark"); expect(say(flow, "speak with the fishermen")).toContain("five louis or twenty-five?");
    const laid = say(flow, "put a man ashore with 25 louis for the fishermen"); expect(laid).toContain("may take theirs as well"); say(flow, "rub out"); expect(say(flow, "Put a man ashore at Le Portrieux with twenty-five louis, to speak with the fishermen.")).not.toContain("may take theirs as well");
    for (let i = 0; i < 4 && !week.jetty!.paid; i++) say(flow, "go"); expect(week.jetty!.paid).toMatchObject({ louis: 25 }); expect(week.log.at(-1)!.words).toContain("He asks for a day"); expect(weekOpen(flow)!.hours!.told.join(" ")).toContain("Le Portrieux");
    week.jetty!.paid = { at: week.jetty!.paid!.at, louis: 25, sold: true, tells: true };
    say(flow, "wait till daylight"); say(flow, "wait till dark"); expect(say(flow, "land")).toMatch(/water at the jetty/); for (let i = 0; i < 4 && !flow.asking; i++) say(flow, "go"); expect(flow.asking).toBeDefined(); expect(say(flow, "settle")).toContain("The jetty at Le Portrieux.");
    const pick = (re: RegExp) => { const f = frameOf(flow.boats!.play), k = f.says.findIndex((w) => re.test(typeof w === "string" ? w : (w as { words: string }).words)); expect(k, `${re} in ${JSON.stringify(f.says)}`).toBeGreaterThanOrEqual(0); return say(flow, String(k + 1)); };
    pick(/jetty/i); pick(/an hour from now/); pick(/look at it first/); pick(/Leave it/); pick(/ten men/); pick(/Burst/); expect(pick(/lanterns/)).toMatch(/bayonet/); expect(pick(/Call the boats back/)).toContain("nobody was landed");
    expect(week.log.at(-1)).toMatchObject({ outcome: "withdrawn", raid: { went: "turned", settled: true } }); expect(week.killed + week.wounded).toBe(0); expect(week.jetty!.done).toBe(true); expect(say(flow, "saint-quay")).toContain("can't be used again");
  });
});
