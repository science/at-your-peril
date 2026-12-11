/**
 * The page's own textures (docs/design/the-deck-drawn.md, "No hand-made art"): drawn once on canvases
 * by code, from a fixed seed, so the deck looks the same every time. Planks, sailcloth, gratings.
 */
import * as THREE from "three";

/** A small fixed-seed generator, for the grain and the planks' shades: the page's own, never the world's. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map<string, THREE.Texture>();
function once(key: string, make: () => THREE.Texture): THREE.Texture {
  let t = cache.get(key);
  if (!t) { t = make(); cache.set(key, t); }
  return t;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!];
}

function texture(c: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/**
 * The deck's planks: holystoned pale oak and fir, six inches wide, their seams payed with pitch, the
 * butts staggered. The texture is PLANK_TILE metres square: its u along the ship, v across.
 */
export const PLANK_TILE = 4;
export function planks(): THREE.Texture {
  return once("planks", () => {
    const [c, g] = canvas(1024, 1024);
    const r = rng(17);
    const rows = Math.round(PLANK_TILE / 0.16), rowH = 1024 / rows;
    for (let i = 0; i < rows; i++) {
      // Each row of planks in lengths, their butts staggered.
      let x = -r() * 400;
      while (x < 1024) {
        const len = 260 + r() * 220;
        const shade = 168 + r() * 26;
        g.fillStyle = `rgb(${shade}, ${shade * 0.88}, ${shade * 0.7})`;
        g.fillRect(x, i * rowH, len, rowH);
        // The grain.
        g.globalAlpha = 0.08;
        for (let k = 0; k < 6; k++) {
          g.fillStyle = r() < 0.5 ? "#5a4530" : "#fff4dc";
          g.fillRect(x, i * rowH + r() * rowH, len, 1);
        }
        g.globalAlpha = 1;
        g.fillStyle = "rgba(40, 28, 18, 0.55)";
        g.fillRect(x, i * rowH, 2, rowH);
        // The treenails at the butts.
        g.fillStyle = "rgba(70, 50, 30, 0.6)";
        g.fillRect(x + 6, i * rowH + rowH * 0.3, 3, 3);
        g.fillRect(x + 6, i * rowH + rowH * 0.65, 3, 3);
        x += len;
      }
      g.fillStyle = "rgba(25, 18, 12, 0.85)";
      g.fillRect(0, i * rowH, 1024, 2);
    }
    return texture(c);
  });
}

/** Sailcloth: the cloths two feet wide, their seams darker, a little weathering. Its u across the sail, v down it, CLOTH_TILE m square. */
export const CLOTH_TILE = 8;
export function sailcloth(): THREE.Texture {
  return once("sailcloth", () => {
    const [c, g] = canvas(512, 512);
    const r = rng(29);
    g.fillStyle = "#f3ecdb";
    g.fillRect(0, 0, 512, 512);
    // Weathering: soft blotches.
    for (let i = 0; i < 40; i++) {
      const x = r() * 512, y = r() * 512, rad = 30 + r() * 90;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, `rgba(${150 + r() * 40}, ${140 + r() * 30}, ${110 + r() * 30}, 0.08)`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const cloths = Math.round(CLOTH_TILE / 0.61), w = 512 / cloths;
    for (let i = 0; i < cloths; i++) {
      g.fillStyle = "rgba(120, 105, 80, 0.35)";
      g.fillRect(i * w, 0, 2, 512);
      g.fillStyle = "rgba(255, 255, 255, 0.25)";
      g.fillRect(i * w + 2, 0, 1, 512);
    }
    return texture(c);
  });
}

/** A grating over a hatch: oak bars crossing, dark between. */
export function grating(): THREE.Texture {
  return once("grating", () => {
    const [c, g] = canvas(128, 128);
    g.fillStyle = "#1c140c";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#b39a72";
    for (let i = 0; i < 8; i++) {
      g.fillRect(i * 16, 0, 9, 128);
      g.fillRect(0, i * 16, 128, 9);
    }
    return texture(c);
  });
}

/** The ship's side above the water: the black strakes with their seams, a little worn. Its u along the ship, v up, 8 m square. */
export function sidePlanks(): THREE.Texture {
  return once("side", () => {
    const [c, g] = canvas(512, 512);
    const r = rng(41);
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 512, 512);
    const rows = 8 / 0.25, rowH = 512 / rows;
    for (let i = 0; i < rows; i++) {
      g.fillStyle = `rgba(0, 0, 0, ${0.04 + r() * 0.06})`;
      g.fillRect(0, i * rowH, 512, rowH);
      g.fillStyle = "rgba(0, 0, 0, 0.35)";
      g.fillRect(0, i * rowH, 512, 1);
      for (let x = r() * 200; x < 512; x += 150 + r() * 150) g.fillRect(x, i * rowH, 1, rowH);
    }
    return texture(c);
  });
}

/** A torn sail's alpha: strips hanging from the head with gaps between, ragged ends and holes (white kept, black cut away). Tiled across the cloth. */
export function rags(): THREE.Texture {
  return once("rags", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const r = rng(97);
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#000";
    // Splits running down from the head, widening; ragged ends.
    for (let x = r() * 20; x < 128; x += 14 + r() * 22) {
      const w = 2 + r() * 7, top = r() * 50;
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(x + w, 128);
      g.lineTo(x - w * 0.6, 128);
      g.closePath();
      g.fill();
    }
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r() * 128, 40 + r() * 88, 2 + r() * 6, 2 + r() * 9, r() * 3, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
}

