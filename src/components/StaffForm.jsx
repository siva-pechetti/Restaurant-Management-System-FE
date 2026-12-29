// components/StaffForm.jsx
// Form used to add a staff account or edit one. It opens in a dialog.
//
// Props:
//   initialData   - the staff member being edited, or null when adding a new one
//   allowedRoles  - the roles this user may give, e.g. ['cashier'] for a manager
//   isSelf        - true when editing your own account (the role cannot be changed)
//   canSetSalary  - true for roles that may set salaries (the owner)
//   onSubmit      - function called with the form data when it is valid
//   onCancel      - function called when the user clicks Cancel or closes the dialog

import { useState } from 'react';
import Modal from './Modal';
import { ROLES } from '../utils/roles';
import { todayInputValue } from '../utils/formatters';

// The server checks the same rules (backend/controllers/staffController.js)
const MIN_PASSWORD_LENGTH = 8;

function StaffForm({ initialData, allowedRoles, isSelf, canSetSalary, onSubmit, onCancel }) {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    full_name: initialData ? initialData.full_name : '',
    username: initialData ? initialData.username : '',
    role: initialData ? initialData.role : allowedRoles[allowedRoles.length - 1],
    phone: initialData ? initialData.phone || '' : '',
    joined_on: initialData ? initialData.joined_on || '' : todayInputValue(),
    monthly_salary:
      initialData && initialData.monthly_salary !== null && initialData.monthly_salary !== undefined
        ? String(Number(initialData.monthly_salary))
        : '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  }

  function validate() {
    const newErrors = {};

    if (formData.full_name.trim() === '') {
      newErrors.full_name = 'Full name is required';
    }
    if (!/^[a-z0-9._-]{3,50}$/.test(formData.username.trim().toLowerCase())) {
      newErrors.username = '3 to 50 letters, numbers, dots, dashes or underscores';
    }
    if (!/^[0-9+\-\s()]{0,20}$/.test(formData.phone.trim())) {
      newErrors.phone = 'Enter a valid phone number';
    }
    if (formData.monthly_salary !== '' && (isNaN(formData.monthly_salary) || Number(formData.monthly_salary) < 0)) {
      newErrors.monthly_salary = 'Enter a salary of 0 or more';
    }
    if (!isEditing && formData.password === '') {
      newErrors.password = 'A password is required';
    } else if (formData.password !== '' && formData.password.length < MIN_PASSWORD_LENGTH) {
      newErrors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters`;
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
      full_name: formData.full_name.trim(),
      username: formData.username.trim().toLowerCase(),
      role: formData.role,
      phone: formData.phone.trim(),
      joined_on: formData.joined_on || null,
      // Only roles that may set salaries send one; leaving it out keeps the saved salary
      monthly_salary: canSetSalary ? (formData.monthly_salary === '' ? null : Number(formData.monthly_salary)) : undefined,
      // An empty password on edit means "keep the current one"
      password: formData.password || undefined,
      is_active: initialData ? initialData.is_active : true,
    });
    setSaving(false);
  }

  return (
    <Modal
      title={isEditing ? `Edit ${initialData.full_name}` : 'Add a staff member'}
      description="Each person signs in with their own username. The role decides what they can see and do."
      onClose={onCancel}
      closeOnBackdrop={false}
      size="medium"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group form-group-wide">
              <label htmlFor="staff-name">
                Full name <span className="required">*</span>
              </label>
              <input
                id="staff-name"
                name="full_name"
                type="text"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="e.g. Priya Sharma"
                maxLength={100}
                className={errors.full_name ? 'input-error' : ''}
                aria-invalid={Boolean(errors.full_name)}
              />
              {errors.full_name && <p className="field-error">{errors.full_name}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="staff-username">
                Username <span className="required">*</span>
              </label>
              <input
                id="staff-username"
                name="username"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                value={formData.username}
                onChange={handleChange}
                placeholder="e.g. priya"
                maxLength={50}
                className={errors.username ? 'input-error' : ''}
                aria-invalid={Boolean(errors.username)}
              />
              {errors.username && <p className="field-error">{errors.username}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="staff-role">
                Role <span className="required">*</span>
              </label>
              <select id="staff-role" name="role" value={formData.role} onChange={handleChange} disabled={isSelf}>
                {allowedRoles.map((role) => (
                  <option key={role} value={role}>
                    {ROLES[role].label}
                  </option>
                ))}
              </select>
              {isSelf && <p className="field-help">You cannot change your own role.</p>}
            </div>

            <div className="form-group">
              <label htmlFor="staff-phone">Phone</label>
              <input
                id="staff-phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Optional"
                maxLength={20}
                className={errors.phone ? 'input-error' : ''}
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone && <p className="field-error">{errors.phone}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="staff-joined">Joined on</label>
              <input id="staff-joined" name="joined_on" type="date" value={formData.joined_on} onChange={handleChange} />
              <p className="field-help">Pay in the first month starts from this date.</p>
            </div>

            {canSetSalary && (
              <div className="form-group">
                <label htmlFor="staff-salary">Monthly salary</label>
                <div className="input-with-prefix">
                  <span className="input-prefix" aria-hidden="true">₹</span>
                  <input
                    id="staff-salary"
                    name="monthly_salary"
                    type="number"
                    min="0"
                    step="1"
                    value={formData.monthly_salary}
                    onChange={handleChange}
                    placeholder="Not on the payroll"
                    className={errors.monthly_salary ? 'input-error' : ''}
                    aria-invalid={Boolean(errors.monthly_salary)}
                  />
                </div>
                {errors.monthly_salary ? (
                  <p className="field-error">{errors.monthly_salary}</p>
                ) : (
                  <p className="field-help">Used for pay in the Attendance Report.</p>
                )}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="staff-password">
                {isEditing ? 'New password' : 'Password'} {!isEditing && <span className="required">*</span>}
              </label>
              <input
                id="staff-password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                className={errors.password ? 'input-error' : ''}
                aria-invalid={Boolean(errors.password)}
              />
              {errors.password ? (
                <p className="field-error">{errors.password}</p>
              ) : (
                <p className="field-help">
                  {isEditing ? 'Leave empty to keep the current password.' : `At least ${MIN_PASSWORD_LENGTH} characters.`}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add staff member'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default StaffForm;
