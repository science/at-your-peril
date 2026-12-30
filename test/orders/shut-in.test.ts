/**
 * Shut in among the sands over low water (docs/design/the-pilots-channel.md, "The field gun"; the user, 2026-12-29): she is found, a field-piece comes down to the beach,
 * and she is hulled until she is out of its reach, or lost. Played with the captain's orders, at fixed seeds.
 */
import { describe, expect, it } from "vitest";
import { channelNight } from "../../src/cli/channel-night.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { drawHours, fieldPiece, FIELD_PIECE } from "../../src/orders/field-gun.ts";
import { ours } from "../../src/orders/world.ts";
import { harmOf } from "../../src/present/shut-in-words.ts";
import { timeToWeighWords } from "../../src/present/sand-words.ts";
import { keptGame } from "../support/kept.ts";

const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;

/** At anchor in the pool on the pilot's line, darkened, the four landed. */
function inThePool(seed: number, t: number): Session {
  const w = pilotsLevel(seed), me = ours(w);
  const s = createSession(w, { scenario: "pilots-channel", seed, autoPause: "normal" });
  execute(s, "lay off the entry for me"); delete w.channel!.planning;
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 }); w.t = t; delete w.reckoned; me.lights = "darkened";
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
    expect(channelNight(s)).toMatchObject({ landed: true, ...(harm.killed ? { killed: harm.killed } : {}), ...(harm.wounded ? { wounded: harm.wounded } : {}) });
  }, 240_000);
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
