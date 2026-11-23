// components/SkeletonRows.jsx
// Grey placeholder rows shown while data is loading,
// so the layout does not jump when the real rows arrive.
//
// Props:
//   count - how many rows to show
//   tall  - true for rows with a picture (taller rows)

function SkeletonRows({ count, tall = false }) {
  return (
    <div className="skeleton-rows" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={tall ? 'skeleton-row tall' : 'skeleton-row'}>
          <span className="skeleton" />
          <span className="skeleton" />
        </div>
      ))}
    </div>
  );
}

export default SkeletonRows;
