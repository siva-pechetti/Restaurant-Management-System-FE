// App.jsx
// Main component. Until someone signs in it shows the sign-in page. After that it
// shows the sidebar on the left, the top bar, and the selected page.
//
// Navigation is kept simple: "currentPage" stores which page is open.
// Clicking a sidebar link changes this value, and React shows the matching page.
// "navOptions" can pass extra information to the page being opened, for example
// goToPage('pos', { tableId: 3 }) opens the Point of Sale with table 3 already chosen.
//
// Role-based access: every page in navigation.js names the permission it needs.
// A page the signed-in role may not open is never rendered; "Access denied" is shown instead.

import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import AccessDenied from './components/AccessDenied';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import PointOfSale from './pages/PointOfSale';
import Orders from './pages/Orders';
import Tables from './pages/Tables';
import Menu from './pages/Menu';
import Categories from './pages/Categories';
import PriceHistory from './pages/PriceHistory';
import Inventory from './pages/Inventory';
import Expenses from './pages/Expenses';
import Staff from './pages/Staff';
import Attendance from './pages/Attendance';
import AttendanceReport from './pages/AttendanceReport';
import Reports from './pages/Reports';
import { getOrderCounts } from './services/api';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { canOpenPage, getPage } from './navigation';
import { APP_NAME } from './components/Logo';
import './App.css';

// How often the order counts (sidebar badge and bell) are refreshed
const COUNTS_REFRESH_MS = 30000;

// Which component shows each page id from navigation.js
const PAGE_COMPONENTS = {
  dashboard: Dashboard,
  pos: PointOfSale,
  orders: Orders,
  tables: Tables,
  menu: Menu,
  categories: Categories,
  prices: PriceHistory,
  inventory: Inventory,
  expenses: Expenses,
  staff: Staff,
  attendance: Attendance,
  'attendance-report': AttendanceReport,
  reports: Reports,
};

function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  );
}

// Decides between the sign-in page and the app itself
function AppGate() {
  const { user, checking } = useAuth();

  useEffect(() => {
    if (!user) document.title = `Sign in · ${APP_NAME}`;
  }, [user]);

  if (checking) {
    return (
      <div className="app-loading" role="status">
        Loading…
      </div>
    );
  }
  if (!user) {
    return <Login />;
  }
  // "key" starts the app fresh (back on the dashboard) when a different person signs in
  return <AppShell key={user.id} />;
}

function AppShell() {
  const { can } = useAuth();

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

  const page = getPage(currentPage);
  const PageComponent = PAGE_COMPONENTS[page.id];
  const allowed = canOpenPage(page, can);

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
          page={page}
          pendingCount={counts ? counts.pending : 0}
          onNavigate={goToPage}
          onOpenMenu={() => setMenuOpen(true)}
        />

        <main className="main-content">
          {/* The role check: a page this role may not open is never rendered */}
          {allowed ? (
            <PageComponent key={navKey} {...pageProps} />
          ) : (
            <AccessDenied pageLabel={page.label} onNavigate={goToPage} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
