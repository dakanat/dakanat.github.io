import { compose, type Placed, type Rule } from "./compose";
import type { Box } from "./dom";
import type { Nav, Special } from "./nav";
import { CELL, type Spot } from "./pieces";
import { HARD, ONEWAY, S, fillRect, isEmptyRect, type World } from "./world";

export type { Rule } from "./compose";

export interface Prop {
  type: "block" | "pipe" | "ladder" | "spring";
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0..1, set when the walker head-butts a block or bounces on a spring */
  bump: number;
}

export interface Star {
  x: number;
  y: number;
  taken: boolean;
  phase: number;
  /** the walker tried and could not reach it; it stops chasing it */
  skip?: boolean;
}

const PIPE_W = 30;
const PIPE_H = 36;
const SPRING_W = 14;
const SPRING_H = 12;

const snap = (v: number) => Math.round(v / S) * S;

export interface Layout {
  props: Prop[];
  specials: Special[];
  /** spots on set pieces where a star looks placed on purpose */
  perches: Spot[];
  /** the set pieces the props belong to (their ground and planks are drawn whole, see terrain.ts) */
  pieces: Placed[];
}

/** The page positions of one kind of thing standing on the set pieces. */
export const onPieces = (pieces: Placed[], kind: "fires" | "benches" | "cats" | "birds" | "grass" | "bushes" | "trees" | "stars"): Spot[] =>
  pieces.flatMap((p) => p.piece[kind].map((s) => ({ x: p.x + s.x, y: p.y + s.y })));

/**
 * Furnishes the empty parts of the page: pairs of linked pipes standing on rules, the set pieces
 * (see compose.ts), and springs. Writes everything solid into the world and returns the links
 * it all adds to navigation. Nothing is put on `keepClear`.
 */
export function placeProps(w: World, rules: Rule[], floorY: number, rand: () => number, keepClear: Box[] = []): Layout {
  const props: Prop[] = [];
  const specials: Special[] = [];
  const add = (type: Prop["type"], x: number, y: number, pw: number, ph: number) => props.push({ type, x, y, w: pw, h: ph, bump: 0 });
  const overlaps = (x: number, y: number, pw: number, ph: number, m: number) =>
    props.some((p) => x < p.x + p.w + m && x + pw > p.x - m && y < p.y + p.h + m && y + ph > p.y - m);
  const clear = (x: number, y: number, pw: number, ph: number) =>
    isEmptyRect(w, x, y, pw, ph) && !keepClear.some((b) => x < b.x + b.w && x + pw > b.x && y < b.y + b.h && y + ph > b.y);
  const bases = [...[...rules].sort((a, b) => a.y - b.y), { x1: 0, x2: w.W, y: floorY }];

  // pipes stand on rules or on the floor, and come in linked pairs far apart vertically
  const spots: Spot[] = [];
  for (const r of bases) {
    for (let x = snap(r.x1 + 8); x <= r.x2 - PIPE_W - 8; x += 12) {
      if (clear(x - 4, r.y - PIPE_H - 6, PIPE_W + 8, PIPE_H + 6)) spots.push({ x: x + PIPE_W / 2, y: r.y });
    }
  }
  const pipe = (s: Spot) => add("pipe", s.x - PIPE_W / 2, s.y - PIPE_H, PIPE_W, PIPE_H);
  const link = (a: Spot, b: Spot) => specials.push({ kind: "pipe", a: [a.x, a.y - PIPE_H], b: [b.x, b.y - PIPE_H] });
  const freeSpots = () => spots.filter((s) => !overlaps(s.x - PIPE_W / 2, s.y - PIPE_H, PIPE_W, PIPE_H, 40));
  const pairs = Math.max(1, Math.min(3, Math.round(w.H / 1400)));
  for (let p = 0; p < pairs; p++) {
    const free = freeSpots();
    if (free.length < 2) break;
    const a = free[Math.floor(rand() * free.length)];
    const far = free.filter((s) => Math.abs(s.y - a.y) > w.H / 3);
    if (!far.length) break;
    const b = far[Math.floor(rand() * far.length)];
    pipe(a);
    pipe(b);
    link(a, b);
  }

  const pieces = compose(w, rules, floorY, rand, [...props, ...keepClear]);
  const ends: Spot[] = [];
  for (const { piece, x, y } of pieces) {
    for (let i = 0; i < piece.earth.length; i++) {
      if (piece.earth[i]) fillRect(w, x + (i % piece.cols) * CELL, y + Math.floor(i / piece.cols) * CELL, CELL, CELL, HARD);
    }
    for (const p of piece.planks) fillRect(w, x + p.x, y + p.y, p.w, S, ONEWAY);
    for (const b of piece.blocks) add("block", x + b.x, y + b.y, CELL, CELL);
    for (const l of piece.ladders) {
      add("ladder", x + l.x, y + l.y, l.w, l.h);
      const mid = x + l.x + l.w / 2;
      specials.push({ kind: "ladder", x: mid, top: [mid, y + l.y], bottom: [mid, y + l.y + l.h] });
    }
    for (const s of piece.springs) spring(x + s.x, y + s.y);
    ends.push(...piece.pipes.map((s) => ({ x: x + s.x, y: y + s.y })));
  }
  // pipes on set pieces are linked across the page; an odd one out leads to a pipe on a rule or the floor
  ends.sort((a, b) => a.y - b.y);
  if (ends.length % 2) {
    const odd = ends.pop()!;
    const free = freeSpots().filter((s) => !pieces.some((p) => s.x > p.x - 40 && s.x < p.x + p.piece.w + 40 && s.y > p.y && s.y < p.y + p.piece.h + 60));
    if (free.length) {
      const b = free[Math.floor(rand() * free.length)];
      pipe(odd);
      pipe(b);
      link(odd, b);
    }
  }
  for (let i = 0, half = ends.length / 2; i < half; i++) {
    pipe(ends[i]);
    pipe(ends[i + half]);
    link(ends[i], ends[i + half]);
  }

  // springs on rules and the floor; landing on one bounces the walker high
  for (let i = Math.max(3, Math.round(w.H / 700)); i > 0; i--) {
    const r = bases[Math.floor(rand() * bases.length)];
    const x = snap(r.x1 + 12 + rand() * Math.max(0, r.x2 - r.x1 - 24));
    if (!clear(x - SPRING_W / 2 - 2, r.y - SPRING_H - 10, SPRING_W + 4, SPRING_H + 10)) continue;
    if (overlaps(x - SPRING_W / 2, r.y - SPRING_H, SPRING_W, SPRING_H, 10)) continue;
    // posts are only scenery, so the map does not know about them
    if (pieces.some((p) => Math.abs(p.x + p.piece.w / 2 - x) < (p.piece.w + SPRING_W) / 2 && r.y > p.y && r.y - SPRING_H < p.y + p.piece.h)) continue;
    spring(x, r.y);
  }
  function spring(x: number, y: number) {
    add("spring", x - SPRING_W / 2, y - SPRING_H, SPRING_W, SPRING_H);
    specials.push({ kind: "spring", top: [x, y - SPRING_H] });
  }

  for (const p of props) if (p.type !== "ladder") fillRect(w, p.x, p.y, p.w, p.h, HARD);
  // in random order, so the stars are not all given to the text column, which comes first
  const perches = onPieces(pieces, "stars").map((s) => ({ s, k: rand() })).sort((a, b) => a.k - b.k).map(({ s }) => s);
  return { props, specials, perches, pieces };
}

/**
 * Spreads collectible stars just above standable spots, at least `minDist` apart and never
 * over text or props. Some go on top of block structures first, so they look placed on purpose.
 */
export function placeStars(
  w: World,
  nav: Nav,
  count: number,
  rand: () => number,
  minDist = 110,
  perches: { x: number; y: number }[] = [],
  /** node indices the walker can get to and back from; stars only go there */
  allowed?: Set<number>,
): Star[] {
  const stars: Star[] = [];
  const fits = (x: number, y: number) =>
    isEmptyRect(w, x - 7, y - 7, 14, 14) && stars.every((s) => Math.hypot(s.x - x, s.y - y) >= minDist);
  const add = (x: number, y: number) => {
    if (stars.length < count && fits(x, y)) stars.push({ x, y, taken: false, phase: rand() * Math.PI * 2 });
  };
  const reachable = (x: number, y: number) => {
    if (!allowed) return true;
    const n = nav.nodes.find((m) => Math.abs(m.x - x) < 10 && Math.abs(m.y - y) < 4);
    return !!n && allowed.has(n.i);
  };
  for (const p of perches.slice(0, Math.ceil(count * 0.4))) if (reachable(p.x, p.y)) add(p.x, p.y - 12);
  const order = nav.nodes.filter((n) => !allowed || allowed.has(n.i)).map((n) => ({ n, k: rand() })).sort((a, b) => a.k - b.k);
  for (const { n } of order) add(n.x, n.y - 12);
  return stars;
}
