import { stats, type ScholarPaper } from "./stats";

export const SEMANTIC_SCHOLAR_URL = "https://www.semanticscholar.org/";

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Total citations from Semantic Scholar (stats.json). */
export function totalCitations(): number | undefined {
  return stats.scholar?.totalCitations;
}

/** Citation count and page of one paper on Semantic Scholar, matched by title. */
export function scholarPaper(title: string): ScholarPaper | undefined {
  return stats.scholar?.papers.find((p) => normalize(p.title) === normalize(title));
}

/** When stats.json was fetched, as YYYY-MM-DD. */
export function statsDate(): string | undefined {
  return stats.fetchedAt ? stats.fetchedAt.slice(0, 10) : undefined;
}
