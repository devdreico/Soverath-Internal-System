"use client";

import { createContext, useCallback, useContext, useId, useMemo, useState } from "react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AlertTriangle, Check, RefreshCw, X } from "lucide-react";
import { errorMessage } from "@/lib/queries";
import styles from "./ui.module.css";

export function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

type ButtonVariant = "dark" | "outline" | "light" | "danger" | "ghost";

export function buttonClass(variant: ButtonVariant = "dark", size?: "sm") {
  return cx(styles.button, styles[variant], size === "sm" && styles.sm);
}

export function Button({
  variant = "dark",
  size,
  full,
  loading,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm";
  full?: boolean;
  loading?: boolean;
}) {
  return (
    <button className={cx(buttonClass(variant, size), full && styles.full, className)} disabled={props.disabled || loading} {...props}>
      {loading ? <span className={styles.spinner} aria-hidden /> : null}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  danger,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button className={cx(styles.iconButton, danger && styles.iconButtonDanger, className)} aria-label={label} title={label} {...props}>
      {children}
    </button>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "dark" | "success" | "danger" | "warn" | "outline"; children: ReactNode }) {
  return <span className={cx(styles.badge, tone === "dark" && styles.badgeDark, tone === "success" && styles.badgeSuccess, tone === "danger" && styles.badgeDanger, tone === "warn" && styles.badgeWarn)}>{children}</span>;
}

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx(styles.field, className)}>
      <span className={styles.label}>{label}</span>
      {children}
      {hint && !error ? <span className={styles.hint}>{hint}</span> : null}
      {error ? <span className={styles.errorText}>{error}</span> : null}
    </label>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(styles.input, className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(styles.select, className)} {...props}>{children}</select>;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(styles.textarea, className)} {...props} />;
}

export function PageHeader({ eyebrow, title, description, actions, meta }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode; meta?: ReactNode }) {
  return (
    <header className={styles.pageHeader}>
      <div className={styles.pageHeaderCopy}>
        {eyebrow ? <span className={styles.eyebrow}>{eyebrow}</span> : null}
        <h1 className={styles.pageTitle}>{title}</h1>
        {description ? <p className={styles.pageDescription}>{description}</p> : null}
      </div>
      {(actions || meta) ? <div className={styles.headerActions}>{meta}{actions}</div> : null}
    </header>
  );
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className={styles.sectionHeader}>
      <div>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {subtitle ? <p className={styles.sectionSubtitle}>{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      {icon ? <span className={styles.emptyIcon}>{icon}</span> : null}
      <h3 className={styles.emptyTitle}>{title}</h3>
      {text ? <p className={styles.emptyText}>{text}</p> : null}
      {action}
    </div>
  );
}

export function Skeleton({ height = 16, width = "100%", style }: { height?: number | string; width?: number | string; style?: React.CSSProperties }) {
  return <span className={styles.skeleton} style={{ display: "block", height, width, ...style }} aria-hidden />;
}

type QueryFailureSource = {
  label: string;
  query: {
    isError: boolean;
    isFetching: boolean;
    error: unknown;
    refetch: () => Promise<unknown>;
  };
};

export function QueryFailureNotice({ sources }: { sources: QueryFailureSource[] }) {
  const failed = sources.filter(({ query }) => query.isError);
  if (!failed.length) return null;
  const retrying = failed.some(({ query }) => query.isFetching);

  return (
    <div className={styles.queryError} role="alert">
      <div className={styles.queryErrorCopy}>
        <AlertTriangle size={17} aria-hidden />
        <div>
          <strong>No se pudieron consultar algunos datos.</strong>
          {failed.map((source) => (
            <p key={source.label}>{source.label}: {errorMessage(source.query.error)}</p>
          ))}
        </div>
      </div>
      <Button variant="outline" loading={retrying} onClick={() => void Promise.all(failed.map((source) => source.query.refetch()))}>
        {!retrying ? <RefreshCw size={15} /> : null}
        {retrying ? "Reintentando…" : "Reintentar"}
      </Button>
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>
      ))}
    </div>
  );
}

export function Divider() {
  return <div className={styles.divider} role="separator" />;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  wide,
  variant = "dialog",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  variant?: "dialog" | "sheet";
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={styles.overlay} />
        <DialogPrimitive.Content className={cx(variant === "sheet" ? styles.sheet : styles.dialog, wide && variant === "dialog" && styles.dialogWide)}>
          <div className={variant === "sheet" ? styles.sheetHeader : styles.dialogHeader}>
            <div>
              <DialogPrimitive.Title className={styles.dialogTitle}>{title}</DialogPrimitive.Title>
              {description ? <DialogPrimitive.Description className={styles.dialogDescription}>{description}</DialogPrimitive.Description> : null}
            </div>
            <DialogPrimitive.Close asChild>
              <IconButton label="Cerrar"><X size={19} /></IconButton>
            </DialogPrimitive.Close>
          </div>
          <div className={variant === "sheet" ? styles.sheetBody : styles.dialogBody}>{children}</div>
          {footer ? <div className={variant === "sheet" ? styles.sheetFooter : styles.dialogFooter}>{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Menu({ trigger, children, align = "end" }: { trigger: ReactNode; children: ReactNode; align?: "start" | "end" | "center" }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className={styles.menu} align={align} sideOffset={6}>{children}</DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MenuItem({ children, onSelect, danger, disabled }: { children: ReactNode; onSelect?: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <DropdownMenu.Item className={cx(styles.menuItem, danger && styles.menuItemDanger)} onSelect={onSelect} disabled={disabled}>
      {children}
    </DropdownMenu.Item>
  );
}

export function MenuSeparator() {
  return <DropdownMenu.Separator className={styles.menuSeparator} />;
}

type ToastTone = "default" | "success" | "error";
type Toast = { id: string; message: string; tone: ToastTone };
const ToastContext = createContext<{ toast: (message: string, tone?: ToastTone) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = useCallback((id: string) => setItems((current) => current.filter((item) => item.id !== id)), []);
  const toast = useCallback((message: string, tone: ToastTone = "default") => {
    const id = crypto.randomUUID();
    setItems((current) => [...current.slice(-2), { id, message, tone }]);
    window.setTimeout(() => dismiss(id), 4200);
  }, [dismiss]);
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.toastRegion} role="status" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className={cx(styles.toast, item.tone === "error" && styles.toastError, item.tone === "success" && styles.toastSuccess)}>
            {item.tone === "success" ? <Check size={16} aria-hidden /> : null}
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast debe usarse dentro de ToastProvider.");
  return context.toast;
}

export function useFieldId(prefix: string) {
  const id = useId();
  return `${prefix}-${id}`;
}
