"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  createReaderUser,
  DEMO_AUTH_STORAGE_KEY,
  findRegisteredUser,
  registerDemoUser,
  type DemoUser,
  type RegisterInput,
} from "@/lib/auth/demo-auth";

type AuthContextValue = {
  user: DemoUser | null;
  isReady: boolean;
  isAdmin: boolean;
  isAuthor: boolean;
  canAccessCms: boolean;
  isLoggedIn: boolean;
  login: (username: string, password: string) => Promise<DemoUser | null>;
  register: (input: RegisterInput) => { ok: true } | { ok: false; error: string };
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredReaderUser(): DemoUser | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(DEMO_AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as DemoUser;
    return parsed?.role === "reader" ? parsed : null;
  } catch {
    return null;
  }
}

function persistReaderUser(user: DemoUser | null) {
  if (typeof window === "undefined") {
    return;
  }
  if (user && user.role === "reader") {
    sessionStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { user: DemoUser | null };
          if (active && data.user) {
            setUser(data.user);
            setIsReady(true);
            return;
          }
        }
      } catch {
        // ignore network error and fall back to reader session if any
      }
      if (active) {
        setUser(readStoredReaderUser());
        setIsReady(true);
      }
    }
    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        const data = (await res.json()) as { user: DemoUser };
        persistReaderUser(null);
        setUser(data.user);
        return data.user;
      }
    } catch {
      // fall through to reader check
    }

    const registered = findRegisteredUser(username, password);
    if (registered) {
      const readerUser = createReaderUser(registered.name, registered.username);
      persistReaderUser(readerUser);
      setUser(readerUser);
      return readerUser;
    }

    return null;
  }, []);

  const register = useCallback((input: RegisterInput) => {
    return registerDemoUser(input);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    persistReaderUser(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isReady,
      isAdmin: user?.role === "admin",
      isAuthor: user?.role === "author",
      canAccessCms: user?.role === "admin" || user?.role === "author",
      isLoggedIn: Boolean(user),
      login,
      register,
      logout,
    }),
    [user, isReady, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

