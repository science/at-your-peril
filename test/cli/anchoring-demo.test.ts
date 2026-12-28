/**
 * The anchorage's acceptance test (anchoring.md, demo script; A12): the level played through the REPL as a player
 * would type it. Standing in, the master asks to bend the cables; she anchors in nine fathoms; the gale makes her
 * ride hard, and she veers to the long service and lets go the small bower; a French sail comes in sight and she
 * slips both cables, buoyed; under way again, she weighs nothing and the buoys stay.
 */
import { describe, expect, it } from "vitest";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
/** Wait some minutes at a time until a line matching `re` has been said since `from` in the log. */
const waitFor = (s: Session, re: RegExp, log: string[], limit = 60, step = 10) => {
  const from = log.length;
  const said = () => log.slice(from).some((l) => re.test(l));
  for (let i = 0; i < limit && !said(); i++) say(s, `wait ${step}`, log);
  expect(said(), log.slice(-40).join("\n")).toBe(true);
};

describe("the anchorage, the demo script", () => {
  it("cables bent, anchored in nine fathoms, riding out the gale on two bowers, both slipped at the sight of a sail", { timeout: 600_000 }, () => {
    const s = createSession(anchorageLevel(1), { scenario: "anchorage", seed: 1, autoPause: "normal" });
    const w = () => s.clock.world, v = () => ours(w());
    const log: string[] = [];
    // 1. Standing in, the master asks to bend the cables; yes.
    waitFor(s, /Master: We're in soundings, sir, and the cables are not bent\. Shall I have them bent\?/, log, 5, 1);
    expect(say(s, "yes", log).join("\n")).toMatch(/cables will be bent and the anchors cock-billed within ten minutes/);
    // 2. "Anchor in nine fathoms": he takes it while they are bent, and brings her up.
    expect(say(s, "anchor in nine fathoms", log).join("\n")).toMatch(/Master: Aye aye, sir\. I'll bring her to in nine fathoms/);
    waitFor(s, /Master: Brought up in [a-z-]+ fathoms, sir, sand, with [a-z-]+ fathoms veered\./, log, 10, 5);
    expect(say(s, "how is she riding?", log).join("\n")).toMatch(/The best bower is down in .* (She holds, sir|She lies quiet to it, sir: there's no strain on the cable)\./);
    // 3. The gale: riding hard at the common scope, he offers the long service; yes.
    waitFor(s, /Master: She's riding hard, sir\. Shall I veer to the long service\?/, log, 40);
    expect(say(s, "yes", log).join("\n")).toMatch(/Veer to the long service, aye aye, sir/);
    // 4. Still riding hard at the long service: he offers the small bower; yes.
    waitFor(s, /Master: She's riding hard, sir\. Shall I let go the small bower\?/, log, 20);
    expect(say(s, "yes", log).join("\n")).toMatch(/The small bower is down/);
    expect(tackleOf(v()).filter((a) => a.where === "down").map((a) => a.id)).toEqual(["best-bower", "small-bower"]);
    // 5. A sail in sight, French, and come to an anchor within gun-shot: the first lieutenant offers a spring, and not to slip
    // for a vessel that is going nowhere. The captain slips for all that, by his own order: both cables, buoyed.
    waitFor(s, /First lieutenant: .* lies at anchor within gun-shot, sir, and our broadside won't bear on her\. Shall I put a spring on the cable\?/, log, 20);
    expect(log.join("\n")).not.toMatch(/Shall I slip the cable and buoy it\?/);
    expect(say(s, "slip the cable", log).join("\n")).toMatch(/aye aye, sir/);
    for (let i = 0; i < 4 && tackleOf(v()).filter((a) => a.where === "slipped").length < 2; i++) say(s, "wait 1", log);
    expect(log.filter((l) => /Cable slipped and buoyed, sir\./.test(l))).toHaveLength(2);
    expect(tackleOf(v()).filter((a) => a.where === "slipped").map((a) => a.id).sort(), log.slice(-25).join("\n")).toEqual(["best-bower", "small-bower"]);
    expect(tackleOf(v()).every((a) => a.where !== "slipped" || a.buoy)).toBe(true);
    // 6. Free of the ground: "how is she riding?" is answered so, and she makes sail.
    expect(say(s, "how is she riding?", log).join("\n")).toMatch(/We're not at anchor, sir\./);
    expect(say(s, "make sail topsails", log).join("\n")).toMatch(/aye aye/i);
  });
});
