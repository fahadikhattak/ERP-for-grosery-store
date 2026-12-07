"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { dateFull, money, qty as formatQty } from "@/lib/format";
import { suppliers } from "@/lib/mock";
import type { Purchase } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HandCoins } from "lucide-react";
import { linesForPurchase } from "./purchase-lines";

export function PurchaseDetailSheet({
  purchase,
  open,
  onClose,
}: {
  purchase: Purchase | null;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  if (!purchase) return null;

  const supplier = suppliers.find((entry) => entry.id === purchase.supplierId);
  const lines = linesForPurchase(purchase.id);
  const subtotal = lines.reduce((total, line) => total + line.qty * line.cost, 0);
  const balance = Math.max(purchase.total - purchase.paid, 0);
  const difference = subtotal - purchase.total;
  const statusTone =
    purchase.status === "paid" ? "success" : purchase.status === "partial" ? "warn" : "danger";

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Purchase ${purchase.invoiceNo}`}
      description={`${purchase.supplierName} · ${dateFull(purchase.date)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            disabled={balance <= 0}
            onClick={() => {
              toast(`${money(balance)} paid to ${purchase.supplierName} (demo).`);
              onClose();
            }}
          >
            <HandCoins size={15} /> {balance > 0 ? "Pay balance" : "Invoice settled"}
          </Button>
        </>
      }
    >
      <div className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-3 rounded-lg border border-line bg-paper/60 p-3.5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Supplier</p>
            <p className="mt-0.5 truncate text-[14px] font-medium">{purchase.supplierName}</p>
            <p className="num mt-0.5 text-[12px] text-muted">
              {supplier ? `${supplier.phone} · ${supplier.category}` : "Supplier account"}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <Badge tone={statusTone}>{purchase.status}</Badge>
            <span className="num text-[11.5px] text-muted">{purchase.items} items received</span>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">Line items</p>
            <span className="num text-[11.5px] text-muted">{lines.length} lines</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-line">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="text-center">Qty</th>
                  <th className="text-right">Cost</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-[12.5px] text-muted">
                      No line detail available for this invoice.
                    </td>
                  </tr>
                ) : (
                  lines.map((line, index) => (
                    <tr key={`${line.itemId}-${index}`}>
                      <td className="text-[13px]">{line.name}</td>
                      <td className="num text-center text-[12.5px] text-muted">{formatQty(line.qty)}</td>
                      <td className="num text-right text-[12.5px] text-muted">{money(line.cost)}</td>
                      <td className="num text-right text-[13px]">{money(line.qty * line.cost)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-1.5 rounded-lg bg-paper/70 p-3.5 text-[13px]">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span className="num">{money(subtotal)}</span>
          </div>
          {difference > 0 && (
            <div className="flex justify-between text-warn">
              <span>Discount</span>
              <span className="num">− {money(difference)}</span>
            </div>
          )}
          {difference < 0 && (
            <div className="flex justify-between text-muted">
              <span>Other charges</span>
              <span className="num">+ {money(Math.abs(difference))}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-2 text-[15px] font-semibold">
            <span>Invoice total</span>
            <span className="num">{money(purchase.total)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Paid</span>
            <span className="num">{money(purchase.paid)}</span>
          </div>
          <div className="flex justify-between font-medium">
            <span>Balance</span>
            <span className={cn("num", balance > 0 ? "text-danger" : "text-good")}>{money(balance)}</span>
          </div>
        </div>

        <p className="rounded-lg bg-brand-50/70 px-3 py-2 text-[12px] text-brand-600">
          Stock from this invoice was added to inventory automatically. Balance shown here is the unpaid part
          of this invoice only.
        </p>
      </div>
    </Sheet>
  );
}
