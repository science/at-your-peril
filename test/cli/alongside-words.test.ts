/**
 * Words from the user's hoy journals (docs/design/alongside-by-hand.md, A7), as the session takes
 * them: the three topsails shivered at a word, the boarders asked after, the side of her named by
 * the wind, "follow the hoy", and slips of the pen put right.
 */
import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { journalReport, readJournal } from "../../src/cli/journal.ts";
import { createSession, execute, submit } from "../../src/cli/session.ts";
import { correctSlips } from "../../src/command/slips.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea, hoyUnderWay, sail } from "../orders/support.ts";

/** The frigate heading east under topsails, the wind from the north; the hoy 150 m ahead and 40 m to the north (to windward), steering east at 4 knots. */
function withHoy() {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x: 150, y: 40, course: 90, kn: 4 });
  return createSession(w, { autoPause: "off" });
}
const task = (s: ReturnType<typeof withHoy>) => ours(s.clock.world).crew.task;

describe("shiver the topsails", () => {
  it("spills all three, and fills them again at a word", () => {
    const s = withHoy(), trim = ours(s.clock.world).ship.trim;
    expect(execute(s, "shiver the topsails")).toEqual(["Master: Shiver the topsails, aye aye, sir."]);
    expect([trim.fore.mode, trim.main.mode, trim.mizzen.mode]).toEqual(["luff", "luff", "luff"]);
    expect(trim.spanker.mode).toBe("auto");
    expect(execute(s, "shiver the topsails")).toEqual(["Master: The topsails are shivering already, sir."]);
    expect(execute(s, "fill the topsails")).toEqual(["Master: Fill the topsails, aye aye, sir."]);
    expect([trim.fore.mode, trim.main.mode, trim.mizzen.mode]).toEqual(["auto", "auto", "auto"]);
  });
  it("with one shivering already, the other two", () => {
    const s = withHoy(), trim = ours(s.clock.world).ship.trim;
    execute(s, "shiver the main topsail");
    expect(execute(s, "shiver topsails")).toEqual(["Master: Shiver the topsails, aye aye, sir."]);
    expect([trim.fore.mode, trim.main.mode, trim.mizzen.mode]).toEqual(["luff", "luff", "luff"]);
  });
});

describe("the boarders asked after", () => {
  for (const line of ["prepare boarders", "stand by to board", "muster the boarders", "prepare the boarders", "boarders stand by", "ready the boarders", "prepare to board"]) {
    it(`"${line}" is no order to lay her aboard, nor boarders away`, () => {
      const s = withHoy();
      const out = execute(s, line);
      expect(out).toEqual(["First lieutenant: We're not at quarters, sir, and the boarders are mustered when the drum beats. Shall I beat to quarters?"]);
      expect(task(s)).toBeNull();
    });
  }
  it("not at quarters: he asks, and yes beats to quarters", () => {
    const s = withHoy(), w = s.clock.world;
    execute(s, "prepare boarders");
    expect(w.officers.inquiry?.kind).toBe("to-quarters");
    sail(w, 30); // the question stands while the game runs
    expect(w.officers.inquiry?.kind).toBe("to-quarters");
    expect(execute(s, "yes")[0]).toMatch(/^First lieutenant: Beat to quarters, aye aye, sir/);
    expect(ours(w).quarters).not.toBeNull();
    expect(w.officers.inquiry).toBeNull();
  });
  it("the question is dropped if the drum beats by another order", () => {
    const s = withHoy(), w = s.clock.world;
    execute(s, "prepare boarders");
    execute(s, "beat to quarters");
    sail(w, 2);
    expect(w.officers.inquiry).toBeNull();
  });
  it("at quarters and not yet cleared: the minutes left", () => {
    const s = withHoy(), w = s.clock.world;
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION - 200);
    expect(execute(s, "muster the boarders")).toEqual(["First lieutenant: The boarders will be mustered as she clears for action, sir: four minutes more."]);
  });
  it("cleared for action: they are mustered", () => {
    const s = withHoy(), w = s.clock.world;
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION + 5);
    expect(execute(s, "stand by to board")).toEqual(["First lieutenant: The boarders are mustered, sir."]);
  });
});

describe("the side of her named by the wind, and following her", () => {
  it("on her lee side: her starboard side here, the wind being north and her course east", () => {
    const s = withHoy();
    expect(execute(s, "come alongside the hoy on her lee side")[0]).toMatch(/^Master: Lay the hoy aboard, aye aye, sir\. I have the ship now, sir\. Larboard side to, on her starboard side: /);
    const t = task(s);
    expect(t?.kind === "alongside" && t.side).toBe("starboard");
  });
  it("to windward of her: her larboard side", () => {
    const s = withHoy();
    execute(s, "lay her aboard to windward");
    const t = task(s);
    expect(t?.kind === "alongside" && t.side).toBe("larboard");
  });
  it("follow the hoy: the master keeps station two cables astern of her", () => {
    const s = withHoy();
    expect(execute(s, "follow the hoy")[0]).toMatch(/^Master: Keep station 2 cables astern of the hoy, aye aye, sir/);
    const st = ours(s.clock.world).crew.station;
    expect(st?.late).toBeFalsy(); // the master cons her: no officer of the watch following her helm
  });
});

describe("slips of the pen", () => {
  const KNOWN = new Set(["lay", "the", "hoy", "alongside", "aboard", "resume", "steer", "sheet", "match", "her", "speed", "shorten", "sail", "board", "topsails"]);
  it("one slip from exactly one known word, in a word of five letters or more, is put right", () => {
    expect(correctSlips("lay the hoy alonside", KNOWN)).toEqual({ text: "lay the hoy alongside", fixes: [["alonside", "alongside"]] });
    expect(correctSlips("resme", KNOWN)).toEqual({ text: "resume", fixes: [["resme", "resume"]] }); // a letter dropped
    expect(correctSlips("match her spead", KNOWN)).toEqual({ text: "match her speed", fixes: [["spead", "speed"]] }); // a letter changed
    expect(correctSlips("shortten sail", KNOWN)).toEqual({ text: "shorten sail", fixes: [["shortten", "shorten"]] }); // a letter added
    expect(correctSlips("shiver the tospails", KNOWN)).toEqual({ text: "shiver the topsails", fixes: [["tospails", "topsails"]] }); // two swapped
  });
  it("two candidates, a short word, a known word, two slips, or figures: left alone", () => {
    expect(correctSlips("steet 090", KNOWN)).toBeNull(); // steer or sheet
    expect(correctSlips("bord her", KNOWN)).toBeNull(); // four letters
    expect(correctSlips("lay the hoy alongside", KNOWN)).toBeNull();
    expect(correctSlips("lay the hoy alnside", KNOWN)).toBeNull(); // two letters dropped
    expect(correctSlips("steer 28500", KNOWN)).toBeNull();
  });

  it("the session takes the corrected line, and the answer names the order as he took it", () => {
    const s = withHoy();
    expect(execute(s, "lay the hoy alonside")[0]).toMatch(/^Master: Lay the hoy aboard, aye aye, sir\./);
    expect(task(s)?.kind).toBe("alongside");
  });
  it("a deck order and a session command are corrected too", () => {
    const s = withHoy(), trim = ours(s.clock.world).ship.trim;
    expect(execute(s, "shiver the topsials")).toEqual(["Master: Shiver the topsails, aye aye, sir."]);
    expect(trim.main.mode).toBe("luff");
    execute(s, "pause");
    expect(execute(s, "resme")).toEqual(execute(withHoy(), "resume"));
  });
  it("a line that still makes no sense when corrected is answered as it was typed", () => {
    const s = withHoy();
    expect(execute(s, "alonside the moon")).toEqual(execute(withHoy(), "alonside the moon"));
    expect(execute(s, "steet 090")[0]).toMatch(/I don't|understand|Sir\?/i);
  });
  it("the journal keeps the line as typed and the correction; a line understood as typed has none", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-slips-")), "j.jsonl");
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
    hoyUnderWay(w, { x: 150, y: 40, course: 90, kn: 4 });
    const s = createSession(w, { autoPause: "off", scenario: "test", seed: 1, journal: { file } });
    await submit(s, "lay the hoy alonside");
    await submit(s, "steer south");
    const [slip, plain] = readJournal(readFileSync(file, "utf8"));
    expect(slip).toMatchObject({ line: "lay the hoy alonside", kind: "order", tier: "lexicon", corrected: [["alonside", "alongside"]] });
    expect(plain!.corrected).toBeUndefined();
    // The report lists each slip, for a person to check it was what was meant.
    const report = journalReport([[slip!, plain!]]);
    expect(report).toMatch(/Slips put right \(1\):\n {2}"lay the hoy alonside": alonside read as alongside \(order, lexicon\)/);
    expect(journalReport([[plain!]])).toContain("Slips put right (0):");
  });
});
