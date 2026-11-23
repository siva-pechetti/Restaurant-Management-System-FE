// components/DishCard.jsx
// One dish on the Menu page: photo, category, name, description, price,
// how many were sold, an on/off switch and Edit / Delete buttons.
//
// Props:
//   item         - the food item from the API
//   soldCount    - how many were sold in the last 30 days (null if unknown)
//   isBestseller - true for the top sellers (shows a "Bestseller" tag)
//   busy         - true while the availability change is being saved
//   onToggle     - turn the dish on or off
//   onEdit       - open the edit form
//   onDelete     - ask to delete the dish

import { Flame, Pencil, Trash2 } from 'lucide-react';
import FoodImage from './FoodImage';
import AvailabilitySwitch from './AvailabilitySwitch';
import { formatPrice } from '../utils/formatters';

function DishCard({ item, soldCount, isBestseller, busy, onToggle, onEdit, onDelete }) {
  return (
    <article className={item.is_available ? 'dish-card' : 'dish-card is-off'}>
      <div className="dish-card-media">
        <FoodImage name={item.name} imageUrl={item.image_url} className="dish-card-image" />
        <div className="dish-card-tags">
          <span className="tag tag-light">{item.category_name}</span>
          {isBestseller && (
            <span className="tag tag-accent">
              <Flame size={12} aria-hidden="true" />
              Bestseller
            </span>
          )}
        </div>
        {!item.is_available && <span className="dish-card-off">Unavailable</span>}
      </div>

      <div className="dish-card-body">
        <div className="dish-card-title">
          <h3>{item.name}</h3>
          <span className="dish-card-price num">{formatPrice(item.price)}</span>
        </div>
        <p className="dish-card-desc">{item.description || 'No description yet.'}</p>
        {soldCount !== null && (
          <p className="dish-card-sold">
            {soldCount === 0 ? 'No orders in the last 30 days' : `${soldCount} sold in the last 30 days`}
          </p>
        )}
      </div>

      <div className="dish-card-foot">
        <AvailabilitySwitch item={item} busy={busy} onToggle={onToggle} />
        <div className="row-actions">
          <button
            type="button"
            className="icon-button"
            onClick={() => onEdit(item)}
            aria-label={`Edit ${item.name}`}
            title="Edit"
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            className="icon-button icon-button-danger"
            onClick={() => onDelete(item)}
            aria-label={`Delete ${item.name}`}
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default DishCard;
