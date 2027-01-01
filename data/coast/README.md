# The coast's data (the bay of Saint-Brieuc)

The game's coast is built from modern open data (`docs/design/the-coast.md`, model 1). The
processed files here are committed. The raw downloads they are built from are not: they go in
`data/coast/raw/`, which git ignores. The sources and their licences are in `ATTRIBUTION.md`, and the
research behind them in `docs/references/the-coast.md`.

## What is here

- `saint-brieuc.json`: where the grid lies (its origin on the globe, its cell, its size), the
  dangers smaller than a cell, the works taken out.
- `saint-brieuc.bin.gz`: the grid itself, gzipped. For each 50 m cell, row by row from the south: the
  ground's height relative to chart datum (16-bit decimetres, positive below datum), then a byte for
  the kind of bottom.
- `tide-saint-quay.json`, `tide-saint-malo.json`: the tide's harmonic constants at the two tide
  gauges, fitted from a year of their hourly heights. The game uses Saint-Quay's, which lies in the
  bay. Saint-Malo's are a check.
- `works.json`: the modern works taken out of the grid, by hand, each with what it is and why.
- `ATTRIBUTION.md`: the sources, as their licences ask.

## Rebuilding it

Nothing needs an account, a key or a download by hand. Node 22 or later, an internet connection and,
for Litto3D's survey of the shore, the 7-Zip program (the `7z` command; on Debian or Ubuntu the
package `7zip` or `p7zip-full`) are enough.

1. **Fetch the raw data** (about 70 MB, a few minutes, and then Litto3D's five blocks round Erquy,
   about 5 GB, which take longer):

   ```
   npx tsx scripts/coast/fetch.ts
   ```

   It writes into `data/coast/raw/` and keeps any file already there; `--force` fetches again, and
   `--only emodnet,tide` fetches only the sources named (`emodnet`, `channel`, `ign`, `coastline`, `ndf`,
   `substrate`, `tide`, `litto3d`). Litto3D's blocks are checked against SHOM's checksums, and only
   their 5 m grids are unpacked (into `raw/litto3d/5m/`). Without them the build uses EMODnet's
   coarser depths round Erquy too.
2. **Fit the tide:**

   ```
   npx tsx scripts/coast/fit-tide.ts
   ```

   It prints how closely the fit follows the year it was fitted to and the months of the next year
   it was not.
3. **Build the grid:**

   ```
   npx tsx scripts/coast/build.ts
   ```

4. **Check it:** `./scripts/test.sh check test/coast/saint-brieuc.test.ts`.

The chart book's wide sheets (`docs/design/the-chart-book.md`) are made from one file alone, 5 MB:
`npx tsx scripts/coast/fetch.ts --only channel`, then `npx tsx scripts/coast/sheets.ts`. It writes
`tools/deck/src/wide-coasts.ts`. Check it with `./scripts/test.sh check test/deck/chart-book.test.ts`.

The same raw files give the same bytes. The sources themselves are revised from time to time, so a
fetch months later may change a few cells; the tests check places that should not move (Cap
Fréhel's height, the Grand Léjon drying, the sands of Saint-Brieuc).

## Where each source comes from

All are fetched by URL, as `scripts/coast/fetch.ts` shows:

- **Depths:** EMODnet's data server (ERDDAP), a box of the DTM 2024 cut out as CSV.
- **Land heights:** IGN's Géoplateforme map service, as raw 32-bit grids, sixteen tiles.
- **The shoreline and its works:** SHOM's public feature service (WFS), the Limite terre-mer's lines.
- **The bottom:** SHOM's 1:50 000 natures de fond, and EMODnet Geology's seabed substrate at
  1:250 000, both by feature service.
- **The shore round Erquy:** Litto3D Bretagne's 5 km blocks, by SHOM's public download links
  (`services.data.shom.fr/INSPIRE/telechargement/...`), 7z archives of every product of the survey.
- **The tide:** SHOM's tide-gauge service, a month a request, the validated hourly heights at
  Saint-Quay-Portrieux (station 506) and Saint-Malo (410) for 2023, and two months of 2024 as a
  check.

SHOM's shop site (diffusion.shom.fr) asks for an account even for its free products. The script
does not use it: SHOM's public services serve the same data without one.
