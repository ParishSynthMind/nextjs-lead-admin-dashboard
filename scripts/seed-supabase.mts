// Loads the same 30 fictional demo leads into a Supabase `leads` table (from supabase-ai-lead-inbox).
// Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed:supabase
// Upserts by id, so running it twice resets the demo leads to their starting state.
import { SEED_LEADS } from "../lib/seed.ts";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  process.exit(1);
}

const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/leads?on_conflict=id`, {
  method: "POST",
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  },
  body: JSON.stringify(SEED_LEADS),
});
if (!res.ok) {
  console.error(`Seeding failed: ${res.status} ${await res.text()}`);
  process.exit(1);
}
console.log(`Seeded ${SEED_LEADS.length} demo leads.`);
