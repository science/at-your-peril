/**
 * T91: the officers' answers from T90's questions (docs/review/raid-anchorage-agent-uat-2026-12-17.md, "Questions for
 * the main session"), each built with the answer recommended there.
 */
import { describe, expect, it } from "vitest";
import { compassName, compassWords } from "../../src/core/angles.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { BOTTOMS, bottomAt } from "../../src/coast/coast.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
/** The demo at quarters, cleared for action: her guns loaded with round shot at sea. */
function cleared(): Session {
  const s = createSession(SCENARIOS.demo!.create(1));
  say(s, "beat to quarters");
  for (let i = 0; i < 10 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 11");
  return s;
}
const shotIn = (s: Session) => new Set(Object.values(gunsOf(ours(s.clock.world)).state).map((g) => g.loaded?.shot ?? null));

const meanWindDir = (w: World) => w.wind.meanDir + w.wind.veer;

describe("full and by, taken without asking when it is the course ordered (fault 23)", () => {
  it("a course that rounds to the nearest she will lie is taken as full and by on that tack", () => {
    const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "off" });
    const w = s.clock.world, close = ours(w).crew.weatherliness.closeHauledTwa, wind = meanWindDir(w);
    // On the starboard tack the nearest she lies is the wind less her closest; a course two degrees inside it.
    const nearest = wind - close, course = ((nearest + 2) % 360 + 360) % 360;
    expect(compassName(course)).toBe(compassName(nearest));
    const said = execute(s, `steer ${compassName(course)}`).join(" ");
    expect(said).not.toMatch(/Shall I keep her so/);
    // She is on the other tack in the sail drill, so she goes about for it.
    expect(said).toMatch(new RegExp(`^Master: Full and by on the starboard tack, sir: ${compassName(nearest)}\\. Ready about!$`));
    expect(ours(w).order?.spec).toMatchObject({ kind: "full-and-by", tack: "starboard" });
  });

  it("on the tack she is on, he says the course she lies: \"Full and by, sir: N by W.\"", () => {
    const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "off" });
    const w = s.clock.world, wind = meanWindDir(w);
    // Her closest set a degree wider than the point next her nearest on the larboard tack, so that point is inside it.
    const point = Math.round((wind + ours(w).crew.weatherliness.closeHauledTwa) / 11.25) * 11.25;
    // A new object: the estimate is memoised for the class and shared by every world (never altered in place).
    const crew = ours(w).crew;
    crew.weatherliness = { ...crew.weatherliness, closeHauledTwa: point - wind + 1 };
    expect(execute(s, `steer ${compassName(point)}`).join(" ")).toBe(`Master: Full and by, sir: ${compassName(point)}.`);
    expect(ours(w).order?.spec).toMatchObject({ kind: "full-and-by", tack: "larboard" });
  });

  it("a course a point or more inside it is still questioned", () => {
    const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "off" });
    const w = s.clock.world, close = ours(w).crew.weatherliness.closeHauledTwa, wind = meanWindDir(w);
    const course = (((wind - close + 12) % 360) + 360) % 360;
    expect(execute(s, `steer ${compassName(course)}`).join(" ")).toMatch(/Shall I keep her so, sir\?$/);
  });
});

describe("load with grape over round shot (fault 13)", () => {
  it("cleared for action, the guns loaded with round: he says so and asks to draw it; yes draws and loads, which takes time", () => {
    const s = cleared();
    expect([...shotIn(s)]).toEqual(["round"]);
    expect(say(s, "load with grape")).toBe("First lieutenant: They're loaded with round, sir. Shall I draw it and load with grape?");
    const yes = say(s, "yes");
    expect(yes).toMatch(/^First lieutenant: Draw and load with grape, aye aye, sir\. Forty-four guns to draw: they'll be loaded with grape in \w+ minutes\.$/);
    expect(shotIn(s).has("round")).toBe(false);
    say(s, "wait 6");
    expect([...shotIn(s)]).toEqual(["grape"]);
    expect(say(s, "status")).toMatch(/loaded with grape/);
  });

  it("told no, the round stays in them and they take grape when next loaded", () => {
    const s = cleared();
    say(s, "load with grape");
    expect(say(s, "no")).toBe("First lieutenant: Aye aye, sir. We'll not draw the charges and load with grape.");
    expect([...shotIn(s)]).toEqual(["round"]);
    expect(Object.values(gunsOf(ours(s.clock.world)).state).every((g) => g.shot === "grape")).toBe(true);
  });

  it("before she is cleared, he asks at the order; yes draws the round as she clears and loads grape", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    say(s, "beat to quarters");
    expect(say(s, "load with grape")).toBe("First lieutenant: They're loaded with round, sir. Shall I draw it and load with grape as she clears for action?");
    expect(say(s, "yes")).toMatch(/^First lieutenant: Aye aye, sir: the charges will be drawn and the guns loaded with grape as she clears for action, \w+ minutes more\.$/);
    for (let i = 0; i < 10 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 11");
    say(s, "wait 6");
    expect([...shotIn(s)]).toEqual(["grape"]);
  });
});

describe("where things lie, from the master's chart (fault 1)", () => {
  const bearingFrom = (w: World, p: { x: number; y: number }) => {
    const me = ours(w).ship;
    return compassWords((((Math.atan2(p.x - me.x, p.y - me.y) * 180) / Math.PI) + 360) % 360);
  };

  it("the battery: its name, its bearing and its distance", () => {
    const s = createSession(raidLevel(1), { autoPause: "off" }), w = s.clock.world;
    const b = w.batteries!.find((x) => x.id === w.raidLevel!.battery)!;
    for (const line of ["how does the battery bear?", "where is the battery?", "what's the bearing of the battery?", "how far off is the battery?"]) {
      expect(say(s, line), line).toMatch(new RegExp(`^Master: The battery on the cape bears ${bearingFrom(w, b)}, [\\w ,-]+, by account, sir\\. [^.]*within [\\w ]+\\.$`));
    }
  });

  it("a battery named by its place, and the coast's named places", () => {
    const s = createSession(raidLevel(1), { autoPause: "off" });
    expect(say(s, "how does the gun on the point bear?")).toMatch(/^Master: The gun on the point bears [a-z -]+, [\w ,-]+, by account, sir\. [^.]*within [\w ]+\.$/);
    expect(say(s, "where is the town battery?")).toMatch(/^Master: The battery above the town bears /);
    expect(say(s, "where are the batteries?")).toMatch(/^Master: The [a-z ]+ bears [\w ,-]+; the [a-z ]+ bears [\w ,-]+; the [a-z ]+ bears [\w ,-]+, by account, sir\. [^.]*within [\w ]+\.$/);
    expect(say(s, "how far is the cape?")).toMatch(/^Master: The Cap d'Erquy bears [a-z -]+, [\w ,-]+, by account, sir\. [^.]*within [\w ]+\.$/);
    expect(say(s, "where is Saint-Quay?")).toMatch(/^Master: Saint-Quay bears [a-z -]+, [\w ,-]+, by account, sir\. [^.]*within [\w ]+\.$/);
  });

  it("off the bay's chart, he has no such place", () => {
    const s = createSession(anchorageLevel(1), { autoPause: "off" });
    expect(say(s, "how far is the cape?")).toBe("Master: I have no cape on the chart, sir.");
    expect(say(s, "where is the battery?")).toBe("Master: I have no battery on the chart, sir.");
  });
});

/** The anchorage, the brig run onto the sand at the cove's head and held there. */
function aground(): Session {
  const s = createSession(anchorageLevel(1), { autoPause: "off" }), w = s.clock.world, me = ours(w).ship;
  me.y = 120;
  for (let i = 0; i < 2400 && !me.aground; i++) stepWorld(w);
  expect(me.aground).toBeDefined();
  return s;
}

describe("the master's new questions: aground, floating, the moon, the bottom (fault 30)", () => {
  it("are we aground? when will she float?", () => {
    const afloat = createSession(anchorageLevel(1), { autoPause: "off" });
    expect(say(afloat, "are we aground?")).toBe("Master: She's afloat, sir.");
    expect(say(afloat, "when will she float?")).toBe("Master: She's afloat, sir.");
    const s = aground();
    expect(say(s, "are we aground?")).toMatch(/^Master: Yes, sir: she's fast on the sand (forward|amidships|aft), wanting [a-z -]+ of water\.$/);
    expect(say(s, "when will she float?")).toMatch(/^Master: (On the flood, sir: about [a-z ',]+, by my tables\.|Not on this tide, sir: .*)$/);
  });

  it("the moon: her age and phase, and when she rises or sets", () => {
    const s = createSession(raidLevel(1, { night: true }), { autoPause: "off" });
    for (const line of ["what is the moon?", "what time is moonrise?", "is the moon up?"]) {
      expect(say(s, line), line).toMatch(/^Master: (The dark of the moon|A [a-z ]+(moon|crescent)[a-z ,-]*), sir(, and up)?: she (rises|sets) about [a-z ',]+\.$/);
    }
  });

  it("what is the bottom here? By the chart, then by the arming", () => {
    // In seventeen fathoms on the sand, within the hand lead's reach: the anchorage's start is now past twenty, in the
    // offing's mud (the bay's soundings and bottoms, the landing at the chart).
    const s = createSession(inSand(anchorageLevel(1)), { autoPause: "off" });
    expect(say(s, "what is the bottom here?")).toBe("Master: Sand, by the chart, sir. I'll have the lead armed to make sure.");
    say(s, "wait 2");
    expect(say(s, "what is the bottom here?")).toBe("Master: Sand on the arming, sir.");
  });

  it("what is the bottom here? He reads his own chart, not the survey, until the arming comes up", () => {
    const s = createSession(inSand(anchorageLevel(1)), { autoPause: "off" });
    const w = s.clock.world, coast = w.coast!, v = ours(w);
    // The captain's chart marks shell everywhere, while the ground under her is sand.
    const paper = coast.chart ?? { ...coast, sheet: { dx: 0, dy: 0, rot: 0 }, rocks: [] };
    w.coast = { ...coast, chart: { ...paper, bottom: new Uint8Array(paper.bottom.length).fill(BOTTOMS.indexOf("shell")), dangers: [] } };
    expect(bottomAt(w, v.ship)).toBe("sand");
    expect(say(s, "what is the bottom here?")).toBe("Master: Sand and shell, by the chart, sir. I'll have the lead armed to make sure.");
    say(s, "wait 2");
    expect(say(s, "what is the bottom here?")).toBe("Master: Sand on the arming, sir.");
  });
});

/** The anchorage with her moved in to thirteen fathoms on the sand (inside the mud of the cove's offing, J6's UAT). */
function inSand(w: ReturnType<typeof anchorageLevel>): ReturnType<typeof anchorageLevel> {
  ours(w).ship.y = 1200;
  return w;
}

describe("what would you advise? With an aim in hand, and aground (fault 2)", () => {
  it("the raid by day: the first lieutenant's next step, and not to wait for the dark on the day that he chose (played on the page, 2026-12-30)", () => {
    const s = createSession(raidLevel(1), { autoPause: "off" });
    expect(say(s, "what would you advise?")).toMatch(/^First lieutenant: We're to take the battery[\s\S]*\(hoist french colours; then make for the cove\)/);
  });

  it("the anchorage: bring her to in about nine fathoms on the sand, as its written orders have it (T93)", () => {
    const s = createSession(anchorageLevel(1), { autoPause: "off" });
    expect(say(s, "what would you advise?")).toBe("Master: Bring her to in about nine fathoms on the sand, sir: the anchorage bears south, about thirteen cables.");
  });

  it("aground: lay out the kedge and heave her off on the flood", () => {
    const s = aground();
    expect(say(s, "what would you advise?")).toMatch(/^Master: She's fast on the sand, sir(: we'll lay out the kedge and heave her off on the flood, at about [a-z ',]+\.|, and the flood won't lift her: .*)$/);
  });
});
