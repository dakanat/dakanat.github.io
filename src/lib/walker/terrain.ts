import type { Placed } from "./compose";
import { CELL, PLANK_H, type Piece } from "./pieces";
import { HUE, colorField, ink, paint, sprite, type RGB } from "./ink";
import type { Prop } from "./props";

/** Picks the fill for grey strength `a`, or for `rgb` at strength `vivid` in the colour version. */
type Pen = (a: number, rgb: RGB, vivid: number) => string;
const GREY: Pen = (a) => ink(a);
const COLOUR: Pen = (_, rgb, vivid) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${vivid})`;

/**
 * Things that never change shape are drawn once per kind onto a small canvas and copied from
 * there every frame. There is one canvas per kind and colour, however many of them are on the
 * page, so memory stays at a few MB on the widest screens.
 */
const cache = new Map<string, ImageBitmap | HTMLCanvasElement>();
let scale = 1;
/** room around a stamp for what hangs over its box; a multiple of 4 is whole pixels at 125% and 150% too */
const PAD = 8;

/** Sets the device pixels per CSS px the stamps are drawn at. */
export function setStampScale(d: number) {
  // the canvas is a whole number of pixels wide, so while resizing the ratio wavers by a hair
  if (!(d > 0) || Math.abs(d - scale) < 0.002) return; // no ratio at all while the window has no width
  scale = d;
  for (const img of cache.values()) if ("close" in img) img.close();
  cache.clear();
}

function picture(key: string, w: number, h: number, pen: Pen, draw: (g: CanvasRenderingContext2D, pen: Pen) => void) {
  const k = (pen === GREY ? "g:" : "c:") + key;
  let img = cache.get(k);
  if (!img) {
    const pw = Math.ceil((w + 2 * PAD) * scale);
    const ph = Math.ceil((h + 2 * PAD) * scale);
    // a bitmap is cheaper to copy from than a canvas, which has to be checked for changes every time
    const off = typeof OffscreenCanvas === "undefined" ? null : new OffscreenCanvas(pw, ph);
    const c = off ?? Object.assign(document.createElement("canvas"), { width: pw, height: ph });
    const g = c.getContext("2d") as CanvasRenderingContext2D;
    g.setTransform(scale, 0, 0, scale, PAD * scale, PAD * scale);
    draw(g, pen);
    img = off ? off.transferToImageBitmap() : (c as HTMLCanvasElement);
    cache.set(k, img);
  }
  return img;
}

/** Draws a cached picture with its top-left at (x, y), in the colour the page has there. */
export function stamp(g: CanvasRenderingContext2D, key: string, x: number, y: number, w: number, h: number, draw: (g: CanvasRenderingContext2D, pen: Pen) => void) {
  const c = colorField(x + w / 2, y + h / 2);
  const put = (pen: Pen) => {
    const img = picture(key, w, h, pen, draw);
    // on whole device pixels, or it comes out blurred
    g.drawImage(img, Math.round((x - PAD) * scale) / scale, Math.round((y - PAD) * scale) / scale, img.width / scale, img.height / scale);
  };
  if (c <= 0) put(GREY);
  else if (c >= 1) put(COLOUR);
  else {
    // the colour wave is passing: fade from one to the other
    g.globalAlpha = 1 - c;
    put(GREY);
    g.globalAlpha = c;
    put(COLOUR);
    g.globalAlpha = 1;
  }
}

/** The ground, planks, posts and plants of the set pieces in view. */
export function drawPieces(g: CanvasRenderingContext2D, pieces: Placed[], top: number, bottom: number) {
  for (const { piece, x, y } of pieces) {
    if (y > bottom + PAD || y + piece.h < top - PAD) continue;
    stamp(g, `piece:${piece.id}:${piece.mirrored}`, x, y, piece.w, piece.h, (c, pen) => drawPiece(c, piece, pen));
  }
}

/** Props are drawn on the canvas behind the text. Only the visible ones are drawn. */
export function drawProps(g: CanvasRenderingContext2D, props: Prop[], top: number, bottom: number) {
  g.lineWidth = 1;
  g.lineCap = "butt";
  for (const p of props) {
    if (p.y > bottom || p.y + p.h < top) continue;
    if (p.type === "spring") {
      const squashed = p.bump > 0.2;
      stamp(g, `spring:${squashed}`, p.x, p.y, p.w, p.h, (c, pen) =>
        sprite(c, squashed ? SPRING_SQUASHED : SPRING, p.w / 2, p.h, { "#": pen(0.32, [200, 200, 210], 0.9), o: pen(0.2, HUE.spring, 0.9) }),
      );
      continue;
    }
    // a few strokes are cheaper than copying a picture, so these are drawn as they are
    const { x, w, h } = p;
    const y = p.bump ? p.y - Math.sin(p.bump * Math.PI) * 5 : p.y;
    const hue = HUE[p.type];
    g.strokeStyle = p.type === "ladder" ? paint(0.14, hue, x, p.y, 0.6) : paint(0.12, hue, x, p.y, 0.75);
    g.beginPath();
    if (p.type === "ladder") {
      g.moveTo(x + 1.5, y);
      g.lineTo(x + 1.5, y + h);
      g.moveTo(x + w - 1.5, y);
      g.lineTo(x + w - 1.5, y + h);
      for (let r = 7; r < h - 2; r += 8) {
        g.moveTo(x + 1, y + r + 0.5);
        g.lineTo(x + w - 1, y + r + 0.5);
      }
    } else {
      g.fillStyle = paint(0.03, hue, x, p.y, 0.35);
      if (p.type === "block") {
        g.fillRect(x, y, w, h);
        g.rect(x + 0.5, y + 0.5, w - 1, h - 1);
        g.rect(x + 4.5, y + 4.5, w - 9, h - 9);
      } else {
        g.fillRect(x + 3, y + 8, w - 6, h - 8);
        g.fillRect(x, y, w, 8);
        g.rect(x + 3.5, y + 8.5, w - 7, h - 9);
        g.rect(x + 0.5, y + 0.5, w - 1, 8);
        g.moveTo(x + 9.5, y + 11);
        g.lineTo(x + 9.5, y + h - 3);
      }
    }
    g.stroke();
  }
}

// a coil between a top plate and a base, plus a squashed frame for the bounce
const SPRING = ["#######", ".o...o.", "..#.#..", ".o...o.", "..#.#..", "#######"];
const SPRING_SQUASHED = ["#######", ".o#o#o.", "#######"];

/** A fixed pseudo-random number in 0..1 for a cell, so details stay put. */
const speck = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const SOIL: RGB = [168, 116, 86];
const WOOD: RGB = [205, 150, 95];

function drawPiece(g: CanvasRenderingContext2D, p: Piece, pen: Pen) {
  for (const s of p.trees) sprite(g, TREE, s.x, s.y, foliage(pen));
  for (const s of p.bushes) sprite(g, BUSH, s.x, s.y, foliage(pen));
  g.fillStyle = pen(0.13, WOOD, 0.4);
  for (const s of p.posts) g.fillRect(s.x - 1, s.y, 2, s.h);
  drawEarth(g, p, pen);
  for (const b of p.planks) {
    g.fillStyle = pen(0.1, WOOD, 0.5);
    g.fillRect(b.x, b.y, b.w, PLANK_H);
    g.fillStyle = pen(0.16, WOOD, 0.45);
    g.fillRect(b.x, b.y, b.w, 1);
    // the gaps between the boards
    for (let x = b.x + CELL; x < b.x + b.w; x += CELL) g.clearRect(x, b.y + 1, 1, PLANK_H - 1);
  }
}

/**
 * Earth cells grow together into one landform: only edges facing the open are drawn. Tops carry
 * a lip of turf, undersides crumble away, and the inside stays almost empty.
 */
function drawEarth(g: CanvasRenderingContext2D, p: Piece, pen: Pen) {
  const at = (c: number, r: number) => c >= 0 && c < p.cols && r >= 0 && r < p.rows && p.earth[r * p.cols + c];
  // ground pieces run into the rule or floor they stand on, so they have no underside
  const under = (c: number, r: number) => at(c, r + 1) || (p.stand === "ground" && r === p.rows - 1);
  for (let r = 0; r < p.rows; r++) {
    for (let c = 0; c < p.cols; c++) {
      if (!at(c, r)) continue;
      const x = c * CELL;
      const y = r * CELL;
      const fade = 1 - (0.55 * r) / p.rows; // lighter at the top, sinking into the dark below
      const [up, down, left, right] = [at(c, r - 1), under(c, r), at(c - 1, r), at(c + 1, r)];
      g.fillStyle = pen(0.055 * fade, SOIL, 0.36 * fade);
      g.fillRect(x, y, CELL, CELL);
      g.fillStyle = pen(0.14, SOIL, 0.5);
      if (!left) g.fillRect(x, y, 1, CELL);
      if (!right) g.fillRect(x + CELL - 1, y, 1, CELL);
      if (!down) {
        g.fillRect(x, y + CELL - 1, CELL, 1);
        // rounded corners, and here and there a crumb of earth or a root hanging down
        if (!left) g.clearRect(x, y + CELL - 3, 3, 3);
        if (!right) g.clearRect(x + CELL - 3, y + CELL - 3, 3, 3);
        const k = speck(c, r);
        if (left && right && k < 0.45) g.fillRect(x + 2 + Math.floor(k * 20), y + CELL, 2, 2 + Math.floor(k * 9));
      }
      if (up && speck(c + 7, r) < 0.28) {
        g.fillStyle = pen(0.07, SOIL, 0.4);
        g.fillRect(x + 4, y + 4 + Math.floor(speck(r, c) * 6), 4, 2);
        if (speck(r + 3, c) < 0.5) g.fillRect(x + 10, y + 9, 2, 2);
      }
      if (up) continue;
      const x0 = left ? x : x - 2;
      const x1 = right ? x + CELL : x + CELL + 2;
      g.fillStyle = pen(0.1, HUE.grass, 0.45);
      g.fillRect(x0, y, x1 - x0, 4);
      for (let k = 0; k < CELL; k += 4) if (speck(c * 4 + k, r + 11) < 0.4) g.fillRect(x + k, y + 4, 2, 2);
      g.fillStyle = pen(0.2, HUE.grass, 0.6);
      g.fillRect(x0, y, x1 - x0, 1);
    }
  }
}

const foliage = (pen: Pen) => ({ "#": pen(0.1, HUE.grass, 0.42), o: pen(0.19, HUE.grass, 0.7), t: pen(0.15, HUE.bark, 0.65) });
const BUSH = [
  "....oo......",
  "..oo##oo....",
  ".o######o...",
  "o###o####oo.",
  "############",
  "##o####o####",
  "############",
  ".##########.",
];
const TREE = [
  ".....oooo.....",
  "...oo####oo...",
  "..o########o..",
  ".o###o######o.",
  ".############.",
  "o######o#####o",
  "##############",
  "###o######o###",
  "##############",
  ".############.",
  "..###o#####...",
  "....##tt#.....",
  "......tt......",
  "......tt......",
  "......tt......",
  "......tt......",
  "......tt......",
  "......tt......",
  ".....tttt.....",
];
