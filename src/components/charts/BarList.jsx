// components/charts/BarList.jsx
// A ranked list where each row has a thin bar under its label,
// e.g. sales per category. The longest bar belongs to the biggest value.
//
// Props:
//   rows - [{ key, label, value, display, sub }]
//          value   - number used for the bar length
//          display - text shown on the right (e.g. "₹12,940.00")
//          sub     - optional grey text after the label (e.g. "49 dishes")

function BarList({ rows }) {
  const largest = Math.max(1, ...rows.map((row) => row.value));

  return (
    <ul className="bar-list">
      {rows.map((row) => (
        <li key={row.key} className="bar-list-row">
          <div className="bar-list-text">
            <span className="bar-list-label">
              {row.label}
              {row.sub && <span className="bar-list-sub"> · {row.sub}</span>}
            </span>
            <span className="bar-list-value num">{row.display}</span>
          </div>
          <span className="bar-list-track" aria-hidden="true">
            <span className="bar-list-fill" style={{ width: `${(row.value / largest) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export default BarList;
