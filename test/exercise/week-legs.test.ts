/** The plan laid off on the chart, as rules (docs/design/the-weeks-plan-as-built.md; T290, WP2). */
import { describe, expect, it } from "vitest";
import { passage } from "../../src/exercise/week-bay.ts";
import { carryOn, sendIn } from "../../src/exercise/week-carry.ts";
import { reportDay } from "../../src/exercise/week-day.ts";
import { clockOf, daylight, eightOn, endOf, highOn, nightOn, timeWords, type Leg } from "../../src/exercise/week-hours.ts";
import { faults, landingTakes, lay, layAims, reckon, rub } from "../../src/exercise/week-legs.ts";
import { hintWords, homeWords, untilWords, whyWords } from "../../src/exercise/week-plan-words.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { createWeek, type DayWeather, type Week } from "../../src/exercise/week.ts";

const WSW: DayWeather = { from: 247, force: 4 }, EAST: DayWeather = { from: 90, force: 4 };
/** The user's own week: a hundred and twenty soldiers, and the wind west-south-west, force 4. */
function week(days: DayWeather[] = [], o: Partial<Week> = {}): Week {
  const w = createWeek(3, 28, { hours: true, royalists: royalistsOf(120) }); w.weather = w.weather.map((_, i) => ({ ...(days[i] ?? days.at(-1) ?? WSW) })); w.temptations = []; return Object.assign(w, o);
}
const QUAY: Leg = { kind: "land", district: "saint-quay", battery: "saint-quay" }, ROSELIER: Leg = { kind: "land", district: "saint-brieuc", battery: "roselier" };
const does = (w: Week) => (c: Parameters<typeof reportDay>[1]) => reportDay(w, c);

describe("the plan reckoned", () => {
  it("sends her upwind to look by daylight, stands off for the dark, lands, and has the hours of all of it", () => {
    const w = week(); lay(w, { kind: "look", district: "saint-quay", from: "far" }); lay(w, { kind: "wait", until: "dark" }); lay(w, QUAY);
    const { legs, home } = reckon(w), hours = passage("offing", "saint-quay", WSW).hours;
    expect(legs.map((l) => l.leg.kind)).toEqual(["sail", "look", "wait", "land"]);
    expect(legs[0]!.to).toBeCloseTo(8 + hours, 5); expect(legs[1]!.from).toBe(legs[0]!.to); expect(legs[2]!.to).toBeCloseTo(Math.max(legs[1]!.to, nightOn(w, 1).dark), 1);
    expect(legs[3]!.to - legs[3]!.from).toBeGreaterThanOrEqual(landingTakes("saint-quay")); expect(legs[3]!.why).not.toContain("daylight");
    expect(home.arrives).toBeCloseTo(legs[3]!.to + passage("saint-quay", "erquy", WSW).hours, 5); expect(home.spare).toBeCloseTo(endOf(w) - home.arrives, 5);
  });
  it("goes on from where the last leg ends, and marks a passage on a later day as reckoned by today's wind", () => {
    const w = week(); lay(w, QUAY); lay(w, { kind: "sail", to: "frehel" }); lay(w, { kind: "wait", until: { at: eightOn(3) } }); lay(w, { kind: "sail", to: "brehat" });
    const { legs } = reckon(w), last = legs.at(-1)!; expect(last.guessed).toBe(true); expect(last.passage!.hours).toBeCloseTo(passage("frehel", "brehat", WSW).hours, 5); expect(legs[0]!.guessed).toBeUndefined();
  });
  it("says what does not fit: daylight, no water, too much sea, nobody to land, and home too late", () => {
    const w = week([], { station: "saint-quay" }); w.hours!.at = 10; lay(w, QUAY); expect(reckon(w).legs[0]!.why).toContain("daylight");
    w.hours!.at = 21; w.weather = w.weather.map(() => ({ from: 247, force: 6 })); expect(reckon(w).legs[0]!.why).toContain("sea");
    w.weather = w.weather.map(() => WSW); w.killed = 90; expect(reckon(w).legs[0]!.why).toContain("hands"); w.killed = 0;
    w.targets["saint-quay"] = "destroyed"; expect(reckon(w).legs[0]!.why).toContain("down"); w.targets["saint-quay"] = "standing";
    const sands = week([], { station: "saint-brieuc" }), dry = [18, 20, 22, 24, 26, 28].filter((t) => { sands.hours!.legs = [ROSELIER]; sands.hours!.at = t; return reckon(sands).legs[0]!.why.includes("no-water"); }); expect(dry.length).toBeGreaterThan(0); expect(dry.length).toBeLessThan(5);
    w.hours!.at = endOf(w) - 5; expect(reckon(w).legs[0]!.why).toContain("late-home"); expect(reckon(w).home.spare).toBeLessThan(0);
  });
  it("has the tide of the night itself, on the last nights as on the first (it was fifty minutes out for each day gone)", () => {
    for (let d = 1; d <= 6; d++) { const w = week([], { station: "saint-quay", day: d }), high = highOn(w, d), at = (t: number) => { w.hours!.at = t; return reckon(w).legs[0]!.why; }; lay(w, QUAY); expect(at(high - 1), `day ${d}`).not.toContain("no-water"); expect(at(high + 5.4), `day ${d}`).toContain("sand"); expect(at(high - 6.6), `day ${d}`).toContain("sand"); }
  });
  it("may land over the dry sand, if the tide will have floated the boats by the time that they are back, and the master says so with its hours", () => {
    const w = week([], { station: "saint-quay", day: 2 }), high = highOn(w, 2) + 12.42; w.hours!.at = high - 7; lay(w, QUAY); const r = reckon(w).legs[0]!;
    expect(r.why).toContain("sand"); expect(r.why).not.toContain("no-water"); expect(r.why).not.toContain("boats-dry"); expect(faults(reckon(w))).toEqual([]);
    expect(whyWords(w, r).find((l) => l.words.includes("dry there"))).toEqual({ words: `Master: It would be dry there at that hour, sir, and they'd walk in over a quarter of a mile of it. The boats can lie off meanwhile, and come in with the tide. There'd be water for them from about ${timeWords(Math.ceil((high - 4.5) * 4) / 4)}, and by the longer way the party would be back at about ${timeWords(r.to - 0.5)}.`, wrong: false });
    // On the ebb it is the other way: they land in water, and come back to none; and at the Roselier, which is dry for longer, there may be none for either.
    w.hours!.at = high - 12.42 + 2; expect(reckon(w).legs[0]!.why).toContain("boats-dry"); const sands = week([], { station: "saint-brieuc", day: 2 }); lay(sands, ROSELIER); sands.hours!.at = high - 12.42 + 3.6; expect(reckon(sands).legs[0]!.why).toContain("no-water");
  });
  it("is laid off by the officers at such an hour, when the late hours of the night have it", () => {
    let sand = 0; for (let d = 1; d <= 5; d++) { const w = week([], { station: "saint-quay", day: d }); w.hours!.at = 24 * (d - 1) + 16; layAims(w, [{ kind: "raid", district: "saint-quay", battery: "saint-quay" }]); const r = reckon(w).legs.at(-1)!; expect(r.why, `day ${d}`).not.toContain("no-water"); if (r.why.includes("sand")) { sand++; expect(r.why).not.toContain("boats-dry"); } } expect(sand).toBeGreaterThan(0);
  });
  it("lays off the passage first, and rubs out with it what was to be done at the end of it", () => {
    const w = week(); lay(w, QUAY); lay(w, { kind: "show", district: "frehel" }); lay(w, { kind: "home" });
    expect(w.hours!.legs.map((l) => l.kind)).toEqual(["sail", "land", "sail", "show", "home"]);
    rub(w, 1); expect(w.hours!.legs.map((l) => l.kind)).toEqual(["sail", "sail", "show", "home"]); rub(w, 1); expect(w.hours!.legs.map((l) => l.kind)).toEqual(["sail", "home"]);
    lay(w, QUAY); expect(w.hours!.legs.map((l) => l.kind)).toEqual(["sail", "land"]);
  });
  it("cannot get four raids by dark, a look before each, into the week", () => {
    const w = week(); for (const [district, battery] of [["saint-quay", "saint-quay"], ["brehat", "brehat"], ["saint-brieuc", "roselier"], ["frehel", "la-latte"]] as const) { lay(w, { kind: "look", district, from: "far" }); lay(w, { kind: "wait", until: "dark" }); lay(w, { kind: "land", district, battery }); }
    const { legs } = reckon(w); expect(legs.filter((l) => l.leg.kind === "look" && l.why.includes("too-dark")).length).toBeGreaterThan(0);
  });
});

describe("the plan carried out", () => {
  it("stops after the look, goes on to the hour of the landing, and asks before the boats go", () => {
    const w = week([EAST]); lay(w, { kind: "look", district: "saint-quay", from: "far" }); lay(w, { kind: "wait", until: "dark" }); lay(w, QUAY);
    expect(carryOn(w, does(w)).why).toBe("told"); expect(w.log.at(-1)).toMatchObject({ choice: { kind: "beach" }, outcome: "looked", day: 1 }); expect(w.station).toBe("saint-quay");
    expect(carryOn(w, does(w)).why).toBe("ask"); expect(daylight(w, w.hours!.at)).toBeLessThan(0.02);
    const at = w.hours!.at; expect(sendIn(w, () => reportDay(w, { kind: "raid", district: "saint-quay", battery: "saint-quay" })).why).toBe("told");
    expect(w.hours!.at).toBeGreaterThan(at + 1.9); expect(w.hours!.legs).toEqual([]); expect(w.day).toBe(1); expect(w.log.at(-1)!.words).toContain("after dark"); expect(w.hours!.told!.length).toBeGreaterThan(2);
  });
  it("turns the day at eight, with the days between told, the coast settling, and a passage gone on with by the new wind", () => {
    const w = week([WSW, EAST]); w.attention["saint-cast"] = 0.6; w.wounded = 4; lay(w, { kind: "sail", to: "brehat" }); w.hours!.at = 30; w.weather[0] = WSW;
    expect(carryOn(w, does(w)).why).toBe("done"); expect(w.day).toBe(2); expect(w.station).toBe("brehat"); expect(w.hours!.here).toBeUndefined();
    expect(w.attention["saint-cast"]).toBeCloseTo(0.4, 5); expect(w.log[0]).toMatchObject({ between: true, day: 1 }); expect(w.hours!.told!.join(" ")).toContain("gone round to east");
    expect(w.hours!.at).toBeGreaterThan(32); expect(w.hours!.at).toBeLessThan(30 + passage("offing", "brehat", WSW).hours);
  });
  it("comes back to the chart when the wind has spoiled what was laid off, with her stopped on her way, and not for a fault that he knew of", () => {
    const w = week([EAST, { from: 300, force: 2 }], { station: "saint-cast" }); w.hours!.at = 31; lay(w, { kind: "sail", to: "brehat" }); lay(w, { kind: "look", district: "brehat", from: "far" });
    const stop = carryOn(w, does(w)); expect(stop.why).toBe("wind"); expect(w.hours!.here).toBeDefined(); expect(w.hours!.at).toBe(32); expect(faults(reckon(w)).length).toBeGreaterThan(0);
    lay(w, { kind: "sail", to: "erquy" }); w.hours!.legs = [{ kind: "sail", to: "erquy" }]; expect(carryOn(w, does(w)).why).toBe("done"); expect(w.station).toBe("erquy");
  });
  it("goes home and is over at six in the evening of the 6th; and late, if she is late", () => {
    const w = week(); lay(w, { kind: "home" }); expect(carryOn(w, does(w)).why).toBe("over"); expect(w.hours).toMatchObject({ at: endOf(w), back: { from: "offing", late: false } }); expect(w.day).toBe(8); expect(w.log.length).toBe(7);
    const late = week([], { station: "brehat" }); late.day = 8; late.hours!.at = endOf(late) - 1; expect(carryOn(late, does(late)).why).toBe("done"); lay(late, { kind: "home" }); expect(carryOn(late, does(late)).why).toBe("over"); expect(late.hours!.back!.late).toBe(true);
  });
  it("sends her home when she is wanted, whatever else is laid off, and turns no morning after the last", () => {
    for (const legs of [[{ kind: "wait", until: { at: 400 } }], [{ kind: "sail", to: "brehat" }, { kind: "wait", until: { at: 400 } }, QUAY]] as Leg[][]) {
      const w = week([], { station: "frehel" }); w.day = 7; w.hours!.at = eightOn(7) + 2; w.hours!.legs = legs; expect(carryOn(w, does(w)).why).toBe("over"); expect(w.hours!.back!.late).toBe(true); expect(w.hours!.at).toBeLessThan(endOf(w) + 24); expect(w.day).toBe(8);
    }
  });
  it("lays off what was settled at late hours of the night, and off again before the first light", () => {
    const w = week(); layAims(w, [{ kind: "look", district: "saint-quay", harbour: "binic" }, { kind: "raid", district: "saint-quay", battery: "saint-quay" }]); const { legs } = reckon(w), land = legs.at(-1)!;
    expect(legs.map((l) => l.leg.kind)).toEqual(["sail", "wait", "harbour", "wait", "land"]); expect(clockOf(land.from)).toBeGreaterThan(21); expect(land.why).not.toContain("light-back"); expect(land.why).not.toContain("daylight"); expect(faults(reckon(w))).toEqual([]);
  });
  it("is a disaster by daylight, and is told as one", () => {
    let beaten = 0, hit = 0; const N = 60;
    for (let seed = 1; seed <= N; seed++) { const w = createWeek(seed, 28, { hours: true, royalists: royalistsOf(120) }); w.weather = w.weather.map(() => WSW); w.station = "saint-quay"; w.hours!.at = 9; lay(w, QUAY); expect(carryOn(w, does(w)).why).toBe("ask"); sendIn(w, () => reportDay(w, { kind: "raid", district: "saint-quay", battery: "saint-quay" }));
      const l = w.log[0]!; if (l.outcome === "beaten-off") beaten++; expect(l.words).toContain("by daylight"); hit += 120 - w.royalists!.fit + w.killed + w.wounded; }
    expect(beaten / N).toBeGreaterThan(0.75); expect(hit / N).toBeGreaterThan(30);
  });
  it("does not send the same men again until they have slept", () => {
    const w = week([], { station: "saint-quay" }); w.hours!.at = 18; w.hours!.legs = [{ ...QUAY, allow: 4 } as Leg, { ...QUAY } as Leg, { kind: "wait", until: { at: 44 } }, { ...QUAY } as Leg]; expect(reckon(w).legs.map((l) => l.why.includes("spent"))).toEqual([false, true, false, false]);
    w.hours!.legs = [QUAY]; carryOn(w, does(w)); sendIn(w, () => reportDay(w, { kind: "raid", district: "saint-quay", battery: "saint-quay" })); w.targets["saint-quay"] = "standing"; w.killed = 0; w.hours!.legs = [QUAY]; expect(reckon(w).legs[0]!.why).toContain("spent"); w.hours!.at += 12; expect(reckon(w).legs[0]!.why).not.toContain("spent");
  });
  it("with the plan empty again, the master asks where next, and names no place that she lies off", () => {
    const w = week([], { station: "saint-quay" }); expect(hintWords(w)).toMatch(/Where are we to go first/);
    w.hours!.at = 25; w.log.push({ day: 1, at: 18, until: 25, choice: { kind: "raid", district: "saint-quay", battery: "saint-quay" }, how: "reported", outcome: "destroyed", words: "" });
    expect(hintWords(w)).toMatch(/^Master: Where next, sir\?/); expect(hintWords(w)).not.toMatch(/Saint-Quay/);
  });
  it("the hint to an empty plan says that one thing is enough, and that his orders are wanted again when it is done; and shorter at a later stop", () => {
    const w = week(), first = hintWords(w); expect(first).toContain("You need lay off no more than the first thing, for we'll want your orders again when it's done.");
    // Off a place with nothing yet done there, it is a later stop already.
    w.hours!.at = 20; const later = hintWords(w); expect(later).toMatch(/^Master: Where next, sir\? One thing at a time will do\. With the wind /); expect(later.length).toBeLessThan(first.length);
  });
  const laid = (legs: Leg[]): Week => { const w = week(); w.hours!.legs = legs; return w; };
  it("says how far she goes before she wants his orders, as she does go", () => {
    const LOOK: Leg = { kind: "look", district: "brehat", from: "far" }, there: Leg[] = [{ kind: "sail", to: "brehat" }, { kind: "wait", until: "light" }], said = (...legs: Leg[]) => { const w = laid(legs); return untilWords(w, reckon(w)); };
    expect(said(...there, LOOK)).toBe("She goes as far as the look at the landing at Bréhat, and then waits for your orders.");
    expect(said(...there, LOOK, { kind: "sail", to: "erquy" })).toBe("She goes as far as the look at the landing at Bréhat, and then waits for your orders. You may alter the rest then, or let it stand.");
    expect(said(...there)).toBe("She goes as far as this, and then waits for your orders."); expect(said({ kind: "home" })).toBeUndefined(); expect(said()).toBeUndefined();
    expect(said({ kind: "sail", to: "saint-quay" }, { kind: "harbour", district: "saint-quay", harbour: "binic" })).toMatch(/^She goes as far as the look into Binic, and then/); expect(said({ kind: "show", district: "frehel" })).toMatch(/^She goes on until she has shown herself off Fréhel, and then/);
    expect(said(...there, { kind: "land", district: "brehat", battery: "brehat" }, { kind: "home" })).toBe("She goes as far as the landing at Bréhat, and you are asked again before the boats go in. You may alter the rest then, or let it stand.");
    // And so it is: carried out, it stops at the look, with the rest still laid off.
    const w = laid([...there, LOOK, { kind: "sail", to: "erquy" }]); expect(carryOn(w, does(w)).why).toBe("told"); expect(w.log.at(-1)!.choice.kind).toBe("beach"); expect(w.hours!.legs).toEqual([{ kind: "sail", to: "erquy" }]);
  });
  it("the way home, from a plan that does not go there, leaves the rest of the week open", () => {
    const said = (...legs: Leg[]) => { const w = laid(legs); return homeWords(w, reckon(w)); };
    expect(said({ kind: "sail", to: "brehat" })).toMatch(/^Master: It's .* back to the cove from there, sir\. You'd have about \w+ days?.* in hand still, and no need to settle them now\.$/);
    expect(said({ kind: "sail", to: "brehat" }, { kind: "home" })).toMatch(/and that leaves .* over\.$/);
  });
  it("throws other dice for the second thing done in a day", () => {
    const w = week([EAST], { station: "saint-quay" }); w.hours!.at = clockOf(18.5); lay(w, QUAY); carryOn(w, does(w)); sendIn(w, () => reportDay(w, { kind: "raid", district: "saint-quay", battery: "saint-quay" }));
    expect(w.log[0]!.at).toBe(18.5); expect(w.log[0]!.until).toBeGreaterThan(20);
  });
});
