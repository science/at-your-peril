/**
 * The allowance fired (the user's UAT, 2026-12-10: "The FL should notice/announce when the requisite
 * number of guns have been fired and suggest to the captain a cease fire at that time"). At the mark only
 * the first 88 shot count (the-mark-scored.md, the cap). When the 88th is fired the first lieutenant says
 * so, and with the guns still firing he offers to cease fire; yes ceases it. With none firing he says it
 * and asks nothing.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { shotAllowed } from "../../src/orders/firing.ts";
import { ours } from "../../src/orders/world.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");

/** Put the cask 350 m off on her starboard beam. */
function abeam(s: Session) {
  const w = s.clock.world, me = ours(w), cask = w.objects.find((o) => o.kind === "cask")!;
  const r = ((me.ship.heading + 90) * Math.PI) / 180;
  cask.x = me.ship.x + 350 * Math.sin(r);
  cask.y = me.ship.y + 350 * Math.cos(r);
}

/** The great guns at the mark, cleared for action, the starboard guns run out and firing as they bear at the cask abeam, one shot short of the allowance. */
function oneShort(): Session {
  const s = createSession(SCENARIOS["great-guns"]!.create(1)), w = s.clock.world;
  say(s, "beat to quarters");
  for (let i = 0; i < 20 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 2");
  say(s, "fire as they bear");
  say(s, "yes"); // run out the starboard guns, and fire as they bear
  abeam(s);
  for (let i = 0; i < 5 && !/Starboard guns run out/.test(say(s, "wait 1")); i++) abeam(s);
  abeam(s);
  const ex = w.exercise!;
  if (ex.kind !== "mark") throw new Error("the mark");
  ex.progress.fired = shotAllowed(ours(w))! - 1;
  return s;
}

const ASK = "First lieutenant: That's the eighty-eight shot allowed fired, sir: no more will be counted. Shall I cease firing?";

describe("the allowance fired", () => {
  it("with the guns firing, the first lieutenant says so at the last shot allowed and offers to cease fire; yes ceases it", () => {
    const s = oneShort(), w = s.clock.world;
    let out = "";
    for (let i = 0; i < 10 && !out.includes("Shall I cease firing?"); i++) { abeam(s); out += say(s, "wait 1"); }
    expect(out).toContain(ASK);
    expect(w.officers.inquiry?.kind).toBe("allowance-fired");
    expect(say(s, "yes")).toBe("First lieutenant: Cease firing, aye aye, sir.");
    expect(gunsOf(ours(w)).fire ?? null).toBeNull();
  });

  it("is not said before the last shot allowed", () => {
    const s = oneShort(), w = s.clock.world;
    const ex = w.exercise!;
    if (ex.kind !== "mark") throw new Error("the mark");
    ex.progress.fired = 0;
    abeam(s);
    expect(say(s, "wait 2")).not.toContain("shot allowed");
  });

  it("with no gun firing, he says it and asks nothing", () => {
    // The last shot allowed fired by a broadside, which leaves nothing firing.
    const t = oneShort();
    say(t, "cease firing");
    say(t, "wait 2"); // every gun loaded again
    let said = "";
    for (let i = 0; i < 10 && !said.includes("shot allowed"); i++) { abeam(t); said += say(t, i === 0 ? "fire a broadside" : "wait 1"); }
    expect(said).toContain("First lieutenant: That's the eighty-eight shot allowed fired, sir: no more will be counted.");
    expect(said).not.toContain("Shall I cease firing?");
  });
});
