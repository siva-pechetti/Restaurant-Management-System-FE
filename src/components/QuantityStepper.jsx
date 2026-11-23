// components/QuantityStepper.jsx
// "−  2  +" control used in the Point of Sale cart.
//
// Props:
//   value    - current quantity
//   onChange - called with the new quantity (0 means "remove")
//   label    - what is being counted, read out by screen readers (e.g. the dish name)
//   max      - highest allowed quantity (default 100, the same limit as the server)

import { Minus, Plus } from 'lucide-react';

function QuantityStepper({ value, onChange, label, max = 100 }) {
  return (
    <div className="stepper" role="group" aria-label={`Quantity of ${label}`}>
      <button
        type="button"
        className="stepper-button"
        onClick={() => onChange(value - 1)}
        aria-label={`One less ${label}`}
      >
        <Minus size={15} />
      </button>
      <span className="stepper-value" aria-live="polite">{value}</span>
      <button
        type="button"
        className="stepper-button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`One more ${label}`}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

export default QuantityStepper;
