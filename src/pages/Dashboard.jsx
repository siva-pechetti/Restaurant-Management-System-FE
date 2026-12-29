// pages/Dashboard.jsx
// Home page. What it shows depends on the role of the signed-in person:
//
//   Owner and manager - the business view: today's sales, the last 7 days, what sells
//                       best, what the kitchen is working on, new dishes, the tables,
//                       what is running low in the stockroom and the profit for the week.
//   Cashier           - the shift view: orders to work on, free tables, who is on shift,
//                       with shortcuts to take an order and record attendance.
//                       No sales or revenue numbers (the server would refuse them anyway).

import { useEffect, useState } from 'react';
import {
  Armchair,
  ArrowRight,
  Banknote,
  BellRing,
  Boxes,
  CalendarCheck,
  ChartColumnBig,
  ChefHat,
  ClipboardList,
  IndianRupee,
  Plus,
  Receipt,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import {
  getExpenseSummary,
  getFoodItems,
  getInventory,
  getOrders,
  getSalesSummary,
  getTables,
  getTodayAttendance,
  getErrorMessage,
} from '../services/api';
import StatCard from '../components/StatCard';
import StatusPill from '../components/StatusPill';
import FoodImage from '../components/FoodImage';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import ColumnChart from '../components/charts/ColumnChart';
import DonutChart from '../components/charts/DonutChart';
import BarList from '../components/charts/BarList';
import {
  formatDayMonth,
  formatPrice,
  formatPriceShort,
  formatToday,
  formatWeekday,
  formatQuantity,
  percentChange,
  pluralize,
  timeAgo,
} from '../utils/formatters';
import { ORDER_STATUS, ORDER_TYPES, ORDER_TYPE_COLORS, TABLE_STATUS, describeOrderPlace } from '../utils/orders';
import { getStockStatus } from '../utils/operations';
import { useAuth } from '../auth/AuthContext';

function Dashboard({ onNavigate }) {
  const { user, can } = useAuth();
  // Sales numbers are for the owner and manager only
  const showBusiness = can('reports.view');

  const [summary, setSummary] = useState(null);
  const [activeOrders, setActiveOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [foodItems, setFoodItems] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [expenseSummary, setExpenseSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Load everything once, when the page first opens
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      // Ask for all the lists at the same time instead of one after the other.
      // Each role only asks for what it is allowed to see.
      const [ordersData, tablesData, summaryData, itemsData, attendanceData, inventoryData, expenseData] = await Promise.all([
        getOrders('active'),
        getTables(),
        showBusiness ? getSalesSummary(7) : null,
        showBusiness ? getFoodItems() : [],
        showBusiness ? [] : getTodayAttendance(),
        can('inventory.view') ? getInventory() : [],
        can('expenses.view') ? getExpenseSummary(7) : null,
      ]);
      setInventory(inventoryData);
      setExpenseSummary(expenseData);
      setActiveOrders(ordersData);
      setTables(tablesData);
      setSummary(summaryData);
      setFoodItems(itemsData);
      setAttendance(attendanceData);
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
          <p className="page-intro-text">
            {showBusiness
              ? `Welcome, ${user.full_name}. Here's what's happening with your restaurant today.`
              : `Welcome, ${user.full_name}. Here are the orders and tables for your shift.`}
          </p>
        </div>
        <div className="page-intro-actions">
          {can('reports.view') && (
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('reports')}>
              <ChartColumnBig size={17} aria-hidden="true" />
              View reports
            </button>
          )}
          {!showBusiness && can('attendance.record') && (
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('attendance')}>
              <CalendarCheck size={17} aria-hidden="true" />
              Attendance
            </button>
          )}
          {/* Only the cashier takes orders */}
          {can('orders.create') && (
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('pos')}>
              <Plus size={18} aria-hidden="true" />
              New order
            </button>
          )}
        </div>
      </div>

      {loadError ? (
        <div className="card">
          <ErrorState message={loadError} onRetry={handleRetry} />
        </div>
      ) : showBusiness ? (
        <BusinessDashboard
          loading={loading}
          summary={summary}
          activeOrders={activeOrders}
          tables={tables}
          foodItems={foodItems}
          inventory={inventory}
          expenseSummary={expenseSummary}
          showInventory={can('inventory.view')}
          showExpenses={can('expenses.view')}
          onNavigate={onNavigate}
        />
      ) : (
        <ShiftDashboard
          loading={loading}
          activeOrders={activeOrders}
          tables={tables}
          attendance={attendance}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

// ---------- Owner and manager ----------
function BusinessDashboard({
  loading,
  summary,
  activeOrders,
  tables,
  foodItems,
  inventory,
  expenseSummary,
  showInventory,
  showExpenses,
  onNavigate,
}) {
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

  // The backend sends dishes newest first
  const newDishes = foodItems.slice(0, 4);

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

        <KitchenCard loading={loading} activeOrders={activeOrders} onNavigate={onNavigate} />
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

        <TablesCard loading={loading} tables={tables} onNavigate={onNavigate} />
      </div>

      {/* ---------- Stock and profit ---------- */}
      {(showInventory || showExpenses) && (
        <div className="grid-2-1">
          {showInventory && <LowStockCard loading={loading} inventory={inventory} onNavigate={onNavigate} />}
          {showExpenses && <ProfitCard loading={loading} expenseSummary={expenseSummary} onNavigate={onNavigate} />}
        </div>
      )}
    </>
  );
}

// Items at or below their reorder level, the emptiest first
function LowStockCard({ loading, inventory, onNavigate }) {
  const toOrder = inventory
    .filter((item) => getStockStatus(item).key !== 'ok')
    .sort((a, b) => getStockStatus(a).rank - getStockStatus(b).rank || a.quantity / a.reorder_level - b.quantity / b.reorder_level);

  return (
    <section className="card" aria-labelledby="stock-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="stock-title">Running low</h2>
          <p className="card-subtitle">
            {loading
              ? 'Stock to order soon'
              : toOrder.length === 0
                ? `All ${inventory.length} items are well stocked`
                : `${pluralize(toOrder.length, 'item needs', 'items need')} ordering`}
          </p>
        </div>
        <button type="button" className="link-button" onClick={() => onNavigate('inventory', { filter: 'low' })}>
          Inventory
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="card-body">
        {loading && <SkeletonRows count={4} />}
        {!loading && toOrder.length === 0 && (
          <EmptyState icon={Boxes} title="Nothing to order" text="Items at or below their reorder level appear here." />
        )}
        {!loading && toOrder.length > 0 && (
          <ul className="live-orders">
            {toOrder.slice(0, 5).map((item) => {
              const status = getStockStatus(item);
              return (
                <li key={item.id} className="live-order">
                  <div className="live-order-main">
                    <p className="live-order-title">{item.name}</p>
                    <p className="live-order-items">
                      {formatQuantity(item.quantity, item.unit)} left · reorder at {formatQuantity(item.reorder_level, item.unit)}
                      {item.supplier && ` · ${item.supplier}`}
                    </p>
                  </div>
                  <div className="live-order-side">
                    <StatusPill tone={status.tone} label={status.label} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

// Sales minus expenses for the week, and what the money was spent on
function ProfitCard({ loading, expenseSummary, onNavigate }) {
  const ready = !loading && expenseSummary !== null;
  const rows = ready
    ? expenseSummary.by_category.slice(0, 4).map((row) => ({
        key: row.category,
        label: row.category,
        value: row.total,
        display: formatPrice(row.total),
      }))
    : [];

  return (
    <section className="card" aria-labelledby="profit-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="profit-title">Profit</h2>
          <p className="card-subtitle">Sales minus expenses · last 7 days</p>
        </div>
        <button type="button" className="link-button" onClick={() => onNavigate('expenses')}>
          Expenses
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="card-body">
        {!ready && <SkeletonRows count={4} />}
        {ready && (
          <>
            <dl className="bill profit-bill">
              <div className="bill-row">
                <dt>Sales</dt>
                <dd className="num">{formatPrice(expenseSummary.revenue)}</dd>
              </div>
              <div className="bill-row">
                <dt>Expenses</dt>
                <dd className="num">−{formatPrice(expenseSummary.total)}</dd>
              </div>
              <div className={expenseSummary.profit >= 0 ? 'bill-row bill-total' : 'bill-row bill-total is-loss'}>
                <dt>{expenseSummary.profit >= 0 ? 'Profit' : 'Loss'}</dt>
                <dd className="num">{formatPrice(Math.abs(expenseSummary.profit))}</dd>
              </div>
            </dl>
            {rows.length > 0 ? (
              <BarList rows={rows} />
            ) : (
              <EmptyState icon={Wallet} title="No expenses this week" text="Recorded expenses appear here." />
            )}
          </>
        )}
      </div>
    </section>
  );
}

// ---------- Cashier ----------
function ShiftDashboard({ loading, activeOrders, tables, attendance, onNavigate }) {
  const pendingCount = activeOrders.filter((order) => order.status === 'pending').length;
  const readyCount = activeOrders.filter((order) => order.status === 'ready').length;
  const freeTables = tables.filter((table) => table.status === 'available').length;
  const onShift = attendance.filter((row) => row.check_in && !row.check_out).length;

  return (
    <>
      <section className="stats-grid" aria-label="Shift summary">
        <StatCard
          label="Active orders"
          value={activeOrders.length}
          icon={ClipboardList}
          hint={`${pendingCount} waiting to be started`}
          loading={loading}
        />
        <StatCard
          label="Ready to serve"
          value={readyCount}
          icon={BellRing}
          hint="complete them once served and paid"
          loading={loading}
        />
        <StatCard
          label="Free tables"
          value={freeTables}
          icon={Armchair}
          hint={`of ${pluralize(tables.length, 'table', 'tables')}`}
          loading={loading}
        />
        <StatCard
          label="Staff on shift"
          value={onShift}
          icon={Users}
          hint={`of ${attendance.length} checked in right now`}
          loading={loading}
        />
      </section>

      <div className="grid-2-1">
        <KitchenCard loading={loading} activeOrders={activeOrders} onNavigate={onNavigate} />
        <TablesCard loading={loading} tables={tables} onNavigate={onNavigate} />
      </div>
    </>
  );
}

// ---------- Cards shared by both dashboards ----------

// The kitchen queue: the order waiting longest comes first
function KitchenCard({ loading, activeOrders, onNavigate }) {
  const kitchenQueue = [...activeOrders].reverse().slice(0, 4);

  return (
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
  );
}

function TablesCard({ loading, tables, onNavigate }) {
  const tableCounts = { available: 0, occupied: 0, reserved: 0 };
  tables.forEach((table) => {
    tableCounts[table.status] += 1;
  });

  return (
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
  );
}

export default Dashboard;
