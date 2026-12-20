"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth/provider";
import { Button, Field, Input } from "@/components/ui";
import { SoverathMark } from "@/components/ui/soverath-mark";
import styles from "./login.module.css";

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
    <main className={styles.page}>
      <div className={styles.card}>
        <header className={styles.intro}>
          <div className={styles.brandLockup}>
            <SoverathMark size="large" />
            <p className={styles.brandLabel}>SOVERATH<br />INTERNAL SYSTEM</p>
          </div>
          <h1 className={styles.title}>
            {status === "mfa" ? "Segundo factor" : "Acceso privado"}
          </h1>
          <p className={styles.description}>
            {status === "mfa"
              ? "Introduce el código de tu aplicación autenticadora para completar el acceso."
              : "Solo el Founder puede entrar. La sesión exige contraseña y TOTP (AAL2)."}
          </p>
        </header>

        {configError ? (
          <div role="alert" className={styles.alert}>
            {configError}
          </div>
        ) : null}

        {status !== "mfa" ? (
          <form onSubmit={submitCredentials} className={styles.form}>
            <Field label="Correo"><Input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="founder@soverath.com" /></Field>
            <Field label="Contraseña"><Input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" /></Field>
            {error ? <p role="alert" className={styles.error}>{error}</p> : null}
            <Button type="submit" full loading={busy} onClick={() => { if (error) clearError(); }}>
              <LockKeyhole size={16} /> {busy ? "Verificando…" : "Entrar"}
            </Button>
          </form>
        ) : (
          <form onSubmit={submitCode} className={styles.form}>
            {mfaFlow?.kind === "enroll" ? (
              <div className={styles.qrPanel}>
                <p className={styles.qrDescription}>Escanea este código con tu app autenticadora y confirma con el código de 6 dígitos.</p>
                <div className={styles.qrFrame}>
                  <QRCodeSVG value={mfaFlow.uri} size={164} />
                </div>
                <code className={styles.secret}>{mfaFlow.secret}</code>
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
            {error ? <p role="alert" className={styles.error}>{error}</p> : null}
            <Button type="submit" full loading={busy}>
              <ShieldCheck size={16} /> Verificar y entrar
            </Button>
          </form>
        )}

        <p className={styles.trust}>
          <LockKeyhole size={13} /> Datos privados protegidos con RLS y almacenamiento privado.
        </p>
      </div>
    </main>
  );
}
