/**
 * An officer's plan laid off in legs, in a week that goes by hours (docs/design/the-weeks-plan-as-built.md; T290, WP5): what would be pencilled on the chart if the captain took it, each thing at an hour that he who proposes it would choose, and
 * no more of it than can be done before she must be back at the cove. Pure: it alters nothing in the week. What is said of it is in council-words.ts.
 */
import type { Plan } from "./council-plans.ts";
import { daylight, dayOf, eightOn, type Leg } from "./week-hours.ts";
import { batteryAt, deedOf, faults, landingSeen, lay, layAims, reckon, type Plan as Laid } from "./week-legs.ts";
import type { Choice, Week } from "./week.ts";

/** What is asked of a plan: what is to be done, in order, and whose it is. */
type Aimed = Pick<Plan, "aims" | "by">;
/** With more left of the week than this, to keep out of sight is for a day, and then they think again; with less, she goes back to the cove to do it. */
const A_DAY = 48;

/** The week with nothing on the chart, to lay a plan off in. */
const bare = (week: Week): Week => { const w = structuredClone(week); w.hours!.legs = []; return w; };

function laid(week: Week, { aims, by }: Aimed): Leg[] {
  const w = bare(week), h = w.hours!;
  aims.forEach((a, i) => {
    if (a.kind === "offing") {
      const { ends, home } = reckon(w); if (i === aims.length - 1 && home.spare < A_DAY) { lay(w, { kind: "home" }); return; }
      if (ends.station !== "offing" || h.here) lay(w, { kind: "sail", to: "offing" });
      // Put to him before eight in the morning, or with midnight past when she is out there, it is for the day that is coming, and not for the hour or two that are left of the last.
      lay(w, { kind: "wait", until: { at: eightOn(dayOf(reckon(w).ends.at + 8) + 1) } }); return;
    }
    // A look at a landing that nobody has seen, on the way: only if it costs no more than the hours that she would have waited for the dark. The second lieutenant would not have thought of it.
    const without = structuredClone(h.legs); layAims(w, [a]);
    if (a.kind !== "raid" || by === "french" || landingSeen(w, a.district) || !batteryAt(w, a.district)) return;
    const at = reckon(w).ends.at, plain = h.legs; h.legs = without; layAims(w, [{ kind: "beach", district: a.district, from: "far" }, a]);
    const looks = reckon(w), look = looks.legs.find((r) => r.leg.kind === "look" && r.leg.district === a.district)!;
    if (looks.ends.at > at + 0.6 || daylight(w, look.from) < 0.5) h.legs = plain;
  });
  return h.legs;
}

/** The plan in legs: as much of it as fits, from its beginning; none, if even the first thing in it does not. */
export function legsOf(week: Week, plan: Aimed): Leg[] {
  return fits(week, plan).legs;
}
function fits(week: Week, plan: Aimed): { aims: Choice[]; legs: Leg[] } {
  // She can keep out of sight at any time, though she were late for it.
  if (plan.aims.length === 1 && plan.aims[0]!.kind === "offing") return { aims: plan.aims, legs: laid(week, plan) };
  // To be shown somewhere is for the raid that is to come after it, and without that it is left out as well.
  for (let n = plan.aims.length; n; n--) { const aims = plan.aims.slice(0, n), legs = laid(week, { ...plan, aims }); if (n > 1 && n < plan.aims.length && aims.at(-1)!.kind === "show") continue; if (legs.length && !faults(reckon(week, legs)).length) return { aims, legs }; }
  return { aims: [], legs: [] };
}
/** What a plan comes to when no more is kept of it than fits. */
export const fitted = (week: Week, plan: Aimed): Choice[] => fits(week, plan).aims;
/** All of it, reckoned from where she is and this hour, whether or not it fits. */
export const whole = (week: Week, plan: Aimed): Laid => reckon(week, laid(week, plan));
/** The same, of as much as fits. */
export const reckoned = (week: Week, plan: Aimed): Laid => reckon(week, legsOf(week, plan));
/** What he has laid off himself that is to be done, and not only looked at or sailed to, or spoken for. */
export const aimsLaid = (week: Week): Choice[] => (week.hours?.legs ?? []).map(deedOf).filter((c): c is Choice => !!c && c.kind !== "beach" && c.kind !== "speak");
