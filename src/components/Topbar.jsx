// components/Topbar.jsx
// The bar at the top of every page: the page title and breadcrumb on the left,
// and on the right a dish search, the new-orders bell and the signed-in user.
//
// Props:
//   page         - the open page from navigation.js
//   pendingCount - orders waiting to be started (shown on the bell)
//   onNavigate   - opens a page, e.g. onNavigate('menu', { search: 'naan' })
//   onOpenMenu   - opens the sidebar on tablets and phones

import { useState } from 'react';
import { Bell, Menu, Search } from 'lucide-react';

function Topbar({ page, pendingCount, onNavigate, onOpenMenu }) {
  const [searchText, setSearchText] = useState('');

  // Searching opens the Menu page filtered by the typed text
  function handleSearch(event) {
    event.preventDefault();
    onNavigate('menu', { search: searchText.trim() });
    setSearchText('');
  }

  return (
    <header className="topbar">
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
            <span className="profile-name">Admin</span>
            <span className="profile-role">Restaurant manager</span>
          </span>
          <span className="avatar" aria-hidden="true">AD</span>
        </div>
      </div>
    </header>
  );
}

export default Topbar;
