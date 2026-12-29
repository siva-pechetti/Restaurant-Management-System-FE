// navigation.js
// Every page of the app in one list. The sidebar, the top bar title
// and App.jsx all read from here, so a new page only has to be added once.
//
// "permission" says who may open the page (see backend/config/permissions.js).
// A page without one is open to everyone who is signed in.
// The sidebar hides pages the user may not open, and App.jsx refuses to show them.

import {
  Armchair,
  Boxes,
  CalendarCheck,
  CalendarRange,
  ChartColumnBig,
  ClipboardList,
  History,
  LayoutDashboard,
  Layers,
  ReceiptIndianRupee,
  ShoppingBag,
  Users,
  UtensilsCrossed,
} from 'lucide-react';

export const PAGES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Main', crumb: 'Overview' },
  { id: 'pos', label: 'Point of Sale', icon: ShoppingBag, group: 'Main', crumb: 'New order', permission: 'orders.create' },
  { id: 'orders', label: 'Orders', icon: ClipboardList, group: 'Main', crumb: 'Order list', permission: 'orders.view' },
  { id: 'tables', label: 'Tables', icon: Armchair, group: 'Main', crumb: 'Floor plan', permission: 'tables.view' },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed, group: 'Menu management', crumb: 'Dish list', permission: 'menu.manage' },
  { id: 'categories', label: 'Categories', icon: Layers, group: 'Menu management', crumb: 'Menu sections', permission: 'menu.manage' },
  { id: 'prices', label: 'Price History', icon: History, group: 'Menu management', crumb: 'Price changes', permission: 'prices.history' },
  { id: 'inventory', label: 'Inventory', icon: Boxes, group: 'Operations', crumb: 'Stock levels', permission: 'inventory.view' },
  { id: 'expenses', label: 'Expenses', icon: ReceiptIndianRupee, group: 'Operations', crumb: 'Expenses and profit', permission: 'expenses.view' },
  { id: 'staff', label: 'Staff', icon: Users, group: 'Team', crumb: 'Staff accounts', permission: 'staff.view' },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, group: 'Team', crumb: 'Check-in and check-out', permission: 'attendance.record' },
  { id: 'attendance-report', label: 'Attendance Report', icon: CalendarRange, group: 'Team', crumb: 'Monthly attendance and payroll', permission: 'attendance.view' },
  { id: 'reports', label: 'Sales Reports', icon: ChartColumnBig, group: 'Insights', crumb: 'Sales', permission: 'reports.view' },
];

export const PAGE_GROUPS = ['Main', 'Menu management', 'Operations', 'Team', 'Insights'];

export function getPage(pageId) {
  return PAGES.find((page) => page.id === pageId) || PAGES[0];
}

// "can" is the function from useAuth()
export function canOpenPage(page, can) {
  return !page.permission || can(page.permission);
}
