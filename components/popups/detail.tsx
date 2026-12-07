"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal, Sheet } from "@/components/ui/overlay";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { dateFull, dateShort, money, qty, timeShort } from "@/lib/format";
import { batches, ledgerFor, suppliers } from "@/lib/mock";
import type { Customer, Item, Purchase, Sale, SaleStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HandCoins, MessageCircle, Printer, RotateCcw, Send } from "lucide-react";
import { useEffect, useState } from "react";

export function statusTone(status: SaleStatus) {
  switch (status) {
    case "paid":
      return "success" as const;
    case "partial":
      return "warn" as const;
    case "returned":
      return "info" as const;
    default:
      return "neutral" as const;
  }
}

export function paymentLabel(payment: Sale["payment"]) {
  return { cash: "Cash", jazzcash: "JazzCash", card: "Card", udhaar: "Udhaar" }[payment];
}

export function InvoiceSheet({
  sale,
  open,
  onClose,
}: {
  sale: Sale | null;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);

  if (!sale) return null;

  const message = `Assalam-o-Alaikum ${sale.customerName},\n\nBill ${sale.invoiceNo} — ${dateFull(sale.date)}\nTotal: ${money(sale.total)}\nPaid: ${money(sale.paid)}\n${sale.total > sale.paid ? `Balance: ${money(sale.total - sale.paid)}` : "Thank you!"}\n\n— iQra Traders`;

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        title={`Invoice ${sale.invoiceNo}`}
        description={`${dateFull(sale.date)} · ${timeShort(sale.date)} · ${sale.cashier}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReturnOpen(true)}>
              <RotateCcw size={15} /> Return
            </Button>
            <Button variant="secondary" onClick={() => setWhatsappOpen(true)}>
              <MessageCircle size={15} /> WhatsApp
            </Button>
            <Button variant="primary" onClick={() => toast("Receipt sent to the printer (demo).")}>
              <Printer size={15} /> Print
            </Button>
          </>
        }
      >
        <div className="space-y-5 p-5">
          <div className="flex items-start justify-between gap-3 rounded-lg border border-line bg-paper/60 p-3.5">
            <div>
              <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Customer</p>
              <p className="mt-0.5 text-[14px] font-medium">{sale.customerName}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge tone={statusTone(sale.status)}>{sale.status}</Badge>
              <Badge tone="outline">{paymentLabel(sale.payment)}</Badge>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-line">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="text-center">Qty</th>
                  <th className="text-right">Rate</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {sale.lines.map((line, index) => (
                  <tr key={`${line.itemId}-${index}`}>
                    <td className="text-[13px]">{line.name}</td>
                    <td className="num text-center text-[12.5px] text-muted">{qty(line.qty)}</td>
                    <td className="num text-right text-[12.5px] text-muted">{money(line.unitPrice)}</td>
                    <td className="num text-right text-[13px]">{money(line.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 rounded-lg bg-paper/70 p-3.5 text-[13px]">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="num">{money(sale.subtotal)}</span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-warn">
                <span>Discount</span>
                <span className="num">− {money(sale.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-2 text-[15px] font-semibold">
              <span>Total</span>
              <span className="num">{money(sale.total)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Paid</span>
              <span className="num">{money(sale.paid)}</span>
            </div>
            {sale.total > sale.paid && (
              <div className="flex justify-between font-medium text-danger">
                <span>Balance</span>
                <span className="num">{money(sale.total - sale.paid)}</span>
              </div>
            )}
          </div>
        </div>
      </Sheet>

      <WhatsAppModal
        open={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        phone=""
        message={message}
      />

      <ReturnModal key={sale.id} sale={sale} open={returnOpen} onClose={() => setReturnOpen(false)} />
    </>
  );
}

export function WhatsAppModal({
  open,
  onClose,
  phone,
  message,
}: {
  open: boolean;
  onClose: () => void;
  phone: string;
  message: string;
}) {
  const { toast } = useToast();
  const [text, setText] = useState(message);

  useEffect(() => {
    if (open) setText(message);
  }, [open, message]);

  function send() {
    const digits = phone.replace(/[^0-9]/g, "").replace(/^0/, "92");
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    toast("WhatsApp opened with the message ready to send.");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="WhatsApp message"
      description="Preview and edit before sending."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={send}>
            <Send size={15} /> Open WhatsApp
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="To">
          <input className="input" defaultValue={phone || "Walk-in customer"} readOnly />
        </Field>
        <Field label="Message">
          <textarea className="textarea min-h-[170px] leading-relaxed" value={text} onChange={(event) => setText(event.target.value)} />
        </Field>
        <p className="text-[11.5px] text-muted">
          Opens WhatsApp with the message prefilled — you tap send. No paid API needed.
        </p>
      </div>
    </Modal>
  );
}

export function ReturnModal({
  sale,
  open,
  onClose,
}: {
  sale: Sale;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [refund, setRefund] = useState("cash");
  const [selected, setSelected] = useState<Record<string, boolean>>(
    Object.fromEntries(sale.lines.map((line, index) => [`${line.itemId}-${index}`, true])),
  );

  const total = sale.lines.reduce(
    (sum, line, index) => (selected[`${line.itemId}-${index}`] ? sum + line.lineTotal : sum),
    0,
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Return / exchange"
      description={`Invoice ${sale.invoiceNo} — choose the items coming back.`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              toast(`Return of ${money(total)} recorded and stock restored (demo).`);
              onClose();
            }}
          >
            Confirm return
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="divide-y divide-line overflow-hidden rounded-lg border border-line">
          {sale.lines.map((line, index) => {
            const key = `${line.itemId}-${index}`;
            return (
              <label key={key} className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5">
                <input
                  type="checkbox"
                  checked={Boolean(selected[key])}
                  onChange={(event) => setSelected((current) => ({ ...current, [key]: event.target.checked }))}
                  className="h-4 w-4 accent-[#0F6B4F]"
                />
                <span className="flex-1 text-[13px]">{line.name}</span>
                <span className="num text-[12px] text-muted">{qty(line.qty)} × {money(line.unitPrice)}</span>
                <span className="num w-20 text-right text-[13px]">{money(line.lineTotal)}</span>
              </label>
            );
          })}
        </div>

        <Field label="Refund method">
          <Segmented
            options={[
              { value: "cash", label: "Cash" },
              { value: "udhaar", label: "Adjust udhaar" },
              { value: "exchange", label: "Exchange" },
            ]}
            value={refund}
            onChange={setRefund}
          />
        </Field>

        <div className="flex items-center justify-between rounded-lg bg-paper/70 px-3.5 py-2.5">
          <span className="text-[12.5px] text-muted">Refund total</span>
          <span className="num text-[16px] font-semibold">{money(total)}</span>
        </div>
      </div>
    </Modal>
  );
}

export function LedgerSheet({
  customer,
  open,
  onClose,
  onPayment,
}: {
  customer: Customer | null;
  open: boolean;
  onClose: () => void;
  onPayment?: () => void;
}) {
  if (!customer) return null;
  const entries = ledgerFor(customer.id, customer.balance);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={customer.name}
      description={`${customer.phone} · customer since ${dateFull(customer.since)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" onClick={onPayment}>
            <HandCoins size={15} /> Record payment
          </Button>
        </>
      }
    >
      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-line p-3.5">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Outstanding</p>
            <p className="num mt-1 text-[20px] font-semibold text-danger">{money(customer.balance)}</p>
          </div>
          <div className="rounded-lg border border-line p-3.5">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Credit limit</p>
            <p className="num mt-1 text-[20px] font-semibold">{money(customer.creditLimit)}</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-line">
          <table className="tbl">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th className="text-right">Debit</th>
                <th className="text-right">Credit</th>
                <th className="text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap text-[12px] text-muted">{dateShort(entry.date)}</td>
                  <td className="text-[12.5px]">{entry.description}</td>
                  <td className="num text-right text-[12.5px]">{entry.debit ? money(entry.debit) : "—"}</td>
                  <td className="num text-right text-[12.5px] text-good">{entry.credit ? money(entry.credit) : "—"}</td>
                  <td className="num text-right text-[12.5px] font-medium">{money(entry.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Sheet>
  );
}

export function ItemSheet({
  item,
  open,
  onClose,
}: {
  item: Item | null;
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  if (!item) return null;
  const itemBatches = batches.filter((batch) => batch.itemId === item.id);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={item.name}
      description={`${item.sku} · ${item.category}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => toast(`${item.name} updated (demo).`)}>
            Save changes
          </Button>
        </>
      }
    >
      <div className="space-y-5 p-5">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper/60 p-3.5">
          <div>
            <p className="font-urdu text-[17px] leading-relaxed" dir="rtl">
              {item.nameUrdu}
            </p>
            <p className="mt-1 text-[12px] text-muted">Barcode {item.barcode}</p>
          </div>
          <div className="text-right">
            <p className="num text-[20px] font-semibold">{money(item.salePrice)}</p>
            <p className="text-[11px] text-muted">Sale price</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Item name">
            <input className="input" defaultValue={item.name} />
          </Field>
          <Field label="Urdu name">
            <input className="input font-urdu" dir="rtl" defaultValue={item.nameUrdu} />
          </Field>
          <Field label="Category">
            <select className="select" defaultValue={item.category}>
              {Array.from(new Set([item.category, "Grains & Pulses", "Dairy & Eggs", "Beverages", "Snacks", "Household", "Personal Care", "Spices", "Frozen & Bakery", "Fruit & Veg"])).map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Unit">
            <select className="select" defaultValue={item.unit}>
              <option value="kg">Kilogram</option>
              <option value="g">Gram</option>
              <option value="pcs">Pieces</option>
              <option value="pack">Pack</option>
              <option value="dozen">Dozen</option>
              <option value="litre">Litre</option>
            </select>
          </Field>
          <Field label="Cost price (Rs)">
            <input className="input num" defaultValue={(item.costPrice / 100).toFixed(0)} />
          </Field>
          <Field label="Sale price (Rs)">
            <input className="input num" defaultValue={(item.salePrice / 100).toFixed(0)} />
          </Field>
          <Field label="Stock on hand">
            <input className="input num" defaultValue={qty(item.stock)} />
          </Field>
          <Field label="Reorder level">
            <input className="input num" defaultValue={qty(item.reorderLevel)} />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">Batches &amp; expiry</p>
          {itemBatches.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line px-3.5 py-4 text-[12.5px] text-muted">
              This item is not expiry-tracked.
            </p>
          ) : (
            <div className="divide-y divide-line overflow-hidden rounded-lg border border-line">
              {itemBatches.map((batch) => (
                <div key={batch.id} className="flex items-center justify-between px-3.5 py-2.5">
                  <div>
                    <p className="text-[12.5px] font-medium">{batch.batchNo}</p>
                    <p className="text-[11.5px] text-muted">Expires {dateFull(batch.expiry)}</p>
                  </div>
                  <span className="num text-[12.5px]">{qty(batch.qtyRemaining)} left</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Sheet>
  );
}

export function PurchaseSheet({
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
          <Button variant="primary" onClick={() => toast("Supplier payment recorded (demo).")}>
            <HandCoins size={15} /> Pay balance
          </Button>
        </>
      }
    >
      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-line p-3.5">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Invoice total</p>
            <p className="num mt-1 text-[19px] font-semibold">{money(purchase.total)}</p>
            <p className="mt-1 text-[11.5px] text-muted">{purchase.items} items received</p>
          </div>
          <div className={cn("rounded-lg border p-3.5", purchase.status === "paid" ? "border-good/30 bg-good/5" : "border-warn/30 bg-warn/5")}>
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Balance</p>
            <p className={cn("num mt-1 text-[19px] font-semibold", purchase.status === "paid" ? "text-good" : "text-warn")}>
              {money(purchase.total - purchase.paid)}
            </p>
            <p className="mt-1 text-[11.5px] text-muted">Paid {money(purchase.paid)}</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-line">
          <div className="flex items-center justify-between border-b border-line bg-paper/60 px-3.5 py-2.5">
            <span className="text-[12px] text-muted">Supplier</span>
            <span className="text-[13px] font-medium">{supplier?.name}</span>
          </div>
          <div className="flex items-center justify-between border-b border-line bg-paper/60 px-3.5 py-2.5">
            <span className="text-[12px] text-muted">Phone</span>
            <span className="num text-[13px]">{supplier?.phone}</span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-[12px] text-muted">Status</span>
            <Badge tone={purchase.status === "paid" ? "success" : purchase.status === "partial" ? "warn" : "danger"}>
              {purchase.status}
            </Badge>
          </div>
        </div>

        <p className="rounded-lg bg-brand-50/70 px-3 py-2 text-[12px] text-brand-600">
          Stock from this invoice was added to inventory automatically. Line items live in the purchase entry screen.
        </p>
      </div>
    </Sheet>
  );
}
