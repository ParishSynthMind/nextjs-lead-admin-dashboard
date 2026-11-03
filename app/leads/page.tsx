import Link from "next/link";
import { FilterBar } from "@/components/FilterBar";
import { LeadTable } from "@/components/LeadTable";
import { requireSession } from "@/lib/auth";
import { leadsHref, parseQuery } from "@/lib/query";
import { getRepository } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession();
  const query = parseQuery(await searchParams);
  const repo = await getRepository();
  const { leads, total, page, pageSize } = await repo.list(query);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <div className="page-head">
        <h1>Leads</h1>
        <p className="muted" data-testid="result-count">
          {total} {total === 1 ? "lead" : "leads"}
          {pages > 1 && ` (page ${page} of ${pages})`}
        </p>
      </div>
      <FilterBar key={leadsHref(query)} query={query} />
      <LeadTable leads={leads} />
      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? <Link href={leadsHref(query, { page: page - 1 })}>Previous</Link> : <span />}
          {page < pages ? <Link href={leadsHref(query, { page: page + 1 })}>Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
