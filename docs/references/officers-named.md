# Officers named with their posts, as the period wrote them

Researched 2026-12-14 for T49 (`docs/design/tickets.md`): how a lieutenant, the master and the
other officers of a King's ship were written after their names in the 1790s, so that the game's
officers can be named the same way after their first line ("Mr Ashby (1st Lieut.)").

## What was found

**The Gazette writes the warrant officers' posts in full after the name, and abbreviates the
lieutenant before it.** The London Gazette's lists of officers killed and wounded, printed from the
admirals' letters, are the most formal place a man's name and post appear together in print.

- Camperdown, Admiral Duncan's list (London Gazette, issue 14068, November 1797, p. 1125), as
  printed: "Veteran.—Lieutenant Francis Ferrett, killed." and "Russell.—Lieutenant David Johnson,
  Mr. Thomas Troughton, Master, Mr. George Taylor, Master's Mate, Mr. John Brooks, Boatswain".
  The lieutenant is "Lieutenant" before the name; the master, master's mate and boatswain are
  "Mr." with the name, then the post in full.
- The boats before Cadiz, Earl St Vincent's list of officers wounded (London Gazette, issue
  14032, July 1797, p. 716), set as a table: "Ville de Paris, Lieut. Wm. Selby. Ditto.",
  "Diadem, Lieut. W. J. Rowe. Ditto.", "Ditto, Mr. R. Tooley, Midshipman. Ditto.", "Barfleur,
  Mr. Hugh Pearson, Master's Mate." In the letter itself: "Mr. Jackson, Master of the Ville de
  Paris". In a table the lieutenant is shortened to "Lieut."; the others' posts stay in full.
- A sloop's commander reporting a French privateer taken (London Gazette, issue 14038, August 1797,
  p. 798): her "Captain and First Lieutenant were killed". In running prose, "First Lieutenant" in
  full.

**The logs and officers' letters write "1st Lieut." and "First Lieut.".** From *Logs of the Great
Sea Fights, 1794–1805* (Navy Records Society, 1899–1900), kept in
`docs/references/sources/logs-of-the-great-sea-fights-vol1.txt` and `-vol2.txt`:

- vol. 2: a letter signed "Wm. Hy. Webley, formerly 1st Lieut. of the Zealous" (the scan reads
  "Lieut," for "Lieut.").
- vol. 2, a table of Trafalgar's ships and their officers: "First Lieut. Pilfold".
- vol. 2, a captain's narrative of the Nile's prizes: "I sent Lieut. Hawkins, first lieutenant,
  Brodie the second, master, a lieutenant and 12 marines"; and in the logs, "Sent Lieut. Brodie to
  take possession", "Sent Lieut. Williams, the carpenter and his crew".
- vol. 1: "Mr. Dunn, the Master, was killed." and "Log.—Mr. William Webster, Master, who was slain
  in action".

**Modern keys do not settle the period's form.** The Naval Biographical Database's key
(https://navylist.org/abbr.htm) gives "Lt" for lieutenant and "Mr" for a master in context: these
are its own codes, not the period's.

No period abbreviation of the master's, surgeon's or boatswain's post after a name was found
("Mast.", "Surg.", "Boatsw." do not appear in the Gazette lists or the logs read). Muster and pay
books (ADM 36 to ADM 39 at the National Archives) were not read; they may abbreviate the "quality"
column, but they are working ledgers, not how a man was named.

## What the game does

- **First line in a game:** the name in full and the post in full, lower case, after a comma, as
  the Gazette's lists run: "Mr Robert Ashby, first lieutenant: ...".
- **After that:** the short name and the post as the period wrote it short, in brackets (the
  user's form): "Mr Ashby (1st Lieut.)", from the logs' "1st Lieut."; "Mr Penhallow (Master)",
  "Mr Rennie (Surgeon)", "Mr Coombe (Boatswain)", in full as the Gazette writes them. A lieutenant
  of the main deck, where a level names him, would be "(Lieut.)".
- **The call for orders:** "⚑ Answer Mr Ashby: yes; no; or a new order".
- **"Mr" without a full stop:** the period printed "Mr."; the game keeps its own house style
  ("Mr Lisle" throughout the career's pages), so the names match the rest of its text.
- **No name, no change:** the officer of the watch (no watch bill is kept), the signal midshipman,
  the lookout, the carpenter and the sailmaker, and every officer in a level with no names
  (working up's *Apollo*), speak by their posts as before.

The code is `named()` in `src/present/speaker.ts`, with the short posts in `POST_SHORT`.

## Sources

- The London Gazette, issue 14068, p. 1125 (November 1797):
  https://www.thegazette.co.uk/London/issue/14068/page/1125/data.pdf
- The London Gazette, issue 14032, p. 716 (July 1797):
  https://www.thegazette.co.uk/London/issue/14032/page/716/data.pdf
- The London Gazette, issue 14038, p. 798 (August 1797):
  https://www.thegazette.co.uk/London/issue/14038/page/798/data.pdf
- T. Sturges Jackson (ed.), *Logs of the Great Sea Fights, 1794–1805*, Navy Records Society
  (1899–1900): https://archive.org/details/logsofgreatseaf01jack and
  https://archive.org/details/logsofgreatseaf02jack, kept as
  `docs/references/sources/logs-of-the-great-sea-fights-vol1.txt` and `-vol2.txt`.
- The Naval Biographical Database, abbreviations: https://navylist.org/abbr.htm (retrieved
  2026-12-14).
