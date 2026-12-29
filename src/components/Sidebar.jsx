// components/Sidebar.jsx
// Navigation menu on the left side of the screen.
// On tablets and phones it slides in from the left when the menu button is pressed
// (App.jsx controls this with the "isOpen" prop).
//
// Only the pages the signed-in role may open are listed (see navigation.js).
//
// Props:
//   currentPage  - id of the open page
//   onPageChange - called with a page id (and options) to open a page
//   counts       - order counts from the server, e.g. { active: 5, pending: 2 }
//   isOpen       - true when the mobile menu is open
//   onClose      - closes the mobile menu

import { ChefHat, X } from 'lucide-react';
import Logo from './Logo';
import { PAGES, PAGE_GROUPS, canOpenPage } from '../navigation';
import { useAuth } from '../auth/AuthContext';

function Sidebar({ currentPage, onPageChange, counts, isOpen, onClose }) {
  const { can } = useAuth();

  const activeOrders = counts ? counts.active : 0;
  const pendingOrders = counts ? counts.pending : 0;

  const visiblePages = PAGES.filter((page) => canOpenPage(page, can));
  // A group with no visible pages is left out completely
  const visibleGroups = PAGE_GROUPS.filter((group) => visiblePages.some((page) => page.group === group));

  return (
    <aside className={isOpen ? 'sidebar open' : 'sidebar'} id="sidebar">
      <div className="sidebar-top">
        <Logo />
        <button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {visibleGroups.map((group) => (
          <div key={group} className="nav-group">
            <p className="nav-group-label">{group}</p>

            {visiblePages.filter((page) => page.group === group).map((page) => {
              const Icon = page.icon;
              const isActive = currentPage === page.id;

              return (
                <button
                  key={page.id}
                  type="button"
                  className={isActive ? 'nav-link active' : 'nav-link'}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onPageChange(page.id)}
                >
                  <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                  <span className="nav-link-label">{page.label}</span>
                  {/* Orders shows how many orders are still being worked on */}
                  {page.id === 'orders' && activeOrders > 0 && (
                    <span className="nav-badge" aria-label={`${activeOrders} active orders`}>
                      {activeOrders}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Live kitchen card at the bottom of the sidebar */}
      <div className="kitchen-card">
        <span className="kitchen-card-icon" aria-hidden="true">
          <ChefHat size={22} strokeWidth={1.8} />
        </span>
        <p className="kitchen-card-title">
          {activeOrders === 0 ? 'Kitchen is clear' : `${activeOrders} ${activeOrders === 1 ? 'order' : 'orders'} in the kitchen`}
        </p>
        <p className="kitchen-card-text">
          {pendingOrders > 0
            ? `${pendingOrders} waiting to be started`
            : 'New orders from the Point of Sale appear here.'}
        </p>
        <button
          type="button"
          className="btn btn-primary btn-block btn-small"
          onClick={() => onPageChange('orders', { status: 'active' })}
        >
          {can('orders.process') ? 'Open kitchen queue' : 'View kitchen queue'}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
