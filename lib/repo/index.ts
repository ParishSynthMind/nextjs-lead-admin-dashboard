import "server-only";
import { cookies } from "next/headers";
import { DEMO_COOKIE, DemoRepository, parseOverrides, serializeOverrides, type DemoOverrides } from "./demo";
import { SupabaseRepository } from "./supabase";
import type { LeadRepository } from "./types";

export function dataSource(): "demo" | "supabase" {
  return process.env.DATA_SOURCE === "supabase" ? "supabase" : "demo";
}

/** Picks the data source from DATA_SOURCE. Called per request. */
export async function getRepository(): Promise<LeadRepository> {
  if (dataSource() === "supabase") {
    return new SupabaseRepository(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "");
  }
  const jar = await cookies();
  return new DemoRepository({
    read: () => parseOverrides(jar.get(DEMO_COOKIE)?.value),
    // Only ever called from a server action, where cookies may be set.
    write: (o: DemoOverrides) =>
      jar.set(DEMO_COOKIE, serializeOverrides(o), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 7 * 24 * 3600,
      }),
  });
}
