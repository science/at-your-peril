/**
 * The people drawn (figures.ts): every man of a ship's company in one batch, one draw call however many
 * there are (T17, the page's speed), each placed where crew.ts puts him.
 */
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { shapeOf } from "../../src/ship/shape.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { stationAt } from "../../tools/deck/src/stations.ts";
import { CAPTAIN_ROOM } from "../../tools/deck/src/crew.ts";
import { buildCrew, type CrewState } from "../../tools/deck/src/figures.ts";

const STATE: CrewState = { weather: 1, quarters: true, time: 0, dt: 0.1, eye: { x: -15, y: 2 }, gaze: 0, held: 0, onDeck: true };

describe("the people drawn (T17)", () => {
  it("draws the whole company at quarters as one batched mesh, a man for each post", () => {
    const crew = buildCrew(shapeOf(APOLLO), { shadows: true });
    crew.update(STATE);
    const meshes: THREE.Object3D[] = [];
    crew.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o); });
    expect(meshes).toHaveLength(1);
    const batch = meshes[0] as THREE.BatchedMesh;
    expect(batch.isBatchedMesh).toBe(true);
    expect(batch.instanceCount).toBe(crew.posts().length);
    expect(batch.castShadow).toBe(true);
    // Each man stands where crew.ts has him.
    const where = crew.where(), m = new THREE.Matrix4(), p = new THREE.Vector3();
    crew.posts().forEach((post, i) => {
      batch.getMatrixAt(i, m);
      p.setFromMatrixPosition(m);
      expect(p.x).toBeCloseTo(where[post.id]!.x, 3);
      expect(p.z).toBeCloseTo(where[post.id]!.y, 3);
    });
    crew.dispose();
  });

  it("draws a gun crew in the captain's line of sight lower while his eye rests there, and upright again to work the gun (T142)", () => {
    const shape = shapeOf(ALBATROSS), eye = stationAt(shape, 1, 2);
    const crew = buildCrew(shape);
    const state: CrewState = { ...STATE, eye: { x: eye.x, y: eye.y }, gaze: 0, held: 0 };
    crew.update(state);
    expect(Object.values(crew.crouched()).every((c) => c === 0)).toBe(true);
    for (let i = 0; i < 10; i++) crew.update({ ...state, held: 2 + i * 0.1, time: i * 0.1 });
    const low = Object.entries(crew.crouched()).filter(([, c]) => c === 1).map(([id]) => id);
    expect(low.length).toBeGreaterThan(2);
    expect(low.every((id) => id.startsWith("gun-"))).toBe(true);
    // Drawn lower: his figure's height scaled down.
    const posts = crew.posts(), i = posts.findIndex((p) => p.id === low[0]);
    const batch = crew.root.children[0] as THREE.BatchedMesh, m = new THREE.Matrix4(), s = new THREE.Vector3();
    batch.getMatrixAt(i, m);
    s.setFromMatrixScale(m);
    expect(s.y).toBeLessThan(0.7);
    // His gun worked: he stands to it.
    const gun = posts[i]!.gun!;
    for (let k = 0; k < 10; k++) crew.update({ ...state, held: 3 + k * 0.1, time: 1 + k * 0.1, working: new Set([gun]) });
    expect(crew.crouched()[low[0]!]).toBe(0);
    crew.dispose();
  });

  it("rebuilds the batch when the posts change, beating to quarters and back", () => {
    const crew = buildCrew(shapeOf(APOLLO));
    crew.update({ ...STATE, quarters: false });
    const few = crew.posts().length;
    crew.update(STATE);
    const many = crew.posts().length;
    expect(many).toBeGreaterThan(few);
    let batch: THREE.BatchedMesh | null = null;
    crew.root.traverse((o) => { if ((o as THREE.BatchedMesh).isBatchedMesh) batch = o as THREE.BatchedMesh; });
    expect(batch!.instanceCount).toBe(many);
    crew.dispose();
  });

  it("stands no man at the captain's shoulder from the first picture: in a brig at quarters, the after guns' crews keep clear of him (T29)", () => {
    const shape = shapeOf(ALBATROSS), eye = stationAt(shape, 0, 2);
    const crew = buildCrew(shape);
    crew.update({ ...STATE, weather: -1, eye: { x: eye.x, y: eye.y }, dt: 0.01 });
    const where = crew.where();
    for (const p of crew.posts()) {
      if (p.fixed) continue;
      expect(Math.hypot(where[p.id]!.x - eye.x, where[p.id]!.y - eye.y), p.id).toBeGreaterThanOrEqual(CAPTAIN_ROOM - 1e-6);
    }
    crew.dispose();
  });
});

describe("the people in an open boat, in the plain view (T288)", () => {
  it("draws nobody till she is told what they do, and then a man for each seat, those she carries with them", () => {
    const boat = shapeOf(CUTTER), crew = buildCrew(boat); crew.update(STATE); expect(crew.posts()).toHaveLength(0);
    crew.boat = { going: "oars", oars: 8 }; crew.update(STATE); expect(crew.posts()).toHaveLength(10);
    crew.boat = { going: "oars", oars: 8, aboard: 6 }; crew.update(STATE); expect(crew.posts()).toHaveLength(16);
  });
});
