// components/charts/DonutChart.jsx
// A thin ring split into parts (for example dine-in / takeaway / delivery),
// with the total in the middle and a legend table that lists every value.
//
// Props:
//   segments    - [{ key, label, value, color }]
//   centerValue - big text in the middle of the ring
//   centerLabel - small text under it
//   formatValue - turns a value into text for the legend (default: the number itself)

const RADIUS = 48;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 2; // white gap between two parts of the ring

function DonutChart({ segments, centerValue, centerLabel, formatValue = (value) => value }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const visible = segments.filter((segment) => segment.value > 0);

  // Each part is drawn as a dashed circle that starts where the previous one ended
  let start = 0;
  const arcs = visible.map((segment) => {
    const length = (segment.value / total) * CIRCUMFERENCE;
    const arc = {
      ...segment,
      dash: Math.max(length - (visible.length > 1 ? GAP : 0), 0.5),
      offset: -start,
    };
    start += length;
    return arc;
  });

  return (
    <div className="donut">
      <div className="donut-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className="donut-track" cx="60" cy="60" r={RADIUS} />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              stroke={arc.color}
              strokeWidth="12"
              strokeDasharray={`${arc.dash} ${CIRCUMFERENCE - arc.dash}`}
              strokeDashoffset={arc.offset}
              transform="rotate(-90 60 60)"
            />
          ))}
        </svg>
        <div className="donut-center">
          <span className="donut-value">{centerValue}</span>
          <span className="donut-label">{centerLabel}</span>
        </div>
      </div>

      <table className="donut-legend">
        <tbody>
          {segments.map((segment) => (
            <tr key={segment.key}>
              <th scope="row">
                <span className="legend-dot" style={{ background: segment.color }} aria-hidden="true" />
                {segment.label}
              </th>
              <td className="num">{formatValue(segment.value)}</td>
              <td className="num donut-share">{total > 0 ? Math.round((segment.value / total) * 100) : 0}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DonutChart;
