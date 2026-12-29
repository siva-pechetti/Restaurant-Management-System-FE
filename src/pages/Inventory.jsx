// pages/Inventory.jsx
// Inventory: every ingredient and supply in stock, which ones are running low,
// and the history of every stock change (owner and manager only).
//
// Stock changes through "Update stock": a purchase, usage, wastage or a stock count.
// A purchase can be recorded as an expense in the same step.

import { useEffect, useState } from 'react';
import { Boxes, IndianRupee, PackageMinus, PackageX, Pencil, Plus, RefreshCw, Search, SearchX, Trash2 } from 'lucide-react';
import {
  createInventoryItem,
  deleteInventoryItem,
  getInventory,
  getStockMovements,
  recordStockMovement,
  updateInventoryItem,
  getErrorMessage,
} from '../services/api';
import InventoryItemForm from '../components/InventoryItemForm';
import StockMovementForm from '../components/StockMovementForm';
import ConfirmDialog from '../components/ConfirmDialog';
import FilterTabs from '../components/FilterTabs';
import StatCard from '../components/StatCard';
import StatusPill from '../components/StatusPill';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { formatDate, formatPrice, formatQuantity, formatTime, timeAgo } from '../utils/formatters';
import { MOVEMENT_TYPES, getStockStatus } from '../utils/operations';
import { useAuth } from '../auth/AuthContext';

// How many stock changes the history card lists
const MOVEMENT_LIMIT = 40;

// navOptions: { filter: 'low' } opens the page on the running-low items
function Inventory({ navOptions }) {
  const { can } = useAuth();
  const canManage = can('inventory.manage');

  const [items, setItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);

  const [filter, setFilter] = useState(navOptions.filter || 'all');
  const [searchText, setSearchText] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null); // null = adding a new item
  const [deletingItem, setDeletingItem] = useState(null);
  const [stockItem, setStockItem] = useState(null); // item whose stock is being updated

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [itemsData, movementsData] = await Promise.all([getInventory(), getStockMovements(undefined, MOVEMENT_LIMIT)]);
      setItems(itemsData);
      setMovements(movementsData);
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

  // ---------- Numbers for the summary ----------
  const outOfStock = items.filter((item) => getStockStatus(item).key === 'out').length;
  const runningLow = items.filter((item) => getStockStatus(item).key === 'low').length;
  const stockValue = items.reduce((sum, item) => sum + Number(item.stock_value), 0);
  const suppliers = [...new Set(items.map((item) => item.supplier).filter(Boolean))].sort();

  // ---------- Filters ----------
  const categories = [...new Set(items.map((item) => item.category))].sort();
  const tabs = [
    { value: 'all', label: 'All', count: items.length },
    { value: 'low', label: 'Needs ordering', count: outOfStock + runningLow },
    ...categories.map((category) => ({
      value: category,
      label: category,
      count: items.filter((item) => item.category === category).length,
    })),
  ];

  const search = searchText.trim().toLowerCase();
  const visibleItems = items
    .filter((item) => {
      const matchesFilter =
        filter === 'all' || (filter === 'low' ? getStockStatus(item).key !== 'ok' : item.category === filter);
      const matchesSearch =
        search === '' || item.name.toLowerCase().includes(search) || (item.supplier || '').toLowerCase().includes(search);
      return matchesFilter && matchesSearch;
    })
    // Out of stock first, then running low, then the rest by name
    .sort((a, b) => getStockStatus(a).rank - getStockStatus(b).rank || a.name.localeCompare(b.name));

  // ---------- Add / Edit / Delete ----------

  function handleAddClick() {
    setEditingItem(null);
    setShowForm(true);
  }

  function handleEditClick(item) {
    setEditingItem(item);
    setShowForm(true);
  }

  function closeForm() {
    setEditingItem(null);
    setShowForm(false);
  }

  async function handleSave(formData) {
    try {
      const result = editingItem
        ? await updateInventoryItem(editingItem.id, formData)
        : await createInventoryItem(formData);
      setMessage({ type: 'success', text: result.message });
      closeForm();
      loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
  }

  async function handleDelete() {
    try {
      const result = await deleteInventoryItem(deletingItem.id);
      setMessage({ type: 'success', text: result.message });
      loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
    setDeletingItem(null);
  }

  // ---------- Stock changes ----------

  async function handleStockSave(movement) {
    try {
      const result = await recordStockMovement(stockItem.id, movement);
      setMessage({ type: 'success', text: result.message });
      setStockItem(null);
      loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
  }

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      {showForm && (
        <InventoryItemForm
          key={editingItem ? editingItem.id : 'new'}
          initialData={editingItem}
          suppliers={suppliers}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {stockItem && (
        <StockMovementForm
          item={stockItem}
          initialType={getStockStatus(stockItem).key === 'ok' ? 'usage' : 'purchase'}
          canAddExpense={can('expenses.manage')}
          onSubmit={handleStockSave}
          onCancel={() => setStockItem(null)}
        />
      )}

      {deletingItem && (
        <ConfirmDialog
          title={`Delete ${deletingItem.name}?`}
          message="The item and its stock history will be removed. Expenses already recorded for its purchases are kept."
          confirmLabel="Delete item"
          onConfirm={handleDelete}
          onCancel={() => setDeletingItem(null)}
        />
      )}

      <section className="stats-grid" aria-label="Inventory summary">
        <StatCard label="Items tracked" value={items.length} icon={Boxes} hint={`${categories.length} categories`} loading={loading} />
        <StatCard label="Running low" value={runningLow} icon={PackageMinus} hint="at or below the reorder level" loading={loading} />
        <StatCard label="Out of stock" value={outOfStock} icon={PackageX} hint="order these first" loading={loading} />
        <StatCard
          label="Stock value"
          value={formatPrice(stockValue)}
          icon={IndianRupee}
          hint="at the latest purchase prices"
          loading={loading}
        />
      </section>

      {/* ---------- Stock levels ---------- */}
      <section className="card" aria-labelledby="inventory-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="inventory-title">Stock levels</h2>
            <p className="card-subtitle">
              {loading || loadError
                ? 'Ingredients and supplies in stock'
                : `Showing ${visibleItems.length} of ${items.length} items, items to order first`}
            </p>
          </div>
          {canManage && (
            <button type="button" className="btn btn-primary btn-small" onClick={handleAddClick}>
              <Plus size={16} aria-hidden="true" />
              Add item
            </button>
          )}
        </div>

        <div className="card-toolbar">
          <FilterTabs options={tabs} value={filter} onChange={setFilter} label="Inventory filter" />
        </div>

        <div className="toolbar">
          <div className="search-field">
            <Search className="search-field-icon" size={16} aria-hidden="true" />
            <label htmlFor="inventory-search" className="sr-only">Search inventory</label>
            <input
              id="inventory-search"
              type="text"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Item or supplier"
            />
          </div>
        </div>

        {loading && (
          <div className="card-body">
            <SkeletonRows count={6} />
          </div>
        )}

        {!loading && loadError && (
          <div className="card-body">
            <ErrorState message={loadError} onRetry={handleRetry} />
          </div>
        )}

        {!loading && !loadError && visibleItems.length === 0 && (
          <div className="card-body">
            <EmptyState
              icon={items.length === 0 ? Boxes : SearchX}
              title={items.length === 0 ? 'No inventory yet' : 'No items match'}
              text={
                items.length === 0
                  ? 'Add the ingredients and supplies you keep in stock to track what is running low.'
                  : filter === 'low'
                    ? 'Nothing needs ordering right now.'
                    : 'Try another category or search.'
              }
              action={
                items.length === 0 && canManage ? (
                  <button type="button" className="btn btn-primary" onClick={handleAddClick}>
                    <Plus size={18} aria-hidden="true" />
                    Add your first item
                  </button>
                ) : null
              }
            />
          </div>
        )}

        {!loading && !loadError && visibleItems.length > 0 && (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="hide-mobile">Category</th>
                  <th>In stock</th>
                  <th className="num hide-mobile">Reorder at</th>
                  <th className="num hide-mobile">Cost</th>
                  <th className="num hide-mobile">Value</th>
                  <th>Status</th>
                  {canManage && <th className="num">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item) => {
                  const status = getStockStatus(item);
                  const quantity = Number(item.quantity);
                  const reorder = Number(item.reorder_level);
                  // The bar is full at three times the reorder level
                  const fill = reorder > 0 ? Math.min(100, (quantity / (reorder * 3)) * 100) : quantity > 0 ? 100 : 0;

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="dish-text">
                          <span className="dish-name">{item.name}</span>
                          <span className="dish-meta">{item.supplier || 'No supplier'}</span>
                        </div>
                      </td>
                      <td className="hide-mobile">
                        <span className="tag tag-outline">{item.category}</span>
                      </td>
                      <td>
                        <div className="stock-level">
                          <span className="cell-strong">{formatQuantity(quantity, item.unit)}</span>
                          <span className="share-track stock-track" aria-hidden="true">
                            <span className={`share-fill stock-fill is-${status.key}`} style={{ width: `${fill}%` }} />
                          </span>
                        </div>
                      </td>
                      <td className="num hide-mobile">{formatQuantity(reorder, item.unit)}</td>
                      <td className="num hide-mobile">
                        {formatPrice(item.cost_per_unit)}
                        <span className="text-muted">/{item.unit}</span>
                      </td>
                      <td className="num hide-mobile">{formatPrice(item.stock_value)}</td>
                      <td>
                        <StatusPill tone={status.tone} label={status.label} />
                      </td>
                      {canManage && (
                        <td className="num">
                          <div className="row-actions">
                            <button
                              type="button"
                              className={status.key === 'ok' ? 'btn btn-secondary btn-small' : 'btn btn-primary btn-small'}
                              onClick={() => setStockItem(item)}
                            >
                              Update stock
                            </button>
                            <button
                              type="button"
                              className="icon-button"
                              onClick={() => handleEditClick(item)}
                              aria-label={`Edit ${item.name}`}
                              title="Edit"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-button icon-button-danger"
                              onClick={() => setDeletingItem(item)}
                              aria-label={`Delete ${item.name}`}
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ---------- Stock history ---------- */}
      {!loading && !loadError && items.length > 0 && (
        <section className="card card-spaced" aria-labelledby="movements-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="movements-title">Recent stock changes</h2>
              <p className="card-subtitle">The latest {MOVEMENT_LIMIT} purchases, usage, wastage and stock counts</p>
            </div>
            <button type="button" className="btn btn-secondary btn-small" onClick={loadData}>
              <RefreshCw size={15} aria-hidden="true" />
              Refresh
            </button>
          </div>

          {movements.length === 0 ? (
            <div className="card-body">
              <EmptyState icon={Boxes} title="No stock changes yet" text="Purchases, usage and wastage appear here." />
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Item</th>
                    <th>Type</th>
                    <th className="num">Change</th>
                    <th className="num">Stock after</th>
                    <th className="hide-mobile">By</th>
                    <th className="hide-mobile">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((movement) => {
                    const type = MOVEMENT_TYPES[movement.movement_type];
                    const change = Number(movement.change);
                    return (
                      <tr key={movement.id}>
                        <td>
                          <div className="dish-text">
                            <span className="dish-name">{timeAgo(movement.created_at)}</span>
                            <span className="dish-meta">
                              {formatDate(movement.created_at)}, {formatTime(movement.created_at)}
                            </span>
                          </div>
                        </td>
                        <td className="cell-strong">{movement.item_name}</td>
                        <td>
                          <StatusPill tone={type.tone} label={type.label} />
                        </td>
                        <td className={change > 0 ? 'num change-up' : change < 0 ? 'num change-down' : 'num'}>
                          {change > 0 ? '+' : change < 0 ? '−' : ''}
                          {formatQuantity(Math.abs(change), movement.unit)}
                        </td>
                        <td className="num">{formatQuantity(movement.quantity_after, movement.unit)}</td>
                        <td className="hide-mobile">{movement.created_by_name || <span className="text-muted">—</span>}</td>
                        <td className="hide-mobile">
                          {movement.note || (movement.unit_cost ? `${formatPrice(movement.unit_cost)}/${movement.unit}` : '')}
                          {movement.expense_id && <span className="tag tag-light movement-tag">Expense</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Inventory;
