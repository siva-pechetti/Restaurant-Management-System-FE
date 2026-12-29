// components/OrderCard.jsx
// One order on the Orders page: number, time, status, where it is served,
// the dishes, the total and the next step ("Start preparing", "Mark ready", "Complete").
//
// Props:
//   order     - an order from the API (with its "items" list)
//   canProcess- false for roles that may only look at orders (owner, manager):
//               the next-step and cancel buttons are not shown
//   busy      - true while this order's status is being saved
//   onAdvance - called with (order, nextStatus) when the main button is pressed
//   onCancel  - called with the order when the cancel button is pressed
//   onView    - called with the order to open its receipt

import { Ban, Receipt } from 'lucide-react';
import StatusPill from './StatusPill';
import { formatPrice, formatTime, timeAgo } from '../utils/formatters';
import { NEXT_STEP, ORDER_STATUS, ORDER_TYPES, describeOrderPlace, isActiveOrder } from '../utils/orders';

// How many dishes the card lists before "+ 2 more"
const VISIBLE_LINES = 3;

function OrderCard({ order, busy, canProcess, onAdvance, onCancel, onView }) {
  const status = ORDER_STATUS[order.status];
  const nextStep = NEXT_STEP[order.status];
  const TypeIcon = ORDER_TYPES[order.order_type].icon;
  const hiddenLines = order.items.length - VISIBLE_LINES;

  return (
    <article className={`order-card order-${order.status}`}>
      <header className="order-card-head">
        <div>
          <p className="order-number">Order #{order.id}</p>
          <p className="order-time">
            {formatTime(order.created_at)} · {timeAgo(order.created_at)}
          </p>
        </div>
        <StatusPill tone={status.tone} label={status.label} />
      </header>

      <div className="order-card-meta">
        <span className="order-place">
          <TypeIcon size={15} aria-hidden="true" />
          {describeOrderPlace(order)}
        </span>
        <span className="order-customer">{order.customer_name || 'Walk-in customer'}</span>
      </div>

      <ul className="order-lines">
        {order.items.slice(0, VISIBLE_LINES).map((item) => (
          <li key={item.id}>
            <span className="order-line-qty">{item.quantity}×</span>
            <span className="order-line-name">{item.name}</span>
            <span className="order-line-price num">{formatPrice(item.unit_price * item.quantity)}</span>
          </li>
        ))}
        {hiddenLines > 0 && <li className="order-lines-more">+ {hiddenLines} more</li>}
      </ul>

      <footer className="order-card-foot">
        <div className="order-total">
          <span>Total</span>
          <strong className="num">{formatPrice(order.total)}</strong>
        </div>

        <div className="order-actions">
          <button
            type="button"
            className="icon-button icon-button-outline"
            onClick={() => onView(order)}
            aria-label={`View receipt for order ${order.id}`}
            title="View receipt"
          >
            <Receipt size={16} />
          </button>

          {canProcess && isActiveOrder(order) && (
            <>
              <button
                type="button"
                className="icon-button icon-button-outline icon-button-danger"
                onClick={() => onCancel(order)}
                disabled={busy}
                aria-label={`Cancel order ${order.id}`}
                title="Cancel order"
              >
                <Ban size={16} />
              </button>
              <button
                type="button"
                className="btn btn-primary btn-small"
                onClick={() => onAdvance(order, nextStep.status)}
                disabled={busy}
              >
                {busy ? 'Saving…' : nextStep.label}
              </button>
            </>
          )}
        </div>
      </footer>
    </article>
  );
}

export default OrderCard;
