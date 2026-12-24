import raw from "./stats.json";

export interface ScholarPaper {
  title: string;
  year: number | null;
  citations: number;
  /** the paper's Semantic Scholar page */
  url: string;
}

export interface Stats {
  fetchedAt: string;
  atcoder: { rating: number; color: string; username: string } | null;
  /** totalCitations is the sum over papers */
  scholar: { totalCitations: number; papers: ScholarPaper[] } | null;
}

// CI rewrites stats.json right before the build, so its inferred type changes with its content
// (an empty array becomes never[]). Go through unknown, so that the content can't break the build.
const data: unknown = raw;

/** Written by scripts/fetch-stats.mjs. Import this, not stats.json. */
export const stats = data as Stats;
