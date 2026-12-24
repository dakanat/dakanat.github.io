/**
 * Hand-built set pieces: little scenes that are placed whole. Each one is drawn as text, one
 * character per 16px cell:
 *
 *   #  earth: solid ground; neighbouring cells merge into one landform
 *   o  loose block: solid, hops when the walker bumps its head on it
 *   =  plank: a thin board that can be jumped up through
 *   |  post holding up a plank (scenery)
 *   H  ladder, from the plank (or rule) above it down to whatever is below
 *   P  pipe, two cells wide (the P is its left cell) and a bit over two tall
 *
 * and things standing on the cell below them:
 *
 *   S spring   F campfire   B bench   C cat   V bird   w grass
 *   T bush     Y tree       * a good spot for a star
 */
export const CELL = 16;

export type Size = "S" | "M" | "L";

/** Something standing at (x, y): x is its middle, y the ground under it. */
export interface Spot {
  x: number;
  y: number;
}

interface Box extends Spot {
  w: number;
  h: number;
}

/** A set piece with every part worked out in px from its top-left corner. */
export interface Piece {
  id: string;
  size: Size;
  /** in open space, standing on a rule or the floor, or hanging from a rule */
  stand: "float" | "ground" | "hang";
  mirrored: boolean;
  w: number;
  h: number;
  cols: number;
  rows: number;
  /** which cells are earth, row by row */
  earth: boolean[];
  /** every stretch the walker can stand on */
  tops: { x: number; y: number; w: number }[];
  planks: { x: number; y: number; w: number }[];
  posts: { x: number; y: number; h: number }[];
  ladders: Box[];
  blocks: Spot[];
  springs: Spot[];
  pipes: Spot[];
  bushes: Spot[];
  trees: Spot[];
  fires: Spot[];
  benches: Spot[];
  cats: Spot[];
  birds: Spot[];
  grass: Spot[];
  stars: Spot[];
}

export const LADDER_W = 14;
/** how thick a plank is drawn */
export const PLANK_H = 5;

type Template = [id: string, size: Size, stand: Piece["stand"], art: string];

const TEMPLATES: Template[] = [
  // ---- small: these also go into the gaps between the text ----
  ["islet", "S", "float", `
.w.*.
#####
.##..`],
  ["stones", "S", "float", `
....*
....o
..o..
o....`],
  ["row", "S", "float", `
.*..
oooo`],
  ["trough", "S", "float", `
V...
o..o
.oo.`],
  ["ledge", "S", "float", `
.V...
===##
...##
...#.`],
  ["pad", "S", "float", `
.S.w
####
..##`],
  ["swing", "S", "float", `
*..
===
|.|
===`],
  ["stairs", "S", "ground", `
..*
..#
.##
###`],
  ["stack", "S", "ground", `
*.
o.
oo`],
  ["knoll", "S", "ground", `
.w*.
.##.
####`],
  ["lookout", "S", "ground", `
*...
====
|.H|
|.H|
|.H|`],
  ["table", "S", "ground", `
.V..
====
|..|`],
  ["shelf", "S", "hang", `
.H..
.H..
.H..
====`],
  ["loft", "S", "hang", `
..H
..H
..H
..H
..H
===`],

  // ---- medium: side margins only from here on ----
  ["garden", "M", "float", `
T...B...w.
##########
.########.
...######.
.....##...`],
  ["catsteps", "M", "float", `
.......w*.
......####
.C...w####
##########
.#########
...####.#.
....##....`],
  ["bounce", "M", "float", `
.*.V...
.=====.
.......
.......
.......
.......
w.S..wT
#######
.######
..##.#.`],
  ["pipehill", "M", "float", `
..........
..........
.P....w*..
##########
#########.
.###.###..
..#.......`],
  ["twins", "M", "float", `
.w*......
####.....
####..V..
.##===###
..#...###
.......#.`],
  ["orchard", "M", "float", `
.........
.........
Y..w..Y..
#########
.#######.
..#####..
...##....`],
  ["gate", "M", "float", `
...*....
.======.
.|....|.
w|.C..|.
########
#######.
.##..#..`],
  ["climb", "M", "float", `
.......*..
......====
..........
..V.......
====......
..........
......C...
.....=====
..........
..w.T.....
#######...
.#####....
..#.#.....`],

  // ---- large: scenes of their own, for the outer lanes ----
  ["bridge", "L", "float", `
w*...........w.
###===.===..###
###..........##
.#............#`],
  ["scaffold", "L", "float", `
...C......*......
.=============...
.|...H.......|...
.|...H.......|...
.|...H.......|...
.|.w.H..B..w.|..T
#################
.################
..#############..
....####.#####...
.....#.....#.....`],
  ["camp", "L", "float", `
................
................
Y..w....F....w.Y
################
###############.
..############..
....########....
......##........`],
  ["terraces", "L", "float", `
.............T..
............####
.......w..*.####
......##########
.C...w##########
################
.##############.
...####..#####..
....#.....##....`],
  ["hollow", "L", "float", `
.w..T.....w*..
##############
##............
##............
##.....F....w.
##############
#############.
.###..######..
..#.....##....`],
  ["cellar", "L", "float", `
.T.w.......*w..
#####==########
##...H.......##
##...H.......##
##.w.H...F...##
###############
.##############
..#####..####..
....##....#....`],
  ["ruins", "L", "float", `
..*..........
oooo.....oo..
|..|.....|...
|..|.o...|...
|w.|.oo..|wV.
#############
############.
.#########...
...####......`],
  ["spire", "L", "float", `
....*....
..=====..
..|.H.|..
..|.H.|..
.=======.
.|..H..|.
.|..H..|.
w|..H..|T
#########
#########
.###.###.
..#...#..`],
  ["islands", "L", "float", `
.............w*..
T.w..........####
#####.......#####
#####=======#####
.###.|.....|.###.
..#...........#..`],
  ["cascade", "L", "float", `
.wT..............
#####............
#####==..........
.###...==..C..w..
..#......########
.........########
..........###.##.
...........#.....`],
  ["harbour", "L", "float", `
.................
.................
.P.....B..w....V.
###########======
##########.|..|..
.########..|..|..
..##.###...|.....
......#..........`],
  ["grove", "L", "float", `
................
..........T..w..
.........#######
.Y...w..Y#######
################
.##############.
...##########...
.......####.....`],
  ["pillars", "L", "float", `
.........w*......
........####.....
.V......####.....
###.....####..C..
###..==.####.####
###.....###..####
.##.....###...##.
.#.......##...#..
.........#.......`],
  ["homestead", "L", "ground", `
..........*......
........====.....
........|H.|.....
........|H.|w..T.
Y..F.############
#################`],
  ["mesa", "L", "ground", `
......V.*.......
.....#####......
...w.#####.w....
..##########..C.
..##############
################`],
];


function parse([id, size, stand, art]: Template): Piece {
  const lines = art.split("\n").slice(1).map((l) => l.trimEnd());
  const cols = Math.max(...lines.map((l) => l.length));
  const rows = lines.length;
  const at = (c: number, r: number) => lines[r]?.[c] ?? ".";
  const piece: Piece = {
    id, size, stand, mirrored: false, cols, rows, w: cols * CELL, h: rows * CELL, earth: [], tops: [],
    planks: [], posts: [], ladders: [], blocks: [], springs: [], pipes: [], bushes: [], trees: [],
    fires: [], benches: [], cats: [], birds: [], grass: [], stars: [],
  };
  const standing: Record<string, Spot[]> = {
    S: piece.springs, F: piece.fires, B: piece.benches, C: piece.cats, V: piece.birds,
    w: piece.grass, T: piece.bushes, Y: piece.trees, "*": piece.stars,
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = at(c, r);
      const x = c * CELL;
      const y = r * CELL;
      piece.earth.push(ch === "#");
      if (ch === "o") piece.blocks.push({ x, y });
      else if (ch === "P") piece.pipes.push({ x: x + CELL, y: y + CELL });
      else if (ch in standing) standing[ch].push({ x: x + CELL / 2, y: y + CELL });
      // runs of the same character along a row or down a column make up one part
      else if (ch === "=" && at(c - 1, r) !== "=") {
        let n = 1;
        while (at(c + n, r) === "=") n++;
        piece.planks.push({ x, y, w: n * CELL });
      } else if ((ch === "|" || ch === "H") && at(c, r - 1) !== ch) {
        let n = 1;
        while (at(c, r + n) === ch) n++;
        const reach = at(c, r - 1) === "=" ? CELL : 0;
        if (ch === "|") piece.posts.push({ x: x + CELL / 2, y: y - reach, h: n * CELL + reach });
        // the ladder leans on the board above it, so it reaches up to that board's top
        else piece.ladders.push({ x: x + 1, y: y - reach, w: LADDER_W, h: n * CELL + reach });
      }
    }
  }
  const solid = (c: number, r: number) => "#o".includes(at(c, r));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const top = (k: number) => at(k, r) === "=" || (solid(k, r) && !solid(k, r - 1));
      if (!top(c) || (c && top(c - 1))) continue;
      let n = 1;
      while (c + n < cols && top(c + n)) n++;
      piece.tops.push({ x: c * CELL, y: r * CELL, w: n * CELL });
    }
  }
  return piece;
}

function mirror(p: Piece): Piece {
  const spots = (list: Spot[]) => list.map((s) => ({ x: p.w - s.x, y: s.y }));
  const boxes = <T extends { x: number; w: number }>(list: T[]) => list.map((b) => ({ ...b, x: p.w - b.x - b.w }));
  return {
    ...p,
    mirrored: true,
    earth: p.earth.map((_, i) => p.earth[i - (i % p.cols) + p.cols - 1 - (i % p.cols)]),
    tops: boxes(p.tops),
    planks: boxes(p.planks),
    ladders: boxes(p.ladders),
    posts: p.posts.map((s) => ({ ...s, x: p.w - s.x })),
    blocks: p.blocks.map((b) => ({ x: p.w - b.x - CELL, y: b.y })),
    springs: spots(p.springs), pipes: spots(p.pipes), bushes: spots(p.bushes), trees: spots(p.trees),
    fires: spots(p.fires), benches: spots(p.benches), cats: spots(p.cats), birds: spots(p.birds),
    grass: spots(p.grass), stars: spots(p.stars),
  };
}

/** Every set piece, as drawn above. */
export const PIECES: Piece[] = TEMPLATES.map(parse);
const MIRRORED = new Map(PIECES.map((p) => [p.id, mirror(p)]));
export const mirrored = (p: Piece): Piece => (p.mirrored ? p : MIRRORED.get(p.id)!);
