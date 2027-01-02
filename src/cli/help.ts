/**
 * The in-game help: `help` gives a quick reference and the topics; `help <topic>` gives one. Each
 * topic names its page in the player guide (docs/player/), which says the same things at more
 * length. The guide's command reference (docs/player/commands.md) is generated from this file:
 *
 *   npx tsx src/cli/help.ts --write     rewrite docs/player/commands.md after changing a topic
 *
 * test/cli/help.test.ts checks that every example here works (orders through the offline parser,
 * replies through the reply reader, commands through the session), that every session command is
 * documented, and that the generated reference is current.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReplyKind } from "../orders/officers.ts";

export interface HelpTopic {
  /** What to type after help. */
  id: string;
  title: string;
  /** Other words that find it ("help answer" finds the officers). */
  aliases: string[];
  /** One line, for the list of topics. */
  summary: string;
  /** The guide page under docs/player/. */
  guide: string;
  /** The text shown in the game. */
  body: string;
  /** Examples the tests run: orders the offline parser must understand; replies with their kind; session commands. */
  examples: { orders?: string[]; replies?: [string, ReplyKind][]; commands?: string[] };
}

const more = (guide: string) => `More: docs/player/${guide}`;

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "start", title: "Getting started", aliases: ["basics", "begin", "intro", "game"],
    summary: "what the game is, how a turn goes, the first few orders",
    guide: "getting-started.md",
    body: `GETTING STARTED

You command HMS Apollo, a 36-gun frigate. You give orders in words; your officers and crew carry
them out, report back, and speak up when something needs your attention.

The game waits when it starts: the clock begins with your first order (or resume). After that,
time runs at x1 (real time) unless you speed it up, and the game pauses itself when something
needs you. The call for orders looks like:
⚑ Officer of the watch: Your orders, sir? (resume or next to stay the course; belay; or a new order)

A first voyage (npm run game, then 1 for the demo):
  status                      where she is, her heading, speed and the wind
  make sail plain sail        set more sail
  steer west                  a course to steer (compass points or degrees)
  next                        run time on until the order in hand is done
  what do I do now?           your officers tell you a next step, wherever there is something to be
                              done; or "I'd welcome your advice on our situation"
  full and by                 sail as close to the wind as she will go
  tack                        go about, bringing the wind to the other side
  quit | exit                 end the level and go back to the level menu
  help | ?                    the help; help <topic> for one subject

Levels: npm run game shows the menu of levels, with those completed marked [x]; type a number
or a name. npm run game <level> starts one at once: demo, sail-drill, working-up or a sea trial
(help trials). npm start takes the same. quit at the menu, or Ctrl-D, ends the program.
Play on the deck: open the address printed after Play: (help deck). Useful flags: --seed N (each
game draws its own otherwise, and says it), --no-viz (the terminal alone, no pages; help viz),
--offline and --model (help speech).

Topics: help orders, sails, aback, time, officers, trials, status, speech, record, viz, dev, terms.
${more("getting-started.md")}`,
    examples: { orders: ["make sail plain sail", "steer west", "full and by", "tack", "what do I do now?", "I'd welcome your advice on our situation"], commands: ["status", "next"] },
  },
  {
    id: "orders", title: "Steering and manoeuvring", aliases: ["steer", "course", "helm", "tack", "wear", "manoeuvres", "steering"],
    summary: "courses, turns, close-hauled, tacking, wearing, heaving to, belay",
    guide: "orders.md",
    body: `ORDERS: STEERING AND MANOEUVRING

Courses (points, quarter points or degrees; a point alone, "N", is a course, even asked a question):
  steer SW by W               steer 225               steer NW by N ¼ N    ("set course 225" too)
  steer ESE 9.3 cables        proceed 1 mile | carry on for ten minutes   (as she is; he reports)
  two points to starboard | ten degrees to port | port 15    (a turn from her present heading)
  a little more to the west   more to the east        (3 degrees; 6; "a good deal more", 12)
  luff a point | bear away two points               (toward the wind | away from it)
  fall off the wind 10 | head up 5 degrees          (the same, in degrees)
  steady                      (hold the heading she has now); port your helm: a point to starboard
Close to the wind:
  full and by [starboard|larboard]   close to the wind; on the other tack he goes about first
  beat to NE 5                beat to windward, tacking as needed, 5 miles to the NE (or 5 cables)
Manoeuvres:
  tack | come about           turn through the wind (quick, but she can miss stays in light air or
                              a heavy swell; the master warns you first if he thinks she will,
                              says so if he can't promise she'll stay, and gets her out of irons
                              himself if she does)
  wear | wear ship            stern through the wind: slower, always works (no way on: he casts her)
  heave to                    stop her, sails set against each other: the after yards are laid
                              aback to take her way off (under two knots in about a minute),
                              then she lies to under the main topsail. In a fresh breeze the
                              topgallants come in first. Making sail fills her again
  stand out to sea            the master takes her clear of the land ("make an offing")
  get her under way           the master takes the ship until she sails: out of irons, aback, hove
                              to. "... on the starboard tack", "..., then steer W". Also "get us
                              out of irons", "fill away", "get way on her"
  belay                       stop what is in hand: "belay that" is your last order while in hand;
                              else he asks which (name one, "the last", "all"). Or name it: "belay
                              the sail", "belay grappling", "belay weighing", "belay the cutter"
Two orders in one: "tack, then make for No. 1", or "wear and steer SE" (the second when the first
is done). A sail order and the order after it are given together: "make sail topsails, then steer
330" does both at once. For orders of more parts, with boats and anchors in them, see help parts.

She cannot sail closer than about six points (67°) to the wind. Order a course inside that and the
master says so first: "She'll not lie N, sir: the wind's dead ahead. Full and by on the larboard
tack, NE by E, is as near as she'll go. Shall I keep her so?" Yes, and she sails full and by; no,
or the same course again, and she loses way, her sails shaking or aback. The nearest she lies, to
the point, he takes unasked: "Full and by, sir: N by W." With sternway (half a knot astern) the helm
is put amidships and you are told. A course ordered while she lies in irons or has sternway hands
her to the master to get her onto it, as "get her under way, then steer" would.

Plain speech works too: "bring her two points to starboard", "stay on this tack for half a mile",
"put her about". See help speech for how your words are understood.
${more("orders.md")}`,
    examples: {
      orders: ["steer SW by W", "steer 225", "steer NW by N ¼ N", "steer ESE 9.3 cables", "steer 330 for 2 miles", "two points to starboard",
        "ten degrees to port", "port 15", "steer starboard 10", "fall off the wind 10", "head up 5 degrees", "luff a point", "bear away two points", "steady", "full and by starboard", "beat to NE 5", "tack", "come about",
        "wear", "wear ship", "heave to", "get her under way", "get us out of irons", "fill away", "get her under way on the starboard tack", "get her under way, then steer W", "belay", "make sail topsails, then steer 330", "tack, then make for No. 1", "set a course ESE 9.3 cables", "set course 285",
        "bring her two points to starboard", "put her about", "proceed 1 mile", "carry on for ten minutes", "stay on this tack for half a mile"],
      commands: ["belay the sail", "belay the course", "belay everything", "belay the last order", "belay that", "belay the cutter"],
    },
  },
  {
    id: "parts", title: "Orders of several parts", aliases: ["several", "in turn", "to follow", "then", "sequence"],
    summary: "one line, several orders, each begun when the one before is done",
    guide: "orders.md",
    body: `ORDERS OF SEVERAL PARTS

One line may hold several orders joined by "then", for the ship, her boats, her anchors or her
sweeps. Each is begun when the one before it is done.
  weigh, then pull her ahead a hundred yards, then let go the anchor
  heave to, then hoist out the cutter, then steer north
  heave to, wait till the way is off her, then hoist out the cutter
The officer says over what is to follow, and "orders" shows it ("To follow").

If the part in hand cannot be done, or you belay it, or you give the helm another order, the rest
is not gone on to. The officer of the watch tells you so, and what it was: give it again if you
would still have it done.
${more("orders.md")}`,
    examples: { orders: ["heave to, then hoist out the cutter, then steer north", "tack, then steer north-west, then heave to"] },
  },
  {
    id: "sails", title: "Sails", aliases: ["sail", "canvas", "reef", "studding"],
    summary: "sail plans, shortening and making sail, the standing order to carry all she can",
    guide: "sails.md",
    body: `SAILS

Sail is set as a plan, from bare poles up to all sail. A plan you name is the master's to keep:
no more than it, shifted and reefed as she turns, kept in a chase, said if it holds her (help con).
  sails                      list the plans, and any canvas in its gear, let fly or split
  make sail topsails          or just "topsails", "set plain sail", "reef topsails"
  make sail all sail          everything, studding sails too ("set studding sails", "crowd sail")
  shorten sail                one step less sail ("take in sail"); make more sail: one more
  take another reef           one more reef in the topsails; shake out a reef: one fewer
  make all sail she can carry the most she will bear, with no plan over it ("crack on")
A step goes from the plan she has or is making: all sail; all plain sail; plain sail; reefed
topsails and topgallants; reefed topsails; double-reefed topsails; courses and close-reefed
topsails; close-reefed topsails (a brig's with her boom mainsail, balance-reefed); storm staysails;
bare poles. Off it with topsails set (under topsails, say), a step is one reef in them or out.

Or work sails by name: one ("the fore topsail", "the mainsail") or a kind on every mast (royals,
topgallants, topsails, courses, headsails, staysails, everything). It is yours; he keeps the rest.
  clew up the topgallants     into their gear, not furled ("haul up the courses", "brail up the
                              spanker", "haul down the jib"): set again in a minute
  furl the royals             clewed up and stowed aloft ("hand the royals")
  set the courses             from their gear in a minute, or loosed first ("sheet home")
  let fly the topgallant sheets   drive off in 5 seconds, then clewed up: hardest on the canvas
  reef the fore topsail       one sail, the others drawing ("take a reef in the main topsail")

Taking sail in, a sail stops drawing within 15 seconds (spilled) and is clewed up within a
minute; furling aloft takes minutes more. A sail in its gear is ready at once but, like any canvas
that flogs (shivering, let fly), may split in a strong wind. Overpressed, a sail usually splits
before its spar carries away. Studding sails draw only with the wind abaft the beam. The master
watches the strain and will ask to shorten sail. A mast carried away drags alongside till cut away.

A split sail draws no more until a new one is bent: one spare of each but royals and studding sails.
  bend a new fore topsail     a quarter of an hour, less hove to; "bend new sails" for every one
  get the spare topsails up   before action; "strike the spare topsails below" after (both offered)
  bend the storm canvas       storm staysails and mizzen (a brig's storm jib, trysail); offered
The master shifts a split sail (a holed one only by order) and, damaged aloft, balances her.

To slow her without taking sail in, spill the wind: the yards braced to it, the sheets eased.
  shiver the main topsail     a topsail (with its mast's square sails), or the spanker; "shiver
                              the topsails" is all three, and "fill the topsails" fills them
  spill the sails             every sail at once, kept set ("spill everything"); before the wind the
                              square sails are clewed up instead
  fill the main topsail       draw again; "fill the sails" fills every one shivered or spilled
To stop her: "lay all aback" (help aback). For action, "make fighting sail": the courses hauled up,
topgallants in ("up courses"); offered as foes close, and done unasked at half a mile (help firing).
${more("sails.md")}`,
    examples: { orders: ["make sail topsails", "topsails", "set plain sail", "reef topsails", "make sail all sail", "set studding sails",
      "shorten sail", "take in sail", "take in sails", "make more sail", "take another reef", "shake out a reef", "shake out the reefs", "crowd sail", "make all sail she can carry",
      "clew up the topgallants", "haul up the courses", "brail up the spanker", "haul down the jib", "furl the royals", "hand the royals",
      "set the courses", "sheet home the topsails", "let fly the topgallant sheets", "reef the fore topsail", "take a reef in the main topsail",
      "spill the sails and set topsails", "bend a new fore topsail", "shift the jib", "bend new sails", "get the spare topsails up", "strike the spare topsails below", "bend the storm canvas"],
    commands: ["sails", "shiver the main topsail", "fill the main topsail", "shiver the topsails", "fill the topsails", "fill the sails", "spill the sails", "spill everything"] },
  },
  {
    id: "aback", title: "Laying her aback", aliases: ["back", "backing", "stop", "brake", "sternway"],
    summary: "stop her quickly: lay all aback, back a topsail or several, and the risk to the masts",
    guide: "sails.md",
    body: `LAYING HER ABACK

A square sail braced round until the wind is on its forward side pushes her astern. It was the
square-rigged ship's brake, and takes her way off in half the time of spilling the sails.
  lay all aback               the quick stop ("all aback", "stop her"): the main and mizzen
                              topsails aback and every other sail spilled. When her way is off
                              (about a minute) the yards are brought to shivering and every sail
                              is left spilled: "The way is off her, sir: every sail spilled."
                              "fill the sails" gets her going again. To stop and lie to under
                              control, heave to instead (help orders)
  back the main topsail       one mast's yards aback, to slow her and keep the rest drawing; or
                              several: "back the main and mizzen topsails" ("back the topsails"
                              is those two). "back the main yard" and "back the mainsail" mean
                              the main topsail, the mainsail hauled up
  fill the main topsail       draw again; "fill the sails" fills every one, and sets again what
                              was taken in for the stop

With the wind abaft the beam nothing will lie aback, one yard or all: no yard is braced, and the
master says so. To check her way there, shorten sail or come to the wind; he offers to round to
(heave to).

A mast is weaker against a sail pressing it from ahead, the topgallant masts most. So where the
sails above the topsail would put a mast over its limit aback, the master takes them in first and
asks: "Shall I take in the topgallants first?" Yes, or no answer, and the yards are backed when
they are in. No, and they are backed at once, at the masts' risk. Under all plain sail with the
royal set he asks even in a moderate breeze; under topsails, not below a strong one.
  lay all aback at once       do not wait for sail to come in ("back the main topsail at once")
With a vessel or a mark close ahead he does not wait of himself: "No time to shorten sail, sir:
all aback as she is!"

Left with yards aback she gathers sternway: at half a knot astern the helm is put amidships, and
you are told.
${more("sails.md")}`,
    examples: { orders: [],
      commands: ["lay all aback", "all aback", "stop her", "back the main topsail", "back the main and mizzen topsails", "back the topsails", "back the main yard", "back the mainsail",
        "lay all aback at once", "back the main topsail at once", "fill the sails"] },
  },
  {
    id: "sweeps", title: "Sweeps", aliases: ["sweep", "oars", "row", "rowing", "calm", "becalmed"],
    summary: "row her with the long oars: made ready, a distance, a turn where she lies, stopped",
    guide: "sails.md",
    body: `SWEEPS

A brig-sloop, a gun-brig or a lugger carries sweeps: long, heavy oars worked by several men each
through ports low in her side. In a calm they are the only way to move her or turn her.
  out sweeps                  every sweep manned: the Pelican's take four minutes to get out and
                              48 men, and give her 2 knots in a flat calm
  ready the sweeps            three of the four minutes done beforehand, under sail or not
  sweeps only                 out sweeps, and the sail taken in
  how are the sweeps?         how they stand, what they will do for her, and what to tell them
  man half the sweeps         half the men, about 0.7 of the speed
  lay in the sweeps           in two minutes, and the men go back; "secure the sweeps" if ready
  relieve the men at the sweeps  fresh men in their place

With no sail set and the sweeps out, or going out, she is rowed: no order to move makes sail,
tacks or wears. Name the sweeps, and they are got out for it and the sail comes off her:
  proceed 100 yards           (or cables, or fathoms) that far, and stopped there
  turn her around             end for end where she lies, about five minutes. So is a course:
                              "north" has one side pull and the other back
  stop her                    the men back water till the way is off her ("hold water")
  make one knot               that and no harder
  use the sweeps to move us forward 100 yards; have the sweeps turn us around
Made ready and no sail set, they are got out for such an order of themselves. Laid in, with no way
on her and the ground close, the master asks, and makes no sail for it.
Stopped or hove to, they lie on their oars till there is a course, a distance or a speed for them.
At anchor, "steer north" turns her head to it, ready to weigh; a wind slows it.

They do nothing once the sails draw: past 4 knots the master will not get them out, nor in a sea
of a metre and a half. After an hour the men tire and she slows by an eighth: relieve them, or lay
the sweeps in for a quarter of an hour. At quarters the men come from the hands to spare and then
the after guns' crews; back at the guns they load a tenth slower for half an hour.

The officers offer them when they matter: the master becalmed, or head to wind with a shoal close
as she weighs; the first lieutenant at quarters in a calm, to sweep down on an enemy. In action a
ball may break one. The French brigs and luggers carry them too.

To try them: npm start first-command -- --calm
${more("sails.md")}`,
    examples: { orders: [],
      commands: ["out sweeps", "ready the sweeps", "how are the sweeps?", "use the sweeps to move us forward 100 yards", "have the sweeps turn us around", "hold water", "man the sweeps", "sweep her", "man half the sweeps", "lay in the sweeps", "in sweeps", "relieve the men at the sweeps", "fresh hands to the sweeps"] },
  },
  {
    id: "wounded", title: "Struck down", aliases: ["wound", "cockpit", "struck down", "discretion", "nerve"],
    summary: "with --nerve: the captain wounded, his orders sent up to the first lieutenant",
    guide: "first-command.md",
    body: `STRUCK DOWN

Only with the ship's company in action switched on (npm start first-command -- --nerve), which is
still being built. In a real fight a man struck down near where you stand on deck may be you. You
are wounded and carried below to the cockpit, and are out of the fight for the rest of the day
(about one first command in ten). You are never killed, and you are well again by the next mission.
The first lieutenant takes the deck at once ("I have the ship! Stand to your guns!"), which halves
the shock of your fall to the people, unless the officers have fallen already.

In the cockpit you have no chart and no compass, and cannot go on deck again: the surgeon will not
hear of it. The first lieutenant has the ship. He fights her against the nearest enemy fighting
us, turns to the next when she strikes or breaks off, and with none left waits for your orders.

Your orders still go up to him, by a midshipman: each is carried out about a minute after you
give it. An order of yours for the ship stops him fighting her his own way until you say:
  fight her as you see fit    the fight is his again ("use your discretion")
Status, help and the clock answer at once.
${more("first-command.md")}`,
    examples: { orders: [], commands: ["fight her as you see fit", "use your discretion"] },
  },
  {
    id: "time", title: "Time and pausing", aliases: ["clock", "pause", "next", "wait", "speed", "autopause", "rate"],
    summary: "the clock, rates, next and wait, auto-pause",
    guide: "time.md",
    body: `TIME

  pause | resume | go         stop or restart the clock (any order also restarts it, the colours
                              or quarters as much as a course); carry on,
                              very good or continue, to a report, restart it too
  x1 x5 x7 x20 x100           the rate: game seconds per real second, any whole number from
                              x1 to x100
  next                        run on quickly until the order in hand is done (a course of set
                              length run, a mark rounded, a tack finished). With no definite end
                              (a course with no distance, no orders) he asks first, once a day.
                              A boat away on a landing: until she is sighted, or anything happens.
                              On a long passage of the master's, and in a raid: to the first thing
                              that matters, past shifts of wind, courses steadied on and sail set.
                              With the night's one task waiting for your yes or no, you are asked
                              for it each time; after a no, not again till things have changed
  next 30                     run on for 30 game minutes at most
  wait 10                     run on 10 game minutes (default 10), and past the order's end; or
                              "give me ten minutes' peace". "Wake me if anything happens": next
  call me at eight            run on to that hour (wait until 20:00 too), stopping only for
                              trouble, a question or your night orders; not for reminders or
                              the wind's reports

While time runs on, the officers report every 15 game minutes (the time; the bell only at the
half hour, when it is struck), and the game stops for anything that needs you.
What stops it is the auto-pause setting:
  autopause normal            (the default) in real time, only what you must decide now: trouble,
                              fire opened on us, a mast lost, a ship striking, a new sail, a
                              question that cannot wait, an order's aim reached; the rest is told
                              as she runs on. Run on fast (next, wait, above x5): all but routine
  autopause aggressive        also every report, offer and question, in real time too
  autopause off               nothing stops the clock but you
  autopause                   say which is set

Alongside a vessel you mean to be close to (one you lay aboard, keep station on, grapple, or
engage at quarters) a gentle or firm touch is told once and the game runs on; a hard blow stops it.

When the game stops it calls for orders (⚑). Answer with resume or next to carry on, belay, or
a new order. When it stops for an officer's question, resume asks it again: answer yes or no,
or give an order; a question that can wait (⚑) does not hold it, and resume runs on. While Jev
or Claude is reading an order (help speech) the clock stands still.
A question asked as she runs on shows ⚑ in the prompt (captain ⚑>) until it is answered or
passes. The prompt reads captain (stopped)> while the clock is stopped. A
question asked back ("Belay which, sir?") that your next line does not answer is dropped, and the
clock goes on, unless that line pauses it or asks again.
${more("time.md")}`,
    examples: { commands: ["pause", "resume", "go", "x5", "x7", "next 30", "wait 10", "call me at eight", "wait until 20:00", "autopause normal", "autopause aggressive", "autopause off", "autopause"] },
  },
  {
    id: "officers", title: "Officers and their questions", aliases: ["officer", "answer", "answers", "reply", "master", "lieutenant", "silence", "questions", "inquiry", "names", "name"],
    summary: "who speaks up and why, answering their questions, silencing them",
    guide: "officers.md",
    body: `OFFICERS (each line begins with who says it: "Master: Steady, sir: ESE."; an officer with a name,
in the first command, in full the first time, then short: "Mr Ashby (1st Lieut.):".)

  The master         sail (too much, too little, studding sails forward of the beam, headed, canvas
                      flogging in a wind that will split it), a tack she will not stay through
                      (asked when you order it), a course she will not lie (asked when you order
                      it), lying in irons or stalled under your orders (he offers to get her under
                      way), griping up with her helm hard over (he offers to brail up the spanker),
                      and dangers on the course: a buoy ahead, a mark on the wrong hand, finishing
                      early, standing on too far, losing the station
  The first lieutenant  your aims: ground made toward the mark, the time allowed; beating to
                      quarters with a vessel to board, and the retreat with none left
  The officer of the watch  cries out when she is about to touch something

An officer gives a matter a little time before he speaks (a gust is not a reason), then puts a
question with a proposal, and the clock stops. The call for orders (⚑) says whom to answer.

Your answer:
  yes | aye | make it so      he carries out his proposal as your order
  no | not now                he says what he will not do and lets it be, and raises it again
                              only after a while (longer each time you say no) or if it grows worse
  wait | heave to | send her  offered two ("heave to, or wait?"): the first is a yes, the other no
  yes, Mr Penhallow           with two of them waiting, his (or "no, Mr Penhallow"), not the last's
  I know it | I mean to       noted: he waits four times as long; sooner only if much worse
  say no more of it           never again about this matter while it lasts
  don't trouble me with such things   nothing of this kind at all, until you say:
  speak freely                lift every silence (status lists what is silenced)
  any order                   an order of your own answers the question too (resume asks it again)

A question left open gives way to a danger, and to a night's work that will not wait (their light,
the surf, the tide); it is put again after. A yes within five minutes still answers one dropped.
The officer of the watch's cry is never silenced. With a Jev key, answer in your own words.

At quarters the vessel engaged is meant to be close: they warn of her only if she will be run
aboard hard, over a knot and a half. Other matters once unless worse; more sail not at all.

At the guns, cleared for action against a ship (help firing): the lieutenant of the main deck says
"Starboard guns bear, sir", or that she bears on a side not run out; the first lieutenant, "The
Circe will bear on our starboard side in two minutes, sir", and, once her shot arrives, what she
fires and where ("The Circe is firing chain at our rigging, sir"; round at the hull is not said);
the lieutenant of the deck, "We're firing over her, sir" or the lee guns short, with the heel; the
officer of the watch, her sails flying loose and her fire slackening. The master asks when she or
another enemy will rake you ("turn away", or "hold on"; once for each ship in a fight), and when the
heel keeps the lee guns from her ("Shall I shorten sail to double-reefed topsails?").
${more("officers.md")}`,
    examples: {
      replies: [["yes", "yes"], ["aye", "yes"], ["make it so", "yes"], ["yes, bend them", "yes"], ["no", "no"], ["not now", "no"], ["no, she'll do as she is", "no"],
        ["I know it", "noted"], ["I mean to", "noted"],
        ["say no more of it", "silence"], ["don't trouble me with such things", "silence-kind"]],
      commands: ["speak freely"],
    },
  },
  {
    id: "trials", title: "Sea trials", aliases: ["trial", "buoys", "course", "round", "par", "penalty", "race"],
    summary: "the buoy courses: written orders, marks, rounding, penalties, par",
    guide: "sea-trials.md",
    body: `SEA TRIALS

Timed courses round buoys, with written orders from the Port Admiral:
  npm start windward-leeward | out-and-back | out-and-back-tide | triangle | narrows | bring-to
or choose one from the level menu (npm run game). The hoy, the cutter and the great guns at a mark
are trials too: help boarding, help follow, help mark. Once a trial is accomplished, here or
on the working-up board, the menu marks it [x] with its best grade and time.

  orders                      the written orders again, and how each part stands
  course                      the legs, your progress, splits and the result
  marks                       each buoy and boat in sight: bearing and range by eye
  what do I do now?           the trial's next step, and the order for it

Con her yourself with the usual orders, or let the master do it:
  round No. 1 to larboard     he sails to the mark and round it, leaving it on that side
  make for No. 2              he steers for it, beating up to it if it is to windward
  make for a mile north of the cove   a point given from a mark; "a mile off the cove": seaward
  bring to by the mark boat   he works up to it and heaves to close by
  sail the course             he sails the rest of the course himself
Marks go by name ("No. 1", "the mark boat", "the pin") or by role ("the weather mark").

The rules:
  - The clock starts as she crosses the start line and stops at the finish. Bring to has a start
    line too, seven cables to leeward of the mark boat; its clock stops when she has held station.
  - Leave each mark on the side the orders say. Pass it on the wrong side and you must go back
    round it ("unwinding"); the master will warn you before it happens.
  - Touching a buoy or boat adds 15 minutes.
  - Each trial has a time allowed. Finishing with a mark not rounded does not count.
  - Par is the master's own time for the same trial, wind and seed. It is never shown: beat it.
  - Finished inside the time allowed, a trial is accomplished, and graded: highly creditable
    (at or inside par, no touches), creditable (within 15% of par), or satisfactory.
    The course command gives the result once she has finished.
${more("sea-trials.md")}`,
    examples: { orders: ["round No. 1 to larboard", "make for No. 2", "make for two cables east of the pin", "bring to by the mark boat", "sail the course", "round the weather mark to larboard"], commands: ["orders", "course", "marks"] },
  },
  {
    id: "pilotage", title: "Pilotage: into Erquy roads", aliases: ["erquy", "erquy roads", "roads", "berth", "plateau", "directions", "sailing directions", "faden"],
    summary: "the pilotage trial: into Erquy roads among the rocks on a falling tide",
    guide: "sea-trials.md",
    body: `PILOTAGE: INTO ERQUY ROADS

  npm start pilotage
HMS Albatross, brig-sloop, seven kilometres north of the Cap d'Erquy at eight in the morning of
7 May 1796, two hours after high water at springs. The tide falls eleven metres, to low water at
about a quarter past twelve. Bring her to an anchor in Erquy roads, south-west of the cape, within
two cables of it, where she will lie afloat at low water. Her cables are bent.

A rocky plateau lies between her and the cape, covered now and drying as the tide falls. The
chart is the old French one: it may make the rocks worse than they are, or leave some off.

  make for Erquy roads        the master lays his way among the shoals, by the chart, wanting
                              a fathom under her at the lowest of the next two hours
  come to an anchor           (or anchor here): he brings her up where she is
  keep the lead going         a cast every 45 seconds: the lead tells the truth
  orders                      the written orders again, and how the trial stands
  directions                  below, the sailing directions for this coast, each by its source;
                              directions 2 reads the Jersey pilots' remarks on Erquy road

The clock runs from the start until she is brought up within two cables of the roads.
  each time she takes the ground       fifteen minutes
  brought up where she would take     fifteen minutes more: the umpire works it out as she
  the ground at low water             brings up, over the circle she may swing in
  bilged on the rocks                 the trial is lost.
The master's own run sets par, which is never shown; he says how it went in words.

Help lead for the lead and the tide, help anchor for coming to and riding.
${more("sea-trials.md#pilotage-into-erquy-roads")}`,
    examples: { orders: ["make for Erquy roads", "come to an anchor", "keep the lead going"], commands: ["orders", "directions"] },
  },
  {
    id: "boarding", title: "Boarding the hoy", aliases: ["hoy", "grapple", "grapnels", "boarders", "cast", "quarters", "beat", "clear", "secure", "retreat"],
    summary: "chase the hoy, lay her aboard at her speed, grapple and board her",
    guide: "boarding.md",
    body: `BOARDING THE HOY

The dockyard hoy lies moored to her buoy beyond a start line:
  npm start hoy
As you cross the line she slips her buoy, makes sail, and after two or three minutes stands away
at four knots, 80 to 150 degrees off the wind, keeping that angle as the wind shifts. Catch her,
range up alongside at her speed, grapple and board her. In working up she is the second part.

  beat to quarters            the drum beats (or clear for action; add "quietly": no drum): every
                              man to his station at once, cleared in six ("are we at quarters?")
  beat the retreat            stand down from quarters (or secure from quarters)
  lay her aboard              the master chases her, comes up on her quarter and lays the ship
                              alongside at her speed ("come alongside the hoy"). "starboard side
                              to" names our side, "on her lee side" hers; else he takes her
                              weather side, or her lee if close under it
  grapple her                 throw the grapnels ("throw the grapnels"): only with her abreast,
                              rail to rail 8 m or less, within a knot of her speed, heads within
                              30°. "belay grappling" (or "avast heaving") stops the throwing
  boarders away               when she is fast ("away boarders"), and cleared for action: the
                              boarders are mustered as she clears ("prepare boarders" asks after
                              them, and is no order to board). A minute later she is taken
  cast off                    let go the grapnels; not while the boarders are aboard her
  shiver the main topsail     spill a sail's wind to slow her; "shiver the topsails": all three
  spill the sails             spill every sail at once, kept set; "fill the sails" again
  lay all aback               stop her: after yards aback, the rest spilled (help sails)
  back the mizzen topsail     brace it aback to hold her back; "fill the mizzen topsail" again.
                              The mast's course is hauled up. A mast is weaker from ahead: in
                              a fresh breeze the master takes in the topgallant above it first
                              and asks; answer no and it is backed at once, at the mast's risk

How it goes:
  - Laying her aboard, the master names the side and the way there, then each stage as he comes
    to it ("Abreast of her, sir: edging in."), without stopping the game. status shows the stage.
  - The sail is his while he does it: he makes sail to come up with her and shortens it before
    he ranges up, saying so and not asking. A helm order or a sail order of yours (a sail worked
    by hand too) ends his work, and says so: "I leave off laying the hoy aboard."
  - The grapnels go across every 15 seconds, fore and aft together when she lies close and steady.
    When one holds forward and one aft, she is hauled in and lashed: "Fast, sir, fore and aft."
  - Out of reach for two throws running, the men leave off and say why: too far off, too much
    way between you, drawn ahead or dropped astern. A line that held is torn away.
  - Coming against her: up to half a knot is a gentle touch, to a knot and a half a firm knock,
    told once while she rubs along the side; beyond that a hard blow, which stops the game and
    adds 15 minutes as a buoy does.
  - Finished when the boarders report her taken; the time runs from the start line.
${more("boarding.md")}`,
    examples: { orders: ["lay her aboard", "lay her alongside, starboard side to", "come alongside the hoy on her lee side", "lay her aboard to windward"], commands: ["beat to quarters", "prepare boarders", "grapple her", "belay grappling", "avast heaving", "boarders away", "cast off", "back the mizzen topsail", "beat the retreat"] },
  },
  {
    id: "station", title: "Keeping station", aliases: ["match", "pace", "chase", "separate", "keep", "company", "distance", "parallel", "gain", "knots"],
    summary: "match a vessel's speed or course, gain on her, keep station, close, open; hold a speed",
    guide: "station-keeping.md",
    body: `KEEPING STATION

"Her": the vessel boarded, else the one you named last (ten minutes), kept station on, under our
guns, or the only one in sight. Unclear, or one he cannot see: "Which vessel, sir, the hoy or the
cutter?" The watch follows
every vessel in sight (help watch), so as a rule he has her course and speed already and says
them with the order ("I make her four knots, steering W"). He sails her by his table and spills.

  match speed with the hoy    a sail order: her speed through the water, no more; the helm stays
                              yours. No distance is held ("half a knot over her" mends a slide)
  match course with the hoy   a helm order: he steers her course and follows her when she alters.
                              It keeps no station. "match course and speed with the hoy": both
  give us a knot on the hoy   her speed and a knot over, no distance held: you gain at that rate.
                              "half a knot slower than her": under. "match her speed" ends it
  make four knots             a speed of our own, held by the sails; or "steer SSE at 3 knots"
  keep station two cables astern of the hoy
                              he cons. Astern is on her track: you turn where she turned ("follow
                              the hoy"). Also ahead, bow, beam, quarter; any side: "on her lee
                              beam, half a cable off". No distance: a cable. "Close with her to 2
                              cables running parallel to her", "run alongside her at 2 cables": beam
  follow her motions        astern in her wake, the officer of the watch at the helm, thirty
                              seconds late at each of her turns; the master holds her speed. No
                              distance named: the master's if he keeps station astern, else as now
  close on the hoy at a knot until a cable off
                              he closes at the rate and holds the station: "Closed to a cable of
                              the hoy, sir". He ends with her on his beam; an armed enemy on her
                              quarter, keeping out of her broadside's way. No rate: his best,
                              easing to half a knot at the end. No distance: a cable
  separate from the hoy at 1 knot until 3 cables off
                              the reverse. No distance: as far as her flags are read by glass
  make for the brig           a ship: he steers for her to a cable off; "intercept": where you meet

Distances: cables, yards, miles, half pistol shot (20 m), pistol shot (40 m), half musket shot
(90 m), musket shot (180 m), hail (150 m), point blank (275 m), gunshot (750 m).

How it goes:
  - Each order stands until another ends it. A helm order ends the ones he cons and his steering
    of her course; a sail order the rest, but a close goes on under it (the sail is then yours).
  - No more sail than she can carry ("she has the heels of us"); on an enemy in action, no less
    than topsails and three knots: rather than slow, he sheers off her course.
  - By a vessel lying still, lowering her sails ahead, or (on station) under a knot, he heaves to.
  - Closing her when she is abaft our beam and coming on: with the weather gauge he lies slow for
    her, else he stands toward her. On station he is silent about sail; the cry for touching stands.
  - A ship lost in fog: "I've lost her in the fog, sir"; he keeps station where she would be.
${more("station-keeping.md")}`,
    examples: {
      orders: ["match speed with the hoy", "match course with the hoy", "match course and speed with the hoy", "steer her course", "give us a knot on the hoy", "half a knot slower than her", "make four knots", "keep station two cables astern of the hoy", "follow the hoy", "follow her motions", "keep station on her lee beam, half a cable off",
        "close with the hoy to 2 cables running parallel to her", "run alongside the hoy at 2 cables", "close on the hoy at a knot until a cable off", "chase the hoy", "intercept the hoy", "separate from the hoy at 1 knot until 3 cables off", "draw off from her"],
    },
  },
  {
    id: "watch", title: "The watch on vessels", aliases: ["lookout", "lookouts", "vessel", "vessels", "figure", "fix", "reckoning"],
    summary: "what the watch makes of each vessel in sight: her course and speed, and how soon",
    guide: "station-keeping.md",
    body: `THE WATCH ON VESSELS

The watch follows every vessel in sight from the moment she is seen, whether or not any order is
about her. The lookouts see her; the deck takes her bearing and range every few seconds and works
her course and speed from them; the master says the figure.

  what do you make of the hoy?
                              a question, not an order: how she bears, how far off, and the
                              figure. "The hoy bears W by N, right ahead, 2 cables off, sir. I
                              make her four knots, steering W by N." Also "where is the hoy",
                              "how does the hoy bear", "how fast is she going", "what is her
                              course and speed", "what's the range?" (of the vessel in hand).
                              A buoy may be asked of too (help sight).
                              "What sail is she carrying?" adds what she is under. A ship that
                              has struck is said so first: "Vigilante has struck, sir. She bears"
                              Then what she fired in ten minutes ("how is she firing?" too)

How it goes:
  - A first figure takes 45 seconds of watching within seven cables, a minute at a mile, a
    minute and three quarters at two miles, about two and a half minutes at three. Asked sooner,
    he says how long: "I shall have her course and speed in half a minute."
  - An order about a vessel (help station) is answered with her figure: "Match the hoy's speed,
    aye aye, sir. I make her four knots, steering W by N." Before there is a figure the order is
    taken all the same: he says the wait, and acts when he has her.
  - He does not give the same figure twice within two minutes. Changed by more than a quarter of
    a knot, or by a point of course, he says it again.
  - The figure lags when she turns or changes speed: it is a straight track through the last
    minute and a half of sightings, and more when she is far off.
  - A vessel lost from sight, or made fast alongside, is dropped. Seen again, the watch on her
    begins again from nothing.
  - One speed order after another (her speed, a knot over it, a speed of our own, in any order):
    he goes on from the sails as he has them spilled, and judges the new speed at once. Your own
    sail order ("set topsails", "fill the sails") still takes the sails back: he fills them.
  - To slow her he eases every sail alike, or in a frigate shivers and backs sails by his table, and
    keeps her easy on the helm either way. It takes minutes for the way to come off: "I'll tell you
    when she's down to it", and he does. He shortens sail if what is set gives far too much.
  - When she will go no slower: "I cannot hold her under three knots on this course and keep her
    handy, sir. If you want the way off her, I'd heave to."
${more("station-keeping.md")}`,
    examples: { commands: ["what do you make of the hoy?", "where is the hoy", "how does the hoy bear", "how fast is she going", "what is her course and speed", "what range is the hoy at?"] },
  },
  {
    id: "con", title: "Who has the ship", aliases: ["helm", "conning", "intentions", "intend", "hands", "who"],
    summary: "who has the helm and the sails, you or the master; ask him what he intends",
    guide: "officers.md",
    body: `WHO HAS THE SHIP

Two things can be held: the helm (what course she steers) and the sails (what canvas she carries
and how it is trimmed). Both together are "the ship". You have one when your last order about it
stands as you gave it. The master has one when you gave him an aim and left the means to him.

  The helm goes to the master   a vessel's course, a course round marks, beating to a mark
  The sails go to the master    a sail plan by name (the most he will set; fighting sail and the
                                courses hauled up are one), a speed of our own, a vessel's speed,
                                all sail she'll bear
  The ship goes to the master   a station on a vessel, closing or opening from her, laying her
                                aboard
  The helm comes back to you    steer a course, full and by, so many points to larboard or
                                starboard, tack, wear, heave to
  A sail comes back to you      a sail set or reefed by name while he keeps the rest: "The fore
                                course is yours, sir; I keep the rest." Taken in, it lowers his plan
  The sails come back to you    heave to. And at your word: "I have the helm" (the sails, the ship)

He says so each time one changes hands:
  - "I have the sails, sir." "I have the helm, sir." "I have the ship now, sir.", and with the
    last what he means to do, unless the order he has just read back says it all.
  - "The helm is yours, sir; I keep the sails." "The sails are yours, sir." "You have the ship,
    sir."
  - When your own order caused it, he says it in his reply and the game runs on.
  - When he gives something back because his task is done (the course is sailed, the distance
    is closed), the game stops for your orders, under normal auto-pause as under aggressive.
  - When the next order of a sequence you gave takes it up ("wear, then match course with the
    hoy"), he says it and the game runs on.

  who has the helm?           a question, not an order: "The helm is yours, sir; I have the
                              sails. I intend to hold the hoy's speed with the sails." Also
                              "who has the con", "who has the sails", "who has the ship"
  what are your intentions?   what the master means to do with what he holds, at the stage he
                              has reached: "Sir, I intend to range up on the hoy's starboard
                              side at her speed and lay her aboard." Also "what do you
                              intend", "master, what are you about", "why this course?"
  what would you advise?      what would serve, as the master sees it: the question he would
                              have put to you, asked now ("Shall I box her off, sir?"), and
                              yes does it. Aground, or with a level's aim in hand, the next
                              step, as "We might stand in (make for the cove)", and yes does
                              that. Also "I'd welcome your advice on our situation", "what
                              would serve", "which do we fight first?"

status shows the same in a line beginning "Con:".
${more("officers.md")}`,
    examples: { orders: ["who has the helm?", "who has the con?", "who has the sails?", "who has the ship?", "what are your intentions?", "master, what are your intentions?", "what do you intend?", "master, what are you about?", "what would you advise?", "master, what would serve?", "what do you recommend?", "which should we fight first?"] },
  },
  {
    id: "boats", title: "The ship's boats", aliases: ["boat", "cutter", "jolly", "hoist", "hoisting", "stove", "away", "recall", "veer", "painter"],
    summary: "hoist the cutter or jolly boat out and in, tow her astern, send her away, recall her",
    guide: "boats.md",
    body: `THE SHIP'S BOATS

In use: the cutter; if named, the jolly boat (slower, one prize crew) or the launch (holds most).

  hoist out the cutter        (or out cutter, get the cutter out, lower the cutter). From the
                              booms six stages, eight minutes in a light breeze; from davits (the
                              sloop's boats) lowered and manned, three. Then she lies alongside
  hoist in the cutter         (or in cutter), when she lies alongside: four and a quarter minutes
                              (to davits, two and a half). Coming back, she is hoisted in when here
  clear away the cutter       (or ready the cutter; ready all boats) her crew mustered and armed,
                              her officer named: three minutes; out from the hook on, manned soon.
                              secure: stood down. belay: hands stop; afloat, "shall I hoist her in?"
  away the cutter             (or send her away). Her midshipman sails a course you are not told,
                              signalling each turn (help signals), then lies to
  tow the cutter behind us    (or veer the cutter astern): lowered with the way off, veered astern
                              empty, clear of shot; sent, hauled up, manned and away in two minutes;
                              brought up (haul her up), lies there manned. Two knots or less;
                              force 5+, may swamp. tow all three boats: in line, each costs her way
  recall the cutter           (or call her back; or keep her alongside, and he'll not ask to send
                              her again). Hailed within a cable, else her pendant over a weft at the
                              main (by night a lantern). It undoes what she was told before. She
                              comes to leeward. Over three knots, the master offers to heave to
  what's the status of the cutter?   (where is the cutter?, status) what she is about, how long

Heave to first: the danger is the boat alongside with a tackle on her, lowered or hooked on.
  - Under a knot and a half of way, in force 4 or less: no danger (drifting sideways is not way).
  - More way: she may be stove (her planking broken in) against the side. One chance in four at
    two knots, nearly certain at four. Force 5: the sea alone may do it, one time in ten; force
    6, one in three. A stove boat is lost for the day.
  - Out, she waits at the falls for the way to come off; "lower her now" takes the risk. In,
    the first lieutenant: "Shall I wait until the way is off her?" Yes or silence: then. No: now.

How it goes:
  - A boat does the last thing ordered of her: what was ordered before is given up, and he says so.
  - The work takes 1.3 times as long in force 4, 1.7 in 5, 2.5 in 6; refused in 7. Drill helps.
  - One boat in the tackles at a time, the others in turn. Guns abreast one alongside hold fire.
  - At quarters her crew (marines, prime seamen, hands to spare) go with her; prizes keep theirs.
  - She comes to your lee side. Recalled with the ship not hove to nor at anchor, the first
    lieutenant offers to heave to. In a slight sea she hooks on to us at up to 3 knots; rough, 2.
  - She waits for your signal: three minutes lying to at the end of her course and the first
    lieutenant offers to recall her, again after 3, 6 and 12 minutes. Ordered hoisted in, laid
    aboard or grappled while away, she comes to us: he offers the same.
  - She tacks in seconds, an oar taking her head round. Helpless in our way, the master gives way.
  - Force 6: she may swamp. Ensign union down (distress); she makes for us, a prize, or runs.
${more("boats.md")}`,
    examples: { commands: ["hoist out the cutter", "clear away the cutter", "ready the cutter", "ready the cutter and jolly boat", "ready both boats", "belay hoisting out the cutter", "secure the cutter", "away the cutter", "recall the cutter", "keep the cutter alongside", "hoist in the cutter", "hoist out the cutter and tow her astern", "tow the cutter and jolly boat behind us", "tow all three boats", "hoist out all the boats", "haul the cutter up alongside", "bring up the jolly boat", "what's the status of the cutter?", "status", "marks"] },
  },
  {
    id: "signals", title: "Signals", aliases: ["signal", "flags", "flag", "lookout", "midshipman", "pendant", "preparative", "answering"],
    summary: "the cutter's flag signals, who reads them, and what happens when they cannot be read",
    guide: "signals.md",
    body: `SIGNALS

A boat away from the ship speaks to her with flags. The masthead lookout sees that a hoist
(flags run up together) is flying; the signal midshipman reads it with his glass.

The cutter signals a cable short of each turn of her course, at her masthead:
  21 to 28                    alter course in succession, 1 to 8 points to starboard
  31 to 38                    the same to larboard
  70                          my course is completed (she lowers her sails at her last point)
The preparative flag flies above the number as a warning. When she hauls it down, she turns.

What you hear:
  Lookout: Deck there! The cutter's made a signal.
                              5 to 20 seconds after it flies
  Signal midshipman: Signal from the cutter, sir: number 33, alter course in succession, three
  points to larboard. I have answered it.
                              10 to 30 seconds later. He hoists the answering pendant himself.
                              Answered, she turns at her point; if not, she stands on a minute
  Signal midshipman: The cutter's preparative is down, sir: she alters course.
Normal auto-pause stops for the reading, and for the preparative only if you are conning.

When he cannot read her flags he tells you, and why:
  - "her flags blow straight toward us" (or "away"): within 20 degrees of end-on, unreadable.
  - "she is too far off for my glass": beyond about a mile broadside on, less at an angle. He
    warns of it, and of her flags end-on, before she signals: "Should the cutter signal now".
  - He asks what to do: "Shall we take station astern of her, sir?", "Shall we haul out to
    windward of her wake, sir?" or "Shall we close her, sir?". Yes gives the master the order.

  what was her signal?        (or what's the signal?) the midshipman says the last one again: its
                              number, its words and when he read it, and whether she has turned

Your own signals to her:
  answer it                   hoist the answering pendant yourself, for a signal he cannot read
  repeat                      (or ask her to repeat it): the interrogative pendant. She makes
                              her signal again, once for each turn, and waits a minute more

The recall (recall the cutter) is your signal to her: her pendant over a weft, at the main.
  - Her officer sees it 5 to 20 seconds after it flies, within about 1.7 miles, and has read it
    10 to 30 seconds later unless your flags are end-on to him. Then he answers and turns back:
    "The cutter answers our recall, sir." Within a cable she is hailed instead.
  - Unanswered after 90 s, he fires a gun with it (by night, shows a lantern) and says so. Any
    other signal she cannot read is given the same, and she stands toward you till she can.
  - recall the cutter quietly: no gun without your word. So too, of itself, darkened at night, with
    a boat gone in to land, or under false colours. fire a gun to recall her: both at once.
${more("signals.md")}`,
    examples: { commands: ["away the cutter", "answer it", "repeat", "what was her signal?", "recall the cutter", "fire a gun with the recall", "status"], replies: [["yes", "yes"], ["no", "no"]] },
  },
  {
    id: "colours", title: "Colours", aliases: ["ensign", "ruse", "tricolour", "false", "nation"],
    summary: "the national flag she flies: French colours as a ruse, and your own before you fire",
    guide: "signals.md",
    body: `COLOURS

Colours are the national flag a ship flies. Yours shows none until you hoist them, and the
status line then says which she is flying ("Colours: French."). The signal midshipman answers.

  hoist French colours        (or show French colours, hoist false colours, hoist the
                              tricolour): the French colours from the flag locker
  hoist our colours           (or show our colours, hoist the ensign, run up our English
                              colours, the navy colours, the red ensign): your own
  haul down the French colours  (or strike French colours, show no colours): none

Showing another nation's colours to close an enemy was a lawful ruse of war, provided a ship
hoisted her own before she fired a gun. Firing under false colours was perfidy, and with the
enemy in sight, firing under no colours is judged the same: the first lieutenant asks first.

Hauling down your own colours with an enemy in sight is to strike, to surrender: the first
lieutenant will not do it. Out of sight of any enemy, they are taken in.

The private signal: an escort may test a stranger closing her convoy with the secret signal of
the day. You have no answer to it. Unanswered in three minutes, she knows you, and every master
who sees her hoist doubts you. You can gain time with a ruse, said in your own words:
  gain time                   (or stall her): the signal midshipman picks a ruse
  run up a wrong signal slowly, foul the signal halyards, hoist and lower some flags
  what can we answer?         what may be said back to a signal, a light or a hail
  fire a gun to leeward       a friend's sign, with no shot: under French colours it buys a
                              minute too. To windward it is a challenge, heard as any gun.
Each buys a minute or two; a ruse used again buys less. A later one may be seen through: it buys
nothing more, but she keeps to the time already bought.
${more("signals.md")}`,
    examples: { orders: ["hoist French colours", "hoist our colours", "haul down the French colours", "gain time", "foul the signal halyards", "run up a wrong signal slowly", "hoist and lower some flags", "fire a gun to leeward", "fire a gun to windward"], commands: ["status"] },
  },
  {
    id: "disguise", title: "Disguise under false colours", aliases: ["disguise", "wave", "cheer", "slack", "merchantman", "masquerade", "french"],
    summary: "look a harmless Frenchman: wave, the people below, a hail in French, a slack ship",
    guide: "first-command.md",
    body: `DISGUISE UNDER FALSE COLOURS

Under French colours a merchant's master sees through you as you close, by your build and your
crowded deck: an ordinary one at about half a mile (four to six cables, by his own eye), a timid
one a cable further off, a stubborn one never; within hail any other sees you plain. Most run
before they are under your guns. A disguise brings him nearer before he sees it. It works on the
merchants only: an escort's officers see through you within three cables as before.

  have the people wave and cheer   a minute's cheer, then back to work. Seen within seven
                              cables, it brings him a cable nearer before he sees through you
                              (a timid master half a cable), and half as far at each cheer
                              after in the same approach. Cheer before he knows you: at seven
                              cables it is in time. Not again within a quarter of an hour. It
                              brings the people up from below. Not under our colours. "Give
                              her a cheer" is this, but at quarters with --nerve a rally.
  send the people below       all but a dozen hands: wherever he can make out your people,
                              he sees through you at about three cables, not five. The sails
                              take about three times as long to work, and no gun is worked.
                              "Up the people", or beating to quarters, brings them up. To beat
                              to quarters quietly, the first lieutenant asks first, for it
                              shows them.
  hail her in French          an officer with French hails every friendly merchant within
                              hail. Mr Lisle speaks it like a Frenchman: for ten minutes she
                              takes you for a friend, even within hail. An officer with poor
                              French gives you away about one time in three. With no one
                              able, or Mr Lisle away in a boat: "None of us has the French
                              for it, sir."
  look like a slack ship      the master's standing order: no topgallants or studding sails,
                              and a coaster's careless trim. He sees through you at about
                              four cables, not five, and she loses about a tenth of her
                              speed; the master sets no more of his own. Only your order to
                              make all sail, or more sail, ends it.
  up the people               the people up from below, or the cheering stopped
  belay the disguise          all of it ended

With the ship's company in action (--nerve), men below for a disguise are not men who ran.
${more("first-command.md")}`,
    examples: { orders: ["have the people wave and cheer", "send the people below", "hail her in french", "look like a slack ship", "up the people", "belay the disguise"] },
  },
  {
    id: "prize-signals", title: "Signalling the prizes", aliases: ["prize-master", "pendants", "plymouth", "sent-in", "hail"],
    summary: "flag signals to our prizes and boats: heave to, close, a course, keep distance",
    guide: "first-command.md",
    body: `SIGNALLING THE PRIZES

A prize taken carries a prize master with written orders. His standing orders: keep two miles
from the enemy, bearing away from the nearest armed enemy when nearer, lying to when clear. Boarded
from our own side and cast off, she carries out what she was last signalled as soon as she is clear.
Each prize has a pendant of her own; name her by her name and the signal midshipman hoists it.

  signal the Marie-Jeanne to heave to          (or lie to); her standing orders still hold
  signal the Marie-Jeanne to close             she lies within hail, near enough to tow
  signal the prizes to follow me               all prizes: in our wake, two cables astern
  signal the Deux Frères to steer west for three miles and heave to
                                               a course to the nearest point; three miles
                                               if no distance is given; she heaves to after
  signal the prizes to make for Plymouth       or Falmouth, Portsmouth; Plymouth if no port
                                               is named. Hull down, she is sent in
  order the Marie-Jeanne to keep two miles from the Vigilante
                                               friend or enemy; a mile if none is given
  signal the prizes to annul that signal       back to what she did before it

  - Steps join with "and" or "then". A new signal to a prize replaces one still flying.
  - She notices the hoist and reads it with her master's glass, as the cutter does, then
    answers with the jack at her main. Too far, or our flags end-on to her, the signal
    midshipman says why after a minute and a half.
  - Only these signals are in her orders. A prize sent in still counts as taken.
  - Within a cable she is hailed instead ("hail the Deux Frères to follow us"), and does it at once.
  - A struck vessel with no prize crew of ours in her has no one to read a signal: he says so.
  - The cutter in tow astern of a prize: lay us within a cable of her with the way off both,
    then recall the cutter (or hoist her in): the prize crew veer her down to us.

A boat of ours away reads these signals too, under her pendant, as she reads the recall:
  signal the cutter to heave to                she lies to, her crew holding her with the oars
  signal the cutter to steer north             she steers it until told otherwise
  signal the cutter to pull west six cables    she makes that far, then lies on her oars
  signal the cutter to follow us               a cable or two astern; told if she drops astern
  send the cutter to lie by the Sainte-Anne    a cable off her on our side; she boards her when
                                               she strikes, if she has a prize crew left
  signal the cutter to keep a mile from us     she stands away to it, then lies to
  signal the cutter to close                   the recall
  signal the cutter annul                      back to the errand she was on
  - Coming back to us she obeys them too: heave her to so as to pass ahead of her.
    The annul brings her on to our side.
  - Within a cable the officer of the watch hails her instead ("Hailing the cutter, sir"), and
    she does it at once. She keeps a signal until another, or the annul.
${more("first-command.md")}`,
    examples: { orders: ["signal the prizes to make for Plymouth", "signal the prizes to follow me"], commands: [] },
  },
  {
    id: "warning-shot", title: "The warning shot", aliases: ["warning", "bows", "across", "summons", "bring-to-gun"],
    summary: "one gun fired a cable ahead of a vessel, to bring her to",
    guide: "gunnery.md",
    body: `THE WARNING SHOT

One gun fired across a vessel's bows, laid a cable ahead of her where she will be as it lands
(nearer, close on the beam, so long as it clears her stem), to tell her to heave to. The first
lieutenant chooses the gun: a loaded one whose training
covers the point, a long six before a carronade, the foremost first.

  fire a warning shot at the Deux Frères     (or a shot across her bows, put a shot across
                                             the Marie-Jeanne's bows, fire a shot ahead of her)
  fire a warning shot                        at the one last warned, or the guns are laid on

  - Not at quarters, only the long sixes: one gun's crew casts it loose and fires it in about
    two minutes.
  - At quarters, any loaded gun on her side; run out, it fires at the next moment in the roll.
  - No gun bears ahead of her: he says so. Put her on the beam, or, chasing her, beat to
    quarters and "shift the bow chasers forward" (help chasers): the shot is then theirs.
  - On the beam but too close aboard for a shot to clear her stem: he says so. Open the distance.
  - Under false colours he asks to hoist your own first, as for any gun.

It is heard five miles off like any gun, so every escort within hearing knows you. It may hit her.
A merchant's master weighs it as a shot fallen near him (help first-command); if it does not bring
her to, or falls wide of her, the first lieutenant says she stands on.

Within hail (a cable) a merchant may be summoned instead: "hail the Deux Frères and order her to
strike". Her master weighs it as he would the shot, and strikes for certain with your guns run out
and bearing on him; if not, "she makes no answer to our hail". An escort strikes to guns only.
${more("gunnery.md")}`,
    examples: { orders: ["fire a warning shot", "fire a shot across her bows"], commands: [] },
  },
  {
    id: "follow", title: "Follow the cutter", aliases: ["boat-ahead", "ahead", "lead", "leading", "wake", "succession"],
    summary: "the exercise: hoist out the cutter, follow her and her signals, recall and hoist her in",
    guide: "boat-ahead.md",
    body: `FOLLOW THE CUTTER

An exercise of working up's second part. The cutter's officer has a course you are not told:
  npm start boat                              the exercise alone, hove to by its mark boat
  npm start working-up -- --station boat      on the board, at its station

What is to be done:
  hoist out the cutter        the clock starts with this order (help boats). On the board, give
                              it within three cables of the exercise's mark boat and the
                              exercise begins of itself; or say begin boat first, anywhere
  away the cutter             she makes sail and stands away
  keep station two cables astern of the cutter
                              the master follows in her wake. Or con her yourself; or say
                              follow her motions, and the officer of the watch has the helm
  recall the cutter           when she signals number 70, her course completed (help signals)
  hoist in the cutter         when she is alongside. Stowed, the clock stops
  course                      how each part stands, and the time out of station so far

How it is judged:
  - Your time runs from the order to hoist her out until she is stowed again.
  - Your station is 1.5 to 2.5 cables behind her, measured along her wake, and within 1.25
    cables of it. It follows her wake round each turn: turn where she turned, not when.
  - Every second out of station while she leads is added to your time. The count begins when
    she has drawn a cable and a half ahead of you, and stops when she lowers her sails.
  - Running foul of her while she is away adds fifteen minutes: the gravest fault. From the
    order to recall her, a touch at a knot and a half or less is nothing, and so is touching
    her alongside on her boat rope. Touching the mark boat adds fifteen minutes.
  - A signal not answered costs the minute she stands on waiting for it.
  - Par is the master's own run, his own time out of station included. Grades as in help
    trials: at or inside par with nothing touched, highly creditable; within 15 per cent,
    creditable; inside the time allowed, satisfactory.
  - If she is stove in hoisting out, the exercise cannot be performed that day.
  - At the finish the master says how long she was in station, at how many of her turns the
    ship turned where she turned, and how quickly her signals were answered.
${more("boat-ahead.md")}`,
    examples: { commands: ["hoist out the cutter", "away the cutter", "recall the cutter", "course"] },
  },
  {
    id: "gunnery", title: "The great guns", aliases: ["guns", "gun", "cannon", "battery", "loose", "run", "ports", "awash", "carronade", "carronades", "load", "loading", "shot", "grape", "canister", "powder", "cartridge", "gunner"],
    summary: "cast loose, load, run out and secure the guns; shot, powder, ports awash",
    guide: "gunnery.md",
    body: `THE GREAT GUNS

Apollo carries 44 guns: 26 long 18-pounders on the upper deck, 13 a side, and 4 long 9-pounders
and 14 32-pounder carronades on the quarterdeck and forecastle. help firing for firing them.

  run out your guns           (or run out the larboard battery, run out). The ports triced up
                              and the guns hauled out, in seconds once she is cleared: "Starboard
                              guns run out, sir". Empty guns are loaded first
  cast loose your guns        (or cast loose, cast loose the starboard guns). Only for guns
                              secured again at quarters; a minute and a half: "Guns cast loose, sir"
  load with grape             (or load, load the starboard guns with double shot, double shot your
                              guns). Shot: round, double, bar, chain, grape, canister (or case).
                              Loaded with another, he asks to draw it ("They're loaded with
                              round, sir"); no, they fire it first. Before quarters, kept to clear
  run the guns in             (or run in the bow chasers) cast loose and loaded still, not lashed
  secure your guns            (or house the guns) run in, ports shut, lashed: a minute and a half
  draw the charges and reload (or reload with fresh powder) draw any stale charge and load fresh.
                              Clearing for action does it already
  status                      names the guns once they are worked
  which guns are loaded?      (or what are we aiming at? how are the guns manned?) what each
                              side's guns hold, their shot and aim, the powder, any silent

Name a side (starboard, larboard, or port) to work only that side; without one, both.

Loading and running out take an average crew about a minute and three quarters for a long
18-pounder (with pointing, a round in two minutes); a crack crew about a minute. A lighter gun
is quicker, a carronade quickest. One crew serves each pair of guns, one on either side of the
deck, and loads one at a time: loading both broadsides takes twice as long. Guns are housed
loaded. A gun short of men is slower, under half its crew silent: at quarters the first lieutenant
makes it up from idlers and hands to spare (marines, trimmers if sent) or says what would free men.

The powder: 80 rounds a gun (an exercise's allowance in its place), shot uncounted, in status.
Each gun loaded takes a cartridge; the gunner reports a quarter left and none, then guns run empty.

The guns are kept loaded at sea, housed and lashed for sea. Beating to quarters casts them loose
as she clears for action (six minutes; help boarding), and the officers of the quarters draw the
stale sea charges and load fresh. Run out your guns then hauls them out: some fifteen seconds on a
level deck, five more to trice up the ports, and longer to windward as she heels. Beating the
retreat secures the guns, housed loaded.

Ports awash: as she heels and rolls, a low-side port whose sill goes under as she rolls cannot be
opened ("The starboard ports are under at every roll, sir"); its gun is run in until it is clear.
The upper-deck sills stand 7 ft 6 in above the water, under at about 21 degrees of heel and roll:
in a fresh breeze with a sea running, shorten sail to bring her upright.
${more("gunnery.md")}`,
    examples: { commands: ["beat to quarters", "cast loose your guns", "load the starboard guns with grape", "double shot your guns", "run out the starboard guns", "secure your guns", "reload with fresh powder", "which guns are loaded?", "send the marines to man the guns", "put the sail trimmers on the guns", "status"] },
  },
  {
    id: "reach", title: "How far the guns reach, whether they bear, when they are ready", aliases: ["ranges", "point-blank", "carry", "ready", "free", "effective"],
    summary: "ask how far the guns carry, whether they bear and when they are ready",
    guide: "gunnery.md",
    body: `HOW FAR THE GUNS REACH

  what is the range of our guns?   (or how far will our guns carry? what's our range with grape?)
  how far do the carronades reach? (or the long guns, the chasers): that kind only

The first lieutenant answers for each kind of gun aboard, worked from the same flight of the shot
the guns fire by:
- point blank: where a ball laid level first grazes the sea;
- good work: the farthest a ball can be laid so that half the shot aimed at a ship's side would
  strike her. Past it, a small error in judging the range sends the shot over or short;
- the most elevation: where it first grazes laid as high as the carriage allows;
- then double, chain, grape and canister, each by the range of its good work.

A carronade's good work is short of a long gun's; grape and canister spread, and are shorter still.

  will the guns bear on her?       (or on the Vigilante; can we bring the guns to bear?)
  when will the guns be ready?     (or when will the larboard guns be ready? when can we fire?)

Whether they bear: the first lieutenant names the side that bears, and whether its guns are ready,
being got ready, or not yet run out. If neither side bears he says where she lies and the head
that brings a broadside to bear, one she will lie: "Bring her head to NW and the starboard guns
bear, sir." When they will be ready: a time for each side from every gun's own crew, so a span
once the reload runs ragged ("three ready now, the rest between one and two minutes"), counted
from when she is cleared for action.

  fire only within effective range  (or hold your fire till she is within effective range): as they
                                    bear, each gun holds till she is within its good work
  fire as they bear on any enemy    (or free fire): each side at the nearest armed enemy it bears on
Both stand till you cease fire; together: fire as they bear on any enemy within effective range.

  man the larboard guns with every crew   (or all crews to the larboard guns; shift them to the
                                          starboard guns; man both sides): one side worked faster
One crew works each pair of guns, larboard and starboard, loading one gun at a time. Men for the
pumps or a repair come from the hands to spare, then the sail trimmers; before he takes any from
the guns the first lieutenant asks, and "from the guns" takes them at once (a boat's crew and the
capstan's take them without asking). He takes the men above each crew's working half first, and
makes the crews up from the idlers, then the hands to spare, while any are left.
${more("gunnery.md")}`,
    examples: { commands: ["what is the range of our guns?", "how far do the carronades reach?", "how far will grape carry?", "will the guns bear on her?", "when will the guns be ready?", "when will the larboard guns be ready?", "fire only within effective range", "fire as they bear on any enemy", "man the larboard guns with every crew", "shift them to the starboard guns", "man both sides"] },
  },
  {
    id: "firing", title: "Firing the guns", aliases: ["fire", "broadside", "bear", "aim", "cease", "heel", "roll", "elevation", "range", "engage", "rake", "gauge"],
    summary: "fire as they bear, a broadside, aim; engage her, the weather gauge, raking her",
    guide: "gunnery.md",
    body: `FIRING THE GUNS: four ways (the first three stand till another is given or fire ceases)

  fire as they bear           each gun fires as soon as it is loaded, run out and pointed, and she
                              lies in its arc (about 25 degrees either side of the beam) and within
                              reach. With none run out, the first lieutenant offers to run them out.
                              Also: fire on the cask as they bear, open fire, fire at her
  fire by broadsides          kept up, of himself: each side fires together as soon as it bears, and
                              again when reloaded. "Broadside ready" only while it waits on her
                              bearing. "At the brig" lays them on her; "yaw as each broadside is
                              ready" yaws her for each. Also: hold your fire for a broadside
  stand by to fire            held for your word: loaded and run out, nothing fired. "Larboard guns
                              ready, sir: on your word", then "Larboard guns bear, sir!" (the clock
                              stops). "Fire" fires the broadside, and they load and hold again.
                              Also: stand by to fire a broadside, on my word, load and hold
  fire a broadside            once, now: every ready gun of the side she lies on (or the one named)
  aim at her rigging          (or aim high), her hull (aim low), her decks; none given, by the shot
  cease firing                (or cease fire, hold your fire)
  engage her                  as they bear, closing on her quarter first; engaging another ends it.
                              Also: take the weather gauge, keep her on our starboard beam, rake her
                              ("bear up and rake her"), range up on her beam (a cable off), and yaw

The guns need something to fire at, the mark or a ship. Any wording will do, through an officer too.

A gun's captain lays his gun for the range he judges, misjudging it more the farther she is, and
corrects as he sees his shot fall. In a broadside the officer of each deck judges the fall as a
whole and corrects every gun: "Short, sir. I've told them to give it more elevation."

The heel tilts the guns with the deck (the carriage gives about 9 degrees up, 4 down): heeled
toward her, the low side falls short; heeled away, the high side fires over her close aboard.

In a seaway he waits for the roll, a few seconds at most: for her hull, as she comes upright;
for her rigging, as his side rises. Fired early or late, the roll throws the shot high or low; a
well-drilled crew errs less. A broadside has one error for every gun; as they bear, each its own.
A gun fired is sponged, loaded and run out again while it is wanted out: a round in two minutes
for an average crew, about 70 seconds for a crack one. A gun with under half its crew is silent.

Each shot then flies: a long gun's ball a second or two to her at 500 yards, a carronade's
slower. It goes through her sails, into her hull or a mast, or skips on off the sea: flat, hardly
slower. Grape and canister spread, laid at her upper works; round shot between wind and water.
A course set may catch fire from the guns, wet much less: the sails are wetted as she clears for
action and every half hour at quarters ("The sails are wetted again, sir"); "wet the sails" now.

status names the target and the way of firing. In the god view, the "fall of shot (table)" and
"shot in flight" layers draw where each shot was laid, where it fell, and what it struck.
${more("gunnery.md")}`,
    examples: { commands: ["fire as they bear", "fire a broadside", "fire by broadsides", "stand by to fire", "aim at her rigging", "cease firing", "yaw", "wet the sails"] },
  },
  {
    id: "towing", title: "Towing", aliases: ["tow", "hawser", "tow-line", "towline", "hulk"],
    summary: "take a ship in tow, cast it off; when the tow line parts",
    guide: "towing.md",
    body: `TOWING

  take the brig in tow        (or pass her a tow, pass a hawser to the brig, tow the brig): within
                              a cable and a half, under a knot and a half between you; ten minutes
  cast off the tow            (or slip the tow, cut her adrift): at once
  take the cutter in tow      our boat, alongside or close with the way off, veered astern on her
                              painter; recall the cutter hauls her up again
  signal the Marie-Jeanne to take the Deux Frères in tow, then follow
                              a prize master closes her, passes the hawser, then the next step

The hawser, 200 m, stretches like a spring and pulls when taut: it drags her after you, slows you,
and draws your stern toward her. A frigate's breaks at about 30 tons, a sloop's at 15.

What she does for herself: a hulk (nobody aboard) sheers with her rudder swinging free and jerks
the rope; a ship with people aboard steers for your stern; one that can set sail sets close-reefed
topsails besides, which steadies her: she is the easiest to tow. Manned with neither sail nor
rudder (the wheel shot away), she is a hulk; a prize crew is manning.

The master allows for the tow: in a sea of 2 m or more he shortens sail a step, once; the helm is
held to half its travel, so she turns wider. The first lieutenant offers a tow to a prize or consort
near you that cannot make sail.

The sea surges the two against each other, in groups of higher waves. A hulk passes all of it to
the rope, a steering ship less, a ship under sail least; a strong wind adds its weight. Past the
rope's strength: "The tow has parted, sir!" A moderate breeze holds a ship under sail easily; a
gale and a higher sea than six metres part a hulk's tow in about twenty minutes.
${more("towing.md")}`,
    examples: { orders: ["take the hoy in tow", "cast off the tow"] },
  },
  {
    id: "anchor", title: "Anchoring", aliases: ["anchors", "anchoring", "cable", "cables", "kedge", "kedging", "spring", "weigh", "slip", "aground"],
    summary: "come to an anchor, veer and heave in, weigh, slip or cut, a spring, kedging off",
    guide: "anchoring.md",
    body: `ANCHORING

  have the cables bent        (or bend the cables, prepare our anchors): the bowers' cables bent
                              and the anchors cock-billed, ready to let go; about ten minutes
  come to an anchor           (or anchor here; a new course ends it): he rounds her to, lets go when
                              her way is off and veers 5 times the depth (7 in a strong breeze)
  anchor in nine fathoms      he stands on her heading until the lead gives it, then brings her to
  anchor off the cove         (or make for the cove, then anchor): kept until she is there
  anchor with a spring        the same, with a spring led from the starboard quarter to the anchor
  round her up into the wind  (or round to) the helm down; her way off, he asks whether to let go
  moor her with her head out  (or to the north, or any point) all by one order: brought to, let go,
                              the sail in, the sweeps out and her head turned
  let go the anchor           at once, where she is (or drop anchor, drop our best bower)
  lay her back on her cable   while it lies slack, just let go: the topsails backed for a little
                              sternway, the cable checked as it runs, until the anchor bites
  veer to sixty fathoms       (or veer to the long service, veer more cable: it rides easier)
  make the cable fast         no more is veered: it is held with what is out
  heave in to a short stay    the capstan (or heave in to thirty fathoms)
  weigh anchor                (or up anchor): heave in, break it out, cat and fish it; none named,
                              every one she rides to; "get her under way" at anchor weighs first
  buoy the cable              a buoy on its end beforehand, five minutes: then she can slip at once
  slip the cable              (or slip and buoy it): about a minute; the anchor stays, buoyed
  cut the cable               (or cut and run): at once; the cable is lost
  recover the anchor          a slipped anchor, by its buoy: within two cables, no way on her
  put a spring on the cable   by boat, twenty minutes; then heave on the spring, or bring her
                              broadside to bear on the battery, and he holds it so
  carry out the kedge         (or lay out the stream anchor, kedge her off): the launch rows it out
                              a cable ahead, astern, to windward or "to the west"; then heave in
  how is she riding?          (is the anchor up yet? how long to weigh? how do I stop her jerking?)

At anchor she swings to the wind and the tide. A long scope and good ground (sand, mud) hold best;
rock worst. An anchor let go holds nothing till she has drifted back and drawn its cable taut. Left
with sail set, he asks to take it in. Weighing head to wind near a shoal to leeward, he offers to
turn her by the sweeps. Told to heave to with a shoal ahead, he says how far she'll carry. At anchor
she can't be sailed: given a speed or a course he says so and offers to weigh first; a slow speed on
a slack cable, to lay her back on it. Riding hard or driving, he offers to veer to the long service,
or let go another anchor. In soundings he asks to bend the cables. Losing ground on a lee shore, he
offers to anchor while there is room to veer. At anchor (below force 7) the first lieutenant offers
to slip once a sail is made out an enemy, and a spring when a battery or an enemy at anchor in
gun-shot bears on her. A gale blown out, he offers to leave the day to the officers: yes ends the
level. Hove to near the coast to wait for a boat, the master offers to anchor; in the open with the
land under your lee, the first lieutenant would buoy the cable (yes does both).
Aground, heave on the stream anchor or the kedge; in sand they often come home, and a bower (smooth
water only) holds better. Hard aground: the flood; or "start the water", "heave 4 guns overboard".
${more("anchoring.md")}`,
    examples: { orders: ["have the cables bent", "anchor in nine fathoms", "round her up into the wind", "moor her with her head to the north", "lay her back on her cable", "veer to the long service", "make the cable fast", "weigh anchor", "slip the cable", "carry out the kedge"] },
  },
  {
    id: "night", title: "Night: the dark, the moon and lights", aliases: ["dark", "darkness", "moon", "lights", "darken", "lantern"],
    summary: "how far things are seen at night; ships' lights; darken ship; lantern signals",
    guide: "night.md",
    body: `NIGHT

The sun and the moon rise and set at their true times for the level's day and place, and the
moon shows her true phase. The officer of the watch says when the light goes ("The light's
going, sir"), when day breaks, and when the moon rises or sets in the dark. Ask the master "what
is the moon?" (or "when is moonrise?"): her age and phase, and when she next rises or sets.

At night a ship is made out only so far off:
  a dark night, no moon       about six cables
  a half moon up              about a mile and a quarter
  a full moon high            about two and a half miles
A boat or a buoy is made out at a quarter of that. Fog and the dark: whichever hides more counts.
Flags are read by the same rule, so at night a flag signal is read only close aboard.

A ship shows her lights at night unless she is darkened, and they are seen two and a half miles
off on any night. A light shows nothing of the ship behind it: the watch reports "A light, sir,
two points on the larboard bow", and her rig and colours wait until she herself is made out.
Boats show no light.

  darken ship                 (or douse the lights, lights out): every light out, the binnacle
                              screened; nobody sees you by your lights
  show the cutter a light     (or signal the cutter with a light): when she is coming back in the
                              dark. About her orders, a light is her recall, and none is shown
  show lights                 (or light the lanterns): lit again

A party ashore may signal with a lantern: a group of flashes every ten minutes. The officer of the
watch counts them: "A light on the shore, sir, broad on the larboard bow. Three flashes."
  answer with one light       (or answer the light, show a light toward the shore; "answer the
                              signal" too, while a light ashore waits): the signal midshipman shows
                              it over the side toward where the light was seen. Ashore they see it
                              only within two and a half miles, and only near the line it was aimed
                              on. Answered, or once the party is ashore with them, the
                              lantern stops. Answered, the friends come down to the beach to
                              meet the party; unanswered, it is met about one time in three.
                              Not seen for some twenty minutes, it is reported lost, with where
                              it last bore: you may be farther off than you think.
${more("night.md")}`,
    examples: { orders: ["darken ship", "show lights", "answer with one light", "what is the moon?", "what time is moonrise?"] },
  },
  {
    id: "lead", title: "The lead: soundings", aliases: ["sounding", "soundings", "leadsman", "depth", "fathoms", "chains", "water"],
    summary: "the leadsman in the chains, his calls, and what water she is in",
    guide: "lead.md",
    body: `THE LEAD

On a coast a leadsman in the main chains heaves the hand lead about every 45 seconds and
sings out the depth, to the quarter fathom (six feet to a fathom), and with little water adds
"Only four feet of water under the keel, sir."
  By the mark five!          five fathoms, at a mark; "by the dip four", between the marks
  And a half four!           four and a half
  A quarter less five!       four and three quarters
  No bottom with this line!  deeper than the line's twenty fathoms
The tallow in the lead's foot brings up the bottom, said when it changes: "Sand on the arming,
sir." Clean, it is rock; weedy, weed over rock. Letters: s sand, fs fine, crs coarse, m mud,
sh shell, g gravel, st stones, r rock, wd weed. Over six knots: "Can't get bottom at this speed."

The master puts a man in the chains when the chart gives under ten fathoms anywhere within his
doubt of where he reckons her; out past twenty. Yours calls till stopped; at anchor he offers to.
  keep the lead going        (or a man in the chains): a cast every 45 seconds
  a man in each chains       a cast every 22 seconds or so
  get a cast of the lead     (or heave the lead): one cast; "of the deep-sea lead": hove to, 100 fm
  lay in the leadsman        (or stop the lead): no more casts; the master leaves it so until
                             she has been in deep water
  what water have we?        (or how much under our keel?): the last cast, and what is under her
  what does she draw?        (or her draught): in feet
  when is high water?        (or how is the tide?): his reckoning, within half an hour
  how is the tide setting?   what he has found of a stream that no sailing directions give
  what is the bottom here?   the arming of the last cast, or the chart's word and a cast got
  which way is the deep water?   the course to it by the chart, from where she is reckoned
  are we aground?            where, and the bank's side; "when will she float?": the time of it

The master wants a fathom under her keel, by every cast and the chart where he reckons her:
  "Shoal water ahead, sir"                             the course that clears it, or the way out
  "I'm not sure of our place, sir..."                  too fast to sound: yes, 5 knots and the lead
  "The lead's shoaling fast, sir"            three fathoms lost in three casts: stand back
  "Two fathoms is twelve feet, sir, and she draws..."    less than a fathom beneath her
  "The soundings put her a mile north of where I reckoned her, sir"   his reckoning set by the lead
  "The lead gives less water than the chart, sir"     two casts a fathom short of it
  "No bottom with the hand line, sir, where..."       not where he reckons her: the deep-sea lead?
  "We'll lose the water here before long, sir"         lying still on a falling tide
  "She's setting down on the land, sir"                hove to or drifting: he offers to stand off
  "There's a stream setting us to the eastward, sir"   found by the land, the lead or her anchor
Turned from it with your yes, and clear, he asks to go back to your order. Told no, he asks again
only within a cable. Lying still, or past ten fathoms, the leadsman calls only on a change.

Told to make for a place on a coast, he lays her way among the shoals himself, a cable off at the
tide's lowest in two hours, more for his doubt of her place; with no such way he says so.
The Breton chart is old: rocks left off, half a mile out. Trust the lead. ${more("lead.md")}`,
    examples: { orders: ["keep the lead going", "a man in each chains", "get a cast of the lead", "lay in the leadsman", "get a cast of the deep-sea lead", "what water have we?", "when is high water?", "how is the tide setting?", "what is the bottom here?", "are we aground?", "when will she float?", "what does she draw?", "take soundings of the water"] },
  },
  {
    id: "boarders", title: "Boarding a ship that still fights", aliases: ["boarding a brig", "hermine", "board", "deck fight", "second party", "lashings"],
    summary: "a prototype: a French brig fast alongside, and when to send your people over",
    guide: "boarders.md",
    body: `BOARDING A SHIP THAT STILL FIGHTS

npm start boarders     a prototype, started by name. You have run your bows in on the quarter of
a French brig of your own size, and two lashings hold her. Your career has nothing of it.

Your gangway is against her quarterdeck, your bowsprit over her forecastle. Mr Lisle leads.

  stand by to board         two men from every gun, and topmen: thirty-six, in a minute. Your
                            guns are slow while they are gone, and her captain may see them
  boarders lie down         out of the way of her grape, behind the hammocks
  boarders away             over the gangway to her quarterdeck. One man at a time gets over
  second party after him    the boatswain's, from the braces: or "take her forecastle with the
                            second party", by the bowsprit, so that she must look two ways
  clear her quarterdeck with grape      or her waist: each gun as it is loaded, some two
                            minutes. Men crowded at a rail are what it is for
  marines, fire at her quarterdeck      or "at her officers": muskets keep axes off the lashings
  marines into the tops     half of them, in a minute: they see behind her hammocks from up there
  hold what you have        they stand where they are
  recall the boarders       they must get back to the rail and over it, and may be cut down doing it
  how does Mr Lisle do?     what can be seen of it from here
  keep her fast             another lashing, or grapnels ("haul her in again") if she has drawn off
                            a little. If she gets away, whoever is in her is lost to you
  cut her clear             everything cut, and your topsails filled: some four minutes. He asks
                            once if your people are in her. Then it is the great guns

If nobody goes over for ten minutes or so, her captain comes to you or cuts himself clear; and a
deck with hardly anybody on it will have them walk over to it.

A beaten party comes back by itself. "Rally the boarders" makes it up again from the braces and
the guns, with somebody to lead it, in a minute. Those called back in order bring their hurt home;
those who break leave them there.

npm start boarders -- --repel     the same, and it is she who boards you: two or three minutes off
  repel boarders            the first party to the quarterdeck, or "first party to the waist",
                            "second party to the waist", "marines to the forecastle"
  load with grape and hold it     for the moment she touches
  strike                    asked once, and done if you say it again

On the deck page the people of both ships are drawn where they stand. See it from the side she
lies on, or from the weather shrouds (Alt+E). Red coats are yours, blue ones are her soldiers.
${more("boarders.md")}`,
    examples: { orders: ["hoist out the cutter"], commands: ["prepare boarders"] },
  },
  {
    id: "taking-her", title: "Taking a ship by boarding", aliases: ["take her by boarding", "boarding an enemy", "board a ship", "when to board"],
    summary: "when a ship that still fights may be boarded, and the orders for it",
    guide: "lessons.md",
    body: `TAKING A SHIP BY BOARDING

The lesson "Boarding her" has the whole of it, a step at a time, with the book beside you.

  can we board her now?       Mr Ashby says. He goes by the people she has lost and by how many
                              you have to send. He says it unasked when he thinks she is ready
  board her on the quarter    the master lays you against her, near her stern, where few of her
                              guns bear. Grapnels are thrown as you touch. Or "board her"
  load with grape             for the moment the sides meet. Say no when he offers to draw the
                              round shot: that takes six minutes
  stand by to board           two men from each gun and the topmen, under Mr Lisle
  clear her quarterdeck with grape     before anybody goes: or her waist, or her forecastle
  boarders away               over her rail, one man at a time
  keep her fast               another lashing. If she breaks away, whoever is in her is lost
  second party after him      the boatswain's people, while the first have a footing
  how does Mr Lisle do?       what can be seen of it from your own deck
  recall the boarders         and, if they come back beaten, "rally the boarders"
  cut her clear               to be rid of her

Wait for his word. Run in on her before her people are beaten down, send yours across before the
grape has gone home, and it costs three or four times as many, and sometimes the ship.

In the first command of the career an enemy who still fights cannot be boarded: beat her until she
strikes, and then send the cutter.
${more("lessons.md")}`,
    examples: { orders: [], replies: [], commands: [] },
  },
  {
    id: "hand-to-hand", title: "Boarding her in the open sea", aliases: ["laying aboard", "lay her aboard while she fights", "board an enemy", "open sea fight"],
    summary: "a prototype: a brig of your own size, to beat with the guns or lay aboard",
    guide: "boarders.md",
    body: `BOARDING HER IN THE OPEN SEA
npm start hand-to-hand     the whole of it, from half a mile in the open sea: a brig of your own
size, nobody hurt yet, and you may beat her with the guns or lay her aboard
  board her on the quarter  or "amidships", or "on the bow", on the side you name if you name one.
                            The master lays you against her, and grapnels are thrown when they will
                            reach. "Board her" alone is on the quarter
  stand by to board         told off now, and in the waist as you touch her
  repel boarders            the same, for wherever she touches you
With soldiers aboard (-- --soldiers 60): help soldiers-aboard.
She may come and board you, if she sees many of you fall, or is losing: you are told that she
means to, and when her boarders leave her guns for it. Or she may not have you: she hauls off as you
come, and cuts the ropes if you get hold of her. Hurt her masts first (aim at her rigging).
Clear of each other again you are back at the guns, and may board her a second time.
Once she is fast alongside, the orders are those of "help boarders".
${more("boarders.md")}`,
    examples: { orders: [], replies: [], commands: [] },
  },
  {
    id: "picket", title: "The corvette at daybreak", aliases: ["the picket", "the corvette", "stop the corvette", "the frigate comes"],
    summary: "a prototype: a French corvette to stop, or to let by, and a frigate that comes for her",
    guide: "boarders.md",
    body: `THE CORVETTE AT DAYBREAK
npm start picket                     west of Ushant at five past seven, before sunrise
npm start picket -- --soldiers 0     the same with no soldiers aboard (fifty, unless you say)
A French brig of your own size comes straight for you, and wants to get past. Stop her, or don't.
  make all plain sail, then intercept the strange sail
                            the master steers to meet her. To hold her you must be on her own
                            course as she comes up with you
  hold your course          and she goes by
Fight her with the guns first, and board her when Mr Ashby says she is ready for it:
  keep her on our starboard beam, a cable off
  fire as they bear         and "load with grape" inside a cable and a half
  board her on the quarter  when he thinks we could board her now. Ask him at any time
Run straight in, while she is whole, and you may have her too, for about half as many men again.
She may come to board you instead. Mr Ashby says so: "load with grape", and "repel boarders".
More of boarding: help hand-to-hand.
She is making signals, and the longer you are about it the likelier that somebody comes.
When she strikes she is not yours till you have people in her. If the ships are fast together they
go over the side; if not:
  send the cutter to take possession of her
  signal her to follow us   and then steer away from whoever is coming, no faster than she can go
The aim at the top of the page says what comes next, and "what now?" has Mr Ashby say it with the
orders that do it. "Make for Plymouth" is for afterwards, at the chart: he says how far it is, and
what course is nearest to it that she can lie now.
Ask "what would you advise?" at any time.
${more("boarders.md")}`,
    examples: { orders: [], replies: [], commands: [] },
  },
  {
    id: "soldiers-aboard", title: "Soldiers aboard in a fight", aliases: ["soldiers in a fight", "troops aboard", "soldiers over"],
    summary: "a prototype: soldiers carried in your ship, or in hers, and what they are good for",
    guide: "boarders.md",
    body: `SOLDIERS ABOARD IN A FIGHT
npm start hand-to-hand -- --soldiers 60                       sixty royalist soldiers in your ship
npm start hand-to-hand -- --soldiers 60 --her-soldiers 30     and thirty of the enemy's in hers
From none to sixty of either. "boarders" takes them as well. They are no part of your crew. They
serve no gun and haul on nothing, and on deck they are in the way of those who do.

  soldiers on deck          a minute coming up; then they lie down, where she can hardly see them
  soldiers to the rail      on their feet to fire, within a hundred yards. She sees them, and counts
  soldiers lie down         down again behind the hammocks
  soldiers below            out of sight and out of the way; it takes as long as coming up
  how are the soldiers?     where they are, and how many are down

Once she is fast alongside:
  soldiers over             after the boarders, or alone; "soldiers to her forecastle"
  soldiers, fire at her waist
  soldiers to the quarterdeck     to stand there on your own deck
"Hold what you have" and "recall the boarders" are for them too.

A captain who sees a crowd of soldiers at your rail may not let you near him. Lying down they lose
few men to her guns, and at the rail they fall as your seamen do.
Yours expect no quarter, and will not give way. Their dead and hurt are told apart from your own.
${more("boarders.md")}`,
    examples: { orders: [], replies: [], commands: [] },
  },
  {
    id: "level-three", title: "Level three, from the fight to the news", aliases: ["level 3", "level three", "go on"],
    summary: "a prototype: the corvette at daybreak, and then the road home, in one game",
    guide: "the-news.md",
    body: `LEVEL THREE
npm start level-three                     a prototype, started by name, in no menu and no career
npm start level-three -- --soldiers 0     the same with no soldiers aboard (fifty, unless you say)
The morning is that of "help picket", and what follows it is that of "help the-news", in one game.
When the morning is over you read how it came out. Then:

  Go on                     to what you do about it: a page, and then the chart. Your ship is as the
                            fight has left her, and where it has left her
  The morning again         from before sunrise
  Leave the level

There is nothing to go on to if you are taken, or if you let her by and saw nobody else.
${more("the-news.md")}`,
    examples: { orders: [], replies: [], commands: [] },
  },
  {
    id: "the-news", title: "The road home with the news", aliases: ["news", "carry out", "carry it out", "carry out a passage", "send a letter", "ashore"],
    summary: "a prototype: the Brest fleet is at sea, only you know it, and you are at the chart",
    guide: "the-news.md",
    body: `THE ROAD HOME WITH THE NEWS
npm start the-news                 a prototype, started by name, in no menu and no career
npm start the-news -- --hurt       the same after a worse fight: she has lost spars and sails
npm start the-news -- --hermine    with the French corvette taken. Both may be given

You have seen the Brest fleet at sea, and nobody else has. You are below at the chart book, and
what you do about it is for you to settle. Your papers are on the table: orders has them again.

  Page Down, Page Up        the other sheets of the book (help chart-book)
  Passage, among the tools  lays off a way from where she lies, by as many places as you like, with
                            its miles and its hours in the wind there is now. Lay off several
  Carry it out              the button beside a passage in the list. The hours pass, and you read
                            how she went. If the wind changes she is sooner or later than it said
  For ...                   another vessel, if you have one to send: lay off her passage and carry
                            it out, and she takes a letter for you. You stay where you are
  ashore                    at Gorey, back to Captain d'Auvergne

The master refuses a line that runs over the land, or into a French harbour, or that begins a long
way from where the vessel lies. At the terminal: carry out passage to plymouth, or carry out passage
ship 48.45,-6.00 50.33,-4.15 (north, then east; west of Greenwich has a minus sign).

It ends when you have given in your news at an English port, or have sent it and lie at Jersey for
orders. You read what came of it, and may begin again. No score is given.
${more("the-news.md")}`,
    examples: { orders: [], replies: [], commands: [] },
  },
  {
    id: "cliff", title: "Lanterns on the cliff path", aliases: ["cliff path", "cliff-path", "lanterns on the cliff"],
    summary: "a prototype: lanterns come along the cliff while your boat is on the sand",
    guide: "cliff.md",
    body: `LANTERNS ON THE CLIFF PATH

npm start cliff-path   a prototype, started by name. The Pelican at anchor a mile off the cove at
seven, dark, the passengers aboard. Their friends show a light at a quarter past; send the boat.
Your career has nothing of it.

People with lanterns come along the top of the cliff. You see them long before the boat does. Your
watch tell you how many lanterns there are, how fast they come, and when one goes out, but not whose
they are. The round goes by every night. An officer may. Soldiers go down on to the sand.

  answer with one light; land the passengers at the cove
  next                      runs on to the next thing seen
  show one light            come off, with whoever is still in her (or: call the boat off)
  show three lights         danger: everyone lies close till one light, or twenty-five minutes
  leave her to it           carry on
  any lanterns on the cliff?   each one, how far off, and how long until it is over the beach
A light you show may be seen from the cliff, and bring the round down to look.
  draw them off             the jolly boat to the point nearest the lanterns, to burn a blue light
                            and fire muskets; twenty minutes and more to get there
  send the jolly boat to the west point to wait for a light
                            and then draw them off, and she begins at once
The noise rouses the whole coast. Soldiers sent to the beach already do not always go to it.
Afterwards a letter tells you who they were, and what became of your passengers.
${more("cliff.md")}`,
    examples: { orders: ["draw them off", "draw them off to the westward", "send the jolly boat to the west point to wait for a light", "call the boat off", "show one light", "show three lights"] },
  },
  {
    id: "pickup-watched", title: "The pickup with the coast awake", aliases: ["watched pickup", "pickup watched", "attention", "the coast awake"],
    summary: "a prototype: fetching your people off a beach that the week has roused",
    guide: "pickup-watched.md",
    body: `THE PICKUP WITH THE COAST AWAKE

npm start pickup-watched   a prototype, started by name. The Pelican at anchor a mile off the
cove at a quarter to eight, dark, and the four you landed hidden at the head of the beach. Erquy was
raided two days before. Your career has nothing of it.
  --attention 0.2          how far the coast is alarmed, 0 to 1: 0.2 the ordinary watch, 0.4 uneasy
                           (about what the raid leaves), 0.7 roused

They show three flashes every ten minutes from eight, if they think themselves alone. With no
light and a fire that doesn't move at the head of the beach, there are men awake there. They cover
their light for any lantern in sight, and a light left unanswered may be told of.

  answer with one light; take off the passengers
  next                      runs on to their light, or to the next thing you can act on
  leave her to it; show one light; draw them off; any lanterns on the cliff?   as in help cliff
  what would you advise?    an officer's mind on what can be seen
The boat makes one flash on the sand, and two when she has them all. They come down to her and get
in one at a time, three minutes each, and lie still for any lantern near. Called off, she brings
whoever is in her; the rest show their light again when they dare, and you may send her again.
  show two lights           not tonight: tomorrow
${more("pickup-watched.md")}`,
    examples: { orders: ["answer with one light", "take off the passengers", "show one light", "show two lights"] },
  },
  {
    id: "patrol", title: "The patrol lugger", aliases: ["lugger patrol", "landing-patrol", "night patrol"],
    summary: "a prototype: the landing with an armed lugger beating along the shore by night",
    guide: "patrol.md",
    body: `THE PATROL LUGGER

npm start landing-patrol   a prototype, started by name. The Pelican hove to three miles off the
cove at half past five, the light going, the passengers aboard; an armed lugger that keeps the
shore, her two lights showing; and a watch-house on the east point. Land them, get the boat back,
and be seen by nobody. Your career has nothing of it.

You choose where she lies, and go in. Your officers say what each place costs, and do not agree.
  make for the outer berth  or the middle, or the inner; then come to an anchor
  what would you advise?    the master on the berths again; or, with her coming at you, on that
The lugger sees a ship at anchor at four cables or less, one under sail at four to six by the sky,
and a light for miles. The watch-house sees the same; its fire rouses the coast. She heaves to
three cables off a ship she makes out, and shows the night's signal, which you have not got.
  show two lights           any answer brings her within hail; none, and she gives the alarm
  hail her in French        whoever speaks it best answers. The count may satisfy her; Mr Rennie
                            seldom will
The coast roused, the friends go home and soldiers come down. If the passengers are still aboard,
get out of sight, and come in again for two o'clock: the friends may show their light once more.

Your boat will look for you where she left you. She has a code of lights with you:
  show three lights         danger, lie close: she stays on the beach, or lies still where she is
                            (or warn the boat)
  show one light            come off; and here we are, if she is looking for you
Once her lantern has been seen, lights are shown toward it. The lugger may see them too.
  darken ship, show lights  a light will draw the lugger to you, if that is what you want
  slip the cable            away in a minute; to weigh takes the best part of an hour
${more("patrol.md")}`,
    examples: { orders: ["come to an anchor", "stand out to sea", "show three lights", "warn the boat", "show one light", "slip the cable", "darken ship", "show lights"] },
  },
  {
    id: "week", title: "The week before the pickup", aliases: ["the-week", "morning", "offing", "temptations", "council", "breakfast"],
    summary: "six days between the landing and the pickup, planned by hours on the chart",
    guide: "the-week.md",
    body: `THE WEEK BEFORE THE PICKUP

npm start the-week   the days between, by hours (soldiers: help royalists; and help jetty).

You lay off on the chart of the bay what she is to do, leg after leg, and it is carried out as far
as the next thing that wants you: you need lay off no more than that. The hours are reckoned in the
wind that blows now. The page shows it all, with wider charts too (help chart-book). Or type it:
  sail to saint-quay        or sail to saint-quay by 3 pm
  look at the landing       from well out, or: from close in. It wants daylight
  wait till dark            the light goes, daylight, the moon is down, the tide serves, 9 pm
  land for 4 hours          the party ashore; or raid brehat at midnight
  look into binic, show her off brehat, cut out the lugger, home
  wait till dark before 3   put before the third leg; 2 till 9 pm: its end at another hour
  allow 3 hours for 4       the hours that you allow for the fourth leg, a landing
  rub out, rub out 3, rub out all; plan reads it over; chart, the whole bay; 4 or erquy, one place
  council                   the officers, in the forenoon: mr ashby's plan, my own plan show each
  notes, notes brehat       what they told you, all or of one place;   go   carry it out
On the page: 1 to 6 open a place, letters lay a thing off, Backspace rubs out, Enter carries it out.
At the council press a place to ask of it. What does not fit is said beside the leg. By daylight a
landing party is seen from the first boat: you are warned twice. So you are of men sent in again
before twelve hours' sleep, and of a battery tried again that beat you off: both go badly.
What may be done:
  Lie in the offing         unseen; the wounded mend and the coast settles
  Show her off a district   seen by day; the smoke goes up and the alarm runs along the coast
  Look at the landing       beach, sea and way up, kept in its notes; close in, guns too, and seen
  Look into a harbour       seen; learn what lies there. In your career: go up yourself, or not
  Raid a battery            a landing party after dark: the battery blown up, or beaten off
  Cut out a vessel          once found by looking in
After a raid every battery sits up for you, and a second is harder and costs more, at Erquy too when
you play it. Show her off a third place first, or look into a harbour there: they see her either
way, the soldiers march there, and the second is no harder.
A raid on the Cap d'Erquy, close to your own cove (you're warned once), asks how, outside the story:
  1. Play it                by day or by night; in a career only
  2. Leave it to chance     the first lieutenant leads it, the dice decide, told when it is over
Any other battery, or a vessel cut out, isn't played: the dice decide, by your plan.
  1. Settle it              a battery: where they land, who stays with the boats, and whether the
                            guns are spiked or burst. A vessel: who leads, how far they pull, what
                            they do if she is awake. The hour is the one laid off. Then there is
                            one thing to decide from the deck that night
  2. Leave it to them       the first lieutenant does it in his own way
In force 6 or more no boat can land, or cut a vessel out: nobody is sent, and nobody is hurt.
The master says how many hours the plan leaves over. Off the cove after six on the last evening, she
is late, and loses a night. What the French know of you is never a number: it shows in fishermen's
news (which may be wrong), smoke and patrol craft. A corvette comes out when the coast is roused.
At the cove: the week's report, and the word on Erquy. quit leaves it. See docs/player/the-week.md`,
    examples: {},
  },
  {
    id: "jetty", title: "The fishermen's jetty at Saint-Quay", aliases: ["fisherman", "fishermen", "portrieux", "louis"],
    summary: "in the week: a landing place by the battery that has to be arranged and paid for",
    guide: "the-week.md",
    body: `THE FISHERMEN'S JETTY AT SAINT-QUAY

At a council in the week before the pickup, somebody aboard may speak of a stone jetty at
Le Portrieux, by the battery of Saint-Quay. It is on the chart after that.

First arrange it. Lay off, at Saint-Quay and after dark:
  put a man ashore with 5 louis for the fishermen       or: with 25 louis
It takes three hours, and the money is your own. The man who keeps the jetty asks for a day.

From the next night your party may land there, dry and close to the guns, and come off the same way.
The harbour dries: there is water at it for three hours on each side of high water, and the chart
gives the hours of the night. The master says, beside a landing, whether there would be any.
You choose it when you settle the raid, as you choose any landing place.

Whether the man keeps his word nobody can tell you. You may have the jetty looked at from the jolly
boat before the others come in, and then send them in, land them elsewhere, or call them back.
It can be used once. See docs/player/the-week.md`,
    examples: {},
  },
  {
    id: "royalists", title: "Royalist soldiers in the raids", aliases: ["royalist", "kergoat", "soldiers"],
    summary: "the week or Erquy's raid with up to 120 aboard, who go in with your parties",
    guide: "the-week.md",
    body: `ROYALIST SOLDIERS IN THE RAIDS

npm start the-week -- --royalists 50              0 to 120 sound men aboard, out of Gorey
npm start the-week -- --royalists 16 --alarmed    and every battery warned beforehand

A trial of the rules, by name only. In a career they follow the night in the pilot's channel.
Then she goes to Jersey first. The hurt are landed on the 29th, and those who can march are yours
till the 6th. You choose there: to sea before light, or to lie at Gorey till the 6th. That is safe,
and costs you the good opinion of Captain d'Auvergne, the Admiralty and your own people.
The week begins at eight on the 30th, under way to the south of Jersey.

  As many as forty-seven go in with a landing party, with ten of your own: the three boats hold
  fifty-seven. If they are few, more of your own make up fifty. Any others wait for the next raid.
  Up to that, the more there are the likelier a raid is to succeed: they are more men, they know
  the lanes, and they can answer a sentry in French. More of them add nothing to one raid.
  A raid costs about as many men with them as without: five killed and fifteen wounded, more or
  less. While there are twenty of them in the party, nine in ten of those hit are theirs. With
  fewer it is half and half; and with none left, all of them are yours.
  Nobody comes in place of those lost. The wounded mend in the offing, after yours.
  With too few left to land a party and work the ship, there are no raids to be had.
  With forty-seven or more, your officers may propose Fort-la-Latte.
  The coast is warned if she was on the sand of the pilot's channel when the day broke.
  On a coast that has been warned a raid is two fifths less likely to succeed, and costs twice
  the killed and wounded. At Erquy, played (npm start raid -- --alarmed), the guard is doubled, a
  picket is on the strand, and the soldiers lie under arms: the first lieutenant says so. Seen on
  the climb, with too many waiting for them, your people turn back.

In the pilot's channel M. de Kergoat comes aboard with the first load, and asks your leave to bring
his men up. None of them leaves the boats till you have answered. Either of these, in any words:
  I'll take your men as you see fit to send them
  I'll take your sound men first, or no men at all
If he goes, and you think better of it:  tell M. de Kergoat I'll take them as he pleases
He comes off last. Sail before that, and he is left in France, and the week goes on without him.

npm start raid -- --royalists 60                  Erquy's raid, played (or raid-night), 0 to 120

  Forty-seven go at the most, with ten of ours: they fill all three boats. With them the
  battery is carried oftener. No fewer men are hit, but they are mostly theirs, not ours, while
  twenty of them are on their feet. The plan has a sixth item, how many go; or say it:
    storm the battery with thirty royalists       with all the royalists, without the royalists
    forty of the royalists                        all of them, none of them, half the royalists
    how many royalists have we aboard?            asked at any time
  With a boat stove they may want two trips, and those who wait on the beach are the likeliest lost.

See docs/player/the-week.md and docs/player/batteries.md`,
    examples: { orders: ["storm the battery with thirty royalists", "storm the battery without the royalists", "how many royalists have we aboard?"] },
  },
  {
    id: "landing", title: "Landing people on a beach", aliases: ["land", "beach", "surf", "take-off", "ashore", "passengers"],
    summary: "a boat sent to land people on a beach or take them off; the surf and the tide",
    guide: "landing.md",
    body: `LANDING PEOPLE ON A BEACH

Hoist out a boat first. She must be alongside to take the party in.
  land the passengers at the cove   (or put the party ashore, take the passengers ashore,
                                    send the cutter to land them): her officer pulls in with
                                    muffled oars by the cove's own line in from the sea, lands
                                    them, and comes back by clear water, round any shoal
  put the passengers in the cutter  down into her early, to sit in her till she is sent
  keep the four aboard              (the pilot's channel) they stay, or come up again. There they go
                                    into no boat but by your word: "load the cutter" has her manned
                                    alongside, and he asks whether the four are to go in her
  take off the shore party          (or bring off the party, pick up the party): she goes in
                                    and waits on the beach until they come down to her
  bring off the soldiers            (the pilot's channel) to and fro till all are aboard, or till
                                    the tide is short: then a trip at a time, at your word. The hurt
                                    go first, and are slower. No water at the beach by half past
                                    seven. Sent in ahead ("to wait for the soldiers") she lies off.
                                    "Anchor outside the sands": one trip, by cutter and jolly boat
  have the boats meet us outside    (the pilot's channel) they come out to the ship over the bar;
                                    in the dark, two lanterns over the stern tell them so
Plain words will do: "send the boat in", "go in for them", "send both boats" (cutter and jolly),
"call them back", "where are they?", "call off the landing" (the pilot's channel has one night).
The party and the place may be left out when there is only one. Ordered while she is being hoisted
out, she goes when she is manned.

At the surf line her officer judges the surf:
  under two feet                    he runs straight in
  up to a metre and a half          he runs in stern-first; she may broach and lose ten
                                    minutes bailing
  more than that                    he lies off ten minutes, then brings them back
The first lieutenant says what surf to expect when you give the order. A swell goes down through
the night in a light wind.

On the beach a passenger with baggage takes three minutes over the bows, an armed man ten seconds.
If the tide leaves her dry, her crew haul her down after the water; on a flat strand on the ebb
they cannot keep up, and she waits for the flood.

Her officer names the time he looks to be back. At night nothing of this is seen from the ship;
status gives her errand. Alongside again, the first lieutenant passes on her officer's report:
"The cutter's back, sir. Mr Lisle reports the passengers landed, all four." Not back by the time
named, she is reported overdue, once. Bilged on a rock she is lost, reported at once if seen or
within half a mile to be heard.

The landing level, and your officers' counsel on the surf: help cove.
${more("landing.md")}`,
    examples: { orders: ["land the passengers at the cove", "take off the shore party"] },
  },
  {
    id: "cove", title: "The landing at the cove", aliases: ["counsel", "risk", "tomorrow", "friends"],
    summary: "the landing level: finding the cove, and your officers' counsel on the surf",
    guide: "landing.md",
    body: `THE LANDING AT THE COVE

The landing level (npm start landing): the Pelican hove to three miles off a cove at four in the
evening, four passengers aboard. Your written orders are printed at the start; orders reads them
again, and status gives your aim of the moment. Left twenty minutes with nothing done toward it,
the first lieutenant reminds you of the next step. It ends "landed unseen" when they are ashore
and the boat is back. Hove to she goes ahead up to a knot: stand in, come to an anchor a mile off
(have the cables bent first; heave to there and the master offers it) and send the boat in. The
tide runs along that shore, east on the flood and west on the ebb, up to a knot and a half: hove
to she is carried with it, at anchor she is not. The master tells you when he has found it. As the
night opens he offers to make for the cove, and says how long he wants for it: yes sends her in,
no leaves her to you. You may say it yourself at any time ("make for the cove"), or ask "where is
the cove?". He heaves her to off it, as near as he would lie, and keeps her there: set off by the
stream he works her back, standing off and on, till you give another order. If he cannot, he says
so and offers to anchor till the tide turns. Lying there with nothing to do till their light, you
are asked whether to be called: yes, or next, runs on to it. He steers by his reckoning, which
starts a mile or two out; at five fathoms at low water with no sight of it he stands back the way
she came. Find her place by the lead, the land and the light, and give him it: "take a departure:
the cove bears south, two miles", two bearings ("the west point bears SW, the east point SE") or
"our position is 48 41.5 N 2 28.3 W". The watch reports the land when it is made out; at night,
close in.

At the landing your officers say what they see of the surf as you stand in ("how is the surf?" asks
them again). On a bad night the first lieutenant asks: "Shall we risk it, or come back tomorrow?"
  risk it (or yes)              the boat goes in when you order her
  come back tomorrow (or no)    you stand out to sea, and the night is over
Ordered in with no light seen, he asks first: "Shall we wait for it?" (wait for it; send her in).
Told to wait, he sends them when it shows.
The work done and the boat back, or the day come, "stand out to sea" ends the night. So it does in
the pilot's channel once their friends have gone home, for there is no other night.
While the boat is away say next: time runs on until something happens (the boat sighted, a light, a
change in the weather). That is how a captain waits.

Order the boat in with him unanswered and he asks again first. "Come back tomorrow" may be ordered
at any time before the passengers leave the ship.

Plain words for all this, and the questions you may ask: help service.
${more("landing.md")}`,
    examples: { orders: ["come back tomorrow", "where is the cove?", "where away is the land?", "take a departure: the cove bears south, two miles", "where is the west point?"] },
  },
  {
    id: "pilot", title: "The pilot", aliases: ["renouf", "jean renouf"],
    summary: "Jean Renouf of Jersey, if you asked for him: what he knows, and what he tells you",
    guide: "landing.md",
    body: `THE PILOT

In the career the captain may ask for a pilot at Jersey before mission 2. If he did, Jean Renouf,
who has run brandy into that bay for twenty years, is aboard for the whole of it. The ship is still
yours, and the master still has her navigation. The pilot advises.

  what does the pilot say?      (or what does Renouf say?): how the cove bears and how sure he is of
                                it, how the tide sets and till when, and the ground to look out for
  how is the tide setting?      the master on high and low water, then the pilot on how it runs

What he is worth:
- The tide along that shore. It is in no book. He knows it, so the master allows for it from the
  start and need not first find it out. His memory is a little out, in rate and in when it turns.
- The marks. By day he knows the points from four miles off, where the master needs to be in two.
  In the dark he can tell a point against the sky, but only within about half a mile of it: lying a
  mile or two off at night he has no more to go by than you have.
- The chart. He pencils on it what the old French chart has wrong or leaves out: the ledge off the
  west point, a rock that covers at half tide, how far the beach dries, the clear water in. On the
  chart below it is in his own upright hand, and "chart" reads it out. The print stays as it was.

The circle about her on the chart is the smaller for all this.

He speaks without being asked, once for each matter:
  shoal water ahead, or the land under her lee       in the master's place, and what he would do
  ground of his that she is closing                  long before it is a danger
  the tide setting her off the course you steer      and the course to steer instead
  the tide about to turn against you                 or its top near, and how much sand will dry
  she will not lie here hove to                      or she is gaining nothing against the tide

With no pilot the master finds the tide for himself in time, and everything can be done without one.
Trust the lead, the land and their light, as you would have to anyhow.
${more("landing.md")}`,
    examples: { orders: ["what does the pilot say?", "what does Renouf say?", "ask the pilot", "how is the tide setting?"] },
  },
  {
    id: "lessons", title: "The lessons, and the book", aliases: ["lesson", "learn", "learning", "the book", "by the book", "tutorial", "training"],
    summary: "learning the ropes a few minutes at a time, with a book that says what is best done now",
    guide: "lessons.md",
    body: `THE LESSONS, AND THE BOOK

Each lesson is a small piece of sea in HMS Pelican, with one new thing in it and something to do
with it: a buoy to look at, a race to win, letters to be fetched from up the wind. They take a few
minutes each, and the last of them ten. Take them in any order, leave one when you like, and begin
it again if you please.

The book lies at the left of the page, "By the book". Shut, it says what is to be done. Open it
(a click, or Alt+B) and it says what is best done now, and why, with the words for it. Press the
words and they go into the order line; Enter gives the order. It goes by how the ship lies at
that moment, so it is right whatever you have done before. "Why?" tells you more.
  the book                    what it says, read out in words
  I know this                 the lesson is marked, and you go on to the next
  next lesson                 on to the next, with nothing marked
  another lesson              leave this one, and choose
  begin again                 the same from its beginning
  sail on                     the lesson done, and the ship yours for as long as you like

The book lies beside the sea trials too, and says there what the master would do. It is never at
sea with you in your career: there you have your officers, who know only what they see.

The lessons are begun by name: npm start learn-talk, and learn-buoy, learn-sail, learn-tack,
learn-stop, learn-chart, learn-strange, learn-guns, learn-alongside and learn-boarding.
"npm start -- --players" is the whole game as a newcomer meets it.

${more("lessons.md")}`,
    examples: {},
  },
  {
    id: "home", title: "Going home: ending the day's business", aliases: ["go home", "going home", "head to port", "port", "head out to sea", "end the mission", "end the day", "finish"],
    summary: "one order that ends the day, in every level that has an end to be asked for",
    guide: "orders.md",
    body: `GOING HOME

  head to port                  ends the day's business, and takes her home
Say it as you like: head out to sea, make for home, return to harbour, let's go home, make for
Plymouth, end the mission, that will do for today.

It cannot be taken back, so the first lieutenant asks once, and says what is left undone. Yes ends
it, and so does the order given again. No, and you go on. Where you may not go yet, he says why.

  The first command   once both escorts have struck, or once nothing is left in sight (he offers
                      it himself after an hour and a half of that, once)
  A night on the      the master takes her out to sea. The night is over when its work is done and
  French coast        the boats are back; until then he says who is still to come, or to be landed
  A raid              given up, when he has asked you and you have said yes
  The anchorage       when the gale has blown itself out
  Working up          at any time: the day's exercises are ended, and the letters come
  The corvette at     when she and the frigate are dealt with: then it is the long road home,
  daybreak            laid off on the chart

A trial, the sham fight or a lesson has no such end: quit leaves it.

"Port" is also a side of the ship. "Head to port" is always for home; "ten degrees to port", "turn
to port" and "hard to port" are for the helm.
${more("orders.md")}`,
    examples: { orders: ["head to port", "head out to sea", "return to harbour", "let's go home", "end the mission", "turn ten degrees to port"] },
  },
  {
    id: "waypoints", title: "Waypoints on the chart", aliases: ["waypoint", "way point", "way points", "beating to a place"],
    summary: "places you mark on the chart, which the master calls as she comes to them",
    guide: "chart.md",
    body: `WAYPOINTS ON THE CHART

A waypoint is a place that you mark on the chart for yourself.
  mark a waypoint here          where the master reckons she is now
  mark a waypoint at 48\u00b039.2'N 2\u00b028.4'W called the gap
  mark a waypoint a mile north of the entry
  call waypoint P the gap       a new name for it; without one it is a letter, from P on
  erase waypoint P              at the chart. "erase all" leaves the waypoints
On the deck page's chart, take Waypoint and click, then write its name over the letter. Where two
of your ruled lines cross you need no tool: point there, and click when the blue ring shows. The
waypoint stays when the lines are rubbed out. A right click, or the eraser, takes it.

It is a place in your orders like any other:
  make for waypoint P
  how long to waypoint P?       which way it lies, how far, and how long as she goes now
  how do we beat up to the gap? the two boards to a place too near the wind for her to lie: the
                                course, length and time of each, and which tack to begin on, clear
                                of shoal water by the chart; or that no two boards are

The master tells you as she passes one, within three cables, and the clock stops; not again till
she has been six cables from it. He goes by his reckoning, and is as far out as that is. At one
left by the chart's Tacks tool, where she must go about, he asks: "We're at your mark to go about,
sir. Shall we?" Say yes, and she tacks.
${more("chart.md")}`,
    examples: { orders: ["mark a waypoint here", "mark a waypoint at 48\u00b039.2'N 2\u00b028.4'W called the gap"] },
  },
  {
    id: "chart-book", title: "The chart book and passages", aliases: ["book of charts", "wide charts", "passage", "passages", "index"],
    summary: "the wider charts behind the close one, and passages laid off and compared",
    guide: "chart.md",
    body: `THE CHART BOOK

On the deck page, behind the chart you have below, there are wider ones: Jersey to Br\u00e9hat, the
Lizard to the Start, Ushant to the Start, and the whole Channel to Portsmouth. The close chart is
always the page that opens. The trials and the lessons have no book. Behind the chart of the bay, in
the week before the pickup, there is the same book; the plan by hours stays on its own sheet.
  Page Down, Page Up   turn the pages (or the arrows under the tools)
  Alt+I                the index, with a picture of each sheet: click one
Your lines, your waypoints and the pencil are on every sheet, and every tool works on every sheet.

Passage, among the tools, lays off a way from place to place. Click where it begins, then each place
it goes by; Enter ends it. Backspace takes back the last place, and Esc lets it go. A leg that she
cannot lie is laid in boards, cut short where longer ones would strike the land; Shift lays them the
other way round. A passage that crosses the land says so, and where: click a place between to clear
it. It goes into a list with its miles and its hours, which lies where your orders were till you
take another tool or press its cross. Each is drawn in a line of its own. Tick two or three to see
them side by side. Nobody says which to take.

The hours go by the master's table of her, in the wind on your chart, and not by her speed this
minute. Set and drift are shown and not counted. Hurt aloft, she is reckoned slower. A passage can
be laid off for another vessel too, by what your officers take her for, and they may be wrong.
${more("chart.md")}`,
    examples: { orders: [] },
  },
  {
    id: "marks", title: "Steering by marks on the land", aliases: ["mark", "bearing", "bearings", "sextant", "angle", "leading marks", "channel"],
    summary: "the bearing of a mark, the angle between two by the sextant, and two marks kept in line",
    guide: "landing.md",
    body: `STEERING BY MARKS ON THE LAND

A pilot brings a ship to a place that no chart shows by things on the land seen from the sea: a
spire, a tree, a rock, a mill. This is used in the level pilots-channel, and by day only.

  take a bearing of the spire   (what does the spire bear?): its bearing, ruled on the chart. When a
                                second mark's is taken within ten minutes, the lines cross where the
                                ship is, and the master sets his reckoning there
  what is the angle between the spire and the tree?
                                by the sextant, and whether it is opening or closing
  tell me when the spire and the tree are 84 degrees apart
                                (or: when the spire bears southeast half south) he sings out at it
  how do the marks stand?       in one, or which way to go ("tell me when they are in one", by day)
  is there water on the bar?    when, and how far; "where is the bar?"; "when must we weigh?"
  lie off                       too early for the water: full and by, off the land. Do not heave to

Finding a place: the pilot says only that it is near. Sail with one mark held on its bearing until
the angle to the other comes right, or lay it off on the chart where the lines from the two cross.
  ask the master for help       he says how the entry is laid off, and then the line and the pool
  lay off the entry for me      he does it ("draw the line", "draw the pool", "draw the sandbar")
The Station pointer at the chart finds where two marks are so many degrees apart.

On the deck page: hold the glass (Tab) on a mark two seconds, and it is found, and named. Alt+B
then measures its bearing. Behind our sails, it has the key that shows it. Alt+X raises the
sextant: its left half looks ahead, its right half as many degrees to the right as its arm stands
at. Turn the arm by the wheel (Shift: tenths) till they meet, or say "set the sextant to 84".

Keeping to a line: two marks, one behind the other, are in one only while you are on the line. If
the nearer goes out to the right, go right: the line's own course only runs beside it. Say:
  a little more to the west     three degrees
  more to the west              six degrees; "a good deal more to the west" is twelve
  steady so                     hold her there

By night the marks are not seen. At anchor in the pool, or with little way on:
  send the jolly boat to the bar with a lantern
                                one of the master's mates lies there in her, as a mark to steer for
  have the jolly boat lead us out
                                she keeps two hundred yards ahead, at two knots and a half
  how do the lights stand?      hers bears north by west on the line; if to one side, go that way
"Shift her berth" there: weighed, pulled farther from the bank by the sweeps, and let go again.
"Turn her head out" by the sweeps, weigh, "pull her up to the line", then topsails ("now": at once);
all plain sail, if the wind is near ahead. A tide across the line carries her off it:
point her up into the tide until the marks stay in one.
If the master offers the nearest course that she can lie, say yes. Go in at three or four knots.
${more("landing.md")}`,
    examples: { orders: ["how do the marks stand?", "lay off the entry for me", "how do I find the entry?", "a little more to the west", "more to the east", "a good deal more to the west"] },
  },
  {
    id: "waiting", title: "Waiting for a thing, and the plain questions", aliases: ["wait for", "wait until", "waits", "tide", "high water", "bar", "trips", "barometer", "daylight"],
    summary: "wait for the tide, the bar, the moon, the boats or the surf; how long, how many trips",
    guide: "landing.md",
    body: `WAITING FOR A THING, AND THE PLAIN QUESTIONS

Told to wait, the ship lies to (at anchor she stays as she is), and time runs on to the thing
itself. An officer says that it has come. Anything that needs you stops it sooner; once you have
answered, the wait goes on. If it is not to be had he says why, and no time passes.
  wait for the light | until dark | until daylight | until eight o'clock
  wait until there's water on the bar       (the pilot's channel; "heave to until ..." is the same)
  wait till high water | for low water | until the tide turns | for the ebb | for the flood
  wait until the moon sets | until the moon rises
  wait for the boat | until the boats are back     all that are away, and done with their work
  wait until the surf goes down             on the beach your boat is for, once it can be seen
  wait until she floats                     aground, for the tide to lift her
  wait till the way is off her              hove to, till she moves slowly enough to drop a boat
An order may follow: "wait until there's water on the bar, then make for the entry". Or the wait
may stand in the middle: "heave to, wait till the way is off her, then hoist out the cutter".
The hour he gives beforehand is by his tables, and may be some minutes out.

What you may ask, and who answers:
  how many trips can we make?               the first lieutenant: what each boat takes, how long
                                            she is, and when we must weigh to be out over the bar
  how long will the boats take?             there and back, from where the ship lies
  how many can the boats carry?             beside the men who pull them
  how long till high water?                 the master, by his tables ("until the tide turns" too)
  when does it get light?                   daybreak and sunrise
  is there light enough for it?             how long the marks will show, or the daylight
  is there light enough? If so, in we go    she goes in only if there is
  what if we're still here at daybreak?     what the morning would bring upon us
  what's that on the land, to the left?     the land, and the pilot's marks on that side
  what if we get there before the water?    the pilot: when there will be enough, how long you would
                                            have to wait, and how to pass the time outside
  is there no way to get those men off?     the first lieutenant: what can still be done for them
  where would you put the pool?             the pilot, by his marks: the chart is yours to mark
  will the wind hold?                       the master, by the sky and the glass
  can we tack at this speed?                whether she has way enough on her to stay

The glass is the barometer. It falls some hours before a great deal more wind and rises before a
great deal less. It says nothing of a small change, nor of a shift of wind, and he will never
promise you the wind.
${more("landing.md")}`,
    examples: { orders: ["wait until the tide turns", "wait till high water", "wait until the moon sets", "wait until the boats are back", "wait until the surf goes down", "how many trips can we make?", "how long will the boats take?", "how many can the boats carry?", "how long till high water?", "when does it get light?", "will the wind hold?"] },
  },
  {
    id: "service", title: "A night's service on the coast, in plain words", aliases: ["mission", "task", "pickup", "plain words", "lost"],
    summary: "the landing and the pickup in plain words: what to ask, and what to say",
    guide: "landing.md",
    body: `A NIGHT'S SERVICE ON THE COAST, IN PLAIN WORDS

You need not know the sea's words for it. If you do not know what to do next, ask:

  what do I do now?             the next step, and what to say for it
  what are our orders?          the same; orders prints them whole
  what would you advise?        the master, on the ship herself

And of the officers, at any time:
  where are we?                 where is the cove?             how long until we get there?
  how close can we get?         are we close enough?           how deep is it?
  when will they show the light?         any sign of the light?
  can they see us?              is it dark enough?             how is the surf?
  where are the passengers?     are they ashore yet?           where is the boat?
  what time is it?              what's the weather like?       what is a cable?

The night's work, in the order it is done:
  take us to the cove           the master steers for it, sounding as he goes
  turn off the lights           (darken ship)
  take us closer                nearer the land: he goes in as far as he thinks safe
  stay here                     (heave to), or drop anchor
  wait for the light            time runs on until it shows (on the way to the cove, he goes on to
                                it; wait here for the light stops her); so too wait until dark,
                                for the boat, for high water and others (help waiting), and next;
                                with the light seen, next first tells you the step to take
  answer the light              one light: the boat is coming
  show two lights               not tonight: look for us tomorrow (then come back tomorrow)
  send the boat                 the boat is hoisted out and goes in when she is manned: with the
                                passengers at the landing, for them at the pickup
  take us home                  out to sea, when the boat is back (stand out to sea)

The pickup is the same work with the boat going in empty: there the friends may wait four nights,
from the 6th to the 9th of December (the last missed, stand out to sea ends it). If the surf is too
high for her, come back tomorrow: two lights are shown first, and she stands out when they are seen.
After a raid at Erquy, or on a coast that has been warned, a round of the militia walks the beach
by night. Their light may be late, the boat may lie off till the men are gone, or she may be fired
on and come back without them: then wait for their light again, or come back tomorrow. Nobody is
hit. Have the boat in the water beforehand, and send her as soon as their light shows. (npm start
pickup -- --alarmed)
npm start pickup-bay is the same night in the bay of the pilot's channel. The ship stays outside the
sands, and the cutter goes in by the channel, while there is water for her. Ask "when does the bar
shut?" for the hours, and "can the ship go in?" for why she may not.
A ship that has gone ashore is not always lost: help anchor says how to heave her off. Not got
off, come back tomorrow (or stand out to sea, given twice) leaves her to your officers.
${more("landing.md")}`,
    examples: { orders: ["what do I do now?", "when will they show the light?", "can they see us?", "how close can we get?", "take us to the cove", "turn off the lights", "take us closer", "stay here",
      "wait for the light", "answer the light", "send the boat", "tell him to wait for her hand", "take us home", "where are the passengers?", "what time is it?", "what's the weather like?"] },
  },
  {
    id: "boat-guns", title: "The boats' guns", aliases: ["swivel", "swivels", "boat gun", "launch's carronade"],
    summary: "the launch's carronade and the boats' swivels, which cover a party at the beach",
    guide: "boats.md",
    body: `THE BOATS' GUNS

The brig-sloop's launch has a 12-pounder carronade, kept in the ship until you want it in her bow.
The launch and the cutter have two swivels each, half-pounders on the rail, whenever they go on a
raid. They take up nobody's seat: the men who stay with the boats serve them.

  put the carronade in the launch        ten minutes' work, the launch in the ship or beside her
  take the carronade out of the launch
Or settle it with the raid: it is the last thing in the plan, at Erquy and in the week's raids.

What it costs: the room of eight men. The three boats then land forty-nine and not fifty-seven, or
thirty-seven of our own and not forty-five. While it is in her she carries eight fewer of anybody.

What they do: when soldiers come down on your party at the beach, the boats fire on them, and
fewer of your people are hit while they get in.
  The carronade      grape, to about 200 yards, a round in a minute and a half; twenty rounds
  The swivels        musket balls, to about 100 yards, and much less of them
  By night           they fire at flashes and voices, and do less
They do nothing for the taking of the battery, nor for people cut off inland. And when a boat has
fired, every battery on that coast is alarmed.
${more("boats.md")}`,
    examples: { orders: ["put the carronade in the launch", "take the carronade out of the launch"] },
  },
  {
    id: "batteries", title: "Coastal batteries and raids", aliases: ["battery", "raid", "storm", "fort", "spike", "furnace", "heated", "fire"],
    summary: "a battery's guns, heated shot and fire aboard, and taking a battery from the land side",
    guide: "batteries.md",
    body: `COASTAL BATTERIES AND RAIDS

A battery's commander is alarmed by a ship of war seen within about two miles (under French colours,
within three cables), or by shot falling about him. He fires on the nearest enemy he sees in his
traverse, out to a mile and a half, each gun about once in two minutes.
Batteries in sight are named like any mark: engage the gun on the point, fire at the battery as
they bear. The ship is not moved, for it is ashore. Ask the master where one lies, from his chart:
"how does the battery bear?", "how far is the cape?", "where are the batteries?"
  On a height        the first lieutenant warns you: your shot buries itself in the earth
  Low down           the master says you can knock it about: drive its gunners to cover, then
                     dismount its guns until it is silent

A furnace heats shot from twenty minutes to an hour and a quarter after the alarm; by day you see
its smoke. A hot ball lodged in her may set her on fire. At quarters the firemen fight it at once;
unfought it spreads in about ten minutes and reaches the magazine in about fifteen.

Taking it from the land side ("take us in closer" is to the landing place; hoist out a boat first):
  are we close enough?       the boats' pull, their guns' reach, and how near the water lets her go
  storm the battery          (or land the party at the cove to take the battery, send the boats to
                             spike the guns): the first lieutenant lays the plan before you, paused
  land the party to destroy the battery    the same, the guns destroyed and not only spiked
("Attack the battery" and "send the men in" do too.) The plan's items, changed by their numbers:
  1 who leads   2 how many   3 where   4 the work (spike or destroy)   5 when (now or after dark)
Last: the launch's carronade (help boat-guns). The officers say the flaws they see, and how many gun
crews will be short while the party is gone. "carry on" sends them in the boat on the boat rope,
as many as she lands: the cutter forty-five, with the launch in company; the jolly boat twelve.
With none alongside they go as soon as one is. "belay" gives it up. Its buttons: Alerts.
Near enough, he says whether to heave to for her or to anchor; run on without her, and he tells you.
  recall the party           (or fall back, bring them off): ashore, they fall back to the boat;
                             still in the boat, she comes back
  what work is in hand?      (or how goes the raid?) says where the party is
While the first lieutenant leads the party, the officer of the watch speaks in his place.

You stay aboard and learn what happens ashore as the ship would: shots, colours coming down, a
rocket. The village's troops march once it is alarmed; by night a guard surprised may be taken
unheard, and then the village hears only the work of destroying the guns. Your guns run out on
the beach within 600 m cut their fire on the party by three quarters.

The raid level (npm start raid, or raid-night): the Albatross four miles north of the Cap d'Erquy,
1796. Two batteries on the heights, one with a furnace; a gun on the point with no works; troops
in the village. Land at the cove under the cape (short climb, under the town battery's gun) or the
strand below the town (out of the guns, but beside the village): the first lieutenant proposes the
cove. Damage is real. It ends with the party back aboard or lost ashore, the ship lost, or the raid
given up ("stand out to sea", twice, with nobody sent), and your letter to the admiral.
${more("batteries.md")}`,
    examples: { orders: ["are we close enough?", "how close can we get?", "take us in closer", "storm the battery", "land the party to destroy the battery", "recall the party", "how does the battery bear?", "how far is the cape?", "where are the batteries?"] },
  },
  {
    id: "chasers", title: "Bow and stern chasers", aliases: ["chaser", "chase-guns", "bow-chasers", "stern-chasers", "pitch"],
    summary: "shift guns to the bow or stern ports to fire ahead or astern",
    guide: "gunnery.md",
    body: `BOW AND STERN CHASERS

Every gun bears on the beam. To fire ahead in a chase, or astern when chased, shift guns to the
chase ports at the bow or the stern:
  shift guns to the bow ports        (or man the bow chasers, run out the bow chasers)
  man the stern chasers              (or shift guns to the stern ports, shift the chase guns aft)
  return the chasers                 back to their broadside ports (or house the chase guns)

Which guns: the Apollo's long 9s, the forecastle's to the bow and the quarterdeck's to the stern;
the Thames's end pairs of long 12s (her bow pair at bridle ports); the brig-sloop's two long 6s
and the gun-brig's one, to the bow only. Carronades are not shifted. At quarters and cleared for
action, each is run in, hauled to its new port by its crew (about 3½ minutes for a long 9,
quicker for a well-drilled crew), then loaded and run out there. The first lieutenant says how
long, and "The bow chasers are run out, sir" when they are.

A bow gun on an open deck bears from a little across the stem to four points on its own bow; at a
bridle port or a stern port, within about 25 degrees of right ahead or astern. In a heavy head sea
open-deck bow chasers are swamped, and bridle ports are shut in any heavy sea. Beating the retreat
sends them back to their ports. They fire under "fire as they bear", never in a broadside.
With only the chasers out, "fire as they bear" fires them and he offers to run out the broadside.
  fire the bow chasers               the chase guns alone, as they bear; the broadside holds,
                                     loaded (or fire the stern chasers, fire the chase guns)
Pointing along her, a chase gun rises and falls with her pitch, not her roll: the gun captain
fires as the bow passes level for her hull, or as it rises for her rigging.
Not in the sham fight: the Port Admiral would see the ships fight with their broadsides.
${more("gunnery.md")}`,
    examples: { commands: ["shift guns to the bow ports", "man the stern chasers", "return the chasers"] },
  },
  {
    id: "mark", title: "The great guns at a mark", aliases: ["cask", "great-guns", "target", "broke", "practice"],
    summary: "Broke's cask: four rounds a gun, shot close enough to be called effective",
    guide: "gunnery.md",
    body: `THE GREAT GUNS AT A MARK

Broke's practice: a beef cask with a four-foot square of canvas, moored a mile and a half off:
  npm start great-guns
Four broadsides are allowed, counting the charge already in the guns: three round shot are issued
for every gun of one broadside, 66 filled cartridges. The guns are kept loaded at sea, and the
gunner draws the damp sea charges and loads fresh as she clears for action. It is a trial of
accuracy, not speed: the time is not judged, and the rounds need not all be fired from one station.

  beat to quarters            six minutes to clear for action; the guns are cast loose and
                              loaded fresh as she clears
  bring to by the cask        the master heaves her to with it on her lee beam, some 550 yards off
  run out the starboard guns  the lee guns, once cleared, on the way in
  fire as they bear           "First gun, sir. I have noted the time"
  course                      the tally so far and the result; status shows it too

The rules:
  - The clock runs from the first gun fired at the cask to the fall of the last shot. Only the
    first 88 shot count, four broadsides, though both sides' guns hold a charge: the 88th's fall
    ends the exercise. At the 88th: "That's the eighty-eight shot allowed fired, sir: no more will
    be counted." With the guns still firing he asks "Shall I cease firing?", and yes ceases fire.
  - "That's the last of the powder served out": each gun that fired still has a round in it. Keep
    firing; or cease fire, secure the guns or beat the retreat to end it with them unfired.
  - "The starboard guns are out of powder, sir": every gun run out on that side has fired its last
    round. He says what the other side's guns hold still: short of the 88, fire those too.
  - A shot that would have struck the hull of a frigate lying where the cask lies is "close
    enough to be called effective". A quarter of the rounds (22) so passes the exercise.
  - Each shot through the canvas or into the cask counts besides: 2 are creditable; as many
    as the master's gunners make at their best, highly creditable. Within 300 yards none counts.
  - The time does not grade, only the hour and a half allowed: hold fire until she drifts within
    400 yards, cease fire at 300, and "bring to by the cask" again: the master stands off, comes
    down on the reach once more and heaves to at the station. Come again while the powder lasts.
  - "The cask no longer bears, sir": a minute after it drifts out of every run-out gun's arc,
    with rounds in the guns. Bring her to by it again, or cease fire to give those rounds up.

Close aboard a gun captain's pointing counts more than his judgement of the range, and a
well-drilled crew points closer. In a seaway the roll throws more shot high or low.
${more("gunnery.md")}`,
    examples: { commands: ["course", "status"] },
  },
  {
    id: "sham-fight", title: "The sham fight", aliases: ["sham", "circe", "umpire", "umpires", "engage", "blank"],
    summary: "against HMS Circe with blank powder: umpires rule on every shot until one is beaten",
    guide: "gunnery.md",
    body: `THE SHAM FIGHT

The Port Admiral's experiment, after the sham fight off Plymouth before the King in 1789:
  npm start sham-fight
HMS Circe, a 32-gun frigate with long 12-pounders, lies hove to two miles beyond a start line, to
windward or to leeward by the day. As you cross the line she fills and comes on. Each ship has ten
rounds of blank a gun, and an umpire aboard who rules on every shot by where it struck and how fast
it was going. The second lieutenant has heard that her people are raw: so she closes, and tries to
cross your bow or stern to rake you (the master warns you: turn away, or hold on). She follows a
rake round as you turn, her broadside on you as you pass. Badly hurt she hauls off. Run from her and
she crowds sail after you; if she cannot gain, she lies to. Winning, she closes to grape range.

  beat to quarters                 six minutes to clear for action
  keep station on her lee beam, two cables off
  run out your guns                once cleared; or the side she will lie on
  fire as they bear                the guns are pointed at her already
  course                           the losses ruled on both sides and the powder used
  beat the retreat                 afterwards: every ruling is lifted

What the umpires rule:
  - A ball goes through her side only if it is fast enough for the oak, made thicker by the slant
    it strikes at: close in, long guns pierce; a carronade's ball, or one the sea has slowed,
    may lodge and do nothing. Her bow is thick; her stern is thin. A ball meeting the planks at less
    than about 20 degrees to their face glances off, except at her stern, where any ball goes in.
  - A ball through her runs on along her deck: the further it runs, the more men out by splinters,
    up to three times as many for a rake from ahead or astern as for a ball across her beam. Every
    gun in its path may be dismounted, one after another. It may wound a lower mast, start a leak,
    or shoot away the wheel.
  - Shot in the rigging holes the sails, shoots one away at last, wounds masts, and cuts braces,
    sheets and stays. Chain and bar are for the rigging; grape is for her deck, close in.
  - The rulings are enforced: thinned gun crews load slower, a dismounted gun is not fired, a cut
    brace holds its yard until rove anew (5 to 10 min), a cut stay halves its mast's strength till a
    preventer is set up (2 to 5; four fifths then) and the stay knotted (15 to 30), and without the
    wheel she steers by relieving tackles.
  - A ship is ruled beaten with a third of her people out of action, or half the guns of a
    broadside dismounted, or her steering and two sets of braces gone.

The rules of the exercise:
  - The clock runs from crossing the start until she is ruled beaten. Accomplished when she strikes
    inside the time allowed; lost if the umpires rule us beaten, or both ships fire away all their
    blank. A rematch: start the level again, for another day, wind and captain.
  - No closer than half a cable (each closer approach a foul of 15 minutes), and no chase guns.
  - Par is the master and first lieutenant's own fight on the same day: their time, their losses and
    their powder. A grade is lowered for losses or powder half as much again as theirs.
${more("gunnery.md")}`,
    examples: { commands: ["course", "status"] },
  },
  {
    id: "first-command", title: "The first command", aliases: ["convoy", "pelican", "prize", "prizes", "merchant"],
    summary: "1796: HMS Pelican, brig-sloop, and a French convoy scattered by a gale",
    guide: "first-command.md",
    body: `THE FIRST COMMAND

Your first command, after four pages of your career (help career):
  npm start first-command
HMS Pelican, brig-sloop, sixteen 32-pounder carronades, steering north at daybreak in light
airs, the fog breaking up. A French convoy lies scattered over the sea: the gun-brig Vigilante,
gathering it, with the armed lugger Furet (faster than you), and four chasse-marées. You know
their names, but not which sail is which: each is made out as she closes (help glass).

What the French make of you (help colours for the orders):
  - Under your own colours they know you within two miles; under none, within a mile.
  - Under French colours they take you for a friend: an escort's officers see through you within
    three cables, a merchant's master at about half a mile (help disguise); a stubborn master
    never. A merchant nearer you than the gun-brig falls in astern of you; the rest gather on her.
  - They judge by what they see, not through fog; a gun is heard five miles off. A merchant seen
    to strike tells all within two miles. An escort that loses you searches, then listens.
  - A merchant who finds you out gives the alarm (an ensign at her masthead, a musket): heard a
    mile off, seen two. Whoever has it knows you, and a merchant passes it on.
  - An escort that knows you clears for action and fights, keeping within half a mile of the
    merchants in its care. A merchant gives the alarm, then strikes if under your guns (a quarter
    mile, run out and bearing); else she makes for the brig's far side if clear, or the fog (ENE),
    seen or not; an escort struck or "every man": she runs.
  - The escorts fight as consorts (the brig's signals told); he struck, she's away: hunt her first.

Prizes: a shot near a merchant may make her strike (timid at once, ordinary one in two, stubborn
only when hit; a broadside always); an escort by her captain's decision. Struck, she is yours when
your cutter puts a prize crew aboard under your colours (he offers to hoist them), lowered once
the way is off: three men in a merchant, five in a man-of-war. It lies by her, or goes on to a
second. Or lay her aboard, or hail her to send her boat (seen pulled across and back; status says
where). Left 2 min with nothing of ours within 3/4 mile, a struck merchant may run again.

  send the cutter to take possession of the Marie-Jeanne   (or take possession of her)
  fire at the Vigilante as they bear      names the vessel the guns are laid on
  status                                  the colours, the prizes, the daylight left
Guns hold fire for a friend in the line (ours: boats, prizes; theirs: any French vessel). Officers
report harm as they would know it; of the enemy, only what they see. Ask: damage report, how many
men lost?, how many prizes?, what work is in hand?, where are our boats? Sound the well; man the
pumps. Repairs: fother the leak, fish the mainmast, repair the sails, cut away the wreck, haul off.
"Send men back to the guns" recalls repair parties till the crews are full; the work stands.
Ordered to fire under French colours, the first lieutenant asks to hoist yours: "no" is perfidy.

The day ends when all is struck or gone, when the fog comes down, when an escort boards you beaten
(three in five down, or disabled; "repel boarders" holds her off), or by your word (head to port)
once both escorts have struck, or none is left in sight: he asks once (help home). Or play on.
${more("first-command.md")}`,
    examples: { orders: ["hoist French colours", "close the Marie-Jeanne", "lay the Marie-Jeanne aboard", "fire at the Vigilante as they bear", "how many men have we lost?", "how are the people?", "damage report", "what work is in hand?", "is a crew fishing the mainmast?", "sound the well", "man the pumps", "fother the leak", "fish the mainmast", "send men back to the guns", "shift work crews back to the starboard guns", "repair the damage", "haul off and refit", "what vessels are in sight?", "how many prizes have we?", "hail the Vigilante to send her boat", "where are our boats?", "prepare to repel boarders", "make for port", "has the Vigilante struck?"], commands: ["status"] },
  },
  {
    id: "career", title: "Your career", aliases: ["papers", "skip", "background", "birth", "scenes", "interlude", "standing", "letters"],
    summary: "the missions in order, your birth, the skip, the scenes between missions, your papers",
    guide: "career.md",
    body: `YOUR CAREER

The first command is the first step of a career. Choose Your career from the level menu (or
npm start career): it carries on from where your career stands, kept in
saves/<save>.career.json (--save name; --no-save keeps none).

A new career asks your birth, then your name:
  1. A parson's son: no money, no interest, and no enemies.
  2. A peer's younger son: an allowance, a friend at the Admiralty, and your family's rivals.
  3. A merchant's son: money of your own, friends in the City, and your father's rivals.
Your birth sets how the service and your officers first take you, and whom you know.

Then the pages and the first command. When its day ends, or you quit after half an hour of it:
  - A day that passes (gazetted, the escorts driven off, or prizes taken) leads on to the scenes
    between missions. So does the sloop lost and you acquitted, or you may have the day again.
  - Nothing struck and nothing taken does not pass: play it again, or skip it.
  - Dismissed or superseded, or the ship lost in A particular service, the career ends: play the
    day or night again from its start, skip it, or begin a new career.
  A day played again goes straight to sea; the commission and your orders are in your papers.
On the public site you may begin a new career whenever you like, at the foot of the levels. The old
one is put by, under its captain's name and the date, and may be taken up again where it was.

The skip: a mission tried honestly once (to the day's end, or for half an hour) may be skipped.
It counts as par: the par letter, and nothing better. In A particular service a landing lost is
skipped by itself, as an ordinary good night, with the week and pickup still to play.

Scenes between missions: choices, typed as numbers; at the inn, and at the great moments at Jersey,
your own words will do, with a key for Jev. Mr Ashby at the inn, with a favour to ask, and the
Admiral (both in paintings, on the page); the letters; the dockyard's refit; and Jersey:
a pilot if you ask for one, the passengers, and the tide the boat goes in on.
Bad beef condemned pleases your people and makes the yard slow for you; let pass, the other way
about. Left midway, a scene goes on after your last choice; in paintings, it begins again. Next, A
particular service: the landing, on any of three nights from the 28th of November (quit when a
night ends to go on); the week's mornings to 5 December in the career's pages, each kept as done
(a raid chosen is played); the pickup on the 6th, or the three nights after; taken off, they go
ashore at Gorey, d'Auvergne writes privately to Sir Edmund, and nothing is gazetted.

Your papers (type papers at the menu or in a scene): your commission, your name in the service,
the letters kept, your accounts, the people you know and how each stands with you, the yards
that refit you, your people's spirits, and the ship. How people stand is never a number: you
learn it from what they say and do. At sea, "how are the people?": the first lieutenant's word of
the company and why (pay, food, punishment, the fights), unless he stands ill with you himself.

The first command chosen from the menu, your career being past it, is practice: nothing is written.
${more("career.md")}`,
    examples: {},
  },
  {
    id: "letter", title: "Your letter to the Admiral", aliases: ["clerk", "own words"],
    summary: "the evening after the first command: your letter, in the clerk's words or your own",
    guide: "career.md",
    body: `YOUR LETTER TO THE ADMIRAL

When the first command's day is over in your career, quit the level and you go below, where Mr
Kitto, your clerk, writes your letter to Admiral Sir Edmund Carrow. He asks a matter at a time:
how it is told, to whom the day is owing, what went wrong, the dead, and whether you ask for
anything. A matter the day does not have is not asked. On the page it is told in paintings.

  2                           take the second of his three wordings
  She struck to the people.   your own words, put down as you type them
  (a number, when all is written)   mend any matter, or let him copy it fair

Your own words need a key for Jev, who reads them, and nothing is written for you. Without a key,
or with --offline, choose among the clerk's wordings. If Jev does not answer, your words go as you
wrote them all the same, and are read as the nearest of the clerk's.

Sir Edmund's answer meets you at Plymouth three days later, and names the hour he will see you, the
next day. He answers the letter he was sent. It settles whether the Gazette prints it, and how he,
your officers and your people think of you. Both letters are kept whole in your papers.

There are words no officer could send. Mr Kitto stops at them once; mend them, or type = alone to
insist, and he writes them. The career ends there, with the day to be played again if you choose.

Leave it at any line, and Your career takes it up again. A sloop taken has no such evening. After
a day in which nothing struck or was taken, the letter is answered, and leaves no mark: that day
is to be played again.
${more("career.md")}`,
    examples: {},
  },
  {
    id: "working-up", title: "Working up", aliases: ["board", "begin", "abandon", "stations", "exercises", "work"],
    summary: "every trial on one sea, in the order you choose: begin, give up, the day's results",
    guide: "working-up.md",
    body: `WORKING UP

The exercises laid out as stations on one sea, to be sailed in the order you choose. The first
part is the sea trials; the second is boarding the hoy and following the cutter (help follow):
  npm start working-up

  board                       each exercise: where it lies, the time allowed, its best, and today
  begin the narrows           lay out an exercise: its clock starts as she crosses its start line
  abandon                     give up the exercise in hand; it is recorded as not accomplished
  orders                      the Port Admiral's orders (the exercise in hand, or the board)
                              and how each part stands
  course                      the legs of the exercise in hand
  letters                     the latest day's letters (letters all: every one received)
  that will do for today      end the day where she is (or: end the day). "Head to port" asks first

How it works:
  - The exercises lie across and down the wind from the rendezvous, two to four miles apart,
    laid from the day's wind, so a weather mark is always to windward. Day one's wind is NE.
  - An exercise has a start line (green in the god view). Crossing it toward the course with
    none in hand begins it and starts the clock: you need not say begin. Following the cutter
    has a mark boat instead: it begins when you hoist her out within three cables of it.
  - Sail there yourself, or begin it and say "sail the course": the master takes her there,
    over the start line and round.
  - The marks of the exercise in hand keep their plain names ("No. 1", "the mark boat").
    Another exercise's marks answer to its name: "narrows No. 1", "triangle mark boat".
  - Touching another exercise's buoy on passage costs no time, but it is noted.
  - Results and grades are as in help trials. [x] marks an exercise accomplished, today or on an
    earlier day, with its best grade and time.
  - The day ends on "that will do for today", or when she reaches the rendezvous under orders:
    "make for the rendezvous" (or "stand in for the anchorage"), even from out of sight.
  - The Port Admiral then writes on each exercise attempted and what still wants doing. A part
    done, he sends her on to the next. Every part done, the Admiralty writes too. Nothing
    attempted: no letter, no day.
  - Then: tomorrow (the next day, a new wind) or save and quit. Until then orders wait.
  - Progress is saved after each exercise and at the day's end, in saves/captain.json. An
    exercise accomplished is not asked for again. Each game begins a new day. --save <name> keeps
    another captain's progress; --no-save keeps none. A replay saves nothing.
  - For testing: npm start working-up -- --station narrows starts her at that start line
    (--station hoy or --station boat: the second part; --station great-guns or --station
    sham-fight: the third).
${more("working-up.md")}`,
    examples: { orders: ["sail the course"], commands: ["board", "begin the narrows", "abandon", "letters", "that will do for today"] },
  },
  {
    id: "status", title: "Reading the status line", aliases: ["report", "reports", "line", "st"],
    summary: "what each part of the status line and the reports means",
    guide: "status.md",
    body: `STATUS

  status | st | sitrep       her state now (also "report", "status report"). For example:
  what sail is set?           the master: the plan she is under. "Which ship?": the vessel spoken of
  what's our speed?           (or how fast are we going? what does the log give?) the officer of
                              the watch: her speed by the log to the half knot, and her leeway
  what's our heading?         (or which way is she pointing? what course are we steering?) the
                              officer of the watch: her head, and her course; at anchor, whether
                              the sweeps have brought her round

08:00 | NNW (343°) | 4.0 kn | leeway 0° | wind NE force 4, two points before the starboard beam
  | close-hauled on the starboard tack | topsails | heel 0° | sea slight | next: the start line

  08:00                       ship's time
  NNW (343°)                  her heading, by compass point and in degrees
  4.0 kn                      speed through the water, in knots (nautical miles an hour)
  leeway 0°                   how far she slides sideways off her heading, pushed by the wind;
                              not shown below half a knot, where it means nothing
  wind NE force 4, ...        where the wind blows from, its strength on the Beaufort scale
                              (force 4 is a moderate breeze), and where it is relative to her
  close-hauled on the ...     her point of sail and tack (help terms)
  topsails                    the sail plan set
  heel 0°                     how far she leans over
  sea slight                  the state of the sea
  next: ...                   in a trial, the next mark, its bearing and range

Then her orders and what the crew are doing; a line beginning "Con:", who has the helm and the
sails, you or the master (help con); and the clock: paused or the rate, and the auto-pause
setting. Lines in [hh:mm] are reports as they happen; ⚑ is a call for orders.
${more("status.md")}`,
    examples: { commands: ["status", "st", "what's our speed?", "what's our heading?"] },
  },
  {
    id: "speech", title: "How your orders are understood", aliases: ["understanding", "parser", "jev", "claude", "keys", "words", "offline", "language"],
    summary: "plain speech, the three tiers, keys, 'I don't understand'",
    guide: "understanding.md",
    body: `HOW YOUR ORDERS ARE UNDERSTOOD

Type orders the way a captain would say them. Two tiers read them, in turn:
  1. The lexicon: the game's own list of words and phrasings. Free, instant, offline.
     It knows the forms in help orders, sails and trials, and many more.
  2. Jev, a classifier: for phrasings the lexicon cannot place. Needs a TypeSafe key.
With --model, Claude, a language model, reads what Jev cannot place (an Anthropic key).
Keys are read from the environment or the gitignored credentials/env.production. Without keys,
or with --offline, only the lexicon is used. The opening lines say which tiers are on.

What you may hear back:
  Aye aye, sir: ...           understood; the readback says what will be done
  Steer what course, sir?     a question back: part of the order is missing
  Bear away, or keep station on her?   two orders your words might be: give the one you mean
  Beg pardon, sir: cease firing?       the order he thinks you mean: yes carries it out, no not
  I don't understand, sir.    no tier could place it. Try the page of help he names, or other words.
You may speak in whole sentences, and give two orders in one breath: "South, and keep them lined
up"; "yes, and send the little boat after her" does both. The order may be turned about: "get the
royals furled", "have the sailmaker mend the sails", "tell me how fast we're going". After an
officer's advice, "do that then" or "do as the pilot says" gives the order he put in brackets, or
the course the pilot last called. "Yes, give him the men" is a yes, and "no, a little further yet"
a no.
Negatives are never carried out unasked, and questions ("how's the wind?") are answered.
A slip of the pen is put right when the line makes no sense as typed and does with one word of
five letters or more mended by a letter ("lay the hoy alonside"). The readback names the order
as it was taken, so read it; a figure, a short word or a doubtful word is never mended.

Every line you type is written to a journal under journal/ (help record), so misreadings can be
found and the lexicon taught new phrasings.
${more("understanding.md")}`,
    examples: {},
  },
  {
    id: "sight", title: "What can be seen: the horizon, fog and night", aliases: ["fog", "visibility", "horizon", "lookout", "weather", "night", "dark", "moon"],
    summary: "how far off things are seen, from the deck and from the masthead; fog banks; night",
    guide: "sight.md",
    body: `WHAT CAN BE SEEN

The sea curves away. From the quarterdeck the horizon lies about five miles off; from the
masthead about twelve. A ship beyond your horizon shows her topsails above it and hides her
hull, and the masthead sees a sail long before the deck does.

The air veils what is far off. On most days of the levels so far you see four miles; thick
weather (npm start thick-weather) has twenty-five miles in the clear and fog banks on the sea.
A bank drifts with the wind, and inside it you see a cable or so. A bank between two ships hides
each from the other, though both stand in clear air. Small things (buoys, a raft) are lost
beyond two and a half miles in any weather.

In fog the watch loses a vessel's course and speed, and a signal cannot be read for the thick
weather.

At night less is seen, and lights are seen far off: help night.

What the ship knows: a new sail is hailed once the lookout is sure of her ("Sail ho! Two points
on the larboard bow"); a thing lost in fog or the dark is reported, and again when it is seen.
  marks                       what is in sight, what the masthead reports that the deck cannot
                              see, and what was lost in fog: where it was last seen, how long ago
A sail whose name nobody aboard knows is "the strange sail" (or "the sail"). As she closes she is
made out by stages: her rig, what she looks to be, her colours, her force, her name (help glass).
Each has a letter, A, B, C (no E, I, N, O, S, W or X), on her mark, the chart and the god view, for
your orders ("make for B", "fire at C as they bear"); your officers name her in their own words.
An order about a vessel out of sight is answered with where she was last seen.

Ranges are judged by eye and the glass, so they are rounded: to the half cable inside five
cables, the cable inside two miles, the half mile inside five miles, the mile beyond. A ship
whose hull is below the horizon is "hull down": her bearing is known, her range is not.
  what do you make of number one?
                              the best bearing and range the master has: in sight, as judged;
                              a buoy out of sight, where he reckons it; a vessel, where she was
                              last seen and where she would be now on her course; then of a
                              vessel her force as she closes: her rig, within two miles her
                              ports a side and what she looks, within a mile her guns' weight
  study the brig [harm]       her course, speed and sails through the glass (and her harm; shot
                              in her side within six cables, holes drawn there too, a glancing
                              ball a scrape); the captain's view sends it when the glass is held
                              on her 2 s (5 s) a mile off; at once close aboard, longer far off
${more("sight.md")}`,
    examples: { commands: ["status", "marks"] },
  },
  {
    id: "glass", title: "Making out a strange sail: what the glass tells, and how sure", aliases: ["stages", "strange sail", "character", "glass aloft", "masthead", "what is she", "her build"],
    summary: "a strange sail made out by stages: what the officers suppose her, and how sure",
    guide: "sight.md",
    body: `MAKING OUT A STRANGE SAIL

As a strange sail closes she is made out by stages, each reported once:
  1. A sail, on a bearing: "Sail ho!"
  2. Her rig: "The strange sail is a brig, sir." She is then "the brig". Not read end-on.
  3. What she looks to be, after five minutes' study, hull down or nearer: "The brig looks like a
     man-of-war, sir, by her royals and the square spread of her yards: a brig-sloop, I should
     think. It's guess-work yet." A supposition, and he may be wrong.
  4. Her colours, if she shows any. They decide nothing until she fires under them.
  5. Her force, her ports counted: "The brig is a gun-brig of 10 guns, sir." Now it is known; if
     he supposed otherwise: "She's no brig-sloop after all, sir." Not read end-on.
  6. Her name, when she shows you her stern (within 60 degrees of stern-on): the officer's glass
     reads it within 3 cables, a man-of-war's larger letters within 5, less in haze, fog or dusk;
     your own glass (study her) reads it at once. Close aboard, a cable, from any side; or from
     her papers when she is taken.

Ships your orders name (the first command's convoy) are strangers all the same when first seen.
An escort judged a man-of-war of her rig is given her name as a supposition, "the Vigilante, I
should think"; it is known once her ports are counted, or she fires on you under her colours.
Sails alike are told by where they lie, "the chasse-marée on the starboard bow", "the nearer
lugger ahead"; "the nearest sail" or "the nearest chasse-marée" names one in an order. Name one
not yet made out, and the only sail of her rig is taken ("likeliest her, sir"), or he asks which.
"Where are they?" gives those in sight, and where each of the others was last seen.
When she is made out, or proves another sail than the one you were given, he offers to go for her.

What he can tell, and how often he is right (in fair air, broadside on):
  beyond 6 miles   man-of-war or merchantman two times in three; her class three in five
  4 to 6 miles     four in five; her class three in four
  2 to 4 miles     nine in ten, her class too; a man-of-war's pendant is strong evidence;
                   where she was built: "a Frenchman by the cut of her sails, though she shows
                   British colours" (a prize keeps her build)
  1 to 2 miles     nineteen in twenty; within a mile, sure in daylight
Haze, dusk and end-on make him wrong more often, and he errs toward the larger (a gun-brig
called a brig-sloop, a frigate a two-decker). End-on, her class is a guess. He looks again as
she comes within 4, 2 and 1 miles, and says so when he changes his mind: "The brig is no
brig-sloop, sir, I think: a gun-brig, rather, by her pendant." Paint is no evidence.

  what do you make of her?    the master gives what she is supposed until her ports are counted
  study the brig              your own look through the glass adds what you make of her
  take a glass to the masthead
                              Mr Lisle goes aloft with a glass (a minute's climb): the masthead
                              then reads her as the deck does, beyond the deck's horizon. He comes
                              down to his guns at quarters (not sent then), or to take his boat
  come down from the masthead calls him down
${more("sight.md")}`,
    examples: { orders: ["take a glass to the masthead", "come down from the masthead", "Mr Lisle, take a glass to the masthead"], commands: ["status"] },
  },
  {
    id: "captain-aloft", title: "Going aloft yourself", aliases: ["aloft", "go aloft", "crosstrees", "crow's nest", "climb the mast", "masthead"],
    summary: "up to the crosstrees with your own glass, to see farther, and down again",
    guide: "sight.md",
    body: `GOING ALOFT YOURSELF

  go aloft                    up to the crosstrees of the mainmast, with your glass (also:
                              I'll go aloft, climb the mast, go to the masthead); not while paused
  come down from aloft        back to the deck (while you are up there: come down, go on deck)
In the sloop the climb is two minutes in smooth water, and twice that in a sea of two metres; the
way down is the same. It is said as you go and counted down in the captain's view. Turned back in
the shrouds, you take the time you had spent. F7 in the captain's view.

From there your eye is as high as the lookout's: 24 metres in the sloop, where it is under three
on her quarterdeck. The horizon is nine or ten miles off and not three; a ship whose masts alone
show from the deck is seen to her hull; and you look over low land and a mole to what lies behind.
What the masthead had reported to you is before your own eyes, and your glass studies it. The
lookout up there tells you what sail he has in sight as you come up to him.

Off a harbour it is how you look into it (npm start look-in, and the week in your career). Hold
the glass on a thing ashore and you make out what it is; it has a name from then on, and no other
thing has. In words: study the shore gives the shapes of things, study masts holds the glass on
one. Come down, and say yes when asked if you have seen what you want.

The first lieutenant has the deck while you are off it. An order hailed down is heard and obeyed
as if you gave it on deck. The chart is below, and the sailing directions with it.

It is for when there is no fight. At quarters, or with an enemy or her battery within gunshot (a
mile and a half), he tells you that your place is on deck, and you do not go. If an enemy comes
within gunshot while you are up there he hails you to come down, and you may stay. When the people
go to quarters you come down.
${more("sight.md")}`,
    examples: { orders: ["go aloft", "I'll come down from aloft", "climb the mast"], commands: ["status"] },
  },
  {
    id: "chart", title: "Below at the chart table", aliases: ["below", "cabin", "chart table", "go below", "on deck", "erase", "pencil", "position", "where are we"],
    summary: "go below to the chart in your cabin, and back on deck; the pencil marks and the eraser",
    guide: "chart.md",
    body: `BELOW AT THE CHART TABLE

  go below                    down to the chart in your cabin (also: below); not while paused
  go on deck                  come back up (also: on deck, come on deck)
The way takes about 2 seconds; with any gun cast loose, run out, loading or firing, your ship's
time (about 9 seconds in the brig-sloop, 18 in the Apollo), said as you go and counted down in
the captain's view. You leave the deck as you start down, and are on deck again only when you get
there. Turned back on the ladder, you take the time you had spent. F6 in the captain's view.

While you are below, the officer of the watch has the deck and cons her under the orders in
force. He sends down for you, and the clock stops, for what your night orders name: a light or a
sail seen, the land, ten fathoms, the wind shifting or freshening, a boat back (night orders).
Your cabin lies under the deck, so an order given below is shouted up through the skylight and
heard at once, and you hear what is said on deck.

Below you see nothing of the sea. status gives only what the cabin knows: the heading by the
tell-tale compass (a compass hung face down from the deckhead), the log as you last had it on
deck, and the orders you have given.

THE CHART
  chart                       the pencil marks, each by its number and the time beside it
  erase <name>                rub out every mark of a vessel ("erase the strange sail")
  erase mark <n>              rub out one (at the chart, a right click; a red fix, the eraser)
  erase older than <time>     every mark older than that ("erase older than 30 minutes")
  erase all                   all the pencil; the printed buoys are ink
Under the rose: her head by the tell-tale, the log as last hove (each heave is heard below) and the
wind as last seen on deck. As you leave the deck, everything the ship knows is pencilled in: her
position, and every vessel where she was last seen (one hailed from the masthead, a bearing). The
master pencils her position at each turn of the half-hour glass, a sail reported below as reported.
By day on a coast he fixes her by the land each quarter hour, never at night. Nothing is rubbed out
but by you, and comes back only if she is seen again; only below. Each cast is pencilled where he
reckoned it, "9 s" (help lead); chart lists the last. Sure of her place (land in sight, a cable or
two), he inks it over the print and believes it. On a coast the sheet prints the coast as your old
chart has it: shore, drying edge, soundings and rocks ("*" dries, "+" covered, "?" doubtful), its
grid off the true by the sheet's error.

what's our position?         the master's reckoning: latitude and longitude by account, and how
                              far she has run, and on what bearing, from his last fix or her
                              departure (also: where are we?, where do you make us?); on a
                              coast, how far he'd trust it, the chart's red circle: "a cable or two"

orders, on deck or below, ends with how your orders stand: each part (the start, each mark,
the finish, the time allowed; or each exercise on the board), not begun, in hand, done or
failed, with the time and the words that told you. A part changes only when you are told.
${more("chart.md")}`,
    examples: { orders: ["what's our position?"], commands: ["go below", "night orders", "status", "chart", "erase older than 30 minutes", "erase all", "go on deck"] },
  },
  {
    id: "deck", title: "The captain's view: the game from the quarterdeck", aliases: ["quarterdeck", "3d", "first person", "pov", "view"],
    summary: "play from your own quarterdeck in the browser, seeing only what you could see",
    guide: "deck.md",
    body: `THE CAPTAIN'S VIEW

Open the address printed after Play: http://localhost:5174/deck/. It is the only one you need: the
page goes to a scene, or the chart of the bay, and back. On your quarterdeck you see what you could
see from there and no more: the sea curves away and hides a far ship's hull, fog walls things off, a
sail nobody has made out is a grey shape; at night lights are yellow points, named as the ship knows
them, the shore as charted a pencilled line, hatched as tall as the master's doubt. On a coast the
land stands where it is, its shore at the tide, the sea breaking on rock.

  drag, or the arrow keys     look round (the arrows while the order line is empty); Home, ahead
  Alt+W, A, S, D, E           cross the deck: W the forecastle, A and D the quarterdeck's sides, S
                              the taffrail, E up into the weather shrouds (down again at a tack)
  number pad 8, 4, 6, 5, 9    the same, while the order line is empty
  Page Up / Page Down         go round the five places in turn
  Tab                         raise the glass (x8, our sails seen through); lower it (crossing does)
  hold the left button        with the glass up: steady it for some seconds, until your arms tire
  F2, F3                      the ribbon of bearings and the glass's aim mark; names, and the
                              markers at the edges for ships, marks and land out of the picture
  click a marker at the edge  her name goes into the order line, and the eye turns to her
  F4, or the bar over words   all; your written orders; what you said; officers; ship; alerts
  Alt+R                       your written orders, on paper, as help and letters come (Esc closes)
  Alt+O, or ▾ by the bar      fold the words to the newest lines; drag an edge to size them
  click a ship, boat or buoy  its name goes into the order line, to finish the order with
  F8                          her pitch as it is, eased to a third, or steadied (the picture only)
  F6, F7                      go below to the chart, or up on deck; go aloft, or come down
  F9, F1                      the sounds off and on; the keys

Orders and commands are typed in the order line; what is said aboard appears on the right.
The slate, left: her head, the log, the wind, the sail, the sweeps when out, your aim and your
orders; on a coast the last cast of the lead, and the chart's depth where the master has her.
The ribbon: bearings, her head (gold bow), your course (coral caret) or the master's (pale blue, his
word: full and by, station...), and a sail the masthead reports that the deck cannot see.
The wind dial left of the binnacle shows her from above, bow up: the true wind's arrow, in red the
points she cannot sail, two pale lines where you look, a tick for north. A study through the glass
brings a plot to the right: her, where you come nearest and the course to meet her. A thing lost in
fog is a faint outline where it was last seen, its water shaded.

Her people stand at their posts; rest your eye on one bearing a moment and anyone in your way
steps aside (a gun's crew crouch by the gun, and stand to work it). A boat pulled shows her oars
sweeping, still as she lies on them; her mast is up only under sail. The deck's sounds (wind, sea,
the wood working, guns heard late, the bell each half hour) begin at your first key or click.

It wants a graphics card: if slow, add ?quality=low to the address, or ?view=old for the older,
plainer view. The god view (the address without /deck/) shows the truth.
${more("deck.md")}`,
    examples: { commands: ["status"] },
  },
  {
    id: "record", title: "Recording, replay and the journal", aliases: ["replay", "journal", "log", "save"],
    summary: "keep the orders to replay a game exactly; the journal of what you typed",
    guide: "recording.md",
    body: `RECORDING AND THE JOURNAL

  record game.jsonl           write every order so far to the file, and each new one
  record off                  stop
  npm start -- --replay game.jsonl   play the orders back exactly, then carry on from there

A replay is exact: the same seed, the same orders at the same game times, the same result.
Orders Jev or Claude read are kept with their reading, so a replay needs no keys.

The journal: npm start writes every line you type to journal/<time>-<scenario>.jsonl, with what
the game took it for and what it said back (--no-journal turns this off). To read it:
  npx tsx src/cli/journal.ts  lines not understood and what you typed next, questions asked
                              back, answers to officers, orders belayed at once, and phrasings
                              the lexicon could learn; the game's major events, and every
                              vessel's state at the end (it keeps both, each game minute)
${more("recording.md")}`,
    examples: { commands: ["record off"] },
  },
  {
    id: "viz", title: "The god view", aliases: ["god", "godview", "visualizer", "browser", "map"],
    summary: "watch the whole truth in the browser while you play",
    guide: "god-view.md",
    body: `THE GOD VIEW

A browser view of everything that is true: the ship, her sails and rudder, the wind, her track,
the buoys, the forces on her, what each officer sees and plans. It is a testing aid, so it
shows what the captain could not know.

  npm start                   play; the god view is at http://localhost:5174, the deck at /deck/
  viz                         in the game: print the links, the deck's first
  --no-viz                    the terminal alone; --viz 5200 serves the pages on another port

The game builds a page first if its code changed since it was built (npm run build: all of them).

On the page: drag to pan, the wheel to zoom, double-click to follow the ship again; shift-drag
measures range and bearing; click the ship to inspect her; click the water for a bearing line;
layers on the right turn on and off. Orders can be typed in the page's order box too. The log's
Alerts shows what is open, with a button for each answer; urgent ones lead the heads-up (⚑).
So does what an officer has just laid before you, a button for each order he gave in brackets.

In the sham fight it shows her captain's mind (his plan, the decision in hand, his reckoning of
you) and the damage the umpires have ruled. The captain's eye, in the layer controls, hides his
mind: fair to play from.

On a coast (the landing) the land is drawn in brown and water under two metres pale blue, by the
tide. At night a band across the top shows the light, with the moon and the tide; lights and
lanterns are points; the beach shows the water's edge and the surf; a boat ashore, her errand.
The coast layer adds the stream and the true water under her keel, a ring on any ship aground (red
once bilged), the master's shoals, and each rock the old chart has wrong, joined to its true place.
${more("god-view.md")}`,
    examples: {},
  },
  {
    id: "dev", title: "Dev mode", aliases: ["debug", "developer", "rudder", "wind", "trace"],
    summary: "direct control of rudder, sails and wind, for testing",
    guide: "dev-mode.md",
    body: `DEV MODE

Direct control, bypassing the crew. For testing; not part of play.
  dev on | dev off            (or start with --dev)
  rudder 10                   rudder 10° to turn her to starboard (-10 to larboard); ends the course
  set jib | furl fore-royal   set or furl one sail, by name or id
  wind SW 15 [minutes]        the wind goes to SW at 15 knots, over that many minutes (5)
  trace file.csv | trace off  write her motion every half second to a CSV file
${more("dev-mode.md")}`,
    examples: { commands: ["dev on", "rudder 10", "set jib", "furl fore-royal", "wind SW 15 5", "dev off"] },
  },
  {
    id: "nerve", title: "The people's nerve in action (--nerve)", aliases: ["people", "morale", "flagging", "running below", "the men"],
    summary: "with --nerve, your people may flag and break under fire; the first lieutenant tells you",
    guide: "nerve.md",
    body: `THE PEOPLE'S NERVE IN ACTION

Played with --nerve (off by default while it is built): npm start first-command -- --nerve.

At quarters each gun crew (a pair of guns), the sail trimmers and the marines has its own nerve.
It wears down as men fall about them and in the ship, with each shock, and over a long fight.
A good company, and men who believe in their captain, stand far more than a raw one.

  flagging   guns served slower and laid worse, braces worked slower; the people still stand
  breaking   at a shock, a crew may give way: its men go below over a minute
  broken     a few men stay, but the guns are silent; trimmers gone leave the braces short
  rallied    men coming back up to their guns

The shocks: a raking shot (at the guns of the end it comes in at), a gun dismounted with its men,
the captain or the officers struck down, being laid aboard, boarders ordered away. Gunfire breaks
only a worn crew; the rest may break a fresh one, a raw crew likeliest. Losses alone break none.
Men gone below do not repel boarders; with most gone, boarders ordered away will not stir.

The first lieutenant tells you as it happens:
  "The men at the after guns are flagging, sir: they're slow in serving them."
  "Men leaving the after guns for the hatchways, sir!"
  "They're running below, sir! The after guns are silent."

Ask him at any time (or warn the surgeon: he is told, you hear how he stands, and no drum beats):
  how are the people?     away from quarters, what kind of company she is and how they stand
                          toward you; at quarters, which guns stand and which do not

An enemy beaten lifts them; men gone below come back up. Disengaged two minutes (no man struck,
no gun within five cables fired) they rest, over an hour. Men who think the world of you hold
longer. Men who ran count against you only if the ship is lost: the court names them.
Your remedies, each answered by the first lieutenant:
  lay the hatches            a midshipman at every ladder: half a breaking crew is held at its
                             guns, and the men turned back may steady again
  give them a cheer          every crew a little steadier for a few minutes
  send Mr Lisle to the after guns   an officer with a crew: half the wear and half the odds of
                             breaking; offered when she will rake us. One away is not sent
  nail the colours to the mast   steadies men who believe in you; nothing to men who do not
Go below to the chart in action and they feel it.

The French crews have nerve too, mostly raw. Raked or her guns dismounted, her crews may break;
her captain counts men gone below as lost, sends an officer to the guns you rake, and may fall,
his second taking the deck. Her boarders won't cross with half her people below; with half of
yours below, she takes you for beaten. Within three cables the first lieutenant sees it all.

${more("nerve.md")}`,
    examples: { orders: ["how are the people?", "warn the surgeon"], commands: ["lay the hatches", "give them a cheer", "send a midshipman to the forward guns", "nail the colours to the mast"] },
  },
  {
    id: "collision", title: "Ships that run aboard of each other (--boarding)", aliases: ["collisions", "ramming", "fall aboard", "foul", "lash", "lashing", "cut clear"],
    summary: "with --boarding, ships that meet shove, turn and hurt each other",
    guide: "boarding.md",
    body: `SHIPS THAT RUN ABOARD OF EACH OTHER

Played with --boarding (off by default while it is built): npm start first-command -- --boarding.
It turns on the people's nerve too (help nerve).

Any two ships that meet are stopped, shoved and turned by the blow, by their weight and by where
it falls. A heavier ship is not sailed through. Your bowsprit goes in over a low deck and brings
up in her shrouds.

The harm grows with the square of the speed: four knots is sixteen times as bad as one. The
jib-boom goes first, then the bowsprit; then the bulwark of the ship that is struck, the chains
that hold her shrouds, and the mast they held. A hull is hardly ever stove.

  a knot            a jib-boom, more often than not
  two knots         a jib-boom; the bowsprit mostly holds, for her shrouds stretch
  four knots        her shrouds part, or your bowsprit breaks; her bulwark; along her side,
                    her chains, and a mast sprung

The boatswain tells you what is broken, and the officer of the watch if two others are foul.

Ships that meet may foul and hold: a bowsprit hooked, an anchor, yards. To hold her, or get clear:

  grapnels                         thrown every 20 seconds while she is within 8 m and near your
                                   speed ("throw the grapnels into the brig")
  lash her bowsprit to the mainmast  when a bowsprit lies over the rail; a minute's work
  lash her alongside               when her side is within a yard of yours; a minute's work
  cut her clear                    cut all that holds you, one piece after another

${more("boarding.md")}`,
    examples: { orders: ["grapnels", "lash her bowsprit to the mainmast", "lash her alongside", "cut her clear"], commands: [] },
  },
  {
    id: "aboard", title: "Words aboard: a landsman's word, and the sea's", aliases: ["words aboard", "landsman", "landsman's", "left", "right", "modern", "kitchen", "bedroom", "upstairs", "downstairs"],
    summary: "say it as a landsman and it is done; the officer answers in the sea's word",
    guide: "words-aboard.md",
    body: `WORDS ABOARD

You may give an order in a landsman's or a modern word. When its meaning is plain it is carried
out, and the officer answers in the sea's word. The first time in a game you use each word, he
adds a word of it ("We say larboard aboard ship, sir."); after that only the sea's word.

  you say                          the sea says
  left, right (a side or a turn)   larboard, starboard   "two points to the left"
  speed up, go faster              make more sail
  slow down, take down the sails   take in sail (shorten sail)
  take down all the sails          take in all sail (bare poles)
  stop                             heave to
  reverse, back up                 lay all aback
  go straight ahead                steady as she goes
  put up more sails, raise sails   make more sail
  launch the boat                  hoist out the boat
  veer to fire, turn to fire on her  yaw to fire (on her)
  go downstairs, go to my bedroom  go below (the cabin)
  go upstairs                      go on deck

Where the word has two sea meanings, or no amount, he asks:
  turn her round        Turn her round, sir? Tack or wear?   (answer tack or wear)
  turn left             How far to larboard, sir?           (answer "two points", "ten degrees")

"Port" for the larboard side is the sea's word too in 1796 ("port the helm"), and is taken without
remark. "Right ahead" is the sea's own. A line the game reads as typed is never changed: "stop
her" lays her aback, "stop firing" ceases fire. Beware "port the helm": the tiller goes to
larboard and her head to starboard, as the period gave it. "Turn left" turns her head left.
${more("words-aboard.md")}`,
    examples: { orders: ["two points to the left", "speed up", "slow down", "stop", "reverse", "go straight ahead", "launch the boat", "fire the left guns", "veer to fire"],
      commands: [] },
  },
  {
    id: "terms", title: "Sea terms", aliases: ["glossary", "terms", "larboard", "points", "tack", "cable", "beam"],
    summary: "larboard, points, cables, close-hauled and other words of the sea",
    guide: "glossary.md",
    body: `SEA TERMS (a few; the guide has more)

  larboard, starboard         left and right, facing forward ("port" is understood too;
                              "left" and "right" are taken, and answered: help aboard)
  bow, quarter, beam          ahead, behind, and square to her side
  a point                     a compass point: 11¼°. Thirty-two make the circle.
  a cable                     a tenth of a nautical mile, about 200 yards
  knot                        a nautical mile an hour
  windward, leeward           toward the wind, away from it
  close-hauled, full and by   sailing as close to the wind as she can, about six points off it
  reaching, with the wind abeam, broad reach, running   wider points of sail, the wind ever
                              further aft, until it is right behind her
  the tack (larboard, starboard)  the side the wind comes over
  tack, come about            turn the bow through the wind
  wear                        turn the stern through the wind
  heave to                    stop by setting sails against each other
  headed, lifted              the wind has shifted toward her bow, or away from it
  studding sails              extra sails set outside the square sails, in light winds aft
${more("glossary.md")}`,
    examples: {},
  },
];

/** Words a player asks the meaning of in the game (T218): "what is a cable?", "what does the offing mean?". The fuller list is the guide's glossary. */
const TERMS: Record<string, string> = {
  cable: "A cable is a tenth of a nautical mile, about 200 yards. (It is also the anchor's rope.)",
  offing: "The offing is the sea a safe way off the land, still in sight of it.",
  fathom: "A fathom is six feet: the depth of water is told in them.",
  knot: "A knot is a nautical mile an hour.",
  league: "A league is three nautical miles.",
  point: "A point is a thirty-second of the compass, 11¼ degrees.",
  larboard: "Larboard is her left side, facing forward.",
  starboard: "Starboard is her right side, facing forward.",
  windward: "Windward is the side the wind comes from.",
  leeward: "Leeward is the side the wind blows toward.",
  lee: "The lee is the side away from the wind; under our lee is sheltered by us.",
  "lee shore": "A lee shore is land the wind blows her onto.",
  "heave to": "To heave to is to stop her at sea, by setting some sails against the others.",
  "hove to": "Hove to is stopped at sea, some sails set against the others.",
  tack: "To tack is to turn her bow through the wind, so that it comes over the other side.",
  wear: "To wear is to turn her stern through the wind, so that it comes over the other side.",
  "in irons": "In irons is stopped head to wind, the helm useless until she falls off.",
  "taken aback": "Taken aback is the wind on the wrong side of her sails, stopping her.",
  "darken ship": "To darken ship is to put out every light that can be seen from outside her.",
  surf: "Surf is the sea breaking on a beach: too much of it capsizes a boat.",
  reckoning: "The reckoning is the master's figure of where she is, from her course and speed since he last knew.",
  "the lead": "The lead is a weight on a marked line, cast to find the depth.",
  lead: "The lead is a weight on a marked line, cast to find the depth.",
  chains: "The chains are the ledges at her sides where a man stands to cast the lead.",
  bower: "The bowers are her two great anchors, carried at the bows.",
  "come home": "An anchor comes home when it slides along the bottom toward the ship instead of holding her.",
  "comes home": "An anchor comes home when it slides along the bottom toward the ship instead of holding her.",
  "coming home": "An anchor is coming home when it slides along the bottom toward the ship instead of holding her.",
  dragging: "She is dragging when her anchor slides along the bottom, and she drifts with it.",
  driving: "She is driving when the wind or the tide carries her along: at anchor, that her anchor is not holding.",
  bitten: "An anchor has bitten when its point has dug into the bottom, so that it holds.",
  "brought up": "A ship is brought up when her anchor holds, and she has stopped.",
  veer: "To veer cable is to let more of it run out. (Of the wind, to veer is to shift clockwise.)",
  weigh: "To weigh is to heave the anchor up off the bottom.",
  scope: "The scope is how much cable is out: the more of it, the better the anchor holds.",
};

/** "What is a cable?", "what does the offing mean?": the word told, out of the officers' mouths; null for anything else. */
export function termAsked(line: string): string | null {
  const said = line.trim().toLowerCase().replace(/[?.!"]+/g, "").replace(/\s+/g, " ");
  const m = /^what(?:'s| is| are) (?:an? |the )?(?:meaning of )?(.+)$|^what does (?:it mean |(?:being |an? |the )?)(.+?) mean$|^(?:define|explain) (?:an? |the )?(.+)$/.exec(said);
  const word = m?.[1] ?? m?.[2] ?? m?.[3];
  if (!word) return null;
  // "What is the lead?" is the word; "what is the surf?" is asked of the master.
  if (m![1] && /^what(?:'s| is| are) the /.test(said) && !/^what(?:'s| is| are) the (?:offing|lee|lead|chains|reckoning)$/.test(said)) return null;
  const told = TERMS[word] ?? TERMS[word.replace(/s$/, "")];
  return told ? `(${told} help terms has more.)` : null;
}

/** The topic for "help <word>": its id, another of its names, or the start of either. */
export function findTopic(query: string): HelpTopic | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const names = (t: HelpTopic) => [t.id, ...t.aliases];
  return HELP_TOPICS.find((t) => t.id === q) ?? HELP_TOPICS.find((t) => names(t).includes(q)) ?? HELP_TOPICS.find((t) => names(t).some((n) => n.startsWith(q))) ?? null;
}

/** The things a line may be about, each with the topic that has the words for it. */
const SPOKEN_OF: readonly (readonly [RegExp, string])[] = [
  [/\b(?:cutter|jolly boat|launch|boats?)\b(?<!\bmark boat)/, "boats"],
  [/\b(?:anchors?|kedge|bower|the cable|moor)\b/, "anchor"],
  [/\b(?:fire|firing|broadsides?|aim|shoot)\b/, "firing"],
  [/\b(?:guns?|cannons?|carronades?|load|reload|grape|canister)\b/, "gunnery"],
  [/\b(?:bow|stern|chase)(?: |-)(?:chasers|guns)\b|\bchasers\b/, "chasers"],
  [/\b(?:sails?|topsails?|topgallants?|courses|royals?|jibs?|staysails?|spanker|canvas|reefs?)\b/, "sails"],
  [/\b(?:sweeps?|oars|row)\b/, "sweeps"],
  [/\b(?:signals?|flags|pendant)\b/, "signals"],
  [/\b(?:colou?rs|ensign|flag)\b/, "colours"],
  [/\b(?:tow|hawser)\b/, "towing"],
  [/\b(?:leadsman|soundings?|fathoms)\b/, "lead"],
  [/\b(?:steer|heading|helm|tack|wear)\b/, "orders"],
];
/** The one topic that a line not understood is plainly about; null when it speaks of none of them, or of two. Laying and firing a gun is one thing. */
export function topicSpokenOf(line: string): string | null {
  const said = line.toLowerCase(), all = new Set(SPOKEN_OF.filter(([re]) => re.test(said)).map(([, id]) => id));
  if (all.has("firing") || all.has("chasers")) all.delete("gunnery");
  if (all.has("chasers")) all.delete("firing");
  return all.size === 1 ? [...all][0]! : null;
}

/** Topics in a list, each with what it is about. */
export const topicsIn = (topics: readonly HelpTopic[]): string => topics.map((t) => `  ${t.id.padEnd(10)} ${t.summary}`).join("\n");
const topicList = () => topicsIn(HELP_TOPICS);

/** What `help` shows: the orders used most, and the topics. */
export function helpIndex(): string {
  return `AT YOUR PERIL: HELP

Most used (plain speech works too: "set a course ESE 9.3 cables", "wear, then steer south"):
  steer <course> [distance]   full and by   tack   wear   heave to   belay
  make sail <plan>            sails (list them)   make all sail she can carry
  status | st                 next   wait <minutes>   pause | resume   x1 to x100
  yes | no | I know it        to an officer's question (help officers for more)
  quit | exit

Type help <topic> for any of these:
${topicList()}

The player guide: docs/player/README.md`;
}

/** What `help <word>` shows. */
export function helpFor(query: string): string {
  if (!query.trim()) return helpIndex();
  const t = findTopic(query);
  return t ? t.body : `No help on "${query.trim()}". Topics:\n${topicList()}`;
}

export const REFERENCE_FILE = "docs/player/commands.md";

/** The guide's command reference: the in-game help, every topic, as it reads in the game. */
export function commandReference(): string {
  const parts = [
    "[Player guide](README.md) › Command reference",
    "",
    "# Command reference",
    "",
    "This page is the in-game help, word for word: `help` in the game shows the first block, and",
    "`help <topic>` each of the others. It is generated from `src/cli/help.ts`; do not edit it by",
    "hand (`npx tsx src/cli/help.ts --write` rewrites it).",
    "",
    "## help",
    "",
    "```text",
    helpIndex(),
    "```",
  ];
  for (const t of HELP_TOPICS) parts.push("", `## help ${t.id}: ${t.title}`, "", `Also found by: ${t.aliases.join(", ")}. The guide's page: [${t.title}](${t.guide}).`, "", "```text", t.body, "```");
  return parts.join("\n") + "\n";
}

if (import.meta.url === `file://${process.argv[1]}` && process.argv.includes("--write")) {
  const file = join(import.meta.dirname, "..", "..", REFERENCE_FILE);
  writeFileSync(file, commandReference());
  console.log(`wrote ${REFERENCE_FILE}`);
}
