import Link from "next/link";

export default function LeadNotFound() {
  return (
    <div className="card error-card">
      <h2>Lead not found</h2>
      <p>It may have been deleted, or the link is wrong.</p>
      <Link href="/leads">Back to leads</Link>
    </div>
  );
}
