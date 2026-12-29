// components/OrderReceipt.jsx
// A dialog showing one order as a receipt: every dish, the subtotal,
// discount, GST and the grand total.
//
// Props:
//   order   - the order to show
//   onClose - closes the dialog

import Modal from './Modal';
import FoodImage from './FoodImage';
import StatusPill from './StatusPill';
import { formatDate, formatPrice, formatTime } from '../utils/formatters';
import { ORDER_STATUS, describeOrderPlace } from '../utils/orders';

function OrderReceipt({ order, onClose }) {
  const status = ORDER_STATUS[order.status];

  return (
    <Modal
      title={`Order #${order.id}`}
      description={
        `${formatDate(order.created_at)} at ${formatTime(order.created_at)}` +
        (order.created_by_name ? ` · taken by ${order.created_by_name}` : '')
      }
      onClose={onClose}
      size="small"
    >
      <div className="modal-body">
        <div className="receipt-meta">
          <div>
            <p className="receipt-meta-label">Customer</p>
            <p>{order.customer_name || 'Walk-in customer'}</p>
          </div>
          <div>
            <p className="receipt-meta-label">Served</p>
            <p>{describeOrderPlace(order)}</p>
          </div>
          <div>
            <p className="receipt-meta-label">Status</p>
            <StatusPill tone={status.tone} label={status.label} />
          </div>
        </div>

        <ul className="receipt-lines">
          {order.items.map((item) => (
            <li key={item.id}>
              <FoodImage name={item.name} imageUrl={item.image_url} className="thumb thumb-sm" />
              <div className="receipt-line-text">
                <span className="receipt-line-name">{item.name}</span>
                <span className="receipt-line-sub num">
                  {item.quantity} × {formatPrice(item.unit_price)}
                </span>
              </div>
              <span className="num receipt-line-total">{formatPrice(item.unit_price * item.quantity)}</span>
            </li>
          ))}
        </ul>

        <dl className="bill">
          <div className="bill-row">
            <dt>Subtotal</dt>
            <dd className="num">{formatPrice(order.subtotal)}</dd>
          </div>
          {Number(order.discount) > 0 && (
            <div className="bill-row">
              <dt>Discount {order.promo_code && <span className="bill-code">{order.promo_code}</span>}</dt>
              <dd className="num">−{formatPrice(order.discount)}</dd>
            </div>
          )}
          <div className="bill-row">
            <dt>GST</dt>
            <dd className="num">{formatPrice(order.tax)}</dd>
          </div>
          <div className="bill-row bill-total">
            <dt>Grand total</dt>
            <dd className="num">{formatPrice(order.total)}</dd>
          </div>
        </dl>

        {order.notes && <p className="receipt-notes">Note: {order.notes}</p>}
      </div>

      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

export default OrderReceipt;
