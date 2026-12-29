// components/ConfirmDialog.jsx
// "Are you sure?" dialog used before deleting something.
//
// Props:
//   title        - e.g. "Delete category?"
//   message      - explanation shown in the dialog
//   note         - optional extra warning shown in a highlighted box
//   confirmLabel - text of the red button (default "Delete")
//   workingLabel - text of the red button while it is working (default "Deleting…")
//   onConfirm    - called when the user confirms (can be async)
//   onCancel     - called when the user cancels or closes the dialog

import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import Modal from './Modal';

function ConfirmDialog({ title, message, note, confirmLabel = 'Delete', workingLabel = 'Deleting…', onConfirm, onCancel }) {
  const [working, setWorking] = useState(false);

  async function handleConfirm() {
    setWorking(true);
    await onConfirm();
    setWorking(false);
  }

  return (
    <Modal title={title} onClose={onCancel} size="small">
      <div className="modal-body">
        <p className="confirm-message">{message}</p>
        {note && (
          <p className="notice">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>{note}</span>
          </p>
        )}
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={handleConfirm} disabled={working}>
          {working ? workingLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
