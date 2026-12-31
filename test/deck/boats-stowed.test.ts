/** A boat that is in the water is not on the booms as well (the user, towing all three, 2026-12-31: "there's still a boat rendered on board"). */
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { blockersOf, screens } from "../../tools/deck/src/blocked.ts";
import { showStowed, type Stowed } from "../../tools/deck/src/ship3d.ts";

describe("the boats on the booms", () => {
  it("the launch is there till she is out, and again when she is in, and so is what she hides; another being out does not move her", () => {
    const root = new THREE.Group(), shape = screens(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2)), "boats on the booms"), launch: Stowed = { id: "launch", group: new THREE.Group(), screens: [shape] };
    root.add(launch.group, shape); root.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 0, 10), new THREE.Vector3(0, 0, -1)), there = () => [launch.group.visible, ray.intersectObjects(blockersOf(root).screens, false).length > 0];
    showStowed([launch]); expect(there()).toEqual([true, true]);
    showStowed([launch], ["first-cutter", "jolly-boat"]); expect(there()).toEqual([true, true]);
    showStowed([launch], ["launch", "first-cutter", "jolly-boat"]); expect(there()).toEqual([false, false]);
    showStowed([launch], []); expect(there()).toEqual([true, true]);
  });
});
