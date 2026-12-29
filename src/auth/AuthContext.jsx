// auth/AuthContext.jsx
// Remembers who is signed in and what their role may do.
//
// Any component can ask:
//   const { user, can } = useAuth();
//   can('orders.create')   -> true for a cashier, false for the owner and manager
//
// The permission list comes from the server (backend/config/permissions.js), so the
// screens and the API always follow the same rules. Hiding a button here is only for
// a clean screen: the server checks every request again and refuses what is not allowed.

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  getCurrentUser,
  getToken,
  login as loginRequest,
  logout as logoutRequest,
  setSessionEndedHandler,
  setToken,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True while we ask the server who owns the saved token (only when there is one)
  const [checking, setChecking] = useState(Boolean(getToken()));
  // Shown on the sign-in page, e.g. "Your session has ended. Please sign in again."
  const [notice, setNotice] = useState('');
  // The same user in a ref, so the 401 handler below can tell whether someone was signed in
  const userRef = useRef(null);
  userRef.current = user;

  // When the app opens with a saved token, load its user
  useEffect(() => {
    // If the server ever answers 401, go back to the sign-in page
    setSessionEndedHandler((message) => {
      setToken(null);
      if (userRef.current) setNotice(message || 'Your session has ended. Please sign in again.');
      setUser(null);
    });

    if (!getToken()) return;

    getCurrentUser()
      .then(setUser)
      .catch(() => {
        // A 401 was already handled above. Anything else (server not running):
        // show the sign-in page, where the error will be explained on the next try.
      })
      .finally(() => setChecking(false));
  }, []);

  async function login(username, password) {
    const result = await loginRequest(username, password);
    setToken(result.token);
    setNotice('');
    setUser(result.user);
  }

  async function logout() {
    try {
      await logoutRequest(); // tells the server to forget this token
    } catch {
      // Even if the server cannot be reached, sign out on this device
    }
    setToken(null);
    setUser(null);
  }

  // Is the signed-in user allowed to do this?
  function can(permission) {
    return Boolean(user && user.permissions.includes(permission));
  }

  return (
    <AuthContext.Provider value={{ user, checking, notice, login, logout, can }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
