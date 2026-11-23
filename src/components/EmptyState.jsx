// components/EmptyState.jsx
// Shown inside a card when there is nothing to list yet,
// for example "No categories yet" with an "Add Category" button.
//
// Props:
//   icon   - a Lucide icon component
//   title  - short message in bold
//   text   - optional explanation
//   action - optional button (any JSX)

function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <span className="empty-state-icon" aria-hidden="true">
          <Icon size={22} strokeWidth={1.75} />
        </span>
      )}
      <p className="empty-state-title">{title}</p>
      {text && <p className="empty-state-text">{text}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}

export default EmptyState;
