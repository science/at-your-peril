/**
 * The sounds of the run, all made here from noise and tones: the break's roar, which side it is on, a sea rumbling as it stands up behind, the oars' beat, water
 * coming aboard, and a musket. They tell the time of the seas to an officer who is looking at the lights.
 */
import type { Run } from "../../../src/exercise/cutter/run.ts";

export interface Sound { start(): void; mute(m: boolean): void; readonly muted: boolean; hear(r: Run, looking: number, caught: boolean): void }

export function makeSound(): Sound {
  let ctx: AudioContext | null = null, out: GainNode, noise: AudioBuffer, muted = false, water = 0, shots = 0, said = 0;
  const layers: Record<string, { gain: GainNode; pan: StereoPannerNode; filter: BiquadFilterNode }> = {};
  const layer = (name: string, type: BiquadFilterType, freq: number, q: number, rate: number): void => {
    const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), p = ctx!.createStereoPanner();
    s.buffer = noise; s.loop = true; s.playbackRate.value = rate; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f).connect(g).connect(p).connect(out); s.start(0, Math.random() * 3); layers[name] = { gain: g, pan: p, filter: f };
  };
  const burst = (at: number, long: number, type: BiquadFilterType, from: number, to: number, loud: number, pan = 0): void => {
    const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), p = ctx!.createStereoPanner(), t = ctx!.currentTime + at;
    s.buffer = noise; f.type = type; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); p.pan.value = pan;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.connect(f).connect(g).connect(p).connect(out); s.start(t, Math.random() * 3, long + 0.05);
  };
  const set = (name: string, gain: number, pan: number, freq?: number): void => { const l = layers[name]!, t = ctx!.currentTime; l.gain.gain.setTargetAtTime(gain, t, 0.12); l.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.12); if (freq) l.filter.frequency.setTargetAtTime(freq, t, 0.12); };
  return {
    get muted() { return muted; },
    start() {
      if (ctx) { void ctx.resume(); return; }
      ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8;
      const squeeze = ctx.createDynamicsCompressor(); out.connect(squeeze).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const d = noise.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; }
      layer("wind", "bandpass", 320, 0.6, 0.7); layer("shore", "lowpass", 520, 0.3, 0.8); layer("astern", "lowpass", 130, 0.7, 0.55); layer("growl", "bandpass", 350, 0.9, 0.8); layer("crash", "lowpass", 1500, 0.2, 1); layer("side", "bandpass", 900, 0.8, 1.1);
    },
    mute(m) { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05); },
    hear(r, looking, caught) {
      if (!ctx) return;
      const b = r.boat, face = b.heading + looking * Math.PI;
      // Where a thing lies to his ears: -1 to 1 across him.
      const across = (x: number, y: number): number => { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy) || 1; return (dx * Math.sin(face) + dy * Math.cos(face)) / d; };
      let shore = 0, sp = 0, astern = 0, ap = 0, crash = 0, cp = 0;
      for (const c of r.seas.crests) {
        const d = c.x - b.x, inside = d < -3, gone = inside ? Math.exp((d + 3) / 4) : 1;
        if (c.broken && inside) { const g = (c.height ** 1.3 * 0.9) / (1 + Math.abs(d) / 26); shore += g; sp += g * across(c.x, 0); }
        // It is loudest as it goes under her, and dies away toward the beach in a second or two.
        if (d > -30 && d < 60) { const g = Math.max(0, c.height - 0.3) * (1 - Math.max(0, d) / 60) ** 2 * gone; if (g > astern) { astern = g; ap = across(c.x, b.y); } if (c.broken) { const k = (c.height * 1.1) / (1 + Math.abs(d) / 7) * gone; if (k > crash) { crash = k; cp = across(c.x, b.y + 4); } } }
      }
      set("wind", 0.045, 0.2); set("shore", Math.min(0.75, shore * 0.55), shore ? sp / shore : 0, 380 + 260 * Math.min(1, shore));
      set("astern", Math.min(1.5, astern * 1.9), ap * 0.8, 90 + 110 * Math.min(1, astern));
      // The same sea a little higher up, for a small speaker that has nothing below two hundred.
      set("growl", Math.min(0.75, astern * 0.95), ap * 0.8, 300 + 120 * Math.min(1, astern)); set("crash", Math.min(0.95, crash * 0.75), cp * 0.6, 700 + 1500 * Math.min(1, crash));
      set("side", Math.min(0.16, 0.05 * Math.hypot(b.vx, b.vy)), 0, 700 + 160 * Math.hypot(b.vx, b.vy));
      if (caught && !b.over) { const hard = b.stroke === "pull hard" ? 1.5 : 1; burst(0, 0.05, "bandpass", 420, 260, 0.35 * hard); burst(0.05, 0.5, "bandpass", 700, 1500, 0.15 * hard, -0.5); burst(0.07, 0.5, "bandpass", 760, 1400, 0.15 * hard, 0.5); burst(0.86, 0.045, "bandpass", 300, 210, 0.2); }
      if (b.water - water > 14) { burst(0, 0.9, "lowpass", 2600, 300, Math.min(0.9, 0.25 + (b.water - water) / 160)); water = b.water; } else if (b.water < water) water = b.water;
      const fired = r.told.filter((k) => k.startsWith("shot")).length;
      if (fired > shots) { burst(0, 0.35, "lowpass", 3200, 160, 0.7, -0.7); burst(0.42, 1.1, "lowpass", 500, 110, 0.22, 0.4); }
      shots = fired;
      if (r.said.length < said) said = 0;
      for (; said < r.said.length; said++) if (r.said[said]!.loud && r.said[said]!.who !== "you") burst(0, 0.12, "bandpass", 620, 420, 0.1);
    },
  };
}
