// pages/Dashboard.jsx
// Home page: today's sales, the last 7 days, what sells best, what the kitchen
// is working on, the newest dishes and which tables are free.

import { useEffect, useState } from 'react';
import { ArrowRight, Banknote, ChartColumnBig, ChefHat, IndianRupee, Plus, Receipt, ShoppingBag } from 'lucide-react';
import { getFoodItems, getOrders, getSalesSummary, getTables, getErrorMessage } from '../services/api';
import StatCard from '../components/StatCard';
import StatusPill from '../components/StatusPill';
import FoodImage from '../components/FoodImage';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import ColumnChart from '../components/charts/ColumnChart';
import DonutChart from '../components/charts/DonutChart';
import {
  formatDayMonth,
  formatPrice,
  formatPriceShort,
  formatToday,
  formatWeekday,
  percentChange,
  pluralize,
  timeAgo,
} from '../utils/formatters';
import { ORDER_STATUS, ORDER_TYPES, ORDER_TYPE_COLORS, TABLE_STATUS, describeOrderPlace } from '../utils/orders';

function Dashboard({ onNavigate }) {
  const [summary, setSummary] = useState(null);
  const [activeOrders, setActiveOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [foodItems, setFoodItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Load everything once, when the page first opens
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      // Ask for all four lists at the same time instead of one after the other
      const [summaryData, ordersData, tablesData, itemsData] = await Promise.all([
        getSalesSummary(7),
        getOrders('active'),
        getTables(),
        getFoodItems(),
      ]);
      setSummary(summaryData);
      setActiveOrders(ordersData);
      setTables(tablesData);
      setFoodItems(itemsData);
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    loadData();
  }

  return (
    <div className="page">
      <div className="page-intro">
        <div>
          <p className="page-intro-date">{formatToday()}</p>
          <p className="page-intro-text">Here's what's happening with your restaurant today.</p>
        </div>
        <div className="page-intro-actions">
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('reports')}>
            <ChartColumnBig size={17} aria-hidden="true" />
            View reports
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('pos')}>
            <Plus size={18} aria-hidden="true" />
            New order
          </button>
        </div>
      </div>

      {loadError ? (
        <div className="card">
          <ErrorState message={loadError} onRetry={handleRetry} />
        </div>
      ) : (
        <DashboardContent
          loading={loading}
          summary={summary}
          activeOrders={activeOrders}
          tables={tables}
          foodItems={foodItems}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

// Everything under the intro row. Split out so the page above stays easy to read.
function DashboardContent({ loading, summary, activeOrders, tables, foodItems, onNavigate }) {
  // ---------- Numbers for the summary cards ----------
  const totals = summary ? summary.totals : null;
  const previous = summary ? summary.previous : null;
  const today = summary ? summary.daily[summary.daily.length - 1] : null;
  const previousAverage = previous && previous.orders > 0 ? previous.revenue / previous.orders : 0;

  // ---------- Chart data ----------
  const revenueColumns = summary
    ? summary.daily.map((day, index) => ({
        key: day.date,
        label: index === summary.daily.length - 1 ? 'Today' : formatWeekday(day.date),
        value: day.revenue,
        tooltipTitle: formatDayMonth(day.date),
        tooltipValue: `${formatPrice(day.revenue)} · ${pluralize(day.orders, 'order', 'orders')}`,
      }))
    : [];

  const typeSegments = Object.keys(ORDER_TYPES).map((type) => {
    const row = summary ? summary.by_type.find((item) => item.order_type === type) : null;
    return { key: type, label: ORDER_TYPES[type].label, value: row ? row.orders : 0, color: ORDER_TYPE_COLORS[type] };
  });

  const topDishes = summary ? summary.items.slice(0, 4) : [];

  // The kitchen queue: the order waiting longest comes first
  const kitchenQueue = [...activeOrders].reverse().slice(0, 4);

  // The backend sends dishes newest first
  const newDishes = foodItems.slice(0, 4);

  const tableCounts = { available: 0, occupied: 0, reserved: 0 };
  tables.forEach((table) => {
    tableCounts[table.status] += 1;
  });

  return (
    <>
      {/* ---------- Summary cards ---------- */}
      <section className="stats-grid" aria-label="Sales summary">
        <StatCard
          label="Today's sales"
          value={today ? formatPrice(today.revenue) : ''}
          icon={IndianRupee}
          hint={today ? `${pluralize(today.orders, 'order', 'orders')} so far today` : ''}
          loading={loading}
        />
        <StatCard
          label="Revenue · last 7 days"
          value={totals ? formatPrice(totals.revenue) : ''}
          icon={Banknote}
          change={totals ? percentChange(totals.revenue, previous.revenue) : null}
          hint="vs the 7 days before"
          loading={loading}
        />
        <StatCard
          label="Orders · last 7 days"
          value={totals ? totals.orders : ''}
          icon={Receipt}
          change={totals ? percentChange(totals.orders, previous.orders) : null}
          hint="vs the 7 days before"
          loading={loading}
        />
        <StatCard
          label="Average order value"
          value={totals ? formatPrice(totals.average_order_value) : ''}
          icon={ShoppingBag}
          change={totals ? percentChange(totals.average_order_value, previousAverage) : null}
          hint="vs the 7 days before"
          loading={loading}
        />
      </section>

      {/* ---------- Revenue and order types ---------- */}
      <div className="grid-2-1">
        <section className="card" aria-labelledby="revenue-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="revenue-title">Revenue</h2>
              <p className="card-subtitle">Sales per day over the last 7 days</p>
            </div>
            <button type="button" className="link-button" onClick={() => onNavigate('reports')}>
              Full report
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="card-body">
            {loading ? (
              <SkeletonRows count={5} />
            ) : (
              <ColumnChart
                data={revenueColumns}
                highlightKey={today.date}
                formatTick={formatPriceShort}
                height={250}
                label={`Revenue for each of the last 7 days. Total ${formatPrice(totals.revenue)}.`}
              />
            )}
          </div>
        </section>

        <section className="card" aria-labelledby="types-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="types-title">Order types</h2>
              <p className="card-subtitle">How customers ordered · last 7 days</p>
            </div>
          </div>
          <div className="card-body">
            {loading ? (
              <SkeletonRows count={4} />
            ) : (
              <DonutChart segments={typeSegments} centerValue={totals.orders} centerLabel="orders" />
            )}
          </div>
        </section>
      </div>

      {/* ---------- Best sellers and the kitchen ---------- */}
      <div className="grid-2-1">
        <section className="card" aria-labelledby="top-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="top-title">Top-selling dishes</h2>
              <p className="card-subtitle">Most ordered in the last 7 days</p>
            </div>
            <button type="button" className="link-button" onClick={() => onNavigate('menu')}>
              See menu
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="card-body">
            {loading && <SkeletonRows count={3} tall />}
            {!loading && topDishes.length === 0 && (
              <EmptyState icon={ShoppingBag} title="No sales yet" text="Best sellers appear here after the first orders." />
            )}
            {!loading && topDishes.length > 0 && (
              <ul className="top-dishes">
                {topDishes.map((dish, index) => (
                  <li key={dish.name} className="top-dish">
                    <div className="top-dish-media">
                      <FoodImage name={dish.name} imageUrl={dish.image_url} className="top-dish-image" />
                      <span className="top-dish-rank">#{index + 1}</span>
                    </div>
                    <p className="top-dish-name">{dish.name}</p>
                    <p className="top-dish-category">{dish.category_name || 'Other'}</p>
                    <div className="top-dish-stats">
                      <span>{dish.quantity} sold</span>
                      <span className="num">{formatPrice(dish.revenue)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="card" aria-labelledby="kitchen-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="kitchen-title">In the kitchen</h2>
              <p className="card-subtitle">
                {loading ? 'Orders being worked on' : `${pluralize(activeOrders.length, 'active order', 'active orders')}, oldest first`}
              </p>
            </div>
            <button type="button" className="link-button" onClick={() => onNavigate('orders', { status: 'active' })}>
              View all
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="card-body">
            {loading && <SkeletonRows count={4} />}
            {!loading && kitchenQueue.length === 0 && (
              <EmptyState icon={ChefHat} title="The kitchen is clear" text="New orders from the Point of Sale appear here." />
            )}
            {!loading && kitchenQueue.length > 0 && (
              <ul className="live-orders">
                {kitchenQueue.map((order) => (
                  <li key={order.id} className="live-order">
                    <div className="live-order-main">
                      <p className="live-order-title">
                        #{order.id} · {describeOrderPlace(order)}
                      </p>
                      <p className="live-order-items">
                        {order.items.map((item) => `${item.name} ×${item.quantity}`).join(', ')}
                      </p>
                    </div>
                    <div className="live-order-side">
                      <StatusPill tone={ORDER_STATUS[order.status].tone} label={ORDER_STATUS[order.status].label} />
                      <span className="live-order-time">{timeAgo(order.created_at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* ---------- New dishes and tables ---------- */}
      <div className="grid-2-1">
        <section className="card" aria-labelledby="new-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="new-title">New on the menu</h2>
              <p className="card-subtitle">The latest dishes you added</p>
            </div>
            <button type="button" className="link-button" onClick={() => onNavigate('menu')}>
              Manage menu
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="card-body">
            {loading && <SkeletonRows count={2} tall />}
            {!loading && newDishes.length === 0 && (
              <EmptyState icon={Plus} title="No dishes yet" text="Add your first dish on the Menu page." />
            )}
            {!loading && newDishes.length > 0 && (
              <ul className="new-dishes">
                {newDishes.map((dish) => (
                  <li key={dish.id} className="new-dish">
                    <FoodImage name={dish.name} imageUrl={dish.image_url} className="new-dish-image" />
                    <div className="new-dish-body">
                      <div className="new-dish-tags">
                        <span className="tag tag-light">{dish.category_name}</span>
                        {!dish.is_available && <span className="tag tag-muted">Unavailable</span>}
                      </div>
                      <p className="new-dish-name">{dish.name}</p>
                      <p className="new-dish-desc">{dish.description}</p>
                      <p className="new-dish-price num">{formatPrice(dish.price)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="card" aria-labelledby="tables-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="tables-title">Tables</h2>
              <p className="card-subtitle">
                {loading ? 'Your dining room right now' : `${tableCounts.available} of ${tables.length} free right now`}
              </p>
            </div>
            <button type="button" className="link-button" onClick={() => onNavigate('tables')}>
              Floor plan
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="card-body">
            {loading && <SkeletonRows count={3} />}
            {!loading && (
              <>
                <div className="table-counts">
                  {Object.keys(TABLE_STATUS).map((status) => (
                    <div key={status} className={`table-count is-${status}`}>
                      <span className="table-count-value num">{tableCounts[status]}</span>
                      <span className="table-count-label">{TABLE_STATUS[status].label}</span>
                    </div>
                  ))}
                </div>
                <div className="table-chips">
                  {tables.map((table) => (
                    <button
                      key={table.id}
                      type="button"
                      className={`table-chip is-${table.status}`}
                      onClick={() => onNavigate('tables')}
                      title={`${table.name}: ${TABLE_STATUS[table.status].label}, ${table.seats} seats`}
                    >
                      <span className="table-chip-name">{table.name}</span>
                      <span className="table-chip-seats">{table.seats} seats</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

export default Dashboard;
