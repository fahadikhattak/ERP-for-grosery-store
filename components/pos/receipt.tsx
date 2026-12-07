"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { dateFull, money, qty, timeShort } from "@/lib/format";
import type { PaymentMethod, SaleLine } from "@/lib/types";
import { CheckCircle2, MessageCircle, Printer } from "lucide-react";

export type ReceiptData = {
  invoiceNo: string;
  date: string;
  customerName: string;
  lines: SaleLine[];
  subtotal: number;
  discount: number;
  total: number;
  payment: PaymentMethod;
};

const paymentText: Record<PaymentMethod, string> = {
  cash: "Cash",
  jazzcash: "JazzCash",
  card: "Card",
  udhaar: "Udhaar (khata)",
};

export function ReceiptModal({
  open,
  onClose,
  receipt,
}: {
  open: boolean;
  onClose: () => void;
  receipt: ReceiptData | null;
}) {
  const { toast } = useToast();
  if (!receipt) return null;

  const itemLines = receipt.lines
    .map((line, index) => `${index + 1}. ${line.name} × ${qty(line.qty)} — ${money(line.lineTotal)}`)
    .join("\n");
  const paymentLine =
    receipt.payment === "udhaar"
      ? `Udhaar: ${money(receipt.total)} (${receipt.customerName})`
      : `Paid by ${paymentText[receipt.payment]}`;
  const message = [
    "*iQra Traders*",
    `Bill ${receipt.invoiceNo}`,
    `${dateFull(receipt.date)} · ${timeShort(receipt.date)}`,
    "",
    itemLines,
    "",
    `Subtotal: ${money(receipt.subtotal)}`,
    ...(receipt.discount > 0 ? [`Discount: − ${money(receipt.discount)}`] : []),
    `*Total: ${money(receipt.total)}*`,
    paymentLine,
    "",
    "Shukriya! Phir tashreef laayen.",
  ].join("\n");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sale complete"
      description="Receipt is ready. Print it or send it on WhatsApp."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={15} /> Print
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
              toast("WhatsApp opened with the bill.");
            }}
          >
            <MessageCircle size={15} /> WhatsApp
          </Button>
          <Button variant="primary" onClick={onClose}>
            New sale
          </Button>
        </>
      }
    >
      {receipt.payment === "udhaar" ? (
        <div className="mb-3 flex items-center justify-center gap-2 rounded-lg bg-warn/10 py-2 text-center text-[12.5px] font-medium text-warn">
          <CheckCircle2 size={15} /> {money(receipt.total)} added to {receipt.customerName}&apos;s khata
        </div>
      ) : (
        <div className="mb-3 flex items-center justify-center gap-2 rounded-lg bg-good/5 py-2 text-[12.5px] font-medium text-good">
          <CheckCircle2 size={15} /> {money(receipt.total)} received via {paymentText[receipt.payment]}
        </div>
      )}

      <div className="receipt-print mx-auto w-full max-w-[300px] rounded-lg border border-line bg-white p-4 text-[11.5px]">
        <div className="text-center">
          <p className="text-[15px] font-bold tracking-tight">iQra Traders</p>
          <p className="text-[10px] text-muted">Kiryana &amp; General Store</p>
        </div>

        <div className="my-2.5 border-t border-dashed border-line" />

        <div className="space-y-0.5 text-[10.5px]">
          <div className="flex justify-between">
            <span className="text-muted">Invoice</span>
            <span className="num font-medium">{receipt.invoiceNo}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Date</span>
            <span className="num">{dateFull(receipt.date)} · {timeShort(receipt.date)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Customer</span>
            <span className="max-w-[150px] truncate">{receipt.customerName}</span>
          </div>
        </div>

        <div className="my-2.5 border-t border-dashed border-line" />

        <table className="w-full">
          <thead>
            <tr className="text-[9.5px] uppercase tracking-wide text-muted">
              <th className="pb-1 text-left font-medium">Item</th>
              <th className="pb-1 text-center font-medium">Qty</th>
              <th className="pb-1 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {receipt.lines.map((line, index) => (
              <tr key={index} className="align-top">
                <td className="py-0.5 pr-1">{line.name}</td>
                <td className="num py-0.5 text-center text-muted">{qty(line.qty)}</td>
                <td className="num py-0.5 text-right">{money(line.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="my-2.5 border-t border-dashed border-line" />

        <div className="space-y-0.5">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span className="num">{money(receipt.subtotal)}</span>
          </div>
          {receipt.discount > 0 && (
            <div className="flex justify-between text-muted">
              <span>Discount</span>
              <span className="num">− {money(receipt.discount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-1 text-[13px] font-bold">
            <span>Total</span>
            <span className="num">{money(receipt.total)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Payment</span>
            <span>{paymentText[receipt.payment]}</span>
          </div>
        </div>

        <div className="my-2.5 border-t border-dashed border-line" />
        <p className="text-center text-[10px] leading-relaxed text-muted">
          Shukriya! Phir tashreef laayen.
          <br />
          Badalne ki soorat mein bill zaroor pesh karein.
        </p>
        <div className="mt-2 flex justify-center print:hidden">
          <Badge tone="outline" className="text-[9px]">
            80mm receipt
          </Badge>
        </div>
      </div>
    </Modal>
  );
}
