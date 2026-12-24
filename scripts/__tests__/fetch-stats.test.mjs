// @vitest-environment node
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RETRY_DELAYS_MS, SCHOLAR_PAPER_IDS, main } from "../fetch-stats.mjs";

const OLD = JSON.stringify({ fetchedAt: "2020-01-01T00:00:00.000Z", atcoder: null, scholar: null });
const PAPERS = [
  { paperId: "a", title: "Paper A", year: 2021, citationCount: 4 },
  { paperId: "b", title: "Paper B", year: 2018, citationCount: 800 },
];

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

let dir;
let file;
let atcoder;
let scholar;
let scholarCalls;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "stats-"));
  file = join(dir, "stats.json");
  writeFileSync(file, OLD);
  scholarCalls = [];
  atcoder = [{ NewRating: 1300 }];
  vi.stubEnv("GITHUB_ACTIONS", "");
  vi.useFakeTimers();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url, init) => {
    if (url.startsWith("https://atcoder.jp/")) return json(atcoder);
    scholarCalls.push({ url, init });
    return scholar(scholarCalls.length);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true });
});

async function run() {
  const done = main(file);
  await vi.runAllTimersAsync();
  await done;
  return readFileSync(file, "utf-8");
}

describe("fetch-stats", () => {
  it("requests the papers in one call and totals only their citations", async () => {
    scholar = () => json(PAPERS);
    const stats = JSON.parse(await run());
    expect(scholarCalls).toHaveLength(1);
    expect(JSON.parse(scholarCalls[0].init.body)).toEqual({ ids: SCHOLAR_PAPER_IDS });
    expect(stats.atcoder.rating).toBe(1300);
    expect(stats.scholar).toEqual({
      totalCitations: 804,
      papers: [
        { title: "Paper B", year: 2018, citations: 800, url: `https://www.semanticscholar.org/paper/${SCHOLAR_PAPER_IDS[1]}` },
        { title: "Paper A", year: 2021, citations: 4, url: `https://www.semanticscholar.org/paper/${SCHOLAR_PAPER_IDS[0]}` },
      ],
    });
  });

  it.each([
    ["an empty list", []],
    ["the empty object of a merged author", { offset: 0, data: [] }],
    ["a missing paper", [PAPERS[0]]],
    ["an unknown paper", [PAPERS[0], null]],
    ["one paper for both IDs", [PAPERS[1], PAPERS[1]]],
    ["a paper without a citation count", [PAPERS[0], { ...PAPERS[1], citationCount: null }]],
  ])("keeps the existing file on %s", async (_, body) => {
    scholar = () => json(body);
    expect(await run()).toBe(OLD);
  });

  it("keeps the existing file when AtCoder returns no rating", async () => {
    atcoder = [{}];
    scholar = () => json(PAPERS);
    expect(await run()).toBe(OLD);
  });

  it("names the paper when none is found", async () => {
    scholar = () => json([null, null]);
    expect(await run()).toBe(OLD);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(`no usable data for paper ${SCHOLAR_PAPER_IDS[0]}`));
  });

  it("annotates the run on GitHub when a source fails", async () => {
    vi.stubEnv("GITHUB_ACTIONS", "true");
    scholar = () => json([PAPERS[0], null]);
    await run();
    expect(console.log).toHaveBeenCalledWith(expect.stringMatching(/^::warning .*Semantic Scholar fetch failed/));
  });

  it("runs when started directly", () => {
    // a copy with fresh stats, so that it stops before fetching anything
    mkdirSync(join(dir, "scripts"));
    mkdirSync(join(dir, "src", "data"), { recursive: true });
    const script = join(dir, "scripts", "fetch-stats.mjs");
    cpSync(fileURLToPath(new URL("../fetch-stats.mjs", import.meta.url)), script);
    vi.useRealTimers();
    writeFileSync(join(dir, "src", "data", "stats.json"), JSON.stringify({ fetchedAt: new Date().toISOString() }));
    expect(execFileSync(process.execPath, [script], { encoding: "utf-8" })).toContain("skipping (< 24h)");
  });

  it("retries a 429", async () => {
    scholar = (call) => (call === 1 ? json({}, 429) : json(PAPERS));
    expect(JSON.parse(await run()).scholar.totalCitations).toBe(804);
    expect(scholarCalls).toHaveLength(2);
  });

  it("gives up after a few 429s and keeps the existing file", async () => {
    scholar = () => json({}, 429);
    expect(await run()).toBe(OLD);
    expect(scholarCalls).toHaveLength(RETRY_DELAYS_MS.length + 1);
  });

  it("does not retry other errors", async () => {
    scholar = () => json({}, 500);
    expect(await run()).toBe(OLD);
    expect(scholarCalls).toHaveLength(1);
  });
});
