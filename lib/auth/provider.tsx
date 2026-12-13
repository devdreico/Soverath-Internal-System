"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { getFounderId, getSupabase } from "@/lib/supabase";

type SupabaseClient = ReturnType<typeof getSupabase>;
type AuthStatus = "checking" | "anonymous" | "mfa" | "ready";

export type MfaFlow =
  | { kind: "challenge"; factorId: string; challengeId: string }
  | { kind: "enroll"; factorId: string; uri: string; secret: string };

type AuthContextValue = {
  client: SupabaseClient | null;
  status: AuthStatus;
  user: User | null;
  mfaFlow: MfaFlow | null;
  error: string;
  configError: string;
  busy: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  verifyMfa: (code: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function clearPrivateLocalState() {
  if (typeof window === "undefined") return;
  try {
    const keys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key && (key.startsWith("sis-draft:") || key.startsWith("sis:assistant") || key === "sis:next")) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    /* Storage can be unavailable in strict browser modes. */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [status, setStatus] = useState<AuthStatus>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [mfaFlow, setMfaFlow] = useState<MfaFlow | null>(null);
  const [error, setError] = useState("");
  const [configError, setConfigError] = useState("");
  const [busy, setBusy] = useState(false);

  const startMfa = useCallback(async (currentClient: SupabaseClient, currentUser: User) => {
    const founderId = getFounderId();
    if (!founderId) throw new Error("Configura NEXT_PUBLIC_FOUNDER_USER_ID para habilitar el acceso privado.");
    if (currentUser.id !== founderId) {
      await currentClient.auth.signOut();
      throw new Error("Esta cuenta no está autorizada para SIS.");
    }
    const { data: factorData, error: factorError } = await currentClient.auth.mfa.listFactors();
    if (factorError) throw factorError;
    const verifiedFactor = factorData.totp.find((factor) => factor.status === "verified");
    if (verifiedFactor) {
      const { data: challenge, error: challengeError } = await currentClient.auth.mfa.challenge({ factorId: verifiedFactor.id });
      if (challengeError) throw challengeError;
      setMfaFlow({ kind: "challenge", factorId: verifiedFactor.id, challengeId: challenge.id });
    } else {
      const { data: enrollment, error: enrollmentError } = await currentClient.auth.mfa.enroll({ factorType: "totp", friendlyName: "SIS · Andrei / Founder" });
      if (enrollmentError) throw enrollmentError;
      setMfaFlow({ kind: "enroll", factorId: enrollment.id, uri: enrollment.totp.uri, secret: enrollment.totp.secret });
    }
    setUser(currentUser);
    setStatus("mfa");
  }, []);

  useEffect(() => {
    let alive = true;

    async function boot() {
      try {
        const currentClient = getSupabase();
        if (!alive) return;
        setClient(currentClient);
        setConfigError("");
        const { data: sessionData, error: sessionError } = await currentClient.auth.getSession();
        if (sessionError) throw sessionError;
        if (!alive) return;
        if (!sessionData.session) {
          setStatus("anonymous");
          return;
        }
        const { data: userData, error: userError } = await currentClient.auth.getUser();
        if (userError || !userData.user) {
          setStatus("anonymous");
          return;
        }
        if (!getFounderId() || userData.user.id !== getFounderId()) {
          await currentClient.auth.signOut();
          if (alive) {
            setError("Esta cuenta no está autorizada para SIS.");
            setStatus("anonymous");
          }
          return;
        }
        const { data: assurance, error: assuranceError } = await currentClient.auth.mfa.getAuthenticatorAssuranceLevel();
        if (assuranceError) throw assuranceError;
        if (!alive) return;
        if (assurance?.currentLevel === "aal2") {
          setUser(userData.user);
          setStatus("ready");
        } else {
          await startMfa(currentClient, userData.user);
        }
      } catch (bootError) {
        if (!alive) return;
        const message = bootError instanceof Error ? bootError.message : "No se pudo comprobar la sesión.";
        if (message.includes("Falta configurar Supabase")) {
          setConfigError(message);
          setStatus("anonymous");
        } else {
          setError(message);
          setStatus("anonymous");
        }
      }
    }

    void boot();
    return () => {
      alive = false;
    };
  }, [startMfa]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!client) throw new Error("Configura la conexión con Supabase.");
    setBusy(true);
    setError("");
    try {
      const { data: signedIn, error: signInError } = await client.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      if (!signedIn.user) throw new Error("No se pudo validar la cuenta.");
      if (!getFounderId() || signedIn.user.id !== getFounderId()) {
        await client.auth.signOut();
        throw new Error("La cuenta no coincide con el Founder configurado en el entorno.");
      }
      await startMfa(client, signedIn.user);
    } catch (signInFailure) {
      setError(signInFailure instanceof Error ? signInFailure.message : "No se pudo iniciar sesión.");
      throw signInFailure;
    } finally {
      setBusy(false);
    }
  }, [client, startMfa]);

  const verifyMfa = useCallback(async (code: string) => {
    if (!client || !mfaFlow) return;
    setBusy(true);
    setError("");
    try {
      let challengeId = mfaFlow.kind === "challenge" ? mfaFlow.challengeId : "";
      if (mfaFlow.kind === "enroll") {
        const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({ factorId: mfaFlow.factorId });
        if (challengeError) throw challengeError;
        challengeId = challenge.id;
      }
      const { error: verifyError } = await client.auth.mfa.verify({ factorId: mfaFlow.factorId, challengeId, code: code.replace(/\s/g, "") });
      if (verifyError) throw verifyError;
      await client.auth.refreshSession();
      const { data: assurance, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (!assurance || assurance.currentLevel !== "aal2") throw new Error("El segundo factor no llegó al nivel seguro requerido. Intenta otra vez.");
      const { data: verifiedUser } = await client.auth.getUser();
      setUser(verifiedUser.user);
      setMfaFlow(null);
      setStatus("ready");
    } catch (verifyFailure) {
      setError(verifyFailure instanceof Error ? verifyFailure.message : "No se pudo validar el código.");
      throw verifyFailure;
    } finally {
      setBusy(false);
    }
  }, [client, mfaFlow]);

  const signOut = useCallback(async () => {
    if (client) await client.auth.signOut();
    clearPrivateLocalState();
    queryClient.clear();
    setUser(null);
    setMfaFlow(null);
    setStatus("anonymous");
    setError("");
  }, [client, queryClient]);

  const value = useMemo<AuthContextValue>(() => ({
    client,
    status,
    user,
    mfaFlow,
    error,
    configError,
    busy,
    signIn,
    verifyMfa,
    signOut,
    clearError: () => setError(""),
  }), [busy, client, configError, error, mfaFlow, signIn, signOut, status, user, verifyMfa]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return context;
}
