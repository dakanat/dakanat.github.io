import { describe, it, expect } from "vitest";
import { buildNav, surfaceBelow } from "@/lib/walker/nav";
import { createWalker, interrupt, respawn, settle, type Env } from "@/lib/walker/walker";
import { HARD, bodyFree, createWorld, fillRect, groundAt } from "@/lib/walker/world";

/** A 160px high hill on a floor. */
function hill() {
  const w = createWorld(400, 600);
  fillRect(w, 0, 592, 400, 8, HARD);
  fillRect(w, 100, 200, 160, 160, HARD);
  return w;
}

describe("landforms", () => {
  it("lifts the walker right out of one that a relayout put on top of it", () => {
    const w = hill();
    const me = Object.assign(createWalker(), { x: 180, y: 350, ground: true });
    settle(me, w);
    expect(me.y).toBe(200);
    expect(bodyFree(w, me.x, me.y) && groundAt(w, me.x, me.y)).toBe(true);
  });

  it("never drops the walker in from inside one", () => {
    const w = hill();
    const under = buildNav(w, []).nodes.find((n) => n.x > 150 && n.x < 200 && n.y === 592)!;
    fillRect(w, 100, 360, 160, 120, HARD); // now reaches down to 112px above the floor
    const me = createWalker();
    respawn(me, { world: w, nav: { nodes: [under] }, rand: () => 0, view: { top: 200, bottom: 1000 } } as unknown as Env);
    expect(me.x).toBe(under.x);
    expect(me.y).toBeGreaterThan(480);
    expect(bodyFree(w, me.x, me.y)).toBe(true);
  });

  it("forgets a jump that was under way when the page changed", () => {
    const w = hill();
    const node = buildNav(w, []).nodes[0];
    const step = { to: node, type: "jump" as const, cost: 0 };
    const me = Object.assign(createWalker(), { x: 180, y: 300, ground: false, sink: 0.5, flag: { x: 9, y: 9, t: 0, fail: false }, dropFrom: 320, hurry: true, jumping: step, flight: { x0: 0, y0: 0, vx: 0, vy: 0, t: 0, T: 1 } });
    interrupt(me);
    settle(me, w);
    expect(me).toMatchObject({ y: 200, ground: false, flag: null, dropFrom: null, hurry: false, flight: null, jumping: null, climb: null, pipe: null, sink: 0 });

    const standing = Object.assign(createWalker(), { x: 180, y: 200, ground: true });
    interrupt(standing);
    expect(standing.ground).toBe(true);
  });

  it("takes a tap on one to mean its top, and a tap in the open the surface below", () => {
    const w = hill();
    const nav = buildNav(w, []);
    expect(surfaceBelow(w, nav, 180, 300)?.y).toBe(200);
    expect(surfaceBelow(w, nav, 180, 120)?.y).toBe(200);
    expect(surfaceBelow(w, nav, 180, 420)?.y).toBe(592);
  });
});
