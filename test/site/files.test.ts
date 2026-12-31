/** The player's own files on the public site: what its address may ask for, his saves out and in, the record of a game (docs/design/the-public-site.md). */
import { describe, expect, it } from "vitest";
import { argsFor, deckQuery, FOR_PLAYERS, LEVELS } from "../../tools/site/src/asked.ts";
import { readSaveFile, recordOf, saveFile } from "../../tools/site/src/files.ts";
import { LEVELS as MENU } from "../../src/cli/levels.ts";

describe("the address", () => {
  it("starts the players' game, and a level only from the list", () => {
    expect(argsFor("")).toEqual(FOR_PLAYERS);
    expect(argsFor("?level=narrows")).toEqual([...FOR_PLAYERS, "narrows"]);
    for (const no of ["?level=pilots-channel", "?level=--dev", "?level=demo", "?args=--dev", "?level=narrows%20--dev", "?dev&seed=3", "?level="]) expect(argsFor(no), no).toEqual(FOR_PLAYERS);
  });
  it("every level on the list is one that the game's menu has", () => { for (const l of LEVELS) expect(MENU.map((x) => x.name), l).toContain(l); });
  it("the deck is asked for in its older view, or lightly drawn, and no other way", () => {
    expect(deckQuery("?view=old&level=hoy")).toBe("?view=old"); expect(deckQuery("?view=new&quality=low")).toBe("?view=new&quality=low");
    expect(deckQuery("?bench&view=x&quality=high")).toBe("");
  });
});

describe("a save in a file", () => {
  const F = "/game/saves/", files: [string, string][] = [["/game/saves/captain.career.json", '{"name":"Hale"}'], ["/game/saves/captain.day.json", '{"v":1}']];
  it("comes back as it went out", () => expect(readSaveFile(F, saveFile(F, files, new Date(0)))).toEqual({ files }));
  it("is refused, with the reason, when it is no save of this game's", () => {
    const made = (o: object) => JSON.stringify({ kind: "at-your-peril save", v: 1, files: { "captain.json": "{}" }, ...o });
    expect(readSaveFile(F, made({}))).toHaveProperty("files");
    for (const [text, why] of [["x", /not a save/], ["null", /not a save/], [made({ kind: "y" }), /not a save/], [made({ v: 2 }), /later making/], [made({ files: {} }), /nothing in/],
      [made({ files: { "../../index.html": "{}" } }), /not a save/], [made({ files: { "captain.json": 3 } }), /not a save/], [made({ files: { "captain.json": "{" } }), /damaged/]] as const) {
      const r = readSaveFile(F, text); expect("error" in r && r.error, text).toMatch(why);
    }
  });
});

it("the record of a game says which, when, and how many lines were typed in it", () => {
  const row = '{"v":1,"wall":"2026-12-30T22:00:01.000Z","t":0,"line":"make sail"}';
  expect(recordOf("/game/journal/2026-12-30T22-00-00-first-command.jsonl", `{"rec":"start"}\n${row}\n${row}\n`)).toEqual({ path: "/game/journal/2026-12-30T22-00-00-first-command.jsonl", level: "first-command", when: "2026-12-30 22:00", typed: 2 });
});
