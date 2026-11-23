// components/FilterTabs.jsx
// A row of pill-shaped tabs, optionally with a count on each,
// e.g. "All 19 | Starters 5 | Main Course 5 ...". The row scrolls sideways on small screens.
//
// Props:
//   options  - [{ value, label, count }]
//   value    - the selected value
//   onChange - called with the clicked option's value
//   label    - describes the group for screen readers

function FilterTabs({ options, value, onChange, label }) {
  return (
    <div className="filter-tabs" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? 'filter-tab active' : 'filter-tab'}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined && <span className="filter-tab-count">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}

export default FilterTabs;
