"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { SESSION_EXPIRED_EVENT, api, refreshSession } from "@/lib/api/client";
import type { CurrentUser } from "@/lib/api/types";

type SessionState = {
  /** undefined while loading, null for a guest. */
  user: CurrentUser | null | undefined;
  status: "loading" | "authenticated" | "guest";
  /** Re-reads /api/auth/me, e.g. after login or a profile change. */
  reload: () => Promise<CurrentUser | null>;
  setUser: (user: CurrentUser | null) => void;
  logout: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

async function fetchMe(): Promise<CurrentUser | null> {
  const me = await api.GET("/api/auth/me");
  if (me.data) return me.data;
  // The 15-minute access token may have expired: renew it once.
  if (me.response.status === 401 && (await refreshSession())) {
    const again = await api.GET("/api/auth/me");
    return again.data ?? null;
  }
  return null;
}

/**
 * The current user for Client Components (header, buttons that depend on the
 * role). Loaded in the browser, so the root layout reads no cookies and public
 * pages stay static or ISR. Server Components use getCurrentUser() instead.
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null | undefined>(undefined);

  const reload = useCallback(async () => {
    const me = await fetchMe().catch(() => null);
    setUser(me);
    return me;
  }, []);

  useEffect(() => {
    // Load the user once, on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  // A protected call failed and the session could not be renewed: send the
  // user to log in and bring them back here afterwards (ACC-06, ACC-10).
  useEffect(() => {
    function onExpired() {
      setUser(null);
      toast.info("Please log in to continue.");
      router.push(
        `/login?next=${encodeURIComponent(location.pathname + location.search)}`,
      );
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [router]);

  const logout = useCallback(async () => {
    await api.POST("/api/auth/logout").catch(() => undefined);
    setUser(null);
    router.push("/");
    router.refresh();
  }, [router]);

  const value = useMemo<SessionState>(
    () => ({
      user,
      status: user === undefined ? "loading" : user ? "authenticated" : "guest",
      reload,
      setUser,
      logout,
    }),
    [user, reload, logout],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
