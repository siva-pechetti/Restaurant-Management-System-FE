// components/Topbar.jsx
// The bar at the top of every page: the page title and breadcrumb on the left,
// and on the right a dish search, the new-orders bell, the signed-in user
// (name and role), a change-password button and a sign-out button.
//
// Props:
//   page         - the open page from navigation.js
//   pendingCount - orders waiting to be started (shown on the bell)
//   onNavigate   - opens a page, e.g. onNavigate('menu', { search: 'naan' })
//   onOpenMenu   - opens the sidebar on tablets and phones

import { useState } from 'react';
import { Bell, KeyRound, LogOut, Menu, Search } from 'lucide-react';
import ChangePasswordForm from './ChangePasswordForm';
import { useAuth } from '../auth/AuthContext';
import { getInitials } from '../utils/formatters';

function Topbar({ page, pendingCount, onNavigate, onOpenMenu }) {
  const { user, can, logout } = useAuth();
  const [searchText, setSearchText] = useState('');
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  // Searching opens the dish list this role works with, filtered by the typed text:
  // the Menu page for the owner and manager, the Point of Sale for the cashier
  function handleSearch(event) {
    event.preventDefault();
    onNavigate(can('menu.manage') ? 'menu' : 'pos', { search: searchText.trim() });
    setSearchText('');
  }

  return (
    <header className="topbar">
      {showPasswordForm && <ChangePasswordForm onClose={() => setShowPasswordForm(false)} />}

      <button
        type="button"
        className="icon-button topbar-menu-button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        aria-controls="sidebar"
      >
        <Menu size={20} />
      </button>

      <div className="topbar-title">
        <h1>{page.label}</h1>
        <p className="breadcrumb">
          <button type="button" onClick={() => onNavigate('dashboard')}>
            Dashboard
          </button>
          <span aria-hidden="true">/</span>
          <span>{page.crumb}</span>
        </p>
      </div>

      <div className="topbar-actions">
        <form className="topbar-search" role="search" onSubmit={handleSearch}>
          <Search size={17} aria-hidden="true" />
          <label htmlFor="topbar-search" className="sr-only">Search dishes</label>
          <input
            id="topbar-search"
            type="text"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search dishes…"
          />
        </form>

        <button
          type="button"
          className="topbar-icon-button"
          onClick={() => onNavigate('orders', { status: 'pending' })}
          aria-label={pendingCount > 0 ? `${pendingCount} new orders waiting` : 'No new orders'}
          title={pendingCount > 0 ? `${pendingCount} new orders waiting` : 'No new orders'}
        >
          <Bell size={19} strokeWidth={1.8} />
          {pendingCount > 0 && <span className="topbar-dot" aria-hidden="true" />}
        </button>

        <div className="profile">
          <span className="profile-text">
            <span className="profile-name">{user.full_name}</span>
            <span className="profile-role">{user.role_label}</span>
          </span>
          <span className="avatar" aria-hidden="true">{getInitials(user.full_name)}</span>
        </div>

        <button
          type="button"
          className="topbar-icon-button"
          onClick={() => setShowPasswordForm(true)}
          aria-label="Change your password"
          title="Change your password"
        >
          <KeyRound size={18} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          className="topbar-icon-button"
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={18} strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}

export default Topbar;
