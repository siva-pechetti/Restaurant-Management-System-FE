// components/StatCard.jsx
// A summary card with one number, e.g. "Revenue · last 7 days: ₹28,432.95".
//
// Props:
//   label   - what the number means
//   value   - the number, already formatted
//   icon    - a Lucide icon component
//   change  - optional percentage change (a number, e.g. -4.2); null shows "—"
//   upIsGood- false for numbers where going down is better (default true)
//   hint    - optional grey text after the change, e.g. "vs previous 7 days"
//   loading - shows grey placeholder bars while the data is loading

import { TrendingDown, TrendingUp } from 'lucide-react';

function StatCard({ label, value, icon: Icon, change, upIsGood = true, hint, loading }) {
  const hasChange = typeof change === 'number' && Number.isFinite(change);
  const isUp = hasChange && change >= 0;
  const isGood = hasChange && (isUp === upIsGood || Math.abs(change) < 0.05);

  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <p className="stat-label">{label}</p>
        {Icon && (
          <span className="stat-icon" aria-hidden="true">
            <Icon size={19} strokeWidth={1.8} />
          </span>
        )}
      </div>

      {loading ? (
        <>
          <span className="skeleton skeleton-stat-value" />
          <span className="skeleton skeleton-line" />
        </>
      ) : (
        <>
          <p className="stat-value">{value}</p>
          <p className="stat-hint">
            {hasChange && (
              <span className={isGood ? 'change change-good' : 'change change-bad'}>
                {isUp ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />}
                {isUp ? '+' : ''}
                {change.toFixed(1)}%
              </span>
            )}
            {hint && <span>{hint}</span>}
          </p>
        </>
      )}
    </div>
  );
}

export default StatCard;
