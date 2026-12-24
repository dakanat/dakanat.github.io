import { jumpReach } from "./nav";
import { PIECES, PLANK_H, mirrored, type Piece, type Size } from "./pieces";
import { S, TEXT, isEmptyRect, standable, type World } from "./world";

/** A horizontal rule (section border) the walker can stand on. */
export interface Rule {
  x1: number;
  x2: number;
  y: number;
}

/** A set piece on the page; (x, y) is its top-left corner. */
export interface Placed {
  piece: Piece;
  x: number;
  y: number;
}

/**
 * How far apart two surfaces may be for the walker to count on jumping between them, edge to
 * edge; also limited by what a jump covers at that height difference (see jumpReach).
 */
const REACH_X = 160;
const REACH_Y = 240;
/** Clear space kept between a side margin's pieces and the text column, and the page edge. */
const TEXT_GAP = 28;
const EDGE_GAP = 12;
/** One screenful: the same large scene never shows up twice within it, on either side of the text. */
export const SCREEN = 1440;
/** What floats or hangs in the text column stays this far above and below every line of text. */
export const LINE_GAP = 6;
/** Pieces among the text stay at least this far apart (centre to centre). */
const COLUMN_GAP = 140;
/** Margins narrower than this stay empty. */
const MIN_MARGIN = 84;
/** The same set piece never comes back within this distance (centre to centre)... */
export const REPEAT_DIST = 640;
/** ...and stays further away than this as long as there is something else to put. */
const VARIETY_DIST = 1300;

const snap = (v: number) => Math.round(v / S) * S;
type Top = Rule;

const topsOf = (p: Placed): Top[] => p.piece.tops.map((t) => ({ x1: p.x + t.x, x2: p.x + t.x + t.w, y: p.y + t.y }));
const reaches = (a: Top, b: Top) => {
  const dx = Math.max(0, a.x1 - b.x2, b.x1 - a.x2);
  const dy = Math.abs(a.y - b.y);
  // some slack, as jumps start and land at sampled points and not on the very edge
  return dx <= Math.min(REACH_X, jumpReach(dy) - 16) && dy <= REACH_Y;
};
const centreDist = (a: Placed, b: Placed) =>
  Math.hypot(a.x + a.piece.w / 2 - b.x - b.piece.w / 2, a.y + a.piece.h / 2 - b.y - b.piece.h / 2);

/** Left and right edge of the text: the section rules span exactly that. */
export function textColumn(w: World, rules: Rule[]): [number, number] {
  if (!rules.length) return [0, w.W];
  return [Math.min(...rules.map((r) => r.x1)), Math.max(...rules.map((r) => r.x2))];
}

/**
 * Splits a side margin into lanes, from the text outwards. Each lane is wider than the one
 * before it, so a wider page gets larger scenes on the outside and not just more of them.
 */
export function lanes(from: number, to: number): [number, number][] {
  const width = Math.abs(to - from);
  if (width < MIN_MARGIN) return [];
  const widths: number[] = [];
  let sum = 0;
  for (let next = 180; !widths.length || sum + next <= width * 1.08; next += 95) {
    widths.push(next);
    sum += next;
  }
  const dir = Math.sign(to - from);
  let x = from;
  return widths.map((lw) => {
    const end = x + (dir * lw * width) / sum;
    const lane: [number, number] = [Math.min(x, end), Math.max(x, end)];
    x = end;
    return lane;
  });
}

/** How often each size turns up in a lane of the given width: small beside the text, large on the outside. */
function sizeMix(width: number): Record<Size, number> {
  if (width < 230) return { S: 3, M: 1.2, L: 0 };
  if (width < 330) return { S: 1, M: 2.4, L: 1.6 };
  return { S: 0.4, M: 1.6, L: 3.2 };
}

/**
 * Lays the set pieces out over the page: a few small ones in the gaps of the text column, and
 * scenes flowing down the lanes of the side margins with uneven pauses between them. `blocked`
 * are boxes already in use. Everything placed can be reached by jumping from a rule or the floor.
 */
export function compose(
  w: World,
  rules: Rule[],
  floorY: number,
  rand: () => number,
  blocked: { x: number; y: number; w: number; h: number }[] = [],
): Placed[] {
  const placed: Placed[] = [];
  const uses = new Map<string, number>();
  const floor: Rule = { x1: 0, x2: w.W, y: floorY };

  const free = (x: number, y: number, pw: number, ph: number, m: number) => {
    const hits = (b: { x: number; y: number; w: number; h: number }) =>
      x < b.x + b.w + m && x + pw > b.x - m && y < b.y + b.h + m && y + ph > b.y - m;
    return !blocked.some(hits) && !placed.some((p) => hits({ x: p.x, y: p.y, w: p.piece.w, h: p.piece.h }));
  };
  const fits = ({ piece, x, y }: Placed) => {
    const above = piece.stand === "hang" ? -S : 10;
    const below = piece.stand === "ground" ? 0 : 10;
    if (!isEmptyRect(w, x - 8, y - above, piece.w + 16, piece.h + above + below)) return false;
    return free(x, y, piece.w, piece.h, 20);
  };
  const add = (p: Placed) => {
    placed.push(p);
    uses.set(p.piece.id, (uses.get(p.piece.id) ?? 0) + 1);
  };
  const repeats = (p: Placed, dist = REPEAT_DIST) => placed.some((q) => q.piece.id === p.piece.id && centreDist(p, q) < dist);
  const twiceOnScreen = (p: Placed) =>
    placed.some((q) => q.piece.id === p.piece.id && Math.max(p.y - q.y - q.piece.h, q.y - p.y - p.piece.h) < SCREEN);
  /** Whether any line of text, anywhere across the column, runs at the height of the box: it would read as part of that line. */
  const besideText = (y: number, h: number) => {
    for (let cy = Math.floor((y - LINE_GAP) / S); cy < Math.ceil((y + h + LINE_GAP) / S); cy++) {
      for (let cx = Math.floor(colL / S); cx < colR / S; cx++) if (w.mask[cy * w.MW + cx] === TEXT) return true;
    }
    return false;
  };
  const between = (a: number, b: number) => a + rand() * (b - a);
  /** Picks one of `list`, favouring large weights and pieces used less so far. */
  const pick = (list: Piece[], weight: (p: Piece) => number): Piece | undefined => {
    const ws = list.map((p) => weight(p) / (1 + (uses.get(p.id) ?? 0)) ** 2);
    let k = rand() * ws.reduce((a, b) => a + b, 0);
    const p = list.find((_, i) => (k -= ws[i]) < 0);
    return p && rand() < 0.5 ? mirrored(p) : p;
  };

  // ---- the text column: small pieces only, and few of them ----
  const [colL, colR] = textColumn(w, rules);
  const small = PIECES.filter((p) => p.size === "S");
  const tryColumn = (stand: Piece["stand"], count: number) => {
    const list = small.filter((p) => p.stand === stand);
    const bases = stand === "ground" ? [...rules, { x1: colL, x2: colR, y: floorY }] : rules;
    if (stand !== "float" && !bases.length) return;
    for (let tries = 0, n = 0; tries < count * 100 && n < count; tries++) {
      const piece = pick(list, () => 1)!;
      const base = bases[Math.floor(rand() * bases.length)];
      const x = snap(between(Math.max(8, colL), Math.min(w.W - 8, colR) - piece.w));
      const y = stand === "float" ? snap(between(60, floorY - 80)) : stand === "ground" ? base.y - piece.h : base.y;
      const p = { piece, x, y };
      if (repeats(p) || placed.some((q) => centreDist(p, q) < COLUMN_GAP) || !fits(p)) continue;
      // the ladder of a hanging piece starts on the rule: there must be room to step onto it
      if (stand === "hang" && !piece.ladders.every((l) => standable(w, x + l.x + l.w / 2, y) && free(x + l.x, y - 20, l.w, 20, 4))) continue;
      // its ladder has to pass the heading below the rule, but the board must not end up next to one
      if (stand === "hang" && piece.planks.some((b) => besideText(y + b.y, PLANK_H))) continue;
      if (stand === "float") {
        if (besideText(y, piece.h)) continue;
        const tops = topsOf(p);
        if (![...rules, floor, ...placed.flatMap(topsOf)].some((a) => tops.some((t) => reaches(a, t)))) continue;
      }
      add(p);
      n++;
    }
  };
  tryColumn("hang", Math.max(2, Math.round(w.H / 600)));
  tryColumn("ground", Math.max(3, Math.round(w.H / 450)));
  // with scenes in the margins the text needs less company
  const sides = [lanes(colL - TEXT_GAP, EDGE_GAP), lanes(colR + TEXT_GAP, w.W - EDGE_GAP)];
  tryColumn("float", Math.max(3, Math.round(w.H / (sides.some((s) => s.length) ? 400 : 220))));

  // ---- the side margins ----
  const column = placed.length;
  for (const side of sides) {
    side.forEach(([x0, x1], i) => {
      const width = x1 - x0;
      const mix = sizeMix(width);
      const roomy = PIECES.filter((p) => p.w <= width - 8 && p.stand !== "hang");
      // lanes start at different heights, and pieces lean left and right in turn, so no grid shows
      let y = 40 + ((i * 0.55 + rand() * 0.45) % 1) * 220;
      let lean = rand() < 0.5;
      while (y < floorY - 90) {
        const onFloor = floorY - y < 330;
        const at = (piece: Piece): Placed => ({ piece, x: (x0 + x1 - piece.w) / 2, y: onFloor ? floorY - piece.h : y });
        const options = roomy.filter(
          (p) =>
            mix[p.size] > 0 &&
            !(p.size === "L" && twiceOnScreen(at(p))) &&
            (p.stand === "ground") === onFloor &&
            y + p.h + (onFloor ? 0 : 40) <= floorY &&
            !repeats(at(p)),
        );
        // there are not enough medium ones for that on very wide pages: take what is not in view, then what is far
        const best = [options.filter((p) => !twiceOnScreen(at(p))), options.filter((p) => !repeats(at(p), VARIETY_DIST)), options];
        const piece = pick(best.find((list) => list.length) ?? [], (p) => mix[p.size]);
        if (piece) {
          const slack = width - piece.w;
          const x = snap(x0 + slack * (lean ? between(0, 0.35) : between(0.65, 1)));
          const p = { piece, x, y: onFloor ? floorY - piece.h : snap(y) };
          if (fits(p) && !repeats(p)) add(p);
          y = p.y + piece.h;
        }
        if (onFloor) break;
        lean = !lean;
        // mostly a short breath, now and then a real pause
        y += rand() < 0.2 ? between(170, 230) : i ? between(60, 130) : between(80, 170);
      }
    });
  }

  return connect(placed, column);

  /**
   * Makes sure the walker can get to everything: a margin piece out of jump range gets a small
   * stepping stone towards the nearest surface that is in range, or else is left out.
   */
  function connect(all: Placed[], from: number): Placed[] {
    const reached: Top[] = [...rules, floor, ...all.slice(0, from).flatMap(topsOf)];
    const out = all.slice(0, from);
    let left = all.slice(from);
    const stones = small.filter((p) => p.stand === "float");
    for (;;) {
      const next = left.filter((p) => topsOf(p).some((t) => reached.some((r) => reaches(r, t))));
      if (next.length) {
        out.push(...next);
        reached.push(...next.flatMap(topsOf));
        left = left.filter((p) => !next.includes(p));
        continue;
      }
      if (!left.length) return out;
      const stone = bridge(left, reached, stones);
      if (!stone) return out;
      add(stone);
      left.push(stone);
    }
  }

  function bridge(left: Placed[], reached: Top[], stones: Piece[]): Placed | null {
    for (const p of left) {
      const tops = topsOf(p);
      for (let tries = 0; tries < 40; tries++) {
        const piece = stones[Math.floor(rand() * stones.length)];
        const x = snap(between(Math.max(EDGE_GAP, p.x - 200), Math.min(w.W - EDGE_GAP, p.x + p.piece.w + 200) - piece.w));
        const stone = { piece, x, y: snap(between(Math.max(20, p.y - 260), Math.min(floorY - 60, p.y + p.piece.h + 260))) };
        const mine = topsOf(stone);
        if (!mine.some((t) => reached.some((r) => reaches(r, t))) || !mine.some((t) => tops.some((r) => reaches(r, t)))) continue;
        if (x + piece.w > colL - TEXT_GAP && x < colR + TEXT_GAP) continue; // margins only
        if (fits(stone) && !repeats(stone)) return stone;
      }
    }
    return null;
  }
}
