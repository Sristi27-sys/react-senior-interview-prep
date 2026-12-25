import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { sleep } from '../api/mockApi';

export interface User {
  sub: string;
  name: string;
  email: string;
  roles: string[];
  exp: number; // seconds since epoch
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = 'auth_token';
const SESSION_MINUTES = 30;

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');

/** Fake JWT for demo purposes only - real tokens are signed by the IdP (e.g. Keycloak). */
function createFakeJwt(payload: User) {
  return `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64(payload)}.fake-signature`;
}

export function decodeJwt(token: string): User | null {
  try {
    return JSON.parse(atob(token.split('.')[1])) as User;
  } catch {
    return null;
  }
}

function readSession(): { token: string; user: User } | null {
  const token = sessionStorage.getItem(STORAGE_KEY);
  if (!token) return null;
  const user = decodeJwt(token);
  if (!user || user.exp * 1000 < Date.now()) return null;
  return { token, user };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readSession);

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await sleep(600);
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 4) {
      throw new Error('Invalid credentials (use any email + 4+ char password)');
    }
    const user: User = {
      sub: crypto.getRandomValues(new Uint32Array(1))[0].toString(16),
      name: email.split('@')[0],
      email,
      roles: ['admin'],
      exp: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60,
    };
    const token = createFakeJwt(user);
    // NOTE: in production prefer httpOnly, Secure, SameSite cookies (not JS-readable storage) to mitigate XSS token theft.
    sessionStorage.setItem(STORAGE_KEY, token);
    setSession({ token, user });
  }, []);

  // Auto-logout exactly when the token expires.
  useEffect(() => {
    if (!session) return;
    const ms = session.user.exp * 1000 - Date.now();
    const t = setTimeout(logout, Math.max(0, ms));
    return () => clearTimeout(t);
  }, [session, logout]);

  const value = useMemo<AuthContextValue>(
    () => ({ user: session?.user ?? null, token: session?.token ?? null, login, logout }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
