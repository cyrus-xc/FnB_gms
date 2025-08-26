import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type UserRole = "manager" | "leader" | "staff";

export type AuthUser = {
  id: string;
  name: string;
  role: UserRole;
};

type AuthContextValue = {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (token: string, user?: AuthUser | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedToken = localStorage.getItem("auth_token");
    const storedUser = localStorage.getItem("auth_user");
    if (storedToken) setToken(storedToken);
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (_e) {
        setUser(null);
        console.error("Failed to parse stored user", _e);
      }
    }
  }, []);

  const login = useCallback((nextToken: string, nextUser?: AuthUser | null) => {
    setToken(nextToken);
    if (typeof window !== "undefined") {
      localStorage.setItem("auth_token", nextToken);
    }
    if (nextUser) {
      setUser(nextUser);
      if (typeof window !== "undefined") {
        localStorage.setItem("auth_user", JSON.stringify(nextUser));
      }
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    token,
    user,
    isAuthenticated: Boolean(token),
    login,
    logout,
  }), [token, user, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};


