/**
 * The day in the convoy written into the career's log as events (T214, E2): each escort that struck or got away, each
 * prize, the dead and wounded, a false flag fired under, the sloop taken. They were boiled down to the letter's day and
 * lost when the letter was sent. His people saw it all; nobody ashore knows of it until somebody tells him (E3).
 */
import type { World } from "../orders/world.ts";
import type { Career } from "./career.ts";
import { happened, tell, type Happening } from "./career-log.ts";
import { theDay } from "./evening.ts";
import { sloopFought } from "./first-command.ts";

/** What happened that day, as her captain has it by the evening: the strikings in the order they came, then the rest. */
function dayEvents(w: World): Omit<Happening, "when">[] {
  const d = theDay(w);
  if (!d) return [];
  const ship = (name: string) => w.ships.find((v) => v.ship.name === name), about = (vessel: string) => ({ vessel, rig: d.rigs[vessel] ?? "vessel" });
  const struck = [...new Set([...d.struck, ...d.boarded])].map((name): Omit<Happening, "when"> => {
    const t = ship(name)?.rulings?.beaten?.t;
    return { ...(t !== undefined ? { t } : {}), kind: "escort-struck", facts: { ...about(name), boarded: d.boarded.includes(name) } };
  }).sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity));
  const retakenBy = (name: string) => w.convoy!.vessels.find((x) => x.id === ship(name)?.id)?.retakenBy;
  return [
    ...struck,
    ...d.away.map((v) => ({ kind: "escort-got-away", facts: about(v) })),
    ...d.merchants.map((v) => ({ kind: "prize-taken", facts: about(v) })),
    ...d.ran.map((v) => ({ kind: "prize-ran", facts: about(v) })),
    ...d.retaken.map((v) => ({ kind: "prize-retaken", facts: { ...about(v), by: retakenBy(v) ?? "the French" } })),
    ...(d.killed || d.wounded ? [{ kind: "people-lost", facts: { killed: d.killed, wounded: d.wounded, heavy: d.heavy } }] : []),
    ...(d.falseColours ? [{ kind: "fired-under-false-colours", facts: { colours: d.falseColours } }] : []),
    ...(w.convoy!.ended === "taken" ? [{ kind: "sloop-taken", facts: { fought: sloopFought(w) } }] : []),
  ];
}

/** The career with the day's events in its log, each seen by his people; the career given is left as it was. */
export function withDay(c: Career, w: World): Career {
  const out = structuredClone(c);
  for (const e of dayEvents(w)) tell(out, happened(out, { when: "first-command", ...e }), "people", "saw");
  return out;
}
