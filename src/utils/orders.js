// utils/orders.js
// Labels and rules for orders and tables, shared by the Point of Sale,
// Orders, Tables and Dashboard pages.

import { Bike, ShoppingBag, UtensilsCrossed } from 'lucide-react';

// How each order status is shown. "tone" picks the colour of the status pill.
export const ORDER_STATUS = {
  pending: { label: 'Pending', tone: 'amber' },
  preparing: { label: 'Preparing', tone: 'blue' },
  ready: { label: 'Ready', tone: 'green' },
  completed: { label: 'Completed', tone: 'grey' },
  cancelled: { label: 'Cancelled', tone: 'red' },
};

export const ACTIVE_STATUSES = ['pending', 'preparing', 'ready'];

// The next step for an active order: the button text and the status it moves to
export const NEXT_STEP = {
  pending: { label: 'Start preparing', status: 'preparing' },
  preparing: { label: 'Mark ready', status: 'ready' },
  ready: { label: 'Complete', status: 'completed' },
};

// Dine in / Takeaway / Delivery
export const ORDER_TYPES = {
  dine_in: { label: 'Dine in', icon: UtensilsCrossed },
  takeaway: { label: 'Takeaway', icon: ShoppingBag },
  delivery: { label: 'Delivery', icon: Bike },
};

// Colours for the order-type chart (checked for colour-blind readers)
export const ORDER_TYPE_COLORS = {
  dine_in: '#d9561f',
  takeaway: '#2a78d6',
  delivery: '#1baf7a',
};

// How each table status is shown
export const TABLE_STATUS = {
  available: { label: 'Available', tone: 'green' },
  occupied: { label: 'Occupied', tone: 'orange' },
  reserved: { label: 'Reserved', tone: 'blue' },
};

export function isActiveOrder(order) {
  return ACTIVE_STATUSES.includes(order.status);
}

// "Table T2" for dine-in orders, otherwise "Takeaway" or "Delivery"
export function describeOrderPlace(order) {
  if (order.order_type === 'dine_in') {
    return order.table_name ? `Table ${order.table_name}` : 'Dine in';
  }
  return ORDER_TYPES[order.order_type].label;
}

// Works out a bill preview at the Point of Sale.
// The server does the same sum again when the order is placed (backend/config/pricing.js).
export function calculateBill(cartLines, discountPercent, taxRate) {
  const round = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;

  const subtotal = round(cartLines.reduce((sum, line) => sum + Number(line.price) * line.quantity, 0));
  const discount = round((subtotal * discountPercent) / 100);
  const tax = round((subtotal - discount) * taxRate);
  const total = round(subtotal - discount + tax);

  return { subtotal, discount, tax, total };
}
