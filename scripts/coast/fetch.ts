/**
 * Fetches the raw open data for the bay of Saint-Brieuc into data/coast/raw/ (gitignored), for
 * scripts/coast/build.ts and scripts/coast/fit-tide.ts (docs/design/the-coast.md, model 1; how to run
 * it is in data/coast/README.md). Every source is fetched by URL with no account and no key.
 *
 *   npx tsx scripts/coast/fetch.ts [--force] [--only name,...]
 *
 * A file already present is kept unless --force. The names: emodnet, ign, coastline, ndf, substrate,
 * tide.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The box fetched (degrees), a little wider than the grid built from it. */
export const BOX = { south: 48.45, north: 48.95, west: -3.15, east: -2.2 } as const;
/** The year of tide-gauge heights fitted, a whole year of SHOM's validated hourly series. */
export const TIDE_YEAR = 2023;
/** Months of the next year fetched to check the fit's prediction against heights it never saw. */
export const CHECK_MONTHS = ["2024-03", "2024-09"] as const;
/** The tide gauges: Saint-Quay-Portrieux in the bay (fitted) and Saint-Malo (the check). */
export const GAUGES = { "saint-quay": 506, "saint-malo": 410 } as const;
/** IGN's height tiles: rows and columns over the box, each about 25 m a pixel. */
export const IGN_TILES = { rows: 4, cols: 4, width: 700, height: 560 } as const;

const RAW = join(import.meta.dirname, "../../data/coast/raw");

async function get(url: string, tries = 3): Promise<Buffer> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "coast-data-fetch" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, 2000 * i));
    }
  }
}

async function save(name: string, url: string, force: boolean): Promise<void> {
  const path = join(RAW, name);
  if (!force && existsSync(path)) { console.log(`kept   ${name}`); return; }
  const body = await get(url);
  writeFileSync(path, body);
  console.log(`got    ${name} (${(body.length / 1e6).toFixed(1)} MB)`);
}

const wfs = (base: string, layer: string): string =>
  `${base}?service=WFS&version=2.0.0&request=GetFeature&typeNames=${layer}` +
  `&bbox=${BOX.south},${BOX.west},${BOX.north},${BOX.east},urn:ogc:def:crs:EPSG::4326` +
  `&srsName=urn:ogc:def:crs:EPSG::4326&outputFormat=application/json&count=20000`;

const box = (lat: string, lon: string) => `[(${lat}):1:(${BOX.north})][(${lon}):1:(${BOX.east})]`;

const SOURCES: Record<string, (force: boolean) => Promise<void>> = {
  /** EMODnet's depths below LAT (elevation, up positive) and each cell's shallowest sounding. */
  emodnet: (force) => {
    const sel = box(String(BOX.south), String(BOX.west));
    const q = encodeURIComponent(`elevation${sel},elevation_max${sel}`).replace(/%2C/g, ",");
    return save("emodnet-dtm-2024.csv", `https://erddap.emodnet.eu/erddap/griddap/bathymetry_dtm_2024.csv?${q}`, force);
  },
  /** IGN's land heights (m above IGN69) as raw little-endian float32 grids, tile by tile. */
  ign: async (force) => {
    const { rows, cols, width, height } = IGN_TILES;
    const dLat = (BOX.north - BOX.south) / rows, dLon = (BOX.east - BOX.west) / cols;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const s = BOX.south + r * dLat, w = BOX.west + c * dLon;
      const url = "https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap" +
        "&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE&STYLES=&CRS=EPSG:4326" +
        `&BBOX=${s},${w},${s + dLat},${w + dLon}&WIDTH=${width}&HEIGHT=${height}&FORMAT=image/x-bil;bits=32`;
      await save(`ign-heights-r${r}-c${c}.bil`, url, force);
    }
  },
  /** SHOM-IGN's Limite terre-mer as lines: the shore at the highest tide, works marked (SLCONS). */
  coastline: (force) => save("limite-terre-mer.json",
    wfs("https://services.data.shom.fr/INSPIRE/wfs", "LIMTM_2154_WFS:limite_terre_mer_france_metropolitaine_ligne"), force),
  /** SHOM's natures de fond at 1:50 000 (the Bréhat side only, chart 7152G). */
  ndf: (force) => save("natures-de-fond-50000.json",
    wfs("https://services.data.shom.fr/INSPIRE/wfs", "NDF_BDD_WLD_WGS84G_WFS:natures_fond_50000"), force),
  /** EMODnet Geology's seabed substrate at 1:250 000 (Ifremer's maps, Augris 2006 for Paimpol to Saint-Malo). */
  substrate: (force) => save("seabed-substrate-250k.json",
    wfs("https://drive.emodnet-geology.eu/geoserver/gtk/wfs", "gtk:seabed_substrate_250k"), force),
  /** SHOM's validated hourly heights above chart datum at each gauge, month by month (31 days a request at most). */
  tide: async (force) => {
    for (const [name, id] of Object.entries(GAUGES)) {
      for (let m = 0; m < 12; m++) {
        const from = new Date(Date.UTC(TIDE_YEAR, m, 1)).toISOString().slice(0, 19) + "Z";
        const to = new Date(Date.UTC(TIDE_YEAR, m + 1, 1)).toISOString().slice(0, 19) + "Z";
        await save(`tide-${name}-${TIDE_YEAR}-${String(m + 1).padStart(2, "0")}.json`,
          `https://services.data.shom.fr/maregraphie/observation/json/${id}?sources=4&dtStart=${from}&dtEnd=${to}`, force);
      }
      for (const month of CHECK_MONTHS) {
        const [y, m] = month.split("-").map(Number) as [number, number];
        const from = new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 19) + "Z";
        const to = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 19) + "Z";
        await save(`tide-${name}-${month}.json`,
          `https://services.data.shom.fr/maregraphie/observation/json/${id}?sources=4&dtStart=${from}&dtEnd=${to}`, force);
      }
    }
  },
};

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const only = args.includes("--only") ? args[args.indexOf("--only") + 1]!.split(",") : Object.keys(SOURCES);
  mkdirSync(RAW, { recursive: true });
  for (const name of only) {
    const source = SOURCES[name];
    if (!source) throw new Error(`no source ${name}; the sources: ${Object.keys(SOURCES).join(", ")}`);
    await source(force);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
