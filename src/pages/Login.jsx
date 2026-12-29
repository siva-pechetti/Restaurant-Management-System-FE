// pages/Login.jsx
// The sign-in page. Nothing else in the app can be opened before signing in.
// After a correct username and password, AuthContext stores the user and App.jsx
// shows the dashboard and menu for that person's role.

import { useState } from 'react';
import { CircleAlert, LogIn } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../auth/AuthContext';
import { getErrorMessage } from '../services/api';

// The accounts created by "npm run setup-db". Shown only while developing
// (npm run dev), never in the production build.
const DEMO_ACCOUNTS = [
  { label: 'Owner', username: 'owner', password: 'Owner@123' },
  { label: 'Manager', username: 'manager', password: 'Manager@123' },
  { label: 'Cashier', username: 'cashier', password: 'Cashier@123' },
];

function Login() {
  const { login, notice } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);

  async function signIn(name, secret) {
    if (name.trim() === '' || secret === '') {
      setError('Enter your username and password');
      return;
    }

    setWorking(true);
    setError('');
    try {
      await login(name.trim(), secret);
      // On success App.jsx replaces this page, so there is nothing more to do here
    } catch (loginError) {
      setError(getErrorMessage(loginError));
      setWorking(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    signIn(username, password);
  }

  return (
    <div className="login-page">
      <main className="login-card">
        <Logo />
        <h1 className="login-title">Sign in</h1>
        <p className="login-text">Use your staff account to open the restaurant dashboard.</p>

        {/* For example "Your session has ended. Please sign in again." */}
        {notice && !error && <p className="notice">{notice}</p>}

        {error && (
          <p className="login-error" role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={working}>
            <LogIn size={17} aria-hidden="true" />
            {working ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {import.meta.env.DEV && (
          <div className="login-demo">
            <p className="login-demo-title">Demo accounts (development only)</p>
            <div className="login-demo-buttons">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.username}
                  type="button"
                  className="btn btn-secondary btn-small"
                  onClick={() => signIn(account.username, account.password)}
                  disabled={working}
                >
                  {account.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default Login;
