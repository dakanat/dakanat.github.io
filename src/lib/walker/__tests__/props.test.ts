import { describe, it, expect } from "vitest";
import { buildNav } from "@/lib/walker/nav";
import { placeProps, placeStars } from "@/lib/walker/props";
import { HARD, ONEWAY, TEXT, cell, createWorld, fillRect, isEmptyRect, seeded } from "@/lib/walker/world";

function page() {
  const w = createWorld(600, 3000);
  const rules = [200, 900, 1600, 2300].map((y) => ({ x1: 0, x2: 600, y }));
  for (const r of rules) fillRect(w, r.x1, r.y, r.x2 - r.x1, 2, ONEWAY);
  // a heading, some room, then text filling the left half of each section
  for (const r of rules) {
    fillRect(w, 0, r.y + 20, 110, 14, TEXT);
    fillRect(w, 0, r.y + 120, 300, 300, TEXT);
  }
  const floorY = 2990;
  fillRect(w, 0, floorY, 600, 10, HARD);
  return { w, rules, floorY };
}

describe("placeProps", () => {
  it("hangs ladders between surfaces, never from or onto text", () => {
    const { w, rules, floorY } = page();
    const { props, specials, pieces } = placeProps(w, rules, floorY, seeded(1));
    const ladders = props.filter((p) => p.type === "ladder");
    expect(ladders.length).toBeGreaterThan(1);
    const ground = [...rules.map((r) => r.y), floorY, ...pieces.flatMap((p) => p.piece.tops.map((t) => p.y + t.y))];
    for (const l of ladders) {
      expect(ground).toContain(l.y);
      expect(ground).toContain(l.y + l.h);
    }
    expect(specials.filter((s) => s.kind === "ladder")).toHaveLength(ladders.length);
  });

  it("places linked pipes far apart and makes them solid", () => {
    const { w, rules, floorY } = page();
    const { props, specials } = placeProps(w, rules, floorY, seeded(2));
    const pipes = props.filter((p) => p.type === "pipe");
    expect(pipes.length).toBeGreaterThanOrEqual(2);
    const pair = specials.find((s) => s.kind === "pipe");
    expect(pair && pair.kind === "pipe" && Math.abs(pair.a[1] - pair.b[1])).toBeGreaterThan(1000);
    expect(cell(w, pipes[0].x + 10, pipes[0].y + 10)).toBe(HARD);
  });

  it("puts no pipe or spring on spots to keep clear either", () => {
    for (let seed = 0; seed < 20; seed++) {
      const { w, rules, floorY } = page();
      const keep = [...rules.map((r) => r.y), floorY].map((y) => ({ x: 250, y: y - 30, w: 350, h: 20 }));
      for (const p of placeProps(w, rules, floorY, seeded(seed), keep).props) {
        if (p.type === "pipe" || p.type === "spring") expect(keep.some((b) => p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y)).toBe(false);
      }
    }
  });

  it("puts nothing on spots to keep clear, such as list bullets", () => {
    const keep = [{ x: 300, y: 300, w: 300, h: 2000 }];
    const { w, rules, floorY } = page();
    const { pieces } = placeProps(w, rules, floorY, seeded(3), keep);
    expect(pieces.length).toBeGreaterThan(0);
    for (const p of pieces) expect(p.x + p.piece.w <= 300 || p.y + p.piece.h <= 300 || p.y >= 2300).toBe(true);
  });
});

describe("placeStars", () => {
  it("places up to the requested number of stars, spaced apart", () => {
    const { w, rules, floorY } = page();
    const { specials } = placeProps(w, rules, floorY, seeded(4));
    const nav = buildNav(w, specials);
    const stars = placeStars(w, nav, 12, seeded(5), 110);
    expect(stars).toHaveLength(12);
    for (const a of stars) for (const b of stars) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(110);
  });

  it("never puts a star over text or a prop", () => {
    const { w, rules, floorY } = page();
    const { specials, perches } = placeProps(w, rules, floorY, seeded(6));
    const nav = buildNav(w, specials);
    for (const s of placeStars(w, nav, 20, seeded(7), 80, perches)) {
      expect(isEmptyRect(w, s.x - 7, s.y - 7, 14, 14)).toBe(true);
    }
  });

  it("puts some stars on top of block structures", () => {
    const { w, rules, floorY } = page();
    const { specials, perches } = placeProps(w, rules, floorY, seeded(8));
    expect(perches.length).toBeGreaterThan(0);
    const nav = buildNav(w, specials);
    const stars = placeStars(w, nav, 10, seeded(9), 80, perches);
    expect(stars.some((s) => perches.some((p) => p.x === s.x && p.y - 12 === s.y))).toBe(true);
  });

});
