export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading leads">
      <div className="page-head">
        <h1>Leads</h1>
      </div>
      <ul className="lead-list">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="lead-row skeleton" />
        ))}
      </ul>
    </div>
  );
}
