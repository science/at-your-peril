/** Strip charts (uPlot) of the kept history, sharing the timeline with the map. */
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";
import type { Frame } from "../../../src/inspect/frame.ts";

interface ChartDef {
  title: string;
  series: { label: string; color: string; value: (f: Frame) => number | null; dash?: number[] }[];
  range?: [number, number];
}

const s0 = (f: Frame) => f.ships[0]!;

const CHARTS: ChartDef[] = [
  { title: "Speed (kn)", series: [
    { label: "log", color: "#46c7ff", value: (f) => s0(f).motion.speedKn },
    { label: "SOG", color: "#7ae582", value: (f) => s0(f).motion.sogKn },
    { label: "wind/5", color: "#e8f1f5", value: (f) => f.wind.speed / (1852 / 3600) / 5, dash: [4, 3] },
  ] },
  { title: "Heading (°)", range: [0, 360], series: [
    { label: "heading", color: "#ffffff", value: (f) => s0(f).pose.heading },
    { label: "target", color: "#ffd166", value: (f) => s0(f).crew.targetHeading === null ? null : ((s0(f).crew.targetHeading! % 360) + 360) % 360, dash: [4, 3] },
    { label: "wind", color: "#8aa3b3", value: (f) => f.wind.dir, dash: [2, 3] },
  ] },
  { title: "Rudder, heel, pitch, leeway (°)", series: [
    { label: "rudder", color: "#ffd43b", value: (f) => s0(f).rudder.angle },
    { label: "heel", color: "#b98b52", value: (f) => s0(f).pose.heel },
    { label: "heel + roll", color: "#e0b97a", value: (f) => s0(f).pose.heel + (s0(f).pose.roll ?? 0), dash: [2, 2] },
    { label: "pitch", color: "#63e6be", value: (f) => s0(f).pose.pitch ?? 0, dash: [1, 2] },
    { label: "leeway", color: "#9775fa", value: (f) => s0(f).motion.leewayDeg },
  ] },
  { title: "Drive, side (kN) · stress ×100", series: [
    { label: "drive", color: "#ffffff", value: (f) => s0(f).forces.sails.x / 1000 },
    { label: "side", color: "#4dabf7", value: (f) => s0(f).forces.sails.y / 1000 },
    { label: "stress", color: "#ff6b6b", value: (f) => Math.max(0, ...s0(f).sections.map((x) => x.stress)) * 100 },
  ] },
];

export interface Charts { update(history: Frame[], cursorT: number | null): void; resize(): void }

export function createCharts(el: HTMLElement, onSeek: (t: number) => void): Charts {
  let marker: number | null = null;
  const plots = CHARTS.map((def) => {
    const box = document.createElement("div");
    el.appendChild(box);
    const opts: uPlot.Options = {
      title: def.title,
      width: box.clientWidth || 300,
      height: 150,
      cursor: { sync: { key: "god-view" } },
      legend: { live: true },
      scales: { x: { time: false }, ...(def.range ? { y: { range: def.range } } : {}) },
      axes: [
        { stroke: "#8aa3b3", grid: { stroke: "#1f3b50" }, values: (_u, ticks) => ticks.map((t) => clock(t)) },
        { stroke: "#8aa3b3", grid: { stroke: "#1f3b50" }, size: 40 },
      ],
      series: [{ label: "t" }, ...def.series.map((s) => ({ label: s.label, stroke: s.color, width: 1.4, dash: s.dash, spanGaps: false }))],
      hooks: {
        draw: [(u) => {
          if (marker === null) return;
          const x = u.valToPos(marker, "x", true);
          const ctx = u.ctx;
          ctx.save();
          ctx.strokeStyle = "#ffd166";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x, u.bbox.top);
          ctx.lineTo(x, u.bbox.top + u.bbox.height);
          ctx.stroke();
          ctx.restore();
        }],
      },
    };
    const plot = new uPlot(opts, [[], ...def.series.map(() => [])] as uPlot.AlignedData, box);
    plot.over.addEventListener("click", () => {
      const idx = plot.cursor.idx;
      const xs = plot.data[0];
      if (idx !== null && idx !== undefined && xs[idx] !== undefined) onSeek(xs[idx]!);
    });
    return { def, plot, box };
  });

  let lastLen = -1, lastT = NaN;
  return {
    update(history, cursorT) {
      marker = cursorT;
      const end = history.at(-1)?.t ?? NaN;
      if (history.length !== lastLen || end !== lastT) {
        lastLen = history.length;
        lastT = end;
        const t = history.map((f) => f.t);
        for (const { def, plot } of plots) {
          plot.setData([t, ...def.series.map((s) => history.map((f) => s.value(f)))] as uPlot.AlignedData);
        }
      } else for (const { plot } of plots) plot.redraw(false, false);
    },
    resize() {
      for (const { plot, box } of plots) plot.setSize({ width: box.clientWidth, height: 150 });
    },
  };
}

/** Game time as the ship's clock (the game opens at 08:00). */
export function clock(t: number): string {
  const s = Math.floor(t) + 8 * 3600;
  const h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
