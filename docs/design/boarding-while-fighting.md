# Boarding a Ship That Still Fights: the Plan

**Status (2026-12-31): B1 to B8 are built, and the first parts of B9,** as prototypes by name or behind an option; what came out of each is under its "as built". The measure of B8 answers whether soldiers make boarding the better way: quicker, and not cheaper. The user asked for it that night: "it's
inevitably needed ... even if we don't use it in the larger mission 3 context" (`decisions.md`).
The history is `docs/references/boarding-cases.md`, 86 cases counted, and `boarding-in-action.md`.
Mission 3's first step (`mission-3-plan.md`, "By boarding") is one use of it.

## For the user: what it will be like

### You board her

**Half past eight in the morning. You have been fighting a French brig of your own size for
twenty-five minutes.** Your guns are the quicker. But there is a sail to the south, and you have not the time to win slowly.

- **"Mr Ashby, I mean to board her."** The first lieutenant says what he thinks, once. "Her people are at their guns
  yet, sir, and there are a good many on her forecastle. I'd give her grape for ten minutes first." He is telling you
  the thing that matters most: *a crew that still stands will throw the first rush back.* You may take his advice or not.
- **You give her grape,** and tell the marines to fire at her quarterdeck. After some minutes the midshipman says: "There's no
  officer by her wheel, sir. Her after guns have stopped."
- **You choose where.** "Run her aboard on the larboard quarter." The master wants the wind to do it with, and a
  knot or two of way and no more. You call the boarders. *Four of your guns fall silent, because those are the men.* You tell them to
  lie down behind the bulwark. If you forget, her grape finds them standing.
- **She sees it too.** Her captain puts his helm over. If she can still steer you may go past her and be raked. Or your own bowsprit goes
  into *her* rigging, before her mainmast, and then it is you who are held, and she fires along your deck.
- **She strikes, bow into her quarter.** Everybody staggers. Your jib-boom goes. The ships grind and begin to swing apart. "Grapnels!" Two
  hold and one drags. The boatswain is out on the bowsprit with a hawser, passing a lashing, and they are shooting at him.
- **"Boarders away!"** Who leads? Send the lieutenant, and you keep the ship. Go yourself, and more men will follow, and you will not know
  what your ship is doing. The first dozen cross by the bowsprit in a minute. A man falls between.
- **Then you mostly hear it.** From your quarterdeck you see her taffrail, smoke and backs. There is a cheer. A boy comes back: "We have her quarterdeck, sir! They're
  thick in the waist and Mr Lisle can't get forward." You have twenty men yet. Send them after him? Send them by *her forecastle*, to take her from
  both ends? Turn a gun inward along her waist, if you dare, with your own people there?
- **The lashing parts.** Forty of yours are over there. You can haul her in again, or call them back and lose some, or leave them to it.
- **It is over in ten minutes,** one way or the other. They throw down their arms, or go below, or somebody hauls the flag down. Or the lieutenant comes back over the bowsprit with half
  the men he took, and she is still fighting, and four of your guns have nobody to serve them.

### She boards you

- **You are asked to notice it.** Men go forward in her, and lie down. Her fire slackens. Her head comes round at your quarter. The
  first lieutenant may say so: "She means to board, sir."
- **You have two or three minutes.** Bear up, and she may go past. Load with grape and hold it. "Repel boarders": pikes to the side, the marines
  behind them. The guns those men left are silent now.
- **The best answer is the one the *Curieux* found.** Turn so that *her* bowsprit comes in over your waist, lash it there yourself, and fire along her deck.
- **When she is alongside** you say where men go. The quarterdeck is where they come, and you are standing on it. If the first rush breaks, there is a moment when *she* is the
  one with no stomach for it. "Boarders away" then has won ships.
- **If it goes badly,** they have your quarterdeck and you have the forecastle. You can hold on, hit back, or strike.

**What makes it a game** and not a throw of the dice: when to stop shooting and go; where; how many guns to silence for
it; who leads; when to send the second party; and when to give it up. What makes it honest is that the first rush, sent too soon, mostly fails, as it did.

## What is there, and what is missing

**There, and to be used:**

- **Two ships that sail, shoot and are hurt**, with men killed at their places on deck (`rulings.ts`, `shot.ts`). Grape is already followed along a deck. Whether it is right with the muzzle
  touching her side has not been checked.
- **The company in groups with nerve,** that flag and break and go below (`company.ts`, `nerve.ts`). It has shocks for "boarded" and
  for "ordered to board", and a crew that will not stir. Officers, a cheer, a guard on the hatches (`remedies.ts`).
- **Taking men from their stations with the guns silenced as the price** (`parties.ts`). It is exactly the cost wanted.
- **The captain struck down,** and the first lieutenant fighting her in his place (`wounded.ts`). The user has settled that he is never killed.
- **Pulls between ships.** A tow is a damped spring between two hulls that parts when overstrained (`tow.ts`, `pulls.ts`). A lashing is a short one.
- **A French captain who strikes for reasons** (`strike.ts`), and coded captains who choose plans (`captain.ts`, `captain-rules.ts`).
- **"Repel boarders", "lay her aboard", "boarders away", "grapple", "cast off"** in the parser.

**Missing, or false today:**

- **It is refused.** `BOARD_ARMED` in `src/orders/compile.ts`: "She's fighting yet, and the boarders' work is for another day: make her strike first."
- **Ships are not solid.** Contact (`contact.ts`, `separate` in `world.ts`) is tested only between our ship and others, never between two others. A lighter vessel is
  pushed aside. **A heavier one we sail through.** Nobody loses way or is turned or hurt by it, and there is no bowsprit in it.
- **Grapnels** (`grapnels.ts`) are the hoy's: side by side, under a knot, then pinned rigidly. "Boarders away" takes her after sixty seconds with nobody resisting.
- **Being boarded** is a clock. A Frenchman within a cable of a beaten sloop for a minute has her (`press.ts`); "repel boarders" makes the minute two or three (`repel.ts`).
- **No boarders in the quarter bill.** Its comment leaves them for "a later step".
- **No musketry between ships,** from deck or tops, and no swivels or grenades. Swivels exist only in boats, against soldiers.
- **No captain wants it or fears it.** Boarding is out of scope in `the-opposing-captain.md`.
- **Storming a battery** (`storming.ts`) settles a whole raid by dice drawn beforehand and one table. It is not a model for this, by the user's direction that the fight should move.

## The design

Everything stands behind one option, `--boarding`, off by default and kept in the game's header. It turns on `--nerve` with it. With it off nothing in the game changes, and the golden hashes prove that.

### 1. The fight on deck

This is the heart, and it needs no ships' physics, so it comes first. One module, `src/orders/deck-fight.ts`, that knows two decks, the ways between them, and parties of men.

- **Places.** Each ship has a forecastle, a waist with two gangways, and a quarterdeck, in a line, with the tops above and the lower deck below. A brig's deck is flush, and the places are parts of it.
- **Parties.** So many men, from known groups. What they carry: cutlass and pistol, pike, musket and bayonet. Their nerve, which is their group's own. Who leads them. What they are told: go for a place, hold, fall back, come home.
- **The front.** Only so many can fight at once: about as many as stand abreast in that place, by its width less its guns. The rest press behind, or fire. So forty men against a hundred on one gangway is not forty against a hundred.
- **What happens each few seconds.** Men in the front are struck down at a rate that depends on arms, on whether a bulwark is between, and on skill. Musketry strikes from behind and above. Loss, noise and shock wear nerve. When a party's nerve breaks it gives up the place and goes back to the next, or below. A place taken is a shock to those who lost it.
- **Nobody rolls for the ship.** She is lost when no party of hers holds a place on deck, or by her captain's own decision to strike (`strike.ts`), or when somebody gets at the colours.
- **The dice are its own,** seeded from the world's, as nerve's are. So no other chance is moved.

**The ways across.** Each is a place on our deck, a place on hers, a rate and a danger. All ESTIMATES, to be written down before anything is measured:

- **bowsprit:** one or two abreast, about ten or twelve a minute, onto her quarterdeck or waist, wherever it lies;
- **gangway to gangway,** side by side: twenty to thirty a minute at each, less as the gap widens and as she stands higher;
- **chains and ports:** about ten a minute;
- **yards:** a few topmen, never more than six.

A gap that opens and shuts with the swell slows them all, and drops men between.

**How many go.** The first party is who has been told off: the marines, and two from each gun's crew, as Smyth and Douglas have it. In the *Pelican*, of 121 at quarters, 37 are at the guns, 18 are marines and 52 trim sails. Two from each of nine crews and all the marines make 36. It halves the crews at one stroke. Sail trimmers can be the second party, while she is fast and has no sails to trim.

### 2. The ships as bodies

- **Every pair of ships** near each other is tested by their true outlines, not capsules. A blow gives both a shove and a turn, by their masses, and most of the energy is lost (the restitution of about 0.15 in `hulk-drift-and-boarding.md`). This mends the ship we sail through.
- **The bowsprit is a body of its own,** higher than the rail. It passes over a low deck, and brings up in shrouds. Where it lies says who is bridged and who is raked.
- **The blow does harm by its energy.** Two brigs of 400 tonnes meeting at one knot lose about 26 thousand joules, at two knots 106, at four knots 420. So four knots is sixteen times as bad as one. Jib-boom first, then bowsprit, bulwark, chains and shrouds, then a mast that the shrouds held. Hulls are hardly ever stove.
- **What catches.** At a touch an anchor, a yard or a bowsprit may hook. It is drawn by chance, more likely where rigging is in the way, and is a hold like the others.

### 3. Holding and parting

A **hold** is a short spring that parts, on the pattern of `tow.ts`. Several may hold at once.

- **Grapnels** hold about 30 kN each, are thrown in fifteen to thirty seconds, and six in ten hold.
- **Lashings,** of several turns of hawser, hold many times that. They take a minute or so, and men stand exposed to pass them.
- **Fouled gear** holds according to what it is.

By the energy above a single grapnel stops two brigs parting at half a knot, and not at two. That is an ESTIMATE from `hulk-drift-and-boarding.md`'s figures, and it agrees with the record, in which grapnels seldom held a ship alone.

Wind, sea and way pull at the holds because the ships go on being sailed. Backed topsails, a filled jib and the helm all matter. Either side may cut: men with axes, under fire. Parted, the men across are cut off, and fight on by what they are.

### 4. Guns, tops, marines, swivels

- **Guns fire while fast** if they have crews and bear. Muzzle to side, the ball goes in; high or low laying decides through which deck. Grape along her deck strikes whoever stands there, *ours too*.
- **Loading touching her side is slow.** In French ships with stiff rammers it is hardly possible. This is told by two French captains, and will be put in as a fact about their gear and not as a favour to us.
- **Musketry** is new, and is wanted from pistol shot in any fight. Marines and soldiers by ranks from the deck; a few men in each top. They fire at what they are told to: her officers, her guns, her boarders, whoever is cutting the lashing. Told nothing, they fire at the nearest.
- **Men lying down** behind a bulwark are mostly safe from grape and muskets, and take some seconds to rise.
- **Swivels and grenades.** Two or four swivels on the rail and in the tops, small in effect, because the record gives them little. Grenades for the French and for privateers, with their danger of fire to both. Neither at first.

### 5. What the captain does

All by orders in ordinary words, through the parser, each with an `Intent`, lexicon lines and help. Jev's paid re-record waits for the next one.

- **Before:** "stand by to board", "board her on the quarter", "boarders lie down", "marines, fire at her quarterdeck", "Mr Lisle to lead", "I shall lead them myself".
- **While it lasts:** "boarders away", "second party after him", "take her forecastle", "hold what you have", "lash her bowsprit to the mainmast", "clear her waist with grape", "how does Mr Lisle do?"
- **To end it:** "recall the boarders", "cut her clear", "keep her fast".
- **Repelling:** "repel boarders", "pikes to the larboard quarter", "hold your fire till she touches", "now, over the side after them".

**Who leads.** Mr Lisle, the second lieutenant, unless told otherwise. An officer makes more men follow and hold on. He is in front, and is likely to be hit. When he falls it is a shock to those behind him. If the captain leads, still more follow. The first lieutenant has the ship while he is away, by the machinery that serves when the captain is wounded. He may be badly hurt, and is not killed.

**What he knows.** What is on his own deck he sees. Of hers he sees what stands above the smoke and nearest him. The rest is heard: cheers, whose drum, a runner, a wrong report now and then *said as a guess*. The model's numbers are never told. The first lieutenant says beforehand what he makes of her crew, by what has been seen (`seen.ts`), and may be wrong.

### 6. The captains who choose it

**What a man of 1796 would weigh,** each from what he has seen and not from the truth. For it:

- he has clearly more men, or soldiers aboard;
- he is losing at the guns and she can still be caught;
- her fire has slackened, her officers are down, or she cannot steer;
- there is no time: friends of hers are coming up.

Against it:

- many muskets on her deck, or red coats; a crew of his own that is shaken;
- too much sea; way that he cannot take off;
- he is winning as he is; or he must get home, and needs his bowsprit.

An eager captain asks less of the first list, and a careful one more. French captains and privateers think of it sooner, by doctrine and because their crews were larger. A British captain finishes with it. **His crew may refuse him.** It becomes one plan more, `board`, among his plans, and one reflex more: *she means to board me*, answered by helm, grape and pikes. The fear also shows from a distance: a Frenchman who sees sixty muskets keeps off and uses his guns.

### 7. How it ends

- **She is carried.** The colours come down. Quarter is asked and given. Prisoners are counted, and disarmed, and put below under a guard, which is men again. Her captain's sword. The surgeon has both ships' wounded.
- **We are carried.** The day ends as `press.ts` ends it now, but having been fought.
- **Thrown back.** The survivors come home by the way they went, some do not, and those left are prisoners or dead. Our people's nerve is the worse and hers the better.
- **Parted,** with or without men across.
- **Fire,** which stops both sides, by the fire model that is there.

Each has its words from the officer who would say them, by the style guides, with the names of those who were lost or did well.

### 8. Soldiers aboard

Mission 3's sixty royalists are one more group in the company, armed with musket and bayonet, who cannot work the ship or the guns. They count by number and training, and have no bonus. Their nerve will not break, for the reason that the mission gives: they expect no quarter. *That is a strong thing in this model, and the measure must say how strong.* The same group serves for a French ship carrying troops, which is the commoner case in the record.

### 9. On the page

- **First,** the figures that are there (`crew.ts`, `figures.ts`): men mustering at the rail, lying down, crossing one after another, struggling at a front, falling, going below; both ships' decks; smoke; sounds of musketry, cheering, the shock. The god view shows the parties, the places, nerve, holds and their strain.
- **The view stays on his own quarterdeck** at first. Going across with the boarders is a later step of its own (question 2).

## Checked by the record

**No figure is moved to make boarding better or worse for the player, or quicker for mission 3.** Two rules keep it honest:

1. **Every figure is written down with its reason before the first measure.** The rate at which men are struck in front, and the wear of nerve, have no source; they are ESTIMATES.
2. **The list is cut in two.** The odd-numbered small-ship cases may be used to correct those estimates. The even-numbered are held back, and only looked at when a step is said to be done. If the held-back half disagrees, a cause is looked for, and it is written in "As built" whether or not one is found.

**What the record says a right model should show,** in seeded fights by the hundred (the deck fight alone is cheap; whole fights go through the gate):

- **First rush on a crew that stands and is ready:** mostly beaten, even with more men. In the record 45 of 72 first rushes failed, and in truth more.
- **First rush on a crew broken by grape or without officers:** mostly succeeds.
- **When she is carried, about ten minutes on deck,** and seldom under four or over thirty.
- **A beaten rush costs the attacker** several men for one. The record's four for one flatters the British.
- **Outcomes one by one,** set up as they were: *Reindeer*, *Dominica*, *Windsor Castle*, *Pasley*, *Carnation*, *Phosphorus*, *Speedy*. Not "does it come out the same", but "is what happened among the likely things?" The *Speedy* should be rare.
- **Way:** at four knots they seldom stay together; at one or two they often do.
- **A ship that can steer** with sea room mostly avoids it.

The list leaves out failures, so the model ought to fail *somewhat more often* than the list. If it fails less, it is wrong.

## B1's figures, written down before the first measure (2026-12-30)

All are ESTIMATES unless a source is named. Each is a constant in `src/orders/deck-fight.ts` under the name given here. A later change is written under
"What the measure changed", with the odd-numbered case that asked for it.

**How the ships lie in B1.** She ran in on the enemy's larboard quarter and has swung alongside, a third of a length astern of her. So there are three ways across:

- **the gangway,** our waist to her quarterdeck: 25 men a minute. A man every two or three seconds, in a single place wide enough for two (`hulk-drift-and-boarding.md`'s figure);
- **the fore chains,** our forecastle to her waist: 10 a minute, for they climb;
- **the bowsprit,** our forecastle to her forecastle: 8 a minute, one behind another.

**The front (`FRONT`).** A man wants about a metre to use a cutlass. Quarterdeck 0.9 men to each metre of beam, forecastle 0.8, waist 0.65, for the boats and guns take the middle of it. In the *Pelican*, of 9.3 metres,
that is 8, 7 and 6. At most two can set upon one man at once (`UPON_ONE` 2).

**Hand to hand (`CUT_DOWN`): 0.25 a minute.** A man who faces an armed man puts him out of the fight in four minutes, on the average. The *Shannon*'s boarders lost some 37 in four to ten minutes, with
eight or ten abreast, which would be 0.4 to 0.9; but most of that was musketry and one gun. So less than half of it. By arms: cutlass and pistol 1; bayonet, for men who are drilled to it, 1.2; a gun's crew with
rammers and handspikes, not called to arms, 0.5.

**Coming over the side (`AT_THE_SIDE`): 0.2.** One in five is struck as he comes over a bulwark that is fully manned by men with pikes, and in proportion if it is less manned. One in fifty falls between in a moderate swell (`BETWEEN` 0.02).

**The first volley (`VOLLEY`): 0.15.** The share of loaded muskets that hit at a few paces, once, as men first close. **Musketry after that (`SHOT_HITS`)**, from men not themselves engaged, at the next place along or across the
rail: 1.5 rounds a minute, and 3 in the hundred hit a man behind a bulwark, 6 one in the open, 1 one lying down. Battle figures at fifty yards and more are 1 to 5 in the hundred; this is ten to twenty.

**Grape (`GRAPE`): 0.2** of those who stand crowded in a place, for one round, and never over 24 men: the *Phoenix*'s one gun put down 24 of a mass. Men at their guns, spread out, 0.08. Men lying down 0.04. A gun is served in 100 seconds, for the sides
are touching.

**Nerve.** By `nerve.ts`'s own rules, so that nothing is new: the strain is a third the party's own losses and two thirds the ship's (`OWN_WEIGHT`, `SHIP_WEIGHT`), over what men of that temper will bear (`breakShare`), through `wearCurve`. Added here:

- **Hand to hand is a shock that goes on.** Each minute of it a party breaks at the odds that `nerve.ts` gives for being boarded (`shockOdds("boarded")`: 18 in the hundred when fresh, 39 when half worn), times how hard it is pressed: the men
  against it over its own, between 0.4 and 2.5 (`PRESS`).
- **The first enemy on the deck** is that same shock once, for those who stand in that place.
- **Jolts:** a place lost 0.15, a leader down 0.15, friends breaking 0.1 (`CONTAGION`), the colours down 0.2. **Lifts:** a leader on his feet 0.1, a place taken 0.1. Each minute hand to hand tires them by 0.04.
- **Following.** Men cross at the full rate at a nerve of 0.8 and not at all at 0.2, and at half of that if their leader is down (`FOLLOW`).

**Passing off.** A jolt, a lift and a man's weariness pass off over five minutes, as in `nerve.ts` (`JOLT_S`).

**What breaking means.** Boarders go home by the way they came, at that way's rate, and those who cannot are taken. Those who defend go back to the next place that is theirs, once; the second time, or with nowhere to go, below.
Fifteen seconds to go from one place to the next, and to form (`FORM_S`).

**A leader (`LEADER_FALLS`)** is struck at three times the rate of a man in the front. He is in front, and is aimed at.

**She is carried** when no party of hers holds any place on deck. Whoever holds her quarterdeck unopposed for a minute has her colours down (`COLOURS_S` 60).

**What her people do.** Each party begins at its place. When one is attacked, the next goes to help after 25 seconds (`HELP_S`), but her captain keeps somebody forward while a way there lies open.

**The lashings (`PART`).** Two, one forward and one aft. Each parts at 0.03 a minute by the swell, and at 0.1 more while her people stand by it with nobody to stop them cutting. With both gone the ships are apart in a minute. A new one takes 75 seconds and four hands.

**For the cases only.** Side by side: waist to waist 25 a minute, forecastle and quarterdeck 10 each. Our bowsprit over her quarter 12; hers in our rigging 8; our quarter to her bow 20. Three in ten of a ship's people
are aft, nine in twenty amidships, the rest forward, one in five with a musket; marines aft. A second rush four minutes after the first, made up to its number. The cases as they are set up, written before the first measure: `scripts/boarding-cases.ts`.

**The cases to correct by (odd):** *Antelope*, *Lord Nelson*, *Hippomenes*, *Phaéton*, *Cherokee*, *Phipps*, *Rosario*, *Guadeloupe*, *Frolic*, *Reindeer*. **Held back (even):** *Speedy*, *Pasley*, *Lilly*, *Phosphorus*, *Windsor Castle*, *Carnation*, *Briseis*, *Rinaldo*,
*Laura*, *Dominica*. The list of outcomes above names cases of both kinds; this one is the one that counts.
Each is begun with the men, the losses and the officers that its account gives at the moment of boarding. Where it gives only the total, half of the loser's men and a third of the winner's are taken to have fallen before.

## What the measure changed (2026-12-30)

**One figure written before the first measure has been moved,** the leader's (9 below). Eight other things in how the model or the cases were built were wrong. Each was asked for by odd-numbered cases:

1. **The men behind count** (33, 45). A party was judged by the few already over, and broke as a whole because the first five were outnumbered. Now those still coming over press on those in front, and both sides see them.
2. **Tools for half a minute** (33). A crew not called to arms had cutlasses after one second. It has them after thirty (`SNATCH_S`).
3. **The odds of `nerve.ts` were charged twice** (all that were carried: they fell in about a minute, and the record's middle figure is ten). Its odds for being boarded are for the whole event. Hand to hand
   they are now spread over ten minutes (`BOARDED_S` 600), and they fall all at once, as the first man comes over, only on a crew that was not called to meet him.
4. **Driven back on their friends** (19, 25). A party driven from its place went below if every other place was being fought for. Now it falls back on friends who still fight.
5. **In the cases, side by side, men go over at all three places** (33, 35), as the record says, and not in a file at one.
6. **In the cases, what had just befallen her people is rolled for** (45, 51): a captain down, or a raking broadside, by `nerve.ts`'s odds. In the *Frolic* "almost nobody stood", and the case had put them all at the rail.
7. **They fought to the last man** (31, 37): the *Aimable-Nelly* lost 33 of hers in the model, and ten in truth. A party that flags, in `nerve.ts`'s sense, is now gone in a minute, as at the guns (its own `FLAGGING` and `BREAKING_S`).
8. **Muskets reach the place across and the next to it.** They reached only the place straight across, and marines on a quarterdeck could fire at nobody. Not asked for by a case: a mistake.
9. **The leader** (1, 21, 33, 51). He fell in more than 9 fights of 10. In the odd cases he is told to have fallen in 4 of 10. He is now struck at the same rate as the men about him (`LEADER_FALLS` 1, written down as 3), and is never reckoned as
   standing with fewer than six about him (`ABOUT_HIM`). He falls in 25 to 62 of 100.

**The odd cases after that** (100 fights each):

- Over all, the first rush is beaten in 73 of 100. In the record it is 45 of 72, or 62; among these twelve it was 7. The plan asked for somewhat more than the list, because failures were seldom written down.
- Where the first rush was beaten, the model beats it 87 times in 100.
- Where it carried her, the model carries her at the first 48 times in 100: the *Frolic* 85, *Reindeer* 81 and *Barbier-de-Séville* 58, but the *Mamelouck* 11 and the *Aimable-Nelly* 5. Those two had crews formed and hardly hurt,
  and nothing in the accounts says why they fell so easily. Left as it is.
- **When she is carried it takes 2 to 6 minutes, and the middle of the accounts that give a number is ten.** I called this the plainest fault left. It is not one, or not plainly: see "Looking for the cause", the ten minutes.
- A beaten rush costs the boarders' ship about three men for one.
- The *Antelope* is carried in the end 85 times in 100. In truth 24 men beat off 61, three times. That is the kind of fight that gets into a history, and is left as it is too.

**The even cases, opened once, when the model was finished** (100 fights each; nothing was moved afterwards):

- Where the first rush was beaten (seven), the model beats it 66 times in 100.
- **Where it carried her (five), the model carries her at the first 4 times in 100.** They are the *Gamo*, the *Virgen del Rosario*, the *Jeune-Richard*, the *Carnation* and the *Maraudeur*. In four of them a smaller
  party carried a crew as large or larger that was still armed. In the model numbers and a crew that stands decide it.
- Over all, the first rush is beaten in 79 of 100, where the record of these twelve has 7.
- **So the model is harder on those who board than history was,** and it does not know why a few men sometimes carried many. The histories prefer such days, which is part of it and not all of it. Surprise, a crew that has lost faith before
  anybody comes over, and officers who were hated are in the accounts and not in the model. These cases have now been seen, and cannot be held back again: a next correction wants fresh ones.

**What it means in the game:** a captain who sends his people early on a crew that stands is beaten back more surely than he would have been. After grape, and from two sides, he is not.

## The level's own figures

These belong to the level and not to the model of the fight. They were written after the first measure of the model, and before the level's plans were measured. All are estimates.

- **A party is ready a minute after it is called** (`MUSTER_S`). Men who are told off for it beforehand have to put down a rammer, take a cutlass and cross a deck.
- **Mr Lisle's party is 36:** two men from each of nine guns in play, and eighteen from the braces. **The boatswain's is 28.** A brig of this size sent 40 to 60 of 121, all told.
- **Her captain calls his people from their guns 40 s after he sees ours formed,** if he is a careful man (six in ten are), and sends them back a minute after there is nothing to see.
- **A gun with half its hands is served at half the rate** (`DeckGun.full`). Two men can work a 6-pounder, slowly.
- **Men cutting under our told muskets do three tenths as much** (`PART.covered`). In the *Ambuscade* musketry kept men from the work altogether.
- **Our own axes cut a lashing in about three seconds** once the word is given (`PART.axes`, 20 to the minute; her people, fired at and in a crowd, take ten minutes, `PART.cut`). Nobody hinders ours.
- **News from her forecastle is a quarter of a minute old** (`RUNNER_S`).
- **With nothing told for two minutes** the first lieutenant says how it stands (`LULL_S`), so that waiting is never silence.

**The level by plans** (`npx tsx scripts/boarders-plans.ts`, 40 fights each, 40 minutes at most; "taken" is carried or struck):

- at once, on a standing crew: taken 8 in 100; 34 of ours down;
- at once, the second party after the first: 18 in 100; 45 down;
- after grape and musketry, the boarders lying down till then: 63 in 100; 22 down;
- the same, by both ends: 73 in 100, and in half the time; 21 down;
- called back after two minutes: 5 in 100, and no better than at once, for by then the rush has been beaten;
- grape alone: never in 40 minutes; 18 down.

## B2's figures, written down before the first measure (2026-12-30)

`npm start boarders -- --repel`. The same two brigs, and the model of the fight as it is. What is new is a French captain who sends his people over, and an order that says where ours are to stand. All are estimates.

- **She has 150 people, 30 of them soldiers.** A captain who chooses to board has more men; that is why he chooses it. From 20 to 35 are down already, and from 8 to 16 of our 121.
- **She is two and a half minutes off** when the first lieutenant says what she means to do. That is about what the accounts allow between seeing men gather and feeling her touch.
- **She lies as we lay in B1,** the other way about: a third of her length astern of us, on the larboard side. Her gangway meets our quarterdeck, 25 men a minute; her fore chains meet our waist, 10; her bowsprit is over our forecastle, 8.
- **Her boarders are 45,** cutlass and pistol, behind her second captain; and the soldiers. The rest are at her guns and about her wheel.
- **He has one of three plans, drawn by the seed:** *all together*, boarders and soldiers after them on to the quarterdeck (four in ten); *two ends*, boarders on to the quarterdeck and soldiers by the chains into the waist (35 in 100);
  *forward*, boarders into the waist by the chains and soldiers on to the quarterdeck a minute later, when we have gone to meet the others (one in four).
- **They go eight seconds after she touches,** and the second body 20 s after the first (60 s in the third plan).
- **A minute and a half before she touches** somebody can see where they stand thickest. One time in six there is too much smoke.
- **Grape loaded beforehand and held is fired five seconds after she touches.** If nobody has ordered it the guns are loaded with round shot, and it is 40 s.
- **Beaten back, he tries once more after four minutes,** if he has twenty fit men whose nerve is over a half, and at the place where he sees fewest of us. After that his people cut the lashings, as they do in B1.
- **Beaten for good, he cuts himself clear in earnest:** a lashing lasts two minutes, on the average (`PART.leaves` 0.5 a minute), and less may be done if our muskets are on them. Until then nobody in her cuts anything, for she means to be fast.
  (Written after the first play and before the first measure: she had lain there twenty minutes with nothing to do.)
- **In B1 also:** a captain who is not careful (four in ten) sends his people after ours when a rush of ours breaks, 20 s later, if their nerve is over 0.6 (**changed after the first measure to 0.45:** "B2 as built"). So a beaten rush is not followed by a quarter of an hour of nothing.

## B1 as built (2026-12-31)

`npm start boarders`. The fight is `src/orders/deck-fight.ts`, which knows no sides; the level's captain, parties, officers and counsel are `src/orders/boarding.ts`; the words `src/present/boarding-words.ts`; the orders `src/command/boarding-orders.ts`.

**Played from the page alone, four ways** (`./scripts/test.sh deck e2e-boarders`; one play of each, so these are stories and not a measure):

1. *At once, on a standing crew.* The rush was beaten in 80 seconds and Mr Lisle was hit. Then came some twenty-five minutes with nothing worth deciding, until the lashings parted. **Dull.**
2. *After grape.* Sent after one round, against the first lieutenant's advice, they took her quarterdeck and were thrown back after five minutes. One more round of grape made her strike. The best of the four.
3. *By both ends.* The first party took the quarterdeck; the second was hit by grape on the bowsprit and thrown back. She struck after a second spell.
4. *Called back too late.* Eighteen of the party were left. After that, slack again until the ships parted.

- **What is good:** everything before the rush. When to call them, whether to wait for grape, one end or two.
- **What was unclear, and is mended:** the first lieutenant advised sending a handful against ninety; said the same words again and again; spoke by the master's mouth; and a beaten party stood up to be shot at.
- **What is still wrong:** *after a beaten rush there is little to do.* B2 gave her captain leave to follow it, which happens in about three beaten rushes of ten and does not end the fight: 83 in 100 fights begun at once are still going on after forty minutes. And *the picture shows
  nothing of the fight:* the *Hermine* lies behind the panels and nobody on either deck moves for it (B9).

## B2 as built (2026-12-31)

`npm start boarders -- --repel` (the level `boarders-repel`; `play.ts new boarders --repel`). Her captain's plan is `src/orders/her-boarders.ts`. New orders: a party posted on our own deck ("repel boarders", "second party to the waist"), grape held until she touches, and "strike".

**One figure was changed after it had been measured.** I had written that an eager captain follows a beaten rush of ours if his people's nerve is over 0.6. It never happened: 0 of 139 beaten rushes, over six plans. The figure had been set without looking at what the nerve of such
a crew is by then, which is 0.1 to 0.6 and mostly under 0.5. It now goes by `FLAGGING` (0.45), as every other body he sends does. A rush sent at once is then followed in 10 of 33. In the odd-numbered cases two beaten rushes of seven were followed and won (the *Cherokee*, the *Wasp*).
Seven cases are few, and the figure was tried once and left. One more figure (`PART.leaves`) was written after the first play and before the first measure.

**By plans** (`npx tsx scripts/boarders-plans.ts --repel`). 40 fights each; a difference of less than about twenty in a hundred means nothing at that number:

- nothing done at all: the ship lost 48 in 100; 32 of ours down;
- pikes on the quarterdeck, and no more: lost 60; 41 down. Not to be told apart from doing nothing;
- by where her people are seen to gather, both parties posted, grape held, lying down, help sent: lost 3; 45 down;
- the same, and following them back when they break: lost 3, and she is taken in 58; 42 down.

And 100 fights each, to see which part of the good plan does the work:

- pikes on the quarterdeck and grape held for her: lost 20; 39 down;
- the same, lying down till she touches: lost 21; 34 down;
- the same, standing, and help sent wherever they come aboard: **lost 5;** 41 down;
- both: lost none; 38 down.

- **Help sent at once is what keeps the ship.** Lying down saves about five men and does not alter how it ends.
- **Seeing where they gather is worth nothing that this shows.** Posting by it lost 3 in 100, and the plain plan with help sent did as well with fewer hurt. It is an interesting thing to be told and not yet a decision. *Not met.*
- **He never tries a second time.** Written as "once more after four minutes, if twenty have a nerve over a half": 0 of 58 beaten attacks. Their nerve is by then 0.42 at the most, so his `FLAGGING` would not serve either. In the accounts a crew that rushes two, three or eight times is common, and numbers told by
  repetition. The model's beaten men do not get their hearts back as real ones did. *Not met,* and left: it is a matter of how nerve comes back, or of his sending other men, and not of a threshold.
- **B1's measure against the record has not moved** by what B2 changed in the fight: over all 73 in 100 first rushes beaten, 88 where beaten in truth, 47 carried where carried in truth (odd cases, 200 fights each).

**Played from the page alone, four ways** (one play of each):

1. *Standing at the rail* (seed 8). Her grape put fifteen down as she touched, and Mr Lisle's people broke. They had the quarterdeck in a minute; the boatswain's people went in twice to take it back; and they had the ship in eight minutes. A decision about every twenty seconds. **The most exciting play of the eight, and it was lost.**
2. *Grape held, lying down* (seed 2). A dozen of hers fell in her waist and her people never got over the side. Cut clear after six minutes. Safe, and rather quiet.
3. *Where they gather, and followed back* (seed 5). Thrown back, followed, thrown back in our turn, and followed again as she cut at the lashings; she struck after eleven minutes.
4. *Nothing done until they were aboard* (seed 6). Both parties called with the French on the quarterdeck, and it was enough. She was let go. **After the attack was beaten there were five minutes of being fired at with little to do.**

- **Unfair?** Her grape as she touches can break the party that was sent to meet her before anybody has struck a blow, as in the first play. The first lieutenant says so beforehand and lying down lessens it.
- **The captain wounded** was thought of and not built. The machinery there is (`wounded.ts`) hands the ship to a first lieutenant who fights the guns and knows nothing of a fight on deck. For B6.

## Looking for the cause: why what happened was hardly possible (2026-12-31)

The coordinator's question after B1 and B2: the model carried 4 in 100 of the held-back cases that were carried in truth. That is not "harder than history". It says that what happened could hardly happen. A cause was to be looked for, and not a figure.

**What is a check now, and what is not.** All the small-ship cases have been seen, the even ones too, so *none of them is a check any more.* The new check is the larger ships, and the cases that `sea-warriors-notes.md` lists as perhaps missing from ours, once any doubles are taken out. None of them has been set up or run in the model.
The larger ships' accounts were read when the history was written, and by me, so they are unmeasured and not unseen. They are to be set up by the rules of this section and run once, when this is done.

### The ten carried cases, one by one

James was read again in full for each, not in my own short notes (volumes 3 to 6, the pages given in `boarding-cases.md`). What he says of the crew **at the moment of the rush**, and what the model had been told:

- **16, *Gamo*.** After 45 minutes of guns, about 40 men rushed "from every part of her" at once. Ten minutes, hardest in the waist. The boarders lost one killed and three wounded. By Cochrane's own story the Spaniards' colours were hauled down by his order while they still fought, and he called for fifty more men whom he had not got.
  *The model:* two parties, 46 men, a full crew at its places. **Nothing in the account that was left out,** but for the two ruses.
- **18, *Virgen del Rosario*.** An hour of guns; her bowsprit lashed to the brig's capstan; and "the British crew in an instant were on the Spanish ship's decks". *The model:* 30 men in single file, eight a minute. **Wrong:** too few, and four minutes to get over.
- **28, *Jeune-Richard*.** She had been beaten once. A gun with grape and a hundred musket balls had just gone into her people as they formed to come again. *The model* had the losses, and **was not told that the round had just been fired.**
- **30, *Carnation*.** The captain was dead, and "all her principal officers" killed or badly wounded; the boatswain commanded. 45 or 50 men were on deck. Eight or ten stood, and the rest fled below behind the sergeant of marines. *The model:* **82 men at their places,** counted from the books, and only the captain down.
- **31, *Aimable-Nelly*.** One in the morning, at anchor. She was carried "after a fruitless attempt to board". *The model:* **a fresh crew, formed at its places.** The rush of her own that had just failed was not there.
- **33, *Barbier-de-Séville*.** The brig's broadside at touching, and the boarders in its smoke. All her officers but one were hit. *The model* had the losses and that she was surprised, but **neither the broadside just fired nor the officers down.**
- **34, *Maraudeur*.** Her people "being all upon deck, now attempted to board, but were repulsed by the *Rinaldo*'s crew; who, in their turn", boarded. *The model:* **a fresh crew, formed,** as in the *Aimable-Nelly*.
- **35, *Mamelouck*.** She meant to board, and the brig ran alongside first. "In a few minutes" carried; seven hurt of 45. **Nothing left out that the account gives.**
- **45, *Frolic*.** Swept from end to end twice, seventeen men on deck. *The model* was told so, and carries her 87 times in 100.
- **51, *Reindeer*.** Her own rush just beaten, raked "with dreadful effect" as she fell aboard, every officer down. *The model* had the losses and the captain. It carries her 80 times.

**The cause, as I read it.** In seven of the ten the account says what had *just* broken the crew. In six of those seven I had left it out, or part of it; the seventh is the *Frolic*, where the model is right. In one more (18) the boarders went over too few and too slowly. In two (16, 35) nothing is missing. Four of the ten were boarded **after a rush of their own had been beaten,** two of them at once. The model was asked again and again to carry a fresh crew, formed and officered, and it
answered that this is hard. By the accounts it is. B2 had said the same from the other side: following her people back when they break takes her in 58 fights of 100.

**The beaten cases, read by the same rule,** or the correction would only go the way one wants:

- **1, *Antelope*.** The privateer's broadside at touching killed the captain and shot the mate just before the first rush. **Left out.** Four were down and not two.
- **22, *Lilly*.** Her deck was swept by the privateer's guns before the first rush. **Left out.**
- **51, *Wasp*, boarded from the *Reindeer*.** The captain who was to lead was shot dead as he climbed. The model had him leading. **Left out.**
- *Lord Nelson*, *Buonaparte*, *Phaéton*, *Phosphorus*, *Briseis*, *Laura*, *Dominica*, *Windsor Castle*: nothing found that had been left out. The *Guadeloupe*'s account was not found again in the scan.

The first two should make the model do *worse* where it now does well.

**A second thing found: the ten minutes.** "The middle figure is ten minutes" counts the thirteen accounts that give a number. It leaves out those that say "a few minutes", which `boarding-cases.md` mentions in the same line. For small ships carried at a rush these are the *Phipps*, *Rosario*, *Pique* ("a very few minutes") and *Rinaldo*
("soon"), beside the *Concepcion*'s four minutes. So two to six minutes is **not** the plain fault that I called it: most of the small ones went as fast. One change that was made to the model leaned on that figure (3 above: the odds of being boarded spread over ten minutes for a crew that was formed). It is left alone here, and is weaker than it was.

### What is changed in the cases, written before the measure

In `scripts/boarding-cases.ts`, and nothing in the model of the fight:

- *A rush of their own just beaten* (31, 34): that rush is **played first,** by the men who made it. The fights in which it succeeds are put aside, because in truth it did not. The boarders go as soon as it breaks. The losses before it are those of the first half of the same case.
- *Raked, or swept with grape, just before* (1, 22, 28, 33, 51): the shock of it, once, by `nerve.ts`'s odds, as in the *Frolic*.
- *Officers down* (30, 33, 51): that shock too.
- *Men on deck* (30): 47, and 40 down.
- *The Pasley's crew* (18): 45 men, at the gangway's 25 a minute.
- *The Antelope* (1): four down, captain and mate among them. *The Reindeer's rush* (51): nobody leading.

### What that did, and three causes inside the model (written before they were measured)

With the cases set up as above (200 fights each, all 24): carried at the first where carried in truth, 34 in 100 (it was 26); beaten where beaten in truth, 74 (it was 77). The *Carnation* went from 10 to 47, the *Barbier* from 50 to 73, the *Aimable-Nelly* from 6 to 27. The *Antelope* went the wrong way, from 70 beaten to 25.
**So it was part of the cause and not the whole.** The *Jeune-Richard*, *Maraudeur*, *Gamo*, *Virgen* and *Mamelouck* are still next to impossible.

Three things in the model are not as the accounts have it. **None of them needs a new figure.**

- **A. Nerve is asked of those who go and not of those who stand.** A boarding party whose nerve has gone sends nobody (`follow`). A crew in the same state stands to the last man, at full strength. In the *Carnation* eight or ten of 45 stood. *The change:* the share of a party that fights is the share that would follow, by the same rule, on both sides, at the rail and on deck.
- **B. The shock of being boarded is spread over ten minutes for a crew that was formed.** Change 3 above, and it leaned on the misread ten minutes. `nerve.ts` has it fall at once. *The change:* it falls at once, as the first man comes over, on whoever stands there, formed or not; and what goes on after that is as it was.
- **C. Men who can reach nobody press on nerve as if they could.** So numbers tell, and the record says that they told "much less than one would think": the model fails the *Phosphorus* and *Antelope*, where few held off many, as it fails the *Gamo*, where few carried many. *The change:* a party is pressed by those who can be at the front, on both sides, and not by all who are behind them.

*How it will be decided.* Each alone, then all together. A stays because it is one rule for both sides, and B because its reason was false, unless one of them makes the whole plainly worse. C stays only if it helps both kinds of case.

**Measured** (200 fights a case, all 24; "carried" is at the first rush where that is what happened, "beaten" likewise, and "over all" is first rushes beaten, which the record has at 62 in 100 and the plan asks to be somewhat more):

- the cases set up again, the model as it was: carried 34, beaten 74, over all 71;
- A alone: carried 43, beaten 72, over all 66;
- B alone: carried 45, beaten 64, over all 60;
- C alone: carried 40, beaten 66, over all 64;
- A and B: carried 52, beaten 62, over all 56;
- all three: carried 60, beaten 58, over all 50.

**A stays.** It tells the two kinds of case apart better than before, at the cost of 2 in 100 on the beaten ones. **C is out,** by the rule above: it harms the beaten cases. **B is out:** it gives with one hand what it takes with the other, and it takes the whole below the record, which this plan calls wrong ("Checked by the record").
I had said B would stay unless it made the whole plainly worse, and I call that plainly worse. It was also charged twice by the way I wrote it, once at the first man and again over the ten minutes, which was half of the reason for change 3. The three together have the best score on the carried cases, and that is not a reason to take them.

- **D. The crews' quality** (written before it was measured; in the cases only). Every crew has been "ordinary" where the account does not speak of it. That is a thing we do not know, played as if we knew it, and it leaves out the few very good and very bad ones that a history remembers. Each side is now a band poorer, ordinary or a band better, with equal odds, in each fight.
  This is kept whatever it does to the figures.

**D measured, with A in** (200 fights a case, all 24): carried at the first where it was so, 44 in 100; beaten where it was so, 68; over all 63, where the record has 62. The record's men were not all alike, and saying so moves the rare cases from "never" to "sometimes": the *Gamo* 7 in 100, the *Virgen* 15, the *Jeune-Richard* 13, the *Maraudeur* 20, the *Mamelouck* 25.

**Where it ends.**

- *The cause was mostly in how I had set up the cases,* and in one fault of the model: men whose nerve had gone still stood and fought at full strength. From 26 in 100 to 44, with one rule changed and no figure.
- *It is not all found.* The *Gamo* (7), *Jeune-Richard* (13) and *Virgen* (15) are still rare in the model. In all three a few men went at many more and the many gave way almost at once. The model has a crew give way by its losses and by shocks; it has nothing for a crew that simply will not fight, or for a ruse. The *Gamo* is remembered because it was astonishing, so a low figure there may be right.
  I can't tell from ten cases which it is, and no figure is moved for it.
- *What is worse than it was:* the *Antelope* (29 beaten, and it was beaten) and the *Phaéton* (50). A few people who had been hurt first and then held against many are rarer in the model than in the record.
- *How far to trust the 44.* Seven versions were run on the same 24 cases, by somebody who knew the answers. The figure flatters the model by some amount that I don't know. That is what the new check is for.

**With this I am done: nothing in the model of the fight is changed after this line on account of the accounts.** The larger ships are set up next, by the same rules, and run once.

**The threshold that was moved, in so many words** (for the user to see). In B2 the nerve below which a beaten crew stands open to being followed (`FOLLOWS_NERVE`) was written as 0.6 before the measure. At 0.6 it never happened once in 139 beaten rushes. **I then moved it to 0.45, after seeing that, and partly because a level where it never happens is dull.** It has a reason of its own, since 0.45 is where the game already calls a crew
"flagging" (`FLAGGING` in `nerve.ts`), but that reason was found after the need for it. It is kept, by the coordinator's word. No other figure has been moved for liveliness, and none will be.

### The new check: how it is set up (written before it was run)

- **Which.** Every case in the second list of `boarding-cases.md` in which men tried to cross and the account gives something to set it up by: 24 rushes in 22 fights, in `scripts/boarding-cases.ts` (`LARGE`), played by `scripts/boarding.ts --large`. 9 carried at the first and 15 were beaten.
- **Left out, and why.** Those in which nobody tried to cross (3, 8, 10, 11, 14, 23, 24, 29, 30, 31). The *Victory* (18): five men got over, because the curve of the two hulls kept the rest from it, and the model has no such thing. The *Alcmène*'s own rush (33): James doubts that it was one.
- **The seven from *The Sea Warriors* are no check.** I looked for doubles, and one of them is in `boarding-in-action.md` already (*Bonne Citoyenne*). In none of the seven did anybody cross. They are about ships that steered to board and were refused, which is B4's and B6's matter.
- **What is not known.** Volume 2 of James is not at hand, so 6, 7, 9, 12 and 13 are set up from our own two notes, and the crews and beams from general knowledge of the class: *estimates*. The first party is 40 in a frigate and 60 in a ship of the line where no number is given. The losses before are by the same rule as the small ships'.
- **What it can't be.** I had read these accounts, and knew the answers when I set the cases up. The rules were fixed first, and that is all the protection there is.
- **What would count as passing.** The model tells the two kinds apart by at least as much as on the small ships: carried where carried 44 or more, beaten where beaten 68 or more. Anything less is written down as it comes, and nothing is changed for it.

**The run** (200 fights each, once): beaten where beaten, **91 in 100** (15 rushes); carried at the first where carried, **29 in 100** (9). **It passes on the one and fails on the other.** Over all it beats 83 in 100, and the record of these 24 is 62.

- Carried in the model: *Ambuscade* 70, *Chesapeake* 57, *Alcmène* 33, *San Nicolas* 26, *San Augustin* 25, *Thetis* 24, *Cléopâtre* 20, *Warren Hastings* 15, *Fougueux* 9.
- **What it says plainly.** "4 in 100" was wrong by the set-up, and most of what happened is now possible. It is still too rare. **On large ships a rush is harder in the model than it was in history (83 beaten in 100 against 62). On the small ones the total agrees (63 against 62), but it is not always the right ones that are beaten.**
- **What I notice, and have not tried.** The model does well where the officers were down. It does badly where a crew that had been beaten at the guns for an hour gave up as soon as it was boarded: the *Warren Hastings* ("little resistance"), the *Fougueux*, the *San Augustin*. It counts the men who are left, and gives too little to the fact that they had already lost. That is a candidate for a cause and not a finding.
  It would need its own reasons and a fresh check, and there are no unread cases left here to check it with. The captures of 1793 to 1815 in Troude and Clowes that James tells otherwise, or the American war of 1775 to 1783, would be the place to look.
- For the player it means that going too early is punished a little more than it would have been. The level opens after twenty minutes of guns, with a crew that is not beaten, and there the record is on the model's side.

## After a beaten rush: what he can do next (2026-12-31)

What captains did next, by the accounts, and whether our captain could do it before this was written:

- **Rake her from where she lies.** *He could:* grape into her quarterdeck and waist, as she lies. The rest is B5's.
- **Meet her people when they come after his own.** *He was told he could, and could not.* The first lieutenant offers "first party to the waist". The reader took it as an order to go over to *her* waist. That is a plain fault.
- **Cut clear, stand off and batter her.** *He could cut clear, and the level then ended.* So the thing that most captains did was no choice at all.
- **Haul her in again.** *He had no order.* When the last lashing went he watched her go, however near she was. The *Blanche* and *Pique* came loose and were lashed again; the *Lilly*'s enemy came back time after time.
- **Rally, and go again under another officer.** *Half of it.* A master's mate took the lead without a word said, and the party went again with whoever was left. In the accounts it was made up from the rest of the ship.
- **Get the wounded home.** *Nobody mentioned them.* Those who fell over there were counted as down and forgotten.

**What is built for each:**

1. *The waist is his own waist* while her people are aboard him or coming.
2. *Cut clear, and the guns take over.* When the ships are thirty metres apart both go back to the ordinary gunnery of the game, with the people they have left. She has a captain with a mind of his own. It ends when one strikes, or when they are a mile and a half apart, or after an hour. **He cannot lay her aboard a second time:** that is B6.
3. *"Haul her in again":* grapnels thrown while she is within ten metres (ESTIMATE: a grapnel of a few kilos on a line, thrown by hand from a rail). It takes twenty seconds. The odds are even at five metres, better nearer, and none at ten. If one holds she is hauled in, and is fast by one lashing.
4. *"Rally the boarders":* those home of both parties, made up from the hands at the braces and guns to what the first party was, or as near as can be had, with somebody named to lead. A minute, as at the first muster. Tired men stay tired: nobody's heart is mended by it.
5. *The hurt who lie over there.* A party called back in order brings its hurt with it; one that breaks leaves them. If the ships part they are prisoners. He is told of them once, and asked once more before he cuts.

*Mentions.* Each of these is named by an officer once at most, when it can be done, and never again unless he is asked what he would advise.

*The clock.* A lull is told once. While the first lieutenant's mind is the same he does not say it again and the game does not stop for it, so "next" runs on to something new.

*No figure in the fight is changed.* What is looked for is that a beaten rush leaves the captain a choice. Whether it wins is as it comes.

### As built, and what it came to

Items 1, 2, 4 and 5 and the clock are built (`rally` and `hurtThere` in `boarding.ts`; `boarding-guns.ts`). Hauling her in again came with the join to B4's holds, below. Measured with 40 seeds each, after a first rush that went at once and so was mostly beaten:

- *Nothing more is done:* settled within 40 minutes in 20 of 100. This was the dull half-hour.
- *Rallied, more grape, and over again:* settled in 55 (she is carried in 15 and strikes in 40), after 23 minutes on average, with 29 of ours down. Measured again after B5's first changes, with soldiers in a careful captain's tops: settled in 68 (23 and 45), with 29 down. The two runs differ by no more than 40 seeds can. **(Measured with the fault that let a fight stand still for ever; see "A fight that never ended" for the figures that replace these.)**
- *Cut clear, and fought with the guns:* she strikes in 73, after 40 minutes, with 48 of ours down.

So there are two roads, and they differ: one is quicker and cheaper, and leaves nearly half undecided; the other is slower and surer, and costs many more men. Both ships were fought by the coded captains after they parted, and a player may do better or worse.

Different from what was written: the first lieutenant puts forward cutting clear in the first lull after a beaten rush, and not when he thinks it best. He does not judge between the roads.

*Cut clear at once,* with no rush at all: she strikes in 65 and is lost sight of in 35, with 34 of ours down. The guns alone are a fair answer to a full crew, as they were in the record.

**Played again from the page (2026-12-31), and is it better?** Yes, for the captain who acts. Two plays:

- *Thrown back, rallied, and over again* (seed 1). Mr Lisle was hit going over. The rush was beaten in half a minute. Mr Coombe took his place and had thirty-six men in a minute, while one more round of grape cleared her quarterdeck and hit her captain. They went again, held the quarterdeck for four minutes, broke, and came back. The next round of grape made her strike. Nine minutes, with something to decide in each of them.
- *Thrown back, cut clear, and fought with the guns* (seed 3). It is a real change of game, and it is long. She drew off to three cables and raked us from astern, and the master and the first lieutenant said what they always say in a gun fight.

It is still dull for the captain who does nothing: grape is exchanged, a man or two falls each time, and the clock runs on. The first lieutenant says what he would do and then keeps silence. That is left as it is.

Two faults of words were found and mended: when Mr Lisle came home unhurt the rally was not named to the captain, and Mr Coombe's men were still called Mr Lisle's.

## B5: what the guns do now at no range (measured 2026-12-31, before anything is changed)

`npx tsx scripts/guns-close.ts`: one starboard broadside of the *Pelican*, nine guns, into a brig like herself, 20 seeds. Men are those put out of action.

- **Side by side, round shot.** At 185 metres, 5 balls of 9 strike and 4 men fall. At 90 metres, 9 and 8. At 30 metres, 9 and 8. At 5 metres, 8 and 12. **At half a metre, none strikes and nobody falls.**
- **Side by side, grape.** At 90 and 30 metres, 5 to 6 men. **At 5 metres, nobody.** At half a metre, 2.
- **She lies level with us but a third of her length ahead,** which is how she lies in `boarders`. At 30 metres and beyond it is the same as side by side. **At 5 metres and at half a metre no gun fires at all.**

So with the sides touching the guns are of no use, and there are three faults, none of them meant:

1. **The ball begins past her side.** It is started 1.6 metres out from our port, where the muzzle is. When the sides touch that is inside her already, and the ball flies out of her far side having crossed nothing.
2. **A gun bears by the direction of her middle.** Close to, her middle may be far round while her side is right before the port.
3. **Grape at five metres goes into her side below the men.** It is laid down along the line of sight, and grape does not go through oak. This one is right as far as it goes: two ships of one height cannot fire down on each other's decks. Nothing is changed for it.

None of this touches the fight on deck of B1, which has its own guns. It matters where ships touch before anybody boards, and in B7.

## B5's figures, written down before anything is built or measured (2026-12-31)

**The great guns with the sides touching** (with `--boarding` only, so that no level there is now is changed):

- A ball starts from the port, inside our own side, and so meets hers.
- Within 60 metres (`CLOSE`) a gun that cannot be trained on her middle is laid on the part of her that lies nearest to square before its port, and bears if that is within its training.
- With less than two metres between them (`TOUCHING_LOAD`) a gun takes longer to load, for the rammer has no room outboard: **a quarter longer in a British ship, twice as long in a French one.** Two French captains say of their stiff wooden rammers that loading was hardly possible, and that the British had rope ones. ESTIMATES both, and a fact about the gear.

**Round shot in the deck fight: not built.** A ball puts down 1.2 men, by the measure above. Grape among men crowded together puts down six, and among a gun's crew two or three. In a brig, whose guns stand on the one open deck, no captain would choose round shot. It is another matter in a ship with a gun deck below, whose guns go on while the upper deck is fought for (*Defiance* and *Aigle*). It belongs with the larger ships.

**Grape with our own people there.** The deck fight refuses it now. It becomes his to order: it is asked once, and at the second word they fire one round. It strikes whoever stands there, ours at the crowded rate like theirs, and it is a shock to ours as it is to them (`shockOdds("raked")`).

**Men in the tops (`TOPS`).** From there one looks down behind the bulwark, and officers are easy to know (*Ambuscade*, *Cleopatra*, *Victory*).

- **Five men to a top,** two tops in a brig: ten at the most. They come from the marines, never more than half of them, for there are no others with muskets. A minute to go up, and a minute to come down.
- **One round a minute,** against one and a half on deck: loading is awkward up there, and they choose their man.
- **They hit six in the hundred** of anybody on her deck, bulwark or no bulwark: the figure for a man in the open. Three of a man lying down.
- **They fire into any place of her deck** where none of ours stands, and may be told which.
- **They are fired at.** A fifth of her loose musketry goes at them, and hits 2 in the hundred. A man struck there is lost. Nobody can come at them with a cutlass.
- **They do not break.** There is nowhere to run to. When the ships part they come down.
- The *Hermine* has soldiers aboard. Her captain, if he is a careful one, has six of them in his tops from the first, or half of them if she has fewer than twelve.

**"Fire at her officers" (`PICKED`).** They wait for a clear mark, so three balls hit where ten did before. But one hit in three is an officer, if there is one in that place: her captain on the quarterdeck, or whoever leads the party there. Now it is one in all who stand there.

**Musketry between ships that are not yet fast (`src/orders/musketry.ts`; `--boarding` only).** The marines of each fire on the other from the quarterdeck and gangways when she is within half a musket shot, 90 metres (`station-keeping.md`).

- Two rounds a minute.
- Hits in the hundred rounds: 3 at 10 metres, 1.5 at 45, 0.5 at 90, and even between. The deck fight's own figure behind a bulwark is 3 at the rail. Battle figures at fifty yards and more are 1 to 5 against men in the open, and a ship moves.
- So eighteen marines at pistol shot put down one man in two minutes. It is little beside a broadside, and it falls on those on the open deck: the marines, the officers and the sail trimmers, and in a brig the guns' crews.
- Men at a rope or an axe (`world.holds.work`) stand up to do it. A quarter of the hits are among them while they are at it, and each one costs them ten seconds of the work.

**What is expected, and will not be corrected to.** In the *Ambuscade* and the *Cleopatra* musketry cleared the quarterdeck in half an hour or so, by thirty to eighty soldiers. Ten men in the tops at one round a minute put down one man in a minute and three quarters. A quarterdeck of thirty would take most of an hour to empty that way, and its officers a good deal less.

## B5 as built, and what it came to (2026-12-31)

- **The great guns with the sides touching.** With `--boarding`, a broadside at half a metre strikes with all nine balls and puts down 17 men, 2 a ball. Before, it struck nothing. When she lies a third of a length ahead seven of the nine guns bear and strike. At 30 metres and beyond nothing has changed. My first rule laid every gun on what is square before it, and the guns at the ends then missed her fine bow and stern at 30 metres. So a gun is laid on her middle as before, unless it cannot be trained so far.
- **Grape still does nearly nothing at five metres,** for the reason given above: it goes into her side.
- **The marines in the tops.** 40 seeds each. After grape as before: carried 48, struck 20, still going on 30, ours down 20. The same with half the marines aloft: **carried 60, struck 23, still going on 18, ours down 16.** It is a help, and does not decide it. Muskets from the tops with no boarders and no grape: she strikes in 10. **(Measured with the fault that let a fight stand still for ever; see "A fight that never ended" for the figures that replace these.)**
- **"Fire at her officers"** made no difference that 40 fights can show: carried 43, struck 25. Her captain falls sooner, and fewer of her men fall. It is kept, because a captain may want it, and nobody advises it. **(Measured with the fault that let a fight stand still for ever; see "A fight that never ended" for the figures that replace these.)**
- **Grape among our own people** is asked for twice and fired once. No plan was measured with it.
- **Musketry between ships** works as it was written down, and is small. It is held to one condition that was not written: a ship's marines fire only once her captain has given the word to the great guns, so that nobody spoils false colours for him.
- **Men at a rope or an axe** were not struck by it at first. They are since the join to B4's holds, below.
- **The first lieutenant** names the tops once, in the first lull. He says at the beginning when her tops are manned.

**Played from the page with the marines aloft** (seed 2). Better than the plays before B5, though it is one play. There are more things to do in the first minute, and they pull against each other: men in the tops are not on the quarterdeck, and boarders formed are not at the guns. The first round of grape brought her captain down. Mr Lisle fell on her quarterdeck, his people held it for a minute and broke, and the next round of grape made her strike, after six minutes, with four killed and seven wounded. What is still wanting is to *see* it: the page shows no marines in the tops and nobody on her deck (B9).

### A fight that never ended (found 2026-12-31, written before it is measured again)

The play "by both ends" did not end from the page. The ships lay fast from half past ten until after half past eight at night, and Mr Ashby gave the same advice all day. The same plan without the page, seeds 1 to 8: **four of the eight never ended.**

**The cause.** Her guns' crews give ground from her waist to her forecastle. No gun of either ship bears there, and no lashing is made fast there. The rule that sends gunners back to their guns when nobody is upon them looked only at men who stood in the waist. So some fifty of them stood on the forecastle for good. They fired nothing, cut nothing and did not give up, and our own grape was still going into an empty quarterdeck.

**The mend.** Gunners driven to another part of their own deck, with nobody upon them and nobody of ours in the waist, go back to the waist after the same thirty seconds, and then to their guns as before. The rule is the same for our own guns' crews. No figure is changed.

Some had been driven there while they were still told off to the guns, and the rule passed those over too. They are treated the same.

**Not mended, and a question.** With the first half of the mend three fights in twelve still did not end in an hour and a half or more. One was the case just described. In the other two we are beaten: most of our gunners have run below, and in one of them ten men are left on deck with a hundred French fast alongside. The French do not come over, because by the game's rule for nerve their people are flagging too. The ships stay fast because the captain in that script passes a new lashing whenever one parts. Mr Ashby does tell him that he would send no more and that we could be rid of her. Whether a flagging crew would still walk aboard a ship with hardly anybody on her deck is a question about nerve. No rule is made for it here.

**What this puts in doubt.** Every share of "still going on" given above for the two levels, and so every share beside it, was measured with this fault in. That is the figures after a beaten rush, B5's plans, and those for when she boards us. They are to be measured again, all of them, and the old ones marked. The measures against the accounts (`scripts/boarding.ts`) do not use this rule and stand.

**Measured again after the mend, when we board her** (40 seeds; of 100; "going on" is after 40 minutes). These replace every earlier figure for these plans.

- At once: carried 3, struck 10, parted 18, going on 70; 41 of ours down.
- At once, the second party after: carried 18, struck 15, parted 13, going on 55; 50 down.
- At once, then rallied and again: carried 38, struck 25, parted 3, going on 35; 33 down.
- Beaten, then cut clear: carried 3, struck 73, parted 18, going on 8; 45 down.
- Cut clear at once: struck 75, parted 25; 34 down.
- Called back after two minutes: struck 10, parted 18, going on 73; 43 down.
- After grape: carried 30, struck 30, parted 3, going on 38; 26 down.
- After grape, by both ends: carried 60, struck 8, going on 33; 27 down.
- After grape, with marines in the tops: carried 43, struck 35, going on 23; 19 down.
- After grape, at her officers: carried 30, struck 23, parted 3, going on 45; 27 down.
- After grape, then rallied and again: carried 50, struck 28, going on 23; 27 down.
- Muskets alone, from the tops: struck 8, going on 93; 29 down.

**What it changes.** Her gunners come back to their guns, so she is harder to carry by one rush and does us more harm. After grape she is carried in 30 and not 48. **What was said of the plans against each other still holds:** marines in the tops help (taken in 78 against 60, with fewer of ours down), a rally after a beaten rush settles far more than doing nothing, cutting clear settles most and costs more men than the rally, and aiming at her officers does nothing that can be shown. With 40 seeds a difference of less than about 20 in 100 is not to be relied on, and the marines' is just under that.

**When she boards us, measured again** (40 seeds; of 100; the fight now goes on at the guns after the ships part, so more fall than in B2's figures):

- Nothing done: lost 48, parted 43, she strikes 10; 50 of ours down.
- Pikes on the quarterdeck: lost 73, parted 23, she strikes 5; 51 down.
- The same, and grape held: lost 13, parted 73, she strikes 13, going on 3; 77 down.
- Grape held, and lying down: lost 35, parted 53, she strikes 10, going on 3; 58 down.
- Grape held, and help sent: lost none, parted 88, she strikes 13; 88 down.
- Grape held, lying down, and help sent: lost 3, parted 83, she strikes 8, going on 8; 77 down.
- By where they gather: lost none, parted 75, she strikes 18, going on 8; 87 down.
- And following them back: lost none, carried 40, she strikes 20, parted 20, going on 20; 48 down.

Holding the grape and sending help still keep the ship. Following them back still takes her most often, and it now costs far fewer men than letting her go and fighting on at the guns. Pikes alone do no better than nothing, and may do worse: 73 lost against 48 is more than chance should give at this number, and it is not explained. Drawing men from the guns to stand in the open is the likely reason, and is not tested.

**These two lists were measured with the stand-in lashings.** The figures with real ropes are under "The join as built", below.

**So a rush at once, with nothing done after it, is still undecided after forty minutes in 70 of 100.** That is the dullness spoken of above, and the mend has not cured it.

## B1's lashings joined to B4's holds, written down before it is built (2026-12-31)

B1 pretends. Two lashings part by dice, and the *Hermine* is put back in her place against us at every step. B4 has real ropes between ships that are free to move. The two `boarders` levels are to use them.

- **The levels turn `--boarding` on.** The ships are laid as they lie now, with two real lashings already passed (`src/orders/holds.ts`). From then on nobody puts the *Hermine* anywhere: wind, sea and ropes move them both. When she boards us she is still brought in along her course, and is free once she touches.
- **Fast is `madeFast`.** The fight on deck no longer throws dice for its lashings. It is told what holds. A lashing that parts, parts because of the strain on it.
- **The orders are B4's.** "Keep her fast" is `lash`, and takes its sixty seconds. "Cut her clear" is `cutClear`, forty seconds for each lashing, ninety for fouled gear.
- **Her people cut in the same way.** When some of hers stand by a lashing and none of ours is there, they begin on it at the rate they do now, 0.1 a minute. A captain who has had enough orders all of it cut. Musketry told at that place puts them back ten seconds for each man hit.
- **The ships are apart when nothing holds and there are three metres between them.** Nobody can get across that. Men who are going over when a rope parts can still go, while the sides are close.
- **"Haul her in again".** Grapnels, while she is within their reach. It is offered once, when the last rope has gone. If they bite, the men haul, and she is fast when one lashing is passed.

**Found in reading B4's code, before the join.** The two levels set `world.sailedOnly`, so that the ordinary guns keep out of the fight on deck. B4 reads the same flag as a master's reckoning run ahead: with it set, nobody throws, lashes or cuts (`stepWork` in `holds.ts`), and nothing is hurt (`hurts` in `solids.ts`). So the levels must stop using it. The great guns are to be kept out by a condition of their own, that a fight on deck is going on (`world.handToHand`, and `guns` in it not yet set). The new test is that a lashing ordered in the level is passed in sixty seconds.

**The time.** In the record a bow in the quarter lay fast for 15 to 30 minutes. By B1's dice two lashings that nobody renews are gone in about a quarter of an hour, and with axes at them in three or four minutes. By real ropes it will be whatever it is. One reason for a short time may be that nobody works the sails to stay. If the ropes part early, that is to be looked at first, as something the captain can order, and no strength of rope is to be moved.

**Measured before the join was built** (2026-12-31; the two brigs as the level lays them, one lashing, nobody cutting, nobody passing another; 8 seeds of each). **The sails decide it, and not the rope.**

- *Her topsails left drawing, ours backed:* clear in 1 to 4 minutes in seven of eight. The lashing is torn at its full strength.
- *Both hove to:* fast after 40 minutes in eight of eight. The lashing never bears more than 64 in 100 of what it can.

The record's 15 to 30 minutes lies between the two, as it would if ships lay fast until one of them made sail. Three things follow for the join, written before it is built:

- The *Hermine* begins hove to, as we are. Until now it did not matter what her sails did, for she was put back in her place.
- B1's dice for a lashing that parts in the swell (0.03 a minute) are dropped where the ropes are real. The sea and the ropes do that now.
- **Cutting is not enough to part two ships that are hove to.** Whoever cuts to get clear must also fill and stand off. So a captain who has had enough fills his topsails as his people take axes to the lashings, and "cut her clear" does the same for us. Making sail while she is still lashed is then a way to tear loose, for either ship.

**And who can get away, measured before the join was built** (6 seeds of each; both hove to for five minutes with a lashing on, then everything cut; the time till there are three metres between them):

- Nobody fills: they stay together. One in twelve parted within 20 minutes.
- *The ship to leeward* fills and bears away: clear in 34 to 75 seconds, six of six.
- *The ship to windward* fills and holds her course: clear in two of six. The wind sets her down on the other.
- Both fill: 20 to 141 seconds, twelve of twelve.

**So the rules of the join are these.** Whoever wants to be clear cuts, and fills: if she lies to leeward she bears away fifty degrees, if to windward she holds her course. The *Hermine*, when it is she who is boarded, wants to be clear, and fills as soon as nothing holds her. When she boards us she wants to stay. If her ropes part she throws her grapnels again, till she has had enough. Then she cuts and fills. With the sides touching and nothing made fast, men can still cross. They cannot when there is a metre and a half between the ships (ESTIMATE: what a man will jump from a rail with a cutlass in his hand). At three metres the ships are apart, as written above.

**A rule changed after the first look, and why** (2026-12-31). The join as first built left two fights of four fast after 90 minutes, with a hundred French aboard the *Hermine* and nobody at the last lashing. It was made fast on her quarterdeck, and they were all in her waist. B1 lets only those who *stand by* a lashing cut it, and never needed more, because its dice for the swell parted the rest. Those dice are gone. So: her officers send hands to a rope wherever it is made fast, so long as nobody of ours holds that part of her deck, and in the same way a hand to her wheel. The rate is the one written for B1, 0.1 a minute, and three tenths of it under our muskets. This was found by looking at fights that would not end, and it is a rule about what men would do, and no figure is moved.

### The join as built, and what it came to (2026-12-31)

It is in `src/orders/boarding-ropes.ts`. Both levels now turn `--boarding` on, and every rope in them is a real one.

**What differs from what was written:**

- Muskets told at a rope slow the start of cutting to three tenths. They do not put it back ten seconds a man in the fight on deck. That rule is used where the marines fire between ships (`hitAtRopes` in `musketry.ts`).
- Her people cut a rope wherever it is made fast, as told above.
- Men throwing grapnels leave off when she is within a jump and one grapnel holds. Before this was mended, one "keep her fast" kept them throwing for hours.
- Boarders who hung back from a rush no longer stand up in the fire afterwards. They lie down, as a beaten party does.
- The gunner's reports of her harm are not made while the fight is hand to hand.

**The time.** These come from a few fights each, looked at and not measured by numbers. After "cut her clear" the ships are apart in about four minutes. After a beaten rush, with nothing more ordered, the *Hermine* works clear of herself in 28 to 50 minutes. The record has 15 to 30.

**Every plan again, when we board her** (20 seeds, of 100; "going on" is now after an hour, and was after 40 minutes). In all of them but the two that cut clear, the captain passes a new lashing whenever fewer than two hold, so she cannot get away. The figures under "A fight that never ended" belong to the stand-in lashings.

- At once: carried 10, struck 10, we are lost 5, going on 75; 35 of ours down.
- At once, the second party after: carried 15, struck 20, going on 65; 42 down.
- At once, then rallied and again: carried 35, struck 25, going on 40; 34 down.
- Beaten, then cut clear: carried 10, struck 40, parted 50; 48 down.
- Cut clear at once: struck 60, parted 40; 33 down.
- Called back after two minutes: struck 15, going on 85; 35 down.
- After grape: carried 40, struck 20, going on 40; 26 down.
- After grape, by both ends: carried 70, struck 15, going on 15; 24 down.
- After grape, with marines in the tops: carried 40, struck 35, going on 25; 25 down.
- After grape, at her officers: carried 50, struck 5, going on 45; 27 down.
- After grape, then rallied and again: carried 60, struck 15, going on 25; 25 down.
- Muskets alone, from the tops: going on 100; 33 down.
- Grape alone: going on 100; 34 down.

**When she boards us** (20 seeds, of 100):

- Nothing done: lost 55, parted 40, she strikes 5; 49 of ours down.
- Pikes on the quarterdeck: lost 55, parted 45; 61 down.
- The same, and grape held: lost 30, parted 60, she strikes 5, going on 5; 62 down.
- Grape held, and lying down: lost 30, parted 55, she strikes 15; 47 down.
- Grape held, and help sent: lost none, parted 75, she strikes 25; 74 down.
- Grape held, lying down, and help sent: lost 5, parted 65, she strikes 30; 59 down.
- By where they gather: lost none, parted 90, she strikes 10; 68 down.
- And following them back: lost none, carried 50, she strikes 20, parted 30; 48 down.

**How far to trust these.** With 20 seeds a difference of less than about 30 in 100 is not to be relied on. Few of the plans above are further apart than that.

- *Large enough to stand:* sending help keeps the ship, where doing nothing loses her in about half. Following them back takes her in half. A rally after a beaten rush settles more than doing nothing does (60 against 25). Grape or muskets alone settle nothing within an hour.
- *Pointing the same way as before, and not proved by this run:* going in by both ends, and marines in the tops.
- *No longer so:* cutting clear after a beaten rush made her strike in 73, and now in 40. The rest get away. The two runs are of different lengths and the ships now part under sail and not by being set thirty metres apart, so the cause is not known.
- *Pikes alone* lose the ship as often as doing nothing. The 73 against 48 of the earlier run was most likely chance.

**Played from the page again (eleven plays, all to their end).** With real ropes it is better for a captain who acts: his fights end in three to ten minutes, and cutting, hauling in and keeping fast are now things he sees done. **For a captain who only keeps her fast it is as dull as before, and longer:** two of the plays went on for three to four and a half hours of the game's time. The clock runs through it, but nothing in it is worth having. This is not cured.

## B6, first: what the fight on deck still wanted (2026-12-31)

Four things were left wanting by the work above. This part was written before anything in the model was changed for it, except where it says otherwise.

### a. Why a ship already beaten does not give up when she is boarded

**The state of each ship when she was boarded,** set out from the accounts for the first time (James again, for the larger ships; the losses are of her whole company, before the rush):

- *Carried at the first rush.* *Cléopâtre*: 19 in 100 down; the captain and all three lieutenants; mizzen mast and wheel gone; 45 minutes. *San Nicolas*: 22; fore topmast gone, and foul of another ship; about two hours. *Ambuscade*: 21; every officer; mizzen mast and wheel; over an hour. *Fougueux*: 29; the captain
  dying; a full broadside at a hundred metres just before; nearly two hours. *San Augustin*: 27; mizzen mast and colours gone; her upper deck swept. *Thetis*: about 48; the captain, and all but three of the officers; on fire; "completely silenced"; over three hours. *Chesapeake*: 20 to 25; every officer on deck. *Frolic*: 53; both
  officers; unmanageable. *Reindeer*: 50; every officer. *Jeune-Richard*: 54. *Carnation*: 34; every officer. *Gamo*: 11, the captain. *Barbier*: 18, all her officers but one. *Virgen*: 13. The *Alcmène*, *Mamelouck*, *Maraudeur* and *Aimable-Nelly* had lost few.
- *Beaten off at the first.* *Thames* 15 in 100; *Blanche* 5; *Dido* 3; *Andromache* 2; *Mars* 7, the captain; *Leander* 16; *San Fiorenzo* 5; *Psyché* 25; *Cleopatra* 15; *Phoenix* 5; *Tonnant* 5; *Aigle* 18; *Centaur* 2; *Amethyst* 9; *Junon* 13, the captain and officers. The small ones: from none to 23, and 9 on the average.
- **So the losses tell the two kinds apart, and the officers.** About 25 in 100 against 10 in the larger ships. Officers were down in most of the first list and in two or three of the second. Masts and minutes go the same way, but they go *with* the losses, and I can't separate them. No rule is made for either.

**What was wrong in the set-up** (`scripts/boarding-cases.ts`), found by reading for the state and not for the outcome:

- **The *Warren Hastings* had struck** before the ships touched. James is plain: she hauled her colours down, and then fell foul of the frigate. She was no ship that still fought. She is taken out.
- *Cléopâtre*: her three lieutenants were down, and the case had only the captain. *Thetis*: her captain was dead, and the case had him standing.
- **Everybody was on the upper deck.** The case put all the fit men of a ship of the line, 480 of them, on her forecastle, waist and quarterdeck. In a frigate about half the people serve guns on the deck below (the game's own quarter bill: 130 of 264 in the *Apollo*). In a two-decker it is about two in three (ESTIMATE, from two gun decks). A brig has no such
  deck, and that is one reason why the small ships came out right and the large ones too hard. *The change:* those on deck are half in a frigate or an Indiaman and 35 in 100 in a ship of the line. A third of those below come up a minute after the first man is over, by the rule for following (the four from each gun that Smyth gives, and `MUSTER_S`). The rule is the same for the beaten cases, and should make the model do worse there.

**What was wrong in the model.** One thing, and it is not a figure. `nerve.ts`, whose rules this fight says it uses, wears a group by the share of *its own men* struck since the action began, and by the ship's. The deck fight began every party afresh: it counted a party's own losses from the moment the ships were fast. So a crew that had lost a third at the guns went into the fight on deck as if each of its parties
were whole. *The change:* a party begins with the share of its own people already lost that the ship has (`Party.lost`). It holds for both sides, and for boarders too: men who have been cut up at the guns are slower to go. And men who make up a party again bring their own past with them.

*A look at it before the measure,* because it can be worked by hand. The *Carnation* had 34 in 100 down. By the rule as it was, 13 of her 47 on deck would stand; by the rule as it is in `nerve.ts`, 6. James: "not more than eight or 10".

**Tiredness** has one witness (Troude, of the *Didon*) and is not given a figure. **Masts** likewise.

**How it is checked.** All the cases above have now been read several times. The fresh ones are from another war: the American war of 1775 to 1783, and the wars before it, in G. W. Allen's *Naval History of the American Revolution* (1913) and Clowes, volumes 3 and 4. They were fetched and not opened. When the model is closed they are searched for boardings, set up by the rules of this plan, and run once.

**What came of it** (100 fights a case; first rushes beaten where beaten in truth, then carried where carried in truth):

- *Before anything:* small ships 69 and 46; large ships 91 and 28.
- *A party's losses from the first gun:* 66 and 44; 88 and 29. **It hardly matters.** It weakens the boarders as much as those who meet them. It stays because it is what `nerve.ts` says, and not for what it did.
- *And the set-ups corrected* (large ships only): 88 and 33. The *Ambuscade* and the *Chesapeake* are now carried in most fights. The *Cléopâtre* (14) and the *Fougueux* (12) still are not.

**How much of the gap is a gap.** These two figures are not meant to reach 100. In most of these fights either end was possible, and the record has only the one that came. What can be asked is whether as many are carried in all. Small ships: the model carries 38 in 100, the record 10 of 24. That agrees. Large ships: 19 in 100, against 8 of 23. By chance alone the record would lie so far off about one time in twenty.
So the model is probably somewhat too hard on boarders in large ships, and these cases cannot prove it. **No figure was changed to close it,** because no reason was found in the record that would not be a reason for the small ships as well, and those agree.

**The cases kept aside** (`ASIDE`, `npx tsx scripts/boarding.ts --aside`; run once, 200 fights each, nothing changed afterwards): six rushes of the American war. The *Margaretta* (carried in 24, and it was so), the *Bonhomme Richard* twice (beaten in 99 and 88, and it was so), the *Jack* (beaten in 46, and it was so), the *Flora* (beaten in 98, and it was so), and the *Nymphe* in her turn (carried in 34, and it was so).
Beaten where beaten 83, carried where carried 29, over all 79 beaten, where the record has 4 of 6. It is the same picture as before, from books that had no part in making it. Six cases prove little.

### b. A fight that stands still

**What they did in the record** when a rush had failed and the ships lay fast: they went on firing the great guns with the sides touching (*Blanche*, *Brunswick*, *Mars*, *Telegraph*, *Phosphorus*, *Briseis*, *Windsor Castle*), rushed again, or cut or threw off what held them (*Curieux*, *Antelope*); and it ended because one of them struck. In the two levels three of those four could not happen.

- **No great guns.** They have been silent while the ships are fast, but for one round of grape at a time into one place. When that place is empty nothing is fired at all.
- **Her captain did not strike as he would have at the guns.** `STRIKES` in `deck-fight.ts` says that it is `MOST_MEN` of `strike.ts`. That is the *cap*, the share past which nobody fights on. The rule itself is `BEATEN_MEN` times his resolve: 30 in 100 for a careful man and 42 for an eager one. So a captain who would have struck under the guns fought on to 60 in 100 because a rope held him.
  Men with the enemy among them did fight on past a third (*Reindeer*, *Dominica*), so the cap is kept while we are aboard her or coming. *The change:* with nobody aboard her, he goes by the rule he has at the guns.
- **Nobody decided anything.** *The change:* after five minutes with nobody of either in the other, the first lieutenant says that it cannot last, and what he would do. After ten (`STILL_S`, ESTIMATE) her captain acts: he sends his fullest body, once, if it will go and he likes the numbers, and otherwise he cuts everything and makes sail. The numbers are all the people he can see on our deck against all of his: an eager man wants as many, and a careful one twice as many (`WORTH_IT`, ESTIMATES).
- **Two faults showed when a dull fight was looked at from inside.** A lashing was passed forty-five times by nobody: our whole crew was below or down. It now takes hands on deck. And ninety Frenchmen stood in their waist for four hours without firing, because their guns bore on a place that was empty. A gun with nobody before it is now trained on the near end of the next place, and strikes a third as many there (`REACH`, from the ships' measures).

**What came of it:** a captain who only keeps her fast (12 fights) has a median of 12 minutes, and 42 at the longest. It was three to five hours. In 11 of the 12 the ships parted and went back to the guns.

### c. A deck with hardly anybody on it

The case is the *Carnation*, and James gives the reason in so many words. The *Palinure* was "greatly disabled" and had not meant to board. Then: "Finding that the British were not, as usual, ready to rush on board their vessel, the French took confidence, and became themselves the assailants." So yes: a crew that had been hurt, and that did not mean to come, came when it saw nobody ready. *The rule* (`EMPTY` in `deck-fight.ts`, one constant, and nothing happens if it is taken out): where the other deck has fewer than one man on the whole of it to four of theirs (hands at the braces counted), and nobody has fired on them for three minutes (ESTIMATES), a body of them goes over, and at a walk: by the rule for following, at a nerve of not less than `FLAGGING`.

### d. "Cut her clear", 40 where it was 73

**It was a fault, and an older one than the ropes.** At the guns a captain strikes by the men he has been *told* are down (`strike.ts`). When the ships parted, the fight on deck wrote her losses into her quarter bill and told her captain nothing. So he had seen thirty of his people fall beside him, and began to count from none. He needed forty more, and whether forty fell before the hour ran out was mostly luck. That is why so small a change as the ropes could move it so far.

It was found by trying each suspect alone, from the same fights (20 or 40 seeds). The order to load cramped, left on after parting, made no difference. The ships being under way and not hove to made none that 40 fights can show (21 against 24 of 40). Every "parted" was the hour running out, the ships still within gunshot. And when her captain was given his count, she struck in 36 of 40 with real ropes and in 35 of 40 with the stand-in ones.

*The change:* he knows what he saw, as a share of her people. He has borne that much, so he does not strike on the instant the ships part: he thinks of it when more fall.

### The levels' plans when all this was done

Forty fights each, in the hundred; two plans must differ by about twenty before forty fights say that they differ at all.

- **You board.** At once: carried 8, she struck 83, parted 8. At once and the second party after: carried 10, struck 70, parted 13, lost 8. After grape: carried 20, struck 80. After grape, over both ways: carried 45, struck 50, parted 3, lost 3. Marines aloft: carried 23, struck 78. Muskets at her officers: the same. Muskets alone from the tops: struck 93, with 37 of ours down.
- **She boards.** No order at all: struck 53, lost 38, parted 10. Pikes on the quarterdeck: lost 55, struck 35, parted 10. The same with the grape held: struck 83, lost 15. Lying down as well: struck 88, lost 13. By where they gather: struck 90, lost 3, parted 8. Following them back: carried 50, struck 50.

## B6 as built: an open-sea fight (2026-12-31)

`npm start hand-to-hand`, by name only. Two brigs of one class, half a mile apart, nobody hurt, her captain careful in six games of ten. `src/orders/laying-on.ts` and `src/cli/hand-to-hand-level.ts`.

- **From the guns to the deck and back.** While they are at the guns the deck fight sleeps and everything is the ordinary game. Grapnels are thrown by whoever means to board, when the sides are within a grapnel's throw. When something holds and a man could jump the gap, the deck fight begins, with each ship's people as they are then. Clear of each other again, the losses go back into the quarter bills and her captain has his ship. It may be done again.
- **Where you lie is what can cross.** The ways over are read from how the two hulls touch (`waysAsSheLies`), not from the order given. Laid on her quarter, amidships or on her bow, the master aims at that part of her; where she really touches is the sea's affair.
- **Her captain comes for you** (`mindsOf`), from within two cables, if so many of ours are down as he can see (one in six, or a mast gone) and he has the people for it: an eager man as many as we have, a careful one half as many again. An eager man will also come because he is losing at the guns. He tries for a quarter of an hour, and twice at most. The line of one in six was drawn before any measure, between the ships that were carried (about 25 in 100 down) and those that beat a rush off (about 10).
- **An eager captain who is not outnumbered no longer hauls off by reflex when you close him.** A careful one does.
- **The first lieutenant's opinion** (question 4): once, when you order her laid aboard, that it is too soon, if by his eye fewer than one in six of hers are down, she has her masts, and we have not half as many again. His eye may be wrong by three parts in ten either way. If you have not thought of it and he sees a quarter of her people down, he says once that we could.
- **You may be struck down.** On your own quarterdeck in the fight on deck you run the risk her captain runs on his. You are carried below, and the first lieutenant does what he would have advised, until you send up an order. An order to cut her clear given before you fell stands.
- **Asked what to do,** the first lieutenant names orders to give, and not the aim alone (`gunsAdvice`): the guns first, a berth to keep, grape as she comes, the moment to board, or hauling off when we have had the worst of it.
- **A ship with three in four of her people down is lost,** whatever her captain says (`NOBODY_LEFT`, ESTIMATE).
- **Left out:** you do not lead the boarders yourself (question 1). Her captain chooses no place to lay you aboard: he comes up on your quarter. He does not manage to lie alongside a ship that is hove to with no way on; he rakes her instead, which is no worse for him (mended in B7).

### What it came to

`npx tsx scripts/hand-to-hand.ts` fights it by four plans. At the guns our ship is fought by the coded captain's rules, and on deck by the first lieutenant's advice. Forty fights a plan, twenty with the first form of the code and twenty with the last:

- **With the guns alone:** she struck in 28, we were lost in 5, carried her in 1; the rest parted or were still going on. She laid us aboard in 7. About 55 of ours down.
- **Aboard at once:** **(Superseded: our guns were silent. "Measured again, with our guns firing", under B7.)** carried 12, struck 14, lost 12, parted 2. About 57 of ours down, and it is over in little more than half the time.
- **Aboard when a quarter of hers are down:** struck 30, lost 2, carried 1, the rest parted or going on. About 48 of ours down. Often she strikes before a quarter are down, so this plan boards in about a third of its fights.
- **Aboard when a sixth are down** (twenty fights, the first form only): struck 14, parted 5, carried 1. About 40 of ours down.

*How little this proves:* the first twenty and the second twenty differ by as much as the plans do ("at once" carried 3 and then 9). What does stand out is that boarding a fresh crew loses the ship in about three fights of ten, and waiting loses her in about one of twenty. That is the way the record points, and nothing was moved to make it so. **(Superseded with the figures for "at once": it is not so when our guns are firing.)**

### Six plays from the page alone

`./scripts/test.sh deck e2e-hand-to-hand` plays them; each presses only what the page offers. The guns, then boarding if told: she struck in 45 minutes, 18 of ours down. The guns alone: she struck in 42, 55 down. Aboard at once: we were lost, 74 down, after a second rush and a lull in which the French walked over to an emptied deck. Aboard on the bow with grape: she struck in 68 minutes, 85 down, the captain below for most of it. The fool, who hove to and held his fire: lost, 100 down. The captain who asked and did as he was told: she struck in 36, 35 down.

- **Was there something to decide all the time?** Alongside, yes, every half minute or so. At the guns there are stretches of ten minutes and more in which the master works round for a berth, and there the ordinary game's "next" carries him over.
- **Did he know what was going on?** By the words, yes. By the picture, less well: she often lies on the quarter, behind the captain's shoulder, and the view does not turn to her of itself. Struck down, he has no picture at all and reads what is sent down to him.
- **Mended because of the plays:** advice that named no order; an order to board that was dropped when the captain fell; a boarding given up with a grapnel already fast; a dead leader named as if he stood; orders sent up from the cockpit told out of their order; "no or so killed"; a ship of dead men that was said to have got away.
- **Found, and not mended here:** with gun crews made up from other hands, those hands can be struck twice over, and the count of killed and wounded can pass the ship's whole company (`putOut` in `rulings.ts`). Mended since (T297): `real-damage.md`, "A man is in one place".

## B7: how the captains judge it (2026-12-31, written before anything was built or measured)

In `hand-to-hand` only: the two `boarders` levels begin with the ships fast, and are measured as they are. B6 gave her captain a wish to board (`mindsOf`), by one line of numbers and by the truth with an error put on it. He has no fear, no choice once
the ships are fast, and nothing is taken from his guns. B7 is one module, `src/orders/boarding-mind.ts`, the same for either ship's coded captain. Every figure is an ESTIMATE.

**What he sees.** He looks every ten seconds. Within two cables, in clear air, he counts who stands on the other's open deck (a brig has no other), how many of them have muskets, and who falls while he looks. His count is wrong by up to a fifth either way, one draw for the
fight. He sees a mast or bowsprit gone, and her fire slackening. Within three cables he sees her captain carried below. Further off he has only what he last saw, and before that her size. What falls while he cannot see is not known to him. Of his own ship he knows what he has been told, and who has run below.

**What he weighs.** *Strength* is people, with a man who has a musket counted twice. That is all the "red coats" there is in it, and it will serve for soldiers (B8). Reasons for:

- *numbers:* half as strong again as she is;
- *shaken:* he has seen one in six of her people fall (B6's line), or she has lost a mast or her bowsprit;
- *slack:* her fire is half what it was, or a third of her guns are dismounted, or her captain is down;
- *losing:* his own loss is greater than hers by a tenth of a company.

An eager man wants one reason, a careful man two, and three if he is winning as he is. **Against, and enough alone:** he is the weaker (an eager man who is losing will go at three quarters of her strength, as the *Reindeer* and *Penguin* did); a third of his own people have run below; a sea of more than two and a half metres. There are no
other ships in the level, so "friends of hers are coming" waits for one that has them.

**What it costs him.** From 150 metres his boarders are called: three in ten of his people, as in B2, half of them from the guns, and his fire slackens by that. Until now they cost him nothing. They go back if he gives it up.

**What he fears.** He sees her come at him: her course and his will bring them within fifty metres in two minutes, or she is within eighty. If he would fight her on deck (an eager man when he is as strong, a careful one at half as strong again) he lets her come and calls his people to the rail. If not, he hauls off while he has two knots
and his masts. If he has not, or she is still within sixty metres after a minute and a half of it, he turns his broadside to her and has pikes at the rail when she touches. A man who knows himself the weaker by a quarter, and does not mean to board, keeps two cables off with his guns.

**Once fast.** The captain who wants it keeps her: a lashing of his own, and grapnels again if she breaks loose. The one who does not has everything cut at once and makes sail. Hands get to a rope in about ten seconds (6 a minute), three tenths of that under muskets told at it, and not at all where our people hold that part of his deck. Until now a boarded captain's people cut
only by chance, once in ten minutes.

**A ship hove to.** B6 found that he cannot get alongside one. The master's way is Steel's for a ship *under way*: her course, her speed, up from astern, on her weather side. A stopped ship has no speed to match, and he loses his own while he tries. For a stopped enemy he is to run in on the side he is already on, at her quarter or her waist, with two knots or less at the end. It is the same master for both ships.

**Told to the captain:** that she comes; that her people have left her guns for it; that she will not have us; that they are waiting at the rail; that they are cutting. Each once.

**Measured** by `scripts/hand-to-hand.ts`, forty fights a plan as before, and forty in which both captains judge for themselves, against the same with neither thinking of it. **What the record would lead one to expect,** and is not to be fitted: he who chooses to board is mostly beaten at the first rush; a ship that can steer with sea room
mostly avoids it; losing at the guns, numbers, and finishing her are why it is chosen.

## B7 as built, and what it came to (2026-12-31)

As written above, in `src/orders/boarding-mind.ts`, with `minds` in `laying-on.ts` to make him look and `hers` in `boarding-ropes.ts` for the ropes. No figure was moved after the first measure. What differs from the plan:

- **A bowsprit foul over the other's deck is a way across.** It was not in the plan. A ship that ran her bowsprit over the other's stern lay there held for ten minutes and more, four or five metres off, and nobody could cross, because the sides did not touch. Now the fight on deck begins there too, whoever meant it.
- **He comes round to her quarter first, when she lies stopped,** and runs in from there on her own course. To run straight in from where he was, as the plan had it, took him past her at three knots and more. Under her lee he cannot edge up to windward, so he lies close there and she drives down on him. If touching her throws him into the wind's eye he boxes off and begins again.
- **He weighs whether to let her come at every look,** and not every ten seconds, because at eighty metres ten seconds is long.
- **Our first lieutenant still goes by his own rule** (`shaken`, `chance`), and not by this one.
- **The `boarders` levels are unchanged,** and so are their figures.

### An enemy lying hove to

Twenty-four trials, she beginning 300 metres off all round us, and we doing nothing about it: alongside within forty minutes in 17 before and 23 now; within a quarter of an hour in 11 before and 14 now. From right ahead the old way was the quicker, when it touched in passing.

### Forty fights a plan, with it and without it

`npx tsx scripts/hand-to-hand.ts --seeds 40`, and the same with `--without`, where nobody thinks of boarding but the player's plan. "Lost" is our ship.

- **The guns alone.** With: she struck in 36, we were lost in 4. Without: 34 and 6. She meant to board in 34 cases, gave it up in 24, and got alongside in 2; both rushes were beaten. About 42 of ours down, 41 without.
- **Aboard at once.** **(Superseded: our guns were silent. "Measured again, with our guns firing", under B7.)** With: struck 22, carried 10, lost 7, parted 1; about 51 of ours down. Without: struck 12, carried 7, lost 21; about 63 down. Before B7, with her old captain: struck 15, carried 6, lost 19; about 62 down.
- **Aboard when a quarter of hers are down.** With: struck 34, lost 4, carried 1, parted 1. Without: struck 33, lost 4, carried 2, parted 1. About 41 and 38 down.
- **Each captain by his own judgement.** With: struck 30, carried 6, lost 4; about 33 of ours down, 42 minutes in the middle. We boarded in 16 and she in 2. Without (it is then the guns alone): struck 34, lost 6; about 41 down, 53 minutes.

**What made boarding at once so much less dangerous** (superseded too, with the figures it explains) is that he cuts. The same forty fights with everything but his answer once fast: struck 17, carried 7, lost 16. A captain who wants to be rid of us rids us of him as well, before his people can follow ours back. It may be thought that he throws away a winning fight.

### Beside the record

- **A ship that can steer mostly avoids it.** She meant to board us 34 times at the guns and touched twice. The record has some 18 refused by the helm, and counts no failures that nobody wrote down.
- **The first rush.** Of the record's 72, 27 succeeded (38 in 100), 17 of them on a crew already broken. Here what can be counted is times alongside, with every rush made in each: on a fresh crew at once, 10 of 47 carried (21 in 100); by the captains' own choice of the moment, 6 of 16 (38 in 100). The last is few, and proves little.
- **Beaten, and then carried himself.** The record has 6 of the 45 beaten rushes (13 in 100). Here at most 7 of the 37 times that we did not carry her (19 in 100), and before B7 at most 19 of 41 (46 in 100): at most, because a ship lost to the guns afterwards is counted in it. This is the plainest gain, and nothing was moved to get it.
- **Too rare here:** the ship boarded by a weaker enemy who is losing. He tries it, and seldom gets there in the open sea.
- *How little it proves:* by B6's reckoning twenty fights differ from the next twenty by as much as most of these plans do. Only "at once" stands out.

### His mind, held (2026-12-31, after the figures above)

The question was whether he dithers. He did, and it is mended. The figures are for the forty fights with the guns alone, each ship by the coded rules.

**Before the mend.** He set out to board 34 times. He gave it up 24 times, in 20 of the 40 fights, twice in four of them. What ended those 24:

- *His time was up* (a quarter of an hour): 13.
- *He thought himself the weaker:* 10. Seven of these came within three minutes of setting out, and two after 20 seconds. In one the odds he reckoned had gone from 0.83 to 0.84, so nothing was worse. What had changed was that a man or two of ours was seen to fall, and "I am losing" was no longer true by a hair. This was the fault.
- *The ships were too far apart:* 1.

**The mend.** He acts on what he sees only when he has seen it at two looks running, ten seconds apart, which is an alarm's time to think. Once he comes, a reason that is gone does not turn him back. He turns back if he is the weaker and the odds are a tenth worse than when he set out, or if a third of his people have run below and a tenth of them since then. Whether he lets us come, and whether he keeps out of our reach, change in the same way, by a tenth.

**After it.** He set out 30 times and gave it up 17 times, in 14 fights, twice in three of them. The shortest he held it before giving up was three and a half minutes, and half of them were a quarter of an hour or more. Six times he got fast to us, where it was two. The other seven times the fight ended while he was still coming. What ended the 17:

- *His time was up:* 13. He made 4.8 knots on the average of these and we made 4.4. He was within a hundred metres in ten of them, and within twenty in four, but could not lie there while we turned. This is being outsailed, or near enough, and not dithering.
- *The weaker:* 4, the soonest after three and a half minutes. In each the odds had gone down by more than a tenth.
- *His own people run below, the sea, or losing sight of us:* none. *The ships drawing apart:* none by itself.

`npx tsx scripts/hand-to-hand.ts` prints at the end of each line how long he held each intention and what ended it.

**The same plans with the mend,** forty fights each (all superseded by "Measured again, with our guns firing", below; the ones in bold were wrong and not only old):

- *The guns alone:* struck 36, lost 4 (as before it). About 45 of ours down. She boarded us in 6, and was beaten in all of them.
- *Aboard at once:* **(Superseded: our guns were silent. "Measured again, with our guns firing", under B7.)** struck 23, lost 10, carried 7. About 57 down.
- *Aboard when a quarter of hers are down:* struck 31, lost 5, carried 3, parted 1. About 42 down.
- *Each by his own judgement:* struck 34, lost 3, carried 3. About 40 down. We boarded in 10 and she in 2.

None of these differs from the figures above by more than chance would. They do take something from what was said beside the record. Boarding at once now carries 7 of 45 times alongside (16 in 100, where it was 21), and of the 38 times that we did not carry her at most 10 were lost afterwards (26 in 100, where it was 19, and the record has 13). That is still well under the 46 in 100 before B7.

### Measured again, with our guns firing (2026-12-31, after B8)

Three things were put right first. Two are in the game and one was in the measure.

- **Her marines fire on us** between the ships, as ours do on her. Until now no other ship's ever had ("Found", under B8).
- **A body of men tires by the share of it that fights,** and not by the clock.
- **Our guns were silent in every fight measured as "aboard at once".** The script took our captain's place before he had told the guns anything, and nobody ran them out. The ship ran in under her fire without a shot, and began to fire only when the ships were fast. It has been so since B6. Whoever plays the level gives that order himself, so this was never in the game. Now the script says "run out the guns, fire as they bear" as she bears down. No other plan was touched by it: in those the coded captain has given the word before anybody boards.

Forty fights a plan, on the same seeds as before. The old figure is in brackets, from "The same plans with the mend".

- *The guns alone:* struck 36, lost 4; 43 of ours down; 60 minutes. (36 and 4; 45; 56 minutes.)
- *Aboard at once:* **struck 33, carried 6, lost 1; 26 down; 20 minutes.** (23, 7 and 10; 57; 37 minutes.)
- *Aboard when a quarter of hers are down:* struck 36, carried 1, lost 3; 43 down; 62 minutes. (31, 3 and 5, parted 1; 42; 60 minutes.)
- *Each by his own judgement:* struck 35, carried 3, lost 2; 41 down; 43 minutes. (34, 3 and 3; 40.)

And with `--without`, where her captain neither comes at us nor fears us. The old figures are those of "Forty fights a plan", above:

- *The guns alone:* struck 34, lost 6; 41 down. (The same.)
- *Aboard at once:* **struck 30, carried 10, lost none; 26 down; 28 minutes.** (12, 7 and 21; about 63.)
- *Aboard when a quarter are down:* struck 34, lost 4, parted 2; 41 down. (33, 4, carried 2, parted 1; about 38.)

**So the two mends in the game changed little, and the silent guns changed everything.** With both mends and the guns still silent, "at once" is struck 19, carried 4, lost 17, with 67 of ours down.

**What it says now. To run straight in at her with the guns firing is the best plan of the four:** a third of the time, and about seventeen fewer men. But it is not boarding that does it. In 40 fights we got alongside in 23, after 15 minutes, with 19 of ours and 23 of hers down by then. In the rest the fight was over before we touched, and in all but one of those at most she had struck. She is mostly beaten by guns fired from very near, while her captain is turning away from us. I have not measured a captain who comes as close and never boards. That is what would show what the boarding itself is worth.

**Beside the record** what was said above falls with the figures. She is carried now in 6 of 24 times alongside (25 in 100; the record's first rushes 38 in 100, and 17 of its 27 were on crews already broken).

**The two `boarders` levels,** where the ships are fast from the start, hardly move. Forty fights each, in the hundred, the figure before the two mends in brackets.

- *You board.* At once: carried 8, struck 85 (8, 85). The second party after: carried 10, struck 78, lost 10 (10, 78, 8). After grape: carried 23, struck 78 (20, 80). By both ends: carried 48, struck 50, lost 3 (45, 53, 3). Marines aloft: carried 25, struck 75 (23, 78). At her officers: the same. Muskets alone: struck 95 (95). At once, rallied and again: carried 10, struck 85, lost 3 (10, 88, 3). After grape, rallied and again: carried 28, struck 73 (25, 75). Beaten, then cut clear: carried 8, struck 85 (8, 88).
- *She boards.* Nothing: lost 35, struck 65 (38, 63). Pikes on the quarterdeck: lost 53, struck 45 (55, 43). Grape held as well: lost 15, struck 85 (the same). And lying down: lost 10, struck 90 (13, 88). And help sent: lost 10, struck 90 (the same). All three: lost 8, struck 93 (10, 90). By where they gather: lost 3, struck 95 (the same). Following them back: carried 48, struck 48, lost 3 (50, 48, none).

**Against the accounts** (`scripts/boarding.ts`, 200 fights each) weariness changes nothing: beaten where beaten in truth 65 in 100 and carried where carried 45, where it was 65 and 43; in the larger ships 89 and 33, as before.

**Golden:** `boarders` and `boarders-repel` changed. `hand-to-hand` did not, and nor did any other of the 43. No script in `test/support/boarders-scripts.ts` needed another seed.

**One fight, as the player has it** (seed 5; he keeps her a cable off, fires as they bear, and turns when the master does):

- *09:42.* The *Hermine* opens fire, having raked us across the bow. *09:46 to 09:48:* "A good many men down, sir!", twice. We are in stays, with hardly any way on.
- *09:48.* "She's bearing down on us, sir, and she's not coming to bring her guns to bear. I think she means to board." She is 140 metres off. He orders grape, and men told off to repel boarders. Within the minute: "They're coming away from her guns, sir, and there's a crowd in her waist with cutlasses."
- *09:50.* We have gathered way and are turning from her. Her grape sweeps our deck.
- *09:51.* "She can't get hold of us yet, sir. Her boarders are still in her waist, and her guns are the more short-handed for it."
- *09:52 to 10:02.* She follows us round and rakes us across the stern once. Our guns lose their crews one after another. Men are falling on her deck too.
- *10:03.* "She has given it up, sir. She couldn't get alongside us. They're going back to their guns."
- *10:13.* She comes again, from 230 metres: more of ours are down, and our fire has slackened. *10:15:* her boarders are up. *10:18:* she can't get hold of us yet. *10:21:* she rakes us across the stern again.
- *10:33.* "There's nobody left to fight her with, sir." She has beaten us with her guns, still trying to come alongside.

Before this the player was told at 09:48 that she would be into us "in a minute or so", and then nothing more of her boarders till 10:03, when she had given it up for no reason that he was told. That would have looked like dithering, or like a fault. The line at 09:51, and the reason at 10:03, are new.

### Beside the plan of the opposing captain

`the-opposing-captain.md` was read through only after B7 was built. What did not agree with it:

- **What he may know. Mended.** He took her place from the truth. Now he has it from what his own ship knows of her (`sightOf`), like the rest of his rules. He does not set out for a ship he can't see, and he gives it up when he loses her in fog.
- **Time to think. Mended:** the ten seconds above.
- **A plan is held while nothing changes. Mended,** as above.
- **His decisions are kept on record** (`Captain.decided`), with what else he might have done. This one is not. The god view shows how he weighs it now, and `BoardMind.why` has why he last gave it up. Owed, if his fights are ever to be labelled.
- **He draws among his choices by their weights.** For boarding he does not: the same sight gives the same answer. The chance is in his eye for numbers, which is drawn once a fight. Left so.
- **The live captain (Jev and Claude) is not offered boarding.** The coded rule decides it over his head, and puts by any question he has been asked. In the sham fight, which `--live-captain` is meant for, nobody boards and it does not matter. But nothing stops anybody starting `hand-to-hand` with it. Before it is used there in earnest, "board" must be one of his plans (`planOptions` in `captain.ts`, `PLAN_WORDS` and `PLAN_NOTES` in `brief.ts`), with the facts of `factsFor` in his brief, and labels got for it. That needs the user's rulings, and paid calls.
- **Two rules for much the same thing.** A chase that does not gain is given up after ten minutes and ten more; this one after fifteen. Whether he is losing is reckoned here from men and guns by what he can see, and there from the umpires' rulings. Left apart on purpose: his other rules must not change, and these are measured.
- **The least distance he keeps from her** (half a cable) does not hold when he would sooner fight her on deck, or can't get away. That is meant.

### Found, and for the user

- **Should he keep us when our rush is broken?** Settled 2026-12-31 by the coordinator: left as it is.
- **She gives up two attempts in three.** Answered by the measure above. It was partly dithering, which is mended. The rest is that she can't get alongside a ship that keeps turning.

## B8: how it is to be built, and its figures (2026-12-31, written before anything was built or measured)

**What they are.** Soldiers carried in a ship who are no part of her company: from none to sixty, ours by `--soldiers`, hers by `--her-soldiers`, in `hand-to-hand` and the two boarders levels. They are kept apart from the quarter bill (`Vessel.soldiers`, `src/orders/soldiers.ts`), absent when there are none, so that a ship without them is to the last bit the ship she was. They serve no gun, haul on nothing in action and stand in for nobody. Their dead and hurt are never counted among the ship's own.

**Where they are, at the guns.** One of three places, by order, and it takes time to change it.

- *Below.* Out of the way and out of sight. Only a ball that comes in under the deck finds them.
- *On deck, lying down* behind the bulwark. In the way of everybody who works the ship.
- *At the rail*, with their muskets. In the way, in full view, and in the way of everything that comes.

**In the fight on deck** they are one more party (musket and bayonet), led by their own officer. They may fire from the rail, stand somewhere on our own deck, or go over: ahead of the boarders, after them, or by another way, as they are told. Her soldiers stand where the widest way comes aboard her, help whoever is attacked, and follow her boarders when she is the one who boards.

**The figures.** All are ESTIMATES, and none is to be moved after the measure.

- *Struck by round shot and grape at the guns.* A soldier standing on deck is as likely to be struck by a ball as a seaman is, so sixty more in a ship of a hundred and twenty add half as many again to what each ball does. They do not shield the seamen. Lying down, a fifth of that, which is what grape on deck has already (0.04 for 0.2). Below, half of what the game gives a ball between decks, for they are sitting.
- *In the way.* A brig's deck between the guns' slides is some ninety square metres. Sixty men lying down cover sixty of them, but not where the ropes are led if their officers have any sense. The guns and the braces are slower by 0.3 of the soldiers' number over the ship's: fifteen in the hundred for sixty. It is a guess between nothing and the third that the bare area would say.
- *Up and down.* Two hatchways, and a man with a musket up each ladder in a second and a half; then a quarter of a minute to form (`FORM_S`). Sixty take a minute. Lying down and standing up take no time that matters.
- *At the rail.* A man to a metre in two ranks: twenty to each of a deck's three parts, all three at the guns, and as many as lie against the other ship when they are fast. The rest load. They shoot by the marines' tables.
- *A rolling deck.* With each metre of sea they do fifteen in the hundred less of whatever is done standing: shooting, the bayonet, and getting over a rail. Never less than half. Twice as many of them as of seamen fall between the ships. In this level's sea that takes away most of what a bayonet is worth over a cutlass.
- *Seen.* On their feet, whoever can see men on that deck sees them and their muskets, and her captain counts each for two as he does marines. Lying down, the bulwark hides them from her deck at any distance, and from a man thirty metres up her mast until she is within a hundred metres: a bulwark of a metre and a half hides five metres of deck from him there, and sixty men need about that. Below, never.
- *Her captain with soldiers of his own* knows that he has them. He keeps them below till the ships are a cable apart, lying down till they are within half a musket shot (90 m), and then at the rail. Our first lieutenant does the same when the captain has been carried below and has said nothing.
- *Nerve.* Hers are ordinary troops. They wear as any party does. Ours are royalists, who may expect to be shot. The plan says that their nerve will not break, so they do not: they flag, and then they go no further and fight no worse. **I doubt this figure most.** The men who came ashore at Quiberon had the same to expect. The fort there was given up in a night, and six thousand were taken. So every fight with ours is to be measured a second time with ordinary men in their place.
- *When a ship gives up.* On deck, the share of her people that is down or below is reckoned on everybody aboard, soldiers and all. At the guns it is the ship's company alone, for soldiers cannot fight her guns.

**The orders.** "Soldiers below." "Soldiers on deck" (they come up and lie down). "Soldiers to the rail." "Soldiers, fire at her waist." "Soldiers over", "soldiers to her forecastle", "soldiers to the quarterdeck" once she is fast. Without soldiers aboard "the soldiers" are the marines, as they are now.

**What I expect,** so that it can be held against me. Shown at the rail from the start, sixty muskets will make her captain keep his distance, and there will be fewer boardings and not more. Kept out of sight, they should carry her in perhaps half the fights in which we get alongside at once, and they will pay for it at the rail. I do not expect boarding at once to cost fewer men than the guns alone.

## B8 as built, and what it came to (2026-12-31)

`npm start hand-to-hand -- --soldiers 60 --her-soldiers 30`, and the same options on `boarders` and `boarders -- --repel`. They are kept in the game's header, so a game with soldiers replays. Without them nothing changed when it was built: all 43 golden scenarios were the same to the last bit.

**Is boarding at once the smart way, with sixty soldiers? Yes.** She was taken in 40 fights of 40, in 19 minutes, with 23 seamen and 6 soldiers down. The guns alone took her in 37 of 40, in 47 minutes, with 37 and 3 down. **But the soldiers are not the reason.** With none aboard, boarding at once took her in 39 of 40, in 20 minutes, with 26 down. What wins is to run straight in with the guns firing.

**The first answer given here was no, and it was wrong.** Our guns were silent in every "at once" fight that was measured ("Measured again, with our guns firing", under B7). The right figures come first here. The old ones stand after them, marked, for they do say what happens to a ship that runs in without firing.

### Aboard at once, measured again

Forty fights each, on the same forty seeds as everything else here. *Alongside* is in how many fights the ships touched. The last men are those down before that.

- *No soldiers:* struck 33, carried 6, lost 1. Seamen 26. 20 minutes. Alongside in 23, with 19 seamen down.
- *Thirty of ours:* struck 28, carried 12. Seamen 23, soldiers 4. 22 minutes. Alongside in 21, with 14 and 1.
- *Sixty of ours:* struck 30, carried 10. Seamen 23, soldiers 6. 19 minutes. Alongside in 20, with 21 and 1.
- *Sixty of ours, thirty of hers:* struck 34, carried 6. Seamen 28, soldiers 8, hers 9. 17 minutes. Alongside in 25, with 21 and 2.
- *Ordinary men in their place:* thirty, struck 30, carried 10; sixty, struck 30, carried 10; sixty against thirty, struck 36, carried 4. The losses are the same to a man or two.
- *Sixty shown at the rail from the start:* struck 36, carried 4. Seamen 17, soldiers 7. 20 minutes. Alongside in 11.

None lost with soldiers aboard, in 280 fights. What stands out:

- **Soldiers help once the ships touch, and that is not often.** She is carried in 10 of 20 times alongside with sixty, and in 6 of 24 without. But in half the fights she has struck before.
- **It makes no difference here whether they never break.** They are seldom at it long enough.
- **Shown at the rail they keep her captain off,** as I had expected: alongside in 11 and not 20. He hauls away, and is beaten by the guns as he goes. It is no worse for us.
- **It takes less than half the time of the guns alone, and costs a quarter fewer men** with sixty aboard (29 against 40), and two fifths fewer with none (26 against 43).

### The first measure

**Every line that says "at once" here is superseded:** our guns were silent till the ships touched. The other lines stand.

Forty fights each, on the same forty seeds. *Struck* is her surrender at the guns or after them, *carried* is her deck taken, and *lost* is ours. The men are the average of a fight, killed and wounded together. The minutes are the middle fight's.

**No soldiers.**

- *The guns alone:* struck 36, lost 4. Seamen 43. 60 minutes.
- *Aboard at once* (superseded): struck 18, carried 5, lost 17. Seamen 66. 37 minutes.
- *Aboard when a quarter of hers are down:* struck 36, carried 1, lost 3. Seamen 43. 62 minutes.

**Thirty of ours.**

- *The guns alone:* struck 34, carried 3, lost 3. Seamen 39, soldiers 3. 53 minutes.
- *At once* (superseded): struck 4, carried 26, lost 10. Seamen 48, soldiers 13. 37 minutes.
- *A quarter down:* struck 35, carried 1, lost 4. Seamen 42, soldiers 3. 61 minutes.

**Sixty of ours.**

- *The guns alone:* struck 37, lost 3. Seamen 37, soldiers 3. 47 minutes.
- *At once* (superseded): struck 4, carried 27, lost 9. Seamen 52, soldiers 20. 37 minutes.
- *A quarter down:* struck 35, carried 1, lost 4. Seamen 41, soldiers 7. 64 minutes.

**Sixty of ours, and thirty of hers.**

- *The guns alone:* struck 30, carried 5, lost 5. Seamen 43, soldiers 9, hers 4. 54 minutes.
- *At once* (superseded): struck 8, carried 19, lost 13. Seamen 54, soldiers 22, hers 11. 33 minutes.
- *A quarter down:* struck 34, carried 2, lost 4. Seamen 44, soldiers 10, hers 6. 50 minutes.

Nobody parted for good in any of these. Where she is *carried* with the guns alone, it was she who boarded, and our people followed hers home.

**The same with ordinary men in their place,** whose nerve breaks as anybody's does. Only "at once" differs by more than chance would, for only there do they fight hand to hand often.

- *Thirty, at once* (superseded): struck 9, carried 20, lost 11. Seamen 52, soldiers 9.
- *Sixty, at once* (superseded): struck 9, carried 18, lost 13. Seamen 53, soldiers 17.
- *Sixty against thirty, at once* (superseded): struck 13, carried 13, lost 14. Seamen 57, soldiers 21.

**Sixty shown at the rail from the start, at once** (superseded): struck 12, carried 19, lost 9. Seamen 52, soldiers 27.

*How little it proves.* With forty fights, a difference of six or so in a count may be chance. What was said here of boarding at once is withdrawn, but for one thing: once the ships are fast, soldiers carry her where seamen do not.

### Why it is so

- **Near is where the guns do their work.** Running in, both ships fire from shorter and shorter range, and in this level neither was hurt when it began. The coded captain fighting with the guns alone keeps his distance and takes three times as long over it.
- **She turns away.** Her captain sheers off from us in 26 to 40 fights of 40, once we are upon him, and his guns bear on us the less for it.
- **On deck it is the way over that counts, and not the number waiting.** Ten to twenty-five men a minute can cross. The thirty and the sixty carry her equally often.
- **A ship that runs in without firing pays for it.** With our guns silent (the first measure) half of the loss was before the ships touched, 27 seamen of 52, and in nine fights of forty we were lost.

### Beside the record

- **Soldiers do carry ships that were winning.** The *Bayonnaise* had thirty, was losing, and took a frigate of greater force at the first rush. It cost her 60 of some 250, and the *Ambuscade* 46. Our thirty, at once: 61 of 151, and 22 of hers. The cost is of the same order or somewhat harder on us. She crossed by her own bowsprit after an hour at the guns, and not at once.
- **Soldiers do not make it sure.** The *Eagle* and the *Lodi*, with soldiers in the French ship, beat off every rush of either side. The *Neptune* had 270, and the *Hazard*, a sloop, beat off several rushes and took her, with six wounded. The game has no numbers like those, and our captains with soldiers do better than the record's.
- **A crowd waiting to go over is a mark for grape.** The *Amethyst*'s broadside at touching caught the *Thetis*'s soldiers and seamen gathered to leap. Here the same crowd loses a fifth as many while it lies down.

### What I expected, held against me

- *That they would carry her in perhaps half the fights in which we got alongside at once.* It is 10 of 20 with our guns firing. (With them silent, 27 of 42.)
- *That soldiers shown from the start would keep her off, and there would be fewer boardings.* It is so: 11 fights and not 20.
- *That boarding at once would not cost fewer men than the guns.* **Wrong.** It costs a quarter fewer.

### What this means for mission 3

The hope was that to close and board as quickly as possible, with fifty or sixty fresh soldiers, would be the way to win quickly and with few losses. The figures bear it out, as a plan. They do not bear out the reason given for it: it wins as well with no soldiers, because it brings the guns close. So in this fight a captain who runs straight in will find it the smart way whether or not he thinks of the soldiers. If the mission is to make the soldiers matter, it must be somewhere the guns can't settle it first. To begin near, or with a topmast gone, does not do that ("B8, measured further").

### Found

- **A body was tired by the clock and not by its work. Mended, in every fight on deck** (first only where there were soldiers; everywhere since the coordinator's answer to question 9). Three soldiers on her quarterdeck, with the rest waiting behind them to cross, wore out a hundred Frenchmen in a quarter of an hour, who then ran below with five men hurt. It had never shown, because nobody else goes on at such odds. Now a body tires by the share of it that fights at once. This was changed before the forty fights were measured, and it told against the soldiers.
- **Another ship's marines never fired on ours. Mended, in every fight that has `--boarding`** (the same). The list of enemies in sight leaves out our own ship when it is another ship that looks. So in B5, B6 and B7 her marines did not fire between the ships at all. It matters little when our guns are firing.
- **The measure of "at once" had our guns silent,** from B6 on. It was found only when a new measure was being written and the script was read for who gives the guns the word. The script printed our losses before the ships touched and not hers, which were none; it is to print both.
- **Sixty is not better than thirty,** except that more are left at the end.

### Where it is

- `src/orders/soldiers.ts`: where they are, how long it takes, what finds them, who sees them, and the party they make. `Vessel.soldiers` holds them, and it is absent when there are none.
- The fight on deck knows them by `Party.embarked` and `Party.stands`; a deck's `troops` and `troopsDown` keep their losses apart. `boarding.ts` puts them into the fight (`comeUp`) and sends them (`sendSoldiers`).
- `soldiersAtTheGuns` in `laying-on.ts` places hers, and ours when the captain is below. The first lieutenant sends them after the boarders (`lieutenantFights`).
- The orders are `readTroops` in `src/command/boarding-orders.ts`, and the answers `soldiersTold` in `src/cli/boarding-deck.ts`.
- `npx tsx scripts/hand-to-hand.ts --seeds 40 --soldiers 60 [--her-soldiers 30] [--ordinary] [--shown]` measures it. The god view says where they are.

### On the deck page

Nothing was drawn for this. Once the ships are fast ours appear in the fight in the blue coat of the French soldiers, because the page has only that one dress for soldiers. Wanted: a dress of their own, in both views; and the men on our deck and at our rail while the ships are still at their guns, for the page is sent the bodies of men only once she is fast (`PovFrame.fight`). The second is the larger piece: `deckSeen` would have to say it at the guns too, and the figures would have to share the deck with the gun crews already drawn there.

## B8, measured further: what is to be measured, and the one new figure (2026-12-31, written before it was measured)

Asked for by the coordinator, for the user's choice about mission 3. All of it is *aboard at once* with sixty of ours, against a ship with no soldiers and against one with thirty, forty fights each. No rule of play is changed by any of it, and no default.

**Four other beginnings** (`scripts/hand-to-hand.ts --start`). Each is the open-sea fight with something altered by the script before the first step.

- *A cable off* (`cable`): she bears as she always does, at 185 metres and not 766. Both are under way and at quarters, as they might be after false colours or out of fog. She is not surprised in any other way, for the game has nothing that says so.
- *A cable off, the soldiers hidden* (`hidden`): the same, and ours stay below until she is fast. Her captain never sees them. They then need a minute and three quarters to come up and form, for that is what sixty men and two ladders take.
- *At anchor* (`anchor`, and `anchor-near` from a cable off): she rides to one anchor in eight fathoms with her sails furled, and her people begin to clear for action when the fight begins and have done it in three minutes. She does not cut or make sail. She serves her guns as they bear. Her captain cuts us loose or keeps us by his own rule once we are fast.
  What the game does *not* have: people taken by surprise on deck. If we are fast to her before the three minutes are up, the fight on deck finds them at their stations all the same. So those fights are too hard for us, and they are to be counted.
- *A topmast gone* (`topmast`): from the usual distance, the fore topmast in twenty fights and the main in twenty.

**Slower to break** (`--slower`). The royalists are to be tried as men who give way later than ordinary men, and do give way. The figure is one band above ordinary on the scale that every crew in the game has: likely to break with half their number down, where ordinary men do at a third, and each shock two thirds as likely to break them. No new figure is made. The cases:

- *For more than ordinary: Menin, 30 April 1794.* The *Loyal-Émigrant* was in the garrison. They could expect to be put to death if they were taken, so the garrison cut its way out through the besiegers by night with that battalion leading. It lost 92 killed and 87 wounded, and got through ([Wikipedia](https://en.wikipedia.org/wiki/Battle_of_Mouscron); Fortescue, [*British Campaigns in Flanders*](https://www.gutenberg.org/ebooks/67310), has the reason and the sortie, and not the losses). I have not found the battalion's strength, so I can't say what share that was. If it was four or five hundred, it was near two in five.
- *For more than ordinary: Bois-le-Duc, October 1794.* An émigré regiment in the garrison asked leave to cut its way out sooner than be given up with the place, and was refused (Fortescue).
- *Against "never": Quiberon, July 1795.* The same fear, and a worse result. On the 16th the attack broke up when its guns were met and d'Hervilly was struck ([French Wikipedia](https://fr.wikipedia.org/wiki/Exp%C3%A9dition_de_Quiberon)). On the night of the 20th deserters among them gave up the fort ([Émigré Armies](https://emigrearmies.blogspot.com/2015/02/expedition-to-quiberon-junejuly-1795.html)), and next day the field force was driven to the beach and laid down its arms. But more than half of that force, 2,848 of 5,437, were republican prisoners of war enlisted in England (the same article), and M. de Kergoat's men are not.
- *Against "never": the émigré corps of the winter of 1794,* most of which Fortescue calls "simply frauds".
- *At sea, against both: the *Neptune*, 12 August 1798.* 270 soldiers in her, and she struck to a sloop with 20 to 30 down. Those were ordinary troops on passage.
- *The band itself* is `morale-in-action.md`, section 6: good crews 40 to 60 in the hundred, ordinary 25 to 40.

*Where it is measured:* from the usual beginning, and from a cable off as well, where the ships touch more often and there is more fighting on deck for it to show in.

So the fear of being shot made such men go forward where there was a way through and officers whom they followed. It did not make them stand when their leader fell or their front gave way. One band is what that will bear. Two would be past the best crews on record.

### What came of it

Forty fights each, *aboard at once* with sixty of ours and our guns firing. The men are killed and wounded together, the average of a fight; the minutes are the middle fight's. *Alongside* is in how many fights the ships touched, after how long on the average, and who was down by then. No ship parted for good, and no figure was moved.

**From the usual beginning** (for comparison, from "Aboard at once, measured again"):

- *Against none:* struck 30, carried 10, lost none; 19 minutes; 23 seamen and 6 soldiers down. Alongside in 20, after 21 minutes, with 21 seamen and 1 soldier down.
- *Against thirty:* struck 34, carried 6, lost none; 17 minutes; 28 and 8. Alongside in 25, after 14 minutes, with 21 and 2.

**A cable off:**

- *Against none:* struck 21, carried 18, lost 1; 26 minutes; 24 and 8. Alongside in 21, after 22 minutes, with 23 and 2.
- *Against thirty:* struck 30, carried 9, lost 1; 22 minutes; 33 and 9. Alongside in 20, after 16 minutes, with 20 and 2.

**A cable off, the soldiers below till she is fast:**

- *Against none:* struck 26, carried 14, lost none; 23 minutes; 30 and 5. Alongside in 23, after 19 minutes, with 26 and 1.
- *Against thirty:* struck 33, carried 7, lost none; 18 minutes; 40 and 3. Alongside in 26, after 16 minutes, with 38 and 1.

**At anchor. This does not measure boarding.** She struck in all 160 fights, to the guns, and the ships touched in 3.

- *From the usual distance:* 15 minutes, 6 seamen down and no soldiers, against none; 14 minutes and 6 against thirty. Never alongside.
- *From a cable:* 14 minutes and 3 down, against either. Alongside in 1 and in 2, after a quarter of an hour. None of them was before her people were cleared for action.

**With a topmast gone:**

- *Against none:* struck 28, carried 12, lost none; 21 minutes; 22 and 7. Alongside in 21, after 20 minutes, with 17 and 1.
- *Against thirty:* struck 34, carried 5, lost 1; 22 minutes; 29 and 9. Alongside in 16, after 16 minutes, with 17 and 2.

**What it says:**

- **To begin near does not bring the ships together sooner.** From a cable off they did not touch within five minutes in any of the 160 fights. In the three I followed, her captain turned away in the second minute and ran beside us, seventy to a hundred and fifty metres off, at the same speed, for she is the same class of ship. It is what the record says: a ship that can steer can mostly refuse it. I have not looked at what lets us come alongside in the end.
- **So false colours and fog are not measured by this.** What they would give is some minutes in which she does not know, and the game has nothing that says so. That would be a rule of play, and it is not made here. The figures above are what nearness alone is worth, which is nothing much.
- **To hide the soldiers gains nothing that shows.** She turns away in 28 fights and not 40. But they take a minute and three quarters to come up, and she is carried no more often. It costs more seamen in both lines (30 against 24, and 40 against 33), which may be chance.
- **One topmast makes little difference.** She still steers, and we came up with her no sooner.
- **At anchor she is beaten where she lies,** in a quarter of an hour, for next to nothing. She does not cut, or put a spring on her cable, as a real captain would, so this is too easy.
- **Our master can't lay an anchored ship aboard.** With no gun fired on either side he was fast to her within the hour in 2 of 10. He comes up with a stopped ship on her own course (`runAboard` in `alongside.ts`), and a ship riding to her anchor points into the wind, where he can't sail. Found, and left: it needs a way of his to round up beside her.

**Slower to break,** beside *never* and *ordinary*, aboard at once with sixty:

- *From the usual beginning, against none:* never, slower and ordinary alike: struck 30, carried 10, lost none; 23 seamen down, and 5 or 6 soldiers.
- *Against thirty:* never, struck 34, carried 6; slower, the same; ordinary, 36 and 4. 28 and 8 down in all three.
- *From a cable, against none:* never, struck 21, carried 18, lost 1; slower, the same; ordinary, 23, 16 and 1. 24 and 8 down in all three.
- *From a cable, against thirty:* never, struck 30, carried 9, lost 1; slower, 33, 6 and 1; ordinary, 35, 4 and 1. 33 seamen down, 35 and 35; soldiers 9, 9 and 8.

The order is always what one would expect, and the differences are all within what chance would give. **The choice may be made by what is true of such men and not by what it does to the fight.** The default is as it was: they never break.

## Steps

Each can be played or measured, and none touches the career.

- **B1. The deck fight, already alongside.** `npm start boarders`, by name only. The ships are fast, bow in quarter, after twenty minutes' firing. You have the orders of who, where, when, second party, recall. Told in words, with the god view's parties. `npx tsx scripts/boarding.ts` measures it by itself, by hundreds. No physics, no musketry from tops, no page work. **This is the cheapest proof of the fun:** ten minutes' play. If it is dull here, the rest will not save it.
- **B2. She boards you.** The same, the other way round: `npm start boarders -- --repel`. The coded captain's side of the deck fight.
- **B3. Solid ships.** Contact between every pair, by outline, with shoves, turns and harm; the bowsprit. Measured by the energy table and by ships run together at one to four knots. Useful to the whole game.
- **B4. Holds.** Grapnels, lashings, fouled gear, cutting, parting. `press.ts` and the hoy are left as they are.
- **B5. Musketry, and guns while fast.** Marines, tops, lying down, grape along a deck with our own people on it, loading against her side. Check first what guns do now at no range.
- **B6. The whole of it.** `npm start hand-to-hand`: an open-sea fight against a brig of your own size, with the refusal lifted behind the option. "Board her on the quarter"; the master's approach; the warning of the officers. Played from the page alone.
- **B7. The captains.** `board` as a plan and as a fear. Twenty seeded coded fights with and without. The demo to par.
- **B8. Soldiers** (built), none to sixty, ours or theirs. This gives mission 3 what it needs for `npm start picket`, and the honest measure of both ways of winning.
- **B9. The page in full** (the first two parts are built, at the end of this page): figures fighting, sounds, the ropes, the hurt taken below, a wounded officer brought back; then the captain's own eye going across, if the user wants it.
- **B10. Swivels, grenades, nettings, fire.** Only what the play shows to be missed.
- **Then the user's word** on where it is on by default: the first command, and what replaces `press.ts`.

B1, B2 and B3 do not wait on each other, except that B2 follows B1. B3 can go to another worker at once.

## Questions for the user

None stops B1 to B5.

1. **May the captain lead the boarders himself?** *Recommended: yes.* More men follow, you lose the ship's direction while you are gone, and you may be badly wounded. You are not killed, as you settled on 18 December. (Needed for the end of B1; it is built with the lieutenant leading until then.)
2. **When he goes across, does your view go with him?** *Recommended: not at first.* The view stays on your own quarterdeck and you hear what happens; decide after playing B6. It is the dearest piece of page work here. (Needed for B9.)
3. **How plainly is the killing shown?** *Recommended: as in the raids.* Men fall and lie still; nothing closer. The words are plain and short. (Needed for B9.)
4. **Should the first lieutenant tell you when it is too soon to board?** *Recommended: once, as his opinion, before the boarders are called,* and never afterwards. He goes by what can be seen, and may be wrong. (Needed for B6.)
5. **When it is good, does it go into the first command?** *Recommended: yes, after you have played B6 and B7,* taking the place of the rule by which a Frenchman within a cable for a minute has you. Old saves and par would then be measured again. (Needed only after B7.)
6. **If soldiers turn out not to make boarding quicker than the guns in mission 3, is mission 3 to change?** *Recommended: yes, the mission, and not the model.* **B8 has the answer:** boarding at once is quicker, cheaper and surer than the guns alone. (The first answer was the opposite, from a measure that was wrong.) But it is so without the soldiers too, so what is open is whether the mission should make them matter ("What this means for mission 3").
7. **Would a shaken crew walk aboard a ship with hardly anybody left on her deck?** By the game's rule for nerve they do not. In one fight a hundred French lay fast alongside ten men and never came. *Recommended: yes, they would, after some minutes with nobody firing at them.* Built on that recommendation 2026-12-31, from the case of the *Carnation* ("B6, first", c). To take it out, delete the call of `walkOver` in `deck-fight.ts`.
8. **Do royalist soldiers never break?** Built so, as this plan said. I doubt it, from Quiberon. In `hand-to-hand` it makes no difference that can be measured. *Recommended: men who are slower to break,* one band above ordinary, and not men who never do. It is written down with its cases and measured ("B8, measured further"), and it changes no result. The default waits for you.
9. **Are her marines to fire on us, and is weariness to go by the work, in every fight on deck?** Answered 2026-12-31 by the coordinator: yes, both. Done, and B7's figures measured again.

## B3 as built: ships that are solid (2026-12-30)

Everything here is behind `--boarding`. With it off, nothing in the game changes: all 31 golden scenarios came out the same to the last bit.

**What happens now when two ships meet.** After every ship has sailed her half second, each pair near enough is tried by the true outlines of the hulls. It does not matter whose they are: ours, two of the enemy's, a prize. Each is shoved and turned by the blow, by her weight and by where it falls. They part at 0.15 of the speed they met at, and there is friction along the side. A heavier ship is no longer sailed through, and two of the enemy no longer pass through each other.

**The bowsprit is a body of its own.** It stands out from the stem at the height of the rail and rises. So it passes over a deck lower than itself, butts against a side higher than itself (a brig's against a frigate's), and brings up in the shrouds of any mast that still stands.

**Where it is in the code.**

- `src/contact/hulls.ts`: two outlines meeting, and the blow. It knows nothing of the game.
- `src/contact/bowsprit.ts`: the bowsprit's body, the block of shrouds, and where a bowsprit lies over a deck.
- `src/orders/solids.ts`: every pair in the world, the harm, and what later steps read.
- `scripts/collide.ts`: two ships run together and measured. `npx tsx scripts/collide.ts [--into apollo] [--by lugger] [--speeds 1,2,3,4] [--seeds 1-20]`.

### What B1, B4 and B5 read

All of it is in `src/orders/solids.ts`.

- `across(world)` gives every bowsprit that lies over another ship's deck. `of` is whose it is and `over` is whose deck. `enters` and `end` are where it comes in over the rail and where it ends, each with `x`, `y`, `place` ("forecastle", "waist" or "quarterdeck") and `side`, on the deck of the ship it lies over. `inboard` is how much of it is over her, in metres. `above` is its height over her rail. `bridge` is true when the bowsprit itself is over the rail, so that men can cross, and false when only the jib-boom is. `against` is the mast whose shrouds hold it. `angle` is between the two ships' heads. It is worked out from where the ships lie, so it is true at any moment, also after a hold has moved them.
- `touching(world)` gives every two ships whose hulls touch: `a`, `b`, `since`, and `onA` and `onB`, which are the place on each (deck, side, and part of the hull). Once they touch they count as touching until there is 0.3 m of clear water between them.
- `gapBetween(a, b)` gives the clear water between two hulls in metres, for the throw of a grapnel.
- `world.solids.hurt[id]` gives `bulwarks` (where they are stove in, and so are no cover) and `chains` (which masts have lost them, on which side).

A hold (B4) should move the ships before `stepSolids`, or say like a lashed prize that the pair is held (`lashed` in `solids.ts`). A held pair goes on touching and gives no blows.

### The estimates, written down before the first measure

Each has its reason beside it in the code. None was changed after measuring.

- Speed kept at parting: 0.15. Friction along the side: 0.3 of the thrust. Wet oak on oak is about a quarter, and channels and port lids drag.
- A spar bears 30 thousand joules for each cubic metre of it that stands out. Small clear pieces of green fir bear about 50; a great spar has knots and is held at one end.
- Three metres of a brig's bulwark take 15 thousand joules, and the chains of one mast 40 thousand. Other ships go by the cube of their beam.
- Half the energy lost between the hulls goes into the upper works and half into the timbers, which only give. A stem gives nothing, a bow a little, a side or a stern everything.
- A brig's side is stove only when it must take a million joules itself. No blow measured here came near that.
- Each strength varies by a quarter either way, from dice of its own. No other chance in the game is moved by it.

For a brig-sloop that comes to: jib-boom 4 thousand joules, bowsprit 54, bulwark 15, chains 40, mainmast without its shrouds 103. For the frigate: 9, 117, 30, 79 and 204.

### What was measured

Two brigs of 400 tonnes, one lying stopped, twenty seeds each. The plan's figures are for two that meet straight: 26, 106 and 420 thousand joules at one, two and four knots.

- **Straight up her stern:** 24, 85 and 329 thousand joules. The rest went to the water. I balanced the four-knot case step by step: 898 at the start, 329 in blows, 334 to the water, 235 left. The bowsprit breaks first, and she then runs on 17 metres more slowly before the hulls meet.
- **Square into her side abreast the main chains:** 23, 57 and 269. Less is lost because the struck ship turns away from the blow: 8 degrees in a quarter of a minute at one knot, 25 at four.
- **Thirty degrees along her side:** 25, 102 and 363. Both ships are turned.
- **These figures, and what broke, were with shrouds that did not give.** B4 changed that: see "B4 as built".
- **What broke, square on.** At one knot, the jib-boom. At two, the bowsprit too. At three, the other's bulwark, and her main chains one time in four. At four, the bulwark and chains every time, with her mainmast sprung.
- **At sixty degrees into her quarter** the bowsprit held at two knots every time, and lay over her quarterdeck as a bridge. At four it broke three times in four.
- **A brig into a frigate:** the brig always loses her jib-boom and, except along the side at two knots, her bowsprit. The frigate loses a bulwark, and struck in the quarter at four knots her mizzen chains too, with the mizzenmast sprung.
- **In whole games:** a prize laid alongside and taken, and the hoy's trial, went as before. A brig set across our bows under sail cost her jib-boom and our bulwark, and both sailed on.

**What a step costs,** by processor time, because the machine was too busy for a clock to mean anything. With thirteen ships and none touching (the false lights) no difference could be measured. Two brigs touching cost about 170 microseconds more a step, and only while they touch.

### What differs from the plan, and what is left out

- **Mended in B4:** shrouds that did not give, a bowsprit that could not hold, no harm to the shrouds it lay in, and no layer in the god view.
- **Boats keep the rules they had,** and so do buoys and the hoy. A prize lashed alongside is not pushed off.
- **Left out:** yards and stays catching, one bowsprit against another, heel and pitch, and a bow riding up on a low side.

## B4's figures, written down before the first measure (2026-12-30)

Written before anything was run, and before the odd-numbered cases were read for how long ships stayed together. "Source" means a figure from a book. Everything else is an ESTIMATE with its reason.

### Shrouds that give

- **How many, and how thick (source).** Steel's tables (*Rigging and Seamanship*, 1794, vol. 2), lower shrouds on each side: a ship of 951 tons, seven of 9 inches round; of 677 tons, seven of 8; of 450 and 400 tons, seven of 7; a sloop of 300 tons, six of 7. So the *Apollo* has seven of 9, the *Thames* class seven of 8, and the *Albatross* six of 7. The gun-brig, five of 6½, is an ESTIMATE carried down from these. So are the lugger, three of 5, and the chasse-marée, two of 4.
- **How strong (source).** A fifth of the square of the circumference in tons, for plain rope, from the *Book of Allowances* quoted by Luce (*Seamanship*, 1868). Shrouds are cable-laid, and Luce gives plain to cable-laid as 8.7 to 6. So a 7-inch shroud parts at 67 kN, an 8-inch at 88, a 9-inch at 111.
- **How far they stretch (source, with one step of reasoning).** The *Book of Allowances* again: hemp rope "stretches from one seventh to one fifth" before breaking, 17 in the hundred between them. But Steel has every pair of shrouds hove out by a windlass, before it is fitted, until it has gained one and a half times the length of its eye. For a brig that is about 2.4 m on 27, or 9 in the hundred, and it is gone before the shroud is set up. That leaves **8 in the hundred.** A modern test agrees: six samples of hemp rope, the strain measured on the rope itself, parted at a mean of 6.7 in the hundred, and the pull rose in a straight line up to then (Abdulla, Cunningham and Gillie, *Engineering Structures* 245, 2021, table 3).
- **How it takes a bowsprit.** The spar pushes the shroud aside like a finger on a string, at the height where it lies. The push is worked out from the stretch. ESTIMATES: two shrouds take it together, for they stand about 0.6 m apart and the ratlines tie them; they are set up to a tenth of their strength; the rope takes up four tenths of critical damping, as the tow's hawser does.
- **When they part,** the spar goes through between the others and is stopped by nothing more of that mast's.
- **The bowsprit breaks by bending.** It is held at the stem and pushed where the shrouds are. Only the part of the push square to it bends it. Green fir breaks at about 53 N/mm² in small clear pieces; three fifths of that, 32, for a great spar, the same share as before. A push along the spar does nothing.

### Holds

- **A grapnel** parts at 30 kN and gives 1 m before it does (`hulk-drift-and-boarding.md`). A throw is made every 20 seconds from each end that can reach her. The chance that it holds is 0.6 close to and at the same speed, falling to nothing at 8 m or at one knot between the ships, as at the hoy. A dozen men haul in the slack at a quarter of a metre a second, with 3 kN.
- **A lashing** is six parts of 5-inch hawser: 50 kN each by the same rule, seven tenths of that because they never share evenly, 210 kN in all. It is 3 m long and gives 17 in the hundred. It takes a minute, and needs her side within a metre, or a bowsprit over the rail.
- **A bowsprit in shrouds** pushes and does not hold, unless its gear hooks. The chance is a half: a yard crosses it, and guys and stays run from it. Hooked, it holds until 31 kN, the strength of 4-inch rope, for a brig. Other ships go by the square of their beam.
- **An anchor** may hook when a bow touches a side abreast of a mast's shrouds: one chance in five. It holds until two of those shrouds part.
- **Yards** may lock when ships touch within thirty degrees of parallel: three chances in ten. They hold until 31 kN, for a brig.
- **Cutting** goes hold by hold, one party: ten seconds for a grapnel's line, forty for a lashing, ninety to clear fouled gear.
- **The sea (added later, and it matters when).** The six lines above were committed before I read the odd-numbered cases. This one was written after I had read them, and after the first run of `scripts/collide.ts`, but before anything was measured of how long ships stay together. Two of those cases, the *Dido* and the *Penguin*, had a bowsprit broken by the swell, and I had left the swell out. No new figure is chosen for it. The swing is the tow's (`tow.ts`): the waves' orbital speed at their period, in groups, and 0.6 of it, which is the tow's figure for a ship that is not a hulk and has little sail drawing. The tow's rope is soft and takes the whole swing. A lashing is stiff, and the ships' own weight cannot force the whole swing on it, so a hold takes the share M w² / (k + M w²): M is what the two ships weigh as they work against each other, w the sea's pace, k the stiffness of all that holds them.

## B4 as built: what holds two ships (2026-12-30)

All of it is behind `--boarding`. With it off, all 31 golden scenarios are the same to the last bit. The hoy keeps her own grapnels.

**What happens now.** A bowsprit that comes into a mast's shrouds presses them aside, and they bring the ship up over some ten seconds. Then one of three things happens: the shrouds part and let it through, or it breaks by bending, or the way comes off and the ships lie so. Its gear may hook, and then it holds them as they draw apart. Anchors may hook and yards may lock. Men throw grapnels, pass lashings and cut. Every hold is a spring that parts, the sea works at all of them, and the ships go on being sailed against them.

**Where it is.** `src/contact/shrouds.ts` has the shrouds and the bending. `src/orders/holds.ts` has the rest. `scripts/holds.ts` measures how long two ships stay together.

**The orders.** "Grapnels", "throw the grapnels into the brig". "Lash her bowsprit to the mainmast", "lash her alongside", "pass a lashing". "Cut her clear". The two new verbs, `lash` and `cut_clear`, wait in the re-record queue, so for now they are read by the lexicon only.

**The god view.** The layer "ships touching, bowsprits, holds and strain" draws both hulls at their true size, a ring where they touch, the bowsprit's line, each hold coloured by its strain, and the men at the ropes. The panel "Close aboard" says it in words, with the harm.

### What B1, B5 and B7 read

All of it is in `src/orders/holds.ts`.

- `madeFast(world, a, b)`: whether anything holds these two.
- `holdsOf(world, a, b?)`: each hold, with its `kind`, `strain`, `peak` and `strength`. `holding(h)` is false for a bowsprit that only presses.
- `world.holds.work`: the men throwing, lashing or cutting. `by` is whose they are, `what` is what they do, and `at` is where they stand on their own deck. They stand up to do it, so they are to be hit there.
- `throwGrapnels`, `lash`, `cutClear` and `stopWork` take either ship. The enemy captain of an open-sea fight uses them (B7).

**To be joined to B1.** The deck fight of B1 has lashings of its own (`world.handToHand.fight.lashings`), which stand in for these, and its own "keep her fast" and "cut her clear". There is no clash of words: B1's are read first, and only while its fight is going on. When a fight can begin between ships that sail, "fast" should be `madeFast`, and those two orders should be `lash` and `cutClear` here.

### Two corrections made after a first measure

I give both, because the figures moved.

- **Whether a bowsprit's gear hooks is now drawn once a meeting.** The written estimate is a half. The first code drew again each time the spar worked out of the shrouds and in, so nearly every one hooked in the end. With both ships steering away, that had 35, 38 and 25 in the hundred still together after ten minutes by fouling alone, at one, two and four knots. Now it is 23, 27 and 19.
- **A spar is let go by where the ships lie, not by the swell.** Before, it was let go and caught again every wave, and the officer told of it each time.

No figure in "B4's figures" was changed.

### Shrouds that give: what came of it

Two brigs, one lying stopped, twenty seeds.

- **At two knots the bowsprit now holds every time,** square on, in the quarter and up the stern. Before, it broke every time square on. At four it broke four times in twenty at most.
- **The jib-boom is as weak as it was.** It goes in most meetings at one knot and in all at two.
- **At four knots the shrouds part instead,** twelve to eighteen times in twenty, and the ships' sides then meet. Slantwise along her side the hulls meet first, as before.

### How long they stay together

Two brigs, force 4, twelve seeds for each of four ways of meeting, the wind drawn from all round. The figures are how many in the hundred are still together after ten minutes: by fouling alone, then with grapnels, then with grapnels and a lashing. Nobody backed a sail to stay, and nobody cut.

- **Under topsails, both steering away as they meet.** One knot: 23, 35, 35. Two knots: 27, 35, 38. Four knots: 19, 23, 27.
- **Under topsails, both keeping their courses.** One knot: 46, 44, 54. Two knots: 42, 44, 54. Four knots: 44, 44, 52. The ship that came in slantwise goes on pressing on the other here, so this measures the helm as much as the ropes.
- **Under bare poles.** One knot: 69, 94, 96. Two knots: 81, 94, 96. Four knots: 67, 94, 94. Little pulls them apart.

With twelve seeds a way, a difference of ten in the hundred between two of these figures may be chance.

**What it says.**

- **How they meet matters more than how fast.** At thirty degrees along her side, 67 to 100 in the hundred stay under sail, at any speed. At sixty degrees into her quarter none do.
- **At four knots a bowsprit run in square seldom stays:** none to 8 in the hundred.
- **Grapnels help a little, and nearly all of them part.** A lashing holds, but takes a minute, and by then a third to two thirds of the ships have already parted.

### Against the odd-numbered cases

Eighteen of the odd-numbered cases say how long the ships lay foul. Thirteen lay ten minutes or more: small ships 1, 3 and 29, and frigates and larger 1, 3, 5, 7, 9, 15, 17, 19, 23 and 27. Five parted sooner: small ships 21, 23, 49 and 53, and the larger 11. That is 72 in the hundred.

- **It cannot be checked by speed.** None of these cases says how fast the ships met.
- **The total is not far off.** 72 lies between our figures under sail and under bare poles. In the record many had lost masts, and many were worked to stay. The list also leaves out failures, so the model should come out lower.
- **Agreed:** anchors held longest, an hour to three hours, and in the model none has torn out. Lashings do part (small ships 21). The swell breaks a bowsprit (small ships 53).
- **Not agreed: a bow in the quarter.** Larger ships 5, 7 and 17 lay so for a quarter to half an hour. Under sail, ours at sixty degrees are clear within three minutes. I think it is because nobody here works the sails to stay, and the struck ship sails on out of it; under bare poles 42 to 58 in the hundred stay by fouling alone. I have not proved it. B7, where captains choose to stay, will show it.

**A slip to know of.** The even-numbered cases are held back. While looking for how shrouds behave I printed one of them, the larger ships' number 14 (a bowsprit in mizzen shrouds). Nothing was set by it, but it is no longer unseen.

### Left out

- The bowsprit does not bend before it breaks, and masts do not lean when their shrouds go. A mast with parted shrouds is only the weaker, as when a stay is shot away.
- Ships do not heel or pitch together, and the swell works along each hold only.
- Musketry did not hit the men at the ropes. It does since B1's join to these holds (`hitAtRopes` in `musketry.ts`).
- No captain but the player throws, lashes or cuts, except in an open-sea fight (B7).

## B9, the first part, as built: the fight seen from the deck page (2026-12-31)

Until now a captain read of the fight in the panels, and nobody on either deck moved. Now the people of both ships are on their decks, in both views of the page. Nothing in the game changes: the golden check came out the same in all 41 scenarios after what is sent to the page was added, and all that came after it is the page's.

**What he can see** (`deckSeen` in `src/present/deck-seen.ts`, sent as `PovFrame.fight`). Each party is a body of so many people, on a part of a deck, doing one thing: at the guns, massing at the rail, crossing, fighting, lying down, going back, running, giving up. With them go the fallen, the men in the tops, the men at the ropes, and each gun just fired. A place he cannot make out, by smoke, by night or behind her bulwark, is left out or is rough. The page draws people where he last saw them for a while, and then nobody.

**A man in the frame is a man on the deck** (`tools/deck/src/melee.ts`), up to 200 in the older view and 220 in the new one, with 24 and 30 of the fallen. Each is kept from one frame to the next. He has a place of his own (`ground.ts`), clear of guns, boats, hatches, masts and of the captain. The place where the ships touch is worked out from how they really lie, so it moves as they swing. The fight's line moves as the parties win and lose ground. When the enemy has our quarterdeck, our helmsmen are driven from the wheel.

**How they look.** Red coats for our marines, blue with white crossbelts for French soldiers, dark coats and cocked hats for officers. The seamen of both sides wear what they please, and nothing was invented to tell them apart.

**The noise** (`fray-sound.ts`): steel, muskets, pistols, the shout as they go, voices in the press, a man falling. Each is worked out as samples in the manner of `fine/voices.ts`, comes late by its distance, and is held to so many in a second. When nobody strikes there is nothing to hear. **No person has judged it by ear yet.**

**The two things decided for now** are each in one place. The fallen stay where they fell: `DECIDED` in `melee.ts`, which takes a number of seconds instead. The captain's view stays aboard his own ship.

**What it costs.** Measured with some 200 men on the decks, the same moment drawn with them and without.

- With no graphics card at all, everything drawn by the processor, the older view goes from about 570 to 640 thousandths of a second a picture from the quarterdeck, and from about 500 to 560 from the shrouds: an eighth more. The page was already far too slow there to be played.
- With this machine's card the older view holds 60 pictures a second with them and without, and the new view falls from 60 to 57 or 58. The page draws no faster than the screen, so what they cost beneath that is not seen in these figures.
- No weak card has been measured, and the graphics bench was not used, as its recorded game has no boarding in it. Working out where the men stand takes about two and a half thousandths of a second each time.

`LIMITS` in `melee.ts` is the one place to lower the numbers.

**What was found by looking at it.**

- From the far side of his own quarterdeck the captain sees mostly the backs of his own people. From the side she lies on, and best of all from the weather shrouds, he sees both decks. The player's page says so. Nobody is moved out of his way who has something to do there.
- When she boards us he stands at the very rail she comes against, and looks into the faces of her people. That needed nothing.
- The marines in our tops are mostly hidden from the deck by our own sails, so what he has of them is the sound.
- The level stops at the moment she gives up, so her people are seen with their arms down and many of them still in the middle of a step.
- In the thick of it our seamen and hers cannot be told apart but by which way they face. It was so. It is a question for the user.

**Not built:** an officer brought back, names over our leaders, and the captain's eye going across. (The ropes and the hurt came with the second part, below.)

## B9, the second part, as built: the ropes, and the hurt taken below (2026-12-31)

The page showed two ships side by side and nothing between them, and a man who had lain long enough was gone from one picture to the next. Both are mended, in both views. Nothing in the game changes: the golden check is the same in all 43 scenarios.

**What he can see of the ropes** (`ropesSeen` in `src/present/ropes-seen.ts`, sent as `PovFrame.ropes`). Every hold of `holds.ts` that joins our ship to another: what it is, where our end is made fast, and whether our axes are at it. Her end, how much rope is out, and her axes are sent only if that part of her can be made out through smoke, night and bulwark. So are the turns of a lashing as they are passed, and each throw of the grapnels with how far it fell short. **No strain is sent.** He cannot see it, and the page does not hint that a rope is about to go. A bowsprit that lies against her and has caught nothing is not a rope, and is left out.

**How they are drawn** (`tools/deck/src/tackle.ts` works them out, and is tested without a picture; `tackle3d.ts` draws them, the same for both views).

- A grapnel flies in an arc with its line behind it, bites at the other rail, and its line then hangs by how much is out. One that falls short drops in the water and is hauled back.
- A lashing is four turns over both rails, drawn together in the middle. Fouled yards, a caught anchor and shrouds round a bowsprit are tangles of smaller rope.
- A rope is not told as cut or parted. It is no longer in what he sees, and the page remembers whether an axe was at it. Cut, it falls from the rail where the axe was and hangs from the other. Parted, both halves whip back. The ends are got in after some fourteen seconds.
- What he can no longer make out stays where he last saw it. After a jump of the clock nothing is acted: things are as they now are.

**The men at a rope** stand at the rope itself, and not anywhere in that part of the ship.

**The hurt** (`melee.ts`). "What the fallen do" is as it was: they lie where they fell. What has changed is what happened to those the page used to take away in a moment, which are these: the first to fall, when there are more on a deck than are drawn; all of them, once it is over; and those of a party that goes back over the rail in good order. Two men now carry one, at the head and the feet, or one man helps another who can walk, to the main hatch. The bearers are lent by people who have nothing in hand, three loads at a time on a deck, and go back to their places. Nobody is spared while the enemy is close, and a hurt man is set down again if they come. A party beaten back in disorder leaves its hurt behind.

**This is the picture's and not the game's.** The men who carry are not taken from the fight's numbers, and the surgeon's count is not moved by it.

**Not built:** a pose for the man who throws a grapnel; shrouds that have parted, hanging loose; the men at the ropes when ships are fast outside a fight on deck (the ropes are drawn there, and nobody is seen at them). An officer brought back, names over our leaders and the captain's eye going across are as before.
