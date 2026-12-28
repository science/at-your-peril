/** The meeting in the bay played as a player types it (docs/design/called-on-deck.md): what the officers put to him is said in orders that are read, and the day is told at its end. */
import { describe, expect, it } from "vitest";
import { calledOnDeckLevel } from "../../src/cli/called-on-deck-level.ts";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";
import { levelAim } from "../../src/orders/level-orders.ts";
import { ours } from "../../src/orders/world.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { sortieAdvice } from "../../src/present/sortie-words.ts";

const fresh = (seed: number) => createSession(calledOnDeckLevel(seed), { scenario: "called-on-deck", seed, autoPause: "normal" });
const say = (s: Session, l: string) => execute(s, l).join("\n");
function on(s: Session, until: RegExp, most = 25): string {
  let read = "";
  for (let i = 0; i < most && !until.test(read); i++) read += `\n${say(s, "next")}`;
  expect(read).toMatch(until);
  return read;
}
/** The orders one of them puts in brackets at the end of what he says. */
const bracketed = (text: string) => [...text.matchAll(/\(([^)]*(?:make for|steer|set |engage)[^)]*)\)/g)].flatMap((m) => m[1]!.split(/; or |; /));

describe("called on deck, played", () => {
  it("puts two plans to him, and every order in them is understood as it stands", () => {
    const s = fresh(2), read = on(s, /With respect to Mr Penhallow/);
    expect(read).toMatch(/I'd steer .* under easy sail/);
    const orders = bracketed(read.replace(/\s+/g, " "));
    expect(orders.length).toBeGreaterThanOrEqual(4);
    for (const o of orders) expect(say(s, o), o).not.toMatch(/don't (follow|understand)|didn't (catch|follow)|I see no|Which/i);
    expect(sortieAdvice(s.clock.world)).toMatch(/\(/);
    expect(snapshot(s.clock.world).ships.find((x) => x.name === "Sentinelle")!.patrol).toBeTruthy();
  });
  it("gives a button for each thing that an officer says may be done, and not for one of two", () => {
    const s = fresh(2), offered = new Set<string>();
    on(s, /With respect to Mr Penhallow/);
    for (let i = 0; i < 14 && !s.dayEnded; i++) {
      for (const line of say(s, i === 0 ? "steer north-northeast, then set topsails" : "next").split("\n")) {
        const either = /\(([^()]*; or [^()]*)\)/.exec(line)?.[1];
        if (!either || line.startsWith("⚑")) continue;
        const buttons = alertsOf(s).filter((a) => a.kind === "choice").flatMap((a) => a.answers);
        expect(buttons, line).toEqual(expect.arrayContaining(either.split("; or ")));
        offered.add(either.split(" ").at(0)!);
      }
    }
    expect([...offered].sort()).toEqual(expect.arrayContaining(["engage", "look", "make"]));
  });
  it("draws them out, is told when one can be had, and is told the day when they are gone in", () => {
    const s = fresh(2), read = on(s, /With respect to Mr Penhallow/).replace(/\s+/g, " ");
    say(s, /\((steer [^;)]*); set topsails\)/.exec(read)![1]!);
    say(s, "set topsails");
    on(s, /They've made sail after us/);
    on(s, /before (she|they) could get under/);
    const close = on(s, /The level is over/, 200);
    expect(close).toMatch(/night of the sixth/);
    expect(levelAim(s.clock.world)).toBe("The day is over.");
  });
  it("says that a ship bears with the order that fires on her, by her name, there being three of them", () => {
    const s = fresh(2);
    on(s, /With respect to Mr Penhallow/);
    say(s, "steer north-northeast, then set topsails");
    on(s, /They've made sail after us/);
    say(s, "look like a slack ship");
    on(s, /before (she|they) could get under/);
    for (const o of ["make for the Sentinelle", "beat to quarters", "hoist our colours"]) say(s, o);
    const read = on(s, /Our guns are not run out/, 40), order = /Our guns are not run out\. \(([^)]*)\)/.exec(read)![1]!;
    expect(order).toMatch(/^fire at the .+ as they bear$/);
    expect(say(s, order)).toMatch(/Shall I run out the (starboard|larboard) guns\?/);
    say(s, "yes");
    expect(ours(s.clock.world).guns!.fire).toBe("as-they-bear");
  });
});
