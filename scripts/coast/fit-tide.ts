/**
 * Fits the tide's harmonic constants at a gauge from a year of SHOM's validated hourly heights
 * (data/coast/raw/tide-<gauge>-<year>-<month>.json, fetched by fetch.ts) and writes them to
 * data/coast/tide-<gauge>.json (docs/design/the-coast.md, model 2).
 *
 *   npx tsx scripts/coast/fit-tide.ts [saint-quay|saint-malo ...]
 *
 * It prints how well the fit reproduces the year it was fitted to (the residual's spread) and,
 * where the check months of the next year were fetched, how well it predicts them.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fitTide, harmonicHeight, CONSTITUENTS } from "../../src/coast/tide.ts";
import { GAUGES, TIDE_YEAR, CHECK_MONTHS } from "./fetch.ts";

const DATA = join(import.meta.dirname, "../../data/coast");

interface Obs { ms: number; z: number }

/** A raw month of heights: SHOM's JSON, timestamps in UTC ("2023/03/01 00:00:00"). */
export function readMonth(path: string): Obs[] {
  const json = JSON.parse(readFileSync(path, "utf8")) as { data: { value: number; timestamp: string }[] };
  return json.data
    .filter((d) => Number.isFinite(d.value))
    .map((d) => ({ ms: Date.parse(d.timestamp.replace(/\//g, "-").replace(" ", "T") + "Z"), z: d.value }));
}

function rms(obs: Obs[], k: Parameters<typeof harmonicHeight>[0]): number {
  return Math.sqrt(obs.reduce((s, o) => s + (harmonicHeight(k, o.ms) - o.z) ** 2, 0) / obs.length);
}

function fit(gauge: keyof typeof GAUGES): void {
  const months = Array.from({ length: 12 }, (_, m) => join(DATA, "raw", `tide-${gauge}-${TIDE_YEAR}-${String(m + 1).padStart(2, "0")}.json`));
  const missing = months.filter((p) => !existsSync(p));
  if (missing.length) throw new Error(`missing ${missing.join(", ")}: run scripts/coast/fetch.ts --only tide`);
  const obs = months.flatMap(readMonth);
  const k = fitTide(obs);
  const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
  const out = {
    gauge, station: GAUGES[gauge], year: TIDE_YEAR, hours: obs.length,
    datum: "chart datum (zéro hydrographique), m",
    source: "REFMAR, SHOM: validated hourly sea level. http://dx.doi.org/10.17183/REFMAR#RONIM (Licence Ouverte 2.0)",
    z0: round(k.z0, 3),
    terms: Object.fromEntries(CONSTITUENTS.map((c) => [c.name, { H: round(k.terms[c.name]!.H, 3), g: round(k.terms[c.name]!.g, 1) }])),
  };
  writeFileSync(join(DATA, `tide-${gauge}.json`), JSON.stringify(out, null, 2) + "\n");
  console.log(`${gauge}: ${obs.length} hours of ${TIDE_YEAR}, residual ${rms(obs, out).toFixed(3)} m`);
  const check = CHECK_MONTHS.map((m) => join(DATA, "raw", `tide-${gauge}-${m}.json`)).filter(existsSync).flatMap(readMonth);
  if (check.length) console.log(`${gauge}: predicts ${check.length} hours of ${CHECK_MONTHS.join(", ")} to ${rms(check, out).toFixed(3)} m`);
}

const names = process.argv.slice(2);
for (const g of (names.length ? names : Object.keys(GAUGES)) as (keyof typeof GAUGES)[]) fit(g);
