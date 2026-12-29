// components/TableTile.jsx
// One dining table on the floor plan: a small drawing of the table and its chairs,
// its status, the running bill when guests are seated, and buttons for the next step.
//
// Props:
//   table        - a table from the API (with order_count, current_total, seated_at)
//   busy         - true while its status is being saved
//   onNewOrder   - open the Point of Sale for this table
//   onViewOrders - open the Orders page filtered to this table
//   onSetStatus  - called with (table, status)
//   onEdit       - open the edit form
//   onDelete     - ask to delete the table
//   canOrder     - true if this role may take orders (shows "New order" / "Add order")
//   canSetStatus - true if this role may reserve or free the table
//   canManage    - true if this role may edit or delete tables

import { Pencil, Trash2, Users } from 'lucide-react';
import StatusPill from './StatusPill';
import { formatPrice, timeAgo } from '../utils/formatters';
import { TABLE_STATUS } from '../utils/orders';

// Top-down drawing of a table with one chair per seat.
// Up to 4 seats: a round table. More seats: a long table with chairs on both sides.
function TableShape({ seats }) {
  const chairs = [];
  let top;

  if (seats <= 4) {
    top = <circle className="table-top" cx="80" cy="50" r="24" />;
    for (let i = 0; i < seats; i++) {
      const angle = -90 + (360 / seats) * i;
      const x = 80 + 38 * Math.cos((angle * Math.PI) / 180);
      const y = 50 + 38 * Math.sin((angle * Math.PI) / 180);
      chairs.push(
        <rect key={i} className="chair" x={x - 8} y={y - 5} width="16" height="10" rx="4" transform={`rotate(${angle + 90} ${x} ${y})`} />
      );
    }
  } else {
    const perSide = Math.ceil(seats / 2);
    const width = Math.min(136, perSide * 24 + 8);
    const left = 80 - width / 2;
    top = <rect className="table-top" x={left} y="33" width={width} height="34" rx="8" />;
    for (let i = 0; i < seats; i++) {
      const onTop = i < perSide;
      const index = onTop ? i : i - perSide;
      const count = onTop ? perSide : seats - perSide;
      const x = left + ((index + 0.5) * width) / count;
      chairs.push(<rect key={i} className="chair" x={x - 7} y={onTop ? 17 : 73} width="14" height="10" rx="4" />);
    }
  }

  return (
    <svg className="table-shape" viewBox="0 0 160 100" aria-hidden="true">
      {chairs}
      {top}
    </svg>
  );
}

function TableTile({ table, busy, canOrder, canSetStatus, canManage, onNewOrder, onViewOrders, onSetStatus, onEdit, onDelete }) {
  const status = TABLE_STATUS[table.status];
  const hasOrders = table.order_count > 0;

  return (
    <article className={`table-tile is-${table.status}`}>
      <div className="table-tile-head">
        <div>
          <h3 className="table-tile-name">{table.name}</h3>
          <p className="table-tile-seats">
            <Users size={14} aria-hidden="true" />
            {table.seats} {table.seats === 1 ? 'seat' : 'seats'}
          </p>
        </div>
        <StatusPill tone={status.tone} label={status.label} />
      </div>

      <TableShape seats={table.seats} />

      <p className="table-tile-info">
        {hasOrders
          ? <>
              <strong className="num">{formatPrice(table.current_total)}</strong> running bill · seated{' '}
              {timeAgo(table.seated_at)}
            </>
          : table.status === 'reserved'
            ? 'Booked for later today'
            : 'Ready for guests'}
      </p>

      <div className="table-tile-actions">
        {/* Each button is shown only to the roles that may use it (the server checks again) */}
        {table.status === 'available' && (
          <>
            {canOrder && (
              <button type="button" className="btn btn-primary btn-small" onClick={() => onNewOrder(table)} disabled={busy}>
                New order
              </button>
            )}
            {canSetStatus && (
              <button type="button" className="btn btn-secondary btn-small" onClick={() => onSetStatus(table, 'reserved')} disabled={busy}>
                Reserve
              </button>
            )}
          </>
        )}
        {table.status === 'reserved' && (
          <>
            {canOrder && (
              <button type="button" className="btn btn-primary btn-small" onClick={() => onNewOrder(table)} disabled={busy}>
                Seat guests
              </button>
            )}
            {canSetStatus && (
              <button type="button" className="btn btn-secondary btn-small" onClick={() => onSetStatus(table, 'available')} disabled={busy}>
                Free table
              </button>
            )}
          </>
        )}
        {table.status === 'occupied' && (
          <>
            {canOrder && (
              <button type="button" className="btn btn-primary btn-small" onClick={() => onNewOrder(table)} disabled={busy}>
                Add order
              </button>
            )}
            {hasOrders ? (
              <button type="button" className="btn btn-secondary btn-small" onClick={() => onViewOrders(table)}>
                View orders
              </button>
            ) : (
              canSetStatus && (
                <button type="button" className="btn btn-secondary btn-small" onClick={() => onSetStatus(table, 'available')} disabled={busy}>
                  Free table
                </button>
              )
            )}
          </>
        )}

        {canManage && (
          <div className="table-tile-tools">
            <button type="button" className="icon-button" onClick={() => onEdit(table)} aria-label={`Edit table ${table.name}`} title="Edit">
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className="icon-button icon-button-danger"
              onClick={() => onDelete(table)}
              aria-label={`Delete table ${table.name}`}
              title="Delete"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default TableTile;
