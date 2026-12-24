import { writeFileSync, readFileSync, existsSync, realpathSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const OUTPUT_PATH = join(__dirname, "..", "src", "data", "stats.json");

const ATCODER_URL = "https://atcoder.jp/users/akanat/history/json";
const SCHOLAR_BATCH_URL =
  "https://api.semanticscholar.org/graph/v1/paper/batch?fields=title,year,citationCount";
export const SCHOLAR_PAPER_IDS = [
  "c4c4bc0367ec099f1e00a7700332cd0bf393aa55", // Joint Optimization Framework for Learning with Noisy Labels
  "f46e053355f6cacaf14bd72caddaaeb2a91dc66a", // A Novel Perspective for Positive-Unlabeled Learning via Noisy Labels
];

// waits before each retry of a 429, which the unauthenticated Semantic Scholar API often returns
export const RETRY_DELAYS_MS = [5_000, 15_000, 30_000];

function getAtcoderColor(rating) {
  if (rating < 400) return "gray";
  if (rating < 800) return "brown";
  if (rating < 1200) return "green";
  if (rating < 1600) return "cyan";
  if (rating < 2000) return "blue";
  if (rating < 2400) return "yellow";
  if (rating < 2800) return "orange";
  return "red";
}

async function fetchJson(url, init) {
  for (let attempt = 0; ; attempt++) {
    // a stalled API should fall back to the previous stats, not hold the job
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
    if (res.ok) return res.json();
    if (res.status !== 429 || attempt >= RETRY_DELAYS_MS.length) {
      throw new Error(`${url} returned ${res.status}`);
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
  }
}

async function fetchAtcoder() {
  const history = await fetchJson(ATCODER_URL);
  if (!Array.isArray(history) || history.length === 0) {
    throw new Error("Empty AtCoder history");
  }
  const latest = history[history.length - 1];
  const rating = latest.NewRating;
  if (!Number.isInteger(rating)) throw new Error("AtCoder history has no rating");
  return { rating, color: getAtcoderColor(rating), username: "akanat" };
}

// Counts are read per paper, not per author: author records get merged and mixed with
// namesakes, which changes the ID and the totals. A missing or malformed paper fails the whole
// fetch, so the previous stats are kept.
export async function fetchScholar() {
  const found = await fetchJson(SCHOLAR_BATCH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: SCHOLAR_PAPER_IDS }),
  });
  if (!Array.isArray(found) || found.length !== SCHOLAR_PAPER_IDS.length) {
    throw new Error("Semantic Scholar did not return every paper");
  }
  // the response keeps the order of the requested IDs, with null for an unknown one
  const papers = found.map((p, i) => {
    if (!p?.paperId || !p.title || !Number.isInteger(p.citationCount)) {
      throw new Error(`Semantic Scholar returned no usable data for paper ${SCHOLAR_PAPER_IDS[i]}`);
    }
    return {
      title: p.title,
      year: p.year ?? null,
      citations: p.citationCount,
      url: `https://www.semanticscholar.org/paper/${SCHOLAR_PAPER_IDS[i]}`,
    };
  });
  // IDs merged into one record would count the same citations twice
  if (new Set(found.map((p) => p.paperId)).size !== found.length) {
    throw new Error("Semantic Scholar returned the same paper for several IDs");
  }
  papers.sort((a, b) => b.citations - a.citations);
  return {
    totalCitations: papers.reduce((sum, p) => sum + p.citations, 0),
    papers,
  };
}

// The job goes on with the old stats, so annotate the run on GitHub: a source that keeps failing
// would otherwise go unnoticed.
function warnFallback(source, err) {
  const message = `${source} fetch failed: ${err.message}, using fallback`;
  if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Stats not refreshed::${message}`);
  else console.warn(`  ${message}`);
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_STATS = {
  fetchedAt: "",
  atcoder: null,
  scholar: null,
};

export async function main(outputPath = OUTPUT_PATH) {
  console.log("Fetching stats...");
  let stats = { ...DEFAULT_STATS };

  // Load existing stats as fallback
  if (existsSync(outputPath)) {
    try {
      stats = { ...DEFAULT_STATS, ...JSON.parse(readFileSync(outputPath, "utf-8")) };
    } catch {}
  }

  // Skip fetch if last fetch was less than 1 day ago
  if (stats.fetchedAt) {
    const elapsed = Date.now() - new Date(stats.fetchedAt).getTime();
    if (elapsed < ONE_DAY_MS) {
      console.log(
        `  Last fetched ${Math.round(elapsed / 3600000)}h ago — skipping (< 24h)`
      );
      return;
    }
  }

  let atcoderOk = false;
  let scholarOk = false;

  try {
    stats.atcoder = await fetchAtcoder();
    atcoderOk = true;
    console.log(`  AtCoder rating: ${stats.atcoder.rating} (${stats.atcoder.color})`);
  } catch (err) {
    warnFallback("AtCoder", err);
  }

  try {
    stats.scholar = await fetchScholar();
    scholarOk = true;
    console.log(`  Scholar citations: ${stats.scholar.totalCitations}`);
  } catch (err) {
    warnFallback("Semantic Scholar", err);
  }

  if (atcoderOk && scholarOk) {
    stats.fetchedAt = new Date().toISOString();
    const json = JSON.stringify(stats, null, 2) + "\n";
    writeFileSync(outputPath, json);
    console.log(`Stats written to stats.json`);
  } else {
    console.warn(`Skipped writing — partial fetch (existing stats.json unchanged)`);
  }
}

// Not when imported by the tests. import.meta.main would do, but it is undefined before Node 24.2,
// where the script would silently do nothing.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(__filename)) {
  main().catch((err) => {
    console.error("Fatal error fetching stats:", err);
  });
}
