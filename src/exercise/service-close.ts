/**
 * Mission 2's close (mission-2-joined.md, J7 3; J6's UAT: the mission ended with "There is no more of the career
 * yet" and nothing else): Captain d'Auvergne's private letter from Jersey, warm, plain or cold by the outcome and by
 * how he stands with the captain, naming what the week did and what it cost. Nothing of it goes in the Gazette.
 */
import { numberWords } from "../core/words.ts";
import { acquaintance, type Career } from "./career.ts";
import { paragraphs } from "./intro.ts";
import type { SceneScript } from "./scenes.ts";
import { BATTERY_NAMES, temptationWords } from "./week-day.ts";

const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");

export function serviceClose(c: Career): SceneScript {
  const o = c.missions["a-particular-service"]?.outcome ?? "approved", week = c.service?.week, ship = c.ship.name;
  const regard = acquaintance(c, "dauvergne")?.regard ?? 0;
  const destroyed = week ? Object.entries(week.targets).filter(([, s]) => s === "destroyed").map(([id]) => BATTERY_NAMES[id] ?? id) : [];
  const prizes = week ? week.prizes.map((id) => week.temptations.find((t) => t.id === id)).filter((t) => !!t).map((t) => temptationWords(t!)) : [];
  const lost = week?.killed ?? 0;
  const done = [
    destroyed.length ? `You destroyed ${list(destroyed)}` : "",
    prizes.length ? `you took ${list(prizes)}` : "",
  ].filter(Boolean);
  const deeds = done.length ? `${list(done)}, and the coast between Bréhat and the Cap Fréhel will remember the ${ship} for it.` : `You kept the coast in a state of alarm for a week, and that is something; but nothing was struck that the French will miss.`;
  const opening = o === "distinguished" ? `"Sir, my friends are safely returned to me, and I send you my warmest thanks, and those of persons who cannot sign their names to a letter.`
    : o === "empty" ? `"Sir, my friends are returned to me, and for that I thank you. I had hoped for more of the week.`
    : `"Sir, my friends are safely returned to me, and you have my thanks.`;
  // A night that ended with her aground (J7 1): he heard of it.
  const st = c.service?.stranded, nights = (["landing", "pickup"] as const).filter((n) => st?.[n]);
  const ashore = nights.length ? ` I am told the ${ship} was aground at the cove ${nights.length > 1 ? "on both nights" : nights[0] === "landing" ? "on the night of the landing" : "on the last night"}${nights.some((n) => st![n] === "rock") ? ", and on the rocks" : ""}. A King's ship on that coast in daylight is a thing the French talk of, and I would rather they did not.` : "";
  const cost = lost ? ` I am sorry for the ${numberWords(lost)} men you lost; they will be in my mind when I write to London.` : "";
  const close = regard >= 2 ? " I shall ask for the " + ship + " again, if I may have her."
    : regard <= -2 ? " I shall not trouble the Admiral for you again this year."
    : "";
  return {
    id: "service-close", place: "Jersey, December 1796",
    beats: [
      { title: "Captain d'Auvergne's letter", lines: paragraphs(
        `A letter comes off to the ${ship} at Gorey in Captain d'Auvergne's own hand, sealed with the arms of the Duc de Bouillon.`,
        `${opening} ${deeds}${ashore}${cost}${close}`,
        `"You will understand that nothing of it will be printed, and nothing of it go in the Gazette. Those who need to know, know. I am, sir, your most obedient servant, d'Auvergne."`,
      ) },
    ],
  };
}
