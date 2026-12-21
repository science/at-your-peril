/**
 * An officer sent aloft with a glass, as the player orders it (T133, question 6): read by the parser, answered by the
 * first lieutenant, refused at quarters, and called down.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

function play(): Session {
  const r = startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");

describe("an officer aloft with a glass, ordered (T133)", () => {
  it("is sent, not sent twice, called down, and not sent at quarters", () => {
    const s = play();
    expect(say(s, "take a glass to the masthead")).toMatch(/first lieutenant: Aye aye, sir\. Mr Lisle, take a glass to the masthead!$/);
    expect(ours(s.clock.world).aloft?.officer).toBe("Mr Lisle");
    expect(say(s, "send an officer aloft with a glass")).toMatch(/Mr Lisle is at the masthead with a glass already, sir\.$/);
    expect(say(s, "come down from the masthead")).toMatch(/Aye aye, sir\. Mr Lisle, come down!$/);
    expect(ours(s.clock.world).aloft).toBeUndefined();
    expect(say(s, "call Mr Lisle down")).toMatch(/There's nobody aloft with a glass, sir\.$/);
    say(s, "beat to quarters");
    expect(say(s, "take a glass to the masthead")).toMatch(/We're at quarters, sir: Mr Lisle is at his guns\.$/);
  });
});
