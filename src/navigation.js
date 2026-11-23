// navigation.js
// Every page of the app in one list. The sidebar, the top bar title
// and App.jsx all read from here, so a new page only has to be added once.

import {
  Armchair,
  ChartColumnBig,
  ClipboardList,
  LayoutDashboard,
  Layers,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';

export const PAGES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Main', crumb: 'Overview' },
  { id: 'pos', label: 'Point of Sale', icon: ShoppingBag, group: 'Main', crumb: 'New order' },
  { id: 'orders', label: 'Orders', icon: ClipboardList, group: 'Main', crumb: 'Order list' },
  { id: 'tables', label: 'Tables', icon: Armchair, group: 'Main', crumb: 'Floor plan' },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed, group: 'Menu management', crumb: 'Dish list' },
  { id: 'categories', label: 'Categories', icon: Layers, group: 'Menu management', crumb: 'Menu sections' },
  { id: 'reports', label: 'Sales Reports', icon: ChartColumnBig, group: 'Insights', crumb: 'Sales' },
];

export const PAGE_GROUPS = ['Main', 'Menu management', 'Insights'];

export function getPage(pageId) {
  return PAGES.find((page) => page.id === pageId) || PAGES[0];
}
