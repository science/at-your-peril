/**
 * Three nights to land them in, and no night better than another (the user, 2026-12-26): "if the captain screws up the navigation, he can head
 * out to sea and try again the next day. So he gets three tries (no pressure to land on any particular day, and if the land party doesn't get a
 * signal back by 9pm they leave for the night)".
 */
import { describe, expect, it } from "vitest";
import { LANDING_NIGHTS, landingLevel, type LandingNight } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { lanternLit, showLight } from "../../src/orders/lanterns.ts";
import { knownPoint } from "../../src/orders/dead-reckoning.ts";
import { ours } from "../../src/orders/world.ts";

const NINE = 13 * 3600;
/** Darkened a mile and a quarter off the cove at `t`, the master knowing it. */
function off(t: number, night: LandingNight = 28, hour: "flood" | "middle-watch" = "flood") {
  const s = createSession(landingLevel(1, night, hour), { scenario: "landing", seed: 1, autoPause: "normal" }), w = s.clock.world, me = ours(w).ship;
  w.officers.silenced.push("cables-unbent", "could-carry-more", "sound-in", "anchor-to-wait", "setting-down", "buoy-offered", "call-offered", "stand-in-offered");
  const say = (l: string) => execute(s, l).join("\n");
  say("darken ship"); w.service!.surfTold = true; w.service!.planTold = true;
  me.x = 0; me.y = 1.2 * 1852 - 700; me.u = me.v = 0; Object.assign(w.reckoned!, { x: me.x, y: me.y }); knownPoint(w, 185, { kind: "fix" });
  w.t = t; w.sky = undefined;
  return { s, w, say, light: w.lanterns![0]! };
}
/** Run on, a minute at a time, till something is asked of him or `most` minutes are gone. */
const run = (p: ReturnType<typeof off>, most: number) => { let said = ""; for (let i = 0; i < most && !p.w.officers.inquiry; i++) said += `${p.say("wait 1")}\n`; return said; };

describe("the three nights are alike", () => {
  it("the 28th, the 29th and the 30th have one weather, and each is its own date", () => {
    expect(LANDING_NIGHTS[30]).toEqual(LANDING_NIGHTS[28]);
    expect(([28, 29, 30] as const).map((n) => new Date(landingLevel(1, n).epoch!).getUTCDate())).toEqual([28, 29, 30]);
  });

  it("left on the first or the second he is told of no worse night to come, and is not asked if he means it", () => {
    for (const night of [28, 29] as const) {
      const p = off(NINE - 7200, night), said = p.say("come back tomorrow");
      expect(said).toMatch(/stand her out to sea/); expect(said).not.toMatch(/better night|all same|glass/);
      expect(said).toMatch(/They'll go home at nine, sir, and come down again tomorrow night/);
      expect(p.w.service).toMatchObject({ ended: "refused" }); expect(p.w.service!.unsignalled).toBeUndefined();
    }
  });

  it("the third is the last, and he is asked if he means it", () => {
    const p = off(NINE - 7200, 30);
    expect(p.say("come back tomorrow")).toMatch(/Master: This is the last of the three nights, sir: they'll not come down again\. Shall we give it up all the same\?/);
    expect(p.w.service!.ended).toBeUndefined();
    const said = p.say("yes"); expect(p.w.service!.ended).toBe("refused"); expect(said).not.toMatch(/tomorrow/); expect(said).toMatch(/the landing is given up/);
  });
});

describe("the friends go home at nine, with no light from us", () => {
  it("their light shows to nine and not after; one light from us, and they wait for the boat past it", () => {
    const l = { ...landingLevel(1, 28).lanterns![0]! };
    expect(lanternLit(l, NINE - 600)).toBe(true); expect(lanternLit(l, NINE)).toBe(false); expect(lanternLit(l, NINE + 600)).toBe(false);
    const p = off(NINE - 700); run(p, 4); p.say("answer with one light"); expect(p.light.answer).toBe(1);
    p.w.t = NINE + 1800;
    expect(p.say("land the passengers")).not.toMatch(/gone home/);
  });

  it("seen and not answered by nine, the first lieutenant says so and asks; yes stands her out for another night", () => {
    const p = off(NINE - 700), said = run(p, 20);
    expect(p.light.watch?.reported).toBe(3);
    expect(said).toMatch(/First lieutenant: It's nine o'clock, sir, and we never answered their light: they'll have gone home for the night\. Shall we stand out, and come back tomorrow night\?/);
    expect(p.s.clock.paused).toBe(true);
    expect(p.say("yes")).toMatch(/stand her out to sea/);
    expect(p.w.service).toMatchObject({ ended: "refused" }); expect(p.w.service!.unsignalled).toBeUndefined();
  });

  it("never seen, he says that; told no, he does not ask again, and there is nobody to land them to nor to answer", () => {
    const p = off(NINE - 60); p.light.hushed = Infinity;
    expect(run(p, 5)).toMatch(/It's nine o'clock, sir, and we've not had their light: they'll have gone home for the night\./);
    p.say("no"); expect(run(p, 15)).not.toMatch(/nine o'clock/);
    expect(p.say("land the passengers")).toMatch(/First lieutenant: It's past nine, sir, and their friends have gone home: there's nobody to land them to\. \(come back tomorrow\)/);
    expect(p.w.shoreParties![0]!.where).toBe("ship");
    expect(p.say("answer the light")).not.toMatch(/Aye aye/); expect(showLight(p.w, 1)).toEqual({ shown: false });
    expect(p.say("what are we waiting for?")).toMatch(/gone home/);
  });

  it("on the last night there is no tomorrow in it", () => {
    const p = off(NINE - 700, 30), said = run(p, 20);
    expect(said).toMatch(/they'll have gone home, and this was the last of the three nights\. Shall we stand out to sea\?/); expect(said).not.toMatch(/tomorrow/);
  });

  it("by daylight with their light seen and no answer made, nobody was left waiting; with one light shown and no boat, they were", () => {
    for (const answer of [undefined, 1] as const) {
      const p = off(NINE + 60); p.light.watch = { group: 1, seen: 3, lit: false, told: true, reported: 3, at: NINE - 700, bearing: 180 };
      if (answer) Object.assign(p.light, { answer, answered: NINE - 600 });
      p.w.officers.enabled = false; p.w.service!.dark = true; ours(p.w).ship.y += 6000; p.w.t = 24 * 3600 - 600; p.w.sky = undefined; p.say("wait 1");
      expect(p.w.service!.ended).toBe("not-landed"); expect(!!p.w.service!.unsignalled).toBe(!!answer);
    }
  });
});

describe("one in the morning, settled at the council", () => {
  it("they were shown one light before nine, and wait: their light shows on, and to leave them then wants two", () => {
    const p = off(16 * 3600, 28, "middle-watch");
    expect(lanternLit(p.light, 15.5 * 3600)).toBe(true);
    run(p, 12); expect(p.light.watch?.reported).toBe(3);
    expect(p.say("come back tomorrow")).toMatch(/They'll wait on that beach all night for us/);
  });
});
