import type { Lead, LeadPage, LeadQuery, LeadStatus } from "../types";

/** Everything the screens need from a data source. Two implementations: demo (seeded) and Supabase. */
export interface LeadRepository {
  readonly kind: "demo" | "supabase";
  list(query: LeadQuery): Promise<LeadPage>;
  get(id: string): Promise<Lead | null>;
  setStatus(id: string, status: LeadStatus): Promise<Lead | null>;
}

export class DataSourceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataSourceError";
  }
}
