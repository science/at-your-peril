/**
 * How plainly a ship or a mark is drawn through the air (docs/design/the-naval-view.md, "Fair visibility"), from the game's own measure of it
 * (the frame's `air`, 0 to 1). Pale sails before a pale sky are lost long before the game says they are, so whatever it says is in sight
 * keeps at least seven tenths of its strength, and light.ts darkens it toward a silhouette. It comes up from nothing over the last of the haze.
 * In fog (`foggy`, 0 to 1) there is no such floor: there she comes up out of it by degrees.
 */
export function shownAt(air: number, foggy: number): number {
  const a = Math.min(1, Math.max(0, air)), up = Math.min(1, a / 0.004);
  return up * Math.max(a ** (0.32 - 0.12 * Math.min(1, Math.max(0, foggy))), 0.70 * (1 - Math.min(1, Math.max(0, foggy))));
}

/**
 * How far a vessel is drawn as one that lies before the land (0 to 1). Against the sky a far ship is a dark shape with the pale air over her; against a shore that same air brings her to the shore's own tone, and she is lost where the
 * game says that she is seen (T312). So there she keeps the dark shape and has little of the air: light.ts, `airBetween`. In fog she has all of it, as anything has.
 */
export function beforeLand(foggy: number): number { return 1 - Math.min(1, Math.max(0, foggy)); }
