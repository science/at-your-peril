/**
 * "Head to port" (the user, 2027-01-01): "The command "head to port" or "head out to sea" both should be basically saying "end the mission" I think - so that's a term that can have
 * general use." The plain ways of saying it are one order; and port is the larboard side too, which stays the helm's.
 */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { keptWorld } from "../support/kept.ts";

const sea = keptWorld(() => createFirstCommand(1)), coast = keptWorld(() => landingLevel(1, 29));
const at = (w = sea()) => contextFor(w);
const kind = (line: string, ctx = at()): string => { const r = interpretOffline(line, ctx); return r.unresolved ? "not understood" : r.reply.kind === "directive" ? r.reply.directive.intent.kind : r.reply.kind; };

describe("going home, said plainly", () => {
  it("the whole line is the order to end the day", () => {
    const ctx = at();
    for (const x of ["head to port", "head to port.", "head back to port", "head for port", "head for home", "make for home", "make for port", "return to port", "let's return to port", "go back to port", "sail back to port", "put back to port", "let's go home", "let's head home",
      "head home", "sail home", "take us home", "take her home", "take us back to port", "bring us home", "set a course for home", "set course for port", "steer for home", "let's head to port", "let's head for port", "run for port", "put into port", "time to go home", "we're going home",
      "let's call it a day", "make for Plymouth", "return to Plymouth", "return to harbour", "head back to harbour", "ok, let's go home now", "end the mission", "finish the mission", "that will do for today", "let's end the mission"]) expect(kind(x, ctx), x).toBe("make-port");
  });

  it("port is the larboard side where a turn is meant", () => {
    const ctx = at();
    for (const x of ["ten degrees to port", "two points to port", "alter course ten degrees to port", "turn two points to port"]) expect(kind(x, ctx), x).toBe("steer");
    for (const x of ["turn to port", "hard to port", "turn hard to port", "swing her to port", "steer to port", "come to port", "bring her to port", "go to port"]) expect(kind(x, ctx), x).not.toBe("make-port");
    expect(interpretOffline("turn to port", ctx).reply).toMatchObject({ kind: "clarify", question: "How far to port, sir?" });
    expect(interpretOffline("hard to port", ctx).reply).toMatchObject({ kind: "clarify", question: "How far to port, sir?" });
  });

  it("on the French coast by night they are all an order to take her out to sea", () => {
    const ctx = at(coast());
    for (const x of ["head to port", "head out to sea", "make for home", "return to port", "let's go home", "make for Plymouth", "head back to Jersey", "end the mission", "that will do for tonight"]) expect(kind(x, ctx), x).toBe("stand-out");
    expect(kind("turn to port", ctx)).not.toBe("stand-out");
  });
});
