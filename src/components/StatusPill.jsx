// components/StatusPill.jsx
// A small coloured label with a dot, e.g. "● Preparing" or "● Available".
//
// Props:
//   tone  - 'green', 'amber', 'blue', 'orange', 'red' or 'grey'
//   label - the text

function StatusPill({ tone = 'grey', label }) {
  return (
    <span className={`pill pill-${tone}`}>
      <span className="pill-dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export default StatusPill;
