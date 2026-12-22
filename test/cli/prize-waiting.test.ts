/**
 * The first lieutenant's offer of a boat for a struck vessel, and the captain's no (the user's UAT of the first
 * command, journal 2026-12-18T02-45-04, t=5820, "not sensible"): "The Furet has struck, sir, and lies 4.28 cables
 * off: shall I send the jolly boat?" "No." "Aye aye, sir. We'll not hoist our own colours and fire."
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, interruptPrompt, type Session } from "../../src/cli/session.ts";
import { showColours } from "../../src/orders/colours.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { CABLE } from "../../src/core/units.ts";
import { PRIZE_WAIT_S } from "../../src/orders/lieutenant.ts";
import { inquiryWords } from "../../src/present/text.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** Under our colours, the Marie-Jeanne struck and 4.28 cables off; with `fight`, the Vigilante three cables off and knowing us an enemy. */
function struck(s: Session, fight: boolean): World {
  const w = s.clock.world, us = ours(w), mj = w.ships.find((v) => v.id === "marie-jeanne")!;
  showColours(us, "own");
  Object.assign(mj.ship, { x: us.ship.x + 4.28 * CABLE, y: us.ship.y, u: 0, v: 0 });
  const vig = w.ships.find((v) => v.id === "vigilante")!, cvVig = w.convoy!.vessels.find((x) => x.id === "vigilante")!;
  if (fight) {
    beatToQuarters(w);
    w.officers.silenced.push("fighting-sail"); // the master's offer of fighting sail (T125), asked first closing her
    Object.assign(vig.ship, { x: us.ship.x, y: us.ship.y + 3 * CABLE });
    Object.assign(cvVig, { believes: "enemy" });
  } else Object.assign(vig.ship, { x: us.ship.x + 40 * CABLE * 10, y: us.ship.y });
  keepKnown(w, us);
  const cv = w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!;
  // Her master does not run when left (T151): these tests are about the first lieutenant's offers.
  Object.assign(cv, { state: "struck", struckAt: w.t - PRIZE_WAIT_S - 10, byUsSince: null, weighAt: Infinity });
  return w;
}
/** Step until the first lieutenant asks about her (at most two minutes); his question. */
function asked(w: World): string | undefined {
  for (let i = 0; i < 240 && w.officers.inquiry?.kind !== "prize-waiting"; i++) stepWorld(w);
  const q = w.officers.inquiry;
  return q?.kind === "prize-waiting" ? inquiryWords(q, w) : undefined;
}

describe("the offer of a boat for a struck vessel (the first command's UAT)", () => {
  it("the range said as the eye judges it, not to the hundredth of a cable", () => {
    const s = play(), w = struck(s, false);
    expect(asked(w)).toMatch(/^The Marie-Jeanne has struck, sir, and lies four and a half cables off: shall I send the [\w ]+\?$/);
  });

  it("no: he speaks to the boat asked for, not to colours already flying", () => {
    const s = play(), w = struck(s, false);
    expect(asked(w)).toBeDefined();
    const no = say(s, "no");
    expect(no).not.toMatch(/colours|fire/);
    expect(no).toMatch(/Aye aye, sir\. She'll keep: I'll have an eye on her\./);
  });

  it("mid-fight with an enemy unbeaten, he asks whether she'll keep till the enemy's dealt with; no, and he waits on it", () => {
    const s = play(), w = struck(s, true);
    expect(asked(w)).toMatch(/: shall I send the [\w ]+, or will she keep till the Vigilante's dealt with\?$/);
    // T147, 4: the prompt names the two answers.
    expect(interruptPrompt(s, [])).toMatch(/\(send her; she'll keep; or a new order\)$/);
    const no = say(s, "no");
    expect(no).toMatch(/She'll keep till the Vigilante's dealt with\./);
  });

  it("mid-fight, the choice named is the answer: 'she'll keep' is a no, 'send her' a yes (the agent's UAT, 2026-12-19)", () => {
    const s = play(), w = struck(s, true);
    expect(asked(w)).toMatch(/or will she keep/);
    expect(say(s, "she'll keep")).toMatch(/She'll keep till the Vigilante's dealt with\./);
    const t = play(), v = struck(t, true);
    expect(asked(v)).toMatch(/or will she keep/);
    expect(say(t, "send the cutter")).not.toMatch(/keep till/);
    // "Signal the cutter to her" is a yes too, when he offers a boat already away (T185).
    const c = play(), x = struck(c, true);
    expect(asked(x)).toMatch(/or will she keep/);
    const to = say(c, "signal the cutter to her");
    expect(to).not.toMatch(/keep till|don't understand/);
    expect(x.officers.inquiry?.kind).not.toBe("prize-waiting");
    expect(v.officers.inquiry?.kind).not.toBe("prize-waiting");
  });

  it("asked once and left open, not asked again every step while a matter he was told no about stands (T115, 21's nerve demo)", () => {
    // The carpenter's want of hands for two braces cut, declined: still due, but not to be raised again. The prize's
    // offer gave way to it each step and was asked afresh the next (899 times in twenty minutes).
    const s = play(), w = struck(s, true);
    rulingsOf(ours(w)).cut.push({ group: "fore", done: 1e9 }, { group: "main", done: 1e9 });
    let asked = 0;
    for (let i = 0; i < 2400; i++) {
      asked += stepWorld(w).filter((e) => e.type === "Inquiry" && e.data?.kind === "prize-waiting").length;
      if (w.officers.inquiry && w.officers.inquiry.kind !== "prize-waiting") say(s, "no");
    }
    expect(asked).toBe(1);
    expect(w.officers.inquiry?.kind).toBe("prize-waiting");
  });

  it("declined mid-fight, the offer comes again once the fight is over", () => {
    const s = play(), w = struck(s, true);
    expect(asked(w)).toBeDefined();
    say(s, "no");
    for (let i = 0; i < 240; i++) stepWorld(w);
    expect(w.officers.inquiry?.kind).not.toBe("prize-waiting");
    Object.assign(w.convoy!.vessels.find((x) => x.id === "vigilante")!, { state: "struck", struckAt: w.t });
    // Other questions are answered no as they come: one question at a time.
    for (let i = 0; i < 240 && w.officers.inquiry?.kind !== "prize-waiting"; i++) {
      if (w.officers.inquiry) say(s, "no");
      stepWorld(w);
    }
    expect(asked(w)).toMatch(/: shall I send the [\w ]+\?$/);
  });
});
