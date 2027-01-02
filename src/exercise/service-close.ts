/**
 * Mission 2's close (tickets.md, T110; mission-2-joined.md, J7 3 and Decided here 15 to 19), as the user changed it:
 * after the pickup, the passengers go ashore at Gorey and Captain d'Auvergne hears the week at Mont Orgueil
 * (`serviceClose`); then he writes privately to the admiral who sent him, Admiral Sir Edmund Carrow, who tells the
 * captain in a letter of his own what he chooses of it (`carrowAnswer`; the captain never sees d'Auvergne's: T233, the user). Nothing of it goes in the Gazette: the reward is esteem within
 * the service, Sir Edmund's regard and the seamanship standing (standing.ts). The passengers stay in the career's
 * acquaintance, each with how the captain last saw them, to be met again.
 *
 * Built as the Jersey scenes are (jersey.ts). D'Auvergne is historical; the passengers, Renouf and every word are
 * invented, and the figures are ESTIMATES.
 */
import { comesBack } from "./hooks.ts";
import { place } from "../coast/places.ts";
import { countWords, numberWords } from "../core/words.ts";
import { acquaintance, personIn, type Career, type Letter } from "./career.ts";
import { paragraphs } from "./intro.ts";
import { asksForMarines } from "./promises.ts";
import { PASSENGERS } from "./jersey.ts";
import { AS_HE_ASKED, beachLevel, broughtOff, menLevel, raidsLevel } from "./esteem.ts";
import { allBrought, FEW, heardOfLeft, landedAtGorey, ledBy, MANY, ofTheirs, THEIR_OFFICER, theirPeople, type Royalists } from "./royalists.ts";
import type { Beat, Effect, SceneScript } from "./scenes.ts";
import { COVE_DISTRICT, REST } from "./week-attention.ts";
import { DISTRICTS, districtOf } from "./week-bay.ts";
import type { DayLog, Week } from "./week.ts";
import { dayOf, lightAt } from "./week-hours.ts";
import { BATTERY_NAMES, dayName, temptationWords } from "./week-day.ts";

const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] ?? "");
const regardOf = (c: Career, id: string) => acquaintance(c, id)?.regard ?? 0;

/** What the week did and what it cost, as the close reads it. */
function weekDone(c: Career) {
  const week = c.service?.week;
  const destroyed = week ? Object.entries(week.targets).filter(([, s]) => s === "destroyed").map(([id]) => BATTERY_NAMES[id] ?? id) : [];
  const prizes = week ? week.prizes.map((id) => week.temptations.find((t) => t.id === id)).filter((t) => !!t).map((t) => temptationWords(t!).replace(/ at anchor(?=,|$)/, "")) : [];
  const officers = c.people.filter((p) => p.fate);
  const st = c.service?.stranded, nights = (["landing", "pickup"] as const).filter((n) => st?.[n]);
  return {
    outcome: c.missions["a-particular-service"]?.outcome ?? "approved",
    destroyed, prizes, killed: week?.killed ?? 0, officers, nights,
    rock: nights.some((n) => st![n] === "rock"), shelled: !!week?.shelled,
  };
}

/** What Sir Edmund says of a week in which no battery was destroyed: what was done in it, the best of it first, and no more than was done (T275). */
function poorWeek(c: Career): string {
  const week = c.service?.week, log = week?.log ?? [], prizes = weekDone(c).prizes;
  if (week?.lay) return "You lay at Gorey, by your own account, until it was time to go home, and the French upon that coast cannot have known that they were at war. I had thought that there was more steel in you than that.";
  const raids = (...of: string[]) => [...new Set(log.flatMap((l) => (l.choice.kind === "raid" && of.includes(l.outcome) ? [BATTERY_NAMES[l.choice.battery] ?? l.choice.battery] : [])))];
  const spiked = raids("spiked"), beaten = raids("beaten-off", "failed"), left = raids("withdrawn", "avoided"), still = "the French have as many batteries upon that coast as they had before you came";
  if (prizes.length || spiked.length) return `You ${list([...(prizes.length ? [`took ${list(prizes)}`] : []), ...(spiked.length ? [`spiked the guns of ${list(spiked)}`] : [])])}, for which I give you credit; but ${still}.`;
  if (beaten.length) return `You tried ${list(beaten)}, and were beaten off, and ${still}.`;
  if (left.length) return `You went in for ${list(left)}, and came away, and ${still}.`;
  // Seen in the harbours' mouths and off the land; what the wind or a corvette kept him from was not done.
  const looked = [...new Set(log.flatMap((l) => (l.choice.kind === "look" && l.outcome === "looked" ? [place(l.choice.harbour).name] : [])))];
  const shown = [...new Set(log.flatMap((l) => (l.choice.kind === "show" && !["kept-off", "avoided"].includes(l.outcome) ? [districtOf(l.choice.district).name] : [])))];
  const seen = [...(looked.length ? [`looked into ${list(looked)}`] : []), ...(shown.length ? [`showed yourself off ${list(shown)}`] : [])];
  if (seen.length) return `You ${seen.join(", and ")}, and struck nothing.`;
  if (log.some((l) => l.choice.kind === "take" && l.outcome !== "avoided" && l.outcome !== "kept-off")) return "You sent in after a vessel, and came away without her.";
  if (log.some((l) => l.outcome === "avoided")) return "You met with one of their corvettes, and kept out of her way, and struck nothing.";
  if (log.some((l) => l.outcome === "kept-off")) return "You tell him that the wind kept you off the land, and I must suppose that it did so all the week.";
  return "You lay a week off that coast, by your own account, and the French upon it cannot have known that they were at war.";
}

/** The officers lost, by name and how: "Mr Lisle, taken ashore". */
const officersLost = (officers: Career["people"]) => list(officers.map((p) => `${p.name}, ${p.fate === "killed" ? "killed" : "taken ashore"}`));

/** Where he last saw each passenger, by how they parted (Decided here 16). */
function lastSeen(c: Career, how: "castle" | "ship" | "again"): Effect[] {
  const at = how === "castle" ? "going up to Mont Orgueil with you, Gorey, December 1796" : "going ashore at Gorey in the castle's boat, December 1796";
  return PASSENGERS.filter((p) => acquaintance(c, p.id) && !(p.id === "armand" && c.service?.nephewKilled)).map((p) => ({
    last: p.id,
    words: how === "again" && p.id === "corlay" ? `at Gorey, December 1796, saying she would cross again in the ${c.ship.name}` : at,
  }));
}

/** What came of Renouf's asking for his money at the council (books/council.ts, T219): whether this was said to him, and whether he is owed it. */
const dealt = (c: Career, act: string) => c.log.events.some((e) => e.kind === "said" && e.facts?.act === act);
const owedRenouf = (c: Career) => c.ledger.some((e) => e.who === "renouf" && e.kind === "he-owes");

/** Above the ordinary watch by this much, a stretch of the coast has had the soldiers sent to it, and those near the cove are seen from it (ESTIMATES, as week-day.ts has them). */
const DRAWN = 0.1, NEAR_THE_COVE = 0.3;

/** What the week did, far from the cove, that emptied the road to Lamballe: the loudest thing in its log, and the day the guard would have marched. Null, if nothing drew them. */
function drewThemOff(week: Week): string | null {
  const far = week.log.filter((l) => "district" in l.choice && l.choice.district !== COVE_DISTRICT);
  const on = (day: number) => ` on the ${dayName(day, false, week.first).split(" ")[0]}`;
  const named = (b: string) => BATTERY_NAMES[b] ?? b;
  // By night, so the soldiers marched the day after; by daylight, in a week that goes by hours, on the same day (a newcomer's play, 2026-12-30: "in the night", of ten in the forenoon).
  const light = (l: DayLog) => !!week.hours && l.at !== undefined && lightAt(week, l.at) === "day";
  const when = (l: DayLog) => (light(l) ? (l.at! % 24 < 12 ? "in the forenoon" : "in the afternoon") : "in the night");
  const marched = (l: DayLog) => on(light(l) ? dayOf(l.until ?? l.at!) : l.day + 1);
  for (const outcome of ["destroyed", "spiked"] as const) {
    const l = far.find((x) => x.choice.kind === "raid" && x.outcome === outcome);
    if (l?.choice.kind === "raid") return `${marched(l)}, because ${named(l.choice.battery)} ${outcome === "destroyed" ? "had been blown up" : `had been taken ${when(l)}, and its guns spiked`}`;
  }
  const blown = DISTRICTS.flatMap((d) => (d.id === COVE_DISTRICT ? [] : d.batteries)).find((b) => week.targets[b] === "destroyed");
  if (blown) return `, because ${named(blown)} had been blown up`;
  // A vessel cut out, and a battery that beat him off, were heard as far as one that was carried.
  const heard = far.find((x) => x.outcome === "taken" || (x.choice.kind === "raid" && ["beaten-off", "failed"].includes(x.outcome)));
  if (heard?.choice.kind === "raid") return `${marched(heard)}, because ${named(heard.choice.battery)} had been attacked ${when(heard)}`;
  if (heard?.choice.kind === "take") { const id = heard.choice.temptation, t = week.temptations.find((x) => x.id === id); return `${marched(heard)}, because a vessel had been cut out${t ? ` of ${place(t.harbour).name}` : ""} ${when(heard)}`; }
  const drawn = DISTRICTS.filter((d) => d.id !== COVE_DISTRICT).sort((a, b) => week.attention[b.id] - week.attention[a.id])[0]!;
  if (week.attention[drawn.id] < REST + DRAWN) return null;
  const first = far.find((l) => "district" in l.choice && l.choice.district === drawn.id);
  return `${first ? on(first.day) : ""}, because there was an English sloop off ${drawn.name}, and nobody could tell them where she would land`;
}

/** The one of the four who tells him how they fared: the count, or Mademoiselle Corlay where he is cold or has lost his nephew. */
function whoTells(c: Career): { name: string; he: string } | null {
  return regardOf(c, "kerhallec") >= 0 && acquaintance(c, "kerhallec") && !c.service?.nephewKilled ? { name: "the count", he: "he" }
    : acquaintance(c, "corlay") ? { name: "Mademoiselle Corlay", he: "she" } : null;
}

/** The nights on which they stood on that beach for a boat, and had neither the boat nor two lights to say that there would be none (a newcomer's play, 2026-12-30: nobody spoke of it). */
function waitedInVain(c: Career): string[] {
  const nights = c.service?.waited ?? [], who = whoTells(c);
  if (!nights.length || !who) return [];
  return [`They had gone down to the beach on the ${nights.length > 1 ? "nights" : "night"} of ${list(nights.map((n) => `the ${n}th`))} as well, and showed their light, and stood there in the wet until it was near day. ${cap(who.name)} tells you of it without being asked, and does not say what they thought of you.`];
}

/**
 * What became of the errand and the gold (a playtest, 2026-12-26: "nothing about whether the gold got through", and no knowing whether the week's
 * noise had helped them): told by the count, or by Mademoiselle Corlay where he is cold or has lost his nephew. Noise far from the cove
 * emptied the road for them; none left the soldiers nothing to do but search it; noise at Erquy put soldiers over their heads on the last night.
 */
function errandTold(c: Career): string[] {
  const week = c.service?.week, who = whoTells(c);
  if (!week || !who || c.service?.goldLost) return [];
  const why = drewThemOff(week);
  const near = week.targets.erquy === "destroyed" || week.attention[COVE_DISTRICT] >= NEAR_THE_COVE;
  const opening = `While the boat is coming ${who.name} tells you what ${who.he} would not speak of with the French coast still in sight. The gold lay in a barn near the cove till they could find a road for it`;
  return [
    why ? `${opening}, and the men at Lamballe were paid before the week was out. "There is a guard kept on the bridge there, Captain, and they look into every cart," ${who.he} says. "They were marched off along the coast${why}, and we took the gold over under a load of seaweed, and nobody looked into it but an old man who wanted to buy the seaweed."`
      : `${opening}, and most of it is in France still, under a hearthstone. "The soldiers had nothing else to do this week than to look into carts, Captain," ${who.he} says. "We have paid a few of the men at Lamballe, a little at a time, and the others must wait for theirs."`,
    ...(near ? [`The last day was the worst of it, ${who.he} says, for there were soldiers quartered at Erquy, who had been through every barn between the town and the cove, and the ${c.service?.nephewKilled ? "three" : "four"} of them lay in a wet ditch from noon until it was dark enough to go down to the beach.`] : []),
  ];
}

/** Each passenger's goodbye, by his regard and by the week (Decided here 16). */
function farewells(c: Career): string[] {
  const w = weekDone(c), sv = c.service ?? {}, ship = c.ship.name, out: string[] = [];
  const count = regardOf(c, "kerhallec"), nephew = regardOf(c, "armand"), corlay = regardOf(c, "corlay");
  if (acquaintance(c, "kerhallec")) {
    const berth = sv.berth === "cabin" ? " He had your cabin on the way over, while you slept in a cot outside the door of it, and he says that he will not forget it."
      : sv.berth === "cable-tier" ? " His good coat smells still of the cable tier, where you berthed him." : "";
    out.push(count >= 1 ? `The count takes your hand at the gangway and holds it. "I did not think to see this island again, sir," he says, "and I thank you for it."${berth}`
      : count < 0 ? `The count makes you a correct bow, and thanks you for his passage.${berth}`
      : `The count thanks you for his passage, and asks you to thank the boat's crew for him.${berth}`);
  }
  if (sv.nephewKilled) out.push(`The count has his nephew's hat, which somebody picked up on the beach and brought to him at Lamballe, and he carries it in his hand down to the boat.`);
  else if (acquaintance(c, "armand")) {
    out.push(sv.nephew === "promised" ? (nephew >= 0 ? `The chevalier reminds you, half laughing, that you promised him a fight, and says he will hold you to the next one.` : `The chevalier reminds you that you promised him a fight, and that he has not had it.`)
      : sv.nephew === "refused" ? (nephew >= 0 || count >= 1 ? `The chevalier has been spoken to by his uncle, and shakes your hand like an officer.` : `The chevalier bows to you, and goes down into the boat before his uncle.`)
      : sv.nephew === "referred" ? `The chevalier shakes hands with you, and says that his uncle was right about the man at Lamballe, who would not open his door until he heard them both.`
      : sv.nephew === "put-off" ? `The chevalier reminds you that you were to see about the boats, and asks whether you have seen yet.`
      : `The chevalier thanks you for his passage.`);
  }
  if (acquaintance(c, "le-moal") && sv.nephewKilled) out.push(`The abbé says that the chevalier was buried at Erquy, by a priest who had taken the oath, and that he does not suppose God looked into it.`);
  else if (acquaintance(c, "le-moal")) {
    const named = w.officers.length ? `, and for ${list(w.officers.map((p) => p.name))} by name` : "";
    const theirs = c.service?.week?.royalists, gone = theirs ? theirs.dead + theirs.missing : 0, left = theirs?.left ?? 0;
    out.push(!w.killed && !w.officers.length && gone
      ? `The abbé asks how many of ${theirPeople(theirs, "men")} are dead, and when he is told ${numberWords(gone)} he writes it in the back of his breviary, and says that he will say a mass for ${gone === 1 ? "him" : "them"}.`
      : w.killed || w.officers.length
      ? `The abbé asks how many men were lost, and when he is told ${numberWords(w.killed || w.officers.length)}${gone ? ` of yours and ${numberWords(gone)} of ${ofTheirs(theirs)}` : ""} he writes it in the back of his breviary, and says that he will say a mass for ${(w.killed || w.officers.length) + gone === 1 ? "him" : "them"}${named}.`
      : `The abbé thanks God, and then you, that nobody was lost${left ? " who came away in her" : ""}.`);
    // What the captain has been told of them in the week he can tell the abbé (T284).
    // He puts no more than the name: nobody aboard can tell him what became of the man.
    const page = ledBy(theirs) ? `a page for ${left === 1 ? "him" : "them"}` : `a page for them, with ${THEIR_OFFICER}'s name at the head of it`;
    if (left && heardOfLeft(c.service!.week!)) out.push(`He asks for the ${countWords(left).replace(/^a /, "")} who ${left === 1 ? "was" : "were"} left behind, and you tell him what you had from the fishing boat. He leaves ${page}.`);
    else if (left) out.push(`Of the ${countWords(left)} who ${left === 1 ? "was" : "were"} left behind nobody can tell him anything, and he leaves ${page}.`);
  }
  if (acquaintance(c, "corlay")) {
    out.push(w.nights.length ? `Mademoiselle Corlay says she has been aground in a fishing boat often enough, but never before in a King's ship.`
      : corlay >= 1 ? `Mademoiselle Corlay asks after the men who pulled the boat that took her off, by name where she knows them, and says it was well handled.`
      : `Mademoiselle Corlay says that the boat was well handled.`);
  }
  if (acquaintance(c, "renouf")) out.push(owedRenouf(c) ? `Renouf is waiting at the cabin door before the anchor is down, for the twenty guineas that you promised him in this road. You count them out to him, and he says that you may have him again whenever you like.`
    : dealt(c, "pays") ? `Renouf wants a glass, and to know whether the ${ship} will want him again. He says nothing about the twenty guineas that you gave him, and is going up to the castle for the King's forty.`
    : `Renouf wants his money, and a glass, and to know whether the ${ship} will want him again.`);
  return out;
}

/** D'Auvergne's words on the week at Mont Orgueil, by the outcome (Decided here 17). */
function dauvergneHears(c: Career): string {
  const w = weekDone(c), surname = c.name.split(" ").at(-1);
  const done = w.destroyed.length ? `${list(w.destroyed)} ${w.destroyed.length > 1 ? "are" : "is"} done for` : "";
  // No battery is down: it is for the soldiers that he has to thank him, and he does that on the stair (inPrivate).
  const came = broughtOff(c), men = came === undefined ? undefined : beachLevel(c.service?.week); if (!done && men !== undefined && men >= 2) return `"My friends are back, ${surname}${w.prizes.length ? `, and you have ${list(w.prizes)} besides` : ""}. There is something else for which I have to thank you, and I had rather not do it in this room."`;
  // Nobody was brought off: he has the half of what he asked for, and is cold about it (the user, 2026-12-30). What the other half was he says on the stair.
  if (came === 0) return done ? `"My friends are back, ${surname}, and ${done}${w.prizes.length ? `, and you have ${list(w.prizes)} besides` : ""}. That is a part of what I asked of you."`
    : c.service?.week && drewThemOff(c.service.week) ? `"My friends are back, ${surname}, and they tell me that they had the road to themselves. That is a part of what I asked of you. There are as many batteries on that coast as there were a week ago, and I had hoped for fewer."`
    : `"My friends are back, and that is a part of what I asked of you. I had hoped the coast would have more to think of than it has."`;
  // Without the soldiers it is not so much as he had hoped for, whatever was blown up (the user, 2026-12-29: they are what wins his esteem).
  return w.outcome === "distinguished" && (men ?? 2) >= 2 ? `"My friends are back, ${surname}, and ${done}${w.prizes.length ? `, and you have ${list(w.prizes)} besides` : ""}. I had not hoped for so much, and I shall say so."`
    : !done ? (c.service?.week && !c.service.goldLost && drewThemOff(c.service.week)
      ? `"My friends are back, ${surname}, and they tell me that they had the road to themselves, for which I have you to thank. There are as many batteries on that coast as there were a week ago, and I had hoped for fewer; but that was the errand, and it is done."`
      : `"My friends are back, and that was the errand. I had hoped the coast would have more to think of than it has."`)
    : `"My friends are back, ${surname}, and ${done}${w.outcome === "distinguished" && w.prizes.length ? `, and you have ${list(w.prizes)} besides` : ""}. That is what I asked of you."`;
}

const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;
/** The soldiers who came home to Jersey, the wounded among them. */
const cameHome = (r: Royalists) => r.fit + r.wounded;

/** The soldiers go ashore at Gorey (the-royalists.md, R3), after the passengers have said goodbye. */
function soldiersAshore(c: Career): string[] {
  const r = c.service?.week?.royalists; if (!r?.came || c.service!.week!.lay) return [];
  const n = cameHome(r), led = ledBy(r); if (!n && !led) return ["The doctor goes ashore in the same boat as the four, with his leather case, for there is nobody left for him to wait for."];
  if (!n) return [`${THEIR_OFFICER} goes ashore in the same boat as the four, for there is nobody left for him to wait for.`];
  return [`The castle sends its own boats for ${theirPeople(r)}${n > FEW ? `, and they are most of an hour taking off ${countWords(n)} of them` : `, ${n === 1 ? "of whom there is one" : `of whom there are ${countWords(n)}`}`}. ${r.wounded ? "Mr Rennie sees his wounded down in a chair, and is particular about it. " : ""}${led ? `${THEIR_OFFICER} goes last, and shakes hands with every man in the waist of the ship before he will go over the side` : "The doctor goes last, when he has been round the lower deck with a lantern to see that nobody is left in it"}.`];
}

/** The same of a night that told the hurt apart (docs/design/the-wounded-first.md): he has had them since the 29th, and counts all who were brought to him. Those who were sound and went in with the landing parties are told of by themselves. */
function onTheStair(c: Career, r: Royalists): string {
  const surname = c.name.split(" ").at(-1), all = landedAtGorey(r), n = cameHome(r), hurt = r.hurt ?? 0;
  if (!all && r.refused) return `"Nobody came up the hill with you on the 29th, ${surname}, and you told me why. I said that I should not speak of it again, and I won't. You have brought me my four friends, and I am grateful to you for them; but there are three carts in the yard still, with the straw in them, and I have not liked to tell anybody to put them away."`;
  if (!all) return `"Nobody came up the hill with you on the 29th, ${surname}, and I have not asked you why. You have brought me my four friends, and I am grateful to you for them; but there are three carts in the yard still, with the straw in them, and I have not liked to tell anybody to put them away."`;
  const lay = c.service?.week?.lay, back = !r.came || lay ? "" : !n ? (ledBy(r) ? ` Of those who could march Kergoat is the only one to have come back. They went where he had asked for them to be sent.` : ` Of those who could march nobody has come back but their doctor.`) : ` And there are ${countWords(n)} of them come home this morning who have been in France again since then, and walk like soldiers.`;
  const mend = hurt >= FEW ? "The surgeon at the hospital had made up his mind to lose the half of them, and he tells me now that it will not be so many." : "They are all in the hospital, and the surgeon will not let me go in to them with my boots on.";
  const men = menLevel(r);
  if (men === 3) return `"You put ${countWords(all)} men on that pier on the 29th, ${surname}, and there was nobody left on the beach for the dragoons to find. I had not thought that it could be done. ${mend}${back} There are three gentlemen in London to whom I tell such things, across a table and never upon paper, and they will have your name from me before the month is out."`;
  if (men === 2) return `"You put ${countWords(all)} men on that pier on the 29th, ${surname}, and there was not one of the hurt left upon the beach. ${mend}${back} I know that beach, and I know what it is in December, and I am obliged to you for every one."`;
  if (men === 1) return `"You put ${countWords(all)} men on that pier on the 29th, ${surname}. ${mend} I don't reproach you with the number. But I had hoped for more, and so had a good many people on this island."`;
  return `"You put ${countWords(all)} ${all === 1 ? "man" : "men"} on that pier on the 29th, ${surname}. ${mend} You'll have had your reasons for the rest, and I haven't asked you for them. I have now to write to a good many people who have sons."`;
}

/**
 * What he thinks of the soldiers, told to the captain and to nobody else (the-royalists.md, R6). By order there is nothing of them in the ship's log, and there is nothing in any letter
 * (the user, 2026-12-28): this is the only place where the number is spoken of when the service is over. What it has done to his esteem was reckoned as the mission ended (esteem.ts), and neither answer moves it. Null, for a week that had none in it.
 */
function inPrivate(c: Career): Beat | null {
  const r = c.service?.week?.royalists; if (!r) return null;
  const n = cameHome(r), lost = r.dead + r.missing, surname = c.name.split(" ").at(-1), many = countWords(r.came);
  const asked = "There were a hundred and twenty of them";
  const words = r.hurt !== undefined ? onTheStair(c, r) : !r.came ? `"${asked}, ${surname}. You have brought me my four friends, and I am grateful to you for them; but nobody else came up the hill this morning, and I had had bread baked."`
    : !n ? `"${asked}, ${surname}, and nobody has come up the hill but Kergoat. He tells me that you took ${many} off that beach, and that they went afterwards where he had asked for them to be sent."`
    : r.came >= AS_HE_ASKED ? `"${asked}, ${surname}, and I'd have thanked you for fifty. You took ${many} men off that beach in one tide, with the Republicans hunting for them, and a captain in more of a hurry to be gone would have had half of them. There are three gentlemen in London to whom I tell such things, across a table and never upon paper, and they will have your name from me before the month is out."`
    : r.came >= MANY ? `"${asked}, ${surname}, and you have brought off ${many}. I know that beach, and I know what it is in December. I did not think to see so many, and I am obliged to you for every one."`
    : r.came >= FEW ? `"${asked}, ${surname}, and you brought off ${many}. I know that beach, and I know what it is in December, and I don't reproach you with it. But I had hoped for more."`
    : `"${asked}, ${surname}, and you brought off ${many}. I stood at the window for some time this morning in case there should be others. You'll have had your reasons, and I haven't asked you for them. I have now to write to a good many people who have sons."`;
  // Among the guns only where they got in to them: beaten off twice at Bréhat, they never came to the wall (2026-12-30).
  const tookOne = Object.values(c.service!.week!.targets).includes("destroyed") || c.service!.week!.log.some((l) => l.choice.kind === "raid" && (l.outcome === "destroyed" || l.outcome === "spiked"));
  const gone = !lost ? "" : `"${cap(countWords(lost))} of them ${lost === 1 ? "is" : "are"} not here," he says. "${ledBy(r) ? "Kergoat tells me" : "Their doctor has it from the others"} that ${lost === 1 ? "he" : "they"} fell ${tookOne ? "among the guns" : "on the rocks under a battery"} with ${lost === 1 ? "a musket in his hand" : "muskets in their hands"}, and that it was what ${lost === 1 ? "he" : "they"} came for."`;
  return {
    title: "On the stair", ...((broughtOff(c) ?? 0) >= FEW ? { shows: "castle-stair" } : {}), lines: paragraphs(
      `He comes down with you himself as far as the turn of the stair, where the sentry at the bottom cannot hear, and stops there with his hand on the rope.`, words, ...(gone ? [gone] : []), ...(ledBy(r) || r.refused ? [] : [`"I have heard nothing of Kergoat. I had not expected to, so soon."`]),
      `"There will be nothing of ${allBrought(r) ? "them" : "that"} in my letter to Sir Edmund," he says, "any more than there is in your log."`),
    question: "What do you say to him?",
    choices: [
      { label: "Tell him that you saw nobody.", reply: paragraphs(`"Then neither of us has seen anybody," he says, and ${r.refused ? "goes up again to his room" : "gives you his hand"}.`), effects: [] },
      n || !r.left ? { label: "Ask him what will become of them now.", reply: paragraphs(`"They'll be fed, and given shoes, and they will drill on the sands here till they are sick of it," he says. "And in the spring, I suppose, somebody will ask me for a hundred men, and I shall have to choose them."`), effects: [] }
        // Told in the week that they were taken, he does not ask to have them fetched. Émigrés in arms were shot by the law, and no cartel took them.
        : heardOfLeft(c.service!.week!) ? { label: "Ask him whether anything can be done for those who were taken.", reply: paragraphs(`"If they were seamen I could write to Saint-Malo, and have them exchanged by the spring," he says. "The Republic does not exchange these. There is a woman at Saint-Brieuc who can sometimes get bread in to them, and I have sent her some money for it." He looks at the rope under his hand a moment longer, and then wishes you a good passage.`), effects: [] }
        : { label: "Ask him whether anybody can be sent for the others.", reply: paragraphs(`"Not to that beach," he says, "and not this winter." He looks at the rope under his hand a moment longer, and then wishes you a good passage.`), effects: [] },
    ],
  };
}

/**
 * The log (T275; the user, 2026-12-28): "The log book is a lie and will say that ship was raiding along the coast under orders from Jersey Captain: it never mentions the spies, the gold,
 * the royalist soldiers. So grounding is not mentioned in the captain's log." He sees for himself that it does say so. What she did by daylight is in it as it was done.
 */
function falseLog(c: Career): string[] {
  const master = personIn(c, "master")?.short ?? "the master", ship = c.ship.name, w = weekDone(c), week = c.service?.week, r = week?.royalists;
  const tried = (...of: string[]) => [...new Set((week?.log ?? []).flatMap((d) => (d.choice.kind === "raid" && of.includes(d.outcome) ? [BATTERY_NAMES[d.choice.battery] ?? d.choice.battery] : [])))].filter((b) => !w.destroyed.includes(b));
  // A raid is what it is to say that she was about, and so every one of them is in it, and what they cost her own company.
  const spiked = tried("spiked"), beaten = tried("beaten-off", "failed").filter((b) => !spiked.includes(b));
  const deeds = [...w.destroyed.map((b) => `the hour at which the powder was fired under ${b}`), ...(spiked.length ? [`the spiking of the guns of ${list(spiked)}`] : []), ...(beaten.length ? [`the attempt upon ${list(beaten)}`] : []), ...(w.prizes.length ? [`the taking of ${list(w.prizes)}`] : [])];
  const says = deeds.length ? `It has ${list(deeds)}, with the powder and shot that ${deeds.length > 1 ? "they" : "it"} cost, ${w.killed ? `and the name${w.killed === 1 ? " of the man" : `s of the ${numberWords(w.killed)} men`} who did not come back, ` : ""}and it has the wind and the soundings for all the rest`
    : week?.log.some((d) => ["look", "show", "raid", "take"].includes(d.choice.kind) && d.outcome !== "kept-off") ? `It has the places where she stood in to the land, and what was seen there, and the wind and the soundings for all the rest`
      : `It has the wind and the soundings for every hour of the week, and very little besides`;
  const kept = r?.came ? `, and the bread that ${theirPeople(r)} ate in a week is put down as spoiled by the damp` : r?.hurt ? ", and the sheets from the gunroom that were torn up for the hurt are put down as lost overboard" : "";
  if (week?.lay) return [
    `Then he asks for the log, and takes it to the window, where the light is better. It says in ${master}'s round hand that the ${ship} lay in Gorey roads from the 29th of November until the 6th, with the wind and the weather for every day of it, and that a cable was shifted. There is nothing in it of the four passengers, or of the gold that they carried${r?.hurt ? ", or of those who came over with you before them" : ""}.`,
    `"I have looked for my friends in it, and I can't find them," he says, and gives you back the book. "Nor can I find anything else."`,
  ];
  const ground = w.nights.length || week?.alarmed ? ` By ${master}'s account she was never in less than four fathoms.` : "";
  return [
    `Then he asks for the log, and takes it to the window, where the light is better. It says in ${master}'s round hand that the ${ship} was sent by his orders from Jersey to raid along the enemy's coast between Bréhat and the Cap Fréhel. ${says}; but there is nothing in it of the four passengers, or of the gold that they carried${kept}.${ground}`,
    `"I have looked for my friends in it, and I can't find them," he says, and gives you back the book. "I am obliged to ${master}. He must have found that a hard thing to write."`,
  ];
}

/** He has heard of the field-piece, and is ashamed for them both (the user, 2026-12-30). */
const GUN_HEARD_OF = `"There is one thing more," he says. "The French brought a gun down to that beach in the night, and you were there yet for it to be fired at. I have it already from Saint-Malo, where they are telling it in the wine shops. I had hoped that they would have nothing to tell."`;

/** He has spoken of it already, on the day after (books/gorey.ts). */
const GUN_AGAIN = `"I hear of that gun by every boat," he says. "They are telling it in the wine shops at Saint-Malo, and there it has become a battery, and you have become a frigate. I had hoped that they would have nothing to tell."`;

/** Gorey and Mont Orgueil: the passengers go ashore, and d'Auvergne hears the week (Decided here 15 to 17). */
export function serviceClose(c: Career): SceneScript {
  const ship = c.ship.name, // The first lieutenant, or, if he was lost in the week, the next who is left.
    left = (["first-lieutenant", "second-lieutenant", "master"] as const).find((r) => personIn(c, r)) ?? "master", first = personIn(c, left)?.short ?? "the master's mate";
  const d = regardOf(c, "dauvergne"), renouf: Effect[] = owedRenouf(c) ? [{ paid: "renouf", pounds: 21 }] : [];
  const w = weekDone(c), alone = inPrivate(c);
  const hard = [w.shelled ? "the gun on the beach" : "", w.nights.length ? `the ${w.rock ? "rock" : "ground"} she lay on` : "", w.killed || w.officers.length ? "the men lost" : ""].filter(Boolean);
  const dead = !!c.service?.nephewKilled, anchored = `The ${ship} comes to an anchor in Gorey roads under the castle in the grey of the morning, and a boat with no colours comes off for the passengers. They have spent a week ashore in France in the clothes that they landed in.`;
  return {
    id: "service-close", place: "Gorey, Jersey, December 1796",
    beats: [
      // The castle's window has a page to itself with the first of it, for the words that follow leave a picture no room (the user, January 2027). The four are to have the same when their picture is there.
      ...(dead ? [{ title: "Gorey roads", shows: "castle-window", lines: paragraphs(anchored) }] : []),
      { title: "Gorey roads", ...(dead ? {} : { shows: "fetched-four" }), lines: paragraphs(
          ...(dead ? [] : [anchored]), ...errandTold(c), ...waitedInVain(c), ...farewells(c), ...soldiersAshore(c)),
        question: "How do you part with them?",
        choices: [
          { label: "Go up to the castle with them yourself.",
            reply: paragraphs(`You climb to Mont Orgueil with the count upon your arm, and Mademoiselle Corlay comes a step behind with her own bag, which she will not let anybody carry.`),
            effects: [{ regard: "kerhallec", by: 1 }, { regard: "corlay", by: 1 }, ...lastSeen(c, "castle"), ...renouf] },
          { label: "See them over the side, and stay with your ship.",
            reply: paragraphs(`You see them into the boat and go below. By the time the castle sends for you ${first} has had the decks washed and the people fed, and is waiting for you at the gangway in his best coat.`),
            effects: [{ regard: left, by: 1 }, ...lastSeen(c, "ship"), ...renouf] },
          { label: "Ask Mademoiselle Corlay whether she will cross again.",
            reply: paragraphs(`"If I am asked," she says. "And if it is the ${ship}." She goes down into the boat without waiting for a hand.`),
            effects: [{ regard: "corlay", by: 1 }, { ledger: { who: "corlay", kind: "owes-him", cause: "you carried her over to the Breton coast and brought her off again" } }, ...lastSeen(c, "again"), ...renouf] },
        ] },
      { title: "Mont Orgueil", shows: "dauvergne-weighing", lines: paragraphs(
          `Captain d'Auvergne receives you in the same room at the top of the castle, with the same chart on the table and a good many more pencil marks on it.`,
          dauvergneHears(c), ...(w.shelled ? [c.service?.jersey ? GUN_AGAIN : GUN_HEARD_OF] : []), ...falseLog(c)),
        question: "What do you tell him of the week?",
        choices: [
          { label: `All of it${hard.length ? `: ${list(hard)} as well as what was done` : ", as it happened"}.`,
            reply: paragraphs(`He hears it out without a word, and writes a line or two as you speak. "Thank you. I would rather hear it from you than from Saint-Malo."`),
            effects: [{ regard: "dauvergne", by: 1 }] },
          { label: "What was done, and no more.",
            reply: paragraphs(`He nods. "I shall hear the rest from my friends, I expect. They talk."`),
            effects: [] },
          { label: `Ask him to ask for the ${ship} again, when there is another service.`,
            reply: paragraphs(d >= 1 && broughtOff(c) !== 0 ? `"I had meant to," he says. "I shall write to Sir Edmund today."` : `He looks at you a moment. "Sir Edmund chooses his ships, ${c.name.split(" ").at(-1)}. I shall tell him what you did, and he may choose."`),
            effects: [{ regard: "dauvergne", by: d >= 1 ? 1 : -1 }] },
        ] },
      ...(alone ? [alone] : []),
    ],
  };
}

/**
 * What Sir Edmund makes of the night in the pilot's channel and of the week after it (T279, T295). He lent the ship to Captain d'Auvergne for the men, and goes by them first and by the raids after (esteem.ts); the rest of the service hears of
 * the raids. The men, the four, the gold and the channel stand in no letter: what there was besides the raids he has had by word of mouth, and he says no more of it than that.
 */
function channelBody(c: Career): string {
  const w = weekDone(c), did = `He writes that you ${list([...(w.destroyed.length ? [`destroyed ${list(w.destroyed)}`] : []), ...(w.prizes.length ? [`took ${list(w.prizes)}`] : [])])}`, from = "I have had a letter from Captain d'Auvergne at Jersey";
  const men = beachLevel(c.service?.week), raids = raidsLevel(c.service?.week), many = men >= 2, told = many ? "The officer who brought me his letter had something more to tell me of you, which is not to be put upon paper, and I have heard it. " : "";
  if (w.outcome === "distinguished") {
    const kept = "The service will know of it, in the way the service knows things. I shall remember it when there is something better than a sloop to give.";
    return `${from}, which I may not show you, and will tell you of. He sends you his warmest thanks. ${did}, and that the coast between Bréhat and the Cap Fréhel will remember the ${c.ship.name} for it. ${told}It is the best letter I have had about one of my commanders this year, and it is the more to your credit that it can never be printed. ${kept}`;
  }
  const spoken = raids === 3 ? "I have a chart of that coast on my table with fewer batteries upon it than it had in November, and it is spoken of at Plymouth by officers who have never met you." : "It is spoken of at Plymouth, and you will be thought the better of for it.";
  // He was lent for another thing as well, and it was not done: the raids are to his credit with everybody else.
  if (w.destroyed.length && !men) return `${from}. ${did}, and he writes nothing else about you, good or bad. ${spoken} But I lent you to him for another thing as well, and I observe that he does not say whether it was done.`;
  if (w.destroyed.length && men === 1) return `${from}, and I am to give you his thanks. ${did}. ${spoken} He had hoped for something more besides, which he does not name, and I do not ask you for it.`;
  if (w.destroyed.length) return `${from}. I am to give you his thanks. ${did}. ${told}He is satisfied, and so am I, and it will not be forgotten at Plymouth.`;
  // Nothing was destroyed: d'Auvergne has what he wanted, and Sir Edmund has not.
  if (many) return `${from}, and I am to give you his ${men === 3 ? "warmest " : ""}thanks. ${told}You have satisfied him, and I set more store by that than by anything else that I could hear of you. But I had looked for something from the week as well. ${poorWeek(c)}`;
  return `Captain d'Auvergne informs me that you are come back to Jersey. He had hoped for more of the week, and so had I. ${poorWeek(c)}`;
}

/**
 * Sir Edmund's letter to the captain (Decided here 18 and 19, changed by T233): the only one he sees. What Captain d'Auvergne wrote of him is between
 * those two, and Sir Edmund tells him what he chooses of it: the praise where it was earned, and little where it was not. By the pilot's channel, `channelBody`.
 */
export function carrowLetter(c: Career): Letter {
  const w = weekDone(c), ship = c.ship.name, regard = regardOf(c, "carrow"), his = regardOf(c, "dauvergne"), surname = c.name.split(" ").at(-1), came = broughtOff(c);
  const done = [w.destroyed.length ? `destroyed ${list(w.destroyed)}` : "", w.prizes.length ? `took ${list(w.prizes)}` : ""].filter(Boolean);
  const dead = !!c.service?.nephewKilled, warm = w.outcome === "distinguished" && !dead;
  const body = came !== undefined ? `${channelBody(c)}${w.shelled ? ` I have been told one other thing of you besides, by word of mouth, and I did not like to hear it of a ship of mine. You will know what it is.` : ""}`
    : dead
    ? `I have had a letter from Captain d'Auvergne at Jersey. Of the four persons he put into your hands, three are returned to him. The count's nephew was killed upon the beach on the ${c.service?.landingNight ?? 29}th, covering the landing. They had been shown one light the night before, and had waited until near daylight for a boat that was not sent. ${done.length ? `He allows that you ${list(done)}. ` : ""}He says no more about you than that, and I have remarked it.`
    : warm ? `I have had a letter from Captain d'Auvergne at Jersey, which I may not show you, and will tell you of. His friends are safely returned to him, and he sends you his warmest thanks, and those of persons who cannot sign their names to a letter. ${done.length ? `He writes that you ${list(done)}, and that the coast between Bréhat and the Cap Fréhel will remember the ${ship} for it. ` : ""}It is the best letter I have had about one of my commanders this year, and it is the more to your credit that it can never be printed. The service will know of it, in the way the service knows things. I shall remember it when there is something better than a sloop to give.`
    : w.outcome === "empty" ? `Captain d'Auvergne informs me that his friends are returned to him. He had hoped for more of the week, and so had I. ${poorWeek(c)}`
    : `I have had a letter from Captain d'Auvergne at Jersey. His friends are safely returned to him, and I am to give you his thanks. ${done.length ? `He writes that you ${list(done)}. ` : ""}He is satisfied, and so am I, and it will not be forgotten at Plymouth.`;
  const ashore = w.nights.length ? ` The ${ship} was aground at the cove, he tells me, ${w.nights.length > 1 ? "on both nights" : w.nights[0] === "landing" ? "on the night of the landing" : "on the last night"}${w.rock ? ", and on the rocks" : ""}. A King's ship on that coast in daylight is a thing the French talk of, and he had rather they did not.` : "";
  // An officer lost in the week is in the week's count already: he is named as one of them, and not added to them.
  const counted = w.officers.filter((p) => c.service?.week?.officers?.some((o) => o.role === p.role && o.fate !== "wounded")), others = w.officers.filter((p) => !counted.includes(p)), onlyThey = counted.length >= w.killed;
  const among = counted.length && !onlyThey ? `, and ${list(counted.map((p) => `${p.name}${p.fate === "killed" ? "" : ", who was taken ashore,"}`))} ${counted.length > 1 ? `were ${numberWords(counted.length)}` : "was one"} of them` : "";
  const lost = [w.killed && !onlyThey ? `${numberWords(w.killed)} of your men${among}` : counted.length ? officersLost(counted) : "", others.length ? officersLost(others) : ""].filter(Boolean);
  const cost = lost.length ? ` You lost ${lost.join(", and ")}, and I am sorry for it.` : "";
  // The gold lost in the surf on the first night (T170): told to Sir Edmund privately, and said once.
  const gold = c.service?.goldLost ? " He tells me privately of the gold lost in the surf on the first night. I say no more of it; nor, I think, will you." : "";
  // Where d'Auvergne has written nothing of him but what he did, he has not written that either.
  const again = came !== undefined && !beachLevel(c.service?.week) && w.destroyed.length ? "" : his >= 2 && !dead ? " Captain d'Auvergne would be glad of you again, if I can spare you." : his < 0 ? " He does not ask for you again this winter." : "";
  const tail = regard >= 3 && !dead ? ` I am glad to have been right about you, ${surname}.` : regard <= -1 ? " You will find me less easy to satisfy than Captain d'Auvergne." : "";
  return { date: "December 1796", from: "Admiral Sir Edmund Carrow", to: c.name, lines: [`Sir, ${body}${ashore}${cost}${asksForMarines(c)}${gold}${again}${tail} ${warm ? "You are not to speak of it." : "You will understand that nothing of it goes in the Gazette, and that you are not to speak of it."} I am, sir, your obedient humble servant, E. Carrow.`] };
}

/** The last page of the mission: she sails, and what can be seen from her deck of what was done in the week is kept out of the log with the rest. */
function underWay(c: Career): Beat {
  const r = c.service?.week?.royalists, ship = c.ship.name, master = personIn(c, "master")?.short ?? "the master";
  const soldiers = !!r && cameHome(r) > 0, thanked = soldiers || c.missions["a-particular-service"]?.outcome !== "empty";
  return { title: "Under way", ...(soldiers ? { shows: "sands-drill" } : {}), lines: paragraphs(
    `The wind comes round to the southeast in the night, and as soon as there is light enough to see the buoys the ${ship} weighs from Gorey roads for Plymouth${thanked ? ", with a cask of Captain d'Auvergne's cider lashed under the boats that nobody has been able to account for" : ""}.`,
    `${soldiers ? `On the sands below the castle ${theirPeople(r, "men")} are being taught to march in step, and when they see who it is going by a good many of them leave off, and wave their hats, and are shouted at`
      : thanked ? "The castle dips its colours to her as she goes by, which it is not obliged to do for a sloop" : "A sentry on the castle wall stops to look at her as she goes by, and then walks on to the end of his beat"}. ${cap(master)} watches it through the glass until the point shuts it in, and then goes to the slate and writes in the log the hour, the wind, and the depth of water.`) };
}

/** Sir Edmund's letter come from Plymouth (Decided here 18; T233), and what the captain does with it. */
export function carrowAnswer(c: Career): SceneScript {
  const letter = carrowLetter(c), pleased = !["empty", "adequate"].includes(c.missions["a-particular-service"]?.outcome ?? "") && !c.service?.nephewKilled && !c.service?.week?.lay;
  return {
    id: "carrow-answer", place: "Gorey roads, December 1796",
    beats: [
      { title: "Sir Edmund's letter", lines: paragraphs(
          `The cutter from Plymouth brings a packet for you under Admiral Sir Edmund Carrow's seal, and in it a single sheet in his own hand. Captain d'Auvergne has written to him of the week, and this is what Sir Edmund has made of it.`,
          `"${letter.lines.join(" ")}"`),
        question: "What do you do with it?",
        choices: [
          { label: "Keep it with your papers.",
            reply: paragraphs(pleased ? `You put it away with your commission, and do not read it again more than twice.` : `You put it away with your commission, at the bottom.`),
            effects: [{ letter }] },
          { label: "Answer Sir Edmund at once with your thanks, and keep his letter.",
            reply: paragraphs(pleased ? `You write him a short letter, for Sir Edmund likes a short letter.` : `You write him a short letter, for you have little to add to what he knows.`),
            effects: [{ letter }, { regard: "carrow", by: pleased ? 1 : 0 }] },
          // The user (T233): to answer him and to leave nothing on paper are both right, and one does not shut out the other.
          { label: "Answer Sir Edmund at once with your thanks, tell him that his letter is burned, and burn it.",
            reply: paragraphs(`You write him a short letter, and when it is sealed you put his own into the cabin stove and see it burn.`),
            effects: [{ regard: "carrow", by: pleased ? 1 : 0 }, { regard: "dauvergne", by: 1 }] },
        ] },
      ...comesBack(c, "carrow-answer"),
      underWay(c),
    ],
  };
}
