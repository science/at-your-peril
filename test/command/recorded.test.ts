import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Recording } from "../../src/command/recorded.ts";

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
});
