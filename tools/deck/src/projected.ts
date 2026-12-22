import type * as THREE from "three";

/**
 * Where a point falls in the picture, as `Vector3.project` says it, with z over 1 for a point behind the eye whichever way the camera
 * keeps its depth: the new view keeps it reversed (1 at the eye, 0 far off), and there a point behind comes out below 0. Changes `v`.
 */
export function projected(v: THREE.Vector3, camera: THREE.Camera): THREE.Vector3 {
  v.project(camera);
  if ((camera as { reversedDepth?: boolean }).reversedDepth) v.z = 1 - 2 * v.z;
  return v;
}
