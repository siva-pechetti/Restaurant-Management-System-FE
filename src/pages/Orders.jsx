// pages/Orders.jsx
// Every order, filtered by status. Active orders move through the kitchen
// with one button: pending -> preparing -> ready -> completed (or cancelled).

import { useEffect, useState } from 'react';
import { ClipboardList, RefreshCw, Search, SearchX } from 'lucide-react';
import { getOrders, updateOrderStatus, getErrorMessage } from '../services/api';
import OrderCard from '../components/OrderCard';
import OrderReceipt from '../components/OrderReceipt';
import ConfirmDialog from '../components/ConfirmDialog';
import FilterTabs from '../components/FilterTabs';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { ACTIVE_STATUSES, ORDER_STATUS, ORDER_TYPES } from '../utils/orders';
import { useAuth } from '../auth/AuthContext';

// How many order cards are shown before "Show more"
const PAGE_SIZE = 24;

// "navOptions" can preselect a status tab ({ status: 'pending' }) or a search ({ search: 'T2' })
function Orders({ navOptions, onOrdersChanged }) {
  // Only the cashier moves orders forward. The owner and manager see the same list, view only.
  const { can } = useAuth();
  const canProcess = can('orders.process');

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);

  const [statusFilter, setStatusFilter] = useState(navOptions.status || 'active');
  const [searchText, setSearchText] = useState(navOptions.search || '');
  const [typeFilter, setTypeFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [busyId, setBusyId] = useState(null); // order whose status is being saved
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [viewingOrder, setViewingOrder] = useState(null);

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    try {
      const data = await getOrders(undefined, 500);
      setOrders(data);
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    loadOrders();
  }

  // ---------- Filters ----------

  function matchesStatus(order, status) {
    if (status === 'all') return true;
    if (status === 'active') return ACTIVE_STATUSES.includes(order.status);
    return order.status === status;
  }

  // The count on each tab comes from the loaded orders, so it always matches the cards
  const tabs = ['active', 'pending', 'preparing', 'ready', 'completed', 'cancelled', 'all'].map((status) => ({
    value: status,
    label: status === 'active' ? 'Active' : status === 'all' ? 'All' : ORDER_STATUS[status].label,
    count: orders.filter((order) => matchesStatus(order, status)).length,
  }));

  const search = searchText.trim().toLowerCase().replace(/^#/, '');
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      search === '' ||
      String(order.id) === search ||
      (order.customer_name || '').toLowerCase().includes(search) ||
      (order.table_name || '').toLowerCase() === search;
    const matchesType = typeFilter === '' || order.order_type === typeFilter;
    return matchesStatus(order, statusFilter) && matchesSearch && matchesType;
  });

  // In the kitchen tabs the order waiting longest comes first; elsewhere the newest comes first
  const isKitchenView = statusFilter === 'active' || ACTIVE_STATUSES.includes(statusFilter);
  const sortedOrders = isKitchenView ? [...filteredOrders].reverse() : filteredOrders;

  function changeStatusFilter(status) {
    setStatusFilter(status);
    setVisibleCount(PAGE_SIZE);
  }

  // ---------- Status changes ----------

  async function changeOrderStatus(order, status) {
    setBusyId(order.id);
    try {
      const result = await updateOrderStatus(order.id, status);
      setMessage({ type: 'success', text: result.message });
      await loadOrders();
      onOrdersChanged();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmCancel() {
    await changeOrderStatus(cancellingOrder, 'cancelled');
    setCancellingOrder(null);
  }

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      {cancellingOrder && (
        <ConfirmDialog
          title={`Cancel order #${cancellingOrder.id}?`}
          message="The order will be marked as cancelled and will no longer count towards sales. This cannot be undone."
          confirmLabel="Cancel order"
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancellingOrder(null)}
        />
      )}

      {viewingOrder && <OrderReceipt order={viewingOrder} onClose={() => setViewingOrder(null)} />}

      <section className="card" aria-labelledby="orders-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="orders-title">Orders</h2>
            <p className="card-subtitle">
              {loading || loadError ? 'All orders from the Point of Sale' : `Showing ${filteredOrders.length} of ${orders.length} orders`}
              {!canProcess && ' · view only, orders are handled by the cashier'}
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-small" onClick={loadOrders} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>

        <div className="card-toolbar">
          <FilterTabs options={tabs} value={statusFilter} onChange={changeStatusFilter} label="Order status" />
        </div>

        <div className="toolbar">
          <div className="search-field">
            <Search className="search-field-icon" size={16} aria-hidden="true" />
            <label htmlFor="order-search" className="sr-only">Search orders</label>
            <input
              id="order-search"
              type="text"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Order number, customer or table"
            />
          </div>
          <div className="toolbar-select">
            <label htmlFor="order-type-filter" className="sr-only">Order type</label>
            <select id="order-type-filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              <option value="">All order types</option>
              {Object.keys(ORDER_TYPES).map((type) => (
                <option key={type} value={type}>
                  {ORDER_TYPES[type].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card-body">
          {loading && <SkeletonRows count={5} tall />}
          {!loading && loadError && <ErrorState message={loadError} onRetry={handleRetry} />}

          {!loading && !loadError && sortedOrders.length === 0 && (
            <EmptyState
              icon={orders.length === 0 ? ClipboardList : SearchX}
              title={orders.length === 0 ? 'No orders yet' : 'No orders match'}
              text={
                orders.length === 0
                  ? 'Orders placed at the Point of Sale appear here.'
                  : statusFilter === 'active'
                    ? 'Nothing is being prepared right now.'
                    : 'Try another status, type or search.'
              }
            />
          )}

          {!loading && !loadError && sortedOrders.length > 0 && (
            <>
              <div className="orders-grid">
                {sortedOrders.slice(0, visibleCount).map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    busy={busyId === order.id}
                    canProcess={canProcess}
                    onAdvance={changeOrderStatus}
                    onCancel={setCancellingOrder}
                    onView={setViewingOrder}
                  />
                ))}
              </div>

              {sortedOrders.length > visibleCount && (
                <div className="show-more">
                  <button type="button" className="btn btn-secondary" onClick={() => setVisibleCount(visibleCount + PAGE_SIZE)}>
                    Show more ({sortedOrders.length - visibleCount} left)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default Orders;
