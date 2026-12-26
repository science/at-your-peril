/** The watched pickup as it is started and kept: Erquy's alarm given on the command line, in the log and in the game played again (docs/design/the-pickup-watched.md). */
import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "../../src/cli/args.ts";
import { main } from "../../src/cli/play.ts";
import { startLevel } from "../../src/cli/game.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { readCommandLog } from "../../src/cli/record.ts";

describe("pickup-watched", () => {
  it("takes the alarm from the command line, and refuses what is not one", () => {
    expect(parseArgs(["pickup-watched", "--attention", "0.2"]).attention).toBe(0.2);
    expect(parseArgs(["pickup-watched"]).attention).toBeUndefined();
    expect(() => parseArgs(["pickup-watched", "--attention", "2"])).toThrow(/0 to 1/);
    expect(() => parseArgs(["pickup-watched", "--attention"])).toThrow(/0 to 1/);
  });
  it("is in no menu", () => expect(SCENARIOS["pickup-watched"]!.hidden).toBe(true));
  it("keeps the alarm in the game's log, so that the game played again has the same people about", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-watched-")), file = join(dir, "game.jsonl");
    await main(["new", "pickup-watched", "--seed", "4", "--attention", "0.7", "--game", file], dir);
    const log = readCommandLog(readFileSync(file, "utf8")), again = startLevel("pickup-watched", { seed: 4, autoPause: "off", station: null, save: null, replay: log });
    if ("error" in again) throw new Error(again.error);
    expect(again.session.clock.world.cliff!.pickup!.attention).toBe(0.7);
    expect(again.session.clock.world.cliff!.pickup!.watch.rounds).toBe(3);
  });
});
