/** The moments photographed for the letter's paintings (moments.ts): when in the fight (s), and which way the captain looks off the bow, or off a ship he looks at; or from where outside his own ship she is looked back at. */
export interface Moment { at: number; yaw: number; pitch: number; station?: number; glass?: boolean; aim?: string; /** From outside: which way from her (off the bow), how far, and how high above his own eye (m). */ out?: readonly [number, number, number] }
export const MOMENTS: Record<string, Moment> = {
  "deck-forward": { at: 845, yaw: 8, pitch: -9, station: 4 }, "deck-waist": { at: 1262, yaw: 25, pitch: -12, station: 2 }, "deck-guns": { at: 1443, yaw: 62, pitch: -14, station: 0 }, "deck-aft": { at: 905, yaw: 165, pitch: -10, station: 4 },
  "aloft": { at: 905, yaw: 12, pitch: 34, station: 0 }, "her-near": { at: 903, yaw: 0, pitch: -1, station: 1, aim: "vigilante" }, "her-glass": { at: 2703, yaw: 0, pitch: 2, station: 3, glass: true, aim: "vigilante" }, "lugger-glass": { at: 3100, yaw: 0, pitch: 1.5, glass: true, aim: "furet" },
  "lugger-sailing": { at: 1023, yaw: 0, pitch: 0.8, station: 3, glass: true, aim: "furet" }, "convoy-glass": { at: 63, yaw: 0, pitch: 0.8, station: 3, glass: true, aim: "sainte-anne" },
  "both": { at: 903, yaw: 0, pitch: -1, out: [-120, 95, 6] }, "sloop-bow": { at: 1443, yaw: 0, pitch: -1, out: [40, 60, 3] }, "sloop-quarter": { at: 1443, yaw: 0, pitch: -2, out: [-150, 48, 5] }, "sloop-side": { at: 905, yaw: 0, pitch: 0, out: [88, 62, 2] },
  "from-the-boat": { at: 3105, yaw: 0, pitch: 2, out: [-95, 45, -3.5] }, "above": { at: 1443, yaw: 0, pitch: -26, out: [-160, 26, 14] },
};
