/**
 * A landsman's word taken, and answered in the sea's (T108, docs/design/words-aboard.md): the order is carried out,
 * the officer's answer names the sea's word, and the first time in a game he adds a word of it.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { journalReport, readJournal } from "../../src/cli/journal.ts";
import { createSession, execute, submit } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { conOf } from "../../src/orders/con.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { frigateAtSea } from "../orders/support.ts";

const atSea = () => createSession(frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 }), { autoPause: "off" });

describe("the officer answers a landsman's order in the sea's word (T108)", () => {
  it("carries it out, names the sea's word, and the first time says it is the sea's", () => {
    const s = atSea(), heading = ours(s.clock.world).ship.heading;
    expect(execute(s, "two points to the right")).toEqual(["Master: Two points to starboard, aye aye, sir. We say starboard aboard ship, sir."]);
    expect(ours(s.clock.world).order?.spec).toMatchObject({ kind: "steer" });
    expect(((ours(s.clock.world).order!.spec as { heading: number }).heading - heading + 360) % 360).toBeCloseTo(22.5, 0);
    // The second time: the sea's word in his answer, and no more.
    expect(execute(s, "a point to the right")).toEqual(["Master: A point to starboard, aye aye, sir."]);
  });

  it("an answer that already names the sea's word is left as it is, with the word of it once", () => {
    const s = atSea();
    expect(execute(s, "stop")).toEqual(["Master: Heave to, aye aye, sir. A ship under sail stops by heaving to, sir: her sails set to work one against another."]);
    expect(ours(s.clock.world).crew.manoeuvre?.kind).toBe("heave-to");
  });

  it("each word once: a second landsman's word is told the first time it is used", () => {
    const s = atSea();
    execute(s, "two points to the left");
    expect(execute(s, "two points to the right")).toEqual(["Master: Two points to starboard, aye aye, sir. We say starboard aboard ship, sir."]);
  });

  it("an order he cannot carry out is not answered as though taken: no sea's word put before his reason (the agent's UAT, 2026-12-19)", () => {
    const s = createSession(frigateAtSea({ preset: "all sail", windKn: 14, speedKn: 5 }), { autoPause: "off" });
    expect(execute(s, "speed up")).toEqual(["Master: She has every stitch she owns set, sir. We make sail for more way on her, sir."]);
  });

  it("asked with the master at the helm, the master asks which (the agent's UAT, 2026-12-19: at quarters the officer of the watch asked)", () => {
    const s = createSession(knowTheFrenchIn(createFirstCommand(1)), { autoPause: "off" });
    execute(s, "make for the vigilante");
    expect(conOf(s.clock.world).helm).toBe("master");
    const said = execute(s, "turn her round");
    expect(said.at(-1)).toMatch(/^(?:Master|Mr \w+ \(Master\)|Mr [\w ]+, master): Turn her round, sir\? Tack or wear\?$/);
  });

  it("a line of the sea's own is answered as before", () => {
    expect(execute(atSea(), "two points to larboard")).toEqual(execute(atSea(), "two points to larboard"));
    expect(execute(atSea(), "two points to larboard")[0]).toBe("Master: Aye aye, sir.");
  });

  it("two sea meanings: the officer asks, and the answer is the order", () => {
    const s = atSea();
    expect(execute(s, "turn her round")).toEqual(["Officer of the watch: Turn her round, sir? Tack or wear?"]);
    expect(execute(s, "wear")[0]).toMatch(/^Master: Wear ship, aye aye, sir\./);
  });

  it("how far to larboard: the answer is taken as that much to larboard", () => {
    const s = atSea();
    expect(execute(s, "turn left")).toEqual(["Officer of the watch: How far to larboard, sir?"]);
    expect(execute(s, "two points")).toEqual(["Master: Two points to larboard, aye aye, sir. We say larboard aboard ship, sir."]);
  });

  it("going below and on deck by a landsman's word: done, and the word of it once", () => {
    const s = atSea();
    const below = execute(s, "go downstairs");
    expect(below).toEqual([...execute(atSea(), "go below"), "Officer of the watch: We say below aboard ship, sir."]);
    s.clock.world.t += 120;
    expect(execute(s, "go upstairs").at(-1)).toBe("Officer of the watch: We say on deck, sir.");
    s.clock.world.t += 120;
    expect(execute(s, "go downstairs").at(-1)).not.toMatch(/We say/);
  });

  it("go above, from below, is coming on deck (T223: it was taken for the weather gauge)", () => {
    for (const line of ["go above", "above", "go up", "come up on deck"]) {
      const s = atSea();
      execute(s, "go below");
      s.clock.world.t += 120;
      const said = execute(s, line);
      const t = atSea();
      execute(t, "go below");
      t.clock.world.t += 120;
      expect(said, line).toEqual(execute(t, "go on deck"));
    }
  });

  it("the journal keeps the landsman's words, and its report lists them", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-landsman-")), "j.jsonl");
    const s = createSession(frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 }), { autoPause: "off", scenario: "test", seed: 1, journal: { file } });
    await submit(s, "two points to the left");
    await submit(s, "steer south");
    const rows = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as { line: string; landsman?: string[] });
    expect(rows.find((r) => r.line === "two points to the left")?.landsman).toEqual(["left"]);
    expect(rows.find((r) => r.line === "steer south")?.landsman).toBeUndefined();
    expect(journalReport([readJournal(readFileSync(file, "utf8"))])).toMatch(/Landsman's words[^\n]*\n\s+"two points to the left": left \(larboard\)/);
  });
});
