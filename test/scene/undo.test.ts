import { expect, it } from "vitest";
import { Undo, type State } from "../../tools/scene/src/undo.ts";

const at = (text: string, from = text.length): State => ({ text, from, to: from });
const typed = (u: Undo, text: string, start = "") => { for (let i = 1; i <= text.length; i++) u.change(at(start + text.slice(0, i))); };

it("goes back by the word, and on again", () => {
  const u = new Undo();
  typed(u, "raked us twice");
  expect(u.undo()!.text).toBe("raked us ");
  expect(u.undo()!.text).toBe("raked ");
  expect(u.redo()!.text).toBe("raked us ");
  expect(u.undo()!.text).toBe("raked ");
  expect(u.undo()!.text).toBe("");
  expect(u.undo()).toBeNull();
});
it("keeps what was on the sheet when a wording is put in its place", () => {
  const u = new Undo();
  typed(u, "My own");
  u.change(at("The clerk's wording."));
  expect(u.undo()!.text).toBe("My own");
  expect(u.redo()!.text).toBe("The clerk's wording.");
});
it("takes a word replaced for one step, and what is typed after it for another", () => {
  const u = new Undo(at("went straight off"));
  u.change({ text: "went a off", from: 6, to: 6 });
  u.change({ text: "went at off", from: 7, to: 7 });
  expect(u.undo()!.text).toBe("went a off");
  expect(u.undo()!.text).toBe("went straight off");
});
it("forgets what could be done again once something else is written", () => {
  const u = new Undo();
  typed(u, "one two");
  u.undo();
  u.change(at("one x"));
  expect(u.redo()).toBeNull();
});
