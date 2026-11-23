// components/CategoryForm.jsx
// Form used to add a new category or edit an existing one. It opens in a dialog.
//
// Props:
//   initialData - the category being edited, or null when adding a new one
//   onSubmit    - function called with the form data when it is valid
//   onCancel    - function called when the user clicks Cancel or closes the dialog

import { useState } from 'react';
import Modal from './Modal';

function CategoryForm({ initialData, onSubmit, onCancel }) {
  const isEditing = Boolean(initialData);

  // Values typed into the form
  const [formData, setFormData] = useState({
    name: initialData ? initialData.name : '',
    description: initialData ? initialData.description || '' : '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // One change handler for every input. "name" on the input tells us which field changed.
  function handleChange(event) {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  }

  // Basic validation: returns an object like { name: 'Category name is required' }
  function validate() {
    const newErrors = {};
    if (formData.name.trim() === '') {
      newErrors.name = 'Category name is required';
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
    });
    setSaving(false);
  }

  return (
    <Modal
      title={isEditing ? 'Edit category' : 'Add new category'}
      description={isEditing ? `Update the details of "${initialData.name}".` : 'Group dishes into a section of your menu.'}
      onClose={onCancel}
      closeOnBackdrop={false}
      size="small"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="form-group">
            <label htmlFor="category-name">
              Category name <span className="required">*</span>
            </label>
            <input
              id="category-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. Desserts"
              maxLength={100}
              className={errors.name ? 'input-error' : ''}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'category-name-error' : undefined}
            />
            {errors.name && <p className="field-error" id="category-name-error">{errors.name}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="category-description">Description</label>
            <textarea
              id="category-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="A short description of this category"
              rows={3}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add category'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default CategoryForm;
