/**
 * "Proceed one mile" keeps her doing what she is doing (T266, the user's play of the pilot's channel, 2026-12-28): close-hauled he was
 * told that she would not lie the course she was on. The run is measured beside whatever is in hand, and ends none of it.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { perceive } from "../../src/present/view.ts";
import { frigateAtSea, hoyUnderWay } from "../orders/support.ts";

const sea = (o: Parameters<typeof frigateAtSea>[0] = {}): Session => createSession(frigateAtSea({ preset: "plain sail", heading: 65, speedKn: 6, ...o }), { autoPause: "off" });
const say = (s: Session, line: string): string => execute(s, line).join("\n");
/** Step her until something is said that matches, or so many minutes. */
function until(w: World, said: RegExp, minutes = 40): string {
  for (let i = 0; i < minutes * 120; i++) for (const e of stepWorld(w)) { const x = describeEvent(e, w); if (x && said.test(x)) return x; }
  return "";
}
/** Full and by with the wind north, and headed a hair inside what she lies: as the user's ship was. */
function byTheWind(): Session {
  const s = sea();
  say(s, "full and by");
  until(s.clock.world, /Full and by, sir/);
  ours(s.clock.world).ship.heading = 58;
  return s;
}

describe("proceed for a distance or a time (T266)", () => {
  it("full and by: she keeps full and by for a mile, with no question of the wind, and he says when it is run", () => {
    const s = byTheWind(), w = s.clock.world, helm = { ...ours(w).crew.helm.order };
    expect(say(s, "proceed 1 mile")).toBe("Master: Aye aye, sir: full and by for a mile.");
    expect(w.officers.inquiry).toBeNull();
    expect(ours(w).crew.helm.order).toEqual(helm);
    const { x, y } = ours(w).ship;
    expect(until(w, /run our/)).toBe("Master: We've run our mile, sir. Full and by on the larboard tack.");
    expect(Math.hypot(ours(w).ship.x - x, ours(w).ship.y - y) / NAUTICAL_MILE).toBeCloseTo(1, 1);
    expect(ours(w).crew.helm.order).toEqual(helm);
  });

  it("a course steered is kept, and named", () => {
    const s = sea({ heading: 90 });
    say(s, "steer east");
    expect(say(s, "keep going for 2 miles")).toBe("Master: Aye aye, sir: E for two miles.");
    expect(say(s, "hold this course for a mile")).toBe("Master: Aye aye, sir: E for a mile.");
    expect(until(s.clock.world, /run our/)).toBe("Master: We've run our mile, sir. Steady on E.");
    // The later distance took the earlier one's place.
    expect(until(s.clock.world, /run our/, 30)).toBe("");
  });

  it("this tack, and a time", () => {
    const s = byTheWind(), w = s.clock.world;
    expect(say(s, "stay on this tack for half a mile")).toBe("Master: Aye aye, sir: full and by for half a mile.");
    expect(say(s, "carry on for ten minutes")).toBe("Master: Aye aye, sir: full and by for ten minutes.");
    const t = w.t;
    expect(until(w, /minutes, sir/)).toBe("Master: That's ten minutes, sir. Full and by on the larboard tack.");
    expect(w.t - t).toBeCloseTo(600, 0);
  });

  it("full and by for a distance, ordered so", () => {
    const s = sea();
    expect(say(s, "full and by for a mile")).toBe("Master: Full and by for a mile, sir.");
    expect(until(s.clock.world, /run our/)).toMatch(/^Master: We've run our mile, sir\. Full and by/);
  });

  it("the status and the orders say that it is in hand, and `next` waits for it", () => {
    const s = byTheWind();
    say(s, "proceed 1 mile");
    expect(perceive(s.clock.world).order).toMatch(/for a mile/);
    expect(say(s, "orders")).toMatch(/To go on as she is for a mile, ordered [\d:]+: .*run/);
    expect(say(s, "next")).toMatch(/We've run our mile/);
  });

  it("another order for the helm ends it; sail does not; belay does", () => {
    const s = byTheWind(), w = s.clock.world;
    say(s, "proceed 1 mile");
    say(s, "set the topsails");
    expect(ours(w).keepOn).toBeDefined();
    say(s, "steer south");
    expect(ours(w).keepOn).toBeUndefined();
    say(s, "proceed 1 mile");
    expect(say(s, "belay that")).toMatch(/Belay the run of a mile, aye aye, sir/);
    expect(ours(w).keepOn).toBeUndefined();
  });

  it("then the next order", () => {
    const s = byTheWind(), w = s.clock.world;
    expect(say(s, "proceed 1 mile, then tack")).toBe("Master: Aye aye, sir: full and by for a mile. Then come about.");
    // Another distance before it is run: what was to follow follows it still.
    expect(say(s, "proceed 3 cables")).toBe("Master: Aye aye, sir: full and by for three cables. Then come about.");
    expect(until(w, /run our/)).toMatch(/Now come about\.$/);
    expect(ours(w).crew.manoeuvre?.kind).toBe("tack");
  });
});

describe("a course with a distance that she will not lie (T266)", () => {
  it("yes to full and by keeps the distance", () => {
    const s = sea(), w = s.clock.world;
    expect(say(s, "steer 030 for 1 mile")).toMatch(/Shall I keep her so, sir\?$/);
    expect(say(s, "yes")).toMatch(/for a mile/);
    expect(until(w, /run our/)).toMatch(/^Master: We've run our mile, sir\. Full and by/);
  });

  it("one that rounds to the nearest she lies is taken without asking, distance and all", () => {
    // The nearest she lies is 67 degrees, ENE: so is 063.
    const said = say(sea({ windFrom: 5, heading: 75 }), "steer 063 for 1 mile");
    expect(said).not.toMatch(/Shall I/);
    expect(said).toMatch(/for a mile/);
  });
});

describe("proceed, with something else the matter (T266)", () => {
  it("hove to: he fills away and stands on for the distance; for a time she lies as she is", () => {
    const s = sea(), w = s.clock.world;
    say(s, "heave to");
    until(w, /Hove to/i);
    expect(say(s, "carry on for ten minutes")).toBe("Master: Aye aye, sir: she'll lie to for ten minutes.");
    expect(ours(w).crew.manoeuvre?.kind).toBe("heave-to");
    expect(say(s, "proceed 1 mile")).toBe("Master: Aye aye, sir: I'll fill away, and keep her full and by for a mile.");
    expect(until(w, /run our/)).toMatch(/We've run our mile/);
  });

  it("at anchor there is no course to keep, and he says so; for a time she rides as she is", () => {
    const s = sea({ speedKn: 0 }), w = s.clock.world;
    ours(w).crew.moored = true;
    expect(say(s, "proceed 1 mile")).toBe("Master: We're riding to our anchor, sir, and going nowhere. Weigh, and give me a course, and I'll run it.");
    expect(ours(w).keepOn).toBeUndefined();
    expect(say(s, "carry on for ten minutes")).toBe("Master: Aye aye, sir: she'll ride as she is for ten minutes.");
  });

  it("coming to an anchor, and weighing it: what stands in the way is what is so", () => {
    const s = createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "off" }), w = s.clock.world;
    say(s, "anchor here");
    expect(say(s, "proceed 1 mile")).toMatch(/I'm bringing her to an anchor, sir, as you ordered\./);
    until(w, /Veered to/);
    expect(say(s, "proceed 1 mile")).toMatch(/We're riding to our anchor, sir/);
    say(s, "weigh anchor");
    expect(say(s, "proceed 1 mile")).toMatch(/The anchor's not up yet, sir\./);
  });

  it("the user's own game: a few minutes after tacking in the pilot's channel", () => {
    const s = createSession(pilotsLevel(8549), { scenario: "pilots-channel", seed: 8549, autoPause: "off" });
    say(s, "full and by on the larboard tack");
    say(s, "wait 5");
    say(s, "tack");
    say(s, "wait 4");
    for (let i = 0; i < 2; i++) expect(say(s, "proceed 1 mile")).toMatch(/: Aye aye, sir: full and by for a mile\.$/);
  });

  it("bound for a vessel: he goes on, and says so", () => {
    const s = sea({ heading: 90 }), w = s.clock.world;
    hoyUnderWay(w, { x: 3000, y: 0, course: 90, kn: 4 });
    say(s, "keep station two cables astern of the hoy");
    const order = ours(w).order;
    expect(order?.status).toBe("active");
    expect(say(s, "proceed 1 mile")).toMatch(/^Master: Aye aye, sir\. I'll .*the hoy.*, as you ordered, and tell you when we've run a mile\.$/);
    expect(ours(w).order).toBe(order);
    expect(until(w, /run our/)).toMatch(/^Master: We've run our mile, sir\. I'm still to .*the hoy/);
    expect(ours(w).order).toBe(order);
  });

  it("working up to a mark, told to stay on this tack: he does, and then goes on working up to the same mark", () => {
    const s = sea(), w = s.clock.world;
    say(s, "beat to the north 5 miles");
    const mark = { ...(ours(w).crew.task as { mark: { x: number; y: number } }).mark };
    until(w, /never/, 5);
    while (ours(w).crew.manoeuvre) stepWorld(w);
    expect(say(s, "stay on this tack for half a mile")).toMatch(/^Master: Full and by for half a mile, sir\..* Then beat to N, 5 miles\.$/);
    expect(until(w, /run our/)).toMatch(/^Master: We've run our half mile, sir\..* Now beat to N, 5 miles\.$/);
    expect((ours(w).crew.task as { mark: { x: number; y: number } }).mark).toEqual(mark);
  });

  it("going about: the tack is finished", () => {
    const s = byTheWind(), w = s.clock.world;
    say(s, "tack");
    expect(say(s, "proceed 1 mile")).toBe("Master: Aye aye, sir. I'll come about, as you ordered, and tell you when we've run a mile.");
    expect(ours(w).crew.manoeuvre?.kind).toBe("tack");
    expect(until(w, /run our/)).toBe("Master: We've run our mile, sir. Full and by on the starboard tack.");
  });

  it("in irons, he gets her under way first", () => {
    const s = sea({ heading: 0, speedKn: 0 }), w = s.clock.world;
    expect(say(s, "proceed 1 mile")).toMatch(/^Master: .*under way|^Master: .*box her off/i);
    expect(until(w, /run our/, 60)).toMatch(/We've run our mile/);
  });
});
