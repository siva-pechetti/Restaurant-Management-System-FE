// pages/Categories.jsx
// Category management: view, add, edit and delete the sections of the menu.
// Each category card uses photos of its own dishes as a cover.

import { useEffect, useState } from 'react';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  getCategories,
  getFoodItems,
  createCategory,
  updateCategory,
  deleteCategory,
  getErrorMessage,
} from '../services/api';
import CategoryForm from '../components/CategoryForm';
import ConfirmDialog from '../components/ConfirmDialog';
import FoodImage from '../components/FoodImage';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { formatDate, pluralize } from '../utils/formatters';

// "navOptions.openForm" is true when another page asked to start with the Add form open
function Categories({ navOptions }) {
  const [categories, setCategories] = useState([]);
  const [foodItems, setFoodItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showForm, setShowForm] = useState(Boolean(navOptions.openForm));
  const [editingCategory, setEditingCategory] = useState(null); // null = adding a new category
  const [deletingCategory, setDeletingCategory] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [categoriesData, itemsData] = await Promise.all([getCategories(), getFoodItems()]);
      setCategories(categoriesData);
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

  function handleAddClick() {
    setEditingCategory(null);
    setShowForm(true);
  }

  function handleEditClick(category) {
    setEditingCategory(category);
    setShowForm(true);
  }

  function closeForm() {
    setEditingCategory(null);
    setShowForm(false);
  }

  // Called by CategoryForm after its validation passes
  async function handleSave(formData) {
    try {
      const result = editingCategory
        ? await updateCategory(editingCategory.id, formData)
        : await createCategory(formData);
      setMessage({ type: 'success', text: result.message });
      closeForm();
      loadData();
    } catch (error) {
      // Keep the form open so the user can fix the problem
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
  }

  // Called when the user confirms in the delete dialog
  async function handleDelete() {
    try {
      const result = await deleteCategory(deletingCategory.id);
      setMessage({ type: 'success', text: result.message });
      loadData();
    } catch (error) {
      // For example: "This category has 3 food item(s)..."
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
    setDeletingCategory(null);
  }

  const totalDishes = categories.reduce((sum, category) => sum + category.item_count, 0);

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      {/* "key" makes React create a fresh form when switching between add and edit */}
      {showForm && (
        <CategoryForm
          key={editingCategory ? editingCategory.id : 'new'}
          initialData={editingCategory}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {deletingCategory && (
        <ConfirmDialog
          title="Delete category?"
          message={`"${deletingCategory.name}" will be permanently removed from your menu.`}
          note={
            deletingCategory.item_count > 0
              ? `It still has ${pluralize(deletingCategory.item_count, 'dish', 'dishes')}. Move or delete them first, otherwise the category cannot be deleted.`
              : null
          }
          confirmLabel="Delete category"
          onConfirm={handleDelete}
          onCancel={() => setDeletingCategory(null)}
        />
      )}

      <div className="section-head">
        <div>
          <h2 className="section-title">Menu sections</h2>
          <p className="section-subtitle">
            {loading || loadError
              ? 'Group your dishes into sections such as Starters or Desserts'
              : `${pluralize(totalDishes, 'dish', 'dishes')} across ${pluralize(categories.length, 'category', 'categories')}`}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleAddClick}>
          <Plus size={18} aria-hidden="true" />
          Add category
        </button>
      </div>

      {loading && (
        <div className="card card-padded">
          <SkeletonRows count={4} tall />
        </div>
      )}

      {!loading && loadError && (
        <div className="card card-padded">
          <ErrorState message={loadError} onRetry={handleRetry} />
        </div>
      )}

      {!loading && !loadError && categories.length === 0 && (
        <div className="card card-padded">
          <EmptyState
            icon={Layers}
            title="No categories yet"
            text="Categories group your dishes into sections of the menu, such as Starters or Desserts."
            action={
              <button type="button" className="btn btn-primary" onClick={handleAddClick}>
                <Plus size={18} aria-hidden="true" />
                Add your first category
              </button>
            }
          />
        </div>
      )}

      {!loading && !loadError && categories.length > 0 && (
        <div className="category-grid">
          {categories.map((category) => {
            const dishes = foodItems.filter((item) => item.category_id === category.id);
            const photos = dishes.filter((item) => item.image_url).slice(0, 3);
            const availableCount = dishes.filter((item) => item.is_available).length;

            return (
              <article key={category.id} className="category-card">
                {/* Up to three dish photos as the cover */}
                <div className={`category-cover cover-${photos.length}`}>
                  {photos.length === 0 ? (
                    <span className="category-cover-empty" aria-hidden="true">
                      <Layers size={26} strokeWidth={1.6} />
                    </span>
                  ) : (
                    photos.map((dish) => (
                      <FoodImage key={dish.id} name={dish.name} imageUrl={dish.image_url} className="category-cover-image" />
                    ))
                  )}
                </div>

                <div className="category-card-body">
                  <div className="category-card-title">
                    <h3>{category.name}</h3>
                    <span className="count-pill">{pluralize(category.item_count, 'dish', 'dishes')}</span>
                  </div>
                  <p className="category-card-desc">{category.description || 'No description yet.'}</p>
                </div>

                <div className="category-card-foot">
                  <span className="category-card-meta">
                    {category.item_count > 0 ? `${availableCount} available · ` : ''}Created {formatDate(category.created_at)}
                  </span>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => handleEditClick(category)}
                      aria-label={`Edit ${category.name}`}
                      title="Edit"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button icon-button-danger"
                      onClick={() => setDeletingCategory(category)}
                      aria-label={`Delete ${category.name}`}
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          <button type="button" className="category-add" onClick={handleAddClick}>
            <span className="category-add-icon" aria-hidden="true">
              <Plus size={22} />
            </span>
            <span className="category-add-title">Add a category</span>
            <span className="category-add-text">Create a new section of the menu</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default Categories;
