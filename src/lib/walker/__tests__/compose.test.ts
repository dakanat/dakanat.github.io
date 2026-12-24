import { describe, it, expect } from "vitest";
import { LINE_GAP, REPEAT_DIST, SCREEN, lanes, type Placed } from "@/lib/walker/compose";
import { buildNav, roundTrip } from "@/lib/walker/nav";
import { placeProps } from "@/lib/walker/props";
import { PIECES } from "@/lib/walker/pieces";
import { TEXT, cell, isEmptyRect } from "@/lib/walker/world";
import { cvPage, seedFor } from "./page";

const WIDTHS = [390, 768, 1024, 1280, 1440, 1447, 1920, 2560, 2571, 3440, 3840];

function layout(W: number) {
  const page = cvPage(W);
  const before = { ...page.w, mask: page.w.mask.slice() };
  return { ...page, before, ...placeProps(page.w, page.rules, page.floorY, seedFor(page.w)) };
}
const area = (p: Placed) => p.piece.w * p.piece.h;

describe("composition", () => {
  it.each(WIDTHS)("%ipx: keeps every set piece and ladder off the text and off each other", (W) => {
    const { before, pieces, props } = layout(W);
    expect(pieces.length).toBeGreaterThan(5);
    for (const { piece: p, x, y } of pieces) {
      const top = p.stand === "hang" ? 2 : 0; // hanging pieces start on the rule itself
      expect(isEmptyRect(before, x, y + top, p.w, p.h - top)).toBe(true);
    }
    for (const a of pieces) {
      for (const b of pieces) {
        if (a === b) continue;
        expect(a.x >= b.x + b.piece.w || b.x >= a.x + a.piece.w || a.y >= b.y + b.piece.h || b.y >= a.y + a.piece.h).toBe(true);
      }
    }
    for (const l of props.filter((p) => p.type === "ladder")) expect(isEmptyRect(before, l.x, l.y + 2, l.w, l.h - 2)).toBe(true);
  });

  it.each(WIDTHS)("%ipx: every surface of every set piece can be reached and left again", (W) => {
    const { w, specials, pieces } = layout(W);
    const nav = buildNav(w, specials);
    const floor = nav.nodes.reduce((a, b) => (b.y > a.y ? b : a));
    const reachable = nav.nodes.filter(((set) => (n) => set.has(n.i))(roundTrip(w, nav, floor)));
    for (const { piece, x, y } of pieces) {
      for (const t of piece.tops) {
        const ok = reachable.some((n) => Math.abs(n.y - y - t.y) <= 2 && n.x >= x + t.x - 2 && n.x <= x + t.x + t.w + 2);
        expect(ok, `${piece.id} at ${x},${y}`).toBe(true);
      }
    }
  });

  it("keeps springs on rules and the floor clear of the set pieces", () => {
    for (let W = 360; W <= 1440; W += 9) {
      const { pieces, props } = layout(W);
      for (const s of props.filter((p) => p.type === "spring")) {
        const hit = pieces.filter((p) => s.x < p.x + p.piece.w && s.x + s.w > p.x && s.y < p.y + p.piece.h && s.y + s.h > p.y);
        // only the ones that are part of a piece
        for (const p of hit) expect(p.piece.springs.some((o) => Math.abs(p.x + o.x - s.x - s.w / 2) <= 1), `${W}: ${p.piece.id}`).toBe(true);
      }
    }
  });

  it("gives the same page the same layout, and other widths another one", () => {
    const ids = (W: number) => layout(W).pieces.map((p) => [p.piece.id, p.piece.mirrored, p.x, p.y]);
    expect(ids(1920)).toEqual(ids(1920));
    expect(ids(1920)).not.toEqual(ids(1921));
  });

  it.each(WIDTHS)("%ipx: never repeats a set piece nearby", (W) => {
    const { pieces } = layout(W);
    const mid = (p: Placed) => [p.x + p.piece.w / 2, p.y + p.piece.h / 2];
    for (const a of pieces) {
      for (const b of pieces) {
        if (a === b || a.piece.id !== b.piece.id) continue;
        expect(Math.hypot(mid(a)[0] - mid(b)[0], mid(a)[1] - mid(b)[1])).toBeGreaterThanOrEqual(REPEAT_DIST);
      }
    }
  });

  it.each([1440, 1920, 2560, 2571, 3440])("%ipx: leaves few large holes in the side margins", (W) => {
    const { w, rules, pieces } = layout(W);
    const margin = rules[0].x1 - 28;
    let windows = 0;
    let empty = 0;
    for (const [from, to] of [[0, margin], [W - margin, W]]) {
      for (let x = from; x + 240 <= to; x += 40) {
        for (let y = 0; y + 240 <= w.H; y += 40) {
          windows++;
          if (!pieces.some((p) => p.x < x + 240 && p.x + p.piece.w > x && p.y < y + 240 && p.y + p.piece.h > y)) empty++;
        }
      }
    }
    // Not a number to push down: some room between the scenes is wanted. Scattering blocks at random left 43% (1440) to 75% (3440) of these windows empty.
    expect(empty / windows).toBeLessThan(0.3);
  });

  it.each(WIDTHS)("%ipx: never shows the same large scene twice on one screen", (W) => {
    const large = layout(W).pieces.filter((p) => p.piece.size === "L");
    for (const a of large) for (const b of large) if (a !== b && a.piece.id === b.piece.id && a.y <= b.y) expect(b.y - a.y - a.piece.h).toBeGreaterThanOrEqual(SCREEN);
  });

  it("counts everything as wide as a large scene as large, so that rule covers it", () => {
    for (const p of PIECES) if (p.w >= 200) expect(p.size, p.id).toBe("L");
  });

  it.each(WIDTHS)("%ipx: puts no floating block and no hanging board on a line of text in the text column", (W) => {
    const { before, rules, pieces } = layout(W);
    const { x1, x2 } = rules[0];
    for (const { piece: p, x, y } of pieces) {
      if (p.stand === "ground" || x + p.w <= x1 || x >= x2) continue;
      // of a hanging piece only the board counts: the ladder has to pass the heading
      const from = p.stand === "hang" ? y + p.planks[0].y : y;
      for (let ty = from - LINE_GAP; ty < y + p.h; ty += 2) for (let tx = x1; tx < x2; tx += 2) expect(cell(before, tx, ty) === TEXT).toBe(false);
    }
  });

  it("uses larger scenes on wider pages, and on the outside", () => {
    const outer = (W: number) => {
      const { rules, pieces } = layout(W);
      const left = pieces.filter((p) => p.x + p.piece.w < rules[0].x1).sort((a, b) => a.x - b.x);
      const mean = (list: Placed[]) => list.reduce((s, p) => s + area(p), 0) / list.length;
      const half = rules[0].x1 / 2;
      return { mean: mean(left), out: mean(left.filter((p) => p.x + p.piece.w / 2 < half)), near: mean(left.filter((p) => p.x + p.piece.w / 2 >= half)) };
    };
    expect(outer(1100).mean).toBeLessThan(outer(2560).mean);
    expect(outer(2560).out).toBeGreaterThan(outer(2560).near);
    const widths = lanes(900, 0).map(([a, b]) => b - a);
    expect(widths.length).toBeGreaterThan(1);
    expect([...widths].sort((a, b) => a - b)).toEqual(widths);
    expect(lanes(60, 0)).toEqual([]);
  });

  // what the scattered layout before the set pieces put on these same pages
  it.each([[360, 113], [375, 114], [390, 113], [412, 112], [430, 122]])("%ipx: puts no more on a phone than the %i props it used to have", (W, before) => {
    const { props, pieces } = layout(W);
    expect(props.length + pieces.length).toBeLessThanOrEqual(before);
    expect(pieces.every((p) => p.piece.size === "S")).toBe(true);
  });
});
