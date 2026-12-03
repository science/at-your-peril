/**
 * Calibration targets for a heavy frigate, from the figures in docs/references/sailing-models.md
 * (1828–29 report on a 44-gun frigate, secondhand; leeway is a working assumption).
 * Sea state is the Beaufort table's probable wave height for the wind.
 *
 * Not used: the report's heel of 7° at force 7 (vs 11° at force 5) with courses, double-reefed
 * topsails and topgallants set. Heeling force grows with the square of wind speed, so with
 * nearly the same canvas that pair is physically inconsistent; the force-7 sail set was
 * probably smaller than reported.
 */
export type Metric = "speedKn" | "heelDeg" | "leewayDeg";

export interface Target {
  label: string;
  preset: string;
  windKn: number;
  twa: number;
  metric: Metric;
  value: number;
  tolerance: number;
}

const F5 = 19; // knots, mid force 5
const F7 = 30; // knots, mid force 7

export const FRIGATE_TARGETS: readonly Target[] = [
  { label: "F5 close-hauled (6 points), plain sail", preset: "plain sail", windKn: F5, twa: 67.5, metric: "speedKn", value: 7, tolerance: 0.7 },
  { label: "F5 beam reach, plain sail", preset: "plain sail", windKn: F5, twa: 90, metric: "speedKn", value: 9.5, tolerance: 0.7 },
  { label: "F5 broad reach, all plain sail", preset: "all plain sail", windKn: F5, twa: 135, metric: "speedKn", value: 11, tolerance: 0.7 },
  // Running: the report does not say how dead downwind; speed there is the most angle-sensitive.
  { label: "F5 running, all plain sail", preset: "all plain sail", windKn: F5, twa: 180, metric: "speedKn", value: 8, tolerance: 1.0 },
  { label: "F5 close-hauled heel", preset: "plain sail", windKn: F5, twa: 67.5, metric: "heelDeg", value: 11, tolerance: 3 },
  { label: "F5 close-hauled leeway (assumed)", preset: "plain sail", windKn: F5, twa: 67.5, metric: "leewayDeg", value: 6, tolerance: 2.5 },
  { label: "F7 close-hauled, courses, double-reefed topsails, topgallants", preset: "double-reefed topsails and topgallants", windKn: F7, twa: 67.5, metric: "speedKn", value: 4, tolerance: 0.8 },
  // Period navigators' rule (secondhand, see sailing-models.md): about 1 point of leeway with
  // topgallants handed, 2 points under close-reefed topsails. Without it, calibration reaches
  // 4 kn by stalling the hull at over 20° leeway.
  { label: "F7 close-hauled leeway (period rule, 1–2 points)", preset: "double-reefed topsails and topgallants", windKn: F7, twa: 67.5, metric: "leewayDeg", value: 14, tolerance: 6 },
];
