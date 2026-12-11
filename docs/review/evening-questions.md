# Questions from the evening run (2026-12-10)

Your direction: work through T2 (fog for every ship), pitch in the sea state, the wreck of a fallen
mast and emergency stays, T3 ("make for" and "intercept"), bow and stern chasers, and towing, each
planned and then built test-first, with questions gathered here instead of waiting for you. Each
section names the plan it belongs to. Where a question has a default, the default is what was
built; your answer can change it later.

## T2: fog for every ship (`docs/design/fog-for-every-ship.md`)

1. **Where the opposing captain searches.** Built: once, as he loses her, he steers for where she
   would be on her last course and speed by the time he could get there (at most ten minutes
   ahead), and holds that course until he sees her again. Alternatives: he heaves to and listens
   (for her guns, her bell); he works a box search; or a careful captain makes for the weather gauge
   and an eager one stands for her. Is the plain guess enough for now?
2. **Should he ever give up?** Built: he holds the search course forever. A sham fight in fog could
   end with the ships miles apart. A limit (say 20 minutes, then he heaves to or returns to the
   exercise's start) is easy to add.
3. **The convoy's French commanders** (`convoy.ts`, the first-command session's area) still reason
   from the true range for their belief and their station on the brig. And any ship's "keep station
   on her", ours included, follows her true place in fog. Mending those touches the convoy's belief
   and the station keeper, and I have left it to the first-command session. Shall I raise it as a
   ticket (T4) on the roadmap?
4. **Our ship's master in fog.** The same fault on our side: an order to keep station on a ship lost
   in fog is still kept by her true position. Should the master say "I've lost her, sir" and hold
   his course, as the opposing captain now does?

## Pitch (`docs/design/pitch.md`)

1. **Kept out of the sailing forces,** as the roll is: pitching costs her speed only through the
   hull's added resistance in a head sea, which was there before. Should a hard head sea also
   slam her, start her seams, or shake the wind out of her sails? Each is a later model of its own.
2. **The period is the sea's, not the encounter period.** A ship running before the sea meets the
   waves less often and pitches more slowly; one beating into it pitches faster. Leaving it out
   keeps the model simple; wanted later?
3. **The deck view now pitches the ship under the captain's eye** as it rolls her. In a big head sea
   that is several degrees each way every five or six seconds. Pleasant, or should there be a
   setting to steady it, as the glass is steadied?
4. **Playwright is missing from the shared `node_modules`**, though `package.json` lists it, so the
   browser tests of the god view and the deck were not run tonight. `npm install` in the main
   checkout brings it.

## The wreck (`docs/design/the-wreck.md`)

1. **Cut away at once, unasked.** Built: the boatswain's party starts the moment the wreck is over
   the side, as in action. Out of action a careful captain might save the spars and sails by getting
   the wreck aboard, at the cost of an hour or more with it dragging. Want an order for that ("save
   the wreck", "get the spars aboard"), and one to hasten the cutting ("cut away the wreck" with more
   hands)? Each would be a new order, so a paid re-record.
2. **How hard it drags.** Built: 5% of the lost canvas acts as a flat plate in the water, with 2 m²
   for each spar (ESTIMATES). The tests show it slowing her and pulling her head toward its side;
   how much, against a period account, is not measured. Period accounts speak of a wreck "acting
   as a sea anchor"; is that the strength wanted?
3. **Pounding.** In a seaway the butt of a spar alongside could stave in her planking. Not built.
   With water in the hull now real (`water.ts`), a hole near the waterline every few minutes in a
   sea of two metres or more would be easy to add. Wanted?
4. **The preventer** is set up in two minutes and gives the mast four fifths of its strength
   (ESTIMATES). The master asks to take in the topgallants of an unstayed mast only until then.
5. **The umpires' notional mast** leaves no wreck: the sham fight is unchanged. Right?

## Make for and intercept (`docs/design/make-for-and-intercept.md`, ticket T3)

1. **A meeting point to windward.** Your ticket asked the master to say so when the meeting point
   lies dead to windward. Built instead: he beats up to it, as to a mark, with the point moving as
   she moves. A refusal, or a remark ("She's dead to windward of where we'd meet, sir: we'll beat
   up to her, and she'll likely have gone about by then"), are both easy. Which?
2. **Too fast to catch.** Refused only when the watch has a figure and no meeting point exists at
   the best speed his table gives under plain sail. Should he also refuse once the chase is under
   way and she draws ahead (a running "she's drawing ahead of us, sir"), or keep on until you
   belay it?
3. **Up with her at a cable.** The chase ends a cable off and gives you back the helm, on her
   course. Would you rather he went on to keep station on her, or closed to a range you name
   ("intercept the brig, then keep station on her lee quarter")? The second works today as two
   orders joined by "then".
4. **Signals to other ships.** The first-command session holds the signals to prizes. I sent it a
   note that the executor exists; a prize master or escort steering to intercept needs
   `meetingPoint` to read her own sail table (a small change), and a signal flag for it. Who
   should build that?
5. **Re-record.** `intercept` waits for the paid re-record with the colours, pumps, bend and the
   prize signals (`docs/review/rerecord-queue.md`).

## Chasers (`docs/design/chasers.md`)

1. **Which guns.** Built from general knowledge, not a sourced search (`docs/references/chase-guns.md`
   says so): the Apollo's four long 9s, the Thames's end pairs of long 12s, the brig-sloop's long 6s
   to the bow. Should the lugger, the chasse-marée and the gun-brig have chase guns? (A gun-brig often
   carried a long gun forward.) Should a frigate shift main-deck 18s as well as her 9s?
2. **Shifting time.** 8 seconds a hundredweight (3½ minutes a long 9) is an estimate. A source, or your
   feel for it?
3. **Their arc.** 25° either side of right ahead for both bow guns. A bridle port probably let each
   gun train more toward its own bow than across the stem. Worth modelling?
4. **Ports awash and the wreck** do not touch a chase port. A bow port in a head sea would ship water;
   should a chase gun be run in when she pitches her bow under?
5. **The coded captain** does not use them yet. The roadmap pictures the chased ship firing astern as
   she hauls off, and the chaser firing ahead at her rigging. That is the next step if you want it.
6. **Fire orders.** Chase guns fire only under "fire as they bear". Do you want "fire the bow chasers"
   as an order of its own (fire them alone, the broadside guns holding)?
7. **The retreat** leaves the guns at their chase ports, secured. Should beating the retreat return
   them to their broadside ports?

## Towing (`docs/design/towing.md`)

1. **The figures.** The rope's length (200 m), its stretch at breaking (a quarter of its length),
   its strength (30 tons a frigate's hawser) and the share of the sea's surge each kind of tow
   passes to it (hulk 1, steering 0.6, under sail 0.4) are estimates, tuned so that your cases come
   out as you described them. Do you have period figures for any of them?
2. **Where the line falls.** As built, force 6 and a 3 m sea hold even a hulk, just; force 8 and a
   6 m sea part a hulk's rope in about twenty minutes and hold the others. Is force 6 with a hulk
   meant to part as well?
3. **Who becomes a hulk.** Nothing in the game marks a ship as a hulk yet. Should a struck enemy
   with her people taken out, or a ship dismasted with her rudder shot away, become one? And should
   a prize with a prize crew count as able to set sail?
4. **The master and the tow.** He keeps his speed and turns as if she were not there; the pull
   slows him and makes her slow to turn. Should he allow for her (shorten sail in a seaway to ease
   the rope, turn wider)?
5. **Towing by signal.** Other ships cannot yet be told to take one in tow. Wanted with the prize
   masters' signals?
6. **The cutter.** Our own boat is refused ("recall her"). Should "take the cutter in tow" put her
   astern on this rope instead, as the roadmap's sketch proposed?
7. **The officers offering a tow,** for a dismasted consort or a prize that cannot make sail: not
   built. Wanted?
