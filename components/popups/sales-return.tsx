"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/overlay";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { dateFull, money, qty as formatQty } from "@/lib/format";
import { customerById } from "@/lib/mock";
import type { Sale, SaleLine } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Banknote, HandCoins, Minus, Plus, RotateCcw } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export type RefundMethod = "cash" | "udhaar";

export type ReturnLine = {
  itemId: string;
  name: string;
  qty: number;
  amount: number;
};

export type ReturnResult = {
  sale: Sale;
  method: RefundMethod;
  refund: number;
  lines: ReturnLine[];
};

/** Refund a line at its billed rate, matching the line total exactly on a full return. */
function refundFor(line: SaleLine, selectedQty: number): number {
  if (selectedQty <= 0) return 0;
  if (selectedQty >= line.qty) return line.lineTotal;
  return Math.round(line.unitPrice * selectedQty);
}

export function SalesReturnModal({
  sale,
  open,
  onClose,
  onConfirm,
}: {
  sale: Sale | null;
  open: boolean;
  onClose: () => void;
  onConfirm?: (result: ReturnResult) => void;
}) {
  const { toast } = useToast();
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [method, setMethod] = useState<RefundMethod>("cash");

  const canReduceUdhaar = Boolean(sale?.customerId);
  const customer = sale?.customerId ? customerById.get(sale.customerId) : undefined;

  useEffect(() => {
    if (!open || !sale) return;
    setQuantities(Object.fromEntries(sale.lines.map((_, index) => [String(index), "0"])));
    setMethod(canReduceUdhaar && (sale.payment === "udhaar" || sale.total > sale.paid) ? "udhaar" : "cash");
  }, [open, sale, canReduceUdhaar]);

  const rows = useMemo(() => {
    if (!sale) return [];
    return sale.lines.map((line, index) => {
      const raw = Number(quantities[String(index)] ?? 0);
      const selectedQty = Math.max(0, Math.min(line.qty, Number.isFinite(raw) ? raw : 0));
      return { line, index, selectedQty, amount: refundFor(line, selectedQty) };
    });
  }, [sale, quantities]);

  const selected = rows.filter((row) => row.selectedQty > 0);
  const total = selected.reduce((sum, row) => sum + row.amount, 0);
  const balanceAfter = customer ? Math.max(customer.balance - total, 0) : 0;

  if (!sale) return null;

  const currentSale = sale;

  const refundOptions: { value: RefundMethod; label: string; icon: LucideIcon }[] = canReduceUdhaar
    ? [
        { value: "cash", label: "Cash refund", icon: Banknote },
        { value: "udhaar", label: "Reduce udhaar", icon: HandCoins },
      ]
    : [{ value: "cash", label: "Cash refund", icon: Banknote }];

  function setQuantity(index: number, raw: string) {
    setQuantities((current) => ({ ...current, [String(index)]: raw.replace(/[^0-9.]/g, "") }));
  }

  function clampQuantity(index: number) {
    const line = currentSale.lines[index];
    const raw = Number(quantities[String(index)] ?? 0);
    const next = Math.max(0, Math.min(line.qty, Number.isFinite(raw) ? raw : 0));
    setQuantities((current) => ({ ...current, [String(index)]: String(Math.round(next * 100) / 100) }));
  }

  function step(index: number, direction: 1 | -1) {
    const line = currentSale.lines[index];
    const current = Number(quantities[String(index)] ?? 0) || 0;
    const increment = Number.isInteger(line.qty) ? 1 : 0.5;
    const next = Math.max(0, Math.min(line.qty, current + direction * increment));
    setQuantities((state) => ({ ...state, [String(index)]: String(Math.round(next * 100) / 100) }));
  }

  function selectAll() {
    setQuantities(Object.fromEntries(currentSale.lines.map((line, index) => [String(index), String(line.qty)])));
  }

  function clearAll() {
    setQuantities(Object.fromEntries(currentSale.lines.map((_, index) => [String(index), "0"])));
  }

  function confirm() {
    if (selected.length === 0) {
      toast("Choose at least one item and quantity to return.", "error");
      return;
    }

    const tooMany = currentSale.lines.some((line, index) => {
      const raw = Number(quantities[String(index)] ?? 0);
      return Number.isFinite(raw) && raw > line.qty;
    });

    if (tooMany) {
      toast("Return quantity cannot be more than the billed quantity.", "error");
      return;
    }

    if (method === "udhaar" && !canReduceUdhaar) {
      toast("This walk-in invoice can only be refunded in cash.", "error");
      return;
    }

    const lines: ReturnLine[] = selected.map((row) => ({
      itemId: row.line.itemId,
      name: row.line.name,
      qty: row.selectedQty,
      amount: row.amount,
    }));

    onConfirm?.({ sale: currentSale, method, refund: total, lines });
    toast(
      method === "cash"
        ? `${money(total)} refunded in cash for ${currentSale.invoiceNo}. Stock restored.`
        : `${money(total)} adjusted against ${currentSale.customerName}'s udhaar. Stock restored.`,
    );
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Return / refund"
      description={`${sale.invoiceNo} · ${sale.customerName} · ${dateFull(sale.date)}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={confirm}>
            <RotateCcw size={15} /> Confirm refund
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-paper/60 px-3.5 py-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Billed total</p>
            <p className="num text-[16px] font-semibold">{money(sale.total)}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Paid / balance</p>
            <p className="num text-[13px]">
              {money(sale.paid)} /{" "}
              <span className={sale.total > sale.paid ? "text-danger" : "text-good"}>
                {money(Math.max(sale.total - sale.paid, 0))}
              </span>
            </p>
          </div>
          <Badge tone="outline">{sale.customerId ? "Customer invoice" : "Walk-in"}</Badge>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12px] text-muted">
            {selected.length} of {sale.lines.length} lines selected
          </p>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={selectAll}>
              Return all
            </Button>
            <Button variant="ghost" size="sm" onClick={clearAll}>
              Clear
            </Button>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-line">
          {sale.lines.map((line, index) => {
            const row = rows[index];
            return (
              <div
                key={`${line.itemId}-${index}`}
                className="flex flex-col gap-2.5 border-b border-line px-3.5 py-3 last:border-b-0 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{line.name}</p>
                  <p className="num text-[11.5px] text-muted">
                    Billed {formatQty(line.qty)} × {money(line.unitPrice)} = {money(line.lineTotal)}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="inline-flex items-center overflow-hidden rounded-lg border border-line bg-white">
                    <button
                      type="button"
                      onClick={() => step(index, -1)}
                      className="grid h-10 w-10 place-items-center text-muted transition hover:bg-paper hover:text-ink"
                      aria-label={`Decrease ${line.name} return quantity`}
                    >
                      <Minus size={14} />
                    </button>
                    <input
                      className="num h-10 w-16 border-x border-line bg-white text-center text-[13px] outline-none focus:bg-brand-50/40"
                      inputMode="decimal"
                      value={quantities[String(index)] ?? "0"}
                      onChange={(event) => setQuantity(index, event.target.value)}
                      onBlur={() => clampQuantity(index)}
                      aria-label={`${line.name} return quantity`}
                    />
                    <button
                      type="button"
                      onClick={() => step(index, 1)}
                      className="grid h-10 w-10 place-items-center text-muted transition hover:bg-paper hover:text-ink"
                      aria-label={`Increase ${line.name} return quantity`}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <span
                    className={cn(
                      "num w-20 text-right text-[13px] font-medium",
                      row.selectedQty === 0 && "text-muted",
                    )}
                  >
                    {money(row.amount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <Field label="Refund method">
          <Segmented<RefundMethod> options={refundOptions} value={method} onChange={setMethod} />
        </Field>

        <p className="rounded-lg bg-paper/70 px-3 py-2 text-[12px] text-muted">
          {method === "udhaar" && customer
            ? `Reduces ${customer.name}'s udhaar. Balance after refund: ${money(balanceAfter)}.`
            : canReduceUdhaar
              ? "Cash leaves the counter now. Choose reduce udhaar to settle the customer's balance instead."
              : "Walk-in invoice — refund in cash. Stock is restored either way."}
        </p>

        <div className="flex items-center justify-between rounded-lg bg-brand-50/70 px-3.5 py-3">
          <div>
            <p className="text-[12px] font-medium text-brand-600">Refund total</p>
            <p className="text-[11.5px] text-muted">
              {selected.length} line{selected.length === 1 ? "" : "s"} coming back
            </p>
          </div>
          <span className="num text-[20px] font-semibold text-brand-600">{money(total)}</span>
        </div>
      </div>
    </Modal>
  );
}
