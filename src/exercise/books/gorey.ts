/**
 * Jersey on the 29th of November, the day after the channel's night (docs/design/the-wounded-first.md; the user, 2026-12-30), as a book for the lightbox: whom he has brought is landed at Gorey, Captain d'Auvergne sees what they are, and the captain has one
 * choice, to sail again before light or to lie there until the four are to be fetched. What he brought is written in the log as the night ends (`at-gorey`, service.ts), and the scene is told by it. Nobody blames him for the number: what d'Auvergne had told him was
 * true when he had it. He is blamed if he would not have the hurt, and had them all taken back (the user, 2026-12-31, T313: it is worse than failing; service.ts, `REFUSED`). He says nothing in his own words here. The narration follows docs/references/narrator-style-guide.md; all of them but d'Auvergne are invented, and nothing is taken from Patrick O'Brian.
 */
import type { Book, Known, When } from "../lightbox.ts";

const came = (...is: string[]): When => ({ fact: "came", is }), both = (...all: When[]): When => ({ all }), at = (has: Record<string, string>): Known => ({ event: "at-gorey", has });
const LATE: When = { fact: "hour", is: "afternoon" }, EARLY: When = { fact: "hour", is: "morning" }, SEEN = both(LATE, { fact: "seen", is: "yes" }), SHELLED: When = { fact: "gun", is: "yes" }, MARINES: When = { fact: "marines", is: "lent" };
const SOMEBODY = came("hurt", "some", "all"), SOUND = came("some", "all"), NOBODY = came("none"), REFUSED: When = { fact: "refused", is: "yes" }, OURS = came("none", "hurt"), LEFT: When = { all: [SOMEBODY, { fact: "leader", is: "ashore" }] }, LED: When = { not: LEFT };

export const gorey: Book = {
  id: "gorey", title: "The twenty-ninth of November", place: "Gorey, Jersey, the 29th of November 1796", enter: "Go on deck", leave: "Go on",
  opens: "council-sails", with: "dauvergne", names: { captain: "Darrow", ship: "Pelican", ashby: "Mr Ashby", all: "a hundred and forty-two", hurt: "hundred and nineteen", sound: "twenty-three", left: "thirty-seven" },
  called: { ashby: { post: "first-lieutenant" }, all: { event: "at-gorey", fact: "all" }, hurt: { event: "at-gorey", fact: "hurt" }, sound: { event: "at-gorey", fact: "sound" }, left: { event: "at-gorey", fact: "left" } },
  gallery: { plain: ["dauvergne-plain", "castle-room"], chart: ["dauvergne-chart", "dauvergne-plain"], weighing: ["dauvergne-weighing", "dauvergne-plain"], pleased: ["dauvergne-pleased", "dauvergne-plain"], cool: ["dauvergne-cool", "dauvergne-weighing"] },
  facts: { came: ["some", "all", "hurt", "none"], hour: ["morning", "afternoon"], seen: ["yes", "no"], gun: ["no", "yes"], marines: ["none", "lent"], refused: ["no", "yes"], leader: ["aboard", "ashore"] },
  known: {
    came: (["all", "hurt", "none"] as const).map((is) => ({ is, when: at({ came: is }) })), hour: [{ is: "afternoon", when: at({ hour: "afternoon" }) }], seen: [{ is: "no", when: at({ seen: "no" }) }],
    gun: [{ is: "yes", when: at({ gun: "yes" }) }], marines: [{ is: "lent", when: at({ marines: "lent" }) }], refused: [{ is: "yes", when: at({ refused: "yes" }) }], leader: [{ is: "ashore", when: at({ leader: "ashore" }) }],
  },
  trials: [
    { words: "With all the hurt and some sound men", facts: { came: "some", marines: "lent" } }, { words: "With every one of them", facts: { came: "all", marines: "lent" } }, { words: "With the hurt alone", facts: { came: "hurt" } }, { words: "With nobody", facts: { came: "none", marines: "lent" } }, { words: "With nobody, the captain having refused the hurt", facts: { came: "none", refused: "yes" } },
    { words: "In the afternoon, and fired into", facts: { came: "some", hour: "afternoon", gun: "yes" } }, { words: "With some sound men, and M. de Kergoat left ashore", facts: { came: "some", leader: "ashore" } }, { words: "With the hurt alone, and M. de Kergoat left ashore", facts: { came: "hurt", leader: "ashore" } },
  ],
  counts: { lay: { from: 0, most: 1 }, asked: { from: 0, most: 1 } },
  first: "roads",
  moments: {
    roads: {
      shows: "deck-evening",
      lines: [
        { words: "The {ship} lets go her anchor under the castle at Gorey at nine in the morning of the 29th, with the sun upon the whole height of the wall, and people come out along the top of it to look at her.", when: both(EARLY, SOMEBODY), shows: ["gorey-landing"] },
        { words: "The {ship} lets go her anchor under the castle at Gorey at nine in the morning of the 29th, with the sun upon the whole height of the wall, and people come out along the top of it to look at her.", when: both(EARLY, NOBODY), shows: ["council-sails"] },
        { words: "It is late in the afternoon of the 29th before the {ship} lets go her anchor under the castle at Gorey, for she had to wait among the sands until the tide would let her out of them, and the whole of that shore has had a look at her by daylight.", when: SEEN, shows: ["deck-evening"] },
        { words: "It is late in the afternoon of the 29th before the {ship} lets go her anchor under the castle at Gorey, for she had to wait among the sands until the morning's tide would let her out of them, though it was still dark when she crossed the bar.", when: both(LATE, { fact: "seen", is: "no" }), shows: ["deck-evening"] },
        { words: "None of your people has been to bed. The castle sends off three boats as soon as {ashby} has hailed it, and a great many people have come down to the pier with blankets, though nobody can have told them why.", when: SOMEBODY },
        { words: "Mr Rennie sees each of them over the side in a chair, with the doctor who came off that beach standing by him, and one of the three sisters in each of the castle's boats to receive them; and it is four hours before the last of the {hurt} is on shore.", when: SOUND },
        { words: "Mr Rennie sees each of them over the side in a chair, and will not be hurried, and he goes in with the last of the {hurt} himself, to show the surgeon at the castle what he has done.", when: came("hurt") },
        { words: "Captain d'Auvergne has come down to them himself, with his hat under his arm, and he stops a hurdle as it goes by to hear what the man upon it has to say.", when: both(EARLY, SOUND, LED), shows: ["gorey-captain"] },
        { words: "M. de Kergoat's people carried them out of the surf, and now they carry them up the pier. When that is done they are given soup, and sit down with it along the castle wall, and most of them are asleep before they have finished it.", when: both(SOUND, LED) },
        { words: "The men who carried them out of the surf now carry them up the pier. When that is done they are given soup, and sit down with it along the castle wall, and most of them are asleep before they have finished it.", when: both(SOUND, LEFT) },
        { words: "There are three carts upon the pier with straw in them, and a number of people with blankets, who have been there since midnight. {ashby} hails them that there is nobody to come, and has to do it twice before they will go home.", when: both(NOBODY, EARLY) },
        { words: "There are three carts upon the pier with straw in them, and a number of people with blankets, who have been there since last night. {ashby} hails them that there is nobody to come, and has to do it twice before they will go home.", when: both(NOBODY, LATE) },
      ],
      says: [{ act: "goes", words: "(Go up to the castle.)", told: "You have yourself pulled on shore, and go up the steps to the castle in the coat that you have had on since yesterday morning." }],
      next: [{ to: "castle" }],
    },
    castle: {
      shows: "castle-room",
      lines: [
        { words: "The corporal of invalids lets you in without asking for your name. Captain d'Auvergne has been down to the pier himself, and has straw upon his sleeve, and he gives you the chair by the fire and will not sit down until you have.", when: SOMEBODY },
        { words: "The corporal of invalids lets you in without asking for your name. Captain d'Auvergne gets up, and looks behind you at the stair, and when he has seen that it is empty he shuts the door himself.", when: NOBODY },
        { words: `"My four friends are on shore in France, and you put them there," he says, "and that was the first half of it. I am obliged to you, Captain {captain}."`, shows: "plain" },
        { words: `"I told you that there were a hundred and twenty men in that wood, and that they could march. So there were, when the letter was written. The Republicans found them since; and when it was known along the coast that a ship would come, every other band sent down its hurt to go in her. You could not have been told of it, for I was not told of it myself."`, when: SOMEBODY, shows: "weighing" },
        { words: `"You have brought me {all}. Kergoat says that there is nobody left upon that beach, and that he walked along it by himself before he got into the last boat, and called. I did not think that it could be done in one tide. There are people in this island tonight who will be told that they have a son in the hospital, and it is you whom they have to thank."`, when: came("all"), shows: "pleased" },
        { words: `"You have brought me {all}, and there was not one of the hurt left behind. There are {left} in that wood yet, who stood back for the others. I know what that tide is, and I don't reproach you with one of them. Kergoat does not either, and he knows their names."`, when: both(came("some"), LED), shows: "pleased" },
        { words: `"You have brought me {all}, and there was not one of the hurt left behind. There are {left} in that wood yet, who stood back for the others. I know what that tide is, and I don't reproach you with one of them."`, when: both(came("some"), LEFT), shows: "pleased" },
        { words: `"You have brought me {all}, and there is not one of them who could have walked to the boat. They tell me that the sound men would not get in while there was a hurt man left upon the sand, and that you might have ordered it until daylight. There are {left} in that wood yet. I am more obliged to you for these than I can well say, and I shall not ask you about the others."`, when: came("hurt"), shows: "plain" },
        { words: `"There were men upon that beach," he says, "and I had hoped to give them their breakfast. You'll have had your reasons, and I shall not ask you for them tonight. They are to be written down for nobody."`, when: both(NOBODY, { not: REFUSED }), shows: "cool" },
        { words: `"There were men upon that beach," he says, "and I had hoped to give them their breakfast." You tell him how M. de Kergoat came aboard, with the first of them waiting in the boats, and what you said to him, and what he answered; and he hears you to the end with his eyes upon the fire.`, when: both(NOBODY, REFUSED), shows: "cool" },
        { words: `"I had promised you sound men, and it was not your doing that they were hurt," he says. "But Kergoat could have given you no other answer. He has known most of them since they were boys."`, when: both(NOBODY, REFUSED), shows: "cool" },
        { words: `"I have sent captains to that coast before now who brought me nobody," he says. "They told me that the surf was too heavy for them, or the French too near, and I thanked them for trying, and gave them their dinner. You had your boats in the water, and the tide to do it in, and the first of those men were lying alongside of you. Neither the sea nor the French kept them from me. You had them taken back to that beach, because they were not the men whom you had come for, and the Republicans are hunting for them there now."`, when: both(NOBODY, REFUSED), shows: "cool" },
        { words: `"I think worse of you for that than if you had never got in to them at all, Captain {captain}, and I had rather tell you so than be civil to you about it," he says. "None of it is to be written down for anybody, and I shall not speak of it to you again."`, when: both(NOBODY, REFUSED), shows: "cool" },
        { words: `He looks out of the window at the {ship}. "They brought a gun down to you, I hear, and you were there yet for it to be fired at," he says. "I am sorry for your people; and I am sorry that the French will have it to tell, for they will tell it very well."`, when: SHELLED, shows: "cool" },
        // Left in France (the user, 2027-01-01: "Scenes without him"). He is asked for once, and nobody is blamed for it: what it cost was reckoned with the men who were left.
        { words: `He waits, and looks at the door, and then at you. "Where is Kergoat?" he says.`, when: LEFT, shows: "plain" },
      ],
      says: [{ act: "week", words: "And the week, sir?", when: LED }, { act: "went", words: "He went back for the rest of them, sir, and I sailed before he was off.", when: LEFT }, { act: "sailed", words: "I left him upon the beach, sir.", when: LEFT }],
      next: [{ to: "kergoat", when: LEFT }, { to: "week" }],
    },
    kergoat: {
      shows: "plain",
      lines: [
        { words: "He had set out three glasses upon the table. He puts one of them back into the cupboard himself, and fills the other two." },
        { words: `"I have known him since '94," he says, "and I never saw him sit down to his own dinner until the last of his people had had theirs. It may be some weeks before I hear of him."`, shows: "weighing" },
      ],
      says: [{ act: "week", words: "And the week, sir?" }],
      next: [{ to: "week" }],
    },
    week: {
      shows: "chart",
      lines: [
        { words: `"Of Kergoat's people {sound} can march, and he asks me already when they are to go back," he says. "I put them at your disposal till the 6th, with him to command them. They know every lane upon that coast, and when a sentry calls out to them they can answer him."`, when: both(SOUND, LED) },
        { words: `"Of the men that you brought me {sound} can march, and they have sent to ask me already when they are to go back," he says. "I put them at your disposal till the 6th. They know every lane upon that coast, and when a sentry calls out to them they can answer him; but they have nobody now to command them, and must take their orders from your own officers. Their doctor asks to go with them. He has no English, and you will have to hear him in French."`, when: both(SOUND, LEFT) },
        { words: `"I have nobody to give you for the raids," he says. "You must make them with your own seamen, and with Sir Edmund's marines, whom he will want back."`, when: both(OURS, MARINES) },
        { words: `"I have nobody to give you for the raids," he says. "You must make them with your own seamen."`, when: both(OURS, { not: MARINES }) },
        { words: `"You were seen there by daylight, and by tonight there will be a double guard on every battery from Bréhat to Saint-Cast. That can't be helped now. You must choose your place with the more care."`, when: SEEN },
        { words: `He puts his finger upon the road from Erquy to Lamballe. "My friends have a week's business over there, and there are soldiers on that road. If there is a noise made at Bréhat, or at Saint-Quay, the soldiers are marched off to it, and my friends may go where they please; and if there is none they must lie in a barn. You fetch them off on the night of the 6th. When do you sail?"` },
      ],
      says: [{ act: "sails", words: "Before it is light, sir. Time and tide wait for no man, and I have only the six days." }, { act: "lies", words: "I shall lie here until the 6th, sir, and go over for the four of them then." }],
      next: [{ to: "sure", when: { count: "asked", least: 1 } }, { to: "weighed" }],
    },
    sure: {
      shows: "cool",
      lines: [{ words: `"Sir Edmund lent me a sloop to keep that coast awake for a week, and he will ask me what she did with it," says Captain d'Auvergne. "Your own people will be asked the same thing, in every tavern in Gorey. I should like you to think about it for as long as it takes me to mend this pen."` }],
      says: [{ act: "sails", words: "You are right, sir. We shall be gone before it is light." }, { act: "holds", words: "I have thought about it, sir. She lies here." }],
      next: [{ to: "lay", when: { count: "lay", least: 1 } }, { to: "weighed" }],
    },
    weighed: {
      shows: "deck-evening",
      lines: [
        { words: "M. de Kergoat brings his men off at midnight in the castle's boats, and they lie down where the hurt were, and are no trouble to anybody.", when: both(SOUND, LED) },
        { words: "The Bretons come off at midnight in the castle's boats, and the doctor comes up the side after the last of them with his leather case. They stand about the deck for some time, as though somebody were still to come, until he tells them to lie down.", when: both(SOUND, LEFT) },
        { words: "It is still quite dark when the {ship} weighs, with half of her water in, and none of the cabbages for which the purser had bargained. Some of M. de Kergoat's people have got up without being told and gone to the capstan bars among your own, and {ashby} has set the youngest of the midshipmen over the whole of them. Your people have had one night in their hammocks. {ashby} has not had so much as that, and neither have you; and there are six days before she is to be off that beach again, and nobody aboard has been told yet where she is going.", when: both(SOUND, LED), shows: ["gorey-weighing"] },
        { words: "It is still quite dark when the {ship} weighs, with half of her water in, and none of the cabbages for which the purser had bargained. Some of the Bretons have got up without being told and gone to the capstan bars among your own people, and {ashby} has set the youngest of the midshipmen over the whole of them. Your people have had one night in their hammocks. {ashby} has not had so much as that, and neither have you; and there are six days before she is to be off that beach again, and nobody aboard has been told yet where she is going.", when: both(SOUND, LEFT), shows: ["gorey-weighing"] },
        { words: "It is still quite dark when the {ship} weighs, with half of her water in, and none of the cabbages for which the purser had bargained. The people have had one night in their hammocks. {ashby} has not had so much as that, and neither have you; and there are six days before she is to be off that beach again, and nobody aboard has been told yet where she is going.", when: OURS },
      ],
    },
    lay: {
      shows: "castle-window",
      lines: [
        { words: "So the {ship} lies at Gorey. Her people black the yards and paint the boats, and by Friday they have nothing left to do but look at the coast of France, which can be seen from the deck on any clear morning, and reckon up between them what vessels there may be in the harbours of it, and what each man's share would come to. {ashby} asks you once whether there are any orders, and does not ask again." },
        { words: `On the Saturday two of the people are on a stage under your stern windows with a pot of paint between them. "He's not sick," says one. "The loblolly boy would have told us." They paint for some time. "No," says the other. "He's shy."` },
        { words: "Captain d'Auvergne has the masters of the oyster boats to dine with him on the Sunday, and does not send for you. The gunroom, which by custom has its captain to dinner on a Sunday, does not send either." },
        { words: "On the 6th of December, before it is light, she weighs at last and goes over for the four." },
      ],
    },
  },
  acts: {
    goes: { with: "first-lieutenant", answers: [{ words: "{ashby} asks whether the people may have their hammocks down, whatever the hour is, and you tell him that they may." }] },
    week: { answers: [{ words: "He is some time in answering. Then he goes over to the table, where the chart is, and you get up and follow him to it.", when: REFUSED, shows: "chart" }, { words: "He gets up, and brings the chart over to the fire, so that you need not leave it.", shows: "chart" }] },
    went: { answers: [{ words: `"Yes," he says. "He would go back."` }] },
    sailed: { answers: [{ words: `He looks into the fire for a little. "With the rest of his people," he says. "I do not think that he would have come off before them."` }] },
    sails: { answers: [{ words: `"Then I won't keep you from your ship," he says, and rings for the corporal to take you down.`, when: REFUSED, shows: "cool" }, { words: `He gives you his hand. "Then go to bed, if they will let you," he says. "You look as if you had not seen one since Sunday."`, shows: "plain" }], effects: [{ effect: { service: { jersey: "sailed" } } }] },
    lies: { answers: [{ words: `He looks at you for some time. "It is in your power," he says. "You are in one of the King's ports, and I can't order you out of it."`, shows: "weighing" }], changes: [{ count: "asked", by: 1 }] },
    holds: { answers: [{ words: `"Very well," he says, and begins to write, and he does not look up from it again while you are in the room.`, shows: "cool" }], changes: [{ count: "lay", by: 1 }], effects: [{ effect: { service: { jersey: "lay" } } }] },
  },
  goals: [], ends: [{ id: "lay", when: { count: "lay", least: 1 }, lines: [] }, { id: "sailed", lines: [] }], after: [],
};
