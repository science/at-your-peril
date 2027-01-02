[Player guide](README.md) › Your career

# Your career

    npm start career

or choose **Your career** from the level menu (at the top of it on the page; last in the terminal's). The first command is the
first step of a career (`docs/design/the-career-frame.md`). Your career is kept in
`saves/<save>.career.json` (`--save name`; `--no-save` keeps none), and Your career carries on from
wherever it stands: a new career, the first command, a scene between missions, or the next
mission.

## Your birth

A new career asks your birth before your name. On the page the name is written on the paper itself. You choose one of three:

1. **A parson's son.** No money, no interest, and no enemies. The service knows you by your record
   alone.
2. **A peer's younger son.** An allowance, a Lord of the Admiralty who is your father's friend, and
   a vice-admiral whose family lost an election to yours. Well-born officers take to you; a
   tarpaulin master less so.
3. **A merchant's son.** Money of your own, a member of Parliament who is your father's partner, a
   prize agent who knew your father, and a Rotterdam house whose neutral cargo your father's house
   had condemned. Some in the service hold trade against you; the master, a coasting man, does not.

There are no numbers to choose and none to see. Your birth sets how people first take you, and
whom you know.

## The missions in order

After your name come the four pages before the first command, and then the day itself. The day is
written into your career when it ends: what you did, and how it moved the
people who matter.

- **A day that passes** leads on to the scenes between missions: the action in the *Gazette*, or
  the escorts driven off, or prizes taken while the escorts went unfought (a stain on your name:
  the prize-hunter).
- **The sloop lost and you acquitted** at the court martial passes too, and you may go on. Or you may play the day
  again from where it began: nothing of the bad day is left in your career but that the day was tried. Once you go on, that
  offer is gone.
- **Nothing struck and nothing taken** does not pass. Your career offers to let you play it
  again, or skip it.
- **Dismissed the service** (the sloop given up without a fight) or **superseded** (guns fired
  under false colours): the career ends. You may play the day again from where it began, skip it,
  or begin a new career.

Playing a day again takes you straight to sea at daybreak; the commission and your orders are in
your papers. Quitting the level after half an hour or more of the day counts as an attempt; sooner, it does not.

## A new career, and the old one put by

On the public site, the foot of the levels has **Begin a new career** as soon as there is one. You are asked again before
it is done. The career that stands is not deleted. It is put by just as it is, under its captain's name and the day, once the new
captain has given his name. **Careers put by**, beside it, lists them. Take one up and it goes on from the same place, and the
one that stood is put by in its turn. What you have done in the lessons and trials belongs to no career, and stays done.

They are kept with everything else, so **Saves**, at the head of the page, puts them all in its file and takes them back.
Started from a terminal, the game has them with `--players`. Each is an ordinary save, `<save>-put-by-<day>-<captain>`,
which `--save` opens by that name.

## Your letter to the Admiral

When the day is over, `quit` takes you below to your cabin, unless the sloop was taken. Mr Kitto, your clerk, writes your letter
to Admiral Sir Edmund Carrow while you say what is to go in it. He asks one matter at a time: how the day is told, to whom it is
owing, what went wrong if anything did, the dead if there were any, and whether you ask for anything.

On the page the evening is told in paintings: point to a wording to take it, or choose **Write it yourself**. **In words**, in the
corner, has the same on the deck's page. In the terminal it is all in words, as here.

At each he offers three wordings. Type `1`, `2` or `3` to take one as it stands, or type your own words, and he puts them down as
you typed them. When it is all written you may mend any matter before he copies it fair.

**The answer** is brought aboard as you come to your moorings at Plymouth three days later, and says when he will see you, which is
the next day. Sir Edmund has nothing before him but your letter and the surgeon's list, and he answers what you wrote. What you
claimed, whom you praised, what you owned to or left out, how you spoke of the dead and what you asked for all change it. His answer
is the only sign you are given of how your letter was read. It settles whether the *Gazette* prints the letter, and how he, your
officers and your people think of you afterwards. Both letters are kept whole in your papers.

**Your own words** are sent to Jev, a service that reads them and answers questions about them, so they need a key for it (see
[Understanding](understanding.md)). It writes nothing: every word you are answered with was written beforehand. Without a key, or
with `--offline`, you choose among the clerk's wordings. If Jev does not answer, your words go as you wrote them, and are read as
the nearest of the clerk's.

**Words no officer could send** stop Mr Kitto's pen. Say it another way, or type `=` alone to insist. If you insist he writes it,
and it ends your career. You may then play the day again, as after any other ending.

You may leave the evening at any line, and Your career takes it up again there. A day in which nothing struck or was taken has its
letter and its answer too, but they leave no mark on your career, because that day is to be played again.

## The skip

Any mission you have tried honestly once may be skipped: played to the day's end, or for half an
hour of it. A skipped mission counts as par: the par letter, the action gazetted as par's would be,
and nothing better. Your career offers the skip whenever you come back to a mission you have tried
and not passed.

In [A particular service](#a-particular-service-mission-2) the skip says how much it passes over. When it is the landing that
you have lost, only the landing is skipped. It counts as an ordinary good night, with the passengers put ashore, and
you still play the week and the pickup, which decide how the mission is judged. When it is the pickup that you have lost, the skip ends
the mission: the whole of it counts as par, whatever you did in the week.

If you lose the ship herself in it, your career is over: a court martial dismisses you. She is lost if she is caught in the pilot's channel in the morning, or if
a rock staves her bottom in, on any night or day of it. You may still go back and play that night or day again, or skip as above.

## Scenes between missions

Between missions your career is played as scenes: a page or two of what happens, then a choice,
typed as its number. Each choice is written into your career, and some of them make friends or
enemies. Leave a scene in the middle, and your career goes on from the page after the last choice you made: a choice made
stands, and counts once. A scene told in paintings is written only when it is over, and begins again. After the first command (18 October 1796), in this order; a captain who lost his ship sees the Admiral
after the letters, in November. On their own pages they are told in paintings: a click, or Enter, goes on from each thing told, or tick **Autoplay** at the
top right and it goes on by itself.

They are these:

- **The inn** (the afternoon of 21 October 1796, the day you are home): Mr Ashby, your first lieutenant, asks for an hour of your
  time and a favour. It has its own page too, with the same **In words** in the corner. There is a place for a flag lieutenant with an admiral going out to the Mediterranean, and he wants you to
  recommend him for it to Sir Edmund, whom you see in the morning. Say one of the three things offered, or, with a key for Jev,
  anything you like. What you say, and how, settles whether he goes or stays, and what he thinks of you afterwards. If he goes, he
  sails in November, and you choose who is first lieutenant after him: Mr Lisle moved up, or a stranger over him.
- **The flagship** (22 October 1796, the day after you are home): the Admiral sends for you, and you talk with him in his cabin.
  He has your letter before him. He asks about the day as it went and as you told it, and about your
  first lieutenant as you wrote of him. What you say decides what he thinks of you, and whether you
  come away with marines, a word to the yard, or neither. If there is anything that your letter ought
  to have told him and did not, this is the time to say so. He has not all morning. It ends with his
  orders: to refit, and to be at Jersey by the 24th of November on a particular service. **The scene is told in paintings:**
  the page you play on goes to it when you come to it, and on to whatever follows when it is over. You may answer there or in the
  terminal, by the same numbers. *In words*, in the corner, gives you the same scene in words on the deck's page. It is written into your career when it is over; leave it half-way, and it begins again.
- **The letters** (Plymouth, November 1796): the *Gazette*, or its silence, and what your people make of
  it; then the prize agent, asking what to do about your prize money.
- **The dockyard** (four weeks' refit, to the day you must sail for Jersey): the contractor's bad
  beef. It is a trade either way. Have it surveyed and condemned, and your people think the better
  of you and are in better heart; but the contractor holds a grudge, and he has friends in the
  yard at Plymouth, which is slower with your refits and less ready to grant what you ask for as
  long as the grudge stands. Let it pass, and the yard and your purser are obliged to you, and
  your people, who eat it, think the less of you and are in worse heart. Then a topman found drunk
  on his watch is brought aft: a dozen lashes, his grog stopped, or let off with a word. The first
  two are firm and fair, and your people think no worse of you for either; a man let off is
  slackness, which the men who kept their watches sober notice, and so does your first lieutenant.
- **Jersey** (Mont Orgueil): Captain d'Auvergne, who runs the King's affairs on that coast, gives
  you the service: four people to land unseen in the bay of Saint-Brieuc, the cove, the lantern
  signals, the nights and the nights to fall back on. How your first command went colours how he
  receives you. Nothing of it goes in the *Gazette*. Ask him what you like before you go. He knows that coast and
  you do not, and he notices what a captain thinks to ask for. What you learn of your pilot here may save you money later. This scene and the two after it are told in paintings,
  as the flagship is.
- **The passengers** come aboard at night, four people whom nobody has named to you. Talk to them at supper if you
  want to know who they are: they will tell you more than anybody else will. Where you berth them, what you
  tell the one who asks a favour of you, and how much you tell your first lieutenant are remembered, and will tell ashore.
- **The council** at the chart, with your master, and with the pilot if you have one: when the boat goes in. The tides
  are springs, and their hours are certain: high water about six, morning and evening, and low water about midnight. So
  she goes in on the evening's high water, in the last of the dusk (the level begins at four), or at one in the
  morning on the first of the new flood (it begins at eleven). Your passengers' friends are on the beach from dusk
  on each of three nights. With no light from you by nine they go home till the next night, so for one in the morning she stands in
  first to show them one, and they wait. If you have the pilot, he will ask you for his money first.

**Your own words, in these scenes.** Where it matters you may say what you like in place of the numbers: at the castle, to the
passenger who asks a favour, to the pilot about his money, and at the chart. Type it at the terminal, or in the line under the choices on
the page. It is sent to Jev to be read, so it needs a key (type `help letter`). There is more to be asked than the numbers offer. If it is not
certain what you mean, you will be asked, and nothing is done until you have said. Without a key the numbers serve, and nothing is lost by them.

## A particular service (mission 2)

The mission is played in parts, in order:

1. **The landing nights**: the landing level (see [Landing people on a beach](landing.md)). Captain
   d'Auvergne's friends come down to the cove three nights, the 28th, the 29th and the 30th of
   November, and you land them only on their signal. The three
   are alike, fair though not calm, and it does not matter which you use: they are three tries. If you miss the cove, stand out to
   sea (`come back tomorrow`) and try again. With no light from you by nine o'clock the friends go home for that night.
   When a night ends, choose `quit` to go on with the career. A night not used is followed by the
   next, nothing counted. The night ends when everyone is aboard again.
   If the third is not used either, the friends come down no more, and the landing has
   failed: it counts as an attempt and is played again from the 28th, or the landing alone is
   [skipped](#the-skip), and the week begins. Left unfinished, the career waits at it.
2. **The week**: from the morning after the landing to the morning of the 5th of December (seven days
   from the 28th, six from the 29th, five from the 30th) off the coast before she goes back for the party, laid off on the chart of the bay in legs and hours,
   told in the career's own pages (see [The week](the-week.md)). After the pilot's channel she lies at [Gorey on the 29th](the-week.md#with-royalist-soldiers-aboard) first, and the week begins on the 30th. Each day is kept as it is done:
   `quit` leaves the week, and Your career takes it up again at the same hour.
   - **Your officers may be called to council** once in a day, to say what they know and what they
     would do ([The officers' council](the-week.md#the-officers-council)). What comes of their advice moves how they
     stand with you.
   - **Any raid** asks first how it is to be done: play it, or leave it to chance, when the first
     lieutenant leads it and you hear of it when it is over.
   - **The raid on Erquy's battery** is the one that can be played for now: the first lieutenant
     asks "by day or by night?", and the raid level is played (see [Coastal batteries and
     raids](batteries.md)), with the marines if the admiral lent them. When it ends (the party back
     aboard, or she stands off), `quit` goes on with the career: the evening's report tells what it
     did to the battery and what it cost, and the next morning follows.
     If the wind or the sea will not let a boat in, `stand out to sea` gives it up. The first
     lieutenant asks once whether you mean it, and the order again ends the day. If you `quit` in the
     middle, Your career asks whether you go in again or come away with the day spent.
     After another raid in the week it is harder, unless the ship has been seen somewhere else in between
     (see [A second raid, and the feint](the-week.md#a-second-raid-and-the-feint)).
     Giving it up in force 6 or more, when no boat could land, does you credit with your first
     lieutenant and the people.
3. **The pickup**: after the week's report, on the 6th of December, a day before the half moon, at
   the same cove, and the three nights after if they are not taken off. The passengers show their
   light from about eight each night; answer it, hoist out the cutter and `take off
   the shore party`. After a raid at Erquy, or with soldiers about it, there are militia about the beach, and it
   may take longer or need a second try. With them aboard and the boat back, the mission ends. Its outcome is by what the
   week did: one battery destroyed is what was hoped for; a second, or a prize as well, is better;
   none at all is a poor return. Left ashore at daybreak, she stands off and comes back the next night;
   left ashore on the 9th, the last, it counts as an attempt and is played again from the 6th (or
   [skipped](#the-skip), and the mission with it).
   If either night ends with her aground, it costs you: on sand she comes off on the next flood, and
   if that is after first light the shore sees her; on rock she is holed as well, and the week's first
   day goes to the carpenter. Either way Captain d'Auvergne thinks the less of it, and his letter
   says so. If the flood will not float her, the night is played again.
   If a rock has staved her bottom in, she is lost, and your career with her (you may play the night again).
4. **Back at Jersey**: the ship anchors in Gorey roads and the passengers go ashore. You are told what became
   of the gold they carried, which turns on how the coast was stirred up in your week. Each says
   goodbye in their own way, by how they stand with you and by what the week did. The count
   remembers where you berthed him. The chevalier remembers what you told him about the boats. The
   abbé asks how many men were lost. Mademoiselle Corlay has something to say if she was ever
   aground with you. Renouf wants his money, if you shipped him. You choose how you part with them:
   up to the castle with them yourself, over the side while you stay with your ship, or asking
   Mademoiselle Corlay whether she will cross again. Then Captain d'Auvergne hears the week at
   Mont Orgueil, and you choose what to tell him: all of it, only what was done, or a request for
   your ship again. The passengers stay among the people you know, with where you last saw them, and
   you may meet them again.
5. **Sir Edmund's letter**: Captain d'Auvergne writes privately to Admiral Sir Edmund Carrow, who
   sent you, and you do not see what he wrote. Sir Edmund tells you of it in a letter of his own:
   the praise if you earned it, and very little if you did not. He names what was destroyed and
   taken, any night she lay aground, and the men lost, with the officers by name. You keep the
   letter, answer him, or answer him and burn it. Nothing of this service goes in the Gazette. The reward is your name within the service: a service that did
   what was hoped for, or better, raises Sir Edmund's opinion of you and your name as a seaman as
   much as an action in the Gazette would. Your papers record it as "Spoken of in the service".
   After it there is one page more, the Pelican sailing for Plymouth, and then no more of the career yet: it tells you
   so, and that any level may be played again by itself from the menu.

## Your papers

Type `papers` at the level menu, or in a scene, to read your papers:

- your commission and your name in the service: what is said of your birth and your seamanship,
  the actions gazetted, the services spoken of within the service, and the stains;
- the letters kept, newest first;
- your accounts, in pounds: prize money owed, your own means and your debts;
- the people you know, ashore and in your ship, each with a line on how they stand with you, where
  you last saw them, and why when there is a cause (a favour owed, a grudge held);
- the dockyards that have had to do with you, how readily each deals with you, and why;
- your people's spirits;
- the ship, and what she has been given beyond her establishment.

How people stand with you, how a yard deals with you and your people's spirits are never shown
as a number. You learn it from what they say and do.

Your people remember how they were treated: their prize money paid from your purse, bad beef let
pass, a victory, a defeat, heavy losses. Each counts most just after it happens, and half as much
for each mission since, so an old grievance fades and an old kindness is forgotten in time.

At sea, ask the first lieutenant "how are the people?" (or "what's the mood on the lower deck?").
He gives his word of the company, prime seamen or a raw lot, and of how they stand toward you:
"They'll do their duty, sir", "They think well of you, sir, and of the ship", or "There's muttering
on the lower deck, sir". He says why, when something weighs with them: "They still talk of the
prizes taken off the Breton coast, sir", or "They have not forgotten a man drunk on watch let off at
Plymouth, sir". Your papers say the same. A first lieutenant who stands ill with you keeps the mood
to himself and says only that they are well enough, and gives no cause.
For a UAT, `npx tsx src/cli/career.ts show --save <name>` prints the numbers behind the papers,
and `npx tsx src/cli/career.ts log --save <name>` where each came from (`--who carrow` for one person: what he knows of you).

## Practice

The first command chosen from the level menu after your career has gone past it (or after it has
ended) is played for practice: the level says so, and nothing is written to your career.

## Playing a career again

A career has one seed, which decides its weather, the enemy's dice and everything else left to
chance. The first day at sea takes the one you name with `--seed`, or draws one and prints it; every
later day takes its own seed from the career's. Each day prints its seed as it opens, so one day can
be played again alone with `npm start <level> -- --seed N`. A new career begun with the same seed and
the same choices plays out the same way.
