import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from './authApi';
import { sessionTokenVault } from './tokenVault';
import type { AuthUser } from './authTypes';

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (displayName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  authenticatedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const acceptSession = useCallback((session: Awaited<ReturnType<typeof authApi.login>>) => {
    setUser(session.user);
    setAccessToken(session.accessToken);
    sessionTokenVault.writeRefreshToken(session.refreshToken);
    setError(null);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = sessionTokenVault.readRefreshToken();
    sessionTokenVault.clear();
    setAccessToken(null);
    setUser(null);
    if (refreshToken) {
      try { await authApi.logout(refreshToken); }
      catch { /* Local sign-out must still succeed when offline. */ }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      const refreshToken = sessionTokenVault.readRefreshToken();
      if (!refreshToken) { if (active) setIsLoading(false); return; }
      try {
        const session = await authApi.refresh(refreshToken);
        if (active) acceptSession(session);
      } catch {
        sessionTokenVault.clear();
        if (active) { setUser(null); setAccessToken(null); }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void restore();
    return () => { active = false; };
  }, [acceptSession]);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    try { acceptSession(await authApi.login({ email, password })); }
    catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to sign in.';
      setError(message);
      throw cause;
    }
  }, [acceptSession]);

  const register = useCallback(async (displayName: string, email: string, password: string) => {
    setError(null);
    try { acceptSession(await authApi.register({ displayName, email, password })); }
    catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to create your account.';
      setError(message);
      throw cause;
    }
  }, [acceptSession]);

  const authenticatedFetch = useCallback(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const send = (token: string | null) => {
      const headers = new Headers(init.headers);
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return fetch(input, { ...init, headers });
    };
    let response = await send(accessToken);
    if (response.status !== 401) return response;
    const refreshToken = sessionTokenVault.readRefreshToken();
    if (!refreshToken) { await logout(); return response; }
    try {
      const session = await authApi.refresh(refreshToken);
      acceptSession(session);
      response = await send(session.accessToken);
      return response;
    } catch {
      await logout();
      return response;
    }
  }, [accessToken, acceptSession, logout]);

  const value = useMemo(() => ({
    user, accessToken, isLoading, error, login, register, logout, authenticatedFetch
  }), [user, accessToken, isLoading, error, login, register, logout, authenticatedFetch]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
