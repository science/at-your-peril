/**
 * "What's our position?" (T5, the user 2026-12-11, overnight question 20): the master answers on deck
 * from his dead reckoning (src/orders/dead-reckoning.ts), never from the truth: the latitude and
 * longitude by account, and how far and how she bears from the last known point (the last fix, or
 * her departure where the reckoning began).
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import type { ParseContext } from "../../src/command/context.ts";
import { parseClause } from "../../src/command/lexicon.ts";
import { normalise } from "../../src/command/normalise.ts";
import { formatLat, formatLon, toLatLon } from "../../src/core/geo.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { runTo } from "../../src/time/controller.ts";

const CTX: ParseContext = { presets: ["topsails"], marks: [], vessels: [] };

function play(): Session {
  return createSession(SCENARIOS["out-and-back"]!.create(1), { scenario: "out-and-back", seed: 1, autoPause: "off" });
}
const say = (s: Session, l: string) => execute(s, l).join("\n");
const run = (s: Session, seconds: number) => { const w = s.clock.world; const end = w.t + seconds; while (w.t < end - 1e-9) { runTo(s.clock, Math.min(end, w.t + 30)); tick(s, 0); } };

describe("what's our position? (T5)", () => {
  it("is read by the lexicon as a question for the master", () => {
    for (const line of ["what's our position?", "where are we?", "what is our position", "our position, master?", "where are we by account?"]) {
      expect(parseClause(normalise(line).text, CTX), line).toEqual({ status: "exact", intent: { kind: "ask", about: "position" } });
    }
  });

  it("at the start the master gives the latitude and longitude by account, at her departure", () => {
    const s = play();
    const out = say(s, "what's our position?");
    expect(out).toMatch(/^Master: By account, sir, \d+°\d\d′N, \d+°\d\d′W, at our departure\.$/m);
  });

  it("under way he says how far she has run and how it bears from her departure, from his reckoning and not the truth", () => {
    const s = play();
    say(s, "steer south");
    run(s, 1200);
    const w = s.clock.world;
    // Put his reckoning a mile and a half north of the truth: the answer follows the reckoning.
    w.reckoned!.y += 1.5 * NAUTICAL_MILE;
    const out = say(s, "where are we?");
    const by = toLatLon(w.origin, { x: w.reckoned!.x, y: w.reckoned!.y });
    expect(out).toContain(`By account, sir, ${formatLat(by.lat)}, ${formatLon(by.lon)}`);
    expect(out).toMatch(/\d+\.\d miles [NESW][NESWbyt ]* of our departure at \d\d:\d\d\./);
  });

  it("after a fix by cross bearings he reckons from the fix, and names the marks it was taken on", () => {
    const s = play();
    run(s, 60);
    const w = s.clock.world;
    const [a, b] = w.objects.filter((o) => !o.motion).slice(0, 2);
    w.reckoned!.fix = { t: w.t, x: w.reckoned!.x - 300, y: w.reckoned!.y - 900, marks: [a!.id, b!.id], doubt: 185 };
    const out = say(s, "what's our position?");
    expect(out).toMatch(/miles [NESW][NESWbyt ]* of the fix at \d\d:\d\d by cross bearings on /);
    expect(out).toContain(a!.name!);
    expect(out).toContain(b!.name!);
  });
});
