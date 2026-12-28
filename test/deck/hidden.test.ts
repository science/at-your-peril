/**
 * A mark on the land behind our own sails, or our own ship (the agent's play of the pilot's channel from the page, 2026-12-28; hidden.ts): said under its
 * name, with the key to the place on deck it can be seen from; and steady, whatever her roll does to the edge of a sail.
 */
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { blocks, blockersOf, hiddenBehind, inTheWay, screens, stopped } from "../../tools/deck/src/blocked.ts";
import { hidWords, HiddenMarks, sailWord, type Looks } from "../../tools/deck/src/hidden.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";

const LARBOARD = 0, STARBOARD = 1, TAFFRAIL = 2, SHROUDS = 4;
const whole = (by: string): (string | null)[] => [by, by, by], clear: (string | null)[] = [null, null, null];
/** From every place on deck: hidden by the mainsail, but from those named. */
const from = (...open: number[]): (string | null)[][] => [0, 1, 2, 3, 4].map((s) => (open.includes(s) ? clear : whole("mainsail")));
const looks = (m: Record<string, (string | null)[][]>): Looks => new Map(Object.entries(m));

describe("a mark behind our own sails", () => {
  it("is hidden when every point of it is, and is told by the sail with the place it can be seen from", () => {
    const h = new HiddenMarks();
    h.look(0, looks({ rock: from(LARBOARD), mill: from(LARBOARD, STARBOARD) }));
    expect(h.of("rock", STARBOARD)).toEqual({ by: "mainsail", go: LARBOARD });
    expect(h.of("mill", STARBOARD)).toBeNull();
    expect(h.of("rock", LARBOARD)).toBeNull();
    expect(h.of("tree", STARBOARD)).toBeNull();
  });

  it("shown at one point only, it is not hidden", () => {
    const h = new HiddenMarks();
    h.look(0, looks({ rock: [0, 1, 2, 3, 4].map(() => ["mainsail", "mainsail", null]) }));
    expect(h.of("rock", STARBOARD)).toBeNull();
  });

  it("sends him where the most of the marks are clear, for the two are to be seen in one; and otherwise across the deck first", () => {
    const h = new HiddenMarks();
    h.look(0, looks({ rock: from(LARBOARD, TAFFRAIL), mill: from(TAFFRAIL) }));
    expect(h.of("rock", STARBOARD)!.go).toBe(TAFFRAIL);
    expect(h.of("mill", STARBOARD)!.go).toBe(TAFFRAIL);
    const k = new HiddenMarks();
    k.look(0, looks({ rock: from(LARBOARD, TAFFRAIL, SHROUDS) }));
    expect(k.of("rock", STARBOARD)!.go).toBe(LARBOARD);
  });

  it("clear from nowhere, it has no place to send him", () => {
    const h = new HiddenMarks();
    h.look(0, looks({ rock: from() }));
    expect(h.of("rock", STARBOARD)).toEqual({ by: "mainsail", go: null });
  });

  it("does not come and go as she rolls: a sail's edge across it and off it by turns changes nothing", () => {
    const h = new HiddenMarks(), says: (string | null)[] = [];
    for (let t = 0; t < 60; t += 0.5) {
      h.look(t, looks({ rock: Math.sin((t * 2 * Math.PI) / 6) > 0 ? from(LARBOARD) : from(LARBOARD, STARBOARD) }));
      const at = h.of("rock", STARBOARD);
      says.push(at && `${at.by} ${at.go}`);
    }
    expect(new Set(says).size).toBeLessThanOrEqual(2);
    expect(says.slice(1).filter((x, i) => x !== says[i]).length).toBeLessThanOrEqual(1);
  });

  it("really gone behind the sail, it is said in a few seconds; come out again, it is said no longer", () => {
    const h = new HiddenMarks();
    h.look(0, looks({ rock: from(LARBOARD, STARBOARD) }));
    let t = 0;
    for (; t < 30 && !h.of("rock", STARBOARD); t += 0.5) h.look(t, looks({ rock: from(LARBOARD) }));
    expect(t).toBeGreaterThan(2); expect(t).toBeLessThan(10);
    const gone = t;
    for (; t < 60 && h.of("rock", STARBOARD); t += 0.5) h.look(t, looks({ rock: from(LARBOARD, STARBOARD) }));
    expect(t - gone).toBeLessThan(8);
  });
});

describe("the words for it", () => {
  it("name the sail as they are named aboard", () => {
    const brig = shapeOf(SHIP_CLASSES.find((c) => c.id === "albatross")!), ship = shapeOf(SHIP_CLASSES.find((c) => c.id === "apollo")!);
    expect(sailWord(brig, "main-course")).toBe("mainsail");
    expect(sailWord(brig, "fore-course")).toBe("foresail");
    expect(sailWord(brig, "spanker")).toBe("boom mainsail");
    expect(sailWord(ship, "spanker")).toBe("spanker");
    expect(sailWord(ship, "fore-topmast-staysail")).toBe("fore topmast staysail");
    expect(sailWord(ship, "main-topmast-studding")).toBe("main topmast studding sail");
  });

  it("say what is in the way, and the key that takes him to where it can be seen", () => {
    expect(hidWords({ by: "mainsail", go: LARBOARD })).toBe("behind the mainsail · Alt+A to see it");
    expect(hidWords({ by: "mainsail", go: TAFFRAIL })).toBe("behind the mainsail · Alt+S to see it");
    expect(hidWords({ by: "mainmast", go: null })).toBe("behind the mainmast");
    expect(inTheWay("mainmast", LARBOARD)).toBe("(The mainmast is in the way. Alt+A: the larboard side of the quarterdeck.)");
  });
});

describe("what stops the eye on its way to each point", () => {
  it("is the ship's part that is struck, or nothing", () => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 1), new THREE.MeshBasicMaterial()), root = new THREE.Group();
    post.position.set(10, 0, 0); root.add(blocks(post, "mainmast")); root.updateMatrixWorld(true);
    expect(stopped(new THREE.Vector3(), [new THREE.Vector3(1000, 0, 0), new THREE.Vector3(1000, 900, 0)], blockersOf(root))).toEqual(["mainmast", null]);
  });

  it("is also what only screens a mark, as the boats on the booms do: a plain shape of them, never drawn; a study of a ship goes on as before", () => {
    const boats = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 2), new THREE.MeshBasicMaterial()), root = new THREE.Group(), far = [new THREE.Vector3(1000, 0, 0)];
    boats.position.set(10, 0, 0); boats.visible = false; root.add(screens(boats, "boats on the booms")); root.updateMatrixWorld(true);
    const b = blockersOf(root);
    expect(stopped(new THREE.Vector3(), far, b)).toEqual(["boats on the booms"]);
    expect(hiddenBehind(new THREE.Vector3(), far, b)).toBeNull();
  });
});
