"use client";

/** Shown when the data source fails (for example Supabase is down). The message is generic on purpose. */
export default function LeadsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card error-card" role="alert">
      <h2>Could not load leads</h2>
      <p>The lead database did not answer. Nothing has been lost; try again in a moment.</p>
      <button type="button" className="btn btn-primary" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
