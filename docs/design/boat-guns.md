# The boats' guns

Ticket T292. The user, 2026-12-30: "yes, you can build the 12 pdr carronade at the bow of the launch and two swivel guns on the launch and the cutter. That can "clear the beach" to make raids safer on retreat."
It is taken to mean two swivels in each of those boats. The research is `docs/references/boat-guns.md`.

## What they are

The figures are in `src/ship/boat-guns.ts`, and everything below reads them there.

- **The launch's carronade.** A 12-pounder, hers by the order of August 1795. It is kept in the ship, and shipped in her bow at the captain's word. Its room is eight seats (`GUN_SEATS`, ESTIMATE from its weight, about half a ton with the slide and the ammunition, and
  the length of the slide). It fires grape to 180 m, a round in 90 seconds, and has twenty rounds. Ten minutes to ship it.
- **The swivels.** Two half-pounders in the launch and two in the cutter, whenever they are on a raid. The number to a boat is an ESTIMATE: the sources say only that some boats had swivels. They fire musket balls to 90 m.
- **Who serves them.** A swivel wants a man, and another to load for him. The men who stay with the boats do it, four in the launch and four in the cutter, so the swivels cost no seat. The carronade wants four, which are the launch's own keepers; her swivels are then not fired.

## What they do

They fire on soldiers who are up with a party at the beach, and at no other time: not for the taking of the battery, and not for people cut off inland.

- **The soldiers' fire that is left** (`fireLeft`; all four figures ESTIMATES). The carronade takes away half of it by day and three tenths by night. The two swivels of a boat take away 8 in a hundred by day and 4 by night. By night they fire at flashes and voices.
- **The range** is from the boat to the soldiers, who are at the head of the beach, or on the sand 80 m behind the party when the tide is out. So with the boats a long way out they do nothing.
- **When a boat has fired** every battery that was not alarmed is, and the officer of the watch tells the captain whose guns they were, once.

## The raid at Erquy

- **The council** has one thing more, the last: "The launch's carronade: left in the ship", or "in her bow, in the room of eight men". The party is made up again to the room there is. With royalists it is ten of ours and thirty-nine of them, where it was forty-seven; without them, thirty-seven where there were forty-two.
- **The first lieutenant speaks of it once,** when the plan is first laid before the captain: what it is, what it could do, and what room it takes. He does not say which he would choose. An officer finds no flaw in either.
- **The boats do not leave the side till it is in her.** So a captain who chooses it at the last minute waits ten.
- **The order** `put the carronade in the launch` (intent `boat-gun`) ships it at any other time, and its opposite takes it out: `src/orders/boat-guns.ts`, `src/cli/boat-gun-deck.ts`.
- **In the pool** the launch goes for the soldiers without it. If the captain has shipped it there, she brings eight fewer each time (`carriesOff` in `ferry.ts`), and nobody talks about it.

## The week's raids

`src/exercise/storming.ts` and `storming-words.ts`: a moment of the settling scene between the hour and the men who stay with the boats, and `RaidPlan.gun`. A plan with no word of it is one in which it stays in the ship, so an older save reads as it did.

- **What followers cost** is cut by the same `fireLeft`, by day and by night as at Erquy: the carronade and the cutter's swivels, or both boats' swivels. Where only two boat-keepers are left there are men for one boat's swivels. With the carronade four must stay, so the captain who takes everybody up gains two fewer at the wall.
- **The room** is 49, for 57 with the royalists or 50 without. It is the royalists who stay behind, since ours carry the powder. A party that is smaller by an eighth has an eighth fewer hit in the assault, and no more than that.
- **The weight** (ESTIMATES): a launch that must be shoved down a drying beach, or kept shoved after the ebb, or held at a ledge in a swell, is a little slower to get off.
- **Left to chance entirely,** the first lieutenant leaves it in the ship (`hisRaid`): it is the captain's to choose.
- **A raid in which the boats fired is never a quiet one** for the coast.

## Measured, 2026-12-30

`npx tsx scripts/raid-royalists.ts --gun ship,bow` (400 raids of each kind) and `npx tsx scripts/boat-guns.ts` (1,600). Nothing was tuned after the first run. "Before" is the game with no boats' guns at all.

At Erquy, to destroy the guns, an ordinary coast, a full party with forty-seven royalists. The killed and the wounded in a raid: before; with the swivels alone; with the carronade.

- The strand by day: 4.5 and 11.9; 4.2 and 11.1; 3.4 and 8.7.
- The cove by day: 3.1 and 8.3; 2.8 and 7.5; 2.0 and 5.4.
- The strand by night: 3.8 and 10.3; 3.7 and 9.9; 3.1 and 8.1.
- The cove by night: 2.9 and 7.6; 2.7 and 7.2; 2.1 and 5.6.
- **The guns** are dealt with about as often: 94 raids in a hundred and then 93 at the cove by day, 89 and 87 at the strand. By night at the cove they are destroyed in 48 of a hundred either way.
- **Taken** at the strand: 0.1 a raid without the carronade and 0.4 with it by day, none and 0.2 by night. The smaller party is now and then cut off, where the larger was not.
- **On a coast that was warned** the eight men are missed. At the strand by day the guns are spiked in 23 raids of a hundred without it and 14 with it; at the cove by day in 78 and 73; at the cove by night in 83 and 79.
- **With none but our own,** the losses fall by between nine and seventeen in a hundred, and the guns are dealt with exactly as often.
- **The boats steered** and not timed, sixteen raids of each kind, agree: at the cove by night 3.2 and 7.9 without it, 2.3 and 6.5 with it.

In the week, all four batteries, a quiet coast, ten men left with the boats:

- With forty-seven royalists: destroyed in 70 raids of a hundred without it and 64 with it; beaten off in 9 and 13. Killed and wounded: 3.9 and 12.2 before, 3.8 and 11.9 with the swivels, 3.3 and 10.4 with the carronade. Where they were followed to the boats, 20.6 men are lost without it and 15.4 with it.
- With none but our own: destroyed in 38 either way; 0.37 and 2.94 before, 0.37 and 2.93 with the swivels, 0.35 and 2.80 with it.
- On a roused coast, with the royalists: destroyed in 46 and 41; killed and wounded 6.4 and 20.3, and 5.6 and 17.4.

Whole weeks, by the officers' own plans, are as they were but for the swivels: with 120 aboard 1.33 batteries destroyed, and 25.0 killed, missing or wounded royalists where there were 25.2.

## Seen and heard

- `tools/deck/src/boat-guns3d.ts` draws the carronade on its slide in the launch's bow from when it is shipped, and the swivels at the rails of the boat that is on a raid. Both views of the deck have them.
- `PovFrame.boatGuns` carries each round to the page, which shows its smoke, and its flash by night, and sounds the ship's gun more quietly. There is no sound recorded for a small gun.
- **What is not seen.** In the played raid one vessel stands for all the boats that go, and it is the cutter. So the carronade is seen in the launch while she lies alongside or is at work in the pool, and on the way in to a raid only its smoke is. To show it there the launch must be a vessel of her own in the raid, as she is in the pool: `raid-ashore.ts` would move two or three boats where it moves one.
- No picture of the week's raid shows it yet: "at the next painting" (the ticket).
