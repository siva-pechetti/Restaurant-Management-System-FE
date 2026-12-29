// components/ChangePasswordForm.jsx
// Dialog where the signed-in person changes their own password
// (opened with the key button in the top bar).
//
// Props:
//   onClose - closes the dialog

import { useState } from 'react';
import Modal from './Modal';
import { changePassword, getErrorMessage } from '../services/api';

// The server checks the same rule (backend/controllers/authController.js)
const MIN_PASSWORD_LENGTH = 8;

function ChangePasswordForm({ onClose }) {
  const [formData, setFormData] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  }

  function validate() {
    const newErrors = {};
    if (formData.current === '') newErrors.current = 'Enter your current password';
    if (formData.next.length < MIN_PASSWORD_LENGTH) {
      newErrors.next = `Use at least ${MIN_PASSWORD_LENGTH} characters`;
    } else if (formData.next !== formData.confirm) {
      newErrors.confirm = 'The two new passwords do not match';
    }
    return newErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    try {
      await changePassword(formData.current, formData.next);
      setDone(true);
    } catch (error) {
      setErrors({ current: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <Modal title="Password changed" onClose={onClose} size="small">
        <div className="modal-body">
          <p className="confirm-message">Use your new password the next time you sign in.</p>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Change your password"
      description="Other devices signed in with the old password will be signed out."
      onClose={onClose}
      closeOnBackdrop={false}
      size="small"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="form-group">
            <label htmlFor="password-current">Current password</label>
            <input
              id="password-current"
              name="current"
              type="password"
              autoComplete="current-password"
              value={formData.current}
              onChange={handleChange}
              className={errors.current ? 'input-error' : ''}
              aria-invalid={Boolean(errors.current)}
            />
            {errors.current && <p className="field-error">{errors.current}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="password-next">New password</label>
            <input
              id="password-next"
              name="next"
              type="password"
              autoComplete="new-password"
              value={formData.next}
              onChange={handleChange}
              className={errors.next ? 'input-error' : ''}
              aria-invalid={Boolean(errors.next)}
            />
            {errors.next ? (
              <p className="field-error">{errors.next}</p>
            ) : (
              <p className="field-help">At least {MIN_PASSWORD_LENGTH} characters.</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password-confirm">New password again</label>
            <input
              id="password-confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              value={formData.confirm}
              onChange={handleChange}
              className={errors.confirm ? 'input-error' : ''}
              aria-invalid={Boolean(errors.confirm)}
            />
            {errors.confirm && <p className="field-error">{errors.confirm}</p>}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Change password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default ChangePasswordForm;
