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
it("takes a word written over another for one step", () => {
  const u = new Undo(at("went straight off"));
  u.moved(5, 13);
  u.change(at("went a off", 6));
  u.change(at("went at off", 7));
  const s = u.undo()!;
  expect(s).toEqual({ text: "went straight off", from: 5, to: 13 });
  expect(u.redo()!.text).toBe("went at off");
});
it("puts the caret back where it was when the thing was done", () => {
  const u = new Undo(at("one two three"));
  u.moved(4, 8);
  u.change(at("one three", 4));
  expect(u.undo()).toEqual({ text: "one two three", from: 4, to: 8 });
});
it("begins another step when he writes in another place", () => {
  const u = new Undo();
  typed(u, "abc");
  u.moved(0, 0);
  u.change(at("xabc", 1));
  expect(u.undo()!.text).toBe("abc");
});
it("forgets what could be done again once something else is written", () => {
  const u = new Undo();
  typed(u, "one two");
  u.undo();
  u.change(at("one x"));
  expect(u.redo()).toBeNull();
});
