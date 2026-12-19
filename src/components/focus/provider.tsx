"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import type { AppState } from "@/lib/types";

type FocusContextValue = {
  state: AppState | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  run: (path: string, body?: unknown) => Promise<AppState | null>;
};

const FocusContext = createContext<FocusContextValue | null>(null);

export function FocusProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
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
    void api<AppState>("/api/state")
      .then((next) => {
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
    () => ({ state, loading, busy, error, refresh, run }),
    [state, loading, busy, error, refresh, run],
  );

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function useFocus() {
  const value = useContext(FocusContext);
  if (!value) throw new Error("useFocus must be used inside FocusProvider");
  return value;
}
