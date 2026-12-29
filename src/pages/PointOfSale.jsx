// pages/PointOfSale.jsx
// Taking an order: pick dishes from the menu on the left, then fill in the
// Order Summary on the right (customer, dine in / takeaway / delivery, table,
// promo code) and place the order. The server checks prices and works out the bill again.

import { useEffect, useState } from 'react';
import { Plus, Search, ShoppingBag, TicketPercent, Trash2, X } from 'lucide-react';
import {
  checkPromoCode,
  createOrder,
  getCategories,
  getFoodItems,
  getPricing,
  getTables,
  getErrorMessage,
} from '../services/api';
import FoodImage from '../components/FoodImage';
import QuantityStepper from '../components/QuantityStepper';
import FilterTabs from '../components/FilterTabs';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { formatPrice } from '../utils/formatters';
import { ORDER_TYPES, TABLE_STATUS, calculateBill } from '../utils/orders';

// "navOptions.tableId" is set when the Tables page opened this page for a table,
// "navOptions.search" when the top bar search was used
function PointOfSale({ navOptions, onOrdersChanged }) {
  const [foodItems, setFoodItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tables, setTables] = useState([]);
  const [taxRate, setTaxRate] = useState(0.05);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);

  // Menu filters
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchText, setSearchText] = useState(navOptions.search || '');

  // The order being built. Each cart line: { id, name, price, image_url, quantity }
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState('dine_in');
  const [tableId, setTableId] = useState(navOptions.tableId ? String(navOptions.tableId) : '');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState(null); // { code, percent } once a code is accepted
  const [promoError, setPromoError] = useState('');
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [itemsData, categoriesData, tablesData, pricing] = await Promise.all([
        getFoodItems(),
        getCategories(),
        getTables(),
        getPricing(),
      ]);
      setFoodItems(itemsData);
      setCategories(categoriesData);
      setTables(tablesData);
      setTaxRate(pricing.tax_rate);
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

  // ---------- Menu ----------

  const visibleItems = foodItems.filter((item) => {
    const matchesCategory = categoryFilter === 'all' || item.category_id === Number(categoryFilter);
    const matchesSearch = item.name.toLowerCase().includes(searchText.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categoryTabs = [
    { value: 'all', label: 'All', count: foodItems.length },
    ...categories.map((category) => ({
      value: String(category.id),
      label: category.name,
      count: foodItems.filter((item) => item.category_id === category.id).length,
    })),
  ];

  // ---------- Cart ----------

  function getQuantity(itemId) {
    const line = cart.find((cartLine) => cartLine.id === itemId);
    return line ? line.quantity : 0;
  }

  // Sets how many of a dish are in the order (0 removes it)
  function setQuantity(item, quantity) {
    setFormError('');
    if (quantity <= 0) {
      setCart(cart.filter((line) => line.id !== item.id));
    } else if (getQuantity(item.id) === 0) {
      setCart([...cart, { id: item.id, name: item.name, price: Number(item.price), image_url: item.image_url, quantity }]);
    } else {
      setCart(cart.map((line) => (line.id === item.id ? { ...line, quantity } : line)));
    }
  }

  function clearOrder() {
    setCart([]);
    setCustomerName('');
    setNotes('');
    setPromo(null);
    setPromoInput('');
    setPromoError('');
    setFormError('');
  }

  // ---------- Promo code ----------

  async function handleApplyPromo(event) {
    event.preventDefault();
    if (promoInput.trim() === '') return;

    setCheckingPromo(true);
    setPromoError('');
    try {
      const result = await checkPromoCode(promoInput.trim());
      setPromo({ code: result.code, percent: result.percent });
      setPromoInput('');
    } catch (error) {
      setPromoError(getErrorMessage(error));
    } finally {
      setCheckingPromo(false);
    }
  }

  // ---------- Place the order ----------

  const bill = calculateBill(cart, promo ? promo.percent : 0, taxRate);
  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  async function handlePlaceOrder() {
    if (cart.length === 0) {
      setFormError('Add at least one dish to the order');
      return;
    }
    if (orderType === 'dine_in' && tableId === '') {
      setFormError('Choose a table for a dine-in order');
      return;
    }

    setPlacing(true);
    try {
      const result = await createOrder({
        customer_name: customerName.trim(),
        order_type: orderType,
        table_id: orderType === 'dine_in' ? Number(tableId) : null,
        promo_code: promo ? promo.code : '',
        notes: notes.trim(),
        items: cart.map((line) => ({ food_item_id: line.id, quantity: line.quantity })),
      });
      setMessage({ type: 'success', text: `${result.message} · ${formatPrice(result.order.total)}` });
      clearOrder();
      setTableId('');
      onOrdersChanged(); // update the sidebar badge and the bell
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setPlacing(false);
      loadData(); // table statuses and dish availability may have changed
    }
  }

  // Tables grouped by area for the dropdown
  const areas = [...new Set(tables.map((table) => table.area))];

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      <div className="pos-layout">
        {/* ---------- Menu ---------- */}
        <section className="card pos-menu" aria-labelledby="pos-menu-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="pos-menu-title">Menu</h2>
              <p className="card-subtitle">Tap a dish to add it to the order</p>
            </div>
            <div className="search-field search-field-compact">
              <Search className="search-field-icon" size={16} aria-hidden="true" />
              <label htmlFor="pos-search" className="sr-only">Search dishes</label>
              <input
                id="pos-search"
                type="text"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search dishes…"
              />
            </div>
          </div>

          <div className="card-toolbar">
            <FilterTabs options={categoryTabs} value={categoryFilter} onChange={setCategoryFilter} label="Menu category" />
          </div>

          <div className="card-body">
            {loading && <SkeletonRows count={6} tall />}
            {!loading && loadError && <ErrorState message={loadError} onRetry={handleRetry} />}
            {!loading && !loadError && visibleItems.length === 0 && (
              <EmptyState
                icon={Search}
                title={foodItems.length === 0 ? 'No dishes on the menu yet' : 'No dishes match'}
                text={foodItems.length === 0 ? 'Add dishes on the Menu page first.' : 'Try another name or category.'}
              />
            )}
            {!loading && !loadError && visibleItems.length > 0 && (
              <ul className="pos-grid">
                {visibleItems.map((item) => {
                  const quantity = getQuantity(item.id);
                  return (
                    <li key={item.id} className={item.is_available ? 'pos-card' : 'pos-card is-off'}>
                      <FoodImage name={item.name} imageUrl={item.image_url} className="pos-card-image" />
                      <div className="pos-card-body">
                        <span className="tag tag-outline">{item.category_name}</span>
                        <h3 className="pos-card-name">{item.name}</h3>
                        <p className="pos-card-price num">{formatPrice(item.price)}</p>
                      </div>
                      <div className="pos-card-action">
                        {!item.is_available ? (
                          <span className="pos-card-off">Unavailable</span>
                        ) : quantity === 0 ? (
                          <button type="button" className="btn btn-outline btn-small btn-block" onClick={() => setQuantity(item, 1)}>
                            <Plus size={15} aria-hidden="true" />
                            Add
                          </button>
                        ) : (
                          <QuantityStepper value={quantity} onChange={(value) => setQuantity(item, value)} label={item.name} />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* ---------- Order summary ---------- */}
        <aside className="card order-panel" aria-labelledby="order-panel-title">
          <div className="order-panel-head">
            <h2 className="card-title" id="order-panel-title">Order Summary</h2>
            {cart.length > 0 && (
              <button type="button" className="btn-clear" onClick={clearOrder}>
                <Trash2 size={14} aria-hidden="true" />
                Clear
              </button>
            )}
          </div>

          <div className="order-panel-body">
            <div className="form-group">
              <label htmlFor="customer-name">Customer name</label>
              <input
                id="customer-name"
                type="text"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Walk-in customer"
                maxLength={100}
              />
            </div>

            <div className="form-group">
              <span className="form-label" id="order-type-label">Order type</span>
              <div className="segmented segmented-block" role="group" aria-labelledby="order-type-label">
                {Object.keys(ORDER_TYPES).map((type) => {
                  const TypeIcon = ORDER_TYPES[type].icon;
                  return (
                    <button
                      key={type}
                      type="button"
                      className={orderType === type ? 'segmented-option active' : 'segmented-option'}
                      aria-pressed={orderType === type}
                      onClick={() => {
                        setOrderType(type);
                        setFormError('');
                      }}
                    >
                      <TypeIcon size={15} aria-hidden="true" />
                      {ORDER_TYPES[type].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {orderType === 'dine_in' && (
              <div className="form-group">
                <label htmlFor="order-table">Table</label>
                <select
                  id="order-table"
                  value={tableId}
                  onChange={(event) => {
                    setTableId(event.target.value);
                    setFormError('');
                  }}
                >
                  <option value="">Choose a table</option>
                  {areas.map((area) => (
                    <optgroup key={area} label={area}>
                      {tables
                        .filter((table) => table.area === area)
                        .map((table) => (
                          <option key={table.id} value={table.id}>
                            {table.name} · {table.seats} seats
                            {table.status !== 'available' ? ` · ${TABLE_STATUS[table.status].label.toLowerCase()}` : ''}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}

            <div className="order-items-head">
              <h3>Order items</h3>
              <span>{itemCount === 0 ? 'Empty' : `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}</span>
            </div>

            {cart.length === 0 ? (
              <div className="order-empty">
                <ShoppingBag size={22} aria-hidden="true" />
                <p>No dishes yet. Use "Add" on the menu to start the order.</p>
              </div>
            ) : (
              <ul className="cart-lines">
                {cart.map((line) => (
                  <li key={line.id} className="cart-line">
                    <FoodImage name={line.name} imageUrl={line.image_url} className="thumb thumb-md" />
                    <div className="cart-line-text">
                      <p className="cart-line-name">{line.name}</p>
                      <p className="cart-line-price num">{formatPrice(line.price * line.quantity)}</p>
                    </div>
                    <QuantityStepper value={line.quantity} onChange={(value) => setQuantity(line, value)} label={line.name} />
                  </li>
                ))}
              </ul>
            )}

            <div className="form-group">
              <label htmlFor="order-notes">Kitchen note</label>
              <input
                id="order-notes"
                type="text"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="e.g. Less spicy, no onions"
                maxLength={200}
              />
            </div>
          </div>

          <div className="order-panel-foot">
            {promo ? (
              <div className="promo-applied">
                <TicketPercent size={16} aria-hidden="true" />
                <span>
                  <strong>{promo.code}</strong> · {promo.percent}% off
                </span>
                <button type="button" className="icon-button" onClick={() => setPromo(null)} aria-label="Remove promo code">
                  <X size={15} />
                </button>
              </div>
            ) : (
              <form className="promo-form" onSubmit={handleApplyPromo}>
                <label htmlFor="promo-code" className="sr-only">Promo code</label>
                <input
                  id="promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(event) => setPromoInput(event.target.value)}
                  placeholder="Promo code (try WELCOME10)"
                />
                <button type="submit" className="btn btn-secondary" disabled={checkingPromo || promoInput.trim() === ''}>
                  {checkingPromo ? 'Checking…' : 'Apply'}
                </button>
              </form>
            )}
            {promoError && <p className="field-error">{promoError}</p>}

            <dl className="bill">
              <div className="bill-row">
                <dt>Subtotal</dt>
                <dd className="num">{formatPrice(bill.subtotal)}</dd>
              </div>
              {promo && (
                <div className="bill-row">
                  <dt>Discount ({promo.percent}%)</dt>
                  <dd className="num">−{formatPrice(bill.discount)}</dd>
                </div>
              )}
              <div className="bill-row">
                <dt>GST ({Math.round(taxRate * 100)}%)</dt>
                <dd className="num">{formatPrice(bill.tax)}</dd>
              </div>
              <div className="bill-row bill-total">
                <dt>Grand total</dt>
                <dd className="num">{formatPrice(bill.total)}</dd>
              </div>
            </dl>

            {formError && <p className="field-error" role="alert">{formError}</p>}

            <button
              type="button"
              className="btn btn-primary btn-block btn-large"
              onClick={handlePlaceOrder}
              disabled={placing || loading}
            >
              {placing ? 'Placing order…' : 'Place order'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default PointOfSale;
