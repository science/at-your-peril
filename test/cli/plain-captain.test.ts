/**
 * Mission 2 played by a captain who knows nothing of the sea (T218): he asks "what do I do now?", does what the first
 * lieutenant says in brackets, says yes to his officers, and waits. The user's UAT found the landing "far from playable":
 * each night has to be won by the officers' own guidance, and a night too rough has to end and come round again.
 */
import { describe, expect, it } from "vitest";
import { doAsTold } from "../../scripts/plain-captain.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";

function play(level: "landing" | "pickup", seed: number, night?: number) {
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
  // Seed 12 on the 29th: the master has her nearer than she is, and she raises the friends' light a signal and more late (light-lost.ts).
  it("raises the light late, the master doubting his distance for it, and lands them all the same", { timeout: 300_000 }, () => {
    const p = play("landing", 12, 29), said = p.lines.join("\n").split("\n");
    const doubt = said.findIndex((l) => /It's only now come in sight, sir, and such a light carries two miles and a half/.test(l)), light = said.findIndex((l) => /Three flashes/.test(l));
    expect(light).toBeGreaterThan(-1);
    expect(doubt).toBeGreaterThan(light);
    expect(said.filter((l) => /We've lost their light/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("landed");
  });
  it("comes away from the surf of the 28th, to try again", { timeout: 300_000 }, () => {
    const p = play("landing", 3, 28);
    expect(p.lines.filter((l) => /don't understand/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("refused");
    expect(p.s.dayEnded).toBe(true);
  });
  it("takes them off at the pickup", { timeout: 300_000 }, () => {
    const p = play("pickup", 2);
    expect(p.lines.filter((l) => /don't understand/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("taken-off");
    expect(p.s.dayEnded).toBe(true);
  });
});
