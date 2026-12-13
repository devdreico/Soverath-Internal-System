"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUp, Bot, Check, LockKeyhole, Plus, Sparkles, UserRound, X } from "lucide-react";
import { useAuth } from "@/lib/auth/provider";
import { PageHeader, useToast } from "@/components/ui";
import s from "@/components/ui/surfaces.module.css";
import styles from "./chat.module.css";

type PendingAction = {
  operation: "create" | "update" | "delete";
  table: string;
  record_id?: string;
  values?: Record<string, unknown>;
  proposal_id: string;
  label: string;
  warning?: string;
  current_values?: Record<string, unknown>;
};
type ChatMessage = { role: "user" | "assistant"; content: string; pendingAction?: PendingAction; actionCancelled?: boolean; actionUnavailable?: boolean };

const STORAGE_KEY = "sis:assistant:v1";
const suggestions = [
  "¿Qué tareas están bloqueadas y de qué entidad dependen?",
  "Resume los objetivos activos y sus próximos pasos.",
  "¿Qué dicen mis documentos sobre la estrategia de Soverath?",
];

export function AssistantChat() {
  const { client } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const restored = useRef(false);

  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed)) setMessages(parsed.slice(-40));
      }
    } catch { /* Almacenamiento restringido. */ }
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40))); } catch { /* Almacenamiento restringido. */ }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function accessToken() {
    const { data, error: sessionError } = await client!.auth.getSession();
    if (sessionError) throw sessionError;
    const token = data.session?.access_token;
    if (!token) throw new Error("Tu sesión expiró. Vuelve a iniciar sesión.");
    return token;
  }

  async function sendMessage(content: string) {
    const question = content.trim();
    if (!client || !question || busy) return;
    setDraft("");
    setError("");
    const next = [...messages, { role: "user" as const, content: question }];
    setMessages(next);
    setBusy(true);
    try {
      const token = await accessToken();
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: next.slice(-12) }),
      });
      const result = await response.json() as { reply?: string; error?: string; pendingAction?: PendingAction };
      if (!response.ok) throw new Error(result.error || "No se pudo completar la consulta.");
      if (!result.reply) throw new Error("El asistente devolvió una respuesta vacía.");
      setMessages((current) => [...current, { role: "assistant", content: result.reply!, ...(result.pendingAction ? { pendingAction: result.pendingAction } : {}) }]);
    } catch (failure) {
      setMessages(messages);
      setDraft(question);
      setError(failure instanceof Error ? failure.message : "No se pudo conectar con el asistente.");
    } finally {
      setBusy(false);
      textareaRef.current?.focus();
    }
  }

  async function resolveAction(index: number, action: PendingAction, mode: "execute" | "cancel") {
    if (!client || busy) return;
    setBusy(true);
    setError("");
    try {
      const token = await accessToken();
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(mode === "execute" ? { mode, confirmed: true, proposal_id: action.proposal_id } : { mode, proposal_id: action.proposal_id }),
      });
      const result = await response.json() as { reply?: string; error?: string };
      if (!response.ok) {
        if (response.status === 409 && mode === "execute") {
          setMessages((current) => current.map((message, messageIndex) => messageIndex === index ? { ...message, pendingAction: undefined, actionUnavailable: true } : message));
        }
        throw new Error(result.error || "SIS no pudo completar la acción.");
      }
      if (mode === "execute") {
        setMessages((current) => [...current.map((message, messageIndex) => messageIndex === index ? { ...message, pendingAction: undefined } : message), { role: "assistant", content: result.reply || "Acción completada." }]);
        await queryClient.invalidateQueries();
        toast("Acción ejecutada.", "success");
      } else {
        setMessages((current) => current.map((message, messageIndex) => messageIndex === index ? { ...message, pendingAction: undefined, actionCancelled: true } : message));
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo procesar la propuesta.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page" style={{ maxWidth: 980, display: "flex", flexDirection: "column", minHeight: "calc(100dvh - 80px)" }}>
      <PageHeader
        eyebrow="Asistente"
        title="Pregunta a SIS"
        description="Consulta el contexto privado y propón cambios. Nada se escribe sin tu confirmación."
        actions={<button type="button" className={styles.newButton} onClick={() => { setMessages([]); setError(""); setDraft(""); textareaRef.current?.focus(); }} disabled={busy}><Plus size={15} /> Nueva conversación</button>}
      />

      <div className={styles.thread}>
        {messages.length === 0 ? (
          <div className={styles.welcome}>
            <span className={styles.welcomeMark}><Sparkles size={22} /></span>
            <h2 className={styles.welcomeTitle}>¿Qué necesitas resolver?</h2>
            <p className={styles.welcomeText}>Puedo resumir tu red, tareas y documentos, y proponer cambios que tú confirmas.</p>
            <div className={styles.suggestions}>
              {suggestions.map((suggestion) => (
                <button key={suggestion} type="button" className={styles.suggestion} onClick={() => void sendMessage(suggestion)} disabled={busy}>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.messages}>
            {messages.map((message, index) => (
              <article key={`${index}-${message.role}`} className={`${styles.message} ${message.role === "assistant" ? styles.assistant : styles.user}`}>
                <span className={styles.avatar}>{message.role === "assistant" ? <Bot size={15} /> : <UserRound size={14} />}</span>
                <div className={styles.bubble}>
                  {message.role === "assistant" ? (
                    <div className={styles.markdown}><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>
                  ) : <p>{message.content}</p>}
                  {message.pendingAction ? (
                    <div className={`${styles.actionCard} ${message.pendingAction.operation === "delete" ? styles.actionDanger : ""}`}>
                      <div className={styles.actionHead}>
                        <strong>{message.pendingAction.label}</strong>
                        <span>{message.pendingAction.operation === "delete" ? "Borrado" : "Cambio pendiente"}</span>
                      </div>
                      {message.pendingAction.warning ? <p className={styles.actionWarning}>{message.pendingAction.warning}</p> : null}
                      {(message.pendingAction.values || message.pendingAction.current_values) ? (
                        <details className={styles.actionDetails}>
                          <summary>Revisar cambios</summary>
                          <dl>
                            {Object.entries(message.pendingAction.current_values ?? {}).map(([field, value]) => (
                              <div key={`current-${field}`}><dt>{field} · actual</dt><dd>{typeof value === "string" ? value : JSON.stringify(value)}</dd></div>
                            ))}
                            {Object.entries(message.pendingAction.values ?? {}).map(([field, value]) => (
                              <div key={`proposed-${field}`}><dt>{field} · propuesto</dt><dd>{typeof value === "string" ? value : JSON.stringify(value)}</dd></div>
                            ))}
                          </dl>
                        </details>
                      ) : null}
                      <div className={styles.actionButtons}>
                        <button type="button" className={styles.confirmButton} disabled={busy} onClick={() => void resolveAction(index, message.pendingAction!, "execute")}>
                          <Check size={14} /> {message.pendingAction.operation === "delete" ? "Confirmar borrado" : "Confirmar y ejecutar"}
                        </button>
                        <button type="button" className={styles.cancelButton} disabled={busy} onClick={() => void resolveAction(index, message.pendingAction!, "cancel")}>
                          <X size={14} /> Cancelar
                        </button>
                      </div>
                      <span className={styles.expiry}>Propuesta temporal · vence en 10 min</span>
                    </div>
                  ) : null}
                  {message.actionCancelled ? <span className={styles.cancelled}>Acción cancelada.</span> : null}
                  {message.actionUnavailable ? <span className={styles.cancelled}>La propuesta ya no está disponible. Pide una nueva.</span> : null}
                </div>
              </article>
            ))}
            {busy ? (
              <article className={`${styles.message} ${styles.assistant}`}>
                <span className={styles.avatar}><Bot size={15} /></span>
                <div className={styles.bubble}><div className={styles.thinking}><i /><i /><i /><span>Consultando el contexto de SIS…</span></div></div>
              </article>
            ) : null}
          </div>
        )}
        {error ? <div className={styles.error} role="alert">{error}</div> : null}
        <div ref={endRef} />
      </div>

      <form className={styles.composer} onSubmit={(event) => { event.preventDefault(); void sendMessage(draft); }}>
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(draft); }
          }}
          placeholder="Pregunta, crea o actualiza algo en SIS…"
          aria-label="Mensaje para el asistente"
          rows={1}
          maxLength={5000}
          disabled={busy}
        />
        <button type="submit" className={styles.send} aria-label="Enviar mensaje" disabled={busy || !draft.trim()}>
          {busy ? <span className={styles.spinner} /> : <ArrowUp size={18} />}
        </button>
        <div className={styles.privacy}><LockKeyhole size={12} /><span>Los cambios requieren confirmación · contexto privado.</span><span>{draft.length}/5000</span></div>
      </form>
    </div>
  );
}
