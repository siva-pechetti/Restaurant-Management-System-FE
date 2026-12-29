// components/FoodItemForm.jsx
// Form used to add a new food item or edit an existing one. It opens in a dialog.
//
// Props:
//   initialData - the food item being edited, or null when adding a new one
//   categories  - list of categories for the dropdown
//   canEditPrice- false locks the price box (the server also refuses the change)
//   onSubmit    - function called with the form data when it is valid
//   onCancel    - function called when the user clicks Cancel or closes the dialog

import { useState } from 'react';
import Modal from './Modal';
import FoodImage from './FoodImage';

// The highest price allowed (the backend checks the same limit)
const MAX_PRICE = 100000;

// Converts a food item from the API into form values.
// Empty values become '' because input boxes cannot show null.
function getInitialValues(item) {
  if (!item) {
    return { name: '', description: '', category_id: '', price: '', image_url: '', is_available: true };
  }
  return {
    name: item.name,
    description: item.description || '',
    category_id: String(item.category_id),
    price: String(item.price),
    image_url: item.image_url || '',
    is_available: item.is_available,
  };
}

function FoodItemForm({ initialData, categories, canEditPrice = true, onSubmit, onCancel }) {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState(getInitialValues(initialData));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // One change handler for every input. Checkboxes use "checked" instead of "value".
  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  }

  // Basic validation: returns an object with one message per invalid field
  function validate() {
    const newErrors = {};
    const imageUrl = formData.image_url.trim();

    if (formData.name.trim() === '') {
      newErrors.name = 'Food name is required';
    }
    if (formData.category_id === '') {
      newErrors.category_id = 'Please select a category';
    }
    if (formData.price === '') {
      newErrors.price = 'Price is required';
    } else if (isNaN(formData.price) || Number(formData.price) < 0) {
      newErrors.price = 'Enter a valid price (0 or more)';
    } else if (Number(formData.price) > MAX_PRICE) {
      newErrors.price = `Price cannot be more than ₹${MAX_PRICE}`;
    }
    // A web link, or a picture inside the app's public folder such as /images/menu/naan.jpg
    if (imageUrl !== '' && !/^(https?:\/\/|\/)/.test(imageUrl)) {
      newErrors.image_url = 'Image URL must start with http://, https:// or /';
    }
    return newErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    await onSubmit({
      name: formData.name.trim(),
      description: formData.description.trim(),
      category_id: Number(formData.category_id),
      price: Number(formData.price),
      image_url: formData.image_url.trim(),
      is_available: formData.is_available,
    });
    setSaving(false);
  }

  // Small helper so every field shows its error the same way
  function fieldProps(fieldName) {
    return {
      className: errors[fieldName] ? 'input-error' : '',
      'aria-invalid': Boolean(errors[fieldName]),
      'aria-describedby': errors[fieldName] ? `food-${fieldName}-error` : undefined,
    };
  }

  function renderError(fieldName) {
    if (!errors[fieldName]) return null;
    return (
      <p className="field-error" id={`food-${fieldName}-error`}>
        {errors[fieldName]}
      </p>
    );
  }

  // Only preview links that look valid
  const previewUrl = /^(https?:\/\/|\/)/.test(formData.image_url.trim()) ? formData.image_url.trim() : '';

  return (
    <Modal
      title={isEditing ? 'Edit food item' : 'Add new food item'}
      description={isEditing ? `Update the details of "${initialData.name}".` : 'Add a dish to your menu.'}
      onClose={onCancel}
      closeOnBackdrop={false}
      size="medium"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group form-group-wide">
              <label htmlFor="food-name">
                Food name <span className="required">*</span>
              </label>
              <input
                id="food-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Paneer Tikka"
                maxLength={150}
                {...fieldProps('name')}
              />
              {renderError('name')}
            </div>

            <div className="form-group">
              <label htmlFor="food-category">
                Category <span className="required">*</span>
              </label>
              <select
                id="food-category"
                name="category_id"
                value={formData.category_id}
                onChange={handleChange}
                {...fieldProps('category_id')}
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {renderError('category_id')}
            </div>

            <div className="form-group">
              <label htmlFor="food-price">
                Price <span className="required">*</span>
              </label>
              <div className="input-with-prefix">
                <span className="input-prefix" aria-hidden="true">₹</span>
                <input
                  id="food-price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="220.00"
                  disabled={!canEditPrice}
                  {...fieldProps('price')}
                />
              </div>
              {renderError('price')}
              {!canEditPrice && <p className="field-help">Your role cannot change prices.</p>}
              {canEditPrice && isEditing && (
                <p className="field-help">A new price applies to new orders and is saved in the price history.</p>
              )}
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="food-image">Image URL</label>
              <div className="image-field">
                <FoodImage name={formData.name || 'New dish'} imageUrl={previewUrl} className="thumb thumb-lg" />
                <div className="image-field-input">
                  <input
                    id="food-image"
                    name="image_url"
                    type="url"
                    value={formData.image_url}
                    onChange={handleChange}
                    placeholder="https://example.com/paneer-tikka.jpg"
                    {...fieldProps('image_url')}
                  />
                  {errors.image_url ? (
                    renderError('image_url')
                  ) : (
                    <p className="field-help">Optional. A web link, or a file in public/images such as /images/menu/naan.jpg</p>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="food-description">Description</label>
              <textarea
                id="food-description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="A short description of the dish"
                rows={3}
              />
            </div>
          </div>

          {/* A real checkbox, styled to look like an on/off switch */}
          <label className="switch-row">
            <span className="switch-row-text">
              <span className="switch-row-title">Available to order</span>
              <span className="switch-row-help">Customers can see and order this dish</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              name="is_available"
              className="switch-input"
              checked={formData.is_available}
              onChange={handleChange}
            />
          </label>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add food item'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default FoodItemForm;
