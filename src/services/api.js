// services/api.js
// Every call to the backend is written in this one file.
// Pages use these functions instead of calling axios directly,
// so if the API address changes, we only update it here.

import axios from 'axios';

// Address of the backend. It can be changed with VITE_API_URL in a .env file.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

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
