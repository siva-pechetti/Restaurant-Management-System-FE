// pages/Reports.jsx
// Sales reports for the last 7, 30 or 90 days: revenue per day, order types,
// sales per category, the busiest hours and the best-selling dishes.
// Every number comes from GET /api/reports/summary (calculated in SQL).

import { useEffect, useState } from 'react';
import { Banknote, ChartColumnBig, Receipt, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { getSalesSummary, getErrorMessage } from '../services/api';
import StatCard from '../components/StatCard';
import FoodImage from '../components/FoodImage';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import ColumnChart from '../components/charts/ColumnChart';
import DonutChart from '../components/charts/DonutChart';
import BarList from '../components/charts/BarList';
import {
  formatDayMonth,
  formatHour,
  formatPrice,
  formatPriceShort,
  percentChange,
  pluralize,
} from '../utils/formatters';
import { ORDER_TYPES, ORDER_TYPE_COLORS } from '../utils/orders';

const RANGES = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
];

// How many dishes the best-seller table lists
const TOP_DISHES = 10;

function Reports() {
  const [days, setDays] = useState(7);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Load again whenever the date range changes
  useEffect(() => {
    loadSummary(days);
  }, [days]);

  async function loadSummary(numberOfDays) {
    setLoading(true);
    try {
      const data = await getSalesSummary(numberOfDays);
      setSummary(data);
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  const ready = !loading && summary !== null;
  const periodText = ready
    ? `${formatDayMonth(summary.daily[0].date)} – ${formatDayMonth(summary.daily[summary.daily.length - 1].date)}`
    : '';

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2 className="section-title">Sales overview</h2>
          <p className="section-subtitle">
            {ready ? `${periodText} · compared with the ${days} days before` : 'Sales from your Point of Sale orders'}
          </p>
        </div>
        <div className="segmented" role="group" aria-label="Report period">
          {RANGES.map((range) => (
            <button
              key={range.days}
              type="button"
              className={days === range.days ? 'segmented-option active' : 'segmented-option'}
              aria-pressed={days === range.days}
              onClick={() => setDays(range.days)}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {loadError ? (
        <div className="card card-padded">
          <ErrorState message={loadError} onRetry={() => loadSummary(days)} />
        </div>
      ) : (
        <ReportContent ready={ready} summary={summary} days={days} />
      )}
    </div>
  );
}

function ReportContent({ ready, summary, days }) {
  const totals = ready ? summary.totals : null;
  const previous = ready ? summary.previous : null;
  const previousAverage = previous && previous.orders > 0 ? previous.revenue / previous.orders : 0;
  const compareText = `vs previous ${days} days`;

  // ---------- Chart data ----------
  const revenueColumns = ready
    ? summary.daily.map((day) => ({
        key: day.date,
        label: formatDayMonth(day.date),
        value: day.revenue,
        tooltipTitle: formatDayMonth(day.date),
        tooltipValue: `${formatPrice(day.revenue)} · ${pluralize(day.orders, 'order', 'orders')}`,
      }))
    : [];

  const typeSegments = Object.keys(ORDER_TYPES).map((type) => {
    const row = ready ? summary.by_type.find((item) => item.order_type === type) : null;
    return { key: type, label: ORDER_TYPES[type].label, value: row ? row.revenue : 0, color: ORDER_TYPE_COLORS[type] };
  });

  const categoryRows = ready
    ? summary.by_category.map((row) => ({
        key: row.name,
        label: row.name,
        value: row.revenue,
        display: formatPrice(row.revenue),
        sub: pluralize(row.quantity, 'dish', 'dishes'),
      }))
    : [];

  // Busiest hours: every hour from the first to the last hour with orders (at least 11 am – 11 pm)
  let hourColumns = [];
  if (ready) {
    const hours = summary.by_hour.map((row) => row.hour);
    const firstHour = Math.min(11, ...hours);
    const lastHour = Math.max(23, ...hours);
    for (let hour = firstHour; hour <= lastHour; hour++) {
      const row = summary.by_hour.find((item) => item.hour === hour);
      const orders = row ? row.orders : 0;
      hourColumns.push({
        key: String(hour),
        label: formatHour(hour),
        value: orders,
        tooltipTitle: `${formatHour(hour)} – ${formatHour((hour + 1) % 24)}`,
        tooltipValue: pluralize(orders, 'order', 'orders'),
      });
    }
  }
  const busiestHour = hourColumns.reduce((best, column) => (best && best.value >= column.value ? best : column), null);

  const topDishes = ready ? summary.items.slice(0, TOP_DISHES) : [];
  const dishRevenueTotal = ready ? summary.items.reduce((sum, item) => sum + item.revenue, 0) : 0;
  const hasSales = ready && totals.orders > 0;

  return (
    <>
      <section className="stats-grid" aria-label="Sales totals">
        <StatCard
          label="Revenue"
          value={ready ? formatPrice(totals.revenue) : ''}
          icon={Banknote}
          change={ready ? percentChange(totals.revenue, previous.revenue) : null}
          hint={compareText}
          loading={!ready}
        />
        <StatCard
          label="Orders"
          value={ready ? totals.orders : ''}
          icon={Receipt}
          change={ready ? percentChange(totals.orders, previous.orders) : null}
          hint={compareText}
          loading={!ready}
        />
        <StatCard
          label="Average order value"
          value={ready ? formatPrice(totals.average_order_value) : ''}
          icon={ShoppingBag}
          change={ready ? percentChange(totals.average_order_value, previousAverage) : null}
          hint={compareText}
          loading={!ready}
        />
        <StatCard
          label="Dishes sold"
          value={ready ? totals.items_sold : ''}
          icon={UtensilsCrossed}
          hint={ready ? `${pluralize(totals.cancelled, 'cancelled order', 'cancelled orders')} not counted` : ''}
          loading={!ready}
        />
      </section>

      {ready && !hasSales ? (
        <div className="card card-padded">
          <EmptyState
            icon={ChartColumnBig}
            title="No sales in this period"
            text="Place orders at the Point of Sale and they will show up here."
          />
        </div>
      ) : (
        <>
          <div className="grid-2-1">
            <section className="card" aria-labelledby="report-revenue-title">
              <div className="card-head">
                <div>
                  <h2 className="card-title" id="report-revenue-title">Revenue per day</h2>
                  <p className="card-subtitle">Cancelled orders are not counted</p>
                </div>
              </div>
              <div className="card-body">
                {!ready ? (
                  <SkeletonRows count={5} />
                ) : (
                  <ColumnChart
                    data={revenueColumns}
                    highlightKey={revenueColumns[revenueColumns.length - 1].key}
                    formatTick={formatPriceShort}
                    height={230}
                    label={`Revenue for each of the last ${days} days. Total ${formatPrice(totals.revenue)}.`}
                  />
                )}
              </div>
            </section>

            <section className="card" aria-labelledby="report-types-title">
              <div className="card-head">
                <div>
                  <h2 className="card-title" id="report-types-title">Revenue by order type</h2>
                  <p className="card-subtitle">Dine in, takeaway and delivery</p>
                </div>
              </div>
              <div className="card-body">
                {!ready ? (
                  <SkeletonRows count={4} />
                ) : (
                  <DonutChart
                    segments={typeSegments}
                    centerValue={formatPriceShort(totals.revenue)}
                    centerLabel="revenue"
                    formatValue={formatPrice}
                  />
                )}
              </div>
            </section>
          </div>

          <div className="grid-1-2">
            <section className="card" aria-labelledby="report-category-title">
              <div className="card-head">
                <div>
                  <h2 className="card-title" id="report-category-title">Sales by category</h2>
                  <p className="card-subtitle">Dish sales before tax and discounts</p>
                </div>
              </div>
              <div className="card-body">{!ready ? <SkeletonRows count={5} /> : <BarList rows={categoryRows} />}</div>
            </section>

            <section className="card" aria-labelledby="report-hours-title">
              <div className="card-head">
                <div>
                  <h2 className="card-title" id="report-hours-title">Busiest hours</h2>
                  <p className="card-subtitle">
                    {busiestHour && busiestHour.value > 0
                      ? `Most orders arrive between ${busiestHour.tooltipTitle}`
                      : 'Orders by the hour they were placed'}
                  </p>
                </div>
              </div>
              <div className="card-body">
                {!ready ? (
                  <SkeletonRows count={5} />
                ) : (
                  <ColumnChart
                    data={hourColumns}
                    highlightKey={busiestHour ? busiestHour.key : null}
                    integer
                    height={200}
                    label="Number of orders placed in each hour of the day"
                  />
                )}
              </div>
            </section>
          </div>

          <section className="card" aria-labelledby="report-dishes-title">
            <div className="card-head">
              <div>
                <h2 className="card-title" id="report-dishes-title">Best-selling dishes</h2>
                <p className="card-subtitle">The top {TOP_DISHES} dishes by number sold</p>
              </div>
            </div>

            {!ready ? (
              <div className="card-body">
                <SkeletonRows count={5} tall />
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="num">Rank</th>
                      <th>Dish</th>
                      <th className="num">Sold</th>
                      <th className="num">Revenue</th>
                      <th className="hide-mobile">Share of dish sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topDishes.map((dish, index) => {
                      const share = dishRevenueTotal > 0 ? (dish.revenue / dishRevenueTotal) * 100 : 0;
                      return (
                        <tr key={dish.name}>
                          <td className="num rank-cell">{index + 1}</td>
                          <td>
                            <div className="dish">
                              <FoodImage name={dish.name} imageUrl={dish.image_url} className="thumb thumb-sm" />
                              <div className="dish-text">
                                <span className="dish-name">{dish.name}</span>
                                <span className="dish-meta">{dish.category_name || 'Other'}</span>
                              </div>
                            </div>
                          </td>
                          <td className="num">{dish.quantity}</td>
                          <td className="num cell-strong">{formatPrice(dish.revenue)}</td>
                          <td className="hide-mobile">
                            <div className="share">
                              <span className="share-track" aria-hidden="true">
                                <span className="share-fill" style={{ width: `${share}%` }} />
                              </span>
                              <span className="share-value num">{share.toFixed(1)}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}

export default Reports;
