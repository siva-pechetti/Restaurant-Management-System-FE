// pages/Attendance.jsx
// Staff attendance.
//   Today:   every active staff member with a Check in / Check out button.
//            The cashier records this at the counter as people arrive and leave.
//   History: past check-ins and working hours (owner and manager only).

import { useEffect, useState } from 'react';
import { CalendarCheck, CalendarRange, Clock, LogIn, LogOut, RefreshCw, UserCheck, UserMinus, Users } from 'lucide-react';
import {
  checkInStaff,
  checkOutStaff,
  getAttendanceHistory,
  getTodayAttendance,
  getErrorMessage,
} from '../services/api';
import StatCard from '../components/StatCard';
import StatusPill from '../components/StatusPill';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { formatDayMonth, formatDuration, formatTime, formatToday, formatWeekday, getInitials, pluralize } from '../utils/formatters';
import { ROLES } from '../utils/roles';
import { useAuth } from '../auth/AuthContext';

const RANGES = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
];

// Where someone is in their day
function getShiftStatus(row) {
  if (!row.check_in) return { label: 'Not checked in', tone: 'grey' };
  if (!row.check_out) return { label: 'On shift', tone: 'green' };
  return { label: 'Finished', tone: 'blue' };
}

function Attendance({ onNavigate }) {
  const { can } = useAuth();
  const canRecord = can('attendance.record');
  const canViewHistory = can('attendance.view');

  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(canViewHistory);
  const [historyError, setHistoryError] = useState('');
  const [days, setDays] = useState(7);
  const [staffFilter, setStaffFilter] = useState('');

  useEffect(() => {
    loadRoster();
  }, []);

  // Load the history again whenever its filters change
  useEffect(() => {
    if (canViewHistory) loadHistory();
  }, [days, staffFilter]);

  async function loadRoster() {
    try {
      setRoster(await getTodayAttendance());
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function loadHistory() {
    setHistoryLoading(true);
    try {
      setHistory(await getAttendanceHistory(days, staffFilter));
      setHistoryError('');
    } catch (error) {
      setHistoryError(getErrorMessage(error));
    } finally {
      setHistoryLoading(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    loadRoster();
  }

  // ---------- Check in / Check out ----------

  async function record(row, action) {
    setBusyId(row.user_id);
    try {
      const result = action === 'in' ? await checkInStaff(row.user_id) : await checkOutStaff(row.user_id);
      setMessage({ type: 'success', text: result.message });
      await loadRoster();
      if (canViewHistory) loadHistory();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setBusyId(null);
    }
  }

  const onShift = roster.filter((row) => row.check_in && !row.check_out).length;
  const finished = roster.filter((row) => row.check_out).length;
  const notIn = roster.filter((row) => !row.check_in).length;

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      <section className="stats-grid" aria-label="Attendance summary">
        <StatCard label="Staff" value={roster.length} icon={Users} hint="active accounts" loading={loading} />
        <StatCard label="On shift now" value={onShift} icon={UserCheck} hint="checked in, not yet out" loading={loading} />
        <StatCard label="Finished today" value={finished} icon={Clock} hint="checked in and out" loading={loading} />
        <StatCard label="Not checked in" value={notIn} icon={UserMinus} hint="no record today" loading={loading} />
      </section>

      {/* ---------- Today ---------- */}
      <section className="card" aria-labelledby="today-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="today-title">Today's attendance</h2>
            <p className="card-subtitle">
              {formatToday()}
              {canRecord && ' · record each person as they arrive and leave'}
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-small" onClick={loadRoster} disabled={loading}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </button>
        </div>

        {loading && (
          <div className="card-body">
            <SkeletonRows count={4} />
          </div>
        )}

        {!loading && loadError && (
          <div className="card-body">
            <ErrorState message={loadError} onRetry={handleRetry} />
          </div>
        )}

        {!loading && !loadError && roster.length === 0 && (
          <div className="card-body">
            <EmptyState icon={Users} title="No staff yet" text="Staff accounts are added on the Staff page." />
          </div>
        )}

        {!loading && !loadError && roster.length > 0 && (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Staff member</th>
                  <th>Status</th>
                  <th className="num">Check-in</th>
                  <th className="num">Check-out</th>
                  <th className="num hide-mobile">Hours</th>
                  {canRecord && <th className="num">Record</th>}
                </tr>
              </thead>
              <tbody>
                {roster.map((row) => {
                  const status = getShiftStatus(row);
                  const busy = busyId === row.user_id;

                  return (
                    <tr key={row.user_id}>
                      <td>
                        <div className="dish">
                          <span className="avatar avatar-sm" aria-hidden="true">{getInitials(row.full_name)}</span>
                          <div className="dish-text">
                            <span className="dish-name">{row.full_name}</span>
                            <span className="dish-meta">{ROLES[row.role].label}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <StatusPill tone={status.tone} label={status.label} />
                      </td>
                      <td className="num">{row.check_in ? formatTime(row.check_in) : <span className="text-muted">—</span>}</td>
                      <td className="num">{row.check_out ? formatTime(row.check_out) : <span className="text-muted">—</span>}</td>
                      <td className="num hide-mobile">
                        {row.check_in ? formatDuration(row.check_in, row.check_out) : <span className="text-muted">—</span>}
                      </td>
                      {canRecord && (
                        <td className="num">
                          {!row.check_in && (
                            <button type="button" className="btn btn-primary btn-small" onClick={() => record(row, 'in')} disabled={busy}>
                              <LogIn size={15} aria-hidden="true" />
                              {busy ? 'Saving…' : 'Check in'}
                            </button>
                          )}
                          {row.check_in && !row.check_out && (
                            <button type="button" className="btn btn-secondary btn-small" onClick={() => record(row, 'out')} disabled={busy}>
                              <LogOut size={15} aria-hidden="true" />
                              {busy ? 'Saving…' : 'Check out'}
                            </button>
                          )}
                          {row.check_out && <span className="text-muted">Done for today</span>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ---------- History (owner and manager) ---------- */}
      {canViewHistory && (
        <section className="card card-spaced" aria-labelledby="history-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="history-title">Attendance history</h2>
              <p className="card-subtitle">
                {historyLoading || historyError ? 'Past check-ins and working hours' : pluralize(history.length, 'record', 'records')}
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => onNavigate('attendance-report')}>
              <CalendarRange size={15} aria-hidden="true" />
              Monthly report
            </button>
          </div>

          <div className="toolbar">
            <div className="toolbar-select">
              <label htmlFor="attendance-range" className="sr-only">Period</label>
              <select id="attendance-range" value={days} onChange={(event) => setDays(Number(event.target.value))}>
                {RANGES.map((range) => (
                  <option key={range.days} value={range.days}>
                    {range.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="toolbar-select">
              <label htmlFor="attendance-staff" className="sr-only">Staff member</label>
              <select id="attendance-staff" value={staffFilter} onChange={(event) => setStaffFilter(event.target.value)}>
                <option value="">All staff</option>
                {roster.map((row) => (
                  <option key={row.user_id} value={row.user_id}>
                    {row.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {historyLoading && (
            <div className="card-body">
              <SkeletonRows count={4} />
            </div>
          )}

          {!historyLoading && historyError && (
            <div className="card-body">
              <ErrorState message={historyError} onRetry={loadHistory} />
            </div>
          )}

          {!historyLoading && !historyError && history.length === 0 && (
            <div className="card-body">
              <EmptyState
                icon={CalendarCheck}
                title="No attendance recorded"
                text="Check-ins for this period and staff member appear here."
              />
            </div>
          )}

          {!historyLoading && !historyError && history.length > 0 && (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Staff member</th>
                    <th className="num">Check-in</th>
                    <th className="num">Check-out</th>
                    <th className="num">Hours</th>
                    <th className="hide-mobile">Recorded by</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <span className="cell-strong">{formatDayMonth(row.work_date)}</span>{' '}
                        <span className="text-muted">{formatWeekday(row.work_date)}</span>
                      </td>
                      <td>
                        <div className="dish-text">
                          <span className="dish-name">{row.full_name}</span>
                          <span className="dish-meta">{ROLES[row.role].label}</span>
                        </div>
                      </td>
                      <td className="num">{formatTime(row.check_in)}</td>
                      <td className="num">
                        {row.check_out ? formatTime(row.check_out) : <span className="text-muted">Not checked out</span>}
                      </td>
                      <td className="num cell-strong">
                        {row.check_out ? formatDuration(row.check_in, row.check_out) : <span className="text-muted">—</span>}
                      </td>
                      <td className="hide-mobile">{row.recorded_by_name || <span className="text-muted">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Attendance;
