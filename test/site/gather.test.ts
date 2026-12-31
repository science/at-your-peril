/** The gate on what goes out to the public site (docs/design/the-public-site.md, "The gate"). */
import { describe, expect, it } from "vitest";
import { allowed, PICTURE_MOST, wrongWith } from "../../tools/site/gather.ts";

const wrong = (path: string, text = "", bytes = text.length) => wrongWith(path, bytes, () => text).join("\n");

describe("what may go", () => {
  it("the game's own files", () => { for (const p of ["index.html", "assets/game-dlLB6FZy.js", "deck/index.html", "scene/stills/mem-daybreak.webp", "scene/plates/evening-clean/ids.png", "coast/saint-brieuc.packed"]) expect(wrong(p), p).toBe(""); });
  it("nothing that is not on the list, wherever it has been put", () => {
    for (const p of ["assets/index-x.js.map", "assets/apollo-S6kyuDH4.ts", "assets/gate.sh", "viz/index.html", "docs/design/decisions.md", "journal/2026.jsonl", "saves/captain.json", "scene/raw/x.png", "scene/stills/x.png", "scene/stills/deep/x.webp",
      "scene/stills/../../x.webp", "deck/.env", "credentials/env.production", "scene/scenes.html", "scene/stills/.x.webp", "xindex.html", "CLAUDE.md"]) { expect(allowed(p), p).toBe(false); expect(wrong(p), p).toMatch(/not on the list/); }
  });
});
describe("what is in a file that may go", () => {
  const js = "assets/main-x.js";
  it("no path of a machine, no map, no address, no key", () => {
    for (const [text, why] of [['"/home/hale/dev/x"', /somebody's machine/], ["/Users/hale/x", /somebody's machine/], ["//# sourceMappingURL=x.js.map", /map of the source/], ['"hale@example.org"', /email/],
      [`k="sk-${"a1".repeat(12)}"`, /a key/], [`ghp_${"a1".repeat(12)}`, /GitHub/], ["AKIAABCDEFGHIJKLMNOP", /Amazon/], ["-----BEGIN RSA PRIVATE KEY-----", /private key/], [`TYPESAFE_API_KEY="${"x".repeat(12)}"`, /a key/]] as const)
      expect(wrong(js, text), text).toMatch(why);
  });
  it("the game's own words are no fault", () => expect(wrong(js, 'process.env.TYPESAFE_API_KEY; import x from "@typesafe-ai/sdk"; `/game/src/cli`; "Lat. 48@2"; a@b')).toBe(""));
  it("a font maker's address may stand in his own notice", () => { expect(wrong("scene/fonts/OFL.txt", "x <a@b.org>")).toBe(""); expect(wrong("scene/fonts/OFL.txt", "/home/hale")).toMatch(/machine/); });
  it("a picture that has not been made ready", () => { expect(wrong("scene/stills/x.webp", "", PICTURE_MOST + 1)).toMatch(/3\.0 MB/); expect(wrong("scene/stills/x.webp", "", 4e5)).toBe(""); });
});
