/**
 * Waiting for the boat (T178 part 4; the user, 2026-12-21: "This could a point to introduce the 'next' command to players,
 * instead of simply using fast forward"). The first time in a career a boat is away on a landing, the first lieutenant says
 * they will keep a lookout, and that `next` runs on until something happens. With a boat away `next` does so unasked.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { startLevel } from "../../src/cli/game.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { newCareer, withTaught } from "../../src/exercise/career.ts";
import { errandBoat } from "../../src/orders/landing.ts";
import { ours, type World } from "../../src/orders/world.ts";

const TAUGHT = /First lieutenant: We'll keep a lookout for her, sir, and call you for anything that turns up\. \(next runs on until something happens: the boat sighted, a light, a change in the weather\. That is how a captain waits\.\)/g;

/** The 29th, off the cove with the cutter sent in. */
function sent(world: World = landingLevel(1, 29)): { s: Session; w: World; say: (l: string) => string; said: () => string } {
  const s = createSession(world, { scenario: "landing", seed: 1, autoPause: "normal" }), w = s.clock.world, log: string[] = [];
  if (w.service) w.service.lightAsked = true; // his question of the friends' light (T187, 2) is not what these test
  const say = (line: string) => { const out = execute(s, line); log.push(`> ${line}`, ...out); return out.join("\n"); };
  say("have the cables bent");
  ours(w).ship.x = 0;
  ours(w).ship.y = 1400;
  say("come to an anchor");
  for (let i = 0; i < 40 && !ours(w).crew.moored; i++) say("wait 1");
  for (let i = 0; i < 12; i++) { if (w.officers.inquiry) say("no"); say("wait 1"); }
  say("hoist out the cutter");
  for (let i = 0; i < 10; i++) say("wait 1");
  if (w.officers.inquiry) say("no");
  say("land the passengers at the cove");
  return { s, w, say, said: () => log.join("\n") };
}

describe("`next` taught while the boat is away (T178 part 4)", () => {
  it("is said once, as she leaves, and `next` then runs on without a question until something happens", () => {
    const p = sent();
    p.say("wait 1");
    expect(p.said().match(TAUGHT), p.said().slice(-1500)).toHaveLength(1);
    const t = p.w.t;
    const said = p.say("next");
    expect(said).not.toMatch(/Run on until something turns up/);
    expect(p.w.t).toBeGreaterThan(t + 60);
    for (let i = 0; i < 30 && errandBoat(p.w) && !p.w.service?.ended; i++) p.say("next");
    expect(p.said()).toMatch(/reports the passengers landed/);
    expect(p.said().match(TAUGHT)).toHaveLength(1);
  });

  it("`next` stops as the boat is sighted again", () => {
    const p = sent();
    let said = "";
    for (let i = 0; i < 30 && !/The cutter again, sir/.test(said) && !p.w.service?.ended; i++) said = p.say("next");
    expect(said).toMatch(/The cutter again, sir/);
    expect(said).not.toMatch(/The cutter's back, sir/);
  });

  it("is not said to a captain who has been told before", () => {
    const w = landingLevel(1, 29);
    w.nextTaught = true;
    const p = sent(w);
    p.say("wait 3");
    expect(p.said()).not.toMatch(TAUGHT);
  });

  it("is kept in the career, and the next level begins knowing it", () => {
    const c = newCareer("Tobias Hale");
    expect(withTaught(c, {})).toBe(c);
    expect(withTaught(c, { nextTaught: true }).taught).toEqual(["next"]);
    const dir = mkdtempSync(join(tmpdir(), "next-taught-"));
    careerStore("tobias", dir).save(withTaught(c, { nextTaught: true }));
    const g = startLevel("landing", { seed: 1, save: "tobias", dir, service: true, station: null, autoPause: "normal" } as Parameters<typeof startLevel>[1]);
    if ("error" in g) throw new Error(g.error);
    expect(g.session.clock.world.nextTaught).toBe(true);
    expect(g.session.meta.nextTaught).toBe(true);
  });
});
