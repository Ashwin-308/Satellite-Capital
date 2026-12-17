import { createContext, useContext, useEffect, useState } from 'react';
import { signOut } from '@firebase/auth';
import { api, getToken, setToken } from './api.js';
import { firebaseAuth } from './firebase.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me').then((r) => setUser(r.user)).catch(() => setToken(null)).finally(() => setLoading(false));
  }, []);

  const login = (token, u) => { setToken(token); setUser(u); };
  const logout = () => {
    setToken(null);
    setUser(null);
    if (firebaseAuth) {
      signOut(firebaseAuth).catch((error) => console.error('Firebase sign-out failed:', error));
    }
  };
  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}
