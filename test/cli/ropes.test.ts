/** The ropes between two ships, ordered through the REPL (holds.ts; boarding-while-fighting.md, B4), and the hoy's grapnels as they were. */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { holdsOf } from "../../src/orders/holds.ts";
import { ours } from "../../src/orders/world.ts";

const OPTS = { seed: 1, autoPause: "off", station: null, save: null, par: false } as const;
function game(level: string, boarding: boolean): Session {
  const r = startLevel(level, { ...OPTS, ...(boarding ? { boarding: true } : {}) });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** The Vigilante put close alongside us to starboard, with our way. */
function alongside(s: Session, gap: number): void {
  const w = s.clock.world, me = ours(w), v = w.ships.find((x) => x.id === "vigilante")!, h = (me.ship.heading * Math.PI) / 180, out = (me.cls.hull.beam + v.cls.hull.beam) / 2 + gap;
  Object.assign(v.ship, { heading: me.ship.heading, u: me.ship.u, v: me.ship.v, r: 0, x: me.ship.x + Math.cos(h) * out, y: me.ship.y - Math.sin(h) * out });
}

describe("the ropes between two ships, with --boarding", () => {
  it("grapnels, a lashing and cutting clear are ordered in words, and each says what stands in its way", () => {
    const s = game("first-command", true);
    expect(say(s, "grapnels")).toMatch(/There's no ship near enough, sir|too far off for the grapnels/);
    expect(say(s, "cut her clear")).toMatch(/no ship near enough|Nothing holds us/);
    alongside(s, 0.4);
    expect(say(s, "grapnels")).toMatch(/Grapnels away, sir!/);
    expect(say(s, "lash her bowsprit to the mainmast")).toMatch(/no bowsprit lying over the rail/);
    expect(say(s, "lash her alongside")).toMatch(/It'll take a minute/);
    expect(s.clock.world.holds!.work.map((x) => x.what)).toEqual(["grapnels", "lash"]);
    expect(say(s, "cut her clear")).toMatch(/Cut her clear, aye aye, sir!/);
    expect(s.clock.world.holds!.work).toHaveLength(0);
  });

  it("without the option nothing of it is done", () => {
    const s = game("first-command", false);
    alongside(s, 0.4);
    expect(say(s, "lash her alongside")).toMatch(/no gear ready/);
    expect(say(s, "grapnels")).toMatch(/nothing to grapple/);
    expect(s.clock.world.holds).toBeUndefined();
  });

  it("the hoy keeps her own grapnels, with the option or without", () => {
    const s = game("hoy", true);
    expect(say(s, "grapple her")).toMatch(/not alongside yet/);
    expect(holdsOf(s.clock.world, "hoy")).toHaveLength(0);
  });
});
