import type { LeadStatus, Temperature } from "@/lib/types";
import { isHandled } from "@/lib/types";

export function TemperatureBadge({ temperature }: { temperature: Temperature | null }) {
  if (!temperature) return <span className="badge badge-muted">Not scored</span>;
  return <span className={`badge badge-${temperature.toLowerCase()}`}>{temperature}</span>;
}

const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  classified: "To do",
  contacted: "Handled",
  won: "Won",
  lost: "Lost",
  spam: "Spam",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`badge ${isHandled(status) ? "badge-done" : "badge-open"}`} data-status={status}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ScoreMeter({ score }: { score: number | null }) {
  if (score === null) return <span className="muted">-</span>;
  const band = score >= 75 ? "hot" : score >= 40 ? "warm" : "cold";
  return (
    <span className="score" aria-label={`Score ${score} out of 100`}>
      <span className="score-num">{score}</span>
      <span className="score-track" aria-hidden="true">
        <span className={`score-fill score-${band}`} style={{ width: `${score}%` }} />
      </span>
    </span>
  );
}
