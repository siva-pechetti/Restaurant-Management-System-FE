// components/ExpenseForm.jsx
// Form used to record an expense or edit one. It opens in a dialog.
//
// Props:
//   initialData - the expense being edited, or null when adding a new one
//   onSubmit    - function called with the form data when it is valid
//   onCancel    - function called when the user clicks Cancel or closes the dialog

import { useState } from 'react';
import Modal from './Modal';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../utils/operations';
import { todayInputValue } from '../utils/formatters';

function ExpenseForm({ initialData, onSubmit, onCancel }) {
  const isEditing = Boolean(initialData);
  const today = todayInputValue();

  const [formData, setFormData] = useState({
    category: initialData ? initialData.category : 'Ingredients',
    description: initialData ? initialData.description : '',
    amount: initialData ? String(Number(initialData.amount)) : '',
    expense_date: initialData ? initialData.expense_date : today,
    payment_method: initialData ? initialData.payment_method : 'cash',
    paid_to: initialData ? initialData.paid_to || '' : '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  }

  // Same rules as the server (backend/controllers/expenseController.js)
  function validate() {
    const newErrors = {};
    if (formData.description.trim() === '') newErrors.description = 'Description is required';
    if (formData.amount === '' || isNaN(formData.amount) || Number(formData.amount) <= 0) {
      newErrors.amount = 'Enter an amount above 0';
    }
    if (formData.expense_date === '') {
      newErrors.expense_date = 'Choose a date';
    } else if (formData.expense_date > today) {
      newErrors.expense_date = 'The date cannot be in the future';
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
      category: formData.category,
      description: formData.description.trim(),
      amount: Number(formData.amount),
      expense_date: formData.expense_date,
      payment_method: formData.payment_method,
      paid_to: formData.paid_to.trim(),
    });
    setSaving(false);
  }

  function renderError(field) {
    return errors[field] ? <p className="field-error">{errors[field]}</p> : null;
  }

  return (
    <Modal
      title={isEditing ? 'Edit expense' : 'Record an expense'}
      description="Money paid out by the restaurant, such as rent, salaries or a repair."
      onClose={onCancel}
      closeOnBackdrop={false}
      size="medium"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="expense-category">Category</label>
              <select id="expense-category" name="category" value={formData.category} onChange={handleChange}>
                {EXPENSE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="expense-amount">
                Amount <span className="required">*</span>
              </label>
              <div className="input-with-prefix">
                <span className="input-prefix" aria-hidden="true">₹</span>
                <input
                  id="expense-amount"
                  name="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.amount}
                  onChange={handleChange}
                  placeholder="0.00"
                  className={errors.amount ? 'input-error' : ''}
                  aria-invalid={Boolean(errors.amount)}
                />
              </div>
              {renderError('amount')}
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="expense-description">
                Description <span className="required">*</span>
              </label>
              <input
                id="expense-description"
                name="description"
                type="text"
                value={formData.description}
                onChange={handleChange}
                placeholder="e.g. Electricity bill for December"
                maxLength={200}
                className={errors.description ? 'input-error' : ''}
                aria-invalid={Boolean(errors.description)}
              />
              {renderError('description')}
            </div>

            <div className="form-group">
              <label htmlFor="expense-date">
                Date <span className="required">*</span>
              </label>
              <input
                id="expense-date"
                name="expense_date"
                type="date"
                max={today}
                value={formData.expense_date}
                onChange={handleChange}
                className={errors.expense_date ? 'input-error' : ''}
                aria-invalid={Boolean(errors.expense_date)}
              />
              {renderError('expense_date')}
            </div>

            <div className="form-group">
              <label htmlFor="expense-payment">Paid by</label>
              <select id="expense-payment" name="payment_method" value={formData.payment_method} onChange={handleChange}>
                {Object.keys(PAYMENT_METHODS).map((method) => (
                  <option key={method} value={method}>
                    {PAYMENT_METHODS[method]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="expense-paid-to">Paid to</label>
              <input
                id="expense-paid-to"
                name="paid_to"
                type="text"
                value={formData.paid_to}
                onChange={handleChange}
                placeholder="Optional, e.g. the supplier or the landlord"
                maxLength={100}
              />
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Record expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default ExpenseForm;
