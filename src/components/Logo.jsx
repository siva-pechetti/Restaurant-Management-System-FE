// components/Logo.jsx
// The app's mark (a serving cloche) and name, shown at the top of the sidebar.
// Change APP_NAME to rename the product everywhere the logo appears.

export const APP_NAME = 'Cloche';

function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="7.3" r="1.2" />
          <path d="M5 16.5a7 7 0 0 1 14 0" />
          <path d="M3.5 19.2h17" />
        </svg>
      </span>
      <span className="logo-name">{APP_NAME}</span>
    </div>
  );
}

export default Logo;
