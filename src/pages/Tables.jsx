// pages/Tables.jsx
// The floor plan: every dining table grouped by area, with its status
// (available, occupied, reserved). From here you can start an order for a table,
// reserve or free it, and add, edit or delete tables.

import { useEffect, useState } from 'react';
import { Armchair, Plus } from 'lucide-react';
import {
  createTable,
  deleteTable,
  getTables,
  updateTable,
  updateTableStatus,
  getErrorMessage,
} from '../services/api';
import TableTile from '../components/TableTile';
import TableForm from '../components/TableForm';
import ConfirmDialog from '../components/ConfirmDialog';
import FilterTabs from '../components/FilterTabs';
import Message from '../components/Message';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SkeletonRows from '../components/SkeletonRows';
import { pluralize } from '../utils/formatters';
import { TABLE_STATUS } from '../utils/orders';
import { useAuth } from '../auth/AuthContext';

function Tables({ onNavigate }) {
  // What this role may do on the floor plan
  const { can } = useAuth();
  const canManage = can('tables.manage'); // add, edit, delete tables
  const canOrder = can('orders.create'); // start an order for a table
  const canSetStatus = can('tables.status'); // reserve or free a table

  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState(null);
  const [areaFilter, setAreaFilter] = useState('all');

  const [showForm, setShowForm] = useState(false);
  const [editingTable, setEditingTable] = useState(null); // null = adding a new table
  const [deletingTable, setDeletingTable] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    loadTables();
  }, []);

  async function loadTables() {
    try {
      const data = await getTables();
      setTables(data);
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    loadTables();
  }

  // ---------- Numbers for the summary ----------
  const areas = [...new Set(tables.map((table) => table.area))];
  const counts = { available: 0, occupied: 0, reserved: 0 };
  tables.forEach((table) => {
    counts[table.status] += 1;
  });
  const totalSeats = tables.reduce((sum, table) => sum + table.seats, 0);
  const seatsInUse = tables
    .filter((table) => table.status === 'occupied')
    .reduce((sum, table) => sum + table.seats, 0);

  const areaTabs = [
    { value: 'all', label: 'All areas', count: tables.length },
    ...areas.map((area) => ({ value: area, label: area, count: tables.filter((table) => table.area === area).length })),
  ];
  const visibleAreas = areaFilter === 'all' ? areas : areas.filter((area) => area === areaFilter);

  // ---------- Actions ----------

  async function handleSetStatus(table, status) {
    setBusyId(table.id);
    try {
      const result = await updateTableStatus(table.id, status);
      setMessage({ type: 'success', text: result.message });
      await loadTables();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setBusyId(null);
    }
  }

  function handleAddClick() {
    setEditingTable(null);
    setShowForm(true);
  }

  function handleEditClick(table) {
    setEditingTable(table);
    setShowForm(true);
  }

  function closeForm() {
    setEditingTable(null);
    setShowForm(false);
  }

  async function handleSave(formData) {
    try {
      const result = editingTable ? await updateTable(editingTable.id, formData) : await createTable(formData);
      setMessage({ type: 'success', text: result.message });
      closeForm();
      loadTables();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
  }

  async function handleDelete() {
    try {
      const result = await deleteTable(deletingTable.id);
      setMessage({ type: 'success', text: result.message });
      loadTables();
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    }
    setDeletingTable(null);
  }

  return (
    <div className="page">
      <Message message={message} onClose={() => setMessage(null)} />

      {showForm && (
        <TableForm
          key={editingTable ? editingTable.id : 'new'}
          initialData={editingTable}
          areas={areas}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {deletingTable && (
        <ConfirmDialog
          title={`Delete table ${deletingTable.name}?`}
          message="The table will be removed from the floor plan. Its past orders are kept."
          confirmLabel="Delete table"
          onConfirm={handleDelete}
          onCancel={() => setDeletingTable(null)}
        />
      )}

      <div className="section-head">
        <div>
          <h2 className="section-title">Floor plan</h2>
          <p className="section-subtitle">
            {loading || loadError
              ? 'Your dining tables and who is sitting where'
              : `${seatsInUse} of ${totalSeats} seats in use right now`}
          </p>
        </div>
        {canManage && (
          <button type="button" className="btn btn-primary" onClick={handleAddClick}>
            <Plus size={18} aria-hidden="true" />
            Add table
          </button>
        )}
      </div>

      {!loading && !loadError && tables.length > 0 && (
        <div className="floor-summary">
          {Object.keys(TABLE_STATUS).map((status) => (
            <div key={status} className={`floor-summary-item is-${status}`}>
              <span className="floor-summary-dot" aria-hidden="true" />
              <span className="floor-summary-value num">{counts[status]}</span>
              <span className="floor-summary-label">{TABLE_STATUS[status].label}</span>
            </div>
          ))}
          <div className="floor-summary-tabs">
            <FilterTabs options={areaTabs} value={areaFilter} onChange={setAreaFilter} label="Area" />
          </div>
        </div>
      )}

      {loading && (
        <div className="card card-padded">
          <SkeletonRows count={4} tall />
        </div>
      )}

      {!loading && loadError && (
        <div className="card card-padded">
          <ErrorState message={loadError} onRetry={handleRetry} />
        </div>
      )}

      {!loading && !loadError && tables.length === 0 && (
        <div className="card card-padded">
          <EmptyState
            icon={Armchair}
            title="No tables yet"
            text={
              canManage
                ? 'Add your dining tables to take dine-in orders and see who is sitting where.'
                : 'A manager needs to add the dining tables before they appear here.'
            }
            action={
              canManage ? (
                <button type="button" className="btn btn-primary" onClick={handleAddClick}>
                  <Plus size={18} aria-hidden="true" />
                  Add your first table
                </button>
              ) : null
            }
          />
        </div>
      )}

      {!loading &&
        !loadError &&
        visibleAreas.map((area) => {
          const areaTables = tables.filter((table) => table.area === area);
          const areaSeats = areaTables.reduce((sum, table) => sum + table.seats, 0);

          return (
            <section key={area} className="floor-area" aria-labelledby={`area-${area}`}>
              <h3 className="floor-area-title" id={`area-${area}`}>
                {area}
                <span>
                  {pluralize(areaTables.length, 'table', 'tables')} · {areaSeats} seats
                </span>
              </h3>
              <div className="table-grid">
                {areaTables.map((table) => (
                  <TableTile
                    key={table.id}
                    table={table}
                    busy={busyId === table.id}
                    canOrder={canOrder}
                    canSetStatus={canSetStatus}
                    canManage={canManage}
                    onNewOrder={(selected) => onNavigate('pos', { tableId: selected.id })}
                    onViewOrders={(selected) => onNavigate('orders', { status: 'active', search: selected.name })}
                    onSetStatus={handleSetStatus}
                    onEdit={handleEditClick}
                    onDelete={setDeletingTable}
                  />
                ))}
              </div>
            </section>
          );
        })}
    </div>
  );
}

export default Tables;
