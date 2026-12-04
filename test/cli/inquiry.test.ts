import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readCommandLog, replayCommands } from "../../src/cli/record.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { frigateAtSea } from "../orders/support.ts";
import { createObject } from "../../src/objects/objects.ts";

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

  it("no: he leaves her as she is, and does not ask again for ten minutes", () => {
    const s = running();
    untilAsked(s);
    expect(execute(s, "no, leave them")).toEqual(["Aye aye, sir."]);
    expect(s.clock.world.sailOrder).toBeNull();
    expect(execute(s, "wait 9").some((l) => l.includes("Master:"))).toBe(false);
    expect(execute(s, "wait 2").some((l) => l.includes("Master:"))).toBe(true);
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

  it("the first lieutenant's question: a danger ahead; 'I know' is a no, and the officer of the watch still cries out", () => {
    const s = createSession(frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 8 }));
    const w = s.clock.world;
    w.objects.push(createObject("can", { id: "7", name: "the Mewstone buoy", x: w.ship.x, y: w.ship.y - 1600 }));
    execute(s, "steer south");
    const out = execute(s, "wait 15");
    expect(out.find((l) => l.includes("First lieutenant:"))).toMatch(/The Mewstone buoy is right ahead, sir, and closing/);
    expect(out.at(-1)).toMatch(/^⚑ Shall I alter course a point to (larboard|starboard)\? \(yes; no; or a new order\)$/);
    expect(execute(s, "I know, sir")).toEqual(["Aye aye, sir."]);
    const again = execute(s, "wait 15"); // once more, two minutes from it
    expect(again.find((l) => l.includes("First lieutenant:"))).toMatch(/The Mewstone buoy is right ahead/);
    expect(execute(s, "I know, sir")).toEqual(["Aye aye, sir."]);
    const cry = execute(s, "wait 15");
    expect(cry.some((l) => /The Mewstone buoy close aboard, right ahead, sir!/.test(l))).toBe(true);
    expect(cry.at(-1)).toMatch(/^⚑ Your orders, sir\?/);
  });
});
