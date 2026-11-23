// components/Modal.jsx
// A dialog box that appears above the page, used for the add/edit forms
// and for delete confirmations.
//
// Props:
//   title           - heading of the dialog
//   description     - optional grey line under the heading
//   onClose         - called when the user presses Esc, the X button, or (if allowed) the dark background
//   closeOnBackdrop - true to close when the dark background is clicked.
//                     Forms use false, so a stray click does not throw away what was typed.
//   size            - 'small' or 'medium'
//   children        - the content of the dialog

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

// Everything inside the dialog that can receive keyboard focus
const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]';

function Modal({ title, description, onClose, closeOnBackdrop = true, size = 'medium', children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  // When the dialog opens: stop the page behind it from scrolling and focus the first field.
  // When it closes: give focus back to the button that opened it.
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    document.body.classList.add('modal-open');

    const fields = dialogRef.current.querySelectorAll(FOCUSABLE);
    const firstField = Array.from(fields).find((element) => !element.classList.contains('modal-close'));
    if (firstField) firstField.focus();

    return () => {
      document.body.classList.remove('modal-open');
      if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
    };
  }, []);

  // Keyboard support: Esc closes the dialog, and Tab stays inside it
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const fields = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE));
      if (fields.length === 0) return;

      const first = fields[0];
      const last = fields[fields.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function handleBackdropClick(event) {
    // Only close when the click was on the dark background itself, not inside the box
    if (closeOnBackdrop && event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdropClick}>
      <div
        ref={dialogRef}
        className={`modal modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-header">
          <div>
            <h2 id={titleId} className="modal-title">{title}</h2>
            {description && <p className="modal-description">{description}</p>}
          </div>
          <button type="button" className="icon-button modal-close" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

export default Modal;
