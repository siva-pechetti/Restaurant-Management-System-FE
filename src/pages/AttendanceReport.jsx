// pages/AttendanceReport.jsx
// The monthly attendance report (owner and manager):
//   - a summary per staff member: days worked, absences, late arrivals, hours and overtime,
//     and for the owner the pay worked out from their salary (ready for payroll)
//   - an attendance register: every staff member against every day of the month
//   - a payslip for each person, with their day-by-day record
// The month can be downloaded as a CSV file for a spreadsheet, or printed.
// The rules (shift start, full day, paid days off, overtime) come from backend/config/payroll.js.

import { useEffect, useState } from 'react';
import {
  AlarmClock,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  IndianRupee,
  Percent,
  Printer,
  UserX,
} from 'lucide-react';
import { getMonthlyAttendance, getErrorMessage } from '../services/api';
import AttendancePayslip from '../components/AttendancePayslip';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { formatMonth, formatPrice, formatTime, getInitials } from '../utils/formatters';
import {
  DAY_KINDS,
  LEGEND_KINDS,
  currentMonth,
  formatDays,
  formatHours,
  getDayKind,
  shiftMonth,
} from '../utils/attendance';
import { roleLabel } from '../utils/roles';

// How far back the month picker goes
const MONTHS_BACK = 24;

function AttendanceReport() {
  const thisMonth = currentMonth();
  const [month, setMonth] = useState(thisMonth);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [viewing, setViewing] = useState(null); // the person whose payslip is open

  // Load again whenever the month changes (and close any open payslip)
  useEffect(() => {
    setViewing(null);
    loadReport(month);
  }, [month]);

  async function loadReport(selectedMonth) {
    setLoading(true);
    try {
      setReport(await getMonthlyAttendance(selectedMonth));
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  const ready = !loading && report !== null && report.month === month;
  const oldestMonth = shiftMonth(thisMonth, -MONTHS_BACK);
  const monthOptions = Array.from({ length: MONTHS_BACK + 1 }, (_, index) => shiftMonth(thisMonth, -index));

  return (
    <div className="page">
      {viewing && ready && (
        <AttendancePayslip
          person={report.staff.find((person) => person.user_id === viewing)}
          report={report}
          onClose={() => setViewing(null)}
        />
      )}

      <div className="section-head">
        <div>
          <h2 className="section-title">Attendance · {formatMonth(month)}</h2>
          <p className="section-subtitle">
            {ready
              ? report.is_complete
                ? `The whole month, ${report.days_in_month} days`
                : `1 to ${report.last_day} ${formatMonth(month).split(' ')[0]} so far · the month is still running`
              : 'Days worked, hours and pay for each staff member'}
          </p>
        </div>

        <div className="section-head-actions no-print">
          <div className="month-picker" role="group" aria-label="Month">
            <button
              type="button"
              className="icon-button icon-button-outline"
              onClick={() => setMonth(shiftMonth(month, -1))}
              disabled={month <= oldestMonth}
              aria-label="Previous month"
              title="Previous month"
            >
              <ChevronLeft size={18} />
            </button>
            <label htmlFor="report-month" className="sr-only">Month</label>
            <select id="report-month" value={month} onChange={(event) => setMonth(event.target.value)}>
              {monthOptions.map((option) => (
                <option key={option} value={option}>
                  {formatMonth(option)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="icon-button icon-button-outline"
              onClick={() => setMonth(shiftMonth(month, 1))}
              disabled={month >= thisMonth}
              aria-label="Next month"
              title="Next month"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => downloadCsv(report)} disabled={!ready}>
            <Download size={17} aria-hidden="true" />
            Download CSV
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()} disabled={!ready}>
            <Printer size={17} aria-hidden="true" />
            Print
          </button>
        </div>
      </div>

      {loadError ? (
        <div className="card card-padded">
          <ErrorState message={loadError} onRetry={() => loadReport(month)} />
        </div>
      ) : (
        <ReportContent ready={ready} report={report} onView={setViewing} />
      )}
    </div>
  );
}

function ReportContent({ ready, report, onView }) {
  const totals = ready ? report.totals : null;
  const attendanceRate = ready && totals.period_days > 0 ? (totals.days_worked / totals.period_days) * 100 : null;

  if (ready && report.staff.length === 0) {
    return (
      <div className="card card-padded">
        <EmptyState icon={CalendarRange} title="No staff in this month" text="Staff who worked or were employed this month appear here." />
      </div>
    );
  }

  return (
    <>
      <section className="stats-grid" aria-label="Month summary">
        <StatCard
          label="Attendance"
          value={attendanceRate !== null ? `${attendanceRate.toFixed(1)}%` : ready ? '—' : ''}
          icon={Percent}
          hint={ready ? `${formatDays(totals.days_worked)} of ${totals.period_days} staff-days worked` : ''}
          loading={!ready}
        />
        <StatCard
          label="Hours worked"
          value={ready ? formatHours(totals.total_hours) : ''}
          icon={Clock}
          hint={ready ? `${formatHours(totals.overtime_hours)} of it overtime` : ''}
          loading={!ready}
        />
        <StatCard
          label="Late arrivals"
          value={ready ? totals.late_days : ''}
          icon={AlarmClock}
          hint={ready ? `after ${report.rules.shiftStart} + ${report.rules.graceMinutes} min` : ''}
          loading={!ready}
        />
        {ready && report.show_pay ? (
          <StatCard
            label={report.is_complete ? 'Net payroll' : 'Net payroll so far'}
            value={formatPrice(totals.pay.net_pay)}
            icon={IndianRupee}
            hint={`${totals.pay.staff_paid} staff on the payroll`}
          />
        ) : (
          <StatCard
            label="Unpaid absences"
            value={ready ? formatDays(totals.unpaid_days) : ''}
            icon={UserX}
            hint={ready ? `beyond ${report.rules.paidDaysOffPerMonth} paid days off a month` : ''}
            loading={!ready}
          />
        )}
      </section>

      <SummaryCard ready={ready} report={report} onView={onView} />
      <RegisterCard ready={ready} report={report} onView={onView} />
      {ready && <RulesCard report={report} />}
    </>
  );
}

// ---------- One row per person: the payroll sheet ----------
function SummaryCard({ ready, report, onView }) {
  const showPay = ready && report.show_pay;
  const totals = ready ? report.totals : null;

  return (
    <section className="card" aria-labelledby="summary-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="summary-title">{showPay ? 'Payroll summary' : 'Monthly summary'}</h2>
          <p className="card-subtitle">
            {showPay
              ? 'Days, hours and pay for each staff member · open a row for the payslip'
              : 'Days and hours for each staff member · open a row for the day-by-day record'}
          </p>
        </div>
      </div>

      {!ready ? (
        <div className="card-body">
          <SkeletonRows count={6} />
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table report-table">
            <thead>
              <tr>
                <th>Staff member</th>
                <th className="num">Days worked</th>
                <th className="num">Absent</th>
                <th className="num">Late</th>
                <th className="num">Hours</th>
                <th className="num">Overtime</th>
                {showPay && (
                  <>
                    <th className="num">Salary</th>
                    <th className="num">Deductions</th>
                    <th className="num">Overtime pay</th>
                    <th className="num">Net pay</th>
                  </>
                )}
                <th className="num no-print">
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {report.staff.map((person) => (
                <tr key={person.user_id}>
                  <td>
                    <div className="dish">
                      <span className="avatar avatar-sm" aria-hidden="true">{getInitials(person.full_name)}</span>
                      <div className="dish-text">
                        <span className="dish-name">{person.full_name}</span>
                        <span className="dish-meta">
                          {roleLabel(person.role)}
                          {!person.is_active && ' · left'}
                          {person.joined_on && person.joined_on.startsWith(report.month) && ' · joined this month'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="num">
                    <span className="cell-strong">{formatDays(person.days_worked)}</span>
                    <span className="text-muted"> / {person.period_days}</span>
                  </td>
                  <td className="num">
                    {person.absent_days}
                    {person.unpaid_days > 0 && <span className="report-unpaid"> ({formatDays(person.unpaid_days)} unpaid)</span>}
                  </td>
                  <td className="num">{person.late_days || <span className="text-muted">0</span>}</td>
                  <td className="num">{formatHours(person.total_hours)}</td>
                  <td className="num">{person.overtime_hours > 0 ? formatHours(person.overtime_hours) : <span className="text-muted">—</span>}</td>
                  {showPay &&
                    (person.pay ? (
                      <>
                        <td className="num">{formatPrice(person.pay.monthly_salary)}</td>
                        <td className="num">
                          {person.pay.deduction > 0 ? `−${formatPrice(person.pay.deduction)}` : <span className="text-muted">—</span>}
                        </td>
                        <td className="num">
                          {person.pay.overtime_pay > 0 ? `+${formatPrice(person.pay.overtime_pay)}` : <span className="text-muted">—</span>}
                        </td>
                        <td className="num cell-strong">{formatPrice(person.pay.net_pay)}</td>
                      </>
                    ) : (
                      <td className="num text-muted" colSpan={4}>
                        No salary set
                      </td>
                    ))}
                  <td className="num no-print">
                    <button type="button" className="btn btn-secondary btn-small" onClick={() => onView(person.user_id)}>
                      {showPay ? 'Payslip' : 'Details'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>
                  Total · {report.staff.length} staff
                </td>
                <td className="num">
                  {formatDays(totals.days_worked)}
                  <span className="text-muted"> / {totals.period_days}</span>
                </td>
                <td className="num">{totals.absent_days}</td>
                <td className="num">{totals.late_days}</td>
                <td className="num">{formatHours(totals.total_hours)}</td>
                <td className="num">{formatHours(totals.overtime_hours)}</td>
                {showPay && (
                  <>
                    <td className="num" />
                    <td className="num">−{formatPrice(totals.pay.deduction)}</td>
                    <td className="num">+{formatPrice(totals.pay.overtime_pay)}</td>
                    <td className="num">{formatPrice(totals.pay.net_pay)}</td>
                  </>
                )}
                <td className="no-print" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}

// ---------- Every person against every day of the month ----------
function RegisterCard({ ready, report, onView }) {
  if (!ready) {
    return (
      <section className="card card-spaced">
        <div className="card-body">
          <SkeletonRows count={6} />
        </div>
      </section>
    );
  }

  const [year, monthNumber] = report.month.split('-').map(Number);
  const dayNumbers = Array.from({ length: report.days_in_month }, (_, index) => index + 1);
  const weekdays = dayNumbers.map((day) => new Date(year, monthNumber - 1, day).getDay());
  const todayNumber = report.is_complete ? null : report.last_day;

  return (
    <section className="card card-spaced register-card" aria-labelledby="register-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="register-title">Attendance register</h2>
          <p className="card-subtitle">Every staff member, every day · point at a day for the times</p>
        </div>
      </div>

      <div className="register-wrapper">
        <table className="register">
          <thead>
            <tr>
              <th className="register-name" scope="col">
                Staff
              </th>
              {dayNumbers.map((day, index) => (
                <th
                  key={day}
                  scope="col"
                  className={[
                    'register-day',
                    weekdays[index] === 0 ? 'is-sunday' : '',
                    day === todayNumber ? 'is-today' : '',
                  ].join(' ')}
                >
                  <span className="register-weekday">{'SMTWTFS'[weekdays[index]]}</span>
                  {day}
                </th>
              ))}
              <th className="register-total" scope="col">
                Days
              </th>
            </tr>
          </thead>
          <tbody>
            {report.staff.map((person) => (
              <tr key={person.user_id}>
                <th className="register-name" scope="row">
                  <button type="button" className="register-person" onClick={() => onView(person.user_id)}>
                    {person.full_name}
                  </button>
                  <span className="register-role">{roleLabel(person.role)}</span>
                </th>
                {person.days.map((day) => {
                  const kind = getDayKind(day);
                  const info = DAY_KINDS[kind];
                  const times = day.check_in
                    ? ` · ${formatTime(day.check_in)} – ${day.check_out ? formatTime(day.check_out) : 'no check-out'}${
                        day.hours !== null && day.hours !== undefined ? ` · ${formatHours(day.hours)}` : ''
                      }`
                    : '';
                  return (
                    <td key={day.date} className="register-slot">
                      <span className={`register-cell ${info.className}`} title={`${Number(day.date.slice(8))} ${formatMonth(report.month)}: ${info.label}${times}`}>
                        {info.short}
                      </span>
                    </td>
                  );
                })}
                <td className="register-total">{formatDays(person.days_worked)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="register-legend" aria-label="Legend">
        {LEGEND_KINDS.map((kind) => (
          <li key={kind}>
            <span className={`register-cell ${DAY_KINDS[kind].className}`} aria-hidden="true">
              {DAY_KINDS[kind].short}
            </span>
            {DAY_KINDS[kind].label}
          </li>
        ))}
        <li>
          <span className="register-cell is-blank" aria-hidden="true" />
          Not employed yet, or later this month
        </li>
      </ul>
    </section>
  );
}

// ---------- The rules behind the numbers ----------
function RulesCard({ report }) {
  const { rules } = report;
  return (
    <section className="card card-spaced" aria-labelledby="rules-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="rules-title">How the numbers are worked out</h2>
          <p className="card-subtitle">The same rules apply to every staff member</p>
        </div>
      </div>
      <ul className="report-rules">
        <li>
          The day starts at <strong>{rules.shiftStart}</strong>. Checking in more than {rules.graceMinutes} minutes later counts as
          a <strong>late arrival</strong>.
        </li>
        <li>
          A full day is <strong>{rules.standardHours} hours</strong>. Time beyond that is <strong>overtime</strong>
          {report.show_pay && `, paid at ${rules.overtimeMultiplier} × the hourly rate`}.
        </li>
        <li>
          A shift shorter than <strong>{rules.halfDayHours} hours</strong> counts as a <strong>half day</strong>.
        </li>
        <li>
          <strong>{rules.paidDaysOffPerMonth} days off</strong> a month are paid (fewer for part of a month). Other absences are
          unpaid{report.show_pay && ': each one takes off the monthly salary ÷ the days in the month'}.
        </li>
        <li>A day without a check-out counts as worked, but without hours or overtime.</li>
        {report.show_pay && <li>Someone who joined during the month is paid from their joining date.</li>}
      </ul>
    </section>
  );
}

// ---------- CSV download ----------

// Puts a value in quotes when it contains a comma, a quote or a line break
function csvValue(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(report) {
  if (!report) return;

  const headers = [
    'Staff member',
    'Role',
    'Days in period',
    'Days worked',
    'Full days',
    'Half days',
    'Absent days',
    'Paid days off',
    'Unpaid days',
    'Late arrivals',
    'Missing check-outs',
    'Hours worked',
    'Overtime hours',
  ];
  if (report.show_pay) {
    headers.push('Monthly salary', 'Earned', 'Deductions', 'Overtime pay', 'Net pay');
  }

  const rows = report.staff.map((person) => {
    const row = [
      person.full_name,
      roleLabel(person.role),
      person.period_days,
      person.days_worked,
      person.full_days,
      person.half_days,
      person.absent_days,
      person.paid_days_off,
      person.unpaid_days,
      person.late_days,
      person.missing_checkouts,
      person.total_hours,
      person.overtime_hours,
    ];
    if (report.show_pay) {
      const pay = person.pay;
      row.push(
        pay ? pay.monthly_salary : '',
        pay ? pay.earned : '',
        pay ? pay.deduction : '',
        pay ? pay.overtime_pay : '',
        pay ? pay.net_pay : ''
      );
    }
    return row;
  });

  // "\uFEFF" tells Excel the file is UTF-8, so names with accents show correctly
  const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvValue).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.download = `attendance-${report.month}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export default AttendanceReport;
