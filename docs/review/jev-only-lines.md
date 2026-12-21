# Jev-only orders: every line that changes (2026-12-20)

The line lists behind `docs/design/jev-only-orders.md`. Offline: the fixture from the recordings (`test/command/recordings`),
the journals from what they recorded. With the model off, every line here gets "I don't understand, sir." where the
model gave the answer shown. The mend named is the cheapest that would recover it (the plan's (a) to (d)).

## The commands fixture: 85 lines

### (a) a question back from Jev's top two verbs: 32

- "let her fall off a little" (jev line; wants `steer`). Jev: bear_away 0.21, keep_station 0.14; escalated: unsure of the order (bear_away 0.21).
- "get her up close-hauled" (jev line; wants `full-and-by`). Jev: full_and_by 0.37, lay_aboard 0.37; escalated: unsure of the order (full_and_by 0.37).
- "get some way on her with the wind on the larboard side" (model line; wants `under-way`). Jev: take_weather_gauge 0.34, under_way 0.21; escalated: unsure of the order (take_weather_gauge 0.34).
- "take No. 1 on our larboard hand" (jev line; wants `round`). Jev: round_mark 0.54, lay_aboard 0.11; escalated: unsure of the order (round_mark 0.54).
- "get us up to No. 1" (jev line; wants `make-for`). Jev: make_for 0.55, round_mark 0.13; escalated: unsure of the order (make_for 0.55).
- "take us up to two cables east of the pin" (jev line; wants `make-for`). Jev: steer_course 0.49, make_for 0.19; escalated: unsure of the order (steer_course 0.49).
- "go about, and once she's round head for No. 1" (model line; wants `tack`). Jev: tack 0.34, make_for 0.22; escalated: unsure of the order (tack 0.34).
- "get way on her again and lay her on a westerly course" (model line; wants `under-way`). Jev: steer_course 0.63, under_way 0.11; escalated: unsure of the order (steer_course 0.63).
- "get her down to topsails and then put her on three-three-zero" (model line; wants `make-sail`). Jev: handle_sail 0.51, make_sail 0.21; escalated: unsure of the order (handle_sail 0.51).
- "run us in on the hoy's lee side" (jev line; wants `lay-aboard`). Jev: keep_station 0.37, lay_aboard 0.36; escalated: unsure of the order (keep_station 0.37).
- "bring her round a little so the broadside bears on the hoy, then back on course" (jev line; wants `yaw`). Jev: yaw_to_fire 0.23, alter_course 0.20; escalated: unsure of the order (yaw_to_fire 0.23).
- "starboard guns, two shot apiece" (jev line; wants `load`). Jev: load_guns 0.35, fire_as_they_bear 0.16; escalated: unsure of the order (load_guns 0.35).
- "let the chasers speak" (jev line; wants `fire`). Jev: fire_chasers 0.38, make_of 0.19; escalated: unsure of the order (fire_chasers 0.38).
- "I want to know what water we're in the whole way" (jev line; wants `lead`). Jev: ask_depth 0.67, keep_lead 0.27; escalated: a question (0.70).
- "sound from both sides of the ship" (jev line; wants `lead`). Jev: lead_both 0.66, fire_broadside 0.11; escalated: unsure of the order (lead_both 0.66).
- "we're in deep water now, he can stop heaving" (jev line; wants `lead`). Jev: stop_lead 0.68, deep_sea_lead 0.08; escalated: unsure of the order (stop_lead 0.68).
- "see nobody slips below: a mid at every ladder with a pistol" (jev line; wants `rally`). Jev: rally_people 0.40, repel_boarders 0.20; escalated: unsure of the order (rally_people 0.40).
- "somebody see to the crews aft, they're faltering" (jev line; wants `rally`). Jev: rally_people 0.63, man_guns 0.14; escalated: unsure of the order (rally_people 0.63).
- "send up some rubbish and take all day about it" (jev line; wants `signal`). Jev: gain_time 0.50, bend_sail 0.09; escalated: unsure of the order (gain_time 0.50).
- "fumble the answer" (jev line; wants `signal`). Jev: answer_signal 0.20, belay 0.14; escalated: unsure of the order (answer_signal 0.20).
- "all prizes to follow in our wake" (jev line; wants `signal-vessel`). Jev: keep_station 0.18, signal_prizes 0.17; escalated: unsure of the order (keep_station 0.18).
- "have the prizes keep company with us" (jev line; wants `signal-vessel`). Jev: keep_station 0.35, signal_prizes 0.28; escalated: unsure of the order (keep_station 0.35).
- "the prizes are to follow us, make it so" (model line; wants `signal-vessel`). Jev: signal_prizes 0.51, keep_station 0.18; escalated: unsure of the order (signal_prizes 0.51).
- "the prizes are to give the hoy a wide berth" (jev line; wants `signal-vessel`). Jev: keep_station 0.46, signal_prizes 0.28; escalated: unsure of the order (keep_station 0.46).
- "hull her" (jev line; wants `aim`). Jev: lay_aboard 0.33, aim_guns 0.11; escalated: unsure of the order (lay_aboard 0.33).
- "clear her deck of men" (jev line; wants `aim`). Jev: aim_guns 0.58, beat_to_quarters 0.21; escalated: unsure of the order (aim_guns 0.58).
- "fight both sides again" (jev line; wants `man-guns`). Jev: engage 0.43, man_guns 0.35; escalated: unsure of the order (engage 0.43).
- "run a couple of nines forward to fire ahead" (jev line; wants `chasers`). Jev: shift_chasers 0.64, fire_chasers 0.12; escalated: unsure of the order (shift_chasers 0.64).
- "slip the hawser now" (jev line; wants `tow`). Jev: tow 0.44, slip_cable 0.32; escalated: unsure of the order (tow 0.44).
- "let the small bower go" (jev line; wants `anchor`). Jev: veer_cable 0.48, let_go_anchor 0.30; escalated: unsure of the order (veer_cable 0.48).
- "get the small bower down as well" (model line; wants `anchor`). Jev: veer_cable 0.36, handle_sail 0.12; escalated: unsure of the order (veer_cable 0.36).
- "fish that foremast at once" (jev line; wants `repair`). Jev: repair 0.32, handle_sail 0.13; escalated: unsure of the order (repair 0.32).

### (b) the unused words read, or asked about: 12

- "hold her on 330 for a couple of miles" (model line; wants `steer`). Jev: steer_course 0.99, steady 0.01; escalated: unused: miles.
- "steer 330 at 4 knots" (model line; wants `clarify`). Jev: steer_course 0.95, keep_speed 0.05; escalated: unused: knots.
- "steer ESE for twenty minutes" (model line; wants `clarify`). Jev: steer_course 1.00, alter_course 0.00; escalated: unused: minutes.
- "tuck in behind the hoy, a couple of cables back" (model line; wants `keep-station`). Jev: keep_station 1.00, steer_course 0.00; escalated: unused: cables.
- "creep up on the hoy, a knot quicker than she goes, and stop gaining a cable short of her" (model line; wants `keep-station`). Jev: keep_station 0.99, take_weather_gauge 0.01; escalated: unused: cable.
- "let the hoy draw ahead of us, a knot or so, till there's three cables between us" (model line; wants `keep-station`). Jev: keep_station 0.98, take_weather_gauge 0.02; escalated: unused: knot, cables.
- "Mr Hale, bring us up two cables off the hoy and keep pace beside her" (jev line; wants `keep-station`). Jev: keep_station 0.97, match_course 0.03; escalated: unused: cables.
- "get us two cables off the hoy and sail along parallel to her" (model line; wants `keep-station`). Jev: keep_station 0.77, match_course 0.22; escalated: unused: cables.
- "shadow that lugger off the bow, a cable or so astern of her" (model line; wants `clarify:keep-station`). Jev: keep_station 0.97, take_weather_gauge 0.02; escalated: unused: cable.
- "pretend the halyard's jammed, anything to buy us a few minutes" (model line; wants `signal`). Jev: gain_time 1.00, steer_course 0.00; escalated: unused: minutes.
- "get the main and mizzen yards round aback, and keep the fore drawing" (model line; wants `trim-sail`). Jev: back_sails 0.70, handle_sail 0.13; escalated: unused: yards.
- "get the bosun's mates aloft to knot and splice what's been cut away" (model line; wants `repair`). Jev: repair 0.94, haul_off_refit 0.06; escalated: unused: knot.

### (c) the question answered in code by an ask verb: 7

- "how would you handle her now?" (jev line; wants `ask`). Jev: ask_advice 0.60, ask_intentions 0.10; escalated: a question (0.94).
- "how much water does the ship need under her" (jev line; wants `ask`). Jev: ask_draught 0.53, ask_depth 0.43; escalated: a question (0.96).
- "will we have the flood under us this afternoon" (jev line; wants `ask`). Jev: ask_tide 0.48, ask_float 0.34; escalated: a question (0.97).
- "have we touched bottom" (jev line; wants `ask`). Jev: ask_aground 0.60, ask_depth 0.16; escalated: a question (0.96).
- "what is the toll among the hands" (jev line; wants `ask`). Jev: ask_losses 0.44, ask_work 0.30; escalated: a question (0.96).
- "how do the hands stand towards me, mr ashby" (jev line; wants `ask`). Jev: ask_people 0.52, ask_work 0.15; escalated: a question (0.96).
- "who have you taken off their quarters, and what for" (jev line; wants `ask`). Jev: ask_work 0.17, beat_to_quarters 0.14; escalated: a question (0.96).

### (d) Jev sure of the right order, escalated by a negation or "several orders": a confirming question: 20

- "topgallants to be clewed up, not furled" (jev line; wants `handle-sail`). Jev: handle_sail 1.00, steer_course 0.00; escalated: a negation word.
- "clear the decks, gentlemen, we may have a fight on our hands" (model line; wants `quarters`). Jev: beat_to_quarters 0.99, engage 0.01; escalated: no word of it in the clause (beat_to_quarters).
- "get the hands to quarters quietly, I don't want the drum heard across the water" (model line; wants `quarters`). Jev: beat_to_quarters 1.00, steer_course 0.00; escalated: a negation word.
- "open the ports and run the guns out" (jev line; wants `guns`). Jev: run_out_guns 1.00, steer_course 0.00; escalated: several orders (0.81).
- "open the starboard ports and haul the guns up to them" (model line; wants `guns`). Jev: run_out_guns 1.00, steer_course 0.00; escalated: several orders (0.86).
- "run the guns in and secure them" (jev line; wants `guns`). Jev: secure_guns 0.99, run_out_guns 0.01; escalated: several orders (0.81).
- "only the chasers to fire for now, the broadside holds" (model line; wants `fire`). Jev: fire_chasers 1.00, steer_course 0.00; escalated: negated (0.91).
- "keep the guns for full broadsides, no firing piecemeal" (model line; wants `fire`). Jev: fire_broadside 0.98, fire_as_they_bear 0.01; escalated: negated (0.91).
- "she's not stopping, show her a shot across the bows to bring her to" (model line; wants `fire`). Jev: fire_as_they_bear 0.99, engage 0.01; escalated: a negation word.
- "not a glimmer to show from this ship tonight" (jev line; wants `lights`). Jev: darken_ship 0.97, show_lights 0.02; escalated: a negation word.
- "there's not a breath of wind: put the men to the oars and row her" (jev line; wants `sweeps`). Jev: sweeps 0.99, under_way 0.01; escalated: a negation word.
- "take us out of her reach and set the rigging to rights" (jev line; wants `refit`). Jev: haul_off_refit 1.00, steer_course 0.00; escalated: several orders (0.80).
- "draw off out of gunshot and make good the damage aloft" (jev line; wants `refit`). Jev: haul_off_refit 1.00, steer_course 0.00; escalated: several orders (0.84).
- "we can't fight her like this, get us clear of her guns and put the rig to rights before we go in again" (model line; wants `refit`). Jev: haul_off_refit 1.00, steer_course 0.00; escalated: negated (0.94).
- "no more firing" (jev line; wants `cease-fire`). Jev: cease_fire 1.00, steer_course 0.00; escalated: negated (0.92).
- "hold your fire, all of you, that's enough" (model line; wants `cease-fire`). Jev: cease_fire 1.00, steer_course 0.00; escalated: negated (0.91).
- "stop the repairs and put those men on the guns" (model line; wants `man-guns`). Jev: man_guns 1.00, steer_course 0.00; escalated: several orders (0.83).
- "slip the cable and leave a buoy on it" (jev line; wants `anchor`). Jev: slip_cable 1.00, steer_course 0.00; escalated: several orders (0.82).
- "put the stream anchor in the launch and lay it out astern" (jev line; wants `anchor`). Jev: lay_out_anchor 1.00, steer_course 0.00; escalated: several orders (0.80).
- "don't lose those spars, get the wreck aboard and save what you can of the sails" (model line; wants `wreck`). Jev: wreck 1.00, steer_course 0.00; escalated: a negation word.

### Escalated by a negation or "several orders", Jev not sure: the model's: 10

- "don't chase her tail, Mr Holt, steer to fall in with the hoy where she'll be in an hour" (model line; wants `intercept`). Jev: intercept 0.76, match_course 0.19; escalated: a negation word.
- "don't waste shot beyond effective range" (model line; wants `fire`). Jev: fire_as_they_bear 0.88, cease_fire 0.05; escalated: a negation word.
- "get every lantern out and screen the binnacle" (jev line; wants `lights`). Jev: darken_ship 0.89, show_lights 0.11; escalated: several orders (0.80).
- "reply to the shore with a pair of lights, not one" (model line; wants `show-light`). Jev: show_light 0.61, show_lights 0.37; escalated: a negation word.
- "don't let a man run below, set guards on every hatch" (model line; wants `rally`). Jev: rally_people 0.91, man_guns 0.03; escalated: a negation word.
- "she's dry enough now, stop pumping and send the men back to their guns" (model line; wants `pumps`). Jev: man_guns 0.72, man_pumps 0.28; escalated: several orders (0.83).
- "belay the boat, we won't be needing her: secure the cutter where she is" (model line; wants `hoist`). Jev: belay 0.56, secure_boat 0.42; escalated: a negation word.
- "never mind the topgallants, lay her all aback this minute" (model line; wants `trim-sail`). Jev: back_sails 0.80, handle_sail 0.13; escalated: a negation word.
- "bring her to and get the cutter over the side" (model line; wants `heave-to`). Jev: hoist_out_boat 0.66, heave_to 0.19; escalated: several orders (0.81).
- "get a sail under her and fother that leak" (jev line; wants `repair`). Jev: repair 0.88, handle_sail 0.04; escalated: several orders (0.80).

### Jev's top two do not hold it: the model's: 4

- "get all the canvas off her" (jev line; wants `make-sail`). Jev: spill_sails 0.42, handle_sail 0.31; escalated: unsure of the order (spill_sails 0.42).
- "shape a course for number one" (jev line; wants `make-for`). Jev: sail_course 0.27, steer_course 0.22; escalated: unsure of the order (sail_course 0.27).
- "get us a couple of cables off the pin, to the east of it" (model line; wants `make-for`). Jev: cut_cable 0.16, veer_cable 0.14; escalated: unsure of the order (cut_cable 0.16).
- "put one into the water under the hoy's forefoot" (jev line; wants `fire`). Jev: hoist_out_boat 0.25, cast_lead 0.17; escalated: unsure of the order (hoist_out_boat 0.25).

## The UAT journals: the 28 model lines the lexicon still cannot read

Of the 49 lines the model answered (4 to 19 December), today's lexicon reads 21 itself. The other 28, with what the
model said then and what Jev-only loses:

### (a) lost: the model asked the right question: 3

- "sail to the wind" (working-up). Jev: full_and_by 0.64, unsure of the order (full_and_by 0.64). Model: "Beg pardon, sir — do you mean full and by, or only to luff her up a point?"
- "let's return to port" (working-up). Jev: make_for 0.59, unsure of the order (make_for 0.59). Model: "Aye, sir, but which mark shall I shape a course for? I have no mark called port. Do you mean the rendezvous bo"
- "cut loose the cutter" (boat). Jev: hoist_out_boat 0.35, unsure of the order (hoist_out_boat 0.35). Model: "Beg pardon, sir: do you mean to hoist out the cutter, or send her away?"

### (b) lost: Jev had the order, escalated on an unused word: 5

- "set speed a half knot faster than the hoy" (hoy). Jev: keep_station 1, unused: knot. Model: "Half a knot over the hoy's speed, aye aye, sir. I make her four knots, steering W by N."
- "set speed 1/4 knot faster than the hoy" (hoy). Jev: keep_station 1, unused: knot. Model: "A quarter of a knot over the hoy's speed, aye aye, sir."
- "set speed half knot faster than the hoy" (hoy). Jev: keep_station 1, unused: knot. Model: "Half a knot over the hoy's speed, aye aye, sir. I make her four knots, steering W by N."
- "set speed half knot slower than the hoy" (hoy). Jev: keep_station 1, unused: knot. Model: "Half a knot under the hoy's speed, aye aye, sir. I make her four knots, steering W by N. The helm is yours, si"
- "lay the yards aback" (boat). Jev: back_sails 0.99, unused: yards. Model: "Master: Nothing will lie aback with the wind abaft the beam, sir: to check her way we must shorten sail, or co"

### (c) lost: the model answered the question: 2

- "what distance is the new sail?" (first-command). Jev: bend_sail 0.45, a question (0.97). Model: "Master: The strange sail bears E by N, three points on the larboard bow, 4 miles off, sir. I make her one and "
- "what about vigilante" (first-command). Jev: make_of 0.35, a question (0.95). Model: "Mr Penhallow (Master): Vigilante bears NE, right ahead, 18 cables off, sir. I make her two knots, steering W b"

### Lost, none of (a) to (d): a compound order: 1

- "set 065 with all the sails she'll carry" (first-command). Jev: make_sail 0.57, unsure of the order (make_sail 0.57). Model: "Master: Aye aye, sir. Then carry all the sail she will bear."

### (c) a gain: the model only said "ask the officer who keeps that reckoning": 2

- "are we at quarters yet?" (first-command). Jev: beat_to_quarters 0.93, a question (0.95). Model: "Officer of the watch: You'd best ask that of the officer who keeps that reckoning, sir."
- "has vigilante struck" (first-command). Jev: take_possession 0.26, a question (0.92). Model: "Officer of the watch: You'd best ask that of the officer who keeps that reckoning, sir."

### The model did not help either (no loss): 6

- "signal the cutter to take posession of the deux-freres" (first-command). Jev: send_boat_away 0.42, unsure of the order (send_boat_away 0.42). Model: "Officer of the watch: Begging your pardon, sir, that is not an order I can carry out from the quarterdeck."
- "where is the cover?" (landing). Jev: handle_sail 0.21, a question (0.93). Model: "Officer of the watch: You'd best ask that of the officer who keeps that reckoning, sir."
- "where is the cover" (landing). Jev: handle_sail 0.19, a question (0.93). Model: "Master: Nothing in sight, sir."
- "go into the tops" (first-command). Jev: get_spares_up 0.43, unsure of the order (get_spares_up 0.43). Model: "Officer of the watch: Begging your pardon, sir, that is not an order I can carry out from the quarterdeck."
- "go to the crow's nest" (first-command). Jev: ask_sight 0.62, unsure of the order (ask_sight 0.62). Model: "Officer of the watch: Begging your pardon, sir, that is not an order I can carry out from the quarterdeck."
- "Put all gun hands on the starboard side" (first-command). Jev: run_out_guns 0.52, unsure of the order (run_out_guns 0.52). Model: "Officer of the watch: Begging your pardon, sir, that is not an order I can carry out from the quarterdeck."

### Game controls and typos (no loss: "I don't understand" serves): 9

- "unpause" (working-up). Jev: belay 0.42, unsure of the order (belay 0.42). Model: "Beg pardon, sir, but that is not an order I can carry out."
- "save" (working-up). Jev: belay 0.41, unsure of the order (belay 0.41). Model: "Beg pardon, sir? "Save" is not an order I can carry out."
- "x20'" (working-up). Jev: steer_course 0.22, unsure of the order (steer_course 0.22). Model: "Beg pardon, sir, I cannot make that out as an order I can carry out."
- "resumes" (hoy). Jev: make_sail 0.54, unsure of the order (make_sail 0.54). Model: "I beg your pardon, sir, but that is not an order I can carry out."
- "resme" (hoy). Jev: make_sail 0.25, unsure of the order (make_sail 0.25). Model: "I beg your pardon, sir, I did not catch that. It is no order I can carry out."
- "save" (hoy). Jev: secure_guns 0.5, unsure of the order (secure_guns 0.50). Model: "Beg pardon, sir? I don't follow."
- "x1x" (first-command). Jev: steer_course 0.11, unsure of the order (steer_course 0.11). Model: "Officer of the watch: Beg pardon, sir? I don't follow."
- "unpause" (first-command). Jev: under_way 0.5, unsure of the order (under_way 0.50). Model: "Officer of the watch: Beg pardon, sir? I don't follow."
- "x1`" (first-command). Jev: steer_course 0.1, unsure of the order (steer_course 0.10). Model: "Officer of the watch: Beg pardon, sir? I don't follow."
