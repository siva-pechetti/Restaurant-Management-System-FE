// components/AttendancePayslip.jsx
// One person's month in a dialog: days worked, hours, the day-by-day record and,
// for the owner, how their pay is worked out. "Print" prints only this dialog
// (see the print styles in App.css), so it can be handed over as a payslip.
//
// Props:
//   person     - one entry of report.staff from GET /api/attendance/monthly
//   report     - the whole report (month, rules, whether pay is shown)
//   onClose    - closes the dialog

import { Printer } from 'lucide-react';
import Modal from './Modal';
import StatusPill from './StatusPill';
import { formatMonth, formatPrice, formatTime, formatWeekday, formatDayMonth } from '../utils/formatters';
import { DAY_KINDS, formatDays, formatHours, getDayKind } from '../utils/attendance';
import { roleLabel } from '../utils/roles';

// Colour of the status pill for each kind of day
const KIND_TONES = { present: 'green', late: 'amber', half: 'blue', missing: 'orange', absent: 'red' };

function AttendancePayslip({ person, report, onClose }) {
  const { rules } = report;
  const pay = person.pay;
  const periodText = report.is_complete ? formatMonth(report.month) : `${formatMonth(report.month)} (up to today)`;

  // Only the days that count: not the days before joining or later this month
  const days = person.days.filter((day) => ['present', 'half', 'absent'].includes(day.status));

  return (
    <Modal title={person.full_name} description={`${roleLabel(person.role)} · ${periodText}`} onClose={onClose} size="large">
      <div className="modal-body">
        <div className="payslip-meta">
          <div>
            <p className="receipt-meta-label">Days worked</p>
            <p>
              {formatDays(person.days_worked)} <span className="text-muted">of {person.period_days}</span>
            </p>
          </div>
          <div>
            <p className="receipt-meta-label">Absent</p>
            <p>
              {person.absent_days}
              <span className="text-muted">
                {' '}
                · {formatDays(person.paid_days_off)} paid off, {formatDays(person.unpaid_days)} unpaid
              </span>
            </p>
          </div>
          <div>
            <p className="receipt-meta-label">Late arrivals</p>
            <p>{person.late_days}</p>
          </div>
          <div>
            <p className="receipt-meta-label">Hours worked</p>
            <p>{formatHours(person.total_hours)}</p>
          </div>
          <div>
            <p className="receipt-meta-label">Overtime</p>
            <p>{formatHours(person.overtime_hours)}</p>
          </div>
          <div>
            <p className="receipt-meta-label">Average day</p>
            <p>{formatHours(person.average_hours)}</p>
          </div>
        </div>

        {person.joined_on && person.joined_on.startsWith(report.month) && (
          <p className="notice payslip-notice">Joined on {formatDayMonth(person.joined_on)}: pay is for the days from then on.</p>
        )}
        {person.missing_checkouts > 0 && (
          <p className="notice payslip-notice">
            {person.missing_checkouts} {person.missing_checkouts === 1 ? 'day has' : 'days have'} no check-out. Those days count as
            worked, but without hours or overtime.
          </p>
        )}

        {/* ---------- Pay (owner only) ---------- */}
        {report.show_pay && !pay && (
          <p className="notice payslip-notice">No monthly salary is set for {person.full_name}. Add one on the Staff page to see their pay.</p>
        )}
        {pay && (
          <section className="payslip-pay" aria-label="Pay">
            <h3 className="payslip-heading">Pay</h3>
            <dl className="bill">
              <div className="bill-row">
                <dt>Monthly salary</dt>
                <dd className="num">{formatPrice(pay.monthly_salary)}</dd>
              </div>
              <div className="bill-row">
                <dt>
                  Earned for {person.period_days} of {report.days_in_month} days{' '}
                  <span className="text-muted">({formatPrice(pay.daily_rate)} a day)</span>
                </dt>
                <dd className="num">{formatPrice(pay.earned)}</dd>
              </div>
              <div className="bill-row">
                <dt>
                  Unpaid days <span className="text-muted">({formatDays(person.unpaid_days)} × {formatPrice(pay.daily_rate)})</span>
                </dt>
                <dd className="num">−{formatPrice(pay.deduction)}</dd>
              </div>
              <div className="bill-row">
                <dt>
                  Overtime{' '}
                  <span className="text-muted">
                    ({formatHours(person.overtime_hours)} × {formatPrice(pay.hourly_rate)} × {rules.overtimeMultiplier})
                  </span>
                </dt>
                <dd className="num">+{formatPrice(pay.overtime_pay)}</dd>
              </div>
              <div className="bill-row bill-total">
                <dt>{report.is_complete ? 'Net pay' : 'Net pay so far'}</dt>
                <dd className="num">{formatPrice(pay.net_pay)}</dd>
              </div>
            </dl>
          </section>
        )}

        {/* ---------- Day by day ---------- */}
        <h3 className="payslip-heading">Day by day</h3>
        <div className="table-wrapper payslip-days">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th className="num">In</th>
                <th className="num">Out</th>
                <th className="num">Hours</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => {
                const kind = getDayKind(day);
                return (
                  <tr key={day.date}>
                    <td className="cell-nowrap">
                      <span className="cell-strong">{formatDayMonth(day.date)}</span>{' '}
                      <span className="text-muted">{formatWeekday(day.date)}</span>
                    </td>
                    <td className="num">{day.check_in ? formatTime(day.check_in) : <span className="text-muted">—</span>}</td>
                    <td className="num">{day.check_out ? formatTime(day.check_out) : <span className="text-muted">—</span>}</td>
                    <td className="num">
                      {day.hours !== null && day.hours !== undefined ? formatHours(day.hours) : <span className="text-muted">—</span>}
                      {day.overtime > 0 && <span className="text-muted"> (+{formatHours(day.overtime)})</span>}
                    </td>
                    <td>
                      <StatusPill tone={KIND_TONES[kind]} label={DAY_KINDS[kind].label} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" />
          Print
        </button>
      </div>
    </Modal>
  );
}

export default AttendancePayslip;
