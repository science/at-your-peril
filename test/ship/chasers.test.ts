/**
 * The guns each class may shift to a chase port (docs/design/chasers.md, model 1).
 */
import { describe, expect, it } from "vitest";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { classFingerprint } from "../../src/trials/sail-table.ts";

describe("the chase guns of each class", () => {
  for (const cls of SHIP_CLASSES) {
    it(`${cls.id}: every gun listed is hers, a long gun, and each port's guns are one (the gun-brig's) or a pair across the deck`, () => {
      for (const c of cls.chasers ?? []) {
        const g = cls.armament?.find((x) => x.id === c.gun);
        expect(g, c.gun).toBeDefined();
        expect(GUN_KINDS[g!.kind]!.carronade, c.gun).toBe(false);
        const fellow = cls.chasers!.find((x) => x !== c && x.port === c.port);
        if (!fellow) continue; // one gun at the port: the gun-brig's long gun forward (the user, 2026-12-11)
        const f = cls.armament!.find((x) => x.id === fellow.gun);
        expect(f && f.side !== g!.side && f.deck === g!.deck && f.number === g!.number, c.gun).toBe(true);
      }
    });
  }
  it("the Apollo shifts her forecastle long 9s to the bow and her quarterdeck long 9s to the stern", () => {
    const bow = APOLLO.chasers!.filter((c) => c.port === "bow").map((c) => c.gun).sort();
    const stern = APOLLO.chasers!.filter((c) => c.port === "stern").map((c) => c.gun).sort();
    expect(bow).toEqual(["forecastle-larboard-1", "forecastle-starboard-1"]);
    expect(stern).toEqual(["quarterdeck-larboard-6", "quarterdeck-starboard-6"]);
  });
  it("the Thames shifts long 12s both ways, the brig-sloop her long 6s to the bow only", () => {
    expect(THAMES.chasers!.map((c) => c.port).sort()).toEqual(["bow", "bow", "stern", "stern"]);
    expect(ALBATROSS.chasers!.map((c) => c.port)).toEqual(["bow", "bow"]);
  });
  it("the lugger shifts her aftermost pair of long 6s to the stern, and has none for the bow (chase-guns.md, the Revanche)", () => {
    expect(LUGGER.chasers).toEqual([{ gun: "upper-larboard-4", port: "stern" }, { gun: "upper-starboard-4", port: "stern" }]);
  });
  it("the chase guns change nothing in her sailing: the sail table's fingerprint leaves them out", () => {
    expect(classFingerprint({ ...APOLLO, chasers: [] })).toBe(classFingerprint(APOLLO));
  });
});
