import { describe, it, expect } from "vitest";
import { PIECES, mirrored, type Piece } from "@/lib/walker/pieces";

const onTop = (p: Piece, x: number, y: number) => p.tops.some((t) => t.y === y && x >= t.x && x <= t.x + t.w);
const shape = (p: Piece) => JSON.stringify([p.earth, p.planks, p.blocks, p.ladders]);

describe("set pieces", () => {
  it("offers at least 15 different ones in every size, none of them just a mirror image of another", () => {
    expect(PIECES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(PIECES.map((p) => p.size))).toEqual(new Set(["S", "M", "L"]));
    expect(new Set(PIECES.map((p) => p.id)).size).toBe(PIECES.length);
    for (const a of PIECES) for (const b of PIECES) if (a !== b) expect([shape(b), shape(mirrored(b))]).not.toContain(shape(a));
  });

  it.each(PIECES.flatMap((p) => [p, mirrored(p)]).map((p) => [`${p.id}${p.mirrored ? " (mirrored)" : ""}`, p] as const))("%s: everything stands on something", (_, p) => {
    const things = [p.springs, p.pipes, p.fires, p.benches, p.cats, p.birds, p.grass, p.bushes, p.trees, p.stars].flat();
    for (const s of things) expect(onTop(p, s.x, s.y)).toBe(true);
    for (const l of p.ladders) {
      const mid = l.x + l.w / 2;
      const [top, bottom] = [l.y, l.y + l.h];
      expect(onTop(p, mid, top) || (p.stand === "hang" && top === 0)).toBe(true);
      expect(onTop(p, mid, bottom) || (p.stand === "ground" && bottom === p.h)).toBe(true);
    }
    // tall things stay inside the piece's box, which is what is kept clear of the text
    for (const s of p.trees) expect(s.y).toBeGreaterThanOrEqual(38);
    for (const s of p.pipes) expect(s.y).toBeGreaterThanOrEqual(36);
    // a star needs its spot to itself (next to it are the widths the engine reserves for decor)
    for (const [list, w] of [[p.birds, 18], [p.cats, 30], [p.benches, 34], [p.fires, 76], [p.bushes, 24], [p.trees, 28]] as const) {
      for (const s of p.stars) for (const o of list) if (o.y === s.y) expect(Math.abs(s.x - o.x)).toBeGreaterThanOrEqual(w / 2 + 9);
    }
  });
});
