# At Your Peril

An age-of-sail naval simulator set in the Royal Navy of the Napoleonic Wars.

> "...hereof nor you nor any of you may fail as you will answer the contrary at your peril."
> — closing formula of an Admiralty commission

Status: milestone 1 (a ship that sails) and a browser dev visualizer are built. Next:
milestone 2, two ships and the gun (`docs/design/roadmap.md`). Start with `CLAUDE.md` →
"Start here".

    npm install
    ./scripts/test.sh                 # typecheck and all tests
    npm start                         # the text prototype; type help
    npm run viz:build && npm start -- --viz   # watch it at http://localhost:5174
