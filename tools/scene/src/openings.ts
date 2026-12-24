/** The paintings a talk opens on: the room from the captain's own place, wider than his screen (the user, 2026-12-24). */
export interface Opening { /** The page it is photographed on, before it is painted. */ page: string; /** Which way the middle of it lies, and how much it takes in from top to bottom (degrees). */ yaw: number; pitch: number; fov: number }
export const OPENINGS: Record<string, Opening> = {
  "ashby-inn": { page: "?talk=named&quick&still&ashby=1", yaw: 6, pitch: 0.5, fov: 53 },
  "carrow-cabin": { page: "flagship.html?quick&still", yaw: 7, pitch: -2, fov: 54 },
};
