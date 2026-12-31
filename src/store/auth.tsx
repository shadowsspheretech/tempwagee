/**
 * Auth + session state, backed by the API.
 *
 * Holds the bearer token (persisted), the signed-in user, and the worker
 * profile or employer business that belongs to them. Also carries the
 * in-progress registration details between the signup and OTP screens.
 */

import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';

import { request, type Business, type User, type WorkerProfile } from '../lib/api';
import { storage, TOKEN_KEY } from '../lib/storage';

type PendingSignup = {
  role: 'worker' | 'employer';
  name: string;
  mobile: string;
  email: string;
  /** Collected on the employer signup screen, saved once the number is verified. */
  business?: { name: string; category?: string; area?: string; registrationNo?: string };
} | null;

type AuthValue = {
  ready: boolean;
  token: string | null;
  user: User | null;
  profile: WorkerProfile | null;
  business: Business | null;

  pendingSignup: PendingSignup;
  setPendingSignup: (p: PendingSignup) => void;

  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;

  /** Authenticated request bound to the current token. */
  api: <T>(path: string, options?: Parameters<typeof request>[1]) => Promise<T>;
};

const AuthContext = createContext<AuthValue | null>(null);

type MeResponse = { user: User; profile?: WorkerProfile; business?: Business | null };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [pendingSignup, setPendingSignup] = useState<PendingSignup>(null);

  const loadMe = useCallback(async (activeToken: string) => {
    const me = await request<MeResponse>('/auth/me', { token: activeToken });
    setUser(me.user);
    setProfile(me.profile ?? null);
    setBusiness(me.business ?? null);
  }, []);

  const clear = useCallback(async () => {
    setToken(null);
    setUser(null);
    setProfile(null);
    setBusiness(null);
    await storage.remove(TOKEN_KEY);
  }, []);

  // Restore a stored session on launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await storage.get(TOKEN_KEY);
      if (stored) {
        try {
          await loadMe(stored);
          if (!cancelled) setToken(stored);
        } catch {
          await storage.remove(TOKEN_KEY);
        }
      }
      if (!cancelled) setReady(true);
    })();
    return () => { cancelled = true; };
  }, [loadMe]);

  const signIn = useCallback(async (nextToken: string) => {
    await loadMe(nextToken);
    setToken(nextToken);
    await storage.set(TOKEN_KEY, nextToken);
  }, [loadMe]);

  const signOut = useCallback(async () => {
    if (token) {
      try {
        await request('/auth/logout', { method: 'POST', token });
      } catch {
        /* the local session is cleared regardless */
      }
    }
    await clear();
  }, [token, clear]);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      await loadMe(token);
    } catch {
      await clear();
    }
  }, [token, loadMe, clear]);

  const api = useCallback(
    <T,>(path: string, options: Parameters<typeof request>[1] = {}) =>
      request<T>(path, { ...options, token: options.token ?? token }),
    [token],
  );

  const value = useMemo<AuthValue>(
    () => ({
      ready, token, user, profile, business,
      pendingSignup, setPendingSignup,
      signIn, signOut, refresh, api,
    }),
    [ready, token, user, profile, business, pendingSignup, signIn, signOut, refresh, api],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
