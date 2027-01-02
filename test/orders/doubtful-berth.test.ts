/**
 * Brought to an anchor by a reckoning that the lead has just proved wrong (played 2027-01-02: twenty-eight fathoms by the deep-sea lead where the chart gave nine, and the
 * anchor was down in the same minute, a mile and a quarter short of the berth; the only night was lost waiting there). "We never punish the captain badly with false information",
 * and "obey, and warn once" (the user): he says what the lead gives and asks, before he lets go.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");
const down = (w: World) => tackleOf(ours(w)).some((a) => a.where === "down");
const asked = (w: World) => w.officers.inquiry?.kind === "doubtful-berth";
/** Nearly stopped so far along the pilot's line, and off the entry by the master's reckoning. */
function put(along: number): { w: World; s: Session } {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  w.t = (17 - 8) * 3600; // dark: by day he fixes her by the shore
  w.landWatch = { lastSeen: w.t, bearing: 185 }; delete w.reckoned;
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  say(s, "wait 0.1");
  const to = onTheLine(-2350), r = reckonedOf(w);
  w.reckoned!.x += to.x - r.x; w.reckoned!.y += to.y - r.y;
  return { w, s };
}
const till = (s: Session, done: (w: World) => boolean, turns = 60) => { let all = ""; for (let i = 0; i < turns && !done(s.clock.world); i++) all += `${say(s, "wait 1")}\n`; return all; };
/** The deep-sea lead cast, and then the berth ordered. */
function wrong(): { w: World; s: Session; said: string } { const { w, s } = put(-4800); say(s, "get a cast of the deep-sea lead"); till(s, (x) => !ours(x).deepSea); say(s, "anchor outside the sands"); return { w, s, said: till(s, (x) => asked(x) || down(x)) }; }

describe("the lead against the place he has her in", () => {
  it("before he lets go he says what it gives and what the chart gives there, and asks; and names neither the entry nor the pool", () => {
    const { w, said } = wrong();
    expect(down(w)).toBe(false); expect(asked(w)).toBe(true);
    expect(said).toMatch(/Master\): Before I let go.*the lead gives (?:twenty|thirty)[a-z-]* fathoms.*the chart (?:nine|ten|eleven).*not where I have her.*anchor here; or stand on/); expect(said.split("\n").find((l) => /not where I have her/.test(l))).not.toMatch(/entry|pool|bar\b/);
  });
  it("a cast on its way down is waited for, and then he asks", () => {
    const { w, s } = put(-4800); say(s, "anchor outside the sands"); say(s, "get a cast of the deep-sea lead");
    till(s, (x) => asked(x) || down(x)); expect(down(w)).toBe(false); expect(asked(w)).toBe(true);
  });
  it("told to anchor here, or given the order again, he obeys, and asks no more", () => {
    for (const order of ["anchor here", "yes", "let go the anchor", "anchor outside the sands"]) { const { w, s } = wrong(); say(s, order); const said = till(s, down, 10); expect(down(w), order).toBe(true); expect(said, order).not.toMatch(/not where I have her/); }
  });
  it("told to stand on, he takes her in by the lead, and anchors in the water that the chart gives there", () => {
    const { w, s } = wrong(), was = depthAt(w, ours(w).ship) / FATHOM; expect(say(s, "stand on")).toMatch(/lead.*fathoms/);
    const said = till(s, down, 90); expect(said).not.toMatch(/not where I have her/); expect(down(w)).toBe(true);
    const now = depthAt(w, ours(w).ship) / FATHOM; expect(now).toBeLessThan(was / 2); expect(now).toBeGreaterThan(6);
  });
  it("moved on his chart by the lead before he asks, he looks for the water of the berth she was sent to, and not for that of the place he has her in now", () => {
    const { w, s } = put(-4800); say(s, "anchor outside the sands"); say(s, "get a cast of the deep-sea lead");
    const to = onTheLine(-3500), r = reckonedOf(w); w.reckoned!.x += to.x - r.x; w.reckoned!.y += to.y - r.y;
    till(s, (x) => asked(x) || down(x)); expect(asked(w)).toBe(true); expect(say(s, "stand on")).toMatch(/when it gives (?:eight|nine|ten) fathoms/);
  });
  it("the lead agreeing, he lets go and asks nothing", () => { const { w, s } = put(-2350); say(s, "get a cast of the deep-sea lead"); till(s, (x) => !ours(x).deepSea); say(s, "anchor outside the sands"); till(s, (x) => asked(x) || down(x)); expect(down(w)).toBe(true); });
  it("anchored there by his order, they do not say that the friends' light should be seen from there", () => {
    const { w, s } = wrong(); say(s, "anchor here"); till(s, (x) => !!ours(x).crew.moored && !ours(x).comingTo);
    w.t = (17 - 8) * 3600 + 50 * 60; ours(w).lights = "darkened"; expect(levelStep(w)!.remind).toMatch(/No light yet.*by the lead/); expect(levelStep(w)!.remind).not.toMatch(/we should see it/);
  });
});
