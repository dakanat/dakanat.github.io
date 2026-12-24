import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { WalkerEngine } from "@/lib/walker/engine";
import { roundTrip } from "@/lib/walker/nav";
import { HARD, createWorld, fillRect } from "@/lib/walker/world";

// jsdom lays nothing out, so stand in for the rendered page: a floor and nothing else
const rasterize = vi.hoisted(() => vi.fn());
vi.mock("@/lib/walker/dom", () => ({ rasterize }));
vi.mock("@/lib/walker/nav", { spy: true });

describe("WalkerEngine.destroy", () => {
  let fontsReady: () => void;
  let idle: (() => void)[];

  beforeEach(() => {
    rasterize.mockReset().mockImplementation(() => {
      const world = createWorld(400, 400);
      fillRect(world, 0, 392, 400, 8, HARD);
      return { world, rules: [], floorY: 392, chars: [] };
    });
    idle = [];
    vi.mocked(roundTrip).mockClear();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => idle.push(cb));
    const ready = new Promise<void>((resolve) => (fontsReady = resolve));
    Object.defineProperty(document, "fonts", { value: { ready }, configurable: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, "fonts");
  });

  const create = (onStars: () => void) =>
    new WalkerEngine(document.createElement("div"), document.createElement("canvas"), document.createElement("canvas"), { onStars });

  it("rebuilds once the fonts are loaded", async () => {
    const onStars = vi.fn();
    const engine = create(onStars);
    fontsReady();
    await vi.waitFor(() => expect(onStars).toHaveBeenCalledTimes(2));
    engine.destroy();
  });

  it("does not rebuild or report stars when the fonts load after it is destroyed", async () => {
    const onStars = vi.fn();
    create(onStars).destroy();
    onStars.mockClear();
    rasterize.mockClear();
    fontsReady();
    await document.fonts.ready;
    await Promise.resolve();
    expect(rasterize).not.toHaveBeenCalled();
    expect(onStars).not.toHaveBeenCalled();
  });

  it("skips the pending star check after it is destroyed", () => {
    const engine = create(vi.fn());
    idle[0]();
    expect(roundTrip).toHaveBeenCalledTimes(1);
    engine.destroy();
    idle[0]();
    expect(roundTrip).toHaveBeenCalledTimes(1);
  });
});
