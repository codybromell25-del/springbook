import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";

import { supabase } from "./supabase";

type AuthState = {
  session: Session | null;
  loading: boolean;
  role: "admin" | "instructor";
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

function roleFromSession(session: Session | null): "admin" | "instructor" {
  // The custom access token hook stamps `user_role` into the JWT.
  try {
    const payload = JSON.parse(atob(session?.access_token.split(".")[1] ?? "")) as { user_role?: string };
    return payload.user_role === "admin" ? "admin" : "instructor";
  } catch {
    return "instructor";
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      role: roleFromSession(session),
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
