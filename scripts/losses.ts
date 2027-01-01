/**
 * Where a fight's losses fell (docs/design/level-3-the-fight.md, "Why running in costs more"): read after each step of the world, in `picket.ts` and `hand-to-hand.ts` alike, so that
 * the two can be set side by side. It reads the truth and changes nothing.
 *
 * - `off`: not yet fast, and more than a cable from her. - `near`: not yet fast, within a cable. - `touching`: fast, before anybody has crossed either way.
 * - `deck`: fast, from the first man across till the ships part. - `after`: apart again, having been fast.
 */
import { across } from "../src/orders/deck-fight.ts";
import { fighting } from "../src/orders/boarding.ts";
import { rangeTo } from "../src/core/relative.ts";
import { CABLE } from "../src/core/units.ts";
import { menOut } from "../src/orders/rulings.ts";
import { ours, type GameEvent, type World } from "../src/orders/world.ts";

export const PHASES = ["off", "near", "touching", "deck", "after"] as const;
export type Phase = (typeof PHASES)[number];
interface Sum { min: number; seamen: number; soldiers: number; hers: number; shots: number; /** Of ours, those lost with a third ship within six cables. */ third: number; /** Balls and grape that struck us and her at the guns, and our men struck by those that raked us. */ hits: number; hersHit: number; rakes: number; raked: number }

export class Losses {
  readonly by = Object.fromEntries(PHASES.map((p) => [p, { min: 0, seamen: 0, soldiers: 0, hers: 0, shots: 0, third: 0, hits: 0, hersHit: 0, rakes: 0, raked: 0 }])) as Record<Phase, Sum>;
  /** When they were first fast, and who was down by then; when our captain was struck down; how often they were fast. */
  fast?: { t: number; ours: number; hers: number }; struck?: number; times = 0;
  private was = { ours: 0, soldiers: 0, hers: 0 }; private seen = { ours: 0, hers: 0 }; private crossed = false; private on = false; private readonly t0: number;
  constructor(w: World, private readonly her: string) { this.t0 = w.t; this.was = this.now(w); }
  private now(w: World) {
    const me = ours(w), v = w.ships.find((x) => x.id === this.her)!, s = me.soldiers, d = fighting(w) ? w.handToHand!.fight.decks : undefined;
    return { ours: (me.rulings?.killed ?? 0) + (me.rulings?.wounded ?? 0), soldiers: s ? s.killed + s.wounded : 0, hers: Math.max(d?.hers.down ?? 0, menOut(v)) };
  }
  step(w: World, events: readonly GameEvent[]): void {
    const me = ours(w), v = w.ships.find((x) => x.id === this.her)!, now = this.now(w), on = fighting(w);
    if (on && !this.on) { this.times++; this.crossed = false; this.fast ??= { t: w.t - this.t0, ours: this.was.ours + this.was.soldiers, hers: this.was.hers }; }
    this.on = on;
    if (on && w.handToHand!.fight.parties.some((p) => across(p) > 0)) this.crossed = true;
    if (w.wounded) this.struck ??= w.t - this.t0;
    const phase: Phase = on ? (this.crossed ? "deck" : "touching") : this.fast ? "after" : rangeTo(me.ship, v.ship) > CABLE ? "off" : "near", x = this.by[phase];
    const seamen = now.ours - this.was.ours, soldiers = now.soldiers - this.was.soldiers;
    x.min += 0.5 / 60; x.seamen += seamen; x.soldiers += soldiers; x.hers += Math.max(0, now.hers - this.was.hers);
    if (w.ships.some((o) => o !== me && o !== v && !o.cls.boat && o.nation === "french" && rangeTo(o.ship, me.ship) < 6 * CABLE)) x.third += seamen + soldiers;
    for (const e of events) if (e.type === "ShotsFired" && (e.data?.by ?? me.id) === me.id) x.shots += Number(e.data!.guns ?? 0);
    const mine = me.rulings?.log ?? [], theirs = v.rulings?.log ?? [];
    for (const h of mine.slice(this.seen.ours)) { x.hits++; if (h.raking) { x.rakes++; x.raked += h.men; } }
    x.hersHit += Math.max(0, theirs.length - this.seen.hers); this.seen = { ours: mine.length, hers: theirs.length };
    this.was = { ...now, hers: Math.max(now.hers, this.was.hers) };
  }
  /** One line for a program to add up. */
  line(w: World): string {
    const r = (n: number) => Math.round(n * 10) / 10;
    return `LOSSES ${JSON.stringify({ ...Object.fromEntries(PHASES.map((p) => [p, Object.fromEntries(Object.entries(this.by[p]).map(([k, n]) => [k, r(n)]))])), times: this.times, ...(this.fast ? { fast: { min: r(this.fast.t / 60), ours: this.fast.ours, hers: this.fast.hers } } : {}), ...(this.struck !== undefined ? { struck: r(this.struck / 60) } : {}), took: r((w.t - this.t0) / 60), how: w.handToHand?.ended?.how ?? "going on" })}`;
  }
}
