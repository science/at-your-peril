/**
 * T171's last piece (the coordinator, 2026-12-22): asked for advice with both escorts in sight and neither struck, the
 * master gives a seaman's view of the lugger, that she is the weatherly one and will be off if she is left till last. He
 * says it only when he is asked.
 */
import { describe, expect, it } from "vitest";
import { knownLevel } from "../support/briefed.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours } from "../../src/orders/world.ts";
import { CABLE } from "../../src/core/units.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const VIEW = "Mr Penhallow (Master): The lugger's the weatherly one, sir. Leave her till last and she'll be off to windward, and we'll not see her again.";

/** The first command, every ship known; both escorts near us and in sight. */
function play(level = "first-command"): Session {
  const r = knownLevel(startLevel(level, { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  const w = r.session.clock.world;
  if (level === "first-command") {
    const us = ours(w).ship;
    for (const [id, x] of [["vigilante", 10], ["furet", 13]] as const) Object.assign(w.ships.find((v) => v.id === id)!.ship, { x: us.x + x * CABLE, y: us.y + 8 * CABLE });
  }
  say(r.session, "wait 1");
  r.session.clock.world.officers.inquiry = null;
  return r.session;
}
const QUESTIONS = ["which should we go for first?", "which of them should we fight first?", "should we take the lugger or the brig first?", "which escort should we engage first?"];

describe("which to go for first", () => {
  it("asked which, or what he would advise, he says the lugger is the weatherly one", () => {
    for (const q of [...QUESTIONS, "what would you advise?"]) expect(say(play(), q), q).toContain(VIEW);
  });

  it("not asked, he does not say it", () => {
    const s = play();
    expect(say(s, "wait 10") + say(s, "status")).not.toContain("weatherly one");
  });

  it("one of them struck, or not to be seen, there is no choosing, and he says so", () => {
    const s = play(), w = s.clock.world;
    rulingsOf(w.ships.find((v) => v.id === "vigilante")!).beaten = { t: w.t, why: "men" };
    for (const q of QUESTIONS) expect(say(s, q), q).toContain("I don't see two of them to choose between, sir.");
    expect(say(s, "what would you advise?")).not.toContain("weatherly one");
    const t = play(), v = t.clock.world;
    ours(v).known!.list.furet!.deck = false;
    ours(v).known!.list.furet!.masthead = false;
    expect(say(t, "which should we go for first?")).toContain("I don't see two of them to choose between, sir.");
  });

  it("she crippled, he sees nothing to choose between them", () => {
    const s = play(), w = s.clock.world, f = w.ships.find((v) => v.id === "furet")!;
    rulingsOf(f).wheel = { tackles: 0, repaired: 1e9 };
    expect(say(s, "which should we go for first?")).toContain("There's little to choose between them, sir, that I can see.");
  });

  it("a question already put to the captain still comes first when he asks for advice", () => {
    const s = play(), w = s.clock.world;
    w.officers.inquiry = { kind: "spares-below", role: "master", nature: "opportunity", facts: {}, proposal: { kind: "bend", up: true }, at: w.t, matter: "spares-below" };
    expect(say(s, "what would you advise?")).not.toContain("weatherly one");
  });
});
