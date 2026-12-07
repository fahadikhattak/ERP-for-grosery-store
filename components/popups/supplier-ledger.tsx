"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/overlay";
import { dateFull, daysBetween, money, toISODate } from "@/lib/format";
import type { Purchase, Supplier } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HandCoins, MessageCircle } from "lucide-react";

type LedgerRow = {
  id: string;
  date: string;
  invoiceNo: string;
  debit: number;
  credit: number;
  balance: number;
};

/**
 * Build a supplier khata from the purchases on file.
 *
 * Each invoice is a debit and the amount already paid on it is a credit, so the
 * final running balance matches the supplier's outstanding balance. If the mock
 * data ever drifts, an opening balance row is derived to keep the ledger honest.
 */
function buildSupplierLedger(purchases: Purchase[], targetBalance: number): LedgerRow[] {
  const rows: Omit<LedgerRow, "balance">[] = purchases
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .map((purchase) => ({
      id: purchase.id,
      date: purchase.date,
      invoiceNo: purchase.invoiceNo,
      debit: purchase.total,
      credit: purchase.paid,
    }));

  const movement = rows.reduce((total, row) => total + row.debit - row.credit, 0);
  const opening = targetBalance - movement;

  if (opening !== 0) {
    rows.unshift({
      id: "opening",
      date: rows[0]?.date ?? toISODate(new Date()),
      invoiceNo: "Opening",
      debit: Math.max(opening, 0),
      credit: Math.max(-opening, 0),
    });
  }

  let running = 0;
  return rows.map((row) => {
    running += row.debit - row.credit;
    return { ...row, balance: running };
  });
}

function dueDateFrom(purchases: Purchase[], fallback?: string): string {
  const oldestOpen = purchases
    .filter((purchase) => purchase.total > purchase.paid)
    .map((purchase) => purchase.date)
    .sort()[0];
  const base = oldestOpen ?? fallback ?? toISODate(new Date());
  const date = new Date(`${base.slice(0, 10)}T12:00:00`);
  date.setDate(date.getDate() + 30);
  return toISODate(date);
}

export function SupplierLedgerSheet({
  supplier,
  purchases,
  open,
  onClose,
  onPayment,
  onRemind,
}: {
  supplier: Supplier | null;
  purchases: Purchase[];
  open: boolean;
  onClose: () => void;
  onPayment?: () => void;
  onRemind?: () => void;
}) {
  if (!supplier) return null;

  const rows = buildSupplierLedger(purchases, supplier.balance);
  const totalDebit = rows.reduce((total, row) => total + row.debit, 0);
  const totalCredit = rows.reduce((total, row) => total + row.credit, 0);
  const paidToDate = purchases.reduce((total, purchase) => total + purchase.paid, 0);

  const oldestOpen = purchases
    .filter((purchase) => purchase.total > purchase.paid)
    .map((purchase) => purchase.date)
    .sort()[0];
  const oldestDays = oldestOpen ? daysBetween(oldestOpen) : 0;
  const dueDate = dueDateFrom(purchases, supplier.lastPaymentAt);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={supplier.name}
      description={`${supplier.phone} · ${supplier.category} · 30-day credit terms`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {supplier.balance > 0 && (
            <Button variant="secondary" onClick={onRemind}>
              <MessageCircle size={15} /> Remind
            </Button>
          )}
          <Button variant="primary" disabled={supplier.balance <= 0} onClick={onPayment}>
            <HandCoins size={15} /> {supplier.balance > 0 ? "Pay supplier" : "Settled"}
          </Button>
        </>
      }
    >
      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-line p-3.5">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Outstanding</p>
            <p className={cn("num mt-1 text-[20px] font-semibold", supplier.balance > 0 ? "text-danger" : "text-good")}>
              {money(supplier.balance)}
            </p>
            <p className="mt-1 text-[11.5px] text-muted">
              {supplier.balance > 0 ? "To be paid" : "Account clear"}
            </p>
          </div>
          <div className="rounded-lg border border-line p-3.5">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Paid to date</p>
            <p className="num mt-1 text-[20px] font-semibold">{money(paidToDate)}</p>
            <p className="mt-1 text-[11.5px] text-muted">{purchases.length} invoices on file</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-paper/60 px-3.5 py-2.5 text-[12px]">
          <span className="text-muted">
            Oldest open invoice{" "}
            <span className="font-medium text-ink">
              {oldestOpen ? `${dateFull(oldestOpen)} (${oldestDays} days)` : "None"}
            </span>
          </span>
          <Badge tone={supplier.balance > 0 ? (oldestDays > 30 ? "danger" : "warn") : "success"}>
            {supplier.balance > 0 ? `Due ${dateFull(dueDate)}` : "No due"}
          </Badge>
        </div>

        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-3.5 py-8 text-center text-[12.5px] text-muted">
            No purchases recorded for this supplier yet.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-line">
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Invoice</th>
                    <th className="text-right">Debit</th>
                    <th className="text-right">Credit</th>
                    <th className="text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap text-[12px] text-muted">{dateFull(row.date)}</td>
                      <td className="whitespace-nowrap text-[12.5px] font-medium">{row.invoiceNo}</td>
                      <td className="num whitespace-nowrap text-right text-[12.5px]">
                        {row.debit ? money(row.debit) : "—"}
                      </td>
                      <td className="num whitespace-nowrap text-right text-[12.5px] text-good">
                        {row.credit ? money(row.credit) : "—"}
                      </td>
                      <td className="num whitespace-nowrap text-right text-[12.5px] font-medium">
                        {money(row.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line bg-paper/60">
                    <td colSpan={2} className="px-3 py-2.5 text-[12px] font-semibold text-muted">
                      Totals
                    </td>
                    <td className="num px-3 py-2.5 text-right text-[12.5px] font-semibold">{money(totalDebit)}</td>
                    <td className="num px-3 py-2.5 text-right text-[12.5px] font-semibold text-good">
                      {money(totalCredit)}
                    </td>
                    <td className="num px-3 py-2.5 text-right text-[13px] font-semibold">{money(supplier.balance)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        <p className="rounded-lg bg-brand-50/70 px-3 py-2 text-[12px] text-brand-600">
          Debit is the purchase invoice; credit is what the shop has paid against it. The running balance ends at
          the supplier&apos;s outstanding amount.
        </p>
      </div>
    </Sheet>
  );
}
