// utils/operations.js
// Labels and colours for the Inventory and Expenses pages.
// The server accepts exactly the same lists (backend/controllers/inventoryController.js
// and backend/controllers/expenseController.js).

// ---------- Inventory ----------

export const INVENTORY_CATEGORIES = [
  'Vegetables',
  'Dairy',
  'Meat & Poultry',
  'Grains & Flour',
  'Spices',
  'Oils',
  'Beverages',
  'Packaging',
  'Cleaning',
  'Other',
];

export const UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'pack', 'dozen', 'bottle'];

// What can happen to stock. "sign" is +1 when stock goes up, -1 when it goes down.
export const MOVEMENT_TYPES = {
  purchase: { label: 'Purchase', tone: 'green', sign: 1, quantityLabel: 'Quantity received', help: 'Stock delivered by a supplier' },
  usage: { label: 'Usage', tone: 'blue', sign: -1, quantityLabel: 'Quantity used', help: 'Used in the kitchen' },
  wastage: { label: 'Wastage', tone: 'red', sign: -1, quantityLabel: 'Quantity wasted', help: 'Spoiled, spilled or expired' },
  count: { label: 'Stock count', tone: 'grey', sign: 0, quantityLabel: 'Counted quantity', help: 'Set the stock to what was counted' },
};

// Where an item stands, from its quantity and reorder level
export function getStockStatus(item) {
  const quantity = Number(item.quantity);
  if (quantity <= 0) return { key: 'out', label: 'Out of stock', tone: 'red', rank: 0 };
  if (quantity <= Number(item.reorder_level)) return { key: 'low', label: 'Running low', tone: 'amber', rank: 1 };
  return { key: 'ok', label: 'In stock', tone: 'green', rank: 2 };
}

// ---------- Expenses ----------

export const EXPENSE_CATEGORIES = [
  'Ingredients',
  'Salaries',
  'Rent',
  'Utilities',
  'Maintenance',
  'Marketing',
  'Supplies',
  'Other',
];

export const PAYMENT_METHODS = {
  cash: 'Cash',
  card: 'Card',
  upi: 'UPI',
  bank_transfer: 'Bank transfer',
};
