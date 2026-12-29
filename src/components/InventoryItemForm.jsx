// components/InventoryItemForm.jsx
// Form used to add an inventory item or edit one. It opens in a dialog.
// The stock of an existing item is not edited here: it changes through
// a purchase, usage, wastage or stock count (StockMovementForm).
//
// Props:
//   initialData - the item being edited, or null when adding a new one
//   suppliers   - supplier names already used, offered as suggestions
//   onSubmit    - function called with the form data when it is valid
//   onCancel    - function called when the user clicks Cancel or closes the dialog

import { useState } from 'react';
import Modal from './Modal';
import { INVENTORY_CATEGORIES, UNITS } from '../utils/operations';

function InventoryItemForm({ initialData, suppliers, onSubmit, onCancel }) {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    name: initialData ? initialData.name : '',
    category: initialData ? initialData.category : INVENTORY_CATEGORIES[0],
    unit: initialData ? initialData.unit : 'kg',
    quantity: '',
    reorder_level: initialData ? String(Number(initialData.reorder_level)) : '',
    cost_per_unit: initialData ? String(Number(initialData.cost_per_unit)) : '',
    supplier: initialData ? initialData.supplier || '' : '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  }

  function isNumberOrEmpty(value) {
    return value === '' || (!isNaN(value) && Number(value) >= 0);
  }

  // Same rules as the server (backend/controllers/inventoryController.js)
  function validate() {
    const newErrors = {};
    if (formData.name.trim() === '') newErrors.name = 'Item name is required';
    if (formData.reorder_level === '' || !isNumberOrEmpty(formData.reorder_level)) {
      newErrors.reorder_level = 'Enter 0 or more';
    }
    if (formData.cost_per_unit === '' || !isNumberOrEmpty(formData.cost_per_unit)) {
      newErrors.cost_per_unit = 'Enter 0 or more';
    }
    if (!isEditing && !isNumberOrEmpty(formData.quantity)) newErrors.quantity = 'Enter 0 or more';
    return newErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    await onSubmit({
      name: formData.name.trim(),
      category: formData.category,
      unit: formData.unit,
      reorder_level: Number(formData.reorder_level),
      cost_per_unit: Number(formData.cost_per_unit),
      supplier: formData.supplier.trim(),
      quantity: isEditing ? undefined : Number(formData.quantity || 0),
    });
    setSaving(false);
  }

  function renderError(field) {
    return errors[field] ? <p className="field-error">{errors[field]}</p> : null;
  }

  return (
    <Modal
      title={isEditing ? `Edit ${initialData.name}` : 'Add an inventory item'}
      description="Ingredients and supplies you keep in stock."
      onClose={onCancel}
      closeOnBackdrop={false}
      size="medium"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group form-group-wide">
              <label htmlFor="inventory-name">
                Item name <span className="required">*</span>
              </label>
              <input
                id="inventory-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Paneer"
                maxLength={150}
                className={errors.name ? 'input-error' : ''}
                aria-invalid={Boolean(errors.name)}
              />
              {renderError('name')}
            </div>

            <div className="form-group">
              <label htmlFor="inventory-category">Category</label>
              <select id="inventory-category" name="category" value={formData.category} onChange={handleChange}>
                {INVENTORY_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="inventory-unit">Unit</label>
              <select id="inventory-unit" name="unit" value={formData.unit} onChange={handleChange}>
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>

            {!isEditing && (
              <div className="form-group">
                <label htmlFor="inventory-quantity">Opening stock</label>
                <input
                  id="inventory-quantity"
                  name="quantity"
                  type="number"
                  min="0"
                  step="any"
                  value={formData.quantity}
                  onChange={handleChange}
                  placeholder="0"
                  className={errors.quantity ? 'input-error' : ''}
                  aria-invalid={Boolean(errors.quantity)}
                />
                {errors.quantity ? renderError('quantity') : <p className="field-help">How much is in stock right now, in {formData.unit}.</p>}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="inventory-reorder">
                Reorder level <span className="required">*</span>
              </label>
              <input
                id="inventory-reorder"
                name="reorder_level"
                type="number"
                min="0"
                step="any"
                value={formData.reorder_level}
                onChange={handleChange}
                placeholder="e.g. 5"
                className={errors.reorder_level ? 'input-error' : ''}
                aria-invalid={Boolean(errors.reorder_level)}
              />
              {errors.reorder_level ? renderError('reorder_level') : <p className="field-help">Shown as running low at or below this.</p>}
            </div>

            <div className="form-group">
              <label htmlFor="inventory-cost">
                Cost per {formData.unit} <span className="required">*</span>
              </label>
              <div className="input-with-prefix">
                <span className="input-prefix" aria-hidden="true">₹</span>
                <input
                  id="inventory-cost"
                  name="cost_per_unit"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.cost_per_unit}
                  onChange={handleChange}
                  placeholder="0.00"
                  className={errors.cost_per_unit ? 'input-error' : ''}
                  aria-invalid={Boolean(errors.cost_per_unit)}
                />
              </div>
              {renderError('cost_per_unit')}
            </div>

            <div className={isEditing ? 'form-group form-group-wide' : 'form-group'}>
              <label htmlFor="inventory-supplier">Supplier</label>
              <input
                id="inventory-supplier"
                name="supplier"
                type="text"
                list="inventory-supplier-options"
                value={formData.supplier}
                onChange={handleChange}
                placeholder="Optional"
                maxLength={100}
              />
              <datalist id="inventory-supplier-options">
                {suppliers.map((supplier) => (
                  <option key={supplier} value={supplier} />
                ))}
              </datalist>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add item'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default InventoryItemForm;
