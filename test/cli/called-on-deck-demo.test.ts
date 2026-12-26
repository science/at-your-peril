/** The meeting in the bay played as a player types it (docs/design/called-on-deck.md): what the officers put to him is said in orders that are read, and the day is told at its end. */
import { describe, expect, it } from "vitest";
import { calledOnDeckLevel } from "../../src/cli/called-on-deck-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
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
  it("draws them out, is told when one can be had, and is told the day when they are gone in", () => {
    const s = fresh(2), read = on(s, /With respect to Mr Penhallow/).replace(/\s+/g, " ");
    say(s, /\((steer [^;)]*); set topsails\)/.exec(read)![1]!);
    say(s, "set topsails");
    on(s, /They've made sail after us/);
    on(s, /before (she|they) could get back to/);
    const close = on(s, /The level is over/, 200);
    expect(close).toMatch(/night of the sixth/);
  });
});
