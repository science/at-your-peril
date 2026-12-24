# The narrator's lines, rewritten

Status: **in the game since 2026-12-24.** The user had gone through the paper on the 23rd, and it was left a paper: the old lines were still in the scenes a day later, and the user met them there. `test/exercise/narrator.test.ts` now
reads this paper and the style guide, and fails if a line that either refuses stands in a scene. What went in otherwise than as written below:

- The clerk waits in the gunroom, not "in the coach": a brig-sloop has no coach.
- Mr Ashby "has asked for this hour with you, which he never did before", not "which in two years aboard he never did with any captain": nothing in the game says how long he has been aboard. He gets up and spills nothing, for his glass is told of later as full.
- On an easy day the steward poured the madeira when he had seen to the stove, there being few wounded.
- After the words that the clerk would not write at first: *He writes it out very fair, and sands it, and says no more about it.* The letter may be finished by then, with no next matter to go on to.
- Lines found since, with the same fault, in the inn, the admiral's cabin and what the sloop hears of the letter, are mended in the code and not listed here.

The user chose the voice on 2026-12-23, and asked that the opening say why the letter matters. The rules, with what was
counted and the examples, are in `docs/references/narrator-style-guide.md`. The lines are from `evening.ts`, `letter-words.ts` and `talk-words.ts`. No sentence was sent to Jev.

## The opening in the cabin

**A costly day**

- *Now:* They have carried the last of them below. You go down to your own cabin, because there is nothing left on deck that needs you, and a letter that does.
- *New:* By seven the last of the wounded has been got below, and as Mr Ashby will not hear of being relieved, you leave him the deck and go down to your cabin, where the steward has lit the candle and cleared the table.

  The letter to Sir Edmund must be written tonight. He will know little of this day but what you tell him, and by it he will judge what you did and whom he has to thank. If he thinks well of it, it will go on to the Admiralty and be
  printed in the *Gazette*, where every officer in the service will look to see who is named.

**An easier day**

- *Now:* The fog has come down and the watch is set. You go below, and for the first time today nobody follows you.
- *New:* The fog has come down again, and as there is nothing more to be done tonight you set the watch, give Mr Ashby his course, and go below to your cabin, where the steward has the stove alight and the table cleared. *(Then the same second paragraph.)*

**When the clerk has laid out the paper**

- *Now:* Mr Kitto, your clerk, has laid out paper and ink, and gone away to be sent for. Sir Edmund will want it by the first boat.
- *New:* Mr Kitto, your clerk, has laid out paper and ink, and waits in the coach until he is wanted. The letter goes by the first boat that can be sent in with it.

## The rest of the evening

- *It is written. Read it over once before Mr Kitto copies it fair.* → Keep.
- *Mr Kitto brings it back in a hand that makes it look like somebody else's letter. The rest of it is for you to do.*
  → In half an hour Mr Kitto brings back the fair copy, and you must sign it and seal it before the boat goes, for Sir Edmund will hold you to every word of it.
- *Folded as letters to admirals are folded, with twice the care of any other.* → You fold it in three, and turn in the ends.
- *The stick held to the candle, and let run.* → You hold the stick to the candle, and let the wax run on the fold.
- *The seal came with the commission, and is no older. It has done nothing till now but shut up requests for cordage.* (an easy day)
  → You had the seal cut at Plymouth in the week you were given the sloop, and have used it since to ask the dockyard for cordage.
- *The seal came with the commission [...] This is the first use you have made of it for anything that mattered.* → You had the seal cut at Plymouth in the week you were given the sloop.
- *Three weeks at Plymouth. The carpenter has put new deal where the shot came in, and nobody has painted it. Sir Edmund answers his letters in the order that they come, and today the boat brings yours.*
  → The sloop has lain three weeks at Plymouth, and the carpenter has made good the bulkhead in new deal, which is still to be painted. Sir Edmund takes his letters in the order they come, and you have been on deck for every boat since the first Monday.
  This morning's has brought his reply. You have carried it below and shut the door, and have read the outside of it three times over. He has your name right, and the sloop's, but the outside of a letter does not say whether a man is made or ruined, and you sit idling with your knife and let the wax alone a minute longer, while it may still be either. *(On an easy day, leave out the carpenter: "The sloop has lain three weeks at Plymouth.")*
- *You put it away with your papers.* → Keep.

## The things in the cabin

- **The list:** *He writes a fine clear hand, and has added it up twice.* → Mr Rennie's list, in a fine clear hand. Fourteen killed, twenty-three wounded.
- **A round shot:** Keep.
- **The shot hole:** *The ball came through the bread-room and out over your table. You were on deck. It is the only window you have ever had down here.* → The *Vigilante* did that. The ball came in through the bread-room and passed over your table at
  about the height of a man's head as he sits writing.
- **An ensign, a sword, the stove, your watch:** Keep.
- **A glass of madeira:** *The steward poured it, set it down where you would see it, and went away.* → Your steward poured it before he went forward to help the surgeon.
- **Your hat:** *It was the best until this morning.* → Keep on a costly day. On an easy one, *The best is in its box, where it was perfectly safe all day.* → Your second-best hat. The best is in its box.
- **Your glass:** *You found the convoy with it at daybreak, and thought it a great piece of luck.* → You first made out the convoy with it, at daybreak.
- **The log:** *and there is not a blot in it.* → The deck log, in Mr Ashby's writing from daybreak to dusk. The letter must agree with it.

## The clerk

Mr Kitto is good, and mostly wants leaving alone.

- *He writes it. He writes it very fair, and sands it, and does not ask whether there is anything more.* → He writes it out very fair, and sands it, and goes on to the next.
- *Mr Kitto's pen stops, and goes on. He has decided that he misheard you.* → Mr Kitto's pen stops, and after a moment goes on.
- *Mr Kitto has it all. He opens and shuts his fingers under the edge of the table, where he thinks you cannot see.* → Mr Kitto has it all, and rubs the cramp out of his fingers when he thinks you are not looking.

## The inn

These serve the talk that is built, and most of them the new one. Where it says what hangs on the talk, the words are for the new one, and the coordinating session's to settle.

- **The room.** *The Hamoaze is laid out under it like a chart: the ships in ordinary, the sheer hulk, and, larger than seems necessary, the Ramillies [...]. The Pelican lies off by the sheer hulk, with her topmasts down, looking like something the flagship has dropped.*
  → The Fountain keeps its upstairs room for captains, on account of the window, which has the whole of the Hamoaze in it. The *Ramillies*, seventy-four, lies nearest, with Sir George Lydford's flag at the mizzen, and beyond her, by the sheer hulk, is
  the *Pelican* with her topmasts down.
- **Mr Ashby.** *Mr Ashby is there before you [...]. It is a little while before you see that he is looking at all of it except the flagship.*
  → Mr Ashby has come before his time, in his best coat, and has taken the chair by the window. He has asked for this hour with you, which in two years aboard he never did with any captain, and he gets up so quickly when you come in that he spills his wine.
- *You wait for the rest of it. There is generally a rest of it. Mr Ashby seems to be counting the ships.* → You wait for the rest of it, but Mr Ashby only looks out at the ships.
- *It is Thursday. He has gone on not looking at the flagship, and by now it is a thing one can hear.* → It is Thursday, and the post goes at noon on Saturday.
- *A gun goes in the dockyard for no reason that anyone explains.* → A gun is fired in the dockyard, and the gulls go up off the roofs.
- *The flagship's bell strikes, and every ship in the Hamoaze agrees with her, one after another, in order of seniority.* → Keep. It is a fact followed too far.
- *The girl comes in to trim the candle, looks at the two of you, and goes out again on her toes, as if somebody were ill.* → Keep. She is a person.
- *The tide has turned. Mr Ashby looks out at it, as another man would look at a clock.* → The tide has turned, and the ships are beginning to swing to it.

## The things at the inn

- **His gloves:** *He does not wear gloves aboard. They are for you, or for the Fountain.* → New gloves, laid one on the other. He does not wear them aboard.
- **Your glass:** *It has been to India and back for its health, and you have been to the Soundings for yours.* → The Fountain's madeira, which the landlord says has been twice to India, and charges for accordingly.
- **The bottle:** *the landlord blames the French for the difference.* → Keep.
- **The settle:** *made by somebody who did not hold with sitting.* → An oak settle, very upright, where captains wait for news of their ships.
- **A spyglass:** *Through it the Pelican looks a good deal nearer, and no better.* → The landlord's, for the use of captains. You can make out the men at work about the *Pelican*'s foremast.
- **The *Ramillies*:** *She keeps a band, and can be heard to keep it.* → The *Ramillies*, seventy-four, with Sir George Lydford's flag.
- **The *Ramillies*, he having gone to her:** *She will not notice the weight.* → They are to send a boat for his sea-chest on Monday.
- **The *Pelican*, after dark:** *She looks smaller from here, and you find you have been looking at nothing else.* → The *Pelican*, with one lamp at the gangway. Mr Lisle has the watch.
- **The *Pelican*, by day:** *has promised them for Tuesday without saying which.* → Keep.
- **The window, the flagship sailing:** *She was always going to look well doing it.* → The *Ramillies* has her topsails loosed, and is heaving short.
- **The window, after dark:** *which is regulations. The Ramillies has lost count.* → It is going dark, and the ships have hung out their lamps.

## The ends of the later talk

- *He has the look of a man who has bought something much too dear, and is delighted.* → Keep. It is an opinion given outright.
- *He is perfectly civil. He is as civil as a closed door.* → He is perfectly civil, and it is plain that he will say no more.
- *He seems to be listening to find out whether it is true.* → Keep.

## Left alone on purpose

Everything between quotation marks; the letter; Sir Edmund; the *Gazette*; what Mr Ashby does with his glass, his gloves and his hands; his mother and sisters; and what the ship hears of the letter afterwards.

Not read here: the narration of the Jersey service and the other scenes, which want the same reading.
