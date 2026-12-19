/**
 * The disguise's value read from the words (T120; prepared for the re-record): once Jev names `disguise_ship`, or the
 * model gives kind `disguise` with its `how` in detail_words, `disguiseValues` says which disguise is meant. Every Jev
 * and model line of the fixture's disguise groups must read as its group does, so the run finds them right; and the
 * model's own `how` words read as themselves.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { disguiseValues } from "../../src/command/deck-lexicon.ts";
import { normalise } from "../../src/command/normalise.ts";

const CTX: ParseContext = { presets: ["topsails", "plain sail"], marks: [], vessels: ["marie-jeanne"] };
interface Group { id: string; expect?: { intent?: { kind: string; how?: string } }; jev?: string[]; model?: string[] }
const groups: Group[] = [];
const walk = (o: unknown): void => {
  if (Array.isArray(o)) o.forEach(walk);
  else if (o && typeof o === "object") {
    const g = o as Group;
    if (typeof g.id === "string" && g.id.startsWith("disguise-")) groups.push(g);
    Object.values(o).forEach(walk);
  }
};
walk(JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "commands.json"), "utf8")));

describe("the disguise read from the words, for Jev's verb and the model's kind", () => {
  it("finds the six groups", () => {
    expect(groups.map((g) => g.id).sort()).toEqual(["disguise-below", "disguise-end", "disguise-hail-french", "disguise-slack", "disguise-up", "disguise-wave"]);
  });

  for (const g of groups) {
    it(`reads every Jev and model line of ${g.id} as ${g.expect?.intent?.how}`, () => {
      for (const line of [...(g.jev ?? []), ...(g.model ?? [])]) {
        expect(disguiseValues(normalise(line).text, CTX), line).toEqual(g.expect!.intent);
      }
    });
  }

  it("reads the model's own words for each disguise as themselves", () => {
    for (const how of ["wave", "below", "hail-french", "slack", "up", "end"]) {
      expect(disguiseValues(how, CTX), how).toEqual({ kind: "disguise", how });
    }
  });
});
