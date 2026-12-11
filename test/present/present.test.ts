import { describe, expect, it } from "vitest";
import { awayBoat, recallBoat } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { perceive } from "../../src/present/view.ts";
import { describeEvent, progressReport, shipsTime, statusLine } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "../orders/support.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";

describe("other ships in the captain's view", () => {
  /** A frigate lying to under bare poles with her cutter hoisted out and manned alongside. */
  const withCutter = () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90 });
    hoistOut(w);
    sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
    return w;
  };

  it("our boat away is in sight like any mark: named, with her bearing and her range by eye", () => {
    const w = withCutter();
    expect(perceive(w).marks).toEqual([]); // on her boat rope she is alongside, not a sail in sight
    awayBoat(w);
    sail(w, 60, (t) => t.includes("BoatAway"));
    sail(w, 120);
    const marks = perceive(w).marks;
    expect(marks).toHaveLength(1);
    expect(marks[0]).toMatchObject({ id: "first-cutter", name: "the cutter", describe: "our own cutter, under sail" });
    expect(marks[0]!.rangeCables).toBeGreaterThan(0.4);
    expect(marks[0]!.bearingName).toMatch(/^[NSEW]/);
    recallBoat(w);
    sail(w, 1800, (t) => t.includes("BoatAlongside"));
    expect(perceive(w).marks).toEqual([]);
  });

  it("lying to with her sails lowered she is said to be so", () => {
    const w = withCutter();
    awayBoat(w);
    sail(w, 2 * 3600, (t) => t.includes("BoatLyingTo"));
    sail(w, 30);
    expect(perceive(w).marks[0]).toMatchObject({ id: "first-cutter", describe: "our own cutter, her sails lowered" });
  });
});

describe("the captain's view", () => {
  it("is what the officers can tell him, in their terms", () => {
    const w = frigateAtSea({ heading: 292.5, windFrom: 0, speedKn: 6 });
    issueOrder(w, { kind: "steer", heading: 292.5 });
    expect(perceive(w).order).toBe("steer WNW");
    sail(w, 120);
    const v = perceive(w);
    expect(v.headingName).toBe("WNW");
    expect(v.pointOfSail).toMatch(/on the starboard tack/);
    expect(v.wind.force).toBe(5);
    expect(v.wind.relative).toMatch(/starboard/);
    expect(v.speedKn * 2).toBe(Math.round(v.speedKn * 2)); // the log reads to half a knot
    expect(v.sails).toBe("plain sail");
    expect(v.order).toBeNull(); // done: she is steady on her course
  });

  it("has no knowledge of the ship's true position (no fixes at sea without sights)", () => {
    const v = perceive(frigateAtSea());
    expect(v).not.toHaveProperty("x");
    expect(v).not.toHaveProperty("y");
  });
});

describe("text", () => {
  it("prints a one-line status", () => {
    const w = frigateAtSea({ heading: 90 });
    sail(w, 10);
    const line = statusLine(perceive(w));
    expect(line).toMatch(/E( by [NS])? \(0[89]\d°\)/);
    expect(line).toMatch(/kn/);
    expect(line).toMatch(/force 5/);
    expect(line).toMatch(/plain sail/);
  });

  it("gives the period calls and officers' reports for events", () => {
    const w = frigateAtSea();
    expect(describeEvent({ t: 0, type: "ManoeuvrePhase", significance: 0, data: { kind: "tack", phase: "helm's a-lee" } }, w)).toBe("Master: “Helm's a-lee! Off tacks and sheets!”");
    expect(describeEvent({ t: 0, type: "SparCarriedAway", significance: 3, data: { section: "fore-topgallant" } }, w))
      .toMatch(/fore topgallant mast has carried away/i);
    expect(describeEvent({ t: 0, type: "SailHandled", significance: 0, data: {} }, w)).toBeNull();
  });

  it("reports a step of a sequence done and the order that follows it", () => {
    const w = frigateAtSea({ heading: 90 });
    const step = (data: Record<string, unknown>) => describeEvent({ t: 0, type: "OrderStepDone", significance: 0, data }, w);
    expect(step({ kind: "wear", next: "steer", then: { kind: "steer", heading: 180 } })).toBe("Master: She's round, sir, on the larboard tack. Now steer S.");
    expect(step({ kind: "make-sail", next: "tack", then: { kind: "tack" } })).toBe("Master: She's under plain sail, sir. Now come about.");
    expect(step({ kind: "round", next: "make-for", then: { kind: "make-for", target: "1", name: "No. 1" } })).toBe("Master: Done, sir. Now make for No. 1.");
  });

  it("reports spars over-pressed together in one breath", () => {
    const w = frigateAtSea();
    const say = (sections: string[]) => describeEvent({ t: 0, type: "Overpressed", significance: 2, data: { sections } }, w);
    expect(say(["main-topgallant"])).toBe("Master: I'm afraid of the main topgallant mast, sir. She's over-pressed.");
    expect(say(["fore-topgallant", "main-topgallant", "mizzen-topgallant"])).toMatch(/^Master: I'm afraid of the fore, main and mizzen topgallant masts, sir/);
    expect(say(["jibboom", "main-top"])).toMatch(/^Master: I'm afraid of the jib-boom and main topmast, sir/);
  });

  it("speaks in the period's words (docs/references/period-language.md)", () => {
    const w = frigateAtSea({ heading: 225 });
    const say = (type: string, data: Record<string, unknown> = {}) => describeEvent({ t: 0, type, significance: 2, data }, w);
    expect(say("OrderCompleted", { kind: "steer" })).toBe("Master: Steady, sir: SW.");
    expect(say("MissedStays")).toBe("Master: She's missed stays, sir! She's falling off on her former tack.");
    expect(say("WindShift", { to: 258.75, forward: true })).toBe("Master: The wind's hauling forward, sir: W by S now.");
    expect(say("WindShift", { to: 315, forward: false })).toBe("Master: The wind's come aft, sir: NW now.");
    expect(say("StartCrossed")).toBe("Master: We're across the line, sir, and I've noted the time.");
    const call = (phase: string) => say("ManoeuvrePhase", { phase });
    expect(call("ready about")).toBe("Master: “Hands about ship!”");
    expect(call("helm's a-lee")).toBe("Master: “Helm's a-lee! Off tacks and sheets!”");
    expect(call("up helm")).toBe("Master: “Hands wear ship! Up helm!”");
    expect(call("gybe")).toBe("Master: “Square the after yards!”");
    expect(call("back the main topsail")).toBe("Master: “Back the main topsail!”");
  });

  it("speaks of knots and sternway as a seaman would", () => {
    const v = perceive(frigateAtSea());
    expect(progressReport({ ...v, speedKn: 1 }, null)).toMatch(/: 1 knot,/);
    expect(progressReport({ ...v, speedKn: -1.5 }, null)).toMatch(/: making sternway, 1.5 knots,/);
    expect(progressReport({ ...v, speedKn: 0 }, null)).toMatch(/: no way on her,/);
  });

  it("names a bell in a progress report only at the half hour, when it is struck (the-convoy-orders.md, 3)", () => {
    const v = perceive(frigateAtSea());
    expect(progressReport({ ...v, t: 15 * 60 }, null)).toMatch(/^08:15: /);
    expect(progressReport({ ...v, t: 30 * 60 }, null)).toMatch(/^08:30, one bell in the forenoon watch: /);
    expect(progressReport({ ...v, t: 30 * 60 + 20 }, null)).toMatch(/^08:30, one bell in the forenoon watch: /);
    expect(progressReport({ ...v, t: 31 * 60 }, null)).toMatch(/^08:31: /);
  });

  it("keeps ship's time by the bells", () => {
    expect(shipsTime(0)).toBe("08:00, eight bells in the morning watch");
    expect(shipsTime(90 * 60)).toBe("09:30, three bells in the forenoon watch");
    expect(shipsTime(9 * 3600 + 15 * 60)).toBe("17:15, two bells in the first dog watch");
  });
});

describe("the fall of a broadside, as the officer of the quarters reports it (fall-of-shot.md, F4)", () => {
  const w = frigateAtSea({ preset: "bare poles" });
  const fell = (decks: { deck: string; along: number; across: number; range: number }[], notional = false, side = "starboard") =>
    describeEvent({ t: 0, type: "BroadsideFell", significance: 1, data: { side, notional, t: 0, decks: decks.map((d) => ({ ...d, n: 10 })) } }, w);

  it("says short, over or fair on her, and what he has told the guns", () => {
    expect(fell([{ deck: "upper", along: -80, across: 0, range: 900 }])).toBe("Lieutenant of the main deck: Short, sir. I've told them to give it more elevation.");
    expect(fell([{ deck: "upper", along: 60, across: 0, range: 900 }])).toBe("Lieutenant of the main deck: Over, sir. They're to lay them lower.");
    expect(fell([{ deck: "upper", along: 12, across: 0, range: 900 }])).toBe("Lieutenant of the main deck: Fair on her, sir.");
  });

  it("tells the guns to train forward or aft when the shot fell to one side of her", () => {
    // Looking out to starboard, his right hand is aft: shot that fell to the right is laid further forward.
    expect(fell([{ deck: "upper", along: -80, across: 0.5, range: 900 }])).toBe("Lieutenant of the main deck: Short, sir. I've told them to give it more elevation, and to train further forward.");
    expect(fell([{ deck: "upper", along: 5, across: 0.5, range: 900 }], false, "larboard")).toBe("Lieutenant of the main deck: Fair for range, sir. They're to train further aft.");
  });

  it("names the decks when they fell differently, and the umpire when the powder is blank", () => {
    expect(fell([{ deck: "upper", along: -80, across: 0, range: 900 }, { deck: "quarterdeck", along: 70, across: 0, range: 900 }])).toBe("Lieutenant of the main deck: The main deck's short and the quarterdeck's over, sir. I've told them.");
    expect(fell([{ deck: "upper", along: -80, across: 0, range: 900 }], true)).toBe("Lieutenant of the main deck: The umpire calls it short, sir. I've told them to give it more elevation.");
    expect(fell([{ deck: "upper", along: 0, across: 0, range: 900 }], true)).toBe("Lieutenant of the main deck: The umpire calls it fair on her, sir.");
  });
});

describe("a flush-decked sloop has no lieutenant of the main deck (playtest 2026-12-11)", () => {
  it("her guns' reports are the first lieutenant's: every gun is on the open deck under the captain's eye", () => {
    const w = createFirstCommand(1);
    const line = describeEvent({ t: 0, type: "GunsBear", significance: 1, data: { side: "larboard", name: "Vigilante" } }, w);
    expect(line).toMatch(/^First lieutenant: /);
  });
});
