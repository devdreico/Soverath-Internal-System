"use client";

import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, Trash2, Wallet } from "lucide-react";
import { PageHeader, Dialog, Field, Input, Select, Textarea, Skeleton, buttonClass, useToast, IconButton, QueryFailureNotice } from "@/components/ui";
import { qk, useAccountBalances, useAccounts, useEntities, useInvalidate, useOperations, useSupabaseReady } from "@/lib/queries";
import { formatCOP, formatDate, localDateKey, parseAmount, titleCase } from "@/lib/format";
import s from "@/components/ui/surfaces.module.css";
import styles from "./movimientos.module.css";

export default function MovimientosPage() {
  const operations = useOperations();
  const accounts = useAccounts();
  const balances = useAccountBalances();
  const entities = useEntities();
  const { client } = useSupabaseReady();
  const invalidate = useInvalidate();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [accountDialog, setAccountDialog] = useState(false);
  const [typeFilter, setTypeFilter] = useState("");
  const [accountFilter, setAccountFilter] = useState("");
  const [busy, setBusy] = useState(false);

  const accountName = (id?: string | null) => {
    if (!id) return "Sin cuenta";
    if (accounts.isError && accounts.data === undefined) return "Cuenta no disponible";
    return (accounts.data ?? []).find((account) => account.id === id)?.name ?? "Cuenta no disponible";
  };
  const entityName = (id?: string | null) => {
    if (!id) return "Sin entidad";
    if (entities.isError && entities.data === undefined) return "Entidad no disponible";
    return (entities.data ?? []).find((entity) => entity.id === id)?.name ?? "Entidad no disponible";
  };
  const balanceMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const balance of balances.data ?? []) {
      if (Number.isFinite(Number(balance.balance_cop))) map.set(balance.id, Number(balance.balance_cop));
    }
    return map;
  }, [balances.data]);

  const visible = (operations.data ?? []).filter((operation) => {
    if (typeFilter && operation.event_type !== typeFilter) return false;
    if (accountFilter && operation.account_id !== accountFilter && operation.counter_account_id !== accountFilter) return false;
    return true;
  });

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let transfers = 0;
    for (const operation of visible) {
      const amount = Number(operation.amount_cop ?? 0);
      if (operation.event_type === "transfer") transfers += amount;
      else if (operation.account_effect === "increase") income += amount;
      else if (operation.account_effect === "decrease") expense += amount;
    }
    return { income, expense, transfers, net: income - expense };
  }, [visible]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof visible>();
    for (const operation of visible) {
      const key = operation.occurred_on?.slice(0, 10) ?? "Sin fecha";
      const list = map.get(key) ?? [];
      list.push(operation);
      map.set(key, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [visible]);

  const totalBalance = (accounts.data ?? []).reduce((total, account) => total + (balanceMap.get(account.id) ?? Number(account.opening_balance_cop ?? 0)), 0);

  async function createOperation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    const eventType = String(form.get("event_type") ?? "expense");
    const amount = parseAmount(form.get("amount"));
    const transfer = eventType === "transfer";
    setBusy(true);
    const { error } = await client.from("operation_events").insert({
      event_type: eventType,
      title: String(form.get("title") ?? "").trim(),
      occurred_on: String(form.get("occurred_on") ?? localDateKey()),
      amount_cop: amount,
      entity_id: form.get("entity_id") || null,
      account_id: form.get("account_id") || null,
      counter_account_id: transfer ? form.get("counter_account_id") || null : null,
      account_effect: transfer ? "none" : String(form.get("account_effect") ?? "decrease"),
      notes: String(form.get("notes") ?? "").trim(),
      details: {
        counterparty: String(form.get("counterparty") ?? "").trim(),
        reference: String(form.get("reference") ?? "").trim(),
      },
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.operations, qk.accountBalances]);
    toast("Movimiento registrado.", "success");
    setCreating(false);
  }

  async function createAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await client.from("internal_accounts").insert({
      name: String(form.get("name") ?? "").trim(),
      account_type: String(form.get("account_type") ?? "bank"),
      entity_id: form.get("entity_id") || null,
      opening_balance_cop: parseAmount(form.get("opening_balance_cop")) ?? 0,
      purpose: String(form.get("purpose") ?? "").trim(),
    });
    setBusy(false);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.accounts, qk.accountBalances]);
    toast("Cuenta creada.", "success");
    setAccountDialog(false);
  }

  async function removeOperation(id: string) {
    if (!client || !window.confirm("¿Eliminar este movimiento? El saldo derivado se recalculará.")) return;
    const { error } = await client.from("operation_events").delete().eq("id", id);
    if (error) { toast(error.message, "error"); return; }
    invalidate([qk.operations, qk.accountBalances]);
    toast("Movimiento eliminado.", "success");
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Operación"
        title="Movimientos"
        description="Ingresos, egresos y transferencias en COP con saldos derivados."
        actions={
          <div className={s.row}>
            <button type="button" className={styles.secondary} onClick={() => setAccountDialog(true)}><Wallet size={16} /> Cuenta</button>
            <button type="button" className={buttonClass("dark")} onClick={() => setCreating(true)}><Plus size={16} /> Movimiento</button>
          </div>
        }
      />

      <QueryFailureNotice sources={[
        { label: "Movimientos", query: operations },
        { label: "Cuentas", query: accounts },
        { label: "Saldos", query: balances },
        { label: "Entidades", query: entities },
      ]} />

      <Dialog open={creating} onOpenChange={setCreating} title="Nuevo movimiento" description="Registra un evento operativo. Las transferencias mueven saldo entre cuentas.">
        <form onSubmit={createOperation} style={{ display: "grid", gap: 13 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Tipo">
              <Select name="event_type" defaultValue="expense">
                <option value="sale">Venta</option>
                <option value="purchase">Compra</option>
                <option value="expense">Gasto</option>
                <option value="collection">Cobro</option>
                <option value="payment">Pago</option>
                <option value="transfer">Transferencia</option>
                <option value="adjustment">Ajuste</option>
              </Select>
            </Field>
            <Field label="Efecto">
              <Select name="account_effect" defaultValue="decrease">
                <option value="increase">Ingreso</option>
                <option value="decrease">Egreso</option>
                <option value="none">Sin efecto</option>
              </Select>
            </Field>
          </div>
          <Field label="Título"><Input name="title" required maxLength={200} placeholder="Ej. Pago proveedor" /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Monto COP"><Input name="amount" inputMode="decimal" required placeholder="0" /></Field>
            <Field label="Fecha"><Input name="occurred_on" type="date" defaultValue={localDateKey()} required /></Field>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Cuenta">
              <Select name="account_id" defaultValue="">
                <option value="">Sin cuenta</option>
                {(accounts.data ?? []).map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </Select>
            </Field>
            <Field label="Contracuenta" hint="Solo transferencias.">
              <Select name="counter_account_id" defaultValue="">
                <option value="">—</option>
                {(accounts.data ?? []).map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </Select>
            </Field>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Entidad">
              <Select name="entity_id" defaultValue="">
                <option value="">Sin entidad</option>
                {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </Select>
            </Field>
            <Field label="Contraparte"><Input name="counterparty" maxLength={160} placeholder="Cliente o proveedor" /></Field>
          </div>
          <Field label="Notas"><Textarea name="notes" rows={2} /></Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setCreating(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Guardando…" : "Registrar"}</button>
          </div>
        </form>
      </Dialog>

      <Dialog open={accountDialog} onOpenChange={setAccountDialog} title="Nueva cuenta" description="Efectivo, banco, billetera o cuentas por cobrar/pagar.">
        <form onSubmit={createAccount} style={{ display: "grid", gap: 13 }}>
          <Field label="Nombre"><Input name="name" required maxLength={160} autoFocus placeholder="Ej. Bancolombia" /></Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Field label="Tipo">
              <Select name="account_type" defaultValue="bank">
                <option value="cash">Efectivo</option>
                <option value="bank">Banco</option>
                <option value="digital_wallet">Billetera digital</option>
                <option value="receivable">Por cobrar</option>
                <option value="payable">Por pagar</option>
                <option value="other">Otra</option>
              </Select>
            </Field>
            <Field label="Saldo inicial COP"><Input name="opening_balance_cop" inputMode="decimal" placeholder="0" /></Field>
          </div>
          <Field label="Entidad">
            <Select name="entity_id" defaultValue="">
              <option value="">Sin entidad</option>
              {(entities.data ?? []).map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
            </Select>
          </Field>
          <Field label="Propósito"><Input name="purpose" maxLength={200} placeholder="Para qué se usa" /></Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className={styles.secondary} onClick={() => setAccountDialog(false)}>Cancelar</button>
            <button type="submit" className={styles.primary} disabled={busy}>{busy ? "Creando…" : "Crear cuenta"}</button>
          </div>
        </form>
      </Dialog>

      <div className={s.stack}>
        <div className={s.stats}>
          <div className={s.stat}><span className={s.statLabel}>Ingresos</span><span className={`${s.statValue} ${s.positive}`}>{operations.isLoading ? "…" : operations.isError && operations.data === undefined ? "—" : formatCOP(totals.income)}</span></div>
          <div className={s.stat}><span className={s.statLabel}>Egresos</span><span className={`${s.statValue} ${s.negative}`}>{operations.isLoading ? "…" : operations.isError && operations.data === undefined ? "—" : formatCOP(totals.expense)}</span></div>
          <div className={s.stat}><span className={s.statLabel}>Neto</span><span className={s.statValue}>{operations.isLoading ? "…" : operations.isError && operations.data === undefined ? "—" : formatCOP(totals.net)}</span></div>
          <div className={s.stat}><span className={s.statLabel}>Saldo en cuentas</span><span className={s.statValue}>{accounts.isLoading || balances.isLoading ? "…" : accounts.isError && accounts.data === undefined || balances.isError && balances.data === undefined ? "—" : formatCOP(totalBalance)}</span><span className={s.statHint}>{accounts.isLoading || balances.isLoading ? "Cargando saldos…" : accounts.isError && accounts.data === undefined ? "Cuentas no disponibles" : balances.isError && balances.data === undefined ? "Saldos no disponibles" : totals.transfers ? `${formatCOP(totals.transfers)} en transferencias` : `${accounts.data?.length ?? 0} cuentas`}</span></div>
        </div>

        {(accounts.data ?? []).length ? (
          <div className={styles.accounts}>
            {accounts.data?.map((account) => (
              <div key={account.id} className={styles.account}>
                <span className={s.eyebrow}>{titleCase(account.account_type)}</span>
                <strong className={styles.accountName}>{account.name}</strong>
                <span className={styles.accountBalance}>{balances.isLoading ? "…" : balances.isError && balances.data === undefined ? "—" : formatCOP(balanceMap.get(account.id) ?? Number(account.opening_balance_cop ?? 0))}</span>
                <span className={s.tiny}>{entityName(account.entity_id)}{account.is_active ? "" : " · inactiva"}</span>
              </div>
            ))}
          </div>
        ) : null}

        <div className={s.toolbar}>
          <Select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} style={{ maxWidth: 200, minHeight: 44 }} aria-label="Filtrar por tipo">
            <option value="">Todos los tipos</option>
            {["sale", "purchase", "expense", "collection", "payment", "transfer", "adjustment"].map((type) => <option key={type} value={type}>{titleCase(type)}</option>)}
          </Select>
          <Select value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)} style={{ maxWidth: 230, minHeight: 44 }} aria-label="Filtrar por cuenta">
            <option value="">Todas las cuentas</option>
            {(accounts.data ?? []).map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </Select>
          <span className={s.tiny}>{operations.isLoading ? "Cargando movimientos…" : operations.isError && operations.data === undefined ? "Movimientos no disponibles" : `${visible.length} movimientos`}</span>
        </div>

        {operations.isLoading ? (
          <div className={`${s.panel} ${s.panelTight}`}>{[0, 1, 2, 3].map((index) => <div key={index} className={s.listRow}><Skeleton height={32} /></div>)}</div>
        ) : operations.isError && operations.data === undefined ? null : visible.length ? (
          <>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th>Fecha</th><th>Tipo</th><th>Título</th><th>Cuenta</th><th>Entidad</th><th style={{ textAlign: "right" }}>Monto</th><th /></tr></thead>
                <tbody>
                  {visible.map((operation) => (
                    <tr key={operation.id}>
                      <td className={s.tiny}>{formatDate(operation.occurred_on)}</td>
                      <td><span className={styles.typePill}>{titleCase(operation.event_type)}</span></td>
                      <td><span className={styles.titleCell}>{operation.title}</span>{operation.notes ? <span className={s.tiny}>{operation.notes}</span> : null}</td>
                      <td className={s.tiny}>{accountName(operation.account_id)}</td>
                      <td className={s.tiny}>{entityName(operation.entity_id)}</td>
                      <td className={`${s.amount} ${operation.account_effect === "increase" ? s.positive : operation.account_effect === "decrease" ? s.negative : ""}`} style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        {operation.account_effect === "increase" ? <ArrowDownLeft size={13} /> : operation.account_effect === "decrease" ? <ArrowUpRight size={13} /> : null} {formatCOP(operation.amount_cop)}
                      </td>
                      <td style={{ textAlign: "right" }}><IconButton label="Eliminar movimiento" danger onClick={() => void removeOperation(operation.id)}><Trash2 size={15} /></IconButton></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.mobileList}>
              {grouped.map(([date, items]) => (
                <div key={date} className={styles.dayGroup}>
                  <span className={styles.dayLabel}>{formatDate(date)}</span>
                  {items.map((operation) => (
                    <div key={operation.id} className={styles.dayRow}>
                      <span className={`${styles.dayIcon} ${operation.account_effect === "increase" ? styles.income : operation.account_effect === "decrease" ? styles.expense : ""}`}>
                        {operation.account_effect === "increase" ? <ArrowDownLeft size={16} /> : operation.account_effect === "decrease" ? <ArrowUpRight size={16} /> : <Wallet size={16} />}
                      </span>
                      <div className={styles.dayMain}>
                        <span className={styles.dayTitle}>{operation.title}</span>
                        <span className={s.tiny}>{titleCase(operation.event_type)} · {accountName(operation.account_id)}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span className={`${s.amount} ${operation.account_effect === "increase" ? s.positive : operation.account_effect === "decrease" ? s.negative : ""}`}>{formatCOP(operation.amount_cop)}</span>
                        <button type="button" onClick={() => void removeOperation(operation.id)} aria-label="Eliminar movimiento" style={{ display: "block", marginLeft: "auto", border: 0, background: "transparent", color: "var(--muted)", padding: 4 }}><Trash2 size={13} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className={`${s.panel} ${s.empty}`}>
            <span className={s.iconTile}><Wallet size={19} /></span>
            <span className={s.emptyTitle}>Sin movimientos.</span>
            <span className={s.emptyText}>Registra el primer ingreso o egreso para ver saldos y totales.</span>
          </div>
        )}
      </div>
    </div>
  );
}
