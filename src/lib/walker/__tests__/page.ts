import type { Rule } from "@/lib/walker/compose";
import { HARD, ONEWAY, TEXT, createWorld, fillRect, seeded, type World } from "@/lib/walker/world";

/** A page laid out like the CV: a text column of up to 696px in the middle, eight sections with a rule above each. */
export function cvPage(W: number, H = W < 700 ? 3960 : 2980): { w: World; rules: Rule[]; floorY: number } {
  const w = createWorld(W, H);
  const width = Math.min(696, W - 40);
  const x1 = Math.floor((W - width) / 2);
  const rand = seeded(5); // the same text whatever the page width, as on the real page
  const rules: Rule[] = [];
  const section = (H - 320) / 8;
  for (let i = 0; i < 8; i++) {
    const y = Math.round((260 + i * section) / 2) * 2;
    rules.push({ x1, x2: x1 + width, y });
    fillRect(w, x1, y, width, 2, ONEWAY);
    fillRect(w, x1, y + 26, 110, 12, TEXT);
    for (let ty = y + 74; ty < y + section - 50; ty += rand() < 0.2 ? 58 : 30) fillRect(w, x1, ty, width * (0.35 + rand() * 0.65), 14, TEXT);
  }
  fillRect(w, x1, 50, 200, 28, TEXT);
  fillRect(w, x1, 130, width * 0.6, 14, TEXT);
  const floorY = H - 8;
  fillRect(w, 0, floorY, W, 8, HARD);
  return { w, rules, floorY };
}

/** The seed the engine uses for a page. */
export const seedFor = (w: World) => seeded(w.W * 31 + Math.round(w.H / 50));
