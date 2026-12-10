/**
 * The first command played through the REPL as a player types it (the-first-command.md; a first playable
 * form, docs/review/first-command-overnight.md): the ruse under French colours takes a merchant, the
 * first lieutenant asks before the guns fire under false colours, and the day ends in the fog with the
 * captain's letter.
 */
import { describe, expect, it } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { colours } from "../../src/orders/colours.ts";
import { ours } from "../../src/orders/world.ts";
import { snapshot } from "../../src/inspect/frame.ts";

function play(): { s: Session; opening: string } {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return { s: r.session, opening: r.lines.join("\n") };
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("the first command, played", () => {
  it("opens at daybreak with the sloop steering north and a sail to the north-east", () => {
    const { s, opening } = play();
    expect(opening).toContain("HMS Pelican");
    expect(say(s, "what do you make of the Vigilante?")).toMatch(/Vigilante bears NE/);
  });

  it("the ruse: under French colours Marie-Jeanne lets the sloop come down to her, strikes at hail, and is taken", () => {
    const { s } = play();
    expect(say(s, "hoist French colours")).toContain("French colours, aye aye, sir.");
    say(s, "close the Marie-Jeanne");
    const out = say(s, "next 75");
    expect(out).toContain("Marie-Jeanne has struck, sir!");
    expect(out).toContain("Marie-Jeanne is ours, sir");
    expect(say(s, "status")).toMatch(/The convoy: one prize taken; 0 of 2 escorts struck; \d h \d+ min until the evening fog\./);
  });

  it("the god view's frame carries each French vessel's belief and state, and nothing for our own", () => {
    const { s } = play();
    const f = snapshot(s.clock.world);
    expect(f.ships[0]!.convoy).toBeUndefined();
    expect(f.ships.find((o) => o.id === "marie-jeanne")?.convoy).toEqual({ believes: "friend", state: "lying-to" });
    expect(f.ships.find((o) => o.id === "vigilante")?.convoy).toEqual({ believes: "friend" });
  });

  it("with a save, the day's end is written into the career, begun if there was none", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-career-"));
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: "hale", replay: null, dir });
    if ("error" in r) throw new Error(r.error);
    expect(r.lines.join("\n")).toContain("hale.career.json");
    execute(r.session, "wait 370");
    const c = careerStore("hale", dir).load();
    expect(c?.name).toBe("James Darrow");
    expect(c?.record).toEqual([]); // nothing was done this day
    expect(c?.gazetted).toEqual([]);
  });

  it("the status line counts the prizes and the daylight left", () => {
    const { s } = play();
    expect(say(s, "status")).toContain("The convoy: no prizes; 0 of 2 escorts struck; 6 h 0 min until the evening fog.");
  });

  it("ordered to fire under French colours, the first lieutenant asks to hoist our own first; yes hoists them", () => {
    const { s } = play();
    say(s, "hoist French colours");
    expect(say(s, "fire at the Vigilante as they bear")).toContain("First lieutenant: We're under French colours, sir. To fire under them is a ruse no court will pardon. Shall I hoist our own colours first?");
    const yes = say(s, "yes");
    expect(colours(ours(s.clock.world))).toBe("british");
    // Then the fire order as given, answered as any is: here she is not at quarters.
    expect(yes).toContain("First lieutenant: Hoist our colours!");
    expect(yes).toContain("We're not at quarters, sir.");
  });

  it("told no, he keeps the French colours and goes on with the fire order; asked once, he does not ask again within ten minutes", () => {
    const { s } = play();
    say(s, "hoist French colours");
    say(s, "fire at the Vigilante as they bear");
    const no = say(s, "no");
    expect(colours(ours(s.clock.world))).toBe("french");
    expect(no).toContain("We're not at quarters, sir.");
    expect(say(s, "fire at the Vigilante as they bear")).not.toContain("Shall I hoist our own colours first?");
  });

  it("the names of French vessels are understood without their accents", () => {
    const { s } = play();
    expect(say(s, "what do you make of Deux Freres?")).toMatch(/^Master: Deux Frères bears/);
  });

  it("the evening fog ends the day, and the captain's letter to the admiral is read", () => {
    const { s } = play();
    const out = say(s, "wait 370");
    expect(out).toContain("The evening fog comes down over the sea");
    expect(out).toContain("Your letter to Admiral Sir Edmund Carrow");
    expect(out).toContain("The Admiral's answer");
  });
});
