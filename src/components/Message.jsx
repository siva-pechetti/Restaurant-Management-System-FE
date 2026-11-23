// components/Message.jsx
// Shows a success or error message in the bottom-right corner.
// "message" looks like: { type: 'success', text: 'Category added successfully' }
//
// Success messages hide automatically after 4 seconds.
// Error messages stay until the user closes them, so they are not missed.

import { useEffect } from 'react';
import { CircleCheck, CircleAlert, X } from 'lucide-react';

function Message({ message, onClose }) {
  useEffect(() => {
    if (!message || message.type === 'error') return;

    const timer = setTimeout(onClose, 4000);
    // If a new message appears before 4 seconds, cancel the old timer
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  const Icon = message.type === 'error' ? CircleAlert : CircleCheck;

  return (
    <div className={`message message-${message.type}`} role="alert">
      <Icon className="message-icon" size={18} aria-hidden="true" />
      <span className="message-text">{message.text}</span>
      <button type="button" className="message-close" onClick={onClose} aria-label="Close message">
        <X size={16} />
      </button>
    </div>
  );
}

export default Message;
