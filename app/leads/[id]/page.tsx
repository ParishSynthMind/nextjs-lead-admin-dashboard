import Link from "next/link";
import { notFound } from "next/navigation";
import { ScoreMeter, StatusBadge, TemperatureBadge } from "@/components/Badges";
import { HandledButton } from "@/components/HandledButton";
import { requireSession } from "@/lib/auth";
import { getRepository } from "@/lib/repo";
import { isHandled } from "@/lib/types";

export const dynamic = "force-dynamic";

const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export default async function LeadDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await params;
  const lead = await (await getRepository()).get(id);
  if (!lead) notFound();
  const handled = isHandled(lead.status);

  return (
    <article className="detail">
      <Link href="/leads" className="back">
        Back to leads
      </Link>
      <div className="detail-head">
        <div>
          <h1>{lead.name}</h1>
          <p className="muted">{lead.company ?? "No company given"}</p>
        </div>
        <HandledButton id={lead.id} handled={handled} />
      </div>

      <section className="card ai-card" aria-labelledby="ai-h">
        <h2 id="ai-h">AI assessment</h2>
        <div className="ai-row">
          <TemperatureBadge temperature={lead.temperature} />
          <ScoreMeter score={lead.score} />
          <StatusBadge status={lead.status} />
          {lead.needs_review && <span className="badge badge-review">Check by hand</span>}
        </div>
        {lead.reason ? (
          <>
            <h3>Why</h3>
            <p data-testid="ai-reason">{lead.reason}</p>
            <h3>Suggested next step</h3>
            <p>{lead.suggested_next_step}</p>
            <p className="muted small">
              Scored by {lead.classified_by}
              {lead.classified_at && ` on ${fmt.format(new Date(lead.classified_at))} UTC`}
            </p>
          </>
        ) : (
          <p className="muted">Not scored yet. The AI step picks it up on its next run.</p>
        )}
      </section>

      <section className="card" aria-labelledby="msg-h">
        <h2 id="msg-h">Message</h2>
        <p className="message">{lead.message}</p>
      </section>

      <section className="card" aria-labelledby="contact-h">
        <h2 id="contact-h">Contact</h2>
        <dl className="facts">
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${lead.email}`}>{lead.email}</a>
          </dd>
          <dt>Phone</dt>
          <dd>{lead.phone ?? "-"}</dd>
          <dt>Source</dt>
          <dd>{lead.source}</dd>
          <dt>Received</dt>
          <dd>{fmt.format(new Date(lead.created_at))} UTC</dd>
          <dt>Last change</dt>
          <dd>{fmt.format(new Date(lead.updated_at))} UTC</dd>
        </dl>
      </section>
    </article>
  );
}
