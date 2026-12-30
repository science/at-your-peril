/**
 * Recalling the boat, played through the REPL (docs/design/recalling-the-boat.md): what the captain
 * hears and what his answers do. R1, she is said to wait for our signal; R2, the first lieutenant
 * offers to make it after three minutes; R3, the master asks again while she stands by for our way;
 * R4, within hail the recall is a hail; R5, a boat close under the lee takes a line; R7, the orders a
 * captain reaches for (hoist her in, lay her aboard, grapple her) answered with the way to do it.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import { ours } from "../../src/orders/world.ts";
import { toKnots } from "../../src/core/units.ts";
import { cutterLyingBy } from "../orders/support.ts";
import { issueOrder } from "../../src/orders/orders.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const recallFlying = (s: Session) => hoistsOf(ours(s.clock.world)).some((h) => h.kind === "recall" && h.down === undefined);
/** Run on a minute at a time, up to `minutes`, until a line matches; all that was said. */
const until = (s: Session, re: RegExp, minutes: number): string => {
  let all = "";
  for (let i = 0; i < minutes && !re.test(all); i++) all += `${say(s, "wait 1")}\n`;
  return all;
};

describe("R4 and R5: the recall's words, by flag, by hail, and with a line", () => {
  it("out of hail the flag goes up", () => {
    const s = createSession(cutterLyingBy(0, 400));
    expect(say(s, "recall the cutter")).toMatch(/^First lieutenant: Recall the cutter, aye aye, sir\. Her pendant over the weft, at the main\./);
  });

  it("within a cable she is hailed and answers", () => {
    const s = createSession(cutterLyingBy(-40, 90));
    const said = say(s, "recall the cutter");
    expect(said).toMatch(/^First lieutenant: Recall the cutter, aye aye, sir\. “Cutter ahoy! Come alongside!” She answers the hail, sir\./);
    expect(said).not.toMatch(/weft/);
    expect(recallFlying(s)).toBe(false);
  });

  it("close under the lee a line is hove to her", () => {
    const s = createSession(cutterLyingBy(0, 18));
    expect(say(s, "call her back")).toMatch(/“Cutter ahoy! Come alongside!” She's close under our lee, sir: they're heaving her a line\./);
    expect(until(s, /The cutter's alongside, sir, on her boat rope\./, 3)).toMatch(/on her boat rope/);
  });
});

describe("R2: the first lieutenant offers the recall when she has waited three minutes", () => {
  it("not before three minutes; then he asks, and yes makes the recall", () => {
    const s = createSession(cutterLyingBy(0, 400));
    const ask = /First lieutenant: The cutter has finished her course and lies waiting for our signal, sir\. Shall I make her recall\?/;
    expect(until(s, ask, 2)).not.toMatch(ask);
    expect(until(s, ask, 3)).toMatch(ask);
    expect(say(s, "yes")).toMatch(/Recall the cutter, aye aye, sir\. Her pendant over the weft, at the main\./);
    expect(recallFlying(s)).toBe(true);
  });

  it("no, and he waits three minutes before he asks again", () => {
    const s = createSession(cutterLyingBy(0, 400));
    const ask = /lies waiting for our signal, sir\. Shall I make her recall\?/;
    expect(until(s, ask, 5)).toMatch(ask);
    say(s, "no");
    expect(until(s, ask, 2)).not.toMatch(ask);
    expect(until(s, ask, 3)).toMatch(ask);
  });

  it("within hail he offers to hail her", () => {
    const s = createSession(cutterLyingBy(0, 120));
    expect(until(s, /Shall I hail her alongside\?/, 5)).toMatch(/lies waiting for our signal, sir\. Shall I hail her alongside\?/);
  });

  it("nothing is asked once she is recalled", () => {
    const s = createSession(cutterLyingBy(0, 400));
    say(s, "recall the cutter");
    expect(until(s, /lies waiting/, 5)).not.toMatch(/lies waiting/);
  });
});

describe("R3: the master asks again while she stands by for our way", () => {
  it("no to his offer at the recall, and while she stands by he asks again three minutes later", () => {
    const s = createSession(cutterLyingBy(0, 600));
    say(s, "set all plain sail");
    say(s, "steer east");
    expect(say(s, "wait 10")).toMatch(/Shall I make her recall\?/); // R2, and no to it here
    say(s, "no");
    say(s, "wait 5");
    expect(toKnots(ours(s.clock.world).ship.u)).toBeGreaterThan(2.25);
    s.clock.world.sea.waveHeight = 2.5; // the sea up: she hooks on at two knots and no more
    const offer = say(s, "recall the cutter");
    expect(offer).toMatch(/will not come alongside with more than two\. Shall we heave to, sir\?/);
    say(s, "no");
    expect(until(s, /she'll not come alongside while/, 15)).toMatch(/The cutter's coming back, sir, and is [a-z ]+ cables off: she'll not come alongside while we have this way on/);
    expect(officerOf(s.clock.world)!.standingOff).toBe(true);
    expect(until(s, /still coming back/, 5)).toMatch(/The cutter's still coming back to us, sir, and is [a-z ]+ cables off: we have [\w ]+ knots? of way on, and she'll not come alongside with more than two\. Shall we heave to, sir\?/);
  });
});

describe("R8: the first lieutenant asks to heave to for her, naming the side she will come to", () => {
  // Asked again: by the first lieutenant while she comes, or by the master once she stands off for our way.
  const again = /(First lieutenant: The cutter's coming back to us|Master: The cutter's still coming back to us).*Shall we heave to, sir\?/;
  const ask = /First lieutenant: The cutter's coming back to us, sir, and we're not hove to\. Hove to on the larboard tack she'll come to our starboard side, and I'll have the boat rope ready there\. Shall we heave to, sir\?/;
  /**
   * Under topsails, making a knot or so to the east with the wind from the north, the cutter 800 m off on the
   * larboard bow, where our flags show broadside to her (dead to leeward she cannot read them, and he asks only
   * once she is coming back: playtest 2026-12-11).
   */
  const underWay = () => {
    const s = createSession(cutterLyingBy(566, -566));
    say(s, "set topsails");
    say(s, "steer east");
    expect(say(s, "wait 10")).toMatch(/Shall I make her recall\?/); // R2, left unanswered: the recall is the answer
    return s;
  };
  /**
   * The same, her way then held at a knot by the master. (T50: she was gathering way through the knot and a half at
   * which the cutter stands off rather than come alongside; since the rudder's drag and the helm's dampener the
   * cutter answers the recall within the first lieutenant's minute, at two knots, and stands off before he asks.)
   */
  const atAKnot = () => {
    const s = underWay();
    expect(say(s, "make one knot")).toMatch(/^Master: Make one knot, aye aye, sir\./);
    ours(s.clock.world).crew.speed = null; // the sails as they are, and no speed being kept: with one kept nobody asks (test/orders/hooks-on.test.ts)
    return s;
  };

  it("recalled with a knot or so on, the master says nothing; a minute on the first lieutenant asks, and yes heaves her to", () => {
    const s = atAKnot();
    const way = toKnots(ours(s.clock.world).ship.u);
    expect(way).toBeGreaterThan(0.5);
    expect(way).toBeLessThanOrEqual(2);
    expect(say(s, "recall the cutter")).not.toMatch(/Master:/);
    expect(until(s, ask, 3)).toMatch(ask);
    say(s, "yes");
    expect(ours(s.clock.world).crew.manoeuvre?.kind).toBe("heave-to");
    expect(until(s, /coming back to us/, 6)).not.toMatch(/coming back to us/);
  });

  it("no, and he asks again after three minutes", () => {
    const s = atAKnot();
    say(s, "recall the cutter");
    expect(until(s, ask, 3)).toMatch(ask);
    say(s, "no");
    expect(until(s, again, 2)).not.toMatch(again);
    expect(until(s, again, 2)).toMatch(again);
  });

  it("the master asked at the recall and was told no: the first lieutenant waits three minutes", () => {
    const s = underWay();
    say(s, "set all plain sail");
    say(s, "wait 6");
    expect(toKnots(ours(s.clock.world).ship.u)).toBeGreaterThan(2.25);
    s.clock.world.sea.waveHeight = 2.5; // the sea up: she hooks on at two knots and no more
    expect(say(s, "recall the cutter")).toMatch(/Master: .*Shall we heave to, sir\?/);
    say(s, "no");
    expect(until(s, again, 2)).not.toMatch(again);
    expect(until(s, again, 5)).toMatch(again); // the master, three minutes after she began to stand off
  });

  it("nothing asked while she lies to by our signal (T45): we hove her to so as to pass ahead of her", () => {
    const s = atAKnot();
    say(s, "recall the cutter");
    expect(until(s, ask, 3)).toMatch(ask);
    say(s, "no");
    expect(say(s, "signal the cutter to heave to")).toMatch(/the cutter's pendant, and ninety-two, heave to/);
    expect(until(s, /The cutter answers our signal, sir\./, 6)).toMatch(/answers our signal/);
    expect(until(s, again, 6)).not.toMatch(again);
  });

  it("nothing asked when she is hove to", () => {
    const s = underWay();
    say(s, "heave to");
    say(s, "wait 3");
    say(s, "recall the cutter");
    expect(until(s, /coming back to us/, 5)).not.toMatch(/coming back to us/);
  });
});

describe("R7: the orders a captain reaches for", () => {
  it("hoist in the cutter, she not alongside: the first lieutenant recalls her, to hoist her in when she comes (T247)", () => {
    const s = createSession(cutterLyingBy(0, 400));
    expect(say(s, "hoist in the cutter")).toBe("First lieutenant: Recall the cutter, aye aye, sir. Her pendant over the weft, at the main. We'll hoist her in when she's alongside.");
    expect(ours(s.clock.world).boats.hoistWhenIn).toBe("first-cutter");
    expect(recallFlying(s)).toBe(true);
  });

  it("hoist in the cutter while she is coming back: the order is kept, and carried out when she is alongside (the user's UAT, 2026-12-25)", () => {
    const s = createSession(cutterLyingBy(-40, 90)), boats = () => ours(s.clock.world).boats;
    say(s, "recall the cutter");
    expect(say(s, "bring the cutter on board when she arrives")).toBe("First lieutenant: Hoist her in when she's alongside, aye aye, sir.");
    expect(boats().work).toBeNull();
    expect(until(s, /hooking on/, 30)).toMatch(/The cutter's alongside, sir[^]*We're hooking on to the cutter, sir, to hoist her in as you ordered\./);
    expect(boats().hoistWhenIn).toBeUndefined();
    expect(until(s, /cutter's (?:stowed|at her davits)/, 10)).toMatch(/cutter's (?:stowed|at her davits)/);
  });

  it("sent away again, she is not hoisted in by the old order when next she comes back", () => {
    const s = createSession(cutterLyingBy(-40, 90)), boats = () => ours(s.clock.world).boats;
    say(s, "recall the cutter");
    say(s, "hoist in the cutter");
    expect(boats().hoistWhenIn).toBe("first-cutter");
    const officer = officerOf(s.clock.world)!;
    officer.duty = "lying-to";
    delete officer.recalled;
    say(s, "wait 1");
    expect(boats().hoistWhenIn).toBeUndefined();
  });

  it("lay us alongside the cutter, and grapple the cutter: we don't lay our own boat aboard; within hail, shall I hail her", () => {
    for (const line of ["lay us alongside the cutter", "grapple the cutter"]) {
      const s = createSession(cutterLyingBy(0, 120));
      const said = say(s, line);
      expect(said, line).toBe("First lieutenant: We don't lay our own boat aboard, sir: she comes to us. Shall I hail her alongside?");
      expect(said).not.toMatch(/first-cutter/);
    }
  });
});

describe("standing off a danger, the boat coming back (the landing at seed 7, measured, 2026-12-18)", () => {
  // The master filling to stand off a shoal she was setting down on, and the first lieutenant asking to heave to for the
  // cutter coming back: the captain said yes to each in turn, every minute, and she drifted onto the shoal.
  const hoveToThenFilled = (standOff: boolean) => {
    const s = createSession(cutterLyingBy(566, -566));
    say(s, "set topsails");
    say(s, "heave to");
    say(s, "wait 3");
    issueOrder(s.clock.world, { kind: "under-way", heading: 90, ...(standOff ? { standOff } : {}) });
    say(s, "recall the cutter");
    let said = "";
    for (let i = 0; i < 4 && ours(s.clock.world).crew.underWay; i++) said += `${say(s, "wait 1")}\n`;
    return said;
  };

  it("the first lieutenant does not ask to heave to for her while the master stands her off", () => {
    // Once she is under command and the master gives her back, he may ask.
    const said = hoveToThenFilled(true);
    expect(said).toMatch(/Master: She's under command/);
    expect(said.split(/Master: She's under command/)[0]).not.toMatch(/coming back to us/);
  });

  it("he asks it, as before, when she is filled for no danger", () => {
    expect(hoveToThenFilled(false).split(/Master: She's under command/)[0]).toMatch(/First lieutenant: The cutter's coming back to us, sir, and we're not hove to/);
  });
});
