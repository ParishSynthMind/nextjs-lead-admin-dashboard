export const STATUSES = ["new", "classified", "contacted", "won", "lost", "spam"] as const;
export type LeadStatus = (typeof STATUSES)[number];

export const TEMPERATURES = ["Hot", "Warm", "Cold"] as const;
export type Temperature = (typeof TEMPERATURES)[number];

/** Statuses that count as "handled": someone on the team has dealt with the lead. */
export const HANDLED_STATUSES: readonly LeadStatus[] = ["contacted", "won", "lost", "spam"];

/** Same shape as the `leads` table in supabase-ai-lead-inbox. */
export interface Lead {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  message: string;
  source: string;
  status: LeadStatus;
  temperature: Temperature | null;
  score: number | null;
  reason: string | null;
  suggested_next_step: string | null;
  needs_review: boolean;
  classified_by: string | null;
  classified_at: string | null;
}

export type StatusFilter = "all" | "open" | "handled" | LeadStatus;
export type SortKey = "newest" | "oldest" | "score_desc" | "score_asc";

export interface LeadQuery {
  status: StatusFilter;
  temperature: Temperature | "all";
  minScore: number;
  q: string;
  sort: SortKey;
  page: number;
}

export interface LeadPage {
  leads: Lead[];
  total: number;
  page: number;
  pageSize: number;
}

export function isHandled(status: LeadStatus): boolean {
  return HANDLED_STATUSES.includes(status);
}
