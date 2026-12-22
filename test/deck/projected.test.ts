import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { projected } from "../../tools/deck/src/projected.ts";

/** A camera looking north from a quarterdeck, its depth kept the ordinary way or reversed as the new view keeps it. */
const eye = (reversed: boolean) => {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 30000);
  (c as never as { _reversedDepth: boolean })._reversedDepth = reversed;
  c.coordinateSystem = THREE.WebGLCoordinateSystem;
  c.position.set(0, 5, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  return c;
};

describe("where a point falls in the picture", () => {
  for (const reversed of [false, true]) {
    it(`says behind the eye by a depth over 1, with depth ${reversed ? "reversed" : "ordinary"}`, () => {
      const c = eye(reversed);
      for (const far of [2, 400, 9000]) {
        expect(projected(new THREE.Vector3(3, 5, -far), c).z).toBeLessThanOrEqual(1);
        expect(projected(new THREE.Vector3(3, 5, far), c).z).toBeGreaterThan(1);
      }
      expect(projected(new THREE.Vector3(100, 5, -400), c).x).toBeGreaterThan(0);
    });
  }
});
