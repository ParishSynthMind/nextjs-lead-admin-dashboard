import { PAGE_SIZE, statusesFor } from "../query";
import { STATUSES, type Lead, type LeadQuery, type LeadStatus } from "../types";
import { DataSourceError, type LeadRepository } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Characters that have meaning inside a PostgREST or=(...) filter or an ilike pattern. */
export function sanitizeSearch(q: string): string {
  return q.replace(/[,()*%\\"]/g, " ").replace(/\s+/g, " ").trim();
}

/** Builds the PostgREST query string for a list request. Exported so tests can check it exactly. */
export function buildListParams(query: LeadQuery, pageSize = PAGE_SIZE): URLSearchParams {
  const p = new URLSearchParams();
  p.set("select", "*");
  if (query.status !== "all") p.set("status", `in.(${statusesFor(query.status).join(",")})`);
  if (query.temperature !== "all") p.set("temperature", `eq.${query.temperature}`);
  if (query.minScore > 0) p.set("score", `gte.${query.minScore}`);
  const q = sanitizeSearch(query.q);
  if (q) {
    const pat = `*${q}*`;
    p.set("or", `(name.ilike.${pat},email.ilike.${pat},company.ilike.${pat},message.ilike.${pat})`);
  }
  const order = {
    newest: "created_at.desc",
    oldest: "created_at.asc",
    score_desc: "score.desc.nullslast,created_at.desc",
    score_asc: "score.asc.nullslast,created_at.desc",
  }[query.sort];
  p.set("order", order);
  p.set("limit", String(pageSize));
  p.set("offset", String((query.page - 1) * pageSize));
  return p;
}

/**
 * Reads and updates the `leads` table from supabase-ai-lead-inbox through PostgREST.
 * Runs on the server only, with the service role key: RLS there blocks every read by the anon key,
 * so the key must never reach the browser.
 */
export class SupabaseRepository implements LeadRepository {
  readonly kind = "supabase" as const;

  constructor(
    private readonly url: string,
    private readonly serviceKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    if (!url || !serviceKey) throw new DataSourceError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  }

  private async call(path: string, init: RequestInit = {}): Promise<Response> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.url.replace(/\/$/, "")}/rest/v1/${path}`, {
        ...init,
        cache: "no-store",
        headers: {
          apikey: this.serviceKey,
          Authorization: `Bearer ${this.serviceKey}`,
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
        signal: AbortSignal.timeout(8000),
      });
    } catch (err) {
      throw new DataSourceError(`Could not reach Supabase: ${(err as Error).name}`);
    }
    if (!res.ok) throw new DataSourceError(`Supabase returned ${res.status}`);
    return res;
  }

  async list(query: LeadQuery) {
    const res = await this.call(`leads?${buildListParams(query)}`, { headers: { Prefer: "count=exact" } });
    const leads = (await res.json()) as Lead[];
    // Content-Range looks like "0-11/30" or "*/0".
    const total = Number(res.headers.get("content-range")?.split("/")[1] ?? leads.length);
    return { leads, total: Number.isFinite(total) ? total : leads.length, page: query.page, pageSize: PAGE_SIZE };
  }

  async get(id: string) {
    if (!UUID.test(id)) return null;
    const res = await this.call(`leads?select=*&id=eq.${id}`);
    const rows = (await res.json()) as Lead[];
    return rows[0] ?? null;
  }

  async setStatus(id: string, status: LeadStatus) {
    if (!UUID.test(id) || !STATUSES.includes(status)) return null;
    const res = await this.call(`leads?id=eq.${id}`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status }),
    });
    const rows = (await res.json()) as Lead[];
    return rows[0] ?? null;
  }
}
