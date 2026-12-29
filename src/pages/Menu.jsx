// pages/Menu.jsx
// Menu management: every dish as a photo card. Add, edit, delete,
// switch a dish on/off, and filter by name, category and availability.
// The "sold" numbers and Bestseller tags come from the last 30 days of orders.

import { useEffect, useState } from 'react';
import { History, Layers, Plus, Search, SearchX, UtensilsCrossed, X } from 'lucide-react';
import {
  createFoodItem,
  deleteFoodItem,
  getCategories,
  getFoodItemById,
  getFoodItems,
  getSalesSummary,
  setFoodItemAvailability,
  updateFoodItem,
  getErrorMessage,
} from '../services/api';
import DishCard from '../components/DishCard';
import FoodItemForm from '../components/FoodItemForm';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';
import FilterTabs from '../components/FilterTabs';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { useAuth } from '../auth/AuthContext';

const availabilityOptions = [
  { value: '', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'unavailable', label: 'Unavailable' },
];

// How many top sellers get the "Bestseller" tag
const BESTSELLER_COUNT = 3;

// navOptions: { search: 'naan' } from the top bar search, { openForm: true } to start with the Add form
function Menu({ navOptions, onNavigate }) {
  const { can } = useAuth();

  const [foodItems, setFoodItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [salesByDish, setSalesByDish] = useState(null); // { [food_item_id]: quantity }, null if unknown
  const [bestsellerIds, setBestsellerIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);

  const [showForm, setShowForm] = useState(Boolean(navOptions.openForm));
  const [editingItem, setEditingItem] = useState(null); // null = adding a new dish
  const [deletingItem, setDeletingItem] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  // Search and filter values
  const [searchText, setSearchText] = useState(navOptions.search || '');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('');

  useEffect(() => {
    loadData();
    loadSales();
  }, []);

  async function loadData() {
    try {
      const [itemsData, categoriesData] = await Promise.all([getFoodItems(), getCategories()]);
      setFoodItems(itemsData);
      setCategories(categoriesData);
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  // Sales are extra information: if they fail to load, the menu still works
  async function loadSales() {
    try {
      const summary = await getSalesSummary(30);
      const sales = {};
      summary.items.forEach((row) => {
        if (row.food_item_id) sales[row.food_item_id] = row.quantity;
      });
      setSalesByDish(sales);
      setBestsellerIds(summary.items.slice(0, BESTSELLER_COUNT).map((row) => row.food_item_id));
    } catch {
      setSalesByDish(null);
    }
  }

  function handleRetry() {
    setLoading(true);
    loadData();
  }

  // ---------- Search and filter ----------
  // We keep the full list in "foodItems" and show only the dishes that match.
  const filteredItems = foodItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchText.trim().toLowerCase());
    const matchesCategory = categoryFilter === 'all' || item.category_id === Number(categoryFilter);
    const matchesAvailability =
      availabilityFilter === '' ||
      (availabilityFilter === 'available' && item.is_available) ||
      (availabilityFilter === 'unavailable' && !item.is_available);
    return matchesSearch && matchesCategory && matchesAvailability;
  });

  const hasActiveFilters = searchText !== '' || categoryFilter !== 'all' || availabilityFilter !== '';

  function clearFilters() {
    setSearchText('');
    setCategoryFilter('all');
    setAvailabilityFilter('');
  }

  const categoryTabs = [
    { value: 'all', label: 'All', count: foodItems.length },
    ...categories.map((category) => ({
      value: String(category.id),
      label: category.name,
      count: foodItems.filter((item) => item.category_id === category.id).length,
    })),
  ];

  // ---------- Add / Edit ----------

  function handleAddClick() {
    setEditingItem(null);
    setShowForm(true);
  }

  async function handleEditClick(item) {
    try {
      // Load the latest copy of this dish from the server before editing
      const latestItem = await getFoodItemById(item.id);
      setEditingItem(latestItem);
      setShowForm(true);
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
  }

  function closeForm() {
    setEditingItem(null);
    setShowForm(false);
  }

  // Called by FoodItemForm after its validation passes
  async function handleSave(formData) {
    try {
      const result = editingItem ? await updateFoodItem(editingItem.id, formData) : await createFoodItem(formData);
      setMessage({ type: 'success', text: result.message });
      closeForm();
      loadData();
    } catch (error) {
      // Keep the form open so the user can fix the problem
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
  }

  // ---------- Enable / Disable ----------

  async function handleToggleAvailability(item) {
    const newStatus = !item.is_available;
    setTogglingId(item.id);
    try {
      await setFoodItemAvailability(item, newStatus);
      setMessage({ type: 'success', text: `"${item.name}" is now ${newStatus ? 'available' : 'unavailable'}` });
      await loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setTogglingId(null);
    }
  }

  // ---------- Delete ----------

  async function handleDelete() {
    try {
      const result = await deleteFoodItem(deletingItem.id);
      setMessage({ type: 'success', text: result.message });
      loadData();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
    setDeletingItem(null);
  }

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      {/* A dish needs a category, so ask the user to create one first */}
      {showForm && !loading && categories.length === 0 && (
        <Modal title="Add a category first" onClose={closeForm} size="small">
          <div className="modal-body">
            <p className="confirm-message">
              Every dish belongs to a category. Create a category such as Starters or Desserts, then add your dishes.
            </p>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={closeForm}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('categories', { openForm: true })}>
              <Layers size={16} aria-hidden="true" />
              Add a category
            </button>
          </div>
        </Modal>
      )}

      {/* "key" makes React create a fresh form when switching between add and edit */}
      {showForm && !loading && categories.length > 0 && (
        <FoodItemForm
          key={editingItem ? editingItem.id : 'new'}
          initialData={editingItem}
          categories={categories}
          canEditPrice={can('menu.price')}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {deletingItem && (
        <ConfirmDialog
          title="Delete this dish?"
          message={`"${deletingItem.name}" will be permanently removed from your menu. Past orders keep their record of it.`}
          confirmLabel="Delete dish"
          onConfirm={handleDelete}
          onCancel={() => setDeletingItem(null)}
        />
      )}

      <div className="section-head">
        <div>
          <h2 className="section-title">All dishes</h2>
          <p className="section-subtitle">
            {loading || loadError
              ? 'Every dish on your menu'
              : `Showing ${filteredItems.length} of ${foodItems.length} dishes`}
          </p>
        </div>
        <div className="section-head-actions">
          {can('prices.history') && (
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('prices')}>
              <History size={17} aria-hidden="true" />
              Price history
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={handleAddClick}>
            <Plus size={18} aria-hidden="true" />
            Add dish
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <FilterTabs options={categoryTabs} value={categoryFilter} onChange={setCategoryFilter} label="Category" />

        <div className="filter-bar-row">
          <div className="search-field">
            <Search className="search-field-icon" size={16} aria-hidden="true" />
            <label htmlFor="menu-search" className="sr-only">Search dishes by name</label>
            <input
              id="menu-search"
              type="text"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search dishes by name"
            />
          </div>

          <div className="segmented" role="group" aria-label="Availability">
            {availabilityOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={availabilityFilter === option.value ? 'segmented-option active' : 'segmented-option'}
                aria-pressed={availabilityFilter === option.value}
                onClick={() => setAvailabilityFilter(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-small" onClick={clearFilters}>
              <X size={14} aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="card card-padded">
          <SkeletonRows count={6} tall />
        </div>
      )}

      {!loading && loadError && (
        <div className="card card-padded">
          <ErrorState message={loadError} onRetry={handleRetry} />
        </div>
      )}

      {!loading && !loadError && foodItems.length === 0 && (
        <div className="card card-padded">
          <EmptyState
            icon={UtensilsCrossed}
            title="No dishes yet"
            text="Add your first dish with its price, category and a photo."
            action={
              <button type="button" className="btn btn-primary" onClick={handleAddClick}>
                <Plus size={18} aria-hidden="true" />
                Add your first dish
              </button>
            }
          />
        </div>
      )}

      {!loading && !loadError && foodItems.length > 0 && filteredItems.length === 0 && (
        <div className="card card-padded">
          <EmptyState
            icon={SearchX}
            title="No dishes match your filters"
            text="Try a different name or category, or clear the filters to see every dish."
            action={
              <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            }
          />
        </div>
      )}

      {!loading && !loadError && filteredItems.length > 0 && (
        <div className="dish-grid">
          {filteredItems.map((item) => (
            <DishCard
              key={item.id}
              item={item}
              soldCount={salesByDish ? salesByDish[item.id] || 0 : null}
              isBestseller={bestsellerIds.includes(item.id)}
              busy={togglingId === item.id}
              onToggle={handleToggleAvailability}
              onEdit={handleEditClick}
              onDelete={setDeletingItem}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default Menu;
