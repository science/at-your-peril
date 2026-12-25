/**
 * Mission 2 played by a captain who knows nothing of the sea (T218): he asks "what do I do now?", does what the first
 * lieutenant says in brackets, says yes to his officers, and waits. The user's UAT found the landing "far from playable":
 * each night has to be won by the officers' own guidance, and a night too rough has to end and come round again.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";

function play(level: "landing" | "pickup", seed: number, night?: number) {
  const r = startLevel(level, { seed, autoPause: "normal", station: null, save: null, replay: null, damage: null, ...(night ? { night } : {}), par: false } as Parameters<typeof startLevel>[1]);
  if ("error" in r) throw new Error(r.error);
  const s = r.session, w = s.clock.world, t0 = w.t, lines: string[] = [];
  const say = (line: string) => { const said = execute(s, line).join("\n"); lines.push(`> ${line}`, said); return said; };
  let last = "";
  for (let i = 0; i < 150 && !s.dayEnded && w.t - t0 < 14 * 3600; i++) {
    const q = w.officers.inquiry;
    if (q) {
      // The one question whose right answer is no: "shall we risk it, or come back tomorrow?".
      say(q.kind === "surf-counsel" ? "come back tomorrow" : "yes");
      if (!s.dayEnded && !w.officers.inquiry) say("next 10");
      continue;
    }
    const told = [...say("what do I do now?").matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!).filter((x) => !/^orders|1st Lieut|Master/.test(x))[0]?.split("; then ")[0]!.split(";")[0]!.trim();
    if (told && told !== last && told !== "next") { last = told; say(told); } else last = "";
    if (!s.dayEnded && !w.officers.inquiry) say("next 20");
  }
  return { s, w, lines };
}

describe("a captain who knows nothing of the sea, doing as he is told", () => {
  it("lands the passengers on the 29th", { timeout: 300_000 }, () => {
    const p = play("landing", 1, 29);
    expect(p.lines.filter((l) => /don't understand/.test(l))).toEqual([]);
    expect(p.w.service!.ended).toBe("landed");
    expect(p.s.dayEnded).toBe(true);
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
