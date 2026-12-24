/** Objects are drawn in one grey at different strengths, never in colour... */
export const ink = (a: number) => `rgba(170, 177, 188, ${a})`;

export type RGB = [number, number, number];
/** ...until the chest is opened: then colour spreads out from it (0 = grey, 1 = full colour). */
let colorAt: (x: number, y: number) => number = () => 0;
export function setColorField(fn: (x: number, y: number) => number) {
  colorAt = fn;
}
export const colorField = (x: number, y: number) => colorAt(x, y);
/** The grey `ink(a)` blended towards `rgb` by how far the colour wave has reached (x, y). */
export function paint(a: number, rgb: RGB, x: number, y: number, vivid = Math.min(0.9, a * 3 + 0.35)): string {
  const c = colorAt(x, y);
  if (c <= 0) return ink(a);
  const m = (g: number, v: number) => Math.round(g + (v - g) * c);
  return `rgba(${m(170, rgb[0])}, ${m(177, rgb[1])}, ${m(188, rgb[2])}, ${a + (vivid - a) * c})`;
}

export const HUE: Record<string, RGB> = {
  block: [205, 140, 85],
  pipe: [110, 185, 120],
  ladder: [195, 155, 105],
  spring: [225, 105, 105],
  grass: [115, 190, 105],
  bark: [160, 110, 70],
  flame: [245, 140, 60],
  flameCore: [250, 205, 90],
  cat: [215, 170, 120],
  eye: [240, 215, 110],
  heart: [240, 120, 145],
  bird: [120, 170, 235],
  firefly: [210, 245, 120],
};

export const PX = 2; // size of one "pixel" in the pixel-art sprites

/** Draws a pixel sprite whose bottom-centre sits at (x, y). Each character maps to a colour; "." is empty. */
export function sprite(g: CanvasRenderingContext2D, rows: string[], x: number, y: number, colors: Record<string, string>, flip = false) {
  const w = rows[0].length;
  const ox = Math.round(x / PX) * PX - Math.floor(w / 2) * PX;
  const oy = Math.round(y / PX) * PX - rows.length * PX;
  rows.forEach((row, r) => {
    for (let c = 0; c < w; c++) {
      const ch = row[flip ? w - 1 - c : c];
      if (ch === ".") continue;
      g.fillStyle = colors[ch];
      g.fillRect(ox + c * PX, oy + r * PX, PX, PX);
    }
  });
}
