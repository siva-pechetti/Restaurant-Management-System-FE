// utils/formatters.js
// Small helper functions used by more than one page.

// 249.5 -> "₹249.50"   1250 -> "₹1,250.00"
export function formatPrice(price) {
  const amount = Number(price).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `₹${amount}`;
}

// Short money for chart axes: 950 -> "₹950"   12500 -> "₹12.5k"   150000 -> "₹1.5L"
export function formatPriceShort(amount) {
  const value = Number(amount);
  if (value >= 100000) return `₹${trimZero((value / 100000).toFixed(1))}L`;
  if (value >= 1000) return `₹${trimZero((value / 1000).toFixed(1))}k`;
  return `₹${Math.round(value)}`;
}

function trimZero(text) {
  return text.endsWith('.0') ? text.slice(0, -2) : text;
}

// "2026-11-23T06:01:16.118Z" -> "23 Nov 2026"
export function formatDate(dateText) {
  return new Date(dateText).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// "2026-11-23T06:01:16.118Z" -> "11:31 am"
export function formatTime(dateText) {
  return new Date(dateText).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

// "2026-11-23" -> "Mon"   (used under chart columns)
export function formatWeekday(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });
}

// "2026-11-23" -> "23 Nov"
export function formatDayMonth(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// Today's date for the dashboard -> "Monday, 23 November"
export function formatToday() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

// How long ago something happened: "just now", "12 min ago", "3 h ago", "2 days ago"
export function timeAgo(dateText) {
  const minutes = Math.floor((Date.now() - new Date(dateText).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

// Time worked between a check-in and a check-out: "7 h 30 min", "45 min".
// Without an end time it counts up to now (someone still on shift).
export function formatDuration(startText, endText) {
  const end = endText ? new Date(endText).getTime() : Date.now();
  const minutes = Math.max(0, Math.floor((end - new Date(startText).getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} min`;
  return `${hours} h ${minutes % 60} min`;
}

// 2.5, 'kg' -> "2.5 kg"   180, 'pcs' -> "180 pcs"   (at most 2 decimals)
export function formatQuantity(value, unit) {
  const amount = Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  return unit ? `${amount} ${unit}` : amount;
}

// Today as "2026-12-23" in the browser's time zone (the value a date box expects)
export function todayInputValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// "2026-12" -> "December 2026"
export function formatMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

// 14 -> "2 pm"   0 -> "12 am"
export function formatHour(hour) {
  const suffix = hour < 12 ? 'am' : 'pm';
  const value = hour % 12 === 0 ? 12 : hour % 12;
  return `${value} ${suffix}`;
}

// Percentage change between two numbers, or null when there is nothing to compare with
export function percentChange(current, previous) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

// "Paneer Tikka" -> "PT"   "Desserts" -> "DE"
// Used for the placeholder picture when a food item has no image.
export function getInitials(name) {
  const words = String(name).trim().split(/\s+/).filter((word) => /^[a-z]/i.test(word));

  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return String(name).trim().slice(0, 2).toUpperCase();
}

// 1 -> "1 dish"   3 -> "3 dishes"
export function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}
