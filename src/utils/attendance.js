// utils/attendance.js
// How each day in the monthly attendance report is shown: a letter and a colour.
// The letter makes the register readable without colour too (and when printed in black and white).

export const DAY_KINDS = {
  present: { label: 'Present', short: 'P', className: 'is-present' },
  late: { label: 'Late', short: 'L', className: 'is-late' },
  half: { label: 'Half day', short: 'H', className: 'is-half' },
  missing: { label: 'No check-out', short: '?', className: 'is-missing' },
  absent: { label: 'Absent', short: 'A', className: 'is-absent' },
  upcoming: { label: 'Later this month', short: '', className: 'is-blank' },
  not_joined: { label: 'Not joined yet', short: '', className: 'is-blank' },
  left: { label: 'Left', short: '', className: 'is-blank' },
};

// The kinds shown in the legend under the register
export const LEGEND_KINDS = ['present', 'late', 'half', 'missing', 'absent'];

// One day from the API -> a key of DAY_KINDS
export function getDayKind(day) {
  if (day.status === 'present' || day.status === 'half') {
    if (day.missing_checkout) return 'missing';
    if (day.status === 'half') return 'half';
    return day.late ? 'late' : 'present';
  }
  return day.status;
}

// "2026-12" -> "2026-11" (by = -1) or "2027-01" (by = 1)
export function shiftMonth(month, by) {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(year, monthNumber - 1 + by, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

// Days are counted in halves: 19.5 -> "19.5", 20 -> "20"
export function formatDays(value) {
  return Number(value).toLocaleString('en-IN', { maximumFractionDigits: 1 });
}

// 203.6 -> "203.6 h"
export function formatHours(value) {
  return `${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 1 })} h`;
}
