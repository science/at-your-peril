import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readCommandLog, replayCommands } from "../../src/cli/record.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { frigateAtSea } from "../orders/support.ts";

/** Running before a moderate breeze from the north under all sail, studding sails out. */
const running = () => createSession(frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 7 }));

/** Bring her to a beam reach and run on until the master asks about the studding sails. */
function untilAsked(s: Session): string[] {
  execute(s, "steer east");
  return execute(s, "wait 15");
}

describe("the master's inquiry, in the game", () => {
  it("he asks, by name of office, and the call for orders names his question", () => {
    const s = running();
    const out = untilAsked(s);
    const said = out.find((l) => l.includes("Master:"));
    expect(said).toMatch(/studding sails/);
    expect(said).toMatch(/Shall I take them in/);
    expect(out.at(-1)).toBe("⚑ Shall I take in the studding sails? (yes; no; or a new order)");
    expect(s.clock.paused).toBe(true);
  });

  it("make it so: he carries out his proposal, as the captain's order", () => {
    const s = running();
    untilAsked(s);
    expect(execute(s, "make it so")[0]).toMatch(/^Aye aye, sir: all plain sail/);
    expect(s.clock.world.sailOrder?.spec).toEqual({ kind: "make-sail", preset: "all plain sail" });
    expect(s.clock.world.officers.inquiry).toBeNull();
    expect(s.clock.paused).toBe(false);
  });

  it("yes and aye are answers too, with or without a sir", () => {
    for (const answer of ["yes", "Aye, sir.", "very well", "do so"]) {
      const s = running();
      untilAsked(s);
      execute(s, answer);
      expect(s.clock.world.sailOrder?.spec, answer).toEqual({ kind: "make-sail", preset: "all plain sail" });
    }
  });

  it("no: he leaves her as she is, and does not ask again until something changes", () => {
    const s = running();
    untilAsked(s);
    expect(execute(s, "no, leave them")).toEqual(["Aye aye, sir."]);
    expect(s.clock.world.sailOrder).toBeNull();
    const out = execute(s, "wait 15");
    expect(out.some((l) => l.includes("Master:"))).toBe(false);
  });

  it("a new order instead closes the question", () => {
    const s = running();
    untilAsked(s);
    execute(s, "make sail plain sail");
    expect(s.clock.world.officers.inquiry).toBeNull();
    expect(s.clock.world.sailOrder?.spec).toEqual({ kind: "make-sail", preset: "plain sail" });
  });

  it("replaying a command log puts the same question at the same moment, and takes the same answer", () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-inquiry-")), "game.jsonl");
    const a = createSession(demo(1), { scenario: "demo", seed: 1 });
    execute(a, `record ${file}`);
    execute(a, "make sail all sail");
    execute(a, "steer SW");
    execute(a, "next");
    execute(a, "steer SE"); // the wind abeam: the studding sails no longer draw
    const asked = execute(a, "wait 15");
    expect(asked.some((l) => l.includes("Master:"))).toBe(true);
    const at = a.clock.world.t;
    execute(a, "make it so");
    execute(a, "wait 5");
    execute(a, "quit");

    const log = readCommandLog(readFileSync(file, "utf8"));
    const b = createSession(demo(1), { scenario: "demo", seed: 1, autoPause: log.header.autoPause });
    const inquiries: number[] = [];
    b.observers.push((w, ev) => { for (const e of ev) if (e.type === "Inquiry") inquiries.push(w.t); });
    replayCommands(b, log);
    expect(inquiries).toContain(at);
    expect(b.clock.world.ship).toEqual(a.clock.world.ship);
  });
});
