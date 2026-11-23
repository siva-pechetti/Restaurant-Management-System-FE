// components/AvailabilitySwitch.jsx
// An on/off switch that turns a food item on or off for customers.
// Used in the Food Items table.
//
// Props:
//   item     - the food item
//   busy     - true while the change is being saved (the switch is disabled)
//   onToggle - called when the switch is clicked

function AvailabilitySwitch({ item, busy, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={item.is_available}
      aria-label={`${item.name} available to order`}
      className={item.is_available ? 'switch on' : 'switch'}
      onClick={() => onToggle(item)}
      disabled={busy}
    >
      <span className="switch-track" aria-hidden="true">
        <span className="switch-thumb" />
      </span>
      <span className="switch-text">{item.is_available ? 'Available' : 'Unavailable'}</span>
    </button>
  );
}

export default AvailabilitySwitch;
