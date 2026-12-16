/**
 * The escorts together, the switch (tickets.md, T71; docs/design/the-escorts-together.md, E1 and E2): `--escorts
 * coordinated` gives the first command's escorts the commodore's orders before the action, the brig to hold and the
 * lugger to rake; it is kept in the game's header, so a replay and every move play the same; as now, neither has them.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { main, readGame, resumeGame } from "../../src/cli/play.ts";
import { execute } from "../../src/cli/session.ts";
import type { Captain } from "../../src/orders/captain.ts";
import type { World } from "../../src/orders/world.ts";

const OPTS = { seed: 6, autoPause: "normal", station: null, save: null, par: false } as const;
const captain = (w: World, id: string) => w.ships.find((v) => v.id === id)!.officer as Captain;
const root = () => mkdtempSync(join(tmpdir(), "escorts-t71-"));

describe("the escorts' orders before the action (T71)", () => {
  it("coordinated: the brig holds and the lugger rakes, each told of the other", () => {
    const r = startLevel("first-command", { ...OPTS, escorts: "coordinated" });
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    expect(w.escorts).toBe("coordinated");
    expect(captain(w, "vigilante").consort).toEqual({ role: "hold", with: "furet" });
    expect(captain(w, "furet").consort).toEqual({ role: "rake", with: "vigilante" });
  });

  it("as now (the default): neither has orders, and the world says nothing of it", () => {
    const r = startLevel("first-command", { ...OPTS });
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    expect(w.escorts).toBeUndefined();
    expect(captain(w, "vigilante").consort).toBeUndefined();
    expect(captain(w, "furet").consort).toBeUndefined();
  });

  it("is kept in the REPL's record and played again by the replay; as now, not written", () => {
    const r = startLevel("first-command", { ...OPTS, escorts: "coordinated" });
    if ("error" in r) throw new Error(r.error);
    const file = join(root(), "rec.jsonl");
    execute(r.session, `record ${file}`);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.escorts).toBe("coordinated");
    const again = startLevel("first-command", { ...OPTS, replay: log });
    if ("error" in again) throw new Error(again.error);
    expect(captain(again.session.clock.world, "furet").consort?.role).toBe("rake");

    const own = startLevel("first-command", { ...OPTS });
    if ("error" in own) throw new Error(own.error);
    const f2 = join(root(), "rec2.jsonl");
    execute(own.session, `record ${f2}`);
    expect(readGame(readFileSync(f2, "utf8")).header.escorts).toBeUndefined();
  });

  it("play.ts new --escorts coordinated keeps it in the game, and every move plays under it", async () => {
    const dir = root(), file = join(dir, "g.jsonl");
    await main(["new", "first-command", "--seed", "6", "--escorts", "coordinated", "--game", file], dir);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.escorts).toBe("coordinated");
    expect(resumeGame(log, { par: false }).session.clock.world.escorts).toBe("coordinated");
    expect((await main(["new", "first-command", "--escorts", "together"], dir)).join("\n")).toMatch(/Usage/);
  }, 600_000);

  it("other levels ignore it", () => {
    const r = startLevel("sham-fight", { ...OPTS, escorts: "coordinated" });
    if ("error" in r) throw new Error(r.error);
    expect(r.session.clock.world.escorts).toBeUndefined();
  });
});
