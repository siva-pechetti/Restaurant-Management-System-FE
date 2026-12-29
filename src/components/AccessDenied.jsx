// components/AccessDenied.jsx
// Shown instead of a page that the signed-in role is not allowed to open.
//
// Props:
//   pageLabel  - name of the page that was asked for
//   onNavigate - opens another page

import { Lock } from 'lucide-react';
import EmptyState from './EmptyState';
import { useAuth } from '../auth/AuthContext';

function AccessDenied({ pageLabel, onNavigate }) {
  const { user } = useAuth();

  return (
    <div className="page">
      <div className="card card-padded">
        <EmptyState
          icon={Lock}
          title="You don't have access to this page"
          text={`${pageLabel} is not available for the ${user.role_label} role. Ask the owner if you need it.`}
          action={
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('dashboard')}>
              Back to the dashboard
            </button>
          }
        />
      </div>
    </div>
  );
}

export default AccessDenied;
