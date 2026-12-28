/**
 * Mission 2 played by a captain who knows nothing of the sea (T218): he asks "what do I do now?", does what the first
 * lieutenant says in brackets, says yes to his officers, and waits. The user's UAT found the landing "far from playable":
 * each night has to be won by the officers' own guidance.
 */
import { describe, expect, it } from "vitest";
import { doAsTold } from "../../scripts/plain-captain.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";

function play(level: "landing" | "pickup" | "raid" | "raid-night", seed: number, night?: number) {
  const r = startLevel(level, { seed, autoPause: "normal", station: null, save: null, replay: null, damage: null, ...(night ? { night } : {}), par: false } as Parameters<typeof startLevel>[1]);
  if ("error" in r) throw new Error(r.error);
  const s = r.session, w = s.clock.world, lines: string[] = [];
  doAsTold(s, (line) => { const said = execute(s, line).join("\n"); lines.push(`> ${line}`, said); return said; });
  return { s, w, lines };
}

describe("a captain who knows nothing of the sea, doing as he is told", () => {
  it("lands the passengers on the 29th", { timeout: 300_000 }, () => {
    const p = play("landing", 1, 29);
    expect(p.lines.filter((l) => /don't understand/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("landed");
    expect(p.s.dayEnded).toBe(true);
  });
  // Seed 8 on the 29th: the master has her nearer than she is, and she raises the friends' light a signal and more late (light-lost.ts).
  it("raises the light late, the master doubting his distance for it, and lands them all the same", { timeout: 300_000 }, () => {
    const p = play("landing", 8, 29), said = p.lines.join("\n").split("\n");
    const doubt = said.findIndex((l) => /It's only now come in sight, sir, and such a light carries two miles and a half/.test(l)), light = said.findIndex((l) => /Three flashes/.test(l));
    expect(light).toBeGreaterThan(-1);
    expect(doubt).toBeGreaterThan(light);
    expect(said.filter((l) => /We've lost their light/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("landed");
  });
  // Seed 26 on the 29th: a mile and a half farther off than the master has her. Told to stand in closer, she was hove to at the same place all evening (found at seed 12).
  it("feels in by the lead for a light that is late, and raises it", { timeout: 300_000 }, () => {
    const p = play("landing", 26, 29), said = p.lines.join("\n").split("\n");
    const why = said.findIndex((l) => /There's no bottom with the hand line, so we may be farther off than we think.*\(take us closer to the land\)/.test(l)), light = said.findIndex((l) => /Three flashes/.test(l));
    expect(why).toBeGreaterThan(-1);
    expect(light).toBeGreaterThan(why);
    expect(p.w.service!.ended).toBe("landed");
  });
  it("lands them on the 28th, no worse a night than the 29th", { timeout: 300_000 }, () => {
    const p = play("landing", 3, 28);
    expect(p.lines.filter((l) => /don't understand/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("landed");
    expect(p.s.dayEnded).toBe(true);
  });
  it("takes them off at the pickup", { timeout: 300_000 }, () => {
    const p = play("pickup", 2);
    expect(p.lines.filter((l) => /don't understand/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("taken-off");
    expect(p.s.dayEnded).toBe(true);
  });
  // He was told to heave to where he lay hove to, four miles off, and lay there until the night was gone (T242, P7).
  it("puts the party ashore at Erquy, by day and by night, and the raid is made", { timeout: 300_000 }, () => {
    for (const level of ["raid", "raid-night"] as const) {
      const p = play(level, 1);
      expect(p.lines.filter((l) => /don't understand/.test(l)), level).toEqual([]);
      expect(p.w.raid, level).toBeDefined();
      expect(p.s.dayEnded, level).toBe(true);
    }
  });
});
