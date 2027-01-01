/**
 * Fetches the raw open data for the bay of Saint-Brieuc into data/coast/raw/ (gitignored), for
 * scripts/coast/build.ts and scripts/coast/fit-tide.ts (docs/design/the-coast.md, model 1; how to run
 * it is in data/coast/README.md). Every source is fetched by URL with no account and no key.
 *
 *   npx tsx scripts/coast/fetch.ts [--force] [--only name,...]
 *
 * A file already present is kept unless --force. The names: emodnet, channel (the chart book's wide sheets,
 * scripts/coast/sheets.ts), ign, coastline, ndf, substrate, tide, litto3d. Litto3D's blocks are large (about 5 GB for the five round Erquy) and come as 7z
 * archives: unpacking their 5 m grids needs the 7-Zip program (`7z`) on the PATH.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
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

/**
 * Litto3D Bretagne's 5 km blocks fetched: those round Erquy, the pilotage trial's harbour (named by the
 * north-west corner in km, Lambert-93). The rest of the shore when a phase needs it.
 */
export const LITTO3D_BLOCKS = ["0295_6855", "0290_6855", "0295_6860", "0290_6860", "0295_6850"] as const;
const LITTO3D = "https://services.data.shom.fr/INSPIRE/telechargement/prepackageGroup/LITTO3D_BZH_2018_2021_PACK_DL/prepackage";

/** A file's MD5, read as a stream (the blocks run to 2 GB). */
function md5(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("md5");
    createReadStream(path).on("data", (c) => hash.update(c)).on("end", () => resolve(hash.digest("hex"))).on("error", reject);
  });
}

/** One Litto3D block: fetched by curl (it resumes), checked against SHOM's MD5, its 5 m grids unpacked. */
async function litto3dBlock(block: string, force: boolean): Promise<void> {
  const dir = join(RAW, "litto3d"), path = join(dir, `${block}.7z`);
  mkdirSync(join(dir, "5m"), { recursive: true });
  const info = JSON.parse((await get(`${LITTO3D}/${block}`)).toString("utf8")) as { downloadFiles: { fileMd5: string; fileSize: number }[] };
  const want = info.downloadFiles[0]!;
  if (force || !existsSync(path) || (await md5(path)) !== want.fileMd5) {
    console.log(`fetching ${block}.7z (${(want.fileSize / 1e9).toFixed(1)} GB)`);
    const got = spawnSync("curl", ["-s", "-C", "-", "--retry", "3", "-o", path, `${LITTO3D}/${block}/file/${block}.7z`], { stdio: "inherit" });
    if (got.status !== 0) throw new Error(`curl failed for ${block}`);
    if ((await md5(path)) !== want.fileMd5) throw new Error(`${block}.7z does not match SHOM's MD5; delete it and fetch again`);
  } else console.log(`kept   ${block}.7z`);
  const un = spawnSync("7z", ["e", "-y", `-o${join(dir, "5m")}`, path, "*MNT5M*.asc", "-r"], { stdio: "ignore" });
  if (un.error || un.status !== 0) throw new Error(`7z could not unpack ${block}.7z: is 7-Zip installed (the 7z command)?`);
  console.log(`unpacked ${block}'s 5 m grids`);
}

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
  /** The Channel from Ushant to Portsmouth, every fourth cell of the same grid, for the chart book (scripts/coast/sheets.ts): DODS, its figures in binary. */
  channel: (force) => save("channel-dtm-2024.dods",
    `https://erddap.emodnet.eu/erddap/griddap/bathymetry_dtm_2024.dods?${encodeURIComponent("elevation[(47.85):4:(51.05)][(-7.05):4:(-0.65)]")}`, force),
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
  /** Litto3D's 5 m survey of the shore round Erquy (7z archives; needs 7-Zip). */
  litto3d: async (force) => { for (const b of LITTO3D_BLOCKS) await litto3dBlock(b, force); },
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
