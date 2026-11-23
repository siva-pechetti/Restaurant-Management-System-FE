// components/charts/ColumnChart.jsx
// A column chart drawn with plain HTML and CSS (no chart library).
// Used for revenue per day and orders per hour.
//
// Props:
//   data         - [{ key, label, value, tooltipTitle, tooltipValue }]
//   formatTick   - turns a y-axis value into text, e.g. 2000 -> "₹2k"
//   highlightKey - key of the column drawn in the full accent colour (e.g. today)
//   integer      - true when the values are counts (the y-axis then uses whole numbers)
//   height       - height of the plot in pixels
//   label        - a sentence describing the chart, read out by screen readers

// Picks a round top value and step for the y-axis, e.g. a max of 6,956 -> 0, 2k, 4k, 6k, 8k
function getNiceScale(maxValue, integer, tickCount = 4) {
  if (maxValue <= 0) return { max: tickCount, step: 1 };

  const rough = maxValue / tickCount;
  const power = 10 ** Math.floor(Math.log10(rough));
  const multiplier = [1, 2, 2.5, 5, 10].find((m) => m * power >= rough);
  let step = multiplier * power;
  if (integer) step = Math.max(1, Math.ceil(step));

  return { max: step * tickCount, step };
}

function ColumnChart({ data, formatTick = (value) => value, highlightKey, integer = false, height = 200, label }) {
  const largest = Math.max(0, ...data.map((item) => item.value));
  const { max, step } = getNiceScale(largest, integer);

  const ticks = [];
  for (let value = 0; value <= max + step / 2; value += step) ticks.push(value);

  // Show at most about 8 labels under the columns
  const labelEvery = Math.ceil(data.length / 8);

  return (
    <div className="column-chart" role="img" aria-label={label} style={{ '--plot-height': `${height}px` }}>
      <div className="column-chart-plot">
        {ticks.map((tick) => (
          <div key={tick} className="column-chart-gridline" style={{ bottom: `${(tick / max) * 100}%` }}>
            <span className="column-chart-tick">{formatTick(tick)}</span>
          </div>
        ))}

        <ul className="column-chart-columns">
          {data.map((item) => (
            <li key={item.key} className={item.key === highlightKey ? 'column-chart-column is-highlight' : 'column-chart-column'}>
              <span
                className="column-chart-bar"
                style={{ height: item.value === 0 ? 0 : `max(3px, ${(item.value / max) * 100}%)` }}
              />
              <span className="chart-tooltip" role="presentation">
                <strong>{item.tooltipTitle}</strong>
                <span>{item.tooltipValue}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="column-chart-axis" aria-hidden="true">
        {data.map((item, index) => (
          <span key={item.key}>{index % labelEvery === 0 ? item.label : ''}</span>
        ))}
      </div>
    </div>
  );
}

export default ColumnChart;
