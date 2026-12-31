/** "Put the carronade in the launch" and "take it out" on deck (T292; orders/boat-guns.ts), and what is said of it. */
import { gunBoat, shipCarronade } from "../orders/boat-guns.ts";
import { boatName } from "../orders/boats.ts";
import { ours, type World } from "../orders/world.ts";
import { CARRONADE } from "../ship/boat-guns.ts";
import { aboutWords } from "../core/words.ts";
import { spoken } from "../present/speaker.ts";

export function boatGunAnswer(world: World, order: { boat: string; out?: true }): string {
  const say = (s: string) => spoken("first-lieutenant", s), b = gunBoat(world), cls = ours(world).cls;
  if (!b) return say("We've no carronade that a boat could carry, sir.");
  if (order.boat !== b.id && !order.out) return say(`The ${boatName(cls, order.boat)} would never carry it, sir. It ships in the ${b.name}'s bow, and in no other boat of ours.`);
  const r = shipCarronade(world, !order.out);
  if (r.ok) return say(order.out ? `Aye aye, sir. The carronade out of the ${b.name}.` : `Aye aye, sir. The carronade in the ${b.name}'s bow, with twenty rounds of grape. It will be ${aboutWords(CARRONADE.rigS)}, and she'll have room for eight men fewer.`);
  switch (r.why) {
    case "none": return say("We've no carronade that a boat could carry, sir.");
    case "stove": return say(`The ${b.name} is stove, sir.`);
    case "away": return say(`The ${b.name} is away, sir. ${order.out ? "It must come out" : "It must be put in"} when she's alongside again.`);
    case "already": return say(order.out ? `It isn't in her, sir. It's here in the ship.` : `It's in her bow now, sir.`);
  }
}
