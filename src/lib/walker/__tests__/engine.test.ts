import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { WalkerEngine } from "@/lib/walker/engine";
import { roundTripSteps } from "@/lib/walker/nav";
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
      return { world, rules: [], floorY: 392, chars: [], markers: [] };
    });
    idle = [];
    vi.mocked(roundTripSteps).mockClear();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => idle.push(cb));
    const ready = new Promise<void>((resolve) => (fontsReady = resolve));
    Object.defineProperty(document, "fonts", { value: { ready, status: "loading" }, configurable: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, "fonts");
  });

  const create = (onStars: () => void) =>
    new WalkerEngine(document.createElement("div"), document.createElement("canvas"), document.createElement("canvas"), { onStars });

  it("waits for the fonts and builds the page once", async () => {
    const onStars = vi.fn();
    const engine = create(onStars);
    expect(rasterize).not.toHaveBeenCalled();
    fontsReady();
    await vi.waitFor(() => expect(onStars).toHaveBeenCalledTimes(1));
    expect(rasterize).toHaveBeenCalledTimes(1);
    engine.destroy();
  });

  it("does not wait for slow fonts forever, and builds again when they arrive", async () => {
    vi.useFakeTimers();
    const engine = create(vi.fn());
    vi.advanceTimersByTime(1000);
    expect(rasterize).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
    fontsReady();
    await vi.waitFor(() => expect(rasterize).toHaveBeenCalledTimes(2));
    engine.destroy();
  });

  it("builds again when building the page is what makes a font load", async () => {
    Object.assign(document.fonts, { status: "loaded" });
    const engine = create(vi.fn());
    expect(rasterize).toHaveBeenCalledTimes(1);
    fontsReady();
    await document.fonts.ready;
    expect(rasterize).toHaveBeenCalledTimes(1); // no font was missing
    engine.destroy();

    const build = rasterize.getMockImplementation()!;
    rasterize.mockClear().mockImplementationOnce(() => {
      Object.assign(document.fonts, { status: "loading" });
      return build();
    });
    const late = create(vi.fn());
    await vi.waitFor(() => expect(rasterize).toHaveBeenCalledTimes(2));
    late.destroy();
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

  it("checks the stars when idle, but not after it is destroyed", () => {
    Reflect.deleteProperty(document, "fonts"); // nothing to wait for
    const kept = create(vi.fn());
    const gone = create(vi.fn());
    gone.destroy();
    idle[1]();
    expect(roundTripSteps).not.toHaveBeenCalled();
    idle[0]();
    expect(roundTripSteps).toHaveBeenCalledTimes(1);
    kept.destroy();
  });
});
