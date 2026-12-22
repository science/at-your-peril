import { TRIM_GROUPS, type ShipClass } from "./types.ts";
import { GUN_KINDS } from "./guns.ts";
import { presetArea } from "./ship.ts";

/**
 * How far from midships a sail's centre or a gun's port may lie, as a share of her waterline: the
 * gundeck and the rig overhang the waterline at both ends. Head sails stand further forward, out on
 * the bowsprit and jib-boom (the Apollo's jib at 0.65 of her waterline).
 */
const REACH = 0.6;
const HEAD_REACH = 0.8;

const HULL_FIGURES = ["lwl", "beam", "draught", "displacement", "gm"] as const;

/**
 * Returns a list of problems with a ship class definition (empty = valid). These are the shipyard's
 * checks (docs/design/the-first-command.md, S1): a class is complete and makes sense before she is
 * calibrated.
 */
export function validateClass(cls: ShipClass): string[] {
  const errors: string[] = [];
  for (const key of HULL_FIGURES) if (!(cls.hull[key] > 0)) errors.push(`hull.${key} must be positive`);
  const sectionIds = new Set<string>();
  const sectionMast = new Map<string, string>();
  for (const s of cls.sections) {
    if (sectionIds.has(s.id)) errors.push(`duplicate section ${s.id}`);
    sectionIds.add(s.id);
    sectionMast.set(s.id, s.mast);
  }
  const sailIds = new Set<string>();
  for (const sail of cls.sails) {
    if (sailIds.has(sail.id)) errors.push(`duplicate sail ${sail.id}`);
    sailIds.add(sail.id);
    if (!sectionIds.has(sail.section)) errors.push(`sail ${sail.id} on missing section ${sail.section}`);
    else if (sectionMast.get(sail.section) !== sail.mast) {
      errors.push(`sail ${sail.id} is on the ${sail.mast} mast but its spar ${sail.section} is on the ${sectionMast.get(sail.section)}`);
    }
    const forward = sail.mast === "bowsprit" ? HEAD_REACH * cls.hull.lwl : REACH * cls.hull.lwl;
    if (sail.ceX > forward) errors.push(`sail ${sail.id} stands ${sail.ceX} m forward of midships, beyond her length`);
    if (sail.ceX < -REACH * cls.hull.lwl) errors.push(`sail ${sail.id} stands ${-sail.ceX} m abaft midships, beyond her length`);
    if (!(sail.ceZ > 0)) errors.push(`sail ${sail.id} has its centre at or below the water`);
    if (!TRIM_GROUPS.includes(sail.trim)) errors.push(`sail ${sail.id} has bad trim group ${sail.trim}`);
    if (!(sail.area > 0)) errors.push(`sail ${sail.id} has no area`);
    if (sail.reefFactors[0] !== 1) errors.push(`sail ${sail.id} reefFactors must start at 1`);
    if (sail.reefCeX && sail.reefCeX.length !== sail.reefFactors.length) errors.push(`sail ${sail.id} gives a centre for some of its reefs only`);
  }
  for (const [name, entries] of Object.entries(cls.presets)) {
    for (const e of entries) {
      const sail = cls.sails.find((s) => s.id === e.sail);
      if (!sail) errors.push(`preset "${name}" names unknown sail ${e.sail}`);
      else if ((e.reef ?? 0) >= sail.reefFactors.length) errors.push(`preset "${name}" reefs ${e.sail} too far`);
    }
  }
  const plans = new Set(Object.keys(cls.presets));
  const ladder = cls.sailLadder.filter((name) => {
    if (!plans.has(name)) errors.push(`sail ladder names unknown plan "${name}"`);
    return plans.has(name);
  });
  for (let i = 1; i < ladder.length; i++) {
    if (presetArea(cls, ladder[i]!) >= presetArea(cls, ladder[i - 1]!)) {
      errors.push(`sail ladder: "${ladder[i]}" carries no less canvas than "${ladder[i - 1]}"`);
    }
  }
  errors.push(...armamentFaults(cls, REACH * cls.hull.lwl));
  return errors;
}

/**
 * The guns: each of a known kind, each with its fellow across the deck (one crew fights the pair,
 * gunnery.md model 1), each port within her length and above the water, and men enough to fight one
 * side at once.
 */
function armamentFaults(cls: ShipClass, reach: number): string[] {
  const errors: string[] = [];
  const guns = cls.armament ?? [];
  const at = new Set(guns.map((g) => `${g.deck}|${g.side}|${g.number}`));
  let menForASide = 0;
  for (const g of guns) {
    const kind = GUN_KINDS[g.kind];
    if (!kind) errors.push(`gun ${g.id} is of unknown kind ${g.kind}`);
    else if (g.side === "larboard") menForASide += kind.crew;
    const other = g.side === "larboard" ? "starboard" : "larboard";
    if (!at.has(`${g.deck}|${other}|${g.number}`)) errors.push(`gun ${g.id} has no fellow on the ${other} side`);
    if (g.x > reach) errors.push(`gun ${g.id}'s port is ${g.x} m forward of midships, beyond her length`);
    if (g.x < -reach) errors.push(`gun ${g.id}'s port is ${-g.x} m abaft midships, beyond her length`);
    if (!(g.sill > 0)) errors.push(`gun ${g.id}'s port sill is at or below the water`);
  }
  if (menForASide > cls.complement) {
    errors.push(`her guns need ${menForASide} men to fight one side, more than her complement of ${cls.complement}`);
  }
  return errors;
}
