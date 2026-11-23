// components/ErrorState.jsx
// Shown inside a card when its data could not be loaded,
// with a "Try again" button that loads it again.

import { CircleAlert, RefreshCw } from 'lucide-react';

function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state" role="alert">
      <CircleAlert className="error-state-icon" size={20} aria-hidden="true" />
      <div className="error-state-text">
        <p className="error-state-title">Couldn't load this data</p>
        <p>{message}</p>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-small" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}

export default ErrorState;
