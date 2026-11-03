import Link from "next/link";
import { isHandled, type Lead } from "@/lib/types";
import { ScoreMeter, StatusBadge, TemperatureBadge } from "./Badges";
import { HandledButton } from "./HandledButton";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

export function LeadTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return (
      <div className="empty" role="status">
        <p>No leads match these filters.</p>
        <Link href="/leads">Clear filters</Link>
      </div>
    );
  }
  return (
    <ul className="lead-list" aria-label="Leads">
      {leads.map((lead) => (
        <li key={lead.id} className="lead-row" data-testid="lead-row">
          <div className="lead-main">
            <Link href={`/leads/${lead.id}`} className="lead-name">
              {lead.name}
            </Link>
            <span className="lead-company">{lead.company ?? lead.email}</span>
            <p className="lead-reason">{lead.reason ?? lead.message}</p>
          </div>
          <div className="lead-meta">
            <TemperatureBadge temperature={lead.temperature} />
            <ScoreMeter score={lead.score} />
            <StatusBadge status={lead.status} />
            {lead.needs_review && <span className="badge badge-review">Check by hand</span>}
            <span className="lead-date">{formatDate(lead.created_at)}</span>
          </div>
          <div className="lead-action">
            <HandledButton id={lead.id} handled={isHandled(lead.status)} compact />
          </div>
        </li>
      ))}
    </ul>
  );
}
