// pages/PriceHistory.jsx
// Every change to a dish's price: the old and new price, who changed it and when
// (owner and manager only). The server writes a row each time a price is saved
// with a different value (backend/controllers/foodItemController.js).

import { useEffect, useState } from 'react';
import { History, RefreshCw, Search, SearchX, TrendingDown, TrendingUp } from 'lucide-react';
import { getPriceChanges, getErrorMessage } from '../services/api';
import FoodImage from '../components/FoodImage';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { formatDate, formatPrice, formatTime } from '../utils/formatters';
import { roleLabel } from '../utils/roles';
import { useAuth } from '../auth/AuthContext';

function PriceHistory({ onNavigate }) {
  const { can } = useAuth();

  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    loadChanges();
  }, []);

  async function loadChanges() {
    try {
      setChanges(await getPriceChanges());
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    loadChanges();
  }

  const search = searchText.trim().toLowerCase();
  const visibleChanges = changes.filter(
    (change) =>
      search === '' ||
      change.item_name.toLowerCase().includes(search) ||
      (change.changed_by_name || '').toLowerCase().includes(search)
  );

  return (
    <div className="page">
      <section className="card" aria-labelledby="prices-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="prices-title">Price changes</h2>
            <p className="card-subtitle">
              {loading || loadError
                ? 'Who changed which price, and when'
                : `Showing ${visibleChanges.length} of ${changes.length} changes, newest first`}
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-small" onClick={loadChanges} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>

        <div className="toolbar">
          <div className="search-field">
            <Search className="search-field-icon" size={16} aria-hidden="true" />
            <label htmlFor="price-search" className="sr-only">Search price changes</label>
            <input
              id="price-search"
              type="text"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Dish or staff member"
            />
          </div>
        </div>

        {loading && (
          <div className="card-body">
            <SkeletonRows count={5} tall />
          </div>
        )}

        {!loading && loadError && (
          <div className="card-body">
            <ErrorState message={loadError} onRetry={handleRetry} />
          </div>
        )}

        {!loading && !loadError && visibleChanges.length === 0 && (
          <div className="card-body">
            <EmptyState
              icon={changes.length === 0 ? History : SearchX}
              title={changes.length === 0 ? 'No price changes yet' : 'No changes match'}
              text={
                changes.length === 0
                  ? 'When a dish price is edited on the Menu page, the change is listed here.'
                  : 'Try a different dish or staff name.'
              }
              action={
                changes.length === 0 && can('menu.manage') ? (
                  <button type="button" className="btn btn-secondary" onClick={() => onNavigate('menu')}>
                    Open the menu
                  </button>
                ) : null
              }
            />
          </div>
        )}

        {!loading && !loadError && visibleChanges.length > 0 && (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dish</th>
                  <th className="num">Old price</th>
                  <th className="num">New price</th>
                  <th>Change</th>
                  <th>Changed by</th>
                  <th className="hide-mobile">When</th>
                </tr>
              </thead>
              <tbody>
                {visibleChanges.map((change) => {
                  const oldPrice = Number(change.old_price);
                  const newPrice = Number(change.new_price);
                  const difference = newPrice - oldPrice;
                  const percent = oldPrice > 0 ? (difference / oldPrice) * 100 : null;
                  const isUp = difference > 0;

                  return (
                    <tr key={change.id}>
                      <td>
                        <div className="dish">
                          <FoodImage name={change.item_name} imageUrl={change.image_url} className="thumb thumb-sm" />
                          <div className="dish-text">
                            <span className="dish-name">{change.item_name}</span>
                            <span className="dish-meta">
                              {change.food_item_id ? change.category_name || 'Menu' : 'Dish deleted later'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="num price-old">{formatPrice(oldPrice)}</td>
                      <td className="num cell-strong">{formatPrice(newPrice)}</td>
                      <td>
                        <span className={isUp ? 'pill pill-amber' : 'pill pill-blue'}>
                          {isUp ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}
                          {isUp ? '+' : '−'}
                          {formatPrice(Math.abs(difference))}
                          {percent !== null && ` (${Math.abs(percent).toFixed(1)}%)`}
                        </span>
                      </td>
                      <td>
                        <div className="dish-text">
                          <span className="dish-name">{change.changed_by_name || 'Unknown'}</span>
                          {change.changed_by_role && <span className="dish-meta">{roleLabel(change.changed_by_role)}</span>}
                        </div>
                      </td>
                      <td className="hide-mobile">
                        {formatDate(change.changed_at)}, {formatTime(change.changed_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default PriceHistory;
