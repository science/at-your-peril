/**
 * Ticket T28 (the playtest's "Status words"): the point of sail flipped between "running before the wind"
 * and "sailing large" with the wind "two points on the quarter" both times, because the wind's words round
 * to the nearest point and the point of sail used angles of its own. And "all plain sail" was shown with
 * three sails shot away: the plan's name, less what is gone, said as if all were set.
 */
import { describe, expect, it } from "vitest";
import { describeRelative } from "../../src/core/angles.ts";
import { perceive, pointOfSail } from "../../src/present/view.ts";
import { presetPlan } from "../../src/ship/ship.ts";
import { frigateAtSea } from "../orders/support.ts";
import { logWords, progressReport, statusLine } from "../../src/present/text.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { slateLines } from "../../tools/deck/src/words.ts";

describe("the point of sail agrees with the wind's words (T28)", () => {
  it("at every angle: a point on the quarter or right astern is running; abaft the beam to two points on the quarter, large; on the beam, abeam", () => {
    for (let twa = 90; twa <= 180; twa += 0.25) {
      const wind = describeRelative(twa), point = pointOfSail(twa, 62);
      const want = /right astern|^a point on the/.test(wind) ? "running before the wind"
        : /abaft the|on the starboard quarter|points on the/.test(wind) ? "sailing large, starboard tack"
        : /on the starboard beam/.test(wind) ? "with the wind abeam, starboard tack" : null;
      if (want) expect(`${twa}: ${point}`).toBe(`${twa}: ${want}`);
    }
  });
});

describe("the point of sail by the wind as told (the agent's UAT, 2026-12-19)", () => {
  it("the wind told two points on the quarter is sailing large, though the true wind of the moment has drawn aft", () => {
    const w = frigateAtSea({ preset: "all plain sail", heading: 0, windFrom: 170, speedKn: 6 });
    w.watch.windDir = 155; // two points on the starboard quarter, as last told
    const p = perceive(w);
    expect(p.wind.relative).toBe("two points on the starboard quarter");
    expect(p.pointOfSail).toBe("sailing large, starboard tack");
  });
});

describe("the sails in the status with sails shot away (T28)", () => {
  it("all plain sail with the fore topsail split is said with what is missing", () => {
    const w = frigateAtSea({ preset: "all plain sail", heading: 90, windFrom: 0, speedKn: 6 });
    expect(perceive(w).sails).toBe("all plain sail");
    w.ships[0]!.ship.sails["fore-topsail"]!.split = true;
    expect(perceive(w).sails).toBe("all plain sail but the fore topsail");
    for (const id of ["main-topsail", "jib"]) w.ships[0]!.ship.sails[id]!.split = true;
    // Named, not counted (the play of seed 27205: "all sail but three sails").
    expect(perceive(w).sails).toBe("all plain sail but the fore topsail, the main topsail and the jib");
  });

  it("what is left drawing that is another plan in full is said by that plan's name", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 90, windFrom: 0, speedKn: 6 });
    const me = w.ships[0]!, plain = presetPlan(me.cls, "plain sail"), topsails = presetPlan(me.cls, "topsails");
    // Plain sail less what topsails does not carry, split: what draws is topsails.
    for (const s of me.cls.sails) if (plain[s.id]!.set && !topsails[s.id]!.set) me.ship.sails[s.id]!.split = true;
    expect(perceive(w).sails).toBe("topsails");
  });
});

describe("hove to (a newcomer's play of mission 2, 2026-12-28; T275): the slate said 'Close-hauled' and 'hove to' at once", () => {
  const lying = () => { const w = frigateAtSea({ preset: "topsails", heading: 65, windFrom: 0, speedKn: 4 }); issueOrder(w, { kind: "heave-to" }); for (let i = 0; i < 2400 && ours(w).crew.manoeuvre?.phase !== "hove to"; i++) stepWorld(w); return w; };
  it("is said once, with the tack, in the status, the minute's report and on the slate", () => {
    const v = perceive(lying()); expect(v.activity?.split("; ")[0]).toBe("hove to"); expect(v.pointOfSail).toBe("hove to on the larboard tack");
    for (const said of [statusLine(v), progressReport({ ...v, activity: "hove to" }, null), slateLines({ ...v, activity: "hove to" }).join("\n")]) { expect(said).toMatch(/hove to on the larboard tack/i); expect(said.match(/hove to/gi)).toHaveLength(1); expect(said).not.toMatch(/close-hauled/i); }
    // What the hands are at besides is said still.
    expect(slateLines({ ...v, activity: "hove to; clewing up the fore course" }).join("\n")).toMatch(/Doing: clewing up the fore course/);
  });
  it("coming to, she is what she was, and what she is doing is said", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 65, windFrom: 0, speedKn: 4 }); issueOrder(w, { kind: "heave-to" }); stepWorld(w);
    const v = perceive(w); expect(v.pointOfSail).not.toMatch(/hove to/); expect(v.activity).toMatch(/heaving to/);
  });
});

describe("the log sung out (T153)", () => {
  it("in knots and tenths, as the man at the line calls it", () => {
    expect(logWords(5.4)).toBe("The log, sir: five knots and four tenths.");
    expect(logWords(5)).toBe("The log, sir: five knots.");
    expect(logWords(1.1)).toBe("The log, sir: one knot and one tenth.");
    expect(logWords(0.6, true)).toBe("The log, sir: she's drifting six tenths of a knot.");
    expect(logWords(0, true)).toBe("The log, sir: she's lying still.");
  });
});
