"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { money, qty as formatQty, toISODate } from "@/lib/format";
import { items, suppliers } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { Plus, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";

type EntryLine = {
  key: number;
  itemId: string;
  qty: string;
  cost: string;
  discount: string;
};

function makeLine(key: number): EntryLine {
  const first = items[0];
  return {
    key,
    itemId: first.id,
    qty: "1",
    cost: String(Math.round(first.costPrice / 100)),
    discount: "",
  };
}

export function PurchaseEntryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const nextKey = useRef(1);
  const [supplierId, setSupplierId] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [date, setDate] = useState(toISODate(new Date()));
  const [paidInput, setPaidInput] = useState("");
  const [lines, setLines] = useState<EntryLine[]>([makeLine(0)]);
  const [submitted, setSubmitted] = useState(false);

  const rows = useMemo(
    () =>
      lines.map((line) => {
        const item = items.find((entry) => entry.id === line.itemId) ?? items[0];
        const lineQty = Math.max(0, Number(line.qty) || 0);
        const lineCost = Math.max(0, Number(line.cost) || 0);
        const gross = Math.round(lineQty * lineCost * 100);
        const discountRaw = Math.max(0, Math.round((Number(line.discount) || 0) * 100));
        const discount = Math.min(discountRaw, gross);
        return { line, item, lineQty, lineCost, gross, discountRaw, discount, amount: gross - discount };
      }),
    [lines],
  );

  const validRows = rows.filter((row) => row.lineQty > 0 && row.lineCost > 0);
  const subtotal = validRows.reduce((total, row) => total + row.gross, 0);
  const discountTotal = validRows.reduce((total, row) => total + row.discount, 0);
  const total = subtotal - discountTotal;
  const paid = Math.max(0, Math.round((Number(paidInput) || 0) * 100));
  const payable = Math.max(total - paid, 0);

  function getErrors() {
    const errors: Record<string, string> = {};
    if (!supplierId) errors.supplier = "Choose a supplier.";
    if (!invoiceNo.trim()) errors.invoice = "Enter the supplier invoice number.";
    if (!date) errors.date = "Choose the invoice date.";
    if (validRows.length === 0) errors.lines = "Add at least one line with a quantity and cost.";
    else if (validRows.some((row) => row.discountRaw > row.gross)) {
      errors.lines = "A line discount cannot be more than its amount.";
    }
    if (paid > total) errors.paid = "Paid amount cannot be more than the invoice total.";
    return errors;
  }

  const errors = getErrors();

  function updateLine(key: number, patch: Partial<EntryLine>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  function addLine() {
    const key = nextKey.current;
    nextKey.current += 1;
    setLines((current) => [...current, makeLine(key)]);
  }

  function removeLine(key: number) {
    setLines((current) => current.filter((line) => line.key !== key));
  }

  function reset() {
    setSupplierId("");
    setInvoiceNo("");
    setDate(toISODate(new Date()));
    setPaidInput("");
    setLines([makeLine(nextKey.current)]);
    nextKey.current += 1;
    setSubmitted(false);
  }

  function save() {
    setSubmitted(true);
    const found = getErrors();
    if (Object.keys(found).length > 0) {
      toast(Object.values(found)[0], "error");
      return;
    }
    const status = paid >= total ? "paid" : paid > 0 ? "part paid" : "unpaid";
    toast(`Purchase ${invoiceNo.trim()} saved — ${money(total)}, ${status}. Stock updated (demo).`);
    close();
  }

  function close() {
    reset();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Purchase entry"
      description="Record a supplier invoice. Stock is added to inventory when you save."
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Save purchase
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Supplier">
            <select
              className={cn("select", submitted && errors.supplier && "border-danger")}
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value)}
            >
              <option value="">Select supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
            {submitted && errors.supplier && <p className="mt-1 text-[11.5px] text-danger">{errors.supplier}</p>}
          </Field>
          <Field label="Supplier invoice no.">
            <input
              className={cn("input", submitted && errors.invoice && "border-danger")}
              placeholder="e.g. AK-8850"
              value={invoiceNo}
              onChange={(event) => setInvoiceNo(event.target.value)}
            />
            {submitted && errors.invoice && <p className="mt-1 text-[11.5px] text-danger">{errors.invoice}</p>}
          </Field>
          <Field label="Date">
            <input
              className={cn("input", submitted && errors.date && "border-danger")}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            {submitted && errors.date && <p className="mt-1 text-[11.5px] text-danger">{errors.date}</p>}
          </Field>
        </div>

        <div>
          <div className="overflow-hidden rounded-lg border border-line">
            <div className="overflow-x-auto">
              <div className="min-w-[620px]">
                <div className="grid grid-cols-[1fr_66px_88px_88px_94px_32px] gap-2 border-b border-line bg-paper/70 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                  <span>Item</span>
                  <span className="text-center">Qty</span>
                  <span className="text-right">Cost</span>
                  <span className="text-right">Discount</span>
                  <span className="text-right">Amount</span>
                  <span />
                </div>
                {rows.length === 0 ? (
                  <p className="px-3 py-5 text-center text-[12.5px] text-muted">No lines yet — add an item below.</p>
                ) : (
                  rows.map((row) => (
                    <div
                      key={row.line.key}
                      className="grid grid-cols-[1fr_66px_88px_88px_94px_32px] items-center gap-2 border-b border-line/70 px-3 py-2 last:border-b-0"
                    >
                      <select
                        className="select h-8 text-[12px]"
                        aria-label="Line item"
                        value={row.line.itemId}
                        onChange={(event) => {
                          const item = items.find((entry) => entry.id === event.target.value)!;
                          updateLine(row.line.key, {
                            itemId: item.id,
                            cost: String(Math.round(item.costPrice / 100)),
                          });
                        }}
                      >
                        {items.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                      <input
                        className="input num h-8 text-center text-[12px]"
                        aria-label={`${row.item.name} quantity`}
                        inputMode="decimal"
                        value={row.line.qty}
                        onChange={(event) =>
                          updateLine(row.line.key, { qty: event.target.value.replace(/[^0-9.]/g, "") })
                        }
                      />
                      <input
                        className="input num h-8 text-right text-[12px]"
                        aria-label={`${row.item.name} cost`}
                        inputMode="decimal"
                        value={row.line.cost}
                        onChange={(event) =>
                          updateLine(row.line.key, { cost: event.target.value.replace(/[^0-9.]/g, "") })
                        }
                      />
                      <input
                        className="input num h-8 text-right text-[12px]"
                        aria-label={`${row.item.name} discount`}
                        inputMode="decimal"
                        placeholder="0"
                        value={row.line.discount}
                        onChange={(event) =>
                          updateLine(row.line.key, { discount: event.target.value.replace(/[^0-9.]/g, "") })
                        }
                      />
                      <span className="num text-right text-[12px]">{money(row.amount)}</span>
                      <button
                        type="button"
                        onClick={() => removeLine(row.line.key)}
                        className="grid h-7 w-7 place-items-center rounded text-muted transition hover:bg-danger/5 hover:text-danger"
                        aria-label={`Remove ${row.item.name}`}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          {submitted && errors.lines && <p className="mt-1 text-[11.5px] text-danger">{errors.lines}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="subtle" size="sm" onClick={addLine}>
            <Plus size={14} /> Add line
          </Button>
          <span className="text-[12px] text-muted">
            {validRows.length} valid line{validRows.length === 1 ? "" : "s"} ·{" "}
            {formatQty(validRows.reduce((count, row) => count + row.lineQty, 0))} units
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_270px]">
          <div className="rounded-lg border border-line bg-paper/50 p-3.5">
            <Field label="Paid now (PKR)" hint="Leave empty to add the full invoice to supplier payables.">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-muted">
                  Rs
                </span>
                <input
                  className={cn(
                    "input num pl-9 text-right text-[15px] font-semibold",
                    submitted && errors.paid && "border-danger",
                  )}
                  inputMode="decimal"
                  placeholder="0"
                  value={paidInput}
                  onChange={(event) => setPaidInput(event.target.value.replace(/[^0-9.]/g, ""))}
                />
              </div>
            </Field>
            {submitted && errors.paid && <p className="mt-1 text-[11.5px] text-danger">{errors.paid}</p>}
            <p className="mt-2 text-[11.5px] text-muted">
              {total > 0 && paid >= total
                ? "This invoice will be marked paid."
                : paid > 0
                  ? `Part payment — ${money(payable)} stays payable.`
                  : "Nothing paid yet — the full total stays payable."}
            </p>
          </div>

          <div className="space-y-1.5 rounded-lg bg-paper/70 p-3.5 text-[13px]">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="num">{money(subtotal)}</span>
            </div>
            {discountTotal > 0 && (
              <div className="flex justify-between text-warn">
                <span>Discount</span>
                <span className="num">− {money(discountTotal)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-2 text-[15px] font-semibold">
              <span>Total</span>
              <span className="num">{money(total)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Paid</span>
              <span className="num">{money(paid)}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span>Payable</span>
              <span className={cn("num", payable > 0 ? "text-warn" : "text-good")}>{money(payable)}</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
