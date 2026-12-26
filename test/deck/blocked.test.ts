/**
 * No study through our own ship (T117, the user's UAT, 2026-12-19; blocked.ts): rays from the eye to a few points on
 * her; only the parts of our ship tagged as blocking stand in the way (the hull's sides, masts, yards, bowsprit and
 * jib-boom), never the sails, lines, flags or people (T119: with the glass up the sails are see-through).
 */
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { blocks, blockersOf, firstShown, hiddenBehind, inTheWay } from "../../tools/deck/src/blocked.ts";

/** A post 1 m thick standing 10 m ahead of the eye, on the line to her: a mast. */
function post(x = 10): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 30, 1), new THREE.MeshBasicMaterial());
  m.position.set(x, 0, 0);
  return m;
}

function ship(...parts: THREE.Object3D[]): THREE.Group {
  const root = new THREE.Group();
  root.add(...parts);
  root.updateMatrixWorld(true);
  return root;
}

const EYE = new THREE.Vector3(0, 0, 0);
const HER = [new THREE.Vector3(1800, 0, 0), new THREE.Vector3(1800, 5, 0), new THREE.Vector3(1800, 12, 0)];

describe("what of our own ship stands between the eye and her (T117)", () => {
  it("a mast on the line to every point of her hides her, and is named", () => {
    const root = ship(blocks(post(), "foremast"));
    expect(hiddenBehind(EYE, HER, blockersOf(root))).toBe("foremast");
    expect(inTheWay("foremast")).toBe("(The foremast is in the way.)");
  });

  it("a sail, not tagged, never hides her", () => {
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    sail.rotation.y = Math.PI / 2;
    sail.position.set(10, 0, 0);
    expect(hiddenBehind(EYE, HER, blockersOf(ship(sail)))).toBeNull();
  });

  it("one clear ray is enough: a yard across only the top of her masts does not hide her", () => {
    // At 10 m the rays to her waterline and to her masts' middle are only centimetres apart: a thin yard crosses one.
    const yard = new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 20), new THREE.MeshBasicMaterial());
    yard.position.set(10, 12 * (10 / 1800), 0);
    const root = ship(blocks(yard, "fore yard"));
    expect(hiddenBehind(EYE, [HER[2]!], blockersOf(root))).toBe("fore yard");
    expect(hiddenBehind(EYE, HER, blockersOf(root))).toBeNull();
  });

  it("a part beyond her, or one not shown (a mast carried away), does not count", () => {
    expect(hiddenBehind(EYE, HER, blockersOf(ship(blocks(post(2000), "foremast"))))).toBeNull();
    const gone = blocks(post(), "foremast");
    gone.visible = false;
    expect(hiddenBehind(EYE, HER, blockersOf(ship(gone)))).toBeNull();
    const hidden = new THREE.Group();
    hidden.add(blocks(post(), "foremast"));
    hidden.visible = false;
    expect(hiddenBehind(EYE, HER, blockersOf(ship(hidden)))).toBeNull();
  });

  it("a part named by where the ray strikes it: the bowsprit's outer half is the jib-boom", () => {
    const spar = new THREE.Mesh(new THREE.BoxGeometry(20, 1, 1), new THREE.MeshBasicMaterial());
    spar.position.set(20, 0, 0); // from 10 m to 30 m ahead
    const root = ship(blocks(spar, (p) => (p.x > 20 ? "jib-boom" : "bowsprit")));
    expect(hiddenBehind(EYE, HER, blockersOf(root))).toBe("bowsprit");
    // Seen from abreast of its outer half, the ray along her strikes the jib-boom first.
    expect(hiddenBehind(new THREE.Vector3(25, 0, -5), [new THREE.Vector3(25, 0, 1800)], blockersOf(root))).toBe("jib-boom");
  });

  it("the nearest part along the ray is the one named", () => {
    const root = ship(blocks(post(30), "mainmast"), blocks(post(10), "mizzenmast"));
    expect(hiddenBehind(EYE, HER, blockersOf(root))).toBe("mizzenmast");
  });
});

describe("the first thing drawn along a ray", () => {
  it("passes over what is hidden, itself or with what it hangs from: the ensign staff unshipped at sea is not there", () => {
    const at = (x: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()); m.position.x = x; return m; };
    const root = new THREE.Group(), gone = new THREE.Group(), staff = at(5), mast = at(10), lantern = at(15);
    gone.add(mast); root.add(staff, gone, lantern); root.updateMatrixWorld(true);
    const hits = () => new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(1, 0, 0)).intersectObject(root, true);
    expect(firstShown(hits())?.object).toBe(staff);
    staff.visible = false; gone.visible = false;
    expect(firstShown(hits())?.object).toBe(lantern);
    lantern.visible = false;
    expect(firstShown(hits())).toBeUndefined();
  });
});
