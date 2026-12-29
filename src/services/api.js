// services/api.js
// Every call to the backend is written in this one file.
// Pages use these functions instead of calling axios directly,
// so if the API address changes, we only update it here.

import axios from 'axios';

// Address of the backend. It can be changed with VITE_API_URL in a .env file.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// ---------- Sign-in token ----------
// After signing in, the server gives the browser a token. We keep it in localStorage
// (so a page refresh does not sign you out) and send it with every request.

const TOKEN_KEY = 'cloche_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

// Add "Authorization: Bearer <token>" to every request
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// When the server answers 401 (token missing, expired or the account was deactivated),
// AuthContext is told, and it sends the user back to the sign-in page.
let onSessionEnded = () => {};

export function setSessionEndedHandler(handler) {
  onSessionEnded = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const wasLogin = error.config && error.config.url === '/auth/login';
    if (error.response && error.response.status === 401 && !wasLogin) {
      onSessionEnded(error.response.data && error.response.data.message);
    }
    return Promise.reject(error);
  }
);

// ---------- Signing in ----------

// Returns { token, user }. "user.permissions" lists what this person's role may do.
export async function login(username, password) {
  const response = await api.post('/auth/login', { username, password });
  return response.data;
}

export async function getCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}

export async function logout() {
  const response = await api.post('/auth/logout');
  return response.data;
}

export async function changePassword(currentPassword, newPassword) {
  const response = await api.post('/auth/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
  });
  return response.data;
}

// ---------- Categories ----------

export async function getCategories() {
  const response = await api.get('/categories');
  return response.data;
}

export async function createCategory(category) {
  const response = await api.post('/categories', category);
  return response.data;
}

export async function updateCategory(id, category) {
  const response = await api.put(`/categories/${id}`, category);
  return response.data;
}

export async function deleteCategory(id) {
  const response = await api.delete(`/categories/${id}`);
  return response.data;
}

// ---------- Food Items ----------

export async function getFoodItems() {
  const response = await api.get('/food-items');
  return response.data;
}

export async function getFoodItemById(id) {
  const response = await api.get(`/food-items/${id}`);
  return response.data;
}

export async function createFoodItem(foodItem) {
  const response = await api.post('/food-items', foodItem);
  return response.data;
}

export async function updateFoodItem(id, foodItem) {
  const response = await api.put(`/food-items/${id}`, foodItem);
  return response.data;
}

export async function deleteFoodItem(id) {
  const response = await api.delete(`/food-items/${id}`);
  return response.data;
}

// Every price change: dish, old price, new price, who and when (owner and manager)
export async function getPriceChanges() {
  const response = await api.get('/food-items/price-changes');
  return response.data;
}

// Turns a food item on or off for customers.
// It sends the same item back with only "is_available" changed,
// so it uses the normal update endpoint (no special API is needed).
export async function setFoodItemAvailability(item, isAvailable) {
  return updateFoodItem(item.id, {
    name: item.name,
    description: item.description,
    category_id: item.category_id,
    price: item.price,
    image_url: item.image_url,
    is_available: isAvailable,
  });
}

// ---------- Orders ----------

// status: 'active', 'pending', 'preparing', 'ready', 'completed', 'cancelled' or undefined for all
export async function getOrders(status, limit) {
  const response = await api.get('/orders', { params: { status, limit } });
  return response.data;
}

export async function getOrderCounts() {
  const response = await api.get('/orders/counts');
  return response.data;
}

// The tax rate used for the bill preview at the Point of Sale
export async function getPricing() {
  const response = await api.get('/orders/pricing');
  return response.data;
}

export async function checkPromoCode(code) {
  const response = await api.get(`/orders/promo/${encodeURIComponent(code)}`);
  return response.data;
}

export async function createOrder(order) {
  const response = await api.post('/orders', order);
  return response.data;
}

export async function updateOrderStatus(id, status) {
  const response = await api.patch(`/orders/${id}/status`, { status });
  return response.data;
}

// ---------- Dining tables ----------

export async function getTables() {
  const response = await api.get('/tables');
  return response.data;
}

export async function createTable(table) {
  const response = await api.post('/tables', table);
  return response.data;
}

export async function updateTable(id, table) {
  const response = await api.put(`/tables/${id}`, table);
  return response.data;
}

export async function updateTableStatus(id, status) {
  const response = await api.patch(`/tables/${id}/status`, { status });
  return response.data;
}

export async function deleteTable(id) {
  const response = await api.delete(`/tables/${id}`);
  return response.data;
}

// ---------- Reports ----------

// Sales for the last "days" days (today included)
export async function getSalesSummary(days) {
  const response = await api.get('/reports/summary', { params: { days } });
  return response.data;
}

// ---------- Staff ----------

export async function getStaff() {
  const response = await api.get('/staff');
  return response.data;
}

export async function createStaff(staff) {
  const response = await api.post('/staff', staff);
  return response.data;
}

export async function updateStaff(id, staff) {
  const response = await api.put(`/staff/${id}`, staff);
  return response.data;
}

// ---------- Attendance ----------

// Every active staff member with today's check-in and check-out
export async function getTodayAttendance() {
  const response = await api.get('/attendance/today');
  return response.data;
}

export async function checkInStaff(userId) {
  const response = await api.post('/attendance/check-in', { user_id: userId });
  return response.data;
}

export async function checkOutStaff(userId) {
  const response = await api.post('/attendance/check-out', { user_id: userId });
  return response.data;
}

// The monthly report for "2026-12": a register of every day, totals and (for the owner) pay
export async function getMonthlyAttendance(month) {
  const response = await api.get('/attendance/monthly', { params: { month } });
  return response.data;
}

// History for the last "days" days; userId is optional (owner and manager)
export async function getAttendanceHistory(days, userId) {
  const response = await api.get('/attendance', { params: { days, user_id: userId || undefined } });
  return response.data;
}

// ---------- Inventory ----------

export async function getInventory() {
  const response = await api.get('/inventory');
  return response.data;
}

// The latest stock movements (optionally for one item)
export async function getStockMovements(itemId, limit) {
  const response = await api.get('/inventory/movements', { params: { item_id: itemId || undefined, limit } });
  return response.data;
}

export async function createInventoryItem(item) {
  const response = await api.post('/inventory', item);
  return response.data;
}

export async function updateInventoryItem(id, item) {
  const response = await api.put(`/inventory/${id}`, item);
  return response.data;
}

export async function deleteInventoryItem(id) {
  const response = await api.delete(`/inventory/${id}`);
  return response.data;
}

// movement: { movement_type, quantity, unit_cost, note, record_expense, payment_method }
export async function recordStockMovement(id, movement) {
  const response = await api.post(`/inventory/${id}/movements`, movement);
  return response.data;
}

// ---------- Expenses ----------

export async function getExpenses(days, category) {
  const response = await api.get('/expenses', { params: { days, category: category || undefined } });
  return response.data;
}

// Totals, per category and the sales for the same period (for the profit)
export async function getExpenseSummary(days) {
  const response = await api.get('/expenses/summary', { params: { days } });
  return response.data;
}

export async function createExpense(expense) {
  const response = await api.post('/expenses', expense);
  return response.data;
}

export async function updateExpense(id, expense) {
  const response = await api.put(`/expenses/${id}`, expense);
  return response.data;
}

export async function deleteExpense(id) {
  const response = await api.delete(`/expenses/${id}`);
  return response.data;
}

// ---------- Error helper ----------

// Turns a failed API call into a message we can show to the user.
export function getErrorMessage(error) {
  // The server replied with an error message (for example "Category name is required")
  if (error.response && error.response.data && error.response.data.message) {
    return error.response.data.message;
  }
  // The request was sent but the server did not reply (backend not running)
  if (error.request) {
    return 'Cannot connect to the server. Please make sure the backend is running.';
  }
  return 'Something went wrong. Please try again.';
}
