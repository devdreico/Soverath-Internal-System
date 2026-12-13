"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth/provider";
import { Button, Field, Input } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { status, mfaFlow, error, configError, busy, signIn, verifyMfa, clearError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    if (status === "ready") router.replace("/hoy");
  }, [router, status]);

  async function submitCredentials(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await signIn(email.trim(), password);
      setPassword("");
    } catch {
      /* El mensaje ya está en el contexto. */
    }
  }

  async function submitCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await verifyMfa(code);
      setCode("");
    } catch {
      /* El mensaje ya está en el contexto. */
    }
  }

  return (
    <main style={{ minHeight: "100dvh", display: "grid", gridTemplateColumns: "minmax(0,1fr)" }}>
      <div style={{ display: "grid", placeItems: "center", padding: "28px 20px", minHeight: "100dvh" }}>
        <div style={{ width: "100%", maxWidth: 420, display: "grid", gap: 22 }}>
          <div style={{ display: "grid", gap: 10 }}>
            <span style={{ width: 42, height: 42, display: "grid", placeItems: "center", borderRadius: 12, background: "var(--ink)", color: "#fff" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 17 12 5l7 12" /><path d="M8 17h8" /></svg>
            </span>
            <div>
              <p style={{ fontSize: 12, fontWeight: 800, letterSpacing: ".16em", color: "var(--muted)", textTransform: "uppercase" }}>SOVERATH · INTERNAL SYSTEM</p>
              <h1 style={{ marginTop: 6, fontSize: "clamp(30px,7vw,38px)", letterSpacing: "-.05em", lineHeight: 1.05, fontWeight: 800 }}>
                {status === "mfa" ? "Segundo factor" : "Acceso privado"}
              </h1>
            </div>
            <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
              {status === "mfa"
                ? "Introduce el código de tu aplicación autenticadora para completar el acceso."
                : "Solo el Founder puede entrar. La sesión exige contraseña y TOTP (AAL2)."}
            </p>
          </div>

          {configError ? (
            <div role="alert" style={{ border: "1px solid #e6d2d2", background: "#fbf3f3", color: "var(--danger)", padding: "12px 14px", borderRadius: 12, fontSize: 13, lineHeight: 1.55 }}>
              {configError}
            </div>
          ) : null}

          {status !== "mfa" ? (
            <form onSubmit={submitCredentials} style={{ display: "grid", gap: 14 }}>
              <Field label="Correo"><Input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="founder@soverath.com" /></Field>
              <Field label="Contraseña"><Input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" /></Field>
              {error ? <p role="alert" style={{ color: "var(--danger)", fontSize: 13 }}>{error}</p> : null}
              <Button type="submit" full loading={busy} onClick={() => { if (error) clearError(); }}>
                <LockKeyhole size={16} /> {busy ? "Verificando…" : "Entrar"}
              </Button>
            </form>
          ) : (
            <form onSubmit={submitCode} style={{ display: "grid", gap: 14 }}>
              {mfaFlow?.kind === "enroll" ? (
                <div style={{ display: "grid", gap: 12, justifyItems: "center", border: "1px solid var(--line)", borderRadius: 14, padding: 18 }}>
                  <p style={{ fontSize: 13, color: "var(--muted)", textAlign: "center" }}>Escanea este código con tu app autenticadora y confirma con el código de 6 dígitos.</p>
                  <div style={{ background: "#fff", padding: 10, borderRadius: 10, border: "1px solid var(--line)" }}>
                    <QRCodeSVG value={mfaFlow.uri} size={164} />
                  </div>
                  <code style={{ fontSize: 12, wordBreak: "break-all", color: "var(--muted)", textAlign: "center" }}>{mfaFlow.secret}</code>
                </div>
              ) : null}
              <Field label="Código TOTP">
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]*"
                  maxLength={9}
                  required
                  autoFocus
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="000 000"
                  style={{ fontSize: 20, letterSpacing: ".28em", textAlign: "center", fontVariantNumeric: "tabular-nums" }}
                />
              </Field>
              {error ? <p role="alert" style={{ color: "var(--danger)", fontSize: 13 }}>{error}</p> : null}
              <Button type="submit" full loading={busy}>
                <ShieldCheck size={16} /> Verificar y entrar
              </Button>
            </form>
          )}

          <p style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "var(--muted)" }}>
            <LockKeyhole size={13} /> Datos privados protegidos con RLS y almacenamiento privado.
          </p>
        </div>
      </div>
    </main>
  );
}
