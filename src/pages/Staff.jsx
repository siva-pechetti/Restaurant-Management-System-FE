// pages/Staff.jsx
// Staff accounts: who can sign in and with which role (owner and manager only).
//
// The owner can add and change every account. A manager can add and change
// cashier accounts only. Accounts are deactivated instead of deleted, so the
// attendance and order history of someone who left stays complete.

import { useEffect, useState } from 'react';
import { Pencil, Plus, UserCheck, UserX, Users } from 'lucide-react';
import { createStaff, getStaff, updateStaff, getErrorMessage } from '../services/api';
import StaffForm from '../components/StaffForm';
import ConfirmDialog from '../components/ConfirmDialog';
import FilterTabs from '../components/FilterTabs';
import StatusPill from '../components/StatusPill';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { formatDate, formatPrice, getInitials } from '../utils/formatters';
import { ROLES } from '../utils/roles';
import { useAuth } from '../auth/AuthContext';

function Staff() {
  const { user, can } = useAuth();

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);
  const [roleFilter, setRoleFilter] = useState('all');

  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null); // null = adding a new person
  const [deactivating, setDeactivating] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // The roles this user may give to an account (the server enforces the same rule)
  const allowedRoles = user.role === 'owner' ? ['owner', 'manager', 'cashier'] : ['cashier'];
  const canManage = can('staff.manage');
  const canSeePay = can('payroll.view');

  function canEdit(member) {
    return canManage && allowedRoles.includes(member.role);
  }

  useEffect(() => {
    loadStaff();
  }, []);

  async function loadStaff() {
    try {
      setStaff(await getStaff());
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    loadStaff();
  }

  const tabs = [
    { value: 'all', label: 'Everyone', count: staff.length },
    ...Object.keys(ROLES).map((role) => ({
      value: role,
      label: `${ROLES[role].label}s`,
      count: staff.filter((member) => member.role === role).length,
    })),
  ];
  const visibleStaff = roleFilter === 'all' ? staff : staff.filter((member) => member.role === roleFilter);
  const activeCount = staff.filter((member) => member.is_active).length;

  // ---------- Add / Edit ----------

  function handleAddClick() {
    setEditingMember(null);
    setShowForm(true);
  }

  function handleEditClick(member) {
    setEditingMember(member);
    setShowForm(true);
  }

  function closeForm() {
    setEditingMember(null);
    setShowForm(false);
  }

  async function handleSave(formData) {
    try {
      const result = editingMember ? await updateStaff(editingMember.id, formData) : await createStaff(formData);
      setMessage({ type: 'success', text: result.message });
      closeForm();
      loadStaff();
    } catch (error) {
      // Keep the form open so the user can fix the problem
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
  }

  // ---------- Deactivate / Reactivate ----------

  async function setActive(member, isActive) {
    setBusyId(member.id);
    try {
      await updateStaff(member.id, {
        full_name: member.full_name,
        username: member.username,
        role: member.role,
        phone: member.phone || '',
        is_active: isActive,
      });
      setMessage({
        type: 'success',
        text: `${member.full_name} ${isActive ? 'can sign in again' : 'has been deactivated'}`,
      });
      await loadStaff();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDeactivate() {
    await setActive(deactivating, false);
    setDeactivating(null);
  }

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      {showForm && (
        <StaffForm
          key={editingMember ? editingMember.id : 'new'}
          initialData={editingMember}
          allowedRoles={allowedRoles}
          isSelf={Boolean(editingMember) && editingMember.id === user.id}
          canSetSalary={can('payroll.manage')}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {deactivating && (
        <ConfirmDialog
          title={`Deactivate ${deactivating.full_name}?`}
          message="They will be signed out straight away and will not be able to sign in. Their attendance and order history is kept, and you can reactivate the account later."
          confirmLabel="Deactivate"
          workingLabel="Deactivating…"
          onConfirm={handleConfirmDeactivate}
          onCancel={() => setDeactivating(null)}
        />
      )}

      <section className="card" aria-labelledby="staff-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="staff-title">Staff accounts</h2>
            <p className="card-subtitle">
              {loading || loadError
                ? 'Everyone who can sign in'
                : `${activeCount} active of ${staff.length} accounts` +
                  (user.role === 'manager' ? ' · you can add and change cashier accounts' : '')}
            </p>
          </div>
          {canManage && (
            <button type="button" className="btn btn-primary btn-small" onClick={handleAddClick}>
              <Plus size={16} aria-hidden="true" />
              Add staff
            </button>
          )}
        </div>

        <div className="card-toolbar">
          <FilterTabs options={tabs} value={roleFilter} onChange={setRoleFilter} label="Role" />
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

        {!loading && !loadError && visibleStaff.length === 0 && (
          <div className="card-body">
            <EmptyState icon={Users} title="Nobody here yet" text="No staff accounts have this role." />
          </div>
        )}

        {!loading && !loadError && visibleStaff.length > 0 && (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Staff member</th>
                  <th>Role</th>
                  <th className="hide-mobile">Phone</th>
                  {canSeePay && <th className="num hide-mobile">Salary</th>}
                  <th>Status</th>
                  <th className="hide-mobile">Added</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleStaff.map((member) => (
                  <tr key={member.id} className={member.is_active ? '' : 'is-inactive'}>
                    <td>
                      <div className="dish">
                        <span className="avatar avatar-sm" aria-hidden="true">{getInitials(member.full_name)}</span>
                        <div className="dish-text">
                          <span className="dish-name">
                            {member.full_name}
                            {member.id === user.id && ' (you)'}
                          </span>
                          <span className="dish-meta">@{member.username}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <StatusPill tone={ROLES[member.role].tone} label={ROLES[member.role].label} />
                    </td>
                    <td className="hide-mobile">{member.phone || <span className="text-muted">—</span>}</td>
                    {canSeePay && (
                      <td className="num hide-mobile">
                        {member.monthly_salary !== null ? formatPrice(member.monthly_salary) : <span className="text-muted">Not set</span>}
                      </td>
                    )}
                    <td>
                      <StatusPill tone={member.is_active ? 'green' : 'grey'} label={member.is_active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="hide-mobile">{formatDate(member.created_at)}</td>
                    <td className="num">
                      {canEdit(member) ? (
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => handleEditClick(member)}
                            aria-label={`Edit ${member.full_name}`}
                            title="Edit"
                          >
                            <Pencil size={16} />
                          </button>
                          {/* Nobody can deactivate their own account */}
                          {member.id !== user.id &&
                            (member.is_active ? (
                              <button
                                type="button"
                                className="icon-button icon-button-danger"
                                onClick={() => setDeactivating(member)}
                                disabled={busyId === member.id}
                                aria-label={`Deactivate ${member.full_name}`}
                                title="Deactivate"
                              >
                                <UserX size={16} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => setActive(member, true)}
                                disabled={busyId === member.id}
                                aria-label={`Reactivate ${member.full_name}`}
                                title="Reactivate"
                              >
                                <UserCheck size={16} />
                              </button>
                            ))}
                        </div>
                      ) : (
                        <span className="text-muted">View only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Staff;
