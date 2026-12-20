"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import type { AuthStatus } from "@/lib/auth-status";
import type { AppState } from "@/lib/types";

type FocusContextValue = {
  auth: AuthStatus | null;
  state: AppState | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  run: (path: string, body?: unknown) => Promise<AppState | null>;
};

const FocusContext = createContext<FocusContextValue | null>(null);

export function FocusProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const nextAuth = await api<AuthStatus>("/api/auth/status");
      setAuth(nextAuth);
      if (!nextAuth.canUseApp) {
        setState(null);
        setError(null);
        return;
      }
      const next = await api<AppState>("/api/state");
      setState(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Focus Assistant.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void api<AuthStatus>("/api/auth/status")
      .then(async (nextAuth) => {
        if (cancelled) return;
        setAuth(nextAuth);
        if (!nextAuth.canUseApp) {
          setState(null);
          setError(null);
          return;
        }
        const next = await api<AppState>("/api/state");
        if (!cancelled) {
          setState(next);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load Focus Assistant.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone && zone !== state.profile.timezone) {
      void api<AppState>("/api/settings", {
        method: "POST",
        body: JSON.stringify({ timezone: zone }),
      })
        .then(setState)
        .catch(() => undefined);
    }
  }, [state]);

  const run = useCallback(async (path: string, body?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      const next = await api<AppState>(path, {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      });
      setState(next);
      return next;
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not work.");
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  const value = useMemo(
    () => ({ auth, state, loading, busy, error, refresh, run }),
    [auth, state, loading, busy, error, refresh, run],
  );

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function useFocus() {
  const value = useContext(FocusContext);
  if (!value) throw new Error("useFocus must be used inside FocusProvider");
  return value;
}
