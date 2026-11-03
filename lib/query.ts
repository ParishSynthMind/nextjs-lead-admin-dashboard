import {
  HANDLED_STATUSES,
  STATUSES,
  TEMPERATURES,
  type Lead,
  type LeadQuery,
  type LeadStatus,
  type SortKey,
  type StatusFilter,
  type Temperature,
} from "./types";

export const PAGE_SIZE = 12;
const SORTS: SortKey[] = ["newest", "oldest", "score_desc", "score_asc"];
const STATUS_FILTERS: StatusFilter[] = ["all", "open", "handled", ...STATUSES];

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/** Turns URL search params into a safe, fully defaulted query. Anything unknown falls back to the default. */
export function parseQuery(params: RawParams): LeadQuery {
  const status = first(params.status) as StatusFilter;
  const temperature = first(params.temperature) as Temperature;
  const sort = first(params.sort) as SortKey;
  const minScore = Number.parseInt(first(params.minScore), 10);
  const page = Number.parseInt(first(params.page), 10);
  return {
    status: STATUS_FILTERS.includes(status) ? status : "open",
    temperature: TEMPERATURES.includes(temperature) ? temperature : "all",
    minScore: Number.isFinite(minScore) ? Math.min(100, Math.max(0, minScore)) : 0,
    q: first(params.q).trim().slice(0, 100),
    sort: SORTS.includes(sort) ? sort : "newest",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** The statuses a status filter matches. */
export function statusesFor(filter: StatusFilter): readonly LeadStatus[] {
  if (filter === "all") return STATUSES;
  if (filter === "handled") return HANDLED_STATUSES;
  if (filter === "open") return STATUSES.filter((s) => !HANDLED_STATUSES.includes(s));
  return [filter];
}

/** Filter, sort and page an in-memory list. Used by the demo adapter; mirrors what the Supabase adapter asks Postgres for. */
export function applyQuery(all: Lead[], query: LeadQuery, pageSize = PAGE_SIZE) {
  const allowed = statusesFor(query.status);
  const needle = query.q.toLowerCase();
  const filtered = all.filter((lead) => {
    if (!allowed.includes(lead.status)) return false;
    if (query.temperature !== "all" && lead.temperature !== query.temperature) return false;
    if (query.minScore > 0 && (lead.score ?? -1) < query.minScore) return false;
    if (needle) {
      const hay = [lead.name, lead.email, lead.company ?? "", lead.message].join(" ").toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const byDate = (a: Lead, b: Lead) => a.created_at.localeCompare(b.created_at);
  // Unscored leads always go last, whichever way the score sort runs.
  const byScore = (a: Lead, b: Lead, dir: 1 | -1) => {
    if (a.score === null && b.score === null) return byDate(b, a);
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    return (a.score - b.score) * dir || byDate(b, a);
  };
  const sorted = [...filtered].sort((a, b) => {
    switch (query.sort) {
      case "oldest":
        return byDate(a, b);
      case "score_desc":
        return byScore(a, b, -1);
      case "score_asc":
        return byScore(a, b, 1);
      default:
        return byDate(b, a);
    }
  });

  const start = (query.page - 1) * pageSize;
  return { leads: sorted.slice(start, start + pageSize), total: sorted.length, page: query.page, pageSize };
}

/** Builds a /leads URL that keeps the current filters and changes only what is passed in. */
export function leadsHref(query: LeadQuery, changes: Partial<LeadQuery> = {}): string {
  const merged = { ...query, ...changes };
  const p = new URLSearchParams();
  if (merged.status !== "open") p.set("status", merged.status);
  if (merged.temperature !== "all") p.set("temperature", merged.temperature);
  if (merged.minScore > 0) p.set("minScore", String(merged.minScore));
  if (merged.q) p.set("q", merged.q);
  if (merged.sort !== "newest") p.set("sort", merged.sort);
  if (merged.page > 1) p.set("page", String(merged.page));
  const s = p.toString();
  return s ? `/leads?${s}` : "/leads";
}

/** Where "reopen" puts a lead back: classified if Claude scored it, otherwise new. */
export function reopenStatus(lead: Pick<Lead, "temperature">): LeadStatus {
  return lead.temperature ? "classified" : "new";
}
