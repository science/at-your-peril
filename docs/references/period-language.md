# Period Language: A Corpus of Shipboard Speech, c. 1769–1847

Working reference for writing the officers' lines in the game (`src/present/text.ts`). It
collects short verbatim excerpts from public-domain texts by men who served at sea, or who
wrote close to that service, and draws patterns from them that an engineer can apply when
writing a new line.

Compiled 2026-12-04.

This note is for what people say. For the voice that sets a scene and tells what happens in it, see `narrator-style-guide.md`.

## How to read this file

- Each excerpt is quoted verbatim from the online text linked after it. The words, spelling
  (including "Ay, ay" in one book and "Aye, aye" in another) and internal punctuation are as
  printed. Two kinds of change are made, and both are visible:
  - "..." marks narration or speech that has been cut out between two pieces of one speaker's
    words.
  - Where a quotation ends at a narrative break ("...sir," said the master), the comma is
    sometimes shown as a full stop.
- Every excerpt was checked by machine against the downloaded plain text of its source: the
  words of the quotation, ignoring punctuation and case, must appear in the source in that
  order. The one exception is Darcy Lever's book, which exists online only as an OCR scan.
  Its excerpts are marked "(OCR corrected)" where obvious scanning errors were mended, such as
  "Jarboard" printed for "larboard".
- Chapter numbers follow the Project Gutenberg edition linked. Gutenberg numbers Marryat's
  chapters straight through, so they can differ from printed editions that split a novel into
  volumes.
- "Role" says who speaks to whom. Where the speaker is a character in a novel, the role is
  what matters for the game (for example "master to captain"), not the character's name.
- Copyright: all sources are in the public domain. Nothing here comes from Patrick O'Brian.

## The sources, and how far to trust each

Novels by a serving officer:

- Frederick Marryat, *Frank Mildmay, or The Naval Officer* (1829),
  https://www.gutenberg.org/ebooks/21554. Marryat served in the Royal Navy from 1806 to 1830,
  first as a midshipman under Lord Cochrane in the frigate *Imperieuse*.
- Marryat, *The King's Own* (1830), https://www.gutenberg.org/ebooks/21550.
- Marryat, *Peter Simple* (1834), https://www.gutenberg.org/ebooks/21577.
- Marryat, *Mr Midshipman Easy* (1836), https://www.gutenberg.org/ebooks/6629.

  Marryat is the richest source of quarterdeck dialogue in the period. He wrote comedy, so the
  social scenes are exaggerated, but the seamanship scenes (a lee shore, a squall, a chase)
  are written by a man who had stood those watches. This file draws mostly on those scenes.

Memoirs by serving officers and seamen:

- Basil Hall, *Fragments of Voyages and Travels* (first series, 1831),
  https://www.gutenberg.org/ebooks/71944. Hall entered the Navy in 1802 and rose to captain.
- Hall, *The Lieutenant and Commander* (1862), https://www.gutenberg.org/ebooks/17032. A
  reprint of the later *Fragments* series (1832–33). It includes Captain Samuel Hood's own
  account of saving the *Juno* at Toulon in 1793, and an anecdote of Hood and Nelson before
  the Nile in 1798.
- James Anthony Gardner, *Recollections of James Anthony Gardner, Commander R.N.
  (1775–1814)*, written in the 1830s, first printed 1906, https://www.gutenberg.org/ebooks/72974.
- Samuel Leech, *Thirty Years from Home, or A Voice from the Main Deck* (1843),
  https://www.gutenberg.org/ebooks/63273. Leech was a boy in the British frigate *Macedonian*
  when she was taken by the USS *United States* in 1812. He wrote later, in America, so a few
  terms are American ("officer of the deck" for "officer of the watch").
- William Beatty, *Authentic Narrative of the Death of Lord Nelson* (1807),
  https://www.gutenberg.org/ebooks/15233. Beatty was surgeon of the *Victory* at Trafalgar.
  It also prints Nelson's private diary for the weeks before the battle.

Seamanship manuals and dictionaries:

- William Falconer, *An Universal Dictionary of the Marine* (1769),
  https://www.gutenberg.org/ebooks/57705. The standard sea dictionary of the whole period.
  Falconer was a merchant and naval seaman, and a purser in the Navy.
- Darcy Lever, *The Young Sea Officer's Sheet Anchor* (1808; text here from the second edition,
  1819), https://archive.org/details/youngseaofficers00leve_0. The standard seamanship manual
  for young officers.
- Richard Henry Dana Jr., *The Seaman's Friend* (1841; text of the 1847 fifth edition),
  https://www.gutenberg.org/ebooks/40958. American merchant service, a little after the
  period, but its words of command and its dictionary are close to the Navy's. Flagged
  "(merchant, 1841)" where used.
- Dana, *Two Years Before the Mast* (1840), https://www.gutenberg.org/ebooks/2055. American
  merchant service, 1834–36. Flagged "(merchant, 1840)".

Official and written register:

- Vice-Admiral Cuthbert Collingwood's Trafalgar dispatch, printed in the *London Gazette*,
  issue 15858, 6 November 1805. Transcribed at
  https://www.naval-history.net/WW0LG-Trafalgar.htm (the original page image is at
  https://www.thegazette.co.uk/London/issue/15858/page/1366).
- The Admiralty order and minutes of the court martial on Vice-Admiral Sir Robert Calder
  (December 1805), as printed in Peter Burke, *Celebrated Naval and Military Trials* (1866),
  https://www.gutenberg.org/ebooks/76472.

Sources looked for and not used: William Robinson's *Nautical Economy* ("Jack Nastyface",
1836), and the Naval Chronicle and Nicolas's edition of Nelson's dispatches, which are on
archive.org and HathiTrust only as page scans with poor OCR. They are good next sources if
this file is extended.

---

## 1. Hails and look-out calls

The look-out at the masthead or on the gangway calls what he sees. The officer of the watch
answers with a question, and the look-out answers that.

- "Sail ho!" ... "Where away?" ... "What does she look like?" ... "She looks small; I cannot tell, sir."
  Role: masthead look-out and officer of the deck (Leech's American term for the officer of the
  watch). Leech, *Thirty Years from Home* (1843), ch. V. https://www.gutenberg.org/ebooks/63273

- "Mast-head, there! what does she look like?" ... "She looks like a small sail-boat, sir."
  Role: officer of the watch hails the masthead; look-out replies. Leech (1843), ch. V.
  https://www.gutenberg.org/ebooks/63273

- "Mast-head there!" ... "Sir!" ... "Where away is the sail?"
  Role: captain hails the masthead; the look-out's one-word answer is "Sir!". Leech (1843),
  ch. VI. https://www.gutenberg.org/ebooks/63273

- "A square-rigged vessel, sir."
  Role: look-out to captain. Leech (1843), ch. VI. https://www.gutenberg.org/ebooks/63273

- "A large ship, sir, standing toward us!"
  Role: look-out to captain. Leech (1843), ch. VI. https://www.gutenberg.org/ebooks/63273

- "A large frigate, bearing down upon us, sir!"
  Role: look-out to captain. Leech (1843), ch. VI. https://www.gutenberg.org/ebooks/63273

- "Keep silence, fore and aft!"
  Role: captain to the whole ship, before clearing for action. Leech (1843), ch. VI.
  https://www.gutenberg.org/ebooks/63273

- "A sail, sir—a sail!" ... "Whereabouts?" ... "Three or four points on the lee-bow, sir."
  Role: look-out to officer of the morning watch, and his reply. Hall, *Fragments of Voyages
  and Travels* (1831), ch. IX. https://www.gutenberg.org/ebooks/71944

- "A strange sail, broad on the lee bow!"
  Role: the man at the main royal masthead, to the deck. Hall, *The Lieutenant and Commander*
  (1862), ch. XI. https://www.gutenberg.org/ebooks/17032

- "Mast-head, there! let me know when the strange sail is right ahead!"
  Role: captain to the masthead. Hall (1862), ch. XI. https://www.gutenberg.org/ebooks/17032

- "A strange sail on the weather-bow!"
  Role: masthead to the deck. Marryat, *The King's Own* (1830), ch. 30.
  https://www.gutenberg.org/ebooks/21550

- "A rock on the lee-bow!"
  Role: masthead to the deck. Marryat, *The King's Own* (1830), ch. 49.
  https://www.gutenberg.org/ebooks/21550

- "Land on the lee beam!"
  Role: look-out man on the gangway, to the deck. Marryat, *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Land ho!"
  Role: one of the men, to the deck. Marryat, *The King's Own* (1830), ch. 52.
  https://www.gutenberg.org/ebooks/21550

- "Land on the weather-bow!"
  Role: boatswain reporting to the captain. Marryat, *The King's Own* (1830), ch. 52.
  https://www.gutenberg.org/ebooks/21550

- "Breakers ahead! Hard a-starboard!"
  Role: look-out, in fog off Halifax, an instant before the ship struck. Hall, *Fragments*
  (1831), ch. X. https://www.gutenberg.org/ebooks/71944

- "Sail ho!" ... "Where away?" ... "Weather beam, sir!"
  Role: seaman aloft, a shipmate's question, and the answer (merchant, 1840). Dana, *Two Years
  Before the Mast* (1840), ch. XXVII. https://www.gutenberg.org/ebooks/2055

- "Where away, cook?" ... "On the larboard bow."
  Role: seaman and cook, sighting an iceberg (merchant, 1840). Dana (1840), ch. XXXI.
  https://www.gutenberg.org/ebooks/2055

- "Another island!"--"Ice ahead!"--"Ice on the lee bow!"--"Hard up the helm!"--"Keep her off a little!"--"Stead-y!"
  Role: the look-out's calls and the helm orders that follow them, among ice (merchant, 1840).
  Dana (1840), ch. XXXI. https://www.gutenberg.org/ebooks/2055

- "Another sail, large on the weather bow!"
  Role: look-out (merchant, 1840). Dana (1840), ch. XXXII. https://www.gutenberg.org/ebooks/2055

- "Ship ahoy! what ship's that?" ... "His Majesty's ship Aurora."
  Role: a strange frigate hails at night; the captain answers from the hammock netting.
  Marryat, *Mr Midshipman Easy* (1836), ch. XXIX. https://www.gutenberg.org/ebooks/6629

- "SAIL HO! The cry used when a sail is first discovered at sea."
  Role: dictionary entry (merchant, 1841). Dana, *The Seaman's Friend* (1841), dictionary.
  https://www.gutenberg.org/ebooks/40958

Patterns:

- A sighting is the thing, then where it is relative to the ship: "A rock on the lee-bow!",
  "Land on the lee beam!". No verb, no "sir" from aloft on the first call.
- Positions are relative and coarse: "right ahead", "on the lee bow", "broad on the lee bow",
  "on the weather beam", "three or four points on the lee-bow". "Weather" and "lee" are used
  at least as often as "starboard" and "larboard", because they say which way the danger lies
  relative to the wind.
- The officer's replies are short questions: "Where away?", "Whereabouts?", "What does she
  look like?". The answer to a question from the deck does take "sir".
- "Standing toward us", "bearing down upon us", "hauled her wind", "standing in": the period
  describes another ship by what she is doing with the wind, not by her speed or heading.

---

## 2. Reports to the captain or the officer of the watch

- "The wind has headed us, sir."
  Role: quarter-master at the wheel to captain, coolly, when the sails shiver. Marryat, *Peter
  Simple* (1834), ch. 15. https://www.gutenberg.org/ebooks/21577

- "How's her head now?" ... "N.N.E., as she was before she broke off, sir?"
  Role: captain, and the master or quarter-master at the binnacle. *Peter Simple* (1834),
  ch. 15. https://www.gutenberg.org/ebooks/21577

- "She has come up again."
  Role: master at the binnacle to captain, when the wind frees. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "How's her head, quarter-master?" ... "S.W. by S. Southerly, sir." ... "Very well; let her go through the water."
  Role: captain and quarter-master; the captain's acknowledgement. *Peter Simple* (1834),
  ch. 15. https://www.gutenberg.org/ebooks/21577

- "How's her head now, quarter-master?" ... "South south-east, sir."
  Role: captain and quarter-master. Marryat, *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Is the wind steady?" ... "No, sir, she's up and off three points."
  Role: captain and quarter-master; "up and off" means the ship's head swings to windward and
  away as the wind shifts. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Up with the helm, quarter-master." ... "Up it is--she's off to south-by-west."
  Role: captain's order, and the helmsman's repeat and report. *Mr Midshipman Easy* (1836),
  ch. XXV. https://www.gutenberg.org/ebooks/6629

- "They have a fresh breeze just now." ... "Yes, sir, and it's coming down fast."
  Role: captain to first lieutenant, and his reply, watching the wind come down on the water.
  *Mr Midshipman Easy* (1836), ch. XXV. https://www.gutenberg.org/ebooks/6629

- "All deeply laden, sir."
  Role: the chaplain (a former sea officer) to captain, of the chase. *Mr Midshipman Easy*
  (1836), ch. XXV. https://www.gutenberg.org/ebooks/6629

- "They are going about, sir."
  Role: second lieutenant to captain, of the chase. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "We must have another hand to the wheel, sir, if you please."
  Role: quarter-master to captain. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "I have not seen them this quarter of an hour, sir."
  Role: signal-man to captain, of the chase lost in rain. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "She has hauled her wind, sir."
  Role: second lieutenant, hailing from the topmast cross-trees. *Mr Midshipman Easy* (1836),
  ch. XXIX. https://www.gutenberg.org/ebooks/6629

- "She's hoisted her colours, sir ... but they do not show out clear, and it's impossible to distinguish them; but there's a gun."
  Role: a lieutenant commanding, reporting a stranger. *Mr Midshipman Easy* (1836), ch. XVI.
  https://www.gutenberg.org/ebooks/6629

- "One, two, three, four. It's the admiral, sir, and the squadron hove-to for the night. One's a line-of-battle ship, I'll swear."
  Role: quarter-master to the midshipman of the watch, at night. *Peter Simple* (1834),
  ch. 30. https://www.gutenberg.org/ebooks/21577

- "Yes, a large ship standing in under royals--she must be a Frenchman."
  Role: quarter-master to a midshipman in a boat. *Peter Simple* (1834), ch. 44.
  https://www.gutenberg.org/ebooks/21577

- "The captain of the maintop reports the breast backstay much chafed in the serving. Go up and examine it."
  Role: first lieutenant passing on a report and giving an order. *Peter Simple* (1834),
  ch. 16. https://www.gutenberg.org/ebooks/21577

- "Indeed ... we are nearer than you thought." ... "Something, sir, perhaps; but recollect how many hours you have kept away after this vessel."
  Role: captain to master on sighting land, and the master's reply. Marryat, *The King's Own*
  (1830), ch. 52. https://www.gutenberg.org/ebooks/21550

- "Nothing can save her, now, sir."
  Role: master to captain, of the enemy ship embayed. *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "She has struck, sir, and is over on her broadside."
  Role: quarter-master to captain, of the enemy ashore. *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "She's off again, sir."
  Role: master to captain, after the ship touched a sunken rock and slid off. *The King's Own*
  (1830), ch. 53. https://www.gutenberg.org/ebooks/21550

- "I can see it off the fore-yard."
  Role: master, gone aloft on the report of a rock. *The King's Own* (1830), ch. 49.
  https://www.gutenberg.org/ebooks/21550

- "Heave the log again, and see what she goes now!" ... "How much?" ... "Eleven knots and a-half, sir."
  Role: officer of the watch, and the midshipman of the watch reporting the log. Hall, *The
  Lieutenant and Commander* (1862), ch. XIV. https://www.gutenberg.org/ebooks/17032

- "Heave the log now!" ... "Ten knots!"
  Role: the same, later, as the ship is over-pressed. Hall (1862), ch. XIV.
  https://www.gutenberg.org/ebooks/17032

- "Youngster, run down and tell the captain there is a stranger on the lee-bow—and say that we are making all sail. She looks very roguish."
  Role: officer of the watch, sending a midshipman to report to the captain below. Hall,
  *Fragments* (1831), ch. IX. https://www.gutenberg.org/ebooks/71944

- "Get up, sir, we are all lost."
  Role: the master, who had dreamed the ship was ashore, waking the captain. Gardner,
  *Recollections* (written 1830s), section on HMS *Blonde*. https://www.gutenberg.org/ebooks/72974

Patterns:

- A report is short and leads with the fact: "The wind has headed us, sir.", "She has
  hauled her wind, sir.", "She's off again, sir." Then a reason or detail if there is one.
- "Sir" goes after the first clause, not at the start: "No, sir, she's up and off three
  points"; "Something, sir, perhaps".
- The ship is "she" and so is the chase. "How's her head?" is the question for the ship's
  heading, and the answer is a compass point read off the binnacle: "South south-east, sir",
  "S.W. by S. Southerly, sir". The word "heading" does not appear in these reports.
- Speed is "what she goes", answered in knots and fractions: "Eleven knots and a-half, sir".
- The captain acknowledges with "Very well", often followed by an order: "Very well; let her
  go through the water."
- An officer below is reached through a messenger: "run down and tell the captain...". A
  report from the tops can come through an officer: "The captain of the maintop reports...".

---

## 3. Officers advising, suggesting or warning the captain

This is the category the game needs most. The rule in every example below is that the officer
states the fact, gives his opinion as an opinion ("I fear", "I think", "I believe", "I am
afraid"), and then puts the action as a question for the captain to decide. When the captain
refuses, the officer may press once with stronger formulas ("I must be permitted to doubt
that, sir"), and then accepts the decision.

- "Top-men aloft there;--stand by to clew up the royals and, Captain Wilson, shall we take them in?--I'm afraid of that pole--it bends now like a coach-whip."
  Role: first lieutenant to captain in a rising squall. He orders the men to stand by, and
  asks the captain whether to take in the sail. Marryat, *Mr Midshipman Easy* (1836),
  ch. XXV. https://www.gutenberg.org/ebooks/6629

- "In royals--lower away."
  Role: the captain's reply, as an order. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "I fear, sir, we cannot carry the mainsail much longer."
  Role: first lieutenant to captain. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "No ... I was thinking so."
  Role: the chaplain, a former lieutenant, agreeing. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Captain Wilson, if you please, we are very close in ... don't you think we had better go about?"
  Role: master to captain, near a lee shore in thick weather. *Mr Midshipman Easy* (1836),
  ch. XXV. https://www.gutenberg.org/ebooks/6629

- "Yes, Mr Jones. Hands about ship--and, yes, by heavens we must!--up mainsail."
  Role: the captain's reply to the master. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "We're very near the land, Captain Wilson; thick as it is, I think I can make out the loom of it--shall we wear round, sir?"
  Role: master to captain. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Yes, hands wear ship--put the helm up."
  Role: the captain's reply. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "I had no idea we were so near."
  Role: captain, afterwards, seeing the breakers two cables off. *Mr Midshipman Easy* (1836),
  ch. XXV. https://www.gutenberg.org/ebooks/6629

- "Mr Falcon ... we must put the mainsail on her." ... "She never can bear it, sir." ... "She _must_ bear it."
  Role: captain to first lieutenant on a lee shore; the lieutenant's objection; the captain's
  answer. Marryat, *Peter Simple* (1834), ch. 15. https://www.gutenberg.org/ebooks/21577

- "If any thing starts, we are lost, sir."
  Role: first lieutenant to captain, as the ship staggers under the mainsail. *Peter Simple*
  (1834), ch. 15. https://www.gutenberg.org/ebooks/21577

- "I am perfectly aware of it ... but, as I said before, and you must now be aware, it is our only chance."
  Role: captain's reply. *Peter Simple* (1834), ch. 15. https://www.gutenberg.org/ebooks/21577

- "I am every bit of your opinion, Captain Kearney ... and I think it would be a very pretty bit of practice to the ship's company to take her out from under that footy battery."
  Role: first lieutenant to captain, who had asked "What think you, Mr O'Brien?". *Peter
  Simple* (1834), ch. 33. https://www.gutenberg.org/ebooks/21577

- "Shall we fire when we are ready, sir?"
  Role: first lieutenant to a captain who is failing to give orders in action. *Peter Simple*
  (1834), ch. 55. https://www.gutenberg.org/ebooks/21577

- "I think, sir ... that it is an injustice to this fine ship's company, to hint at their requiring Dutch courage." ... "And I most respectfully beg leave to observe, that the men have not had their afternoon's allowance; and, after the fatigues they have undergone, really require it."
  Role: first lieutenant to captain, disagreeing. *Peter Simple* (1834), ch. 55.
  https://www.gutenberg.org/ebooks/21577

- "Sir ... there are two frigates within a cable's length of us; and would it not be better to send for assistance, without shedding blood?"
  Role: first lieutenant to captain, in a mutiny. *Peter Simple* (1834), ch. 56.
  https://www.gutenberg.org/ebooks/21577

- "Will you allow me to go down first, and bring them to a sense of their duty?"
  Role: the same lieutenant, asking leave. *Peter Simple* (1834), ch. 56.
  https://www.gutenberg.org/ebooks/21577

- "Granted, sir; but that report, according to the custom of the service, should come through the first lieutenant."
  Role: first lieutenant to captain, objecting to being bypassed. *Peter Simple* (1834),
  ch. 57. https://www.gutenberg.org/ebooks/21577

- "If there is anything in my conduct which has proved to you that I am incapable, or not trustworthy, I would feel obliged to you, sir, if you would, in the first place, point it out"
  Role: first lieutenant to an overbearing captain. *Peter Simple* (1834), ch. 57.
  https://www.gutenberg.org/ebooks/21577

- "Captain M---, I have had the honour to serve under your command some time, and I trust you will allow that I have never shown any want of zeal in the discharge of my duty?"
  Role: master to captain, opening a remonstrance on behalf of the officers. Marryat, *The
  King's Own* (1830), ch. 52. https://www.gutenberg.org/ebooks/21550

- "Then, sir, you will not be affronted at, or ascribe to unworthy motives, a remark which I wish to make."
  Role: the same. *The King's Own* (1830), ch. 52. https://www.gutenberg.org/ebooks/21550

- "Then, sir, with all due submission to you, I do think, and it is the opinion of the other officers as well, that our present employment, under existing circumstances, is tempting, if not insulting, the Almighty."
  Role: the same. *The King's Own* (1830), ch. 52. https://www.gutenberg.org/ebooks/21550

- "Shall we haul our wind, sir? we are on a dead lee-shore." ... "No, Mr Pearce, not until the fate of that vessel is decided."
  Role: master to captain, and the captain's refusal. *The King's Own* (1830), ch. 52.
  https://www.gutenberg.org/ebooks/21550

- "I am afraid, sir, if we continue to stand on, that we shall lose the frigate."
  Role: master to captain, "respectfully touching his hat". *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "I must be permitted to doubt that, sir; the value of the enemy's ship is certainly greater; but there are other considerations."
  Role: master to captain, pressing the point. *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "I must take the liberty of observing, that, on your account alone, England will be no gainer by the loss of both vessels and crews."
  Role: the same. *The King's Own* (1830), ch. 53. https://www.gutenberg.org/ebooks/21550

- "You should have thought of that before, sir ... Nothing can save them, and I am afraid that nothing but a slant of wind or a miracle can help ourselves."
  Role: master to captain, "with a grave smile". *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "Look out for a soft place for her, Mr Pearce, if you can." ... "I see but one spot where there is the least chance of her being thrown up, sir. Starboard a little--steady!--so."
  Role: captain to master as the ship sinks, and the master's reply and his orders to the
  helm. *The King's Own* (1830), ch. 53. https://www.gutenberg.org/ebooks/21550

- "Had we hauled off sooner, and not have examined it, I should have had no hesitation in asserting, most confidently, that we had seen a rock."
  Role: first lieutenant to captain, after the "rock" proved a whale. *The King's Own* (1830),
  ch. 49. https://www.gutenberg.org/ebooks/21550

- "I believe, sir, we shall be able to fetch out if we can get her under sail."
  Role: a lieutenant to his captain (Samuel Hood, in Hood's own account), when the *Juno* was
  trapped in Toulon in 1793. Hall, *The Lieutenant and Commander* (1862), ch. XXII.
  https://www.gutenberg.org/ebooks/17032

- "What think you ... of engaging the enemy to-night?" ... "I don't know the soundings ... but, with your permission, I will lead in and try."
  Role: Nelson to Captain Hood before the Nile (1798), and Hood's answer. Hall (1862),
  ch. XXII. https://www.gutenberg.org/ebooks/17032

- "I cannot say, sir; but if you will allow me the honour of leading into action, I will keep the lead going." ... "You have my permission, and I wish you good luck."
  Role: the same exchange as remembered by Hood's first lieutenant, and Nelson's reply. Hall
  (1862), ch. XXII. https://www.gutenberg.org/ebooks/17032

- "I beg your pardon, sir, but really I cannot, consistently with my sense of duty, adopt the course you propose."
  Role: a lieutenant refusing a captain's suggestion on a point of discipline. Hall (1862),
  ch. XV. https://www.gutenberg.org/ebooks/17032

- "I suppose, my Lord, Admiral COLLINGWOOD will now take upon himself the direction of affairs." ... "Shall _we_ make the signal, Sir?"
  Role: Captain Hardy to the dying Nelson at Trafalgar. Beatty, *Authentic Narrative* (1807).
  https://www.gutenberg.org/ebooks/15233

- "I beg your lordship's pardon, but I think a few muskets in the boat would be of service."
  Role: midshipman to his captain (a peer, addressed "my lord"). Marryat, *Frank Mildmay*
  (1829), ch. 23. https://www.gutenberg.org/ebooks/21554

- "I don't know any objection to the British fleet following the enemy, if the admiral had thought proper to do so."
  Role: Rear-Admiral Stirling, a witness at Calder's court martial (1805), answering the
  court. Burke, *Celebrated Naval and Military Trials* (1866), "The Court-Martial on
  Vice-Admiral Calder". https://www.gutenberg.org/ebooks/76472

- "When they crossed our stern could the enemy have fetched Ferrol?" ... "I do not think they could, as we had the wind."
  Role: Calder cross-examining, and the witness's answer. Burke (1866), Calder court martial.
  https://www.gutenberg.org/ebooks/76472

A note on silence, from the same sources. At Trafalgar, Captain Blackwood thought the
*Victory* should shorten sail and asked Captain Hardy to say so to Nelson; Beatty records that
"this however Captain HARDY declined doing, as he conceived His LORDSHIP'S ardour to get into
battle would on no account suffer such a measure." And in *Peter Simple*, ch. 15, "The first
lieutenant looked at the captain as if to say, 'This will not do.'" An officer may judge that
a remark is not wanted. A game officer who stays quiet after one refusal is in period.

Patterns:

- The order of a warning is: the fact, then "sir", then an opinion hedged with "I fear",
  "I'm afraid", "I think", "I believe", then a question. "We're very near the land, Captain
  Wilson; thick as it is, I think I can make out the loom of it--shall we wear round, sir?"
  is the model line.
- A proposal about the ship's movement is "Shall we...?", not "Shall I...?": "shall we wear
  round, sir?", "Shall we haul our wind, sir?", "shall we take them in?", "Shall we make the
  signal, Sir?". The ship acts as one; the captain decides. "Shall I...?" and "Will you allow
  me to...?" are for something the officer does himself (go below, lead in, take a boat).
- The stronger forms are "don't you think we had better...?", "would it not be better
  to...?", and, for real disagreement, "I must take the liberty of observing", "I must be
  permitted to doubt that, sir", "with all due submission". "I beg your pardon, sir, but"
  opens a refusal.
- Forms of address: "sir" from all officers; "Captain Wilson" by name for the master or first
  lieutenant when he needs attention; "my lord" or "your lordship" to a peer. The captain
  addresses officers as "Mr Jones", "Mr Falcon", and a close friend by surname, "Falcon".
- The captain's answers: a bare order ("In royals--lower away."), "Yes" plus the order, or a
  refusal with a reason ("No, Mr Pearce, not until the fate of that vessel is decided.").

---

## 4. The captain's orders, and the replies

- "Up, there, Mr Wilson ... and see how far the land trends forward, and whether you can distinguish the point."
  Role: captain to second lieutenant. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Keep her full, and let her go through the water; do you hear, quarter-master?" ... "Ay, ay, sir."
  Role: captain to the quarter-master conning the wheel, and his reply. *Peter Simple* (1834),
  ch. 15. https://www.gutenberg.org/ebooks/21577

- "Thus, and no nearer, my man. Ease her with a spoke or two when she sends; but be careful, or she'll take the wheel out of your hands."
  Role: captain to quarter-master. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "if the wind does not baffle us, we shall weather."
  Role: captain, thinking aloud at the binnacle. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Up with the helm; what are you about, quarter-master?"
  Role: captain to quarter-master, when the sails shiver. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "We must wear her round, Mr Falcon. Hands, wear ship--ready, oh, ready."
  Role: captain to first lieutenant and to all hands. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Hold fast there a minute."
  Role: captain, halting the manoeuvre when the wind frees. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Pipe belay."
  Role: captain to boatswain: cancel. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Jump down, then, and see it double-bitted and stoppered at thirty fathoms. See it well done--our lives may depend upon it."
  Role: captain to first lieutenant. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Luff now, all you can, quarter-master."
  Role: captain to quarter-master. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Quarter-master, keep her full again for stays. Mind you ease the helm down when I tell you."
  Role: captain to quarter-master before club-hauling. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "Cut away the cable!"
  Role: captain. *Peter Simple* (1834), ch. 15. https://www.gutenberg.org/ebooks/21577

- "Starboard the helm, Mr Phillott; keep away four points, and then we will think of it to-night."
  Role: captain to the master. *Peter Simple* (1834), ch. 33.
  https://www.gutenberg.org/ebooks/21577

- "Silence, gentlemen, if you please. Mr Simple, wear round the ship."
  Role: captain to officers, then to first lieutenant. *Peter Simple* (1834), ch. 55.
  https://www.gutenberg.org/ebooks/21577

- "Hands reef topsails in stays, Mr Pottyfar." ... "Aye, aye, sir--'bout ship."
  Role: captain to first lieutenant, and his reply. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Very well, my lads, very well indeed."
  Role: captain to the men, after a smart evolution. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "We must take the top-gallant sails off her ... Try them a little longer."
  Role: captain, deciding and then holding on. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "We shall have it, I expect."
  Role: captain, of the weather. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Man the braces. We shall be taken aback, directly, depend upon it."
  Role: captain. *Mr Midshipman Easy* (1836), ch. XXV. https://www.gutenberg.org/ebooks/6629

- "We must give it up ... Shape our course for Cape Sicie, Mr Jones."
  Role: captain to master, abandoning the chase. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Mr Jones, take charge of the ship."
  Role: captain to master, leaving the deck for the fire below. *Mr Midshipman Easy* (1836),
  ch. XXV. https://www.gutenberg.org/ebooks/6629

- "Man the larboard guns and about ship!"
  Role: captain. *Mr Midshipman Easy* (1836), ch. XXIX. https://www.gutenberg.org/ebooks/6629

- "Another pull of the fore-staysail, Mr Hardsett." ... "Ay, ay, sir; clap on him, my lads."
  Role: captain to boatswain, and his reply passed to the men. *The King's Own* (1830),
  ch. 52. https://www.gutenberg.org/ebooks/21550

- "Mind your conn, sir; keep your eyes on the weather-leech of the sail, and not upon that ship."
  Role: captain to quarter-master at the conn (steering). *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "Wear ship, Mr Hardy ... we have but just room."
  Role: captain to first lieutenant. *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "It's God's mercy, Mr Pearce! Bring her to the wind as soon as you can."
  Role: captain to master. *The King's Own* (1830), ch. 53. https://www.gutenberg.org/ebooks/21550

- "We shall weather her now;--'bout ship, Mr Pearce."
  Role: captain to master, in chase. *The King's Own* (1830), ch. 16.
  https://www.gutenberg.org/ebooks/21550

- "Up with the helm!" ... "Set the top-gallant and royal studding-sails—rig out the fore-top-mast studding-sail boom!"
  Role: officer of the watch, on sighting a sail at dawn. Hall, *Fragments* (1831), ch. IX.
  https://www.gutenberg.org/ebooks/71944

- "Put the helm up!" ... "Hands, make sail! Let go the bow-lines! Round in the weather braces!"
  Role: captain, on a sail sighted to leeward during divine service. Hall, *The Lieutenant and
  Commander* (1862), ch. XI. https://www.gutenberg.org/ebooks/17032

- "Put the ship about, sir, immediately."
  Role: captain to lieutenant. Gardner, *Recollections* (1830s), HMS *Blonde*.
  https://www.gutenberg.org/ebooks/72974

- "Call me at six, and don't come bothering me about blowing and raining and all that damned nonsense."
  Role: a first lieutenant's spoken night order (remembered as eccentric). Gardner,
  *Recollections* (1830s). https://www.gutenberg.org/ebooks/72974

- "Mr. Hall is the only gentleman who attends to his duty on the poop."
  Role: a first lieutenant's written night order, the whole of it. Hall, *Fragments* (1831),
  ch. III. https://www.gutenberg.org/ebooks/71944

- "No ... acknowledge it." ... "Mind you keep it so."
  Role: Nelson at Copenhagen (1801), told the commander-in-chief's signal to leave off action
  was flying, and then that his own signal for close action was still hoisted. Robert Southey,
  *The Life of Nelson* (1813), ch. VII. https://www.gutenberg.org/ebooks/947

- "Mr. Brown, get up the topmast studding-sail! What she can't carry she may drag!"
  Role: master to mate (merchant, 1840). Dana, *Two Years Before the Mast* (1840), ch. XXXIII.
  https://www.gutenberg.org/ebooks/2055

Patterns:

- Orders are imperatives, often in a string, with the officer's name at the end: "Wear ship,
  Mr Hardy"; "Shape our course for Cape Sicie, Mr Jones."
- The reply to an order is "Ay, ay, sir" (or "Aye, aye, sir"), sometimes followed by the
  order passed on: "Aye, aye, sir--'bout ship."; "Ay, ay, sir; clap on him, my lads."
- Captains think aloud in "we shall" and "we must": "we shall weather", "We shall have it, I
  expect", "We must wear her round", "We must give it up". "Shall" with "we" and "I" for the
  plain future is the period habit; "will" there sounds later.
- "Depend upon it" is the period's "I'm sure".

---

## 5. Words of command: steering, tacking, wearing, sail, the lead

Steering. Note that helm orders name the side the tiller goes, so "starboard" turns the
ship's head to larboard. "Port" was already the helm order instead of "larboard", to avoid
confusion with "starboard", long before the Navy adopted "port" for the side in 1844.

- "the phrases used by the pilot, or officer, who superintends the steerage, are _port_, _starboard_, and _steddy_."
  Role: dictionary, on steering with a fair wind. Falconer, *Universal Dictionary of the
  Marine* (1769), STEERING. https://www.gutenberg.org/ebooks/57705

- "If, on the contrary, the wind is _foul_ or _scant_, the phrases are _luff_, _thus_, and _no nearer_"
  Role: dictionary, on steering close-hauled. Falconer (1769), STEERING.
  https://www.gutenberg.org/ebooks/57705

- "PORT _the helm_! the order to put the helm over to the larboard-side of the vessel."
  Role: dictionary. Falconer (1769), PORT. https://www.gutenberg.org/ebooks/57705

- "THUS! the order by which the pilot directs the helmsman to keep the ship in her present situation when sailing with a _scant_ wind"
  Role: dictionary. Falconer (1769), THUS. https://www.gutenberg.org/ebooks/57705

- "NO NEARER! (_arrive!_) the command given by the pilot, or quarter-master, to the helmsman, to steer the ship no higher to the direction of the wind than the sails will operate"
  Role: dictionary. Falconer (1769), NO NEARER. https://www.gutenberg.org/ebooks/57705

- "Port - To the left side. This term is used to the Helm's-man to put the Helm to the left, instead of the word 'larboard,'—to make a distinction from the affinity of sound in the word starboard." (OCR corrected)
  Role: dictionary. Lever, *Young Sea Officer's Sheet Anchor* (2nd ed., 1819), Dictionary of
  Sea Terms. https://archive.org/details/youngseaofficers00leve_0

- "PORT. Used instead of _larboard_. _To port the helm_, is to put it to the larboard."
  Role: dictionary (merchant, 1841). Dana, *The Seaman's Friend* (1841), dictionary.
  https://www.gutenberg.org/ebooks/40958

- "STEADY! An order to keep the helm as it is."
  Role: dictionary (merchant, 1841). Dana (1841), dictionary.
  https://www.gutenberg.org/ebooks/40958

- "_Full-and-by!_ The order given to the man at the helm to keep the sails full and at the same time close to the wind."
  Role: dictionary (merchant, 1841). Dana (1841), FULL-AND-BY.
  https://www.gutenberg.org/ebooks/40958

- "Starboard, Swinburne." ... "Starboard it is, sir." ... "Steady; so--that's right for the stern of the leeward vessel."
  Role: commander to quarter-master, the repeat, and the next order. *Peter Simple* (1834),
  ch. 46. https://www.gutenberg.org/ebooks/21577

- "Port it is, sir."
  Role: quarter-master's repeat of a helm order. *Peter Simple* (1834), ch. 46.
  https://www.gutenberg.org/ebooks/21577

- "Steady--steady: I see the first boat, she is close under our bows. Steady--port--port--port a little--port."
  Role: officer conning a schooner onto an enemy boat. *Peter Simple* (1834), ch. 50.
  https://www.gutenberg.org/ebooks/21577

- "Starboard the helm, quarter-master."
  Role: commander. *Peter Simple* (1834), ch. 43. https://www.gutenberg.org/ebooks/21577

- "You Hoskins, you're half a point off the wind. Luff you may."
  Role: old quarter-master to the helmsman. *Peter Simple* (1834), ch. 52.
  https://www.gutenberg.org/ebooks/21577

- "Luff you may, quarter-master; luff, I tell you. A small pull of that weather maintop-gallant brace--that will do."
  Role: master to quarter-master, in chase. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Starboard a little--that'll do. Steady--port it is--port-Steer small, for your life, Easy."
  Role: officer conning a boat through rocks. *Mr Midshipman Easy* (1836), ch. XVIII.
  https://www.gutenberg.org/ebooks/6629

- "Hard a-port now!"
  Role: master, laying a ship alongside an enemy. *The King's Own* (1830), ch. 16.
  https://www.gutenberg.org/ebooks/21550

- "Port your helm, my good fellow, port hard."
  Role: an American ship's captain to a boat's helmsman. *Frank Mildmay* (1829), ch. 19.
  https://www.gutenberg.org/ebooks/21554

Tacking:

- "_Helm's a-lee!_ ... _Up tacks and sheets!_ ... _Haul main-sail, haul!_ ... _Haul of all!_ or, _Let go, and haul!_"
  Role: the calls of the "pilot, or commanding-officer" in tacking, in order. Falconer (1769),
  TACKING. https://www.gutenberg.org/ebooks/57705

- "'THE HELM'S A-LEE, FORE SHEET, FORE TOP-BOWLINE, JIB AND STAYSAIL SHEETS LET GO!'" ... "OFF TACKS AND SHEETS!" ... "MAINSAIL HAUL!" ... "LET GO AND HAUL!" (OCR corrected)
  Role: the words of command in the old system of tacking, in order. Lever (1819), Tacking.
  https://archive.org/details/youngseaofficers00leve_0

- "About - A Ship is said to be going about, when in the Act of Tacking; the Order for which is 'ready about there!'" (OCR corrected)
  Role: dictionary. Lever (1819), Dictionary of Sea Terms.
  https://archive.org/details/youngseaofficers00leve_0

- "Keep her a good full, so that she may have plenty of headway. _Ready, About!_ Send all hands to their stations."
  Role: manual (merchant, 1841). Dana, *The Seaman's Friend* (1841), ch. XI.
  https://www.gutenberg.org/ebooks/40958

- "Ease the helm down gradually; _Helm's a-lee!_ and let go the jib sheet and fore sheets."
  Role: manual (merchant, 1841). Dana (1841), ch. XI. https://www.gutenberg.org/ebooks/40958

- "If she falls off too rapidly while swinging your head yards, so as to bring the wind abeam or abaft, _'Vast bracing!_"
  Role: manual (merchant, 1841). Dana (1841), ch. XI. https://www.gutenberg.org/ebooks/40958

- "Helm's a lee'!" ... "Raise tacks and sheets!" ... "Main topsail haul!" ... "Let go and haul!"
  Role: master's calls, echoed forward by the mate (merchant, 1840). Dana, *Two Years Before
  the Mast* (1840), ch. XXIII. https://www.gutenberg.org/ebooks/2055

- "Away to your stations for tacking ship. Hands by the best bower anchor."
  Role: captain, before club-hauling. *Peter Simple* (1834), ch. 15.
  https://www.gutenberg.org/ebooks/21577

- "All hands, 'bout ship!"
  Role: captain. *The King's Own* (1830), ch. 19. https://www.gutenberg.org/ebooks/21550

- "IRONS. A ship is said to be _in irons_, when, in working, she will not cast one way or the other."
  Role: dictionary (merchant, 1841). Dana (1841). https://www.gutenberg.org/ebooks/40958

- "MISS-STAYS. To fail of going about from one tack to another."
  Role: dictionary (merchant, 1841). Dana (1841). https://www.gutenberg.org/ebooks/40958

Wearing, and sail:

- "WEARING.--Haul up the mainsail and spanker, put the helm up, and, as she goes off, brace in the after yards."
  Role: manual (merchant, 1841). Dana (1841), ch. XI. https://www.gutenberg.org/ebooks/40958

- "The wind is said to veer and haul when it alters its direction, and becomes more or less _fair_. Thus it is said to veer aft and to haul forward."
  Role: dictionary. Falconer (1769), VEER. https://www.gutenberg.org/ebooks/57705

- "All hands make sail!"
  Role: the call at the hatchways. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Hands by the royal halyards, there." ... "Top-gallant sheet and halyards."
  Role: captain's orders as the breeze increases. *Mr Midshipman Easy* (1836), ch. XXV.
  https://www.gutenberg.org/ebooks/6629

- "Secure the guns--be smart, my lads, you work for your lives. We must put the mainsail on her, Mr Pearce, and draw off if we can."
  Role: captain to men and master. *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "Hands by the clue-garnets and buntlines-- man the mainsheet--let go those leech-lines, youngster--haul aboard."
  Role: master's orders setting the mainsail. *The King's Own* (1830), ch. 53.
  https://www.gutenberg.org/ebooks/21550

- "Another reef out of that fore-topsail, and give it to her!"
  Role: master (merchant, 1840). Dana (1840), ch. XXXIII. https://www.gutenberg.org/ebooks/2055

The lead:

- "By the _mark five_!" ... "By the _deep six_!" ... "And a quarter," or, "And a half, five!" ... "Quarter less six!"
  Role: the leadsman's calls for 5, 6, 5¼ or 5½, and 5¾ fathoms (merchant, 1841). Dana,
  *The Seaman's Friend* (1841), ch. XIV, Sounding. https://www.gutenberg.org/ebooks/40958

- "Soundings in seventy four fathoms; grey sand and shells."
  Role: an officer passing on the news of soundings with the deep-sea lead. *The King's Own*
  (1830), ch. 38. https://www.gutenberg.org/ebooks/21550

Patterns:

- Helm orders: "Port", "Starboard", "Steady", "Hard a-port", "Starboard a little", with the
  helmsman's repeat "Starboard it is, sir". Close-hauled: "Luff", "Thus", "No nearer", "Keep
  her full", "Full and by". Never "larboard the helm".
- Tacking calls in order: "Ready about!" (or "Hands about ship!", "'Bout ship!"),
  "Helm's a-lee!", "Off tacks and sheets!" (or "Raise tacks and sheets!"), "Mainsail haul!",
  "Let go and haul!".
- Wearing: "Hands wear ship!", "Up helm!" (or "Put the helm up"), then "Up mainsail". The
  manuals say to haul up the mainsail and spanker; "gybe" is not used for a ship wearing.
- Sail: "Make sail", "In royals", "Up mainsail", "Take the top-gallant sails off her", "Put
  the mainsail on her". Sail is put on and taken off "her".

---

## 6. The written register: dispatches, orders, logs, letters

- "SIR, THE ever to be lamented Death of Vice-Admiral Lord Viscount Nelson, who, in the late Conflict with the Enemy, fell in the Hour of Victory, leaves to me the Duty of informing my Lords Commissioners of the Admiralty"
  Role: the commander-in-chief to the Secretary of the Admiralty. Collingwood's dispatch,
  *London Gazette* 15858 (1805). https://www.naval-history.net/WW0LG-Trafalgar.htm

- "On Monday the 21st Instant, at Daylight, when Cape Trafalgar bore E. by S. about Seven Leagues, the Enemy was discovered Six or Seven Miles to the Eastward, the Wind about West, and very light"
  Role: the same dispatch, giving time, bearing, distance and wind in that order.
  Collingwood (1805). https://www.naval-history.net/WW0LG-Trafalgar.htm

- "few Signals were necessary, and none Were made, except to direct close Order as the Lines bore down."
  Role: the same. Collingwood (1805). https://www.naval-history.net/WW0LG-Trafalgar.htm

- "but it having blown a Gale of Wind ever since the Action, I have not yet had it in my Power to collect any Reports from the Ships."
  Role: the same. Collingwood (1805). https://www.naval-history.net/WW0LG-Trafalgar.htm

- "The whole Fleet were now in a very perilous Situation, many dismasted; all battered in Thirteen Fathom Water, off the Shoals of Trafalgar"
  Role: the same. Collingwood (1805). https://www.naval-history.net/WW0LG-Trafalgar.htm

- "do hereby require and direct you to assemble a court-martial ... Given under our hands, the 15th of November, 1805. ... By command of their Lordships,"
  Role: the Lords Commissioners of the Admiralty to the port admiral. Admiralty order for
  Calder's court martial, in Burke (1866). https://www.gutenberg.org/ebooks/76472

- "I must, therefore, request you will be pleased to move the Lords Commissioners of the Admiralty to grant an inquiry into my conduct"
  Role: a vice-admiral to the Secretary of the Admiralty. Calder's letter of 30 September 1805,
  in Burke (1866). https://www.gutenberg.org/ebooks/76472

- "I am, Sir, Your most obedient humble servant,"
  Role: the closing of the same official letter. Burke (1866).
  https://www.gutenberg.org/ebooks/76472

- "Saturday, Sept. 28th, 1805. Fresh breezes at N.N.W. At day-light bore up, and made sail. At nine saw the AEtna cruising. At noon saw eighteen sail. Nearly calm."
  Role: Nelson's private diary, in the manner of a log. Beatty, *Authentic Narrative* (1807).
  https://www.gutenberg.org/ebooks/15233

- "Wednesday, Oct. 16th. Moderate breezes westerly. All the forenoon employed forming the Fleet into the order of sailing. At noon fresh breezes W.S.W. and squally. In the evening fresh gales."
  Role: the same diary. Beatty (1807). https://www.gutenberg.org/ebooks/15233

- "At noon fresh gales, and heavy rain: Cadiz N.E. nine leagues."
  Role: the same diary, 20 October 1805. Beatty (1807). https://www.gutenberg.org/ebooks/15233

- "At eight we wore, and stood to the S.W.; and at four wore and stood to the N.E."
  Role: the same diary. Beatty (1807). https://www.gutenberg.org/ebooks/15233

- "The signal was afterwards made to 'prepare to anchor after the close of the day;'"
  Role: narrative of a signal. Beatty (1807). https://www.gutenberg.org/ebooks/15233

Patterns:

- Log style drops the subject and the article: "At day-light bore up, and made sail.", "At
  noon saw eighteen sail.", "At eight we wore, and stood to the S.W." The wind leads each day:
  "Fresh breezes at N.N.W.", "Moderate breezes westerly", "fresh gales".
- Times are "at day-light", "at noon", "at eight", "in the forenoon", not "08:00". Positions
  are a landmark's bearing and distance: "Cadiz N.E. nine leagues".
- Letters to the Admiralty open "Sir," and close "I am, Sir, Your most obedient humble
  servant". Orders run "do hereby require and direct you", "By command of their Lordships".
  Long, comma-joined sentences are normal in this register and only in this register.

---

## 7. Grammar and idiom notes

Forms of address and rank:

- "Sir" is the universal address upward, placed after the first clause. The captain is
  "Captain Wilson" when named; an admiral or peer is "my lord". The look-out answers a hail
  with "Sir!".
- The captain calls officers "Mr" plus surname, and men by surname or "my man", "my lads".
- "Officer of the watch" is the period Royal Navy term (Hall, Marryat, Gardner). "Officer of
  the deck" is American (Leech, Dana).
- Officers' reports flow through the first lieutenant ("according to the custom of the
  service, should come through the first lieutenant", *Peter Simple*, ch. 57).

The ship:

- The ship is always "she": "She never can bear it", "She has come up again", "She's off
  again". Other ships too: "She has hauled her wind".
- Her heading is "her head": "How's her head?". Her speed is what "she goes": "see what she
  goes now". Way: "She had lost her way", "gathered fresh way" (*Peter Simple* ch. 15, *King's
  Own* ch. 53).
- "Carry" and "bear" for sail: "we cannot carry the mainsail much longer", "She never can bear
  it", "What she can't carry she may drag".
- Directions are relative to the wind as often as to the ship: weather bow, lee beam, weather
  quarter, "to windward on our quarter".
- Collision is to "run on board of" a vessel or to "fall a-board" of her: Lever's dictionary
  gives "A Ship is said to fall a-board, when she runs foul of another." (OCR corrected).

Modal and tense habits:

- "Shall" with "I" and "we" for the future and in proposals: "we shall weather", "we shall
  lose the frigate", "Shall we haul our wind, sir?".
- Hedged opinion: "I fear", "I am afraid", "I think", "I believe", "depend upon it". The
  phrase "I make it" (meaning "I reckon") does not occur in any of these sources in that sense;
  it is not proven wrong, but it is not attested here either.
- "Must" for necessity the captain accepts: "We must wear her round", "We must give it up".
- Contractions are common in speech ("She's", "it's", "We're", "I'm", "'Twill"), and absent
  from letters and logs.

Words to avoid or watch:

- "Larboard" is right for the side ("on the larboard bow", "the larboard tack") but wrong in a
  helm order, which is "port" (Falconer 1769, Lever 1819, Dana 1841). "Port" for the side
  instead of larboard is an 1840s change.
- "Heading" as a noun for the ship's direction is not used in speech in these sources; the
  period says "her head", "as she lies", "on this tack", "the course". Dana's 1841 dictionary
  uses "heading" once, as a verb.
- "Okay", "roger", "copy", "affirmative" are all anachronistic. The period answers are "Ay, ay,
  sir", "Yes, sir", "Very well".
- "Overstood" and "overstand", modern racing terms, do not appear in any source here. The
  period uses "weather" and "fetch": "we shall weather", "I believe, sir, we shall be able to
  fetch out", "could the enemy have fetched Ferrol?".
- "Steady as she goes" does not appear in any source here. The period helm words are "Steady!"
  and "Steady; so" and "Thus".
- Spars and sails are not said to "complain" in these sources. The period says a mast "bends
  like a coach-whip", the ship is "over-pressed", "straining under the press of sail",
  "careened to her bearings", and warns "If any thing starts, we are lost".
- "Close aboard" is attested (Dana 1841: "when near in shore or when close aboard another
  vessel").

---

## Notes for the game's lines

These suggestions refer to `src/present/text.ts` as of commit `da3c85b`. Each gives the
current line, what is wrong or doubtful with it, a period alternative, and the evidence above.
None of them changes what the game does; they only change the words.

1. The first lieutenant's proposals ("Shall I have the master take her round it, leaving it to
   larboard?", "Shall I alter course...?", "Shall I steer...?", "Shall I heave her to?").
   - Problem: in every period example an officer proposing a movement of the ship says "Shall
     we...?", and "Shall I...?" is kept for things he does himself. "Shall I have the master take
     her round it" is also wordy: the captain, not the first lieutenant, gives the master orders
     ("Shape our course for Cape Sicie, Mr Jones").
   - Alternatives: "Shall we bear up and leave it to larboard, sir?", "Shall we keep away two
     points, sir?", "Shall we heave to, sir?", "Shall we go about, sir?" (already "Shall we go
     about?" in the code, which is right).
   - Evidence: "shall we wear round, sir?", "Shall we haul our wind, sir?", "shall we take them
     in?", "Shall _we_ make the signal, Sir?" (sections 3 and 6).

2. Standing into danger: "No. 1 is right ahead, sir, and closing. On this heading I make it
   we'll run it down."
   - Problems: "heading" as a noun and "I make it" are not attested; "and closing" is a modern
     radar-plot phrase.
   - Alternative: "No. 1 is right ahead, sir. As she lies, I fear we shall run on board of it.
     Shall we bear up and leave it to larboard?" A shorter variant: "We are standing right
     down upon No. 1, sir; I'm afraid we shall be foul of it."
   - Evidence: "I am afraid, sir, if we continue to stand on, that we shall lose the frigate"
     (*King's Own* ch. 53); "the ship's head was right on to the breakers" (*Peter Simple*
     ch. 15); "fall a-board ... runs foul of another" (Lever).

3. Officer of the watch's close-quarters call: "No. 1 close aboard, right ahead, sir! Her course
   will touch it."
   - Problem: "Her course will touch it" is not idiomatic. Look-out calls name the danger and
     where it lies, and the helm order follows at once.
   - Alternative: "No. 1 right ahead, sir, close aboard!" and, if the officer acts, "Buoy right
     ahead! Hard a-starboard!" (keeping the tiller sense: starboard turns her head to larboard).
   - Evidence: "Breakers ahead! Hard a-starboard!" (Hall); "Ice on the lee bow!" ... "Hard up the
     helm!" (Dana); "A rock on the lee-bow!" (*King's Own*).

4. "Steady as she goes, sir: south-west."
   - Problem: the phrase is not attested in any period source here.
   - Alternative: "Steady, sir: south-west." or, as an answer to "How's her head?", "South-west,
     sir." With fractions: "S.W. by S., sir."
   - Evidence: "STEADY! An order to keep the helm as it is." (Dana 1841); "South south-east,
     sir." (*Easy* ch. XXV); "S.W. by S. Southerly, sir." (*Peter Simple* ch. 15).

5. "The fore topgallant mast is complaining, sir. She's carrying a press of sail." and "She's
   pressed hard, sir, and the spars are complaining."
   - Problem: "complaining" for spars is not attested. "Press of sail" is right.
   - Alternatives: "I'm afraid of the fore-topgallant mast, sir; it bends like a coach-whip.",
     "I fear, sir, she cannot carry her topgallant sails much longer.", "She's over-pressed,
     sir."
   - Evidence: "I'm afraid of that pole--it bends now like a coach-whip"; "I fear, sir, we
     cannot carry the mainsail much longer" (*Easy* ch. XXV); "the ship is rather
     over-pressed" (Hall 1862, ch. XIV).

6. "She's headed, sir: the wind has come ahead of our course and the sails are lifting."
   - Problem: close, but wordier than the period. The period sailor says what the wind did to
     the ship and how far.
   - Alternative: "The wind has headed us, sir. She's broken off two points, and the weather
     leeches are lifting. Shall we keep her full and by?"
   - Evidence: "The wind has headed us, sir" (*Peter Simple* ch. 15, and "she had broken off two
     points" in the narration); "with her weather leeches lifting" (*Easy* ch. XXV).

7. "I believe we've overstood No. 2 a little, sir. She'd fetch it on the other tack now."
   - Problem: "overstood" is a modern racing term. "She'd fetch it" is right.
   - Alternative: "I believe we have stood on too far, sir. She would fetch No. 2 on the other
     tack now. Shall we go about?"
   - Evidence: "I believe, sir, we shall be able to fetch out" (Hall 1862); "could the enemy
     have fetched Ferrol?" (Calder court martial); "if we continue to stand on" (*King's Own*).

8. "We're over the line, sir. The clock is running." and "The clock's running hard against us,
   sir."
   - Problem: "the clock is running" is a modern sporting phrase. Ships kept time by the
     sand-glass and the watch; reports gave the hour ("At eight we wore").
   - Alternatives: "We're across the line, sir, and I've noted the time.", "Time is against us,
     sir. At this rate I fear we shall be a quarter of an hour outside the time allowed."
   - Evidence: log habit of naming the hour (Beatty's diary, section 6); "I fear, sir"
     (section 3).

9. "We're not closing No. 3, sir: she's making no ground toward it."
   - Problem: "closing" again. The period speaks of gaining on or nearing a thing.
   - Alternative: "We gain nothing on No. 3, sir; she makes no way toward it."
   - Evidence: "the frigate had rapidly gained upon the vessels" (*Easy* ch. XXV); "continued to
     near the supposed danger" (*King's Own* ch. 49).

10. "Sail set as ordered, sir." and "Making sail, sir: topgallants, with the wind on the beam."
    - Problem: "as ordered" reads like a modern acknowledgment. Period reports say what she is
      under.
    - Alternative: "She's under all plain sail, sir." / "Making all sail, sir." / "Under easy
      sail, sir."
    - Evidence: "say that we are making all sail" (Hall 1831); "we are under easy sail"
      (*Peter Simple* ch. 35); "standing in under royals" (*Peter Simple* ch. 44).

11. "This course leaves No. 2 to starboard, sir, and the course wants it to larboard."
    - Problem: "the course wants it" is awkward and repeats "course".
    - Alternative: "As she lies, sir, we shall leave No. 2 to starboard, and our orders are to
      leave it to larboard."

12. The manoeuvre calls (`CALLS`).
    - "Ready about! Stations for stays!" "Stations for stays" is not attested in these sources.
      Use "Ready about!" or "Hands about ship!", or Marryat's "Away to your stations for tacking
      ship."
    - "Up helm! Brail up the spanker!" for wearing: better "Hands wear ship! Up helm!" then
      "Up mainsail!" (Dana's manual: "Haul up the mainsail and spanker, put the helm up").
    - "Haul round the yards! Gybe the spanker!" "Gybe" is a fore-and-aft term. For a ship
      wearing, use "Square the after yards!" and then "Brace up!" as she comes to on the new
      tack.
    - "Main topsail to the mast!" is defensible, but the attested verb is "back": a ship heaving
      to "rounded to, backed her main topsail" (Dana 1840, ch. XXVII). "Back the main topsail!"
      is plainer.
    - "Helm's a-lee!", "Mainsail haul!", "Let go and haul!" are exactly right (Falconer, Lever,
      Dana).
    - Consider adding "Off tacks and sheets!" between "Helm's a-lee!" and "Mainsail haul!"
      (Lever), and the helmsman's repeat "Starboard it is, sir" when the game gives a helm
      order.

13. "She won't come round, sir. In irons!" and "She's missed stays, sir! Falling off on the old
    tack."
    - Both terms are attested (Dana 1841: "IRONS", "MISS-STAYS"). "On her old tack" is not
      found; the manual says "her former tack". "She's missed stays, sir! She's falling off on
      her former tack." is closer.

14. Things that are already right and should stay: "She's round, sir, on the larboard tack."
    ("the other tack" and "this tack" in *Peter Simple*); "Full and by, sir" (Dana's order);
    "Hove to, sir."; "She's taken aback, sir!" (*Easy*: "We shall be taken aback"); "The ...
    has carried away, sir!"; "making sternway", "no way on her", "gathering way";
    "She'll bear more sail than this, sir"; the use of "larboard" for sides; and "Wind's
    freshening, sir" (*Easy*: "They have a fresh breeze just now").

15. "The wind's veering, sir" / "backing".
    - Note: in Falconer (1769) "veer" is relative to the ship, "veer aft and ... haul forward",
      that is, the wind becomes more or less fair. The modern weather sense (veer = clockwise,
      back = anticlockwise) is not found in these sources. The safest period wording reports
      the effect on the ship and the new direction: "The wind's hauling forward, sir: west by
      south now." or "The wind's come aft, sir: north-west now." When it heads her, use "The
      wind has headed us, sir" (item 6).
