// components/TableForm.jsx
// Form used to add a dining table or edit one. It opens in a dialog.
//
// Props:
//   initialData - the table being edited, or null when adding a new one
//   areas       - existing area names, offered as suggestions (e.g. "Terrace")
//   onSubmit    - function called with the form data when it is valid
//   onCancel    - function called when the user clicks Cancel or closes the dialog

import { useState } from 'react';
import Modal from './Modal';

function TableForm({ initialData, areas, onSubmit, onCancel }) {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    name: initialData ? initialData.name : '',
    seats: initialData ? String(initialData.seats) : '4',
    area: initialData ? initialData.area : areas[0] || 'Main hall',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  }

  // Same rules as the server (backend/controllers/tableController.js)
  function validate() {
    const newErrors = {};
    const seats = Number(formData.seats);

    if (formData.name.trim() === '') {
      newErrors.name = 'Table name is required';
    }
    if (!Number.isInteger(seats) || seats < 1 || seats > 50) {
      newErrors.seats = 'Seats must be a whole number between 1 and 50';
    }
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
      seats: Number(formData.seats),
      area: formData.area.trim() || 'Main hall',
    });
    setSaving(false);
  }

  return (
    <Modal
      title={isEditing ? `Edit table ${initialData.name}` : 'Add a table'}
      description="Tables appear on the floor plan and in the Point of Sale."
      onClose={onCancel}
      closeOnBackdrop={false}
      size="small"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="table-name">
                Table name <span className="required">*</span>
              </label>
              <input
                id="table-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. T10"
                maxLength={50}
                className={errors.name ? 'input-error' : ''}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="table-seats">
                Seats <span className="required">*</span>
              </label>
              <input
                id="table-seats"
                name="seats"
                type="number"
                min="1"
                max="50"
                value={formData.seats}
                onChange={handleChange}
                className={errors.seats ? 'input-error' : ''}
                aria-invalid={Boolean(errors.seats)}
              />
              {errors.seats && <p className="field-error">{errors.seats}</p>}
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="table-area">Area</label>
              {/* A text box with suggestions: pick an existing area or type a new one */}
              <input
                id="table-area"
                name="area"
                type="text"
                list="table-area-options"
                value={formData.area}
                onChange={handleChange}
                placeholder="e.g. Terrace"
                maxLength={50}
              />
              <datalist id="table-area-options">
                {areas.map((area) => (
                  <option key={area} value={area} />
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
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add table'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default TableForm;
