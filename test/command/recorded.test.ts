import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import type { Classifier } from "../../src/command/jev.ts";
import { RecordedClassifier, Recording } from "../../src/command/recorded.ts";

const file = () => join(mkdtempSync(join(tmpdir(), "rec-")), "r.json");

describe("a recording of paid answers", () => {
  it("saves what was put and reads it back", () => {
    const f = file();
    const r = new Recording(f);
    r.put("k1", "tack", { a: 1 });
    r.save();
    expect(new Recording(f).get("k1")).toEqual({ a: 1 });
  });

  it("drops answers no longer asked for when pruned after a full live run", () => {
    const f = file();
    const r = new Recording(f);
    r.put("old", "steer 330", 1);
    r.put("kept", "tack", 2);
    r.save();
    const again = new Recording(f);
    again.get("kept");
    again.put("new", "wear", 3);
    again.save({ prune: true });
    expect(Object.keys(JSON.parse(readFileSync(f, "utf8")))).toEqual(["kept", "new"]);
  });

  it("asks a live service each thing once in a run, whatever is on the record from before", async () => {
    const asked: string[] = [], ctx: ParseContext = { presets: [], marks: [] };
    const live = { classify: async (clause: string) => { asked.push(clause); return { n: asked.length } as never; } } as Classifier;
    const f = file(), before = new RecordedClassifier(new Recording(f), live);
    await before.classify("tack", ctx);
    before.recording.save();
    const again = new RecordedClassifier(new Recording(f), live);
    expect([await again.classify("tack", ctx), await again.classify("tack", ctx)]).toEqual([{ n: 2 }, { n: 2 }]);
    expect(asked).toEqual(["tack", "tack"]);
  });
});
