/**
 * Shut in among the sands over low water (docs/design/the-pilots-channel.md, "The field gun"; the user, 2026-12-29): she is found, a field-piece comes down to the beach,
 * and she is hulled until she is out of its reach, or lost. Played with the captain's orders, at fixed seeds.
 */
import { describe, expect, it } from "vitest";
import { channelNight } from "../../src/cli/channel-night.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { drawHours, fieldPiece, FIELD_PIECE, gunsBearing } from "../../src/orders/field-gun.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours } from "../../src/orders/world.ts";
import { harmOf, seenThereWords } from "../../src/present/shut-in-words.ts";
import { sweepsState } from "../../src/orders/sweeps.ts";
import { timeToWeighWords } from "../../src/present/sand-words.ts";
import { keptGame } from "../support/kept.ts";

const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;

/** At anchor in the pool on the pilot's line, or at a place by the line with her head to the wind, darkened, the four landed. */
function inThePool(seed: number, t: number, [along, off]: readonly [number, number] = [0, 0]): Session {
  const w = pilotsLevel(seed), me = ours(w);
  const s = createSession(w, { scenario: "pilots-channel", seed, autoPause: "normal" });
  execute(s, "lay off the entry for me"); delete w.channel!.planning;
  Object.assign(me.ship, onTheLine(along, off), { heading: along ? 259 : PILOTS_LINE + 180, u: 0, v: 0, r: 0 }); w.t = t; delete w.reckoned; me.lights = "darkened";
  for (const x of Object.values(me.ship.sails)) x.stage = "furled";
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  execute(s, "let go the anchor");
  return s;
}

/** Run on to `until`, a yes or a no to each question by `answer`, and what the captain does of themselves by `act`. */
function playOn(s: Session, until: number, answer: (kind: string) => boolean, act?: (said: string) => string | undefined): string {
  const w = s.clock.world; let all = "", last = "";
  const say = (o: string) => { last = execute(s, o).join("\n"); all += `\n> ${o}\n${last}`; };
  for (let i = 0; i < 700 && !s.dayEnded && w.t < until; i++) {
    const q = w.officers.inquiry;
    if (q) say(answer(q.kind) ? "yes" : "no");
    const o = act?.(all); if (o) say(o);
    if (!s.dayEnded) say(`wait ${Math.max(0.5, Math.min(act ? 2 : 20, (until - w.t) / 60))}`);
  }
  return all;
}

/** Shut in, seen to for the morning, and left so until ten to two: the horseman has been, and the gun has not come. The hours in which nothing happens are passed over. */
const atTwo = keptGame(() => inThePool(1, at(19, 25)), (s) => {
  const w = s.clock.world, no = () => false;
  let said = playOn(s, at(20, 5), (k) => k === "tide-lost");
  w.t = at(22, 50); said += playOn(s, at(24, 20), no);
  w.t = at(25, 40); return said + playOn(s, at(25, 50), no);
});

describe("shut in over low water", () => {
  it("the hours come from dice of their own, within the plan's bounds, and nothing is drawn from the world's", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const w = pilotsLevel(seed), low = at(23, 37), before = JSON.stringify(w.rng), g = drawHours(w, low);
      expect(JSON.stringify(w.rng)).toBe(before);
      expect(g.found).toBeGreaterThanOrEqual(at(23, 9)); expect(g.found).toBeLessThanOrEqual(at(23, 51));
      expect(g.opens).toBeGreaterThan(at(26, 5)); expect(g.opens).toBeLessThan(at(27, 55));
      expect(g.team).toBeLessThan(g.opens);
    }
  });

  it("she is found about low water, and told so; the four hours before the gun are told as they pass", () => {
    const { s, played } = atTwo(), w = s.clock.world;
    expect(played).toMatch(/The night goes on, and she is yours till the morning tide/);
    expect(played).toMatch(/\[23:\d\d\] Officer of the watch: .*lanterns/i);
    expect(played).toMatch(/Ashby.*horseman.*gallop.*Erquy for a gun/);
    expect(w.channel!.night).toMatchObject({ sat: true, dug: true });
    expect(fieldPiece(w)).toBeUndefined();
    expect(s.dayEnded).toBeFalsy(); expect(channelNight(s)).toBeNull();
  }, 120_000);

  it("a captain who does nothing is hulled, more and more as the light comes, and lost", () => {
    const { s } = atTwo(), w = s.clock.world, dark = playOn(s, at(29, 30), () => false), night = harmOf(w)!.hits;
    expect(dark).toMatch(/Ashby.*horses.*field-piece.*about \w+ hundred.* yards off/); expect(dark).toMatch(/A flash on the beach, sir/);
    expect(dark).not.toMatch(/knock it about|spring on the cable\?/);
    expect(night).toBeGreaterThan(2);
    const b = fieldPiece(w)!; expect(Math.hypot(b.x - ours(w).ship.x, b.y - ours(w).ship.y)).toBeLessThan(FIELD_PIECE.field!.reach);
    const often = night / (w.t - b.opened!), since = (w.t = at(30, 45)); // as before, to the light
    const light = playOn(s, at(32), () => false), harm = harmOf(w)!;
    expect((harm.hits - night) / (w.t - since)).toBeGreaterThan(often); expect(harm.wounded).toBeGreaterThan(harm.killed); expect(harm.killed).toBeGreaterThan(0);
    expect(s.dayEnded).toBe(true); expect(w.channel!.night!.lost).toBe("daylight");
    expect(light).toMatch(/is lost/); expect(light).not.toMatch(/on for the night/); expect(light).toMatch(/hulled/); expect(light).not.toMatch(/battery in the bay|guard doubled/);
    expect(channelNight(s)).toMatchObject({ landed: true, lost: true });
  }, 240_000);

  it("one who weighs for the first water, and steers as they are told, is out of its reach, hurt, and stands out to sea", () => {
    const { s } = atTwo(), w = s.clock.world, me = ours(w); let weighed = false, sail = false, hinted = 0;
    const said = playOn(s, at(30), (k) => { if (k === "time-to-weigh") weighed = true; return true; }, (all) => {
      if (weighed) { weighed = false; sail = true; return "steer north by west"; }
      if (sail) { sail = false; hinted = all.length; return "set topsails"; }
      if (byTheLine(me.ship).along < -2600) return "stand out to sea";
      const h = hinted ? [...all.slice(hinted).matchAll(/\((steer [^)]*)\)/g)].at(-1) : undefined; if (h) hinted = all.length;
      return h?.[1];
    });
    expect(said).toMatch(/Penhallow.*no marks to go out by.*Shall I send her\?/); // told no in the evening, he asks again
    expect(said).toMatch(/There'll be water on the bar from four o'clock.*Shall we weigh\?/); expect(said).toMatch(/out of reach of that gun/);
    const harm = harmOf(w)!; expect(harm.hits).toBeGreaterThan(0); expect(harm.hits).toBeLessThan(15);
    expect(s.dayEnded).toBe(true); expect(w.t).toBeLessThan(at(29)); expect(w.channel!.night!.lost).toBeUndefined();
    expect(said).toMatch(/lay on the sand from eight o'clock/); expect(said).toMatch(/She was hulled \w+ times?/); expect(said).not.toMatch(/log .*(gun|sand|hulled)/);
    expect(channelNight(s)).toMatchObject({ landed: true, shelled: true, ...(harm.killed ? { killed: harm.killed } : {}), ...(harm.wounded ? { wounded: harm.wounded } : {}) });
  }, 240_000);
});

/** Riding to her anchor just inside the bar on the morning's ebb, the night on the sand behind her, she swings her stern on to the bank ten minutes before day; and is seen to, or left there. */
function byTheBar(heaves: boolean): { s: Session; said: string } {
  const s = inThePool(1, at(30, 45), [-1400, -5]), w = s.clock.world, me = ours(w); let said = "", sail = false, weighs = false;
  w.channel!.night = { low: at(23, 37), high: at(29, 46), sat: true, readied: [], dug: true, hove: true };
  const say = (o: string) => { const x = execute(s, o).join("\n"); said += `\n> ${o}\n${x}`; return x; };
  say("veer to forty fathoms");
  for (let i = 0; i < 20 && !me.ship.aground; i++) say("wait 1");
  expect(me.ship.aground).toBeTruthy(); expect(w.t).toBeLessThan(at(30, 54));
  while (!w.channel!.seen && w.t < at(30, 56)) say("wait 1");
  if (heaves) say("heave in"); // too late to be off by seven, when she was once given up for lost
  for (let i = 0; i < 60 && !s.dayEnded && w.t < at(31, 45); i++) {
    // As soon as she floats, and with the sweeps when the master asks for them; sail is set when she is over the bar.
    if (heaves && !me.ship.aground && me.crew.moored && !weighs) { weighs = true; say("weigh anchor"); }
    if (heaves && w.officers.inquiry) say("yes");
    if (!me.crew.moored && !sail && byTheLine(me.ship).along < -1600) { sail = true; say("set topsails"); }
    if (byTheLine(me.ship).along < -2200) say("stand out to sea");
    if (!s.dayEnded) say("wait 1");
  }
  return { s, said };
}

describe("on the sand when day breaks (the user, 2026-12-30)", () => {
  it("hove off, and out over the bar before the water leaves it, she has been seen there, and the coast is warned", () => {
    const { s, said } = byTheBar(true), w = s.clock.world;
    expect(w.channel!.night!.lost).toBeUndefined(); expect(s.dayEnded).toBe(true); expect(w.t).toBeLessThan(at(31, 45));
    expect(said.match(/Ashby.*We're on the sand yet, sir.*horseman.*Saint-Brieuc.*battery/g)).toHaveLength(1);
    expect(said).toMatch(/horseman.*by the road to Saint-Brieuc.*double guard/s);
    expect(channelNight(s)).toMatchObject({ landed: true, seen: true });
    // Outside in the daylight, with men on the beach yet, the pilot does not call her in again; and nobody speaks of a daylight still to come.
    expect(said).not.toMatch(/stand in for the entry|make for the entry|undefined/i); expect(said).not.toMatch(/by daylight|by the time that it is light/);
  }, 120_000);
  it("left there, she is lost as before", () => {
    const { s } = byTheBar(false); expect(s.clock.world.channel!.night!.lost).toBe("daylight"); expect(channelNight(s)).toMatchObject({ lost: true });
  }, 120_000);
  it("and afloat in the pool when it breaks, she has been seen as well, and he says so (the user, 2026-12-30)", () => {
    const s = inThePool(1, at(30, 50)), w = s.clock.world; w.channel!.night = { low: at(23, 37), high: at(29, 46), sat: true };
    const said = playOn(s, at(31), () => false); expect(ours(w).ship.aground).toBeFalsy(); expect(said).toMatch(/Day's breaking/); expect(said).not.toMatch(/on the sand yet/);
    expect(w.channel!.seen).toBe("afloat"); expect(said.match(/Ashby.*inside the sands yet.*horseman.*Saint-Brieuc.*battery/g)).toHaveLength(1);
    expect(seenThereWords(w).join(" ")).toMatch(/day before she was out over the bar/); expect(channelNight({ ...s, dayEnded: true })).toMatchObject({ seen: true, afloat: true });
  }, 60_000);
  it("outside the bar by then, she has not", () => {
    const s = inThePool(1, at(30, 50), [-3200, 0]), w = s.clock.world;
    playOn(s, at(31), () => false); expect(ours(w).ship.aground).toBeFalsy(); expect(w.channel!.seen).toBeUndefined();
  }, 60_000);
});

describe("out in time", () => {
  it("nobody finds her, and nothing is kept of a night on the sand", () => {
    const s = inThePool(1, at(18)), w = s.clock.world;
    playOn(s, at(18, 20), () => false);
    expect(w.channel!.night).toBeUndefined(); expect(fieldPiece(w)).toBeUndefined();
  }, 60_000);
});

describe("why she must weigh", () => {
  it("the first lieutenant says it with the question, once, though the pilot is aboard yet", () => {
    const s = inThePool(1, at(18, 48)), said = playOn(s, at(19, 12), () => false);
    expect(said.match(/one field-piece/g)).toHaveLength(1);
    expect(said).toMatch(/Ashby.*If it shuts on us.*dry sand by .*broadside.*field-piece.*fired into.*Shall we weigh\?/s);
  }, 60_000);
  it("but not where the sand will not dry about her", () => {
    expect(timeToWeighWords({ until: String(at(19, 16)) })).toMatch(/bar till .*Shall we weigh\?/); expect(timeToWeighWords({ until: String(at(19, 16)) })).not.toMatch(/field-piece/);
  });
});

/** Afloat again in the pool on the morning's flood, at quarters, the bar shut yet for half an hour and more, and the field-piece about to open: her head held out by the sweeps, or let swing to her anchor. */
function underTheGun(held: boolean, from = at(27, 23)): Session {
  const s = inThePool(2, from - 180), w = s.clock.world;
  w.channel!.night = { low: at(23, 37), high: at(29, 46), sat: true, readied: [], dug: true, hove: true, gun: { found: at(23, 30), horseman: at(23, 50), team: from, opens: from + 30, told: 2 } };
  execute(s, "beat to quarters"); execute(s, "veer to twenty fathoms"); execute(s, "wait 1");
  if (held) execute(s, "turn her head out");
  return s;
}
const offers = (said: string): number => said.match(/Ashby.*broadside.*Shall I/g)?.length ?? 0;

describe("her broadside turned to the field-piece (the user, 2026-12-30)", () => {
  it("held stern-on to it, the first lieutenant proposes it once, after the first shots; told no, he does not again", () => {
    const s = underTheGun(true), w = s.clock.world, said = playOn(s, at(27, 40), () => false, () => undefined);
    expect(gunsBearing(w, fieldPiece(w)!)).toBe(0);
    expect(said.indexOf("A flash on the beach")).toBeGreaterThan(0); expect(said.search(/Ashby.*broadside.*Shall I/)).toBeGreaterThan(said.indexOf("A flash on the beach"));
    expect(offers(said)).toBe(1);
  }, 60_000);

  it("yes: the sweeps turn her till the larboard guns bear, and the men at them go back to their guns; and she is hulled the less for it", () => {
    const fought = (yes: boolean) => {
      const s = underTheGun(true), w = s.clock.world; let fires = false;
      const said = playOn(s, at(28, 25), (k) => (yes && k === "broadside-offered") || k === "run-out", (all) => { if (yes && !fires && /bear on that field-piece\. The sweeps are coming in/.test(all)) { fires = true; return "fire on the field-piece as they bear"; } return undefined; });
      return { w, said, hits: fieldPiece(w)!.hits ?? 0 };
    };
    const turned = fought(true), lay = fought(false), me = ours(turned.w);
    expect(turned.said).toMatch(/Ashby.*round, sir, and nine of our guns/); expect(gunsBearing(turned.w, fieldPiece(turned.w)!)).toBe(9);
    expect(sweepsState(turned.w, me)).toBe("in"); expect(me.parties?.find((p) => p.id === "sweeps")?.from ?? {}).toEqual({});
    // Nor does the master ask at once to have her head turned out again.
    expect(offers(turned.said)).toBe(1);
    expect(turned.said.slice(turned.said.search(/Ashby.*broadside.*Shall I/), turned.said.indexOf("There'll be water on the bar"))).not.toMatch(/Penhallow.*(?:wrong way for going out|turn her head to north by west)/);
    expect(turned.hits).toBeLessThan(lay.hits); expect(fieldPiece(turned.w)!.down).toBeGreaterThan(0);
  }, 120_000);

  it("riding to her anchor she is swinging to it by herself, and he says nothing; nor of a ship aground", () => {
    const s = underTheGun(false), w = s.clock.world, said = playOn(s, at(27, 40), () => false, () => undefined);
    expect(gunsBearing(w, fieldPiece(w)!)).toBe(9); expect(offers(said)).toBe(0);
    const g = underTheGun(false, at(26, 30)); const fast = playOn(g, at(26, 50), () => false, () => undefined);
    expect(ours(g.clock.world).ship.aground).toBeTruthy(); expect(fast).toMatch(/A flash on the beach/); expect(offers(fast)).toBe(0);
  }, 120_000);
});
