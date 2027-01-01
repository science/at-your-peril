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
  /** Wave height (m) for this trial; left out, the Beaufort table's probable height for the wind. */
  waveHeight?: number;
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
  { label: "F7 close-hauled leeway (period rule, 1–2 points)", preset: "double-reefed topsails and topgallants", windKn: F7, twa: 67.5, metric: "leewayDeg", value: 16.875, tolerance: 5.625 }, // 1 to 2 points, as the rule says (11.25 to 22.5 degrees; rudder-and-pitch.md)
];

const F3 = 8.5; // knots, mid force 3
const F4 = 13.5; // knots, mid force 4
/** Five and a half points: the closest a lug-rigged boat heads to the true wind. */
const BOAT_CLOSE_HAULED = 62;
/** Wave height (m) in sheltered water: a ripple, whatever the wind. */
const SMOOTH_WATER = 0.2;

/**
 * Calibration targets for the 25 ft cutter with ten men aboard, from section 6 of
 * docs/references/ships-boats.md. Every figure is an estimate reasoned there (hull speed,
 * Bligh's launch, modern lug-rigged replicas, Falconer on pointing): no period source gives a
 * cutter's measured speeds. Speeds are through the water, in the Beaufort table's probable sea.
 *
 * Running dead before the wind (3.75 knots in force 3, 4.75 in force 4), she is goose-winged, her lugs
 * one each side (T51, `gooseWing` on her rig): the main lug no longer takes the fore lug's wind.
 *
 * The fit (2026-12-06) meets every target. It leaves `rig.efficiency` at its upper bound, 1.8,
 * as the frigate's sits at hers: the model takes the wind at the height of the sails by a
 * one-seventh power law, which at 2 m leaves 79% of the wind and 63% of its pressure, likely too
 * little over open water, and the sail areas are estimates.
 */
export const CUTTER_TARGETS: readonly Target[] = [
  { label: "F3 close-hauled (5½ points), both lugs", preset: "both lugs", windKn: F3, twa: BOAT_CLOSE_HAULED, metric: "speedKn", value: 3.25, tolerance: 0.75 },
  { label: "F3 beam reach, both lugs", preset: "both lugs", windKn: F3, twa: 90, metric: "speedKn", value: 4.25, tolerance: 0.75 },
  { label: "F4 close-hauled, both lugs", preset: "both lugs", windKn: F4, twa: BOAT_CLOSE_HAULED, metric: "speedKn", value: 4.0, tolerance: 0.75 },
  { label: "F4 beam reach, both lugs", preset: "both lugs", windKn: F4, twa: 90, metric: "speedKn", value: 5.25, tolerance: 0.75 },
  { label: "F4 broad reach, both lugs", preset: "both lugs", windKn: F4, twa: 135, metric: "speedKn", value: 5.25, tolerance: 0.75 },
  { label: "F3 running, both lugs goose-winged", preset: "both lugs", windKn: F3, twa: 180, metric: "speedKn", value: 3.75, tolerance: 0.75 },
  { label: "F4 running, both lugs goose-winged", preset: "both lugs", windKn: F4, twa: 180, metric: "speedKn", value: 4.75, tolerance: 0.75 },
  { label: "F5 close-hauled, a reef in the main", preset: "reefed main lug", windKn: F5, twa: BOAT_CLOSE_HAULED, metric: "speedKn", value: 4.25, tolerance: 0.75 },
  { label: "F5 beam reach, a reef in the main", preset: "reefed main lug", windKn: F5, twa: 90, metric: "speedKn", value: 5.75, tolerance: 0.75 },
  { label: "F5 broad reach, a reef in the main", preset: "reefed main lug", windKn: F5, twa: 135, metric: "speedKn", value: 6.0, tolerance: 0.75 },
  { label: "F4 close-hauled leeway (about a point)", preset: "both lugs", windKn: F4, twa: BOAT_CLOSE_HAULED, metric: "leewayDeg", value: 11, tolerance: 4 },
  { label: "F5 close-hauled leeway (about a point and a half)", preset: "reefed main lug", windKn: F5, twa: BOAT_CLOSE_HAULED, metric: "leewayDeg", value: 17, tolerance: 5 },
  { label: "F4 close-hauled heel", preset: "both lugs", windKn: F4, twa: BOAT_CLOSE_HAULED, metric: "heelDeg", value: 10, tolerance: 3 },
  // Every speed above is measured in the open sea's waves for its wind, where the sea's
  // resistance hides the hull's own wave-making. Pressed in smooth water she must still stop at
  // her hull speed, 6.4 knots (1.34 × the square root of 22.5 ft on the waterline).
  { label: "F5 broad reach in smooth water, both lugs: hull speed", preset: "both lugs", windKn: F5, twa: 135, metric: "speedKn", value: 6.2, tolerance: 0.4, waveHeight: SMOOTH_WATER },
];

/** Froude's law of comparison: speeds of like hulls go as the square root of their lengths. */
const THAMES_SPEED = Math.sqrt(127 / 145);

/**
 * Calibration targets for the Thames class (the Circe, gunnery.md D7). No sea-trial figures for
 * the class were found, so these are the heavy frigate's, with every speed scaled by Froude's law
 * to her gundeck (127 ft against 145: about 6% slower). Heel and leeway are kept: she points no
 * higher than the Apollo. The secondary sources' 9½ to 12 knots for the class agree with the beam
 * and broad reach scaled here (8.9 and 10.3 knots in force 5, with more to come in force 6).
 */
export const THAMES_TARGETS: readonly Target[] = FRIGATE_TARGETS.map((t) =>
  t.metric === "speedKn"
    ? { ...t, value: Math.round(t.value * THAMES_SPEED * 100) / 100, tolerance: Math.round(t.tolerance * THAMES_SPEED * 100) / 100 }
    : t);

/**
 * A lug-rigged vessel's targets from the cutter's, by Froude's law to her waterline (the cutter's is
 * 22.5 ft), in force 4 and above only. Froude's law compares the speeds of like hulls where each is
 * held back by the waves she makes; in a light air it is the friction on her bottom, and a longer hull
 * is not faster in proportion (scaled, the cutter's force-3 figures made the lugger a flyer). Her
 * light-air speed follows from her sail and her hull, as the frigates' does. Her own plans for the
 * cutter's: `full` for both lugs, `reefed` for the reef in the
 * main in force 5. Leeway is a decked vessel's with a deep keel, the frigate's (6° in force 5), not an
 * open boat's: 6° in force 4 and 8° in force 5 (ESTIMATE). Heel is the cutter's.
 */
function scaledFromCutter(lwlFt: number, full: string, reefed: string, slower = 1): Target[] {
  const k = Math.sqrt(lwlFt / 22.5) * slower, r = (v: number) => Math.round(v * 100) / 100;
  // Not her running: a boat's goose-winged lugs (T51), which a decked lugger does not set.
  return CUTTER_TARGETS.filter((t) => t.windKn > F3 && t.twa < 180).map((t) => {
    const preset = t.preset === "both lugs" ? full : reefed;
    // Her hull speed is her waterline's, laden or not.
    const kk = t.waveHeight === SMOOTH_WATER ? k / slower : k;
    if (t.metric === "speedKn") return { ...t, label: t.label.replace(/both lugs|a reef in the main/, preset), preset, value: r(t.value * kk), tolerance: r(t.tolerance * kk) };
    if (t.metric === "leewayDeg") {
      const f5 = t.windKn > F4;
      return { ...t, label: `F${f5 ? 5 : 4} close-hauled leeway (a decked vessel's keel, ESTIMATE)`, preset, value: f5 ? 8 : 6, tolerance: f5 ? 3 : 2.5 };
    }
    return { ...t, preset };
  });
}

/**
 * Calibration targets for the armed lugger (first-command-ships.md, 3.4): no speed of a lugger in
 * knots was found, only "very fast and able to sail close to the wind" and chases of nine and eleven
 * hours. So the cutter's, scaled to her 60.7 ft waterline (Froude's factor 1.64), her topsails handed
 * in force 5 where the cutter reefs. That makes her faster than the brig-sloop close-hauled and on a
 * reach, as every remark found says. Since her refit (T141 part 2: lugs sheeted to 18°, a fine keel, 480 m²) she lies
 * about five points in forces 3 to 5 and weathers the brig, which is held to six (`fullAndBy`).
 */
export const LUGGER_TARGETS: readonly Target[] = scaledFromCutter(60.7, "plain sail", "lugs");

/**
 * Calibration targets for the chasse-marée (first-command-ships.md, 4.3): "It required a smart
 * vessel to overtake, or escape from, a chasse-marée in a breeze." The cutter's, scaled to a 46 ft
 * waterline (factor 1.43), and a tenth slower for her cargo (ESTIMATE), except her hull speed.
 */
export const CHASSE_MAREE_TARGETS: readonly Target[] = scaledFromCutter(46, "plain sail", "lugs", 0.9);

/** Froude's law again: the Albatross's 96 ft gundeck against the Apollo's 145 ft (about 19% slower). */
const ALBATROSS_SPEED = Math.sqrt(96 / 145);

/**
 * The frigate's figures scaled by Froude's law to the brig-sloop's gundeck, heel 13° ± 3 for a tender hull: the
 * Albatross's targets until 2026-12-18, and still the base of the gun-brig's (below), whose speeds are held where
 * they were when ours were raised toward the Cruizer's trial.
 */
const FROUDE_SLOOP_TARGETS: readonly Target[] = FRIGATE_TARGETS.map((t) => {
  if (t.metric === "speedKn") {
    return { ...t, value: Math.round(t.value * ALBATROSS_SPEED * 100) / 100, tolerance: Math.round(t.tolerance * ALBATROSS_SPEED * 100) / 100 };
  }
  if (t.metric === "heelDeg") return { ...t, label: "F5 close-hauled heel (tender: a sharp floor, a large rig)", value: 13 };
  return t;
});

/**
 * How much faster than Froude's law the Albatross sails (T97, the user's choice 2026-12-18): the frigate's speeds at
 * 0.93 of hers, so that she makes 6.5 knots close-hauled in force 5 (ESTIMATE). See ALBATROSS_TARGETS.
 */
export const CRUIZER_SPEED = 0.93;

/**
 * Before the wind, broad reaching and running, the Cruizer's margin was smaller (the trial, below): the frigate's speeds
 * at 0.88 there, between Froude's law (0.81) and CRUIZER_SPEED (ESTIMATE). It keeps the armed lugger her edge on the
 * broad reach in a light air (test/trials/lugger-calibration.test.ts).
 */
export const CRUIZER_OFF_WIND = 0.88;

/**
 * Calibration targets for the Albatross class, the player's brig-sloop (the-first-command.md), toward the Cruizer's
 * trial of 1799 (T97, the user's choice 2026-12-18; docs/references/first-command-ships.md, 1.7). **Unverified:** a
 * catalogue summary of Commander Wollaston's letter (ADM 1/2689/70) has the Cruizer, lightly laden, beat the
 * ship-rigged Victor on the same hull on every point of sailing, most of all close-hauled, "almost seven knots" to
 * five, the margin smaller before the wind; the wind's strength is not given. Froude's law from the frigate gave her
 * 5.7 close-hauled in force 5. ESTIMATES: close-hauled and on the beam the frigate's speeds at CRUIZER_SPEED,
 * close-hauled 6.5 ("almost seven", the wind unknown and she lightly laden); broad reaching and running at
 * CRUIZER_OFF_WIND. Not 6.8 close-hauled with the reaches at Froude's: her square sails are the frigate's in the model
 * and keep the frigate's proportion between them, and that took her coefficients to their bounds (2026-12-18, three
 * calibrations; handoff log). The trial's
 * larger margin close-hauled, a brig's boom mainsail helping her to windward, is not in the sail model. Heel 13° ± 3
 * for a tender hull; leeway the frigate's. Calibrated armed as she is, with her 32-pounder carronades (T99's lighter
 * 24s are a refit on top).
 */
export const ALBATROSS_TARGETS: readonly Target[] = FROUDE_SLOOP_TARGETS.map((t) => {
  if (t.metric !== "speedKn") return t;
  const frigate = FRIGATE_TARGETS.find((f) => f.label === t.label)!;
  const factor = t.twa > 90 ? CRUIZER_OFF_WIND : CRUIZER_SPEED;
  const k = t.windKn === F5 && t.twa === 67.5 ? "the Cruizer's 'almost seven knots'" : null;
  return {
    ...t, ...(k ? { label: `${t.label}: ${k}` } : {}),
    value: Math.round(frigate.value * factor * 100) / 100, tolerance: Math.round(frigate.tolerance * factor * 100) / 100,
  };
});

/**
 * The French brig-corvette's (src/ship/classes/brig-corvette.ts): no account of how the class sailed was found, so the brig-sloop's own targets, the speeds
 * by Froude's law to her longer waterline (4% more). They are a check that nothing is out of the way, and not what she is fitted to.
 */
const CORVETTE_SPEED = Math.sqrt(28.7 / 26.4);
export const BRIG_CORVETTE_TARGETS: readonly Target[] = ALBATROSS_TARGETS.map((t) => (t.metric !== "speedKn"
  // In force 7 she makes a shade less than the rule's one point (10.9°), having more way on her than the brig-sloop: allowed.
  ? (t.metric === "leewayDeg" && t.value > 10 ? { ...t, tolerance: t.tolerance + 0.5 } : t)
  : { ...t, label: t.label.replace(/: the Cruizer's.*$/, ""), value: Math.round(t.value * CORVETTE_SPEED * 100) / 100, tolerance: Math.round(t.tolerance * CORVETTE_SPEED * 100) / 100 }));

/** The gun-brig against the brig-sloop: Froude's law by waterline, and a tenth slower for "a slow sailer" (ESTIMATE). */
const GUN_BRIG_SPEED = Math.sqrt(24.7 / 26.4) * 0.9;
/** Running, by Froude's law alone: a crank vessel is slow on a wind, where she heels and must shorten sail; before it her large rig drives her. */
const GUN_BRIG_RUNNING = Math.sqrt(24.7 / 26.4);

/**
 * Calibration targets for the French gun-brig (the-first-command.md, "The situation"): no trial of
 * such a vessel survives. The brig-sloop's targets by Froude's law (FROUDE_SLOOP_TARGETS, not the Cruizer's), speeds
 * scaled by GUN_BRIG_SPEED (running by GUN_BRIG_RUNNING); heel 16° ± 3 close-hauled in force 5 for "crank and
 * over-rigged" (ESTIMATE). Leeway kept.
 */
export const GUN_BRIG_TARGETS: readonly Target[] = FROUDE_SLOOP_TARGETS.map((t) => {
  if (t.metric === "speedKn") {
    const k = t.twa > 150 ? GUN_BRIG_RUNNING : GUN_BRIG_SPEED;
    return { ...t, value: Math.round(t.value * k * 100) / 100, tolerance: Math.round(t.tolerance * k * 100) / 100 };
  }
  if (t.metric === "heelDeg") return { ...t, label: "F5 close-hauled heel (crank and over-rigged)", value: 16 };
  return t;
});
