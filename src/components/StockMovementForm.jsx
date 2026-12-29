// components/StockMovementForm.jsx
// Dialog that changes the stock of one inventory item:
// a purchase, usage, wastage, or a physical stock count.
// A purchase can also be saved as an expense in the same step.
//
// Props:
//   item          - the inventory item
//   initialType   - which kind of change to start with (default 'purchase')
//   canAddExpense - true if this role may record expenses
//   onSubmit      - called with the movement data when it is valid
//   onCancel      - closes the dialog

import { useState } from 'react';
import Modal from './Modal';
import { MOVEMENT_TYPES, PAYMENT_METHODS } from '../utils/operations';
import { formatPrice, formatQuantity } from '../utils/formatters';

function StockMovementForm({ item, initialType = 'purchase', canAddExpense, onSubmit, onCancel }) {
  const [type, setType] = useState(initialType);
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState(String(Number(item.cost_per_unit)));
  const [recordExpense, setRecordExpense] = useState(canAddExpense);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const inStock = Number(item.quantity);
  const amount = quantity === '' || isNaN(quantity) ? null : Number(quantity);
  const movement = MOVEMENT_TYPES[type];

  // What the stock will be after saving
  let stockAfter = null;
  if (amount !== null) {
    stockAfter = type === 'count' ? amount : inStock + movement.sign * amount;
  }
  const purchaseTotal = type === 'purchase' && amount !== null && !isNaN(unitCost) ? amount * Number(unitCost) : 0;

  function changeType(newType) {
    setType(newType);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    // Same rules as the server (backend/controllers/inventoryController.js)
    if (amount === null || amount < 0 || (type !== 'count' && amount === 0)) {
      setError(type === 'count' ? 'Enter the quantity you counted' : 'Enter a quantity above 0');
      return;
    }
    if (stockAfter < 0) {
      setError(`Only ${formatQuantity(inStock, item.unit)} is in stock`);
      return;
    }
    if (type === 'purchase' && (unitCost === '' || isNaN(unitCost) || Number(unitCost) < 0)) {
      setError('Enter the cost per unit (0 or more)');
      return;
    }

    setSaving(true);
    await onSubmit({
      movement_type: type,
      quantity: amount,
      unit_cost: type === 'purchase' ? Number(unitCost) : undefined,
      record_expense: type === 'purchase' && canAddExpense && recordExpense,
      payment_method: paymentMethod,
      note: note.trim(),
    });
    setSaving(false);
  }

  return (
    <Modal
      title={`Update stock · ${item.name}`}
      description={`In stock now: ${formatQuantity(inStock, item.unit)}`}
      onClose={onCancel}
      closeOnBackdrop={false}
      size="small"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="segmented segmented-full" role="group" aria-label="What happened to the stock">
            {Object.keys(MOVEMENT_TYPES).map((key) => (
              <button
                key={key}
                type="button"
                className={type === key ? 'segmented-option active' : 'segmented-option'}
                aria-pressed={type === key}
                onClick={() => changeType(key)}
              >
                {MOVEMENT_TYPES[key].label}
              </button>
            ))}
          </div>
          <p className="field-help movement-help">{movement.help}</p>

          <div className="form-grid">
            <div className={type === 'purchase' ? 'form-group' : 'form-group form-group-wide'}>
              <label htmlFor="movement-quantity">
                {movement.quantityLabel} ({item.unit}) <span className="required">*</span>
              </label>
              <input
                id="movement-quantity"
                type="number"
                min="0"
                step="any"
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value);
                  setError('');
                }}
                className={error ? 'input-error' : ''}
                aria-invalid={Boolean(error)}
                aria-describedby="movement-error"
              />
            </div>

            {type === 'purchase' && (
              <div className="form-group">
                <label htmlFor="movement-cost">Cost per {item.unit}</label>
                <div className="input-with-prefix">
                  <span className="input-prefix" aria-hidden="true">₹</span>
                  <input
                    id="movement-cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={unitCost}
                    onChange={(event) => setUnitCost(event.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="field-error movement-error" id="movement-error">
              {error}
            </p>
          )}

          {stockAfter !== null && stockAfter >= 0 && (
            <dl className="bill movement-preview">
              <div className="bill-row">
                <dt>Stock after this</dt>
                <dd className="num">{formatQuantity(stockAfter, item.unit)}</dd>
              </div>
              {type === 'purchase' && (
                <div className="bill-row">
                  <dt>Purchase total</dt>
                  <dd className="num">{formatPrice(purchaseTotal)}</dd>
                </div>
              )}
            </dl>
          )}

          {type === 'purchase' && canAddExpense && (
            <>
              <label className="switch-row">
                <span className="switch-row-text">
                  <span className="switch-row-title">Record as an expense</span>
                  <span className="switch-row-help">Adds the purchase total to Expenses</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="switch-input"
                  checked={recordExpense}
                  onChange={(event) => setRecordExpense(event.target.checked)}
                />
              </label>
              {recordExpense && (
                <div className="form-group movement-payment">
                  <label htmlFor="movement-payment">Paid by</label>
                  <select id="movement-payment" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                    {Object.keys(PAYMENT_METHODS).map((method) => (
                      <option key={method} value={method}>
                        {PAYMENT_METHODS[method]}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          <div className="form-group movement-note">
            <label htmlFor="movement-note">Note</label>
            <input
              id="movement-note"
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={type === 'wastage' ? 'e.g. Spoiled overnight' : 'Optional'}
              maxLength={200}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default StockMovementForm;
