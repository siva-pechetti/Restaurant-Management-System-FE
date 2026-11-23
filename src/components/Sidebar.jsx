// components/Sidebar.jsx
// Navigation menu on the left side of the screen.
// On tablets and phones it slides in from the left when the menu button is pressed
// (App.jsx controls this with the "isOpen" prop).
//
// Props:
//   currentPage  - id of the open page
//   onPageChange - called with a page id (and options) to open a page
//   counts       - order counts from the server, e.g. { active: 5, pending: 2 }
//   isOpen       - true when the mobile menu is open
//   onClose      - closes the mobile menu

import { ChefHat, X } from 'lucide-react';
import Logo from './Logo';
import { PAGES, PAGE_GROUPS } from '../navigation';

function Sidebar({ currentPage, onPageChange, counts, isOpen, onClose }) {
  const activeOrders = counts ? counts.active : 0;
  const pendingOrders = counts ? counts.pending : 0;

  return (
    <aside className={isOpen ? 'sidebar open' : 'sidebar'} id="sidebar">
      <div className="sidebar-top">
        <Logo />
        <button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {PAGE_GROUPS.map((group) => (
          <div key={group} className="nav-group">
            <p className="nav-group-label">{group}</p>

            {PAGES.filter((page) => page.group === group).map((page) => {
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
          Open kitchen queue
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
