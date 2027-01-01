# The coast's data: sources and attribution

The files in `data/coast/` are derived from the open data below by `scripts/coast/fetch.ts`,
`scripts/coast/build.ts` and `scripts/coast/fit-tide.ts` (see `README.md` here). They were
resampled, combined and altered: modern harbour works were taken out (`works.json`), and depths and
heights were put on one datum. None of the producers below endorses this game or these files.
**Not for navigation.**

- **Depths:** EMODnet Bathymetry Consortium (2024), *EMODnet Digital Bathymetry (DTM 2024)*,
  https://doi.org/10.12770/cf51df64-56f9-4a99-b1aa-36b8d7b743a1. "This data product was created by
  EMODnet (https://emodnet.ec.europa.eu/en/), and is owned by the EU and licensed under the Creative
  Commons Attribution 4.0 International (CC BY 4.0) license." The shores and soundings of the chart
  book's wide sheets, `tools/deck/src/wide-coasts.ts`, are drawn from it too (`scripts/coast/sheets.ts`):
  thinned, smoothed and put into fathoms.
- **The shore round Erquy, 5 m:** Shom - IGN, 2024. *Litto3D® Bretagne 2018-2021*,
  https://doi.org/10.17183/LITTO3D_BZH_2018_2021. Licence Ouverte 2.0.
- **Heights of the land:** IGN, *RGE ALTI® / BD ALTI®* (the Géoplateforme's elevation layer
  ELEVATION.ELEVATIONGRIDCOVERAGE), Licence Ouverte 2.0 (Etalab).
- **The shoreline and the works:** Shom-IGN, 2021. *Limite terre-mer*,
  https://dx.doi.org/10.17183/LIMTM. Licence Ouverte 2.0.
- **The bottom, Bréhat side:** Shom, 2025. *Natures de fond au 1/50 000*,
  https://dx.doi.org/10.17183/HOM_GEOL_NATURES_FOND_50. Licence Ouverte 2.0.
- **The bottom, Paimpol to Saint-Malo:** AUGRIS C., BONNOT-COURTOIS C., MAZE J.P., LE VOT M.,
  CRUSSON A., SIMPLET L., HOULGATTE E., BLANCHARD M. (2006). *Carte des formations superficielles du
  domaine marin côtier de l'anse de Paimpol à Saint-Malo (Côtes d'Armor - Ille-et-Vilaine).
  Echelle 1/50 000.* Ed. Ifremer. https://doi.org/10.12770/945bf8c0-7175-11dc-b1e4-000086f6a62e.
  CC BY 4.0. Taken from EMODnet Geology's seabed substrate map at 1:250 000: "This data was
  downloaded from the EMODnet Portal (https://emodnet.ec.europa.eu/en/). The data originator is
  Ifremer." Only this map's polygons are used from that layer.
- **The tide:** REFMAR, *Observations of sea level, tide gauges of Saint-Quay-Portrieux (506) and
  Saint-Malo (410)*, Shom, http://dx.doi.org/10.17183/REFMAR#RONIM. Licence Ouverte 2.0. The
  harmonic constants in `tide-*.json` are this project's fit to a year of those observations.
