/**
 * The wide sheets of the chart book (docs/design/the-chart-book.md, 2): what each takes in, its title, and the names printed on it, as an English chart of
 * the 1790s had them. Their coasts are in wide-coasts.ts, made from this list by scripts/coast/sheets.ts.
 */
import type { LatLon, PageSheet } from "./chart.ts";

/** A name on a sheet: a port's has a dot, a headland's or an island's lies by it, and a stretch of water's stands over it. */
export interface SheetName extends LatLon { name: string; kind: "port" | "land" | "water" }
export type WideId = "jersey" | "lizard" | "ushant" | "channel";
export interface WideSheet {
  id: WideId;
  /** As the index and the bar have it. */
  name: string;
  /** What it covers, for the index. */
  covers: string;
  sheet: PageSheet;
  /** Where its title stands, and its lines. */
  title: LatLon & { lines: string[] };
  /** How closely the coast is drawn (miles), and how far apart its soundings are. */
  thin: number; every: number;
  names: SheetName[];
}

const port = (name: string, lat: number, lon: number): SheetName => ({ name, lat, lon, kind: "port" });
const land = (name: string, lat: number, lon: number): SheetName => ({ name, lat, lon, kind: "land" });
const water = (name: string, lat: number, lon: number): SheetName => ({ name, lat, lon, kind: "water" });

const BREST = port("Brest", 48.38, -4.49), MORLAIX = port("Morlaix", 48.64, -3.86), USHANT = land("Ushant", 48.46, -5.1), BAS = land("Isle of Bas", 48.745, -4.01);
const SEVEN = land("The Seven Islands", 48.88, -3.49), BREHAT = land("Brehat", 48.85, -3.0), FREHEL = land("Cape Frehel", 48.685, -2.32), MALO = port("St. Malo", 48.645, -2.02);
const HELIER = port("St. Helier", 49.18, -2.115), JERSEY = land("Jersey", 49.25, -2.2), GUERNSEY = land("Guernsey", 49.45, -2.65), ALDERNEY = land("Alderney", 49.715, -2.2);
const LIZARD = land("The Lizard", 49.96, -5.205), FALMOUTH = port("Falmouth", 50.15, -5.06), PLYMOUTH = port("Plymouth", 50.365, -4.14), START = land("Start Point", 50.222, -3.642);
const DEADMAN = land("Deadman Point", 50.22, -4.8), FOWEY = port("Fowey", 50.33, -4.635), DARTMOUTH = port("Dartmouth", 50.345, -3.57);

export const WIDE_SHEETS: readonly WideSheet[] = [
  {
    id: "jersey", name: "Jersey to Bréhat", covers: "The gulf of St. Malo: the bay of St. Brieuc, Jersey, the Minquiers and the Roches Douvres",
    sheet: { south: 48.45, north: 49.35, west: -3.4, east: -1.9, mercator: true }, thin: 0.12, every: 3.2,
    title: { lat: 49.27, lon: -2.95, lines: ["THE GULF OF ST. MALO", "from Brehat to Jersey", "Soundings in fathoms at low water"] },
    names: [
      BREHAT, FREHEL, MALO, HELIER, JERSEY, port("Paimpol", 48.78, -3.04), port("St. Brieuc", 48.535, -2.73), port("Erquy", 48.634, -2.47), port("Gorey", 49.198, -2.02), port("Binic", 48.6, -2.82),
      land("The Minquiers", 48.97, -2.07), land("Roches Douvres", 49.11, -2.815), land("Chausey", 48.88, -1.82 - 0.09), land("Cancale Point", 48.71, -1.93), water("The Bay of St. Brieuc", 48.74, -2.68),
    ],
  },
  {
    id: "lizard", name: "The Lizard to the Start", covers: "Falmouth, Plymouth Sound and the coast between",
    sheet: { south: 49.6, north: 50.5, west: -5.45, east: -3.45, mercator: true }, thin: 0.12, every: 4,
    title: { lat: 49.76, lon: -3.85, lines: ["THE SOUTH COAST OF CORNWALL", "AND DEVON", "Soundings in fathoms at low water"] },
    names: [LIZARD, FALMOUTH, DEADMAN, FOWEY, PLYMOUTH, START, DARTMOUTH, land("Rame Head", 50.314, -4.22), land("Bolt Head", 50.212, -3.79), port("Looe", 50.353, -4.45), port("Mevagissey", 50.27, -4.787), water("Plymouth Sound", 50.29, -4.13)],
  },
  {
    id: "ushant", name: "Ushant to the Start", covers: "The mouth of the Channel: Brest, the north coast of Brittany, and England from the Land's End to the Start",
    sheet: { south: 48.1, north: 50.5, west: -6.5, east: -3, mercator: true }, thin: 0.25, every: 7.5,
    title: { lat: 49.62, lon: -5.72, lines: ["THE ENTRANCE OF THE", "ENGLISH CHANNEL", "Soundings in fathoms at low water"] },
    names: [USHANT, BREST, BAS, MORLAIX, SEVEN, LIZARD, FALMOUTH, DEADMAN, PLYMOUTH, START, land("Scilly", 49.92, -6.3), land("The Land's End", 50.066, -5.715), land("Abrevrack", 48.61, -4.58), water("The Iroise", 48.24, -4.95)],
  },
  {
    id: "channel", name: "The Channel, Ushant to Portsmouth", covers: "The whole western Channel: Ushant, Plymouth, Jersey and Portsmouth on one sheet",
    sheet: { south: 47.9, north: 51, west: -7, east: -0.7, mercator: true }, thin: 0.35, every: 11,
    title: { lat: 49.35, lon: -5.9, lines: ["THE ENGLISH CHANNEL", "from Ushant to Portsmouth", "Soundings in fathoms at low water"] },
    names: [
      USHANT, BREST, BAS, BREHAT, FREHEL, MALO, HELIER, GUERNSEY, ALDERNEY, LIZARD, FALMOUTH, PLYMOUTH, START, DARTMOUTH, land("Scilly", 49.92, -6.3), port("Portsmouth", 50.79, -1.11), land("Isle of Wight", 50.58, -1.3),
      land("Portland Bill", 50.514, -2.456), port("Cherbourg", 49.65, -1.62), land("Cape La Hague", 49.73, -1.94), land("Cape Barfleur", 49.696, -1.266), port("Exmouth", 50.615, -3.41), port("Poole", 50.71, -1.985), port("Granville", 48.835, -1.61),
    ],
  },
];
