/** What the statistics screen may claim. Without a successful copy there is no number, not a zero. */
export interface StatsRun {
  source: string;
  code: "ok" | "not-configured" | "denied" | "failed";
  okAt: string | null;
}

interface Term {
  term: string;
  domain: string;
  clicks: number;
  impressions: number;
  position: number;
}

export interface Stats {
  runs: StatsRun[];
  accounts: number;
  subscriptions: number | null;
  search: { domain: string; clicks: number; impressions: number; position: number | null }[];
  days: { day: string; clicks: number | null; users: number | null }[];
  traffic: { domain: string; users: number; views: number }[];
  queries: Term[];
  pages: Term[];
}

/** True when this source has ever delivered, so its numbers are real. */
export const connected = (runs: StatsRun[], source: "ga" | "gsc" | "stripe") =>
  runs.some((run) => (source === "gsc" ? run.source.startsWith("gsc:") : run.source === source) && run.okAt !== null);

/** Visitors of all sites together, or null when Google Analytics has not answered yet. */
export const visitors = (stats: Pick<Stats, "runs" | "traffic">) =>
  connected(stats.runs, "ga") ? stats.traffic.find((row) => row.domain === "all")?.users ?? 0 : null;
