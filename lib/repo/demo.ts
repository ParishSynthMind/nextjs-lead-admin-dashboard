import { applyQuery } from "../query";
import { SEED_LEADS } from "../seed";
import { STATUSES, type Lead, type LeadStatus } from "../types";
import type { LeadRepository } from "./types";

/** Status changes a visitor made, keyed by lead id. */
export type DemoOverrides = Record<string, { status: LeadStatus; updated_at: string }>;

export interface OverrideStore {
  read(): DemoOverrides;
  write(overrides: DemoOverrides): void;
}

export const DEMO_COOKIE = "lead_admin_demo_state";

/** Parses the demo-state cookie defensively: unknown ids or statuses are dropped. */
export function parseOverrides(raw: string | undefined): DemoOverrides {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as Record<string, { s?: string; u?: string }>;
    const known = new Set(SEED_LEADS.map((l) => l.id));
    const out: DemoOverrides = {};
    for (const [id, v] of Object.entries(data)) {
      if (known.has(id) && STATUSES.includes(v?.s as LeadStatus) && typeof v?.u === "string") {
        out[id] = { status: v.s as LeadStatus, updated_at: v.u };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function serializeOverrides(o: DemoOverrides): string {
  return JSON.stringify(Object.fromEntries(Object.entries(o).map(([id, v]) => [id, { s: v.status, u: v.updated_at }])));
}

/**
 * Seeded demo data. Each visitor's changes live in their own cookie, so the public demo
 * can't be vandalised by one visitor for the next, and it needs no database.
 */
export class DemoRepository implements LeadRepository {
  readonly kind = "demo" as const;

  constructor(
    private readonly store: OverrideStore,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private all(): Lead[] {
    const o = this.store.read();
    return SEED_LEADS.map((l) => (o[l.id] ? { ...l, ...o[l.id] } : l));
  }

  async list(query: Parameters<LeadRepository["list"]>[0]) {
    return applyQuery(this.all(), query);
  }

  async get(id: string) {
    return this.all().find((l) => l.id === id) ?? null;
  }

  async setStatus(id: string, status: LeadStatus) {
    const lead = await this.get(id);
    if (!lead) return null;
    const o = this.store.read();
    const updated_at = this.now().toISOString();
    const seed = SEED_LEADS.find((l) => l.id === id)!;
    if (seed.status === status) delete o[id];
    else o[id] = { status, updated_at };
    this.store.write(o);
    return { ...lead, status, updated_at };
  }
}
