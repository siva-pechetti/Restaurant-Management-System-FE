// App.jsx
// Main component. It shows the sidebar on the left, the top bar, and the selected page.
//
// Navigation is kept simple: "currentPage" stores which page is open.
// Clicking a sidebar link changes this value, and React shows the matching page.
// "navOptions" can pass extra information to the page being opened, for example
// goToPage('pos', { tableId: 3 }) opens the Point of Sale with table 3 already chosen.

import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Dashboard from './pages/Dashboard';
import PointOfSale from './pages/PointOfSale';
import Orders from './pages/Orders';
import Tables from './pages/Tables';
import Menu from './pages/Menu';
import Categories from './pages/Categories';
import Reports from './pages/Reports';
import { getOrderCounts } from './services/api';
import { getPage } from './navigation';
import { APP_NAME } from './components/Logo';
import './App.css';

// How often the order counts (sidebar badge and bell) are refreshed
const COUNTS_REFRESH_MS = 30000;

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [navOptions, setNavOptions] = useState({});
  // Changes on every navigation, so the page is rebuilt with its new options
  const [navKey, setNavKey] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [counts, setCounts] = useState(null); // { pending, preparing, ready, active, ... }

  // Open a page, close the mobile menu and start at the top of the new page
  function goToPage(pageId, options = {}) {
    setCurrentPage(pageId);
    setNavOptions(options);
    setNavKey((key) => key + 1);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }

  // Order counts for the sidebar badge, the kitchen card and the bell
  async function refreshCounts() {
    try {
      setCounts(await getOrderCounts());
    } catch {
      // Not important enough to show an error; the pages show their own errors
    }
  }

  // Load the counts now, then every 30 seconds
  useEffect(() => {
    refreshCounts();
    const timer = setInterval(refreshCounts, COUNTS_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  // Show the page name in the browser tab
  useEffect(() => {
    document.title = `${getPage(currentPage).label} · ${APP_NAME}`;
  }, [currentPage]);

  // Close the mobile menu with the Esc key
  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  // Props shared by the pages
  // ("key" is given separately below: React does not allow it inside a spread object)
  const pageProps = { navOptions, onNavigate: goToPage, onOrdersChanged: refreshCounts };

  return (
    <div className="app">
      <Sidebar
        currentPage={currentPage}
        onPageChange={goToPage}
        counts={counts}
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      {/* Dark layer behind the open mobile menu; clicking it closes the menu */}
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}

      <div className="main">
        <Topbar
          page={getPage(currentPage)}
          pendingCount={counts ? counts.pending : 0}
          onNavigate={goToPage}
          onOpenMenu={() => setMenuOpen(true)}
        />

        <main className="main-content">
          {currentPage === 'dashboard' && <Dashboard key={navKey} {...pageProps} />}
          {currentPage === 'pos' && <PointOfSale key={navKey} {...pageProps} />}
          {currentPage === 'orders' && <Orders key={navKey} {...pageProps} />}
          {currentPage === 'tables' && <Tables key={navKey} {...pageProps} />}
          {currentPage === 'menu' && <Menu key={navKey} {...pageProps} />}
          {currentPage === 'categories' && <Categories key={navKey} {...pageProps} />}
          {currentPage === 'reports' && <Reports key={navKey} {...pageProps} />}
        </main>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} {APP_NAME} · Restaurant Management System</span>
          <a href="/images/menu/CREDITS.md" target="_blank" rel="noreferrer">
            Photo credits
          </a>
        </footer>
      </div>
    </div>
  );
}

export default App;
