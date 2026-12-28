/**
 * The landing's last page (question 37 of docs/review/overnight-2026-12-27.md; the user, 2026-12-28): what is told as she stands out from the cove, for each way the
 * night can end, before the line outside the story. By docs/references/narrator-style-guide.md, and only what the captain has seen or been told. Invented.
 */
import { errandBoat } from "../orders/landing.ts";
import { ours, type World } from "../orders/world.ts";
import { hour } from "./sand-words.ts";
import { firstLieutenantOf } from "./speaker.ts";

/** When the land is lost to sight by night, from the order to stand out (s). ESTIMATE, as the pilot's channel has it. */
const OUT_OF_SIGHT = 5400;
/** The last of the three nights that the friends come down (landing-level.ts), in November. */
const LAST_NIGHT = 30;

/** Of the landing alone, its night over; nothing in any other level (the pilot's channel and the cliff path have pages of their own). */
export function landingOutWords(world: World): string[] {
  const sv = world.service;
  if (world.levelOrders?.id !== "landing" || !sv?.ended) return [];
  const me = ours(world);
  if (me.ship.aground) return [`You leave the work of getting her off to ${firstLieutenantOf(world)}, who has every man on deck that can find a rope to haul upon, and walk the quarterdeck yourself with a glass, looking now at the shore and now at the water alongside, to see what the tide will do with her.`];
  const away = world.sky && !world.sky.dark
    ? "It is day before Mr Penhallow has run the land out of sight, and anybody who was upon the cliffs with a glass has had time to look at her."
    : `Mr Penhallow takes her out${me.lights === "darkened" ? " without a light showing" : ""}, and by ${hour(world.t + OUT_OF_SIGHT)} you can no longer make out the land astern.`;
  return [`${away} ${whatOf(world)}`];
}

/** What became of the four, and what the captain has to do about it. */
function whatOf(world: World): string {
  const sv = world.service!, four = world.shoreParties?.find((p) => p.id === sv.party);
  if (errandBoat(world)) return "You stay by the taffrail with a glass, and see nothing of the boat. Her crew know that if they lose the ship they are to make for Jersey, and until you have them again nobody can tell you how the four passengers fared.";
  if (sv.goldLost) return `The four passengers have been put into dry blankets, and ${firstLieutenantOf(world)} has had the galley fire lit again to give them something hot. The gold lies in the surf below the people who were waiting for it, and you must tell Captain d'Auvergne so when you come to Jersey.`;
  if (sv.ended === "landed" && sv.beach === "fight") return "The chevalier lies on the beach where he fell, for the boat could not have stayed to bring him off. You have her officer tell you twice over how it was done, because Captain d'Auvergne, who sent the uncle and the nephew together, will have to hear it from you.";
  if (sv.ended === "landed" && four?.met === false) return "You ask the boat's officer again whether there was nobody on the beach, and he can only tell you that the four of them went up the sand by themselves in the dark, and took the gold with them. Captain d'Auvergne must be told of it as soon as you can send to him, for he may be able to reach their friends when you cannot.";
  if (sv.ended === "landed") return "Captain d'Auvergne will want to know who was on the beach to meet the four passengers, and how they were received, and before you go below you have the boat's officer tell you again all that he saw there, while he has it fresh.";
  if (new Date(world.epoch!).getUTCDate() >= LAST_NIGHT) return "This was the last of the three nights, and you go below and tell the count so yourself. He and the others must go back with you to Jersey, where you will have to explain to Captain d'Auvergne why they and the gold are still aboard.";
  const dark = !!world.sky?.dark;
  const waits = !sv.unsignalled ? "" : dark ? " His friends have had no word from you, and are to wait for your boat until it is nearly light, where anybody who comes along that shore may find them."
    : " His friends had no word from you, and must have waited for your boat until it was nearly light, where anybody who came along that shore may have found them.";
  return `You go below and tell the count yourself why ${dark ? "he is not to be landed tonight, and that it will be tried again tomorrow night" : "he was not landed, and that it will be tried again tonight"}.${waits}`;
}
