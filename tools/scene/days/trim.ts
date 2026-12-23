/**
 * Keeps of a played day (play.ts) only what the evening scene reads, small enough to be a fixture:
 *   npx tsx tools/scene/days/trim.ts <day.json> <out.json>
 */
import { readFileSync, writeFileSync } from "node:fs";
const d = JSON.parse(readFileSync(process.argv[2]!, "utf8")), w = d.world;
const ship = (v: any) => ({
  id: v.id, ship: { name: v.ship.name }, cls: { name: v.cls.name, complement: v.cls.complement, hull: { lwl: v.cls.hull.lwl, beam: v.cls.hull.beam }, armament: v.cls.armament },
  boats: { boats: {} }, ...(v.prize ? { prize: { sentIn: v.prize.sentIn } } : {}), ...(v.officer ? { officer: {} } : {}),
  ...(v.rulings ? { rulings: { killed: v.rulings.killed, wounded: v.rulings.wounded, out: v.rulings.out, beaten: v.rulings.beaten, holes: v.rulings.holes, dismounted: v.rulings.dismounted,
    log: v.rulings.log.map((r: any) => ({ t: r.t, by: r.by, kind: r.kind, men: r.men, ...(r.sweep ? { sweep: r.sweep } : {}), ...(r.rakedFrom ? { rakedFrom: r.rakedFrom } : {}) })) } } : {}),
});
const c = w.convoy;
writeFileSync(process.argv[3]!, `${JSON.stringify({ plan: d.plan, seed: d.seed, world: {
  t: w.t, damage: w.damage, people: w.people, ran: w.ran, wounded: w.wounded,
  convoy: { ended: c.ended, endsAt: c.endsAt, firedUnder: c.firedUnder, firedUnderFalseColours: c.firedUnderFalseColours, lastShot: c.lastShot, takenBy: c.takenBy,
    vessels: c.vessels.map((x: any) => ({ id: x.id, role: x.role, state: x.state, retakenBy: x.retakenBy, ranAfterStriking: x.ranAfterStriking, ranWhile: x.ranWhile })) },
  ships: w.ships.filter((v: any) => v === w.ships[0] || c.vessels.some((x: any) => x.id === v.id)).map(ship),
} })}\n`);
