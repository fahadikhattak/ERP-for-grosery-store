"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/overlay";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { money, toISODate } from "@/lib/format";
import { accounts } from "@/lib/mock/accounts";
import { cn } from "@/lib/utils";
import { ArrowLeftRight, Banknote, Calculator } from "lucide-react";
import { useState } from "react";

export function PaymentModal({
  open,
  onClose,
  partyName,
  balance,
  kind = "customer",
}: {
  open: boolean;
  onClose: () => void;
  partyName: string;
  balance: number;
  kind?: "customer" | "supplier";
}) {
  const { toast } = useToast();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [date, setDate] = useState(toISODate(new Date()));
  const [note, setNote] = useState("");

  const value = Math.round((Number(amount) || 0) * 100);
  const after = balance - value;

  function save() {
    if (value <= 0) {
      toast("Enter a payment amount.", "error");
      return;
    }
    toast(`${money(value)} received from ${partyName} via ${method}.`);
    setAmount("");
    setNote("");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={kind === "customer" ? "Receive payment" : "Pay supplier"}
      description={`${partyName} · outstanding ${money(balance)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Record payment
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-lg border border-line bg-paper/70 p-3.5">
          <div className="flex items-center justify-between text-[12px] text-muted">
            <span>Outstanding balance</span>
            <span className="num text-[14px] font-semibold text-ink">{money(balance)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-[12px] text-muted">
            <span>After this payment</span>
            <span className={cn("num text-[14px] font-semibold", after < 0 ? "text-warn" : "text-good")}>
              {money(Math.max(after, 0))}
            </span>
          </div>
        </div>

        <Field label="Amount received (PKR)">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-muted">Rs</span>
            <input
              className="input num pl-9 text-right text-[16px] font-semibold"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={(event) => setAmount(event.target.value.replace(/[^0-9.]/g, ""))}
              autoFocus
            />
          </div>
        </Field>

        <Field label="Received in">
          <Segmented
            options={[
              { value: "cash", label: "Cash" },
              { value: "jazzcash", label: "JazzCash" },
              { value: "bank", label: "Bank" },
            ]}
            value={method}
            onChange={setMethod}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date">
            <input type="date" className="input" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
          <Field label="Note (optional)">
            <input className="input" placeholder="Part payment" value={note} onChange={(event) => setNote(event.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}

export function TransferModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [from, setFrom] = useState("cash");
  const [to, setTo] = useState("bank");
  const [amount, setAmount] = useState("");

  const fromAccount = accounts.find((account) => account.id === from)!;
  const toAccount = accounts.find((account) => account.id === to)!;

  function save() {
    const value = Math.round((Number(amount) || 0) * 100);
    if (value <= 0) {
      toast("Enter an amount to transfer.", "error");
      return;
    }
    if (from === to) {
      toast("Choose two different accounts.", "error");
      return;
    }
    toast(`${money(value)} moved from ${fromAccount.name} to ${toAccount.name}.`);
    setAmount("");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Transfer money"
      description="Move cash between the counter and other accounts."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Transfer
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <Field label="From">
            <select className="select" value={from} onChange={(event) => setFrom(event.target.value)}>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} — {money(account.balance)}
                </option>
              ))}
            </select>
          </Field>
          <div className="hidden pb-2.5 sm:block">
            <ArrowLeftRight size={16} className="text-muted" />
          </div>
          <Field label="To">
            <select className="select" value={to} onChange={(event) => setTo(event.target.value)}>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} — {money(account.balance)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Amount (PKR)">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-muted">Rs</span>
            <input
              className="input num pl-9 text-right text-[16px] font-semibold"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={(event) => setAmount(event.target.value.replace(/[^0-9.]/g, ""))}
              autoFocus
            />
          </div>
        </Field>

        <p className="rounded-lg bg-brand-50/70 px-3 py-2 text-[12px] text-brand-600">
          A transfer is not income or expense — it only moves money between your accounts.
        </p>
      </div>
    </Modal>
  );
}

const NOTES = [5000, 1000, 500, 100, 50, 20, 10];

export function CashCountModal({
  open,
  onClose,
  expected,
}: {
  open: boolean;
  onClose: () => void;
  expected: number;
}) {
  const { toast } = useToast();
  const [counts, setCounts] = useState<Record<number, string>>({});

  const counted = NOTES.reduce(
    (total, note) => total + note * 100 * (Number(counts[note]) || 0),
    0,
  );
  const variance = counted - expected;

  function save() {
    if (counted <= 0) {
      toast("Enter the notes and coins you counted.", "error");
      return;
    }
    toast(
      variance === 0
        ? `Counter balanced at ${money(counted)}.`
        : `Cash counted ${money(counted)} — variance ${money(variance)}.`,
      variance === 0 ? "success" : "info",
    );
    setCounts({});
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Count cash"
      description="Count the galla note by note."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Save count
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-line p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Expected in counter</p>
            <p className="num mt-1 text-[20px] font-semibold">{money(expected)}</p>
            <p className="mt-1 text-[11.5px] text-muted">Opening + cash sales + receipts − cash out</p>
          </div>
          <div className={cn("rounded-lg border p-3.5", variance === 0 ? "border-good/30 bg-good/5" : "border-warn/30 bg-warn/5")}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Variance</p>
            <p className={cn("num mt-1 text-[20px] font-semibold", variance === 0 ? "text-good" : "text-warn")}>
              {counted === 0 ? "—" : money(variance)}
            </p>
            <p className="mt-1 text-[11.5px] text-muted">Counted minus expected</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-line">
          <div className="grid grid-cols-[1fr_90px_110px] items-center gap-2 border-b border-line bg-paper/70 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            <span>Denomination</span>
            <span className="text-center">Count</span>
            <span className="text-right">Amount</span>
          </div>
          {NOTES.map((note) => {
            const count = Number(counts[note]) || 0;
            return (
              <div key={note} className="grid grid-cols-[1fr_90px_110px] items-center gap-2 border-b border-line/60 px-3 py-2 last:border-b-0">
                <span className="num flex items-center gap-2 text-[13px]">
                  <Banknote size={14} className="text-muted" />
                  Rs {note.toLocaleString("en-US")}
                </span>
                <input
                  className="input num h-8 text-center"
                  inputMode="numeric"
                  placeholder="0"
                  value={counts[note] ?? ""}
                  onChange={(event) =>
                    setCounts((current) => ({ ...current, [note]: event.target.value.replace(/[^0-9]/g, "") }))
                  }
                />
                <span className="num text-right text-[13px] text-muted">{money(note * 100 * count)}</span>
              </div>
            );
          })}
          <div className="flex items-center justify-between bg-brand-50/60 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-brand-600">
              <Calculator size={14} /> Total counted
            </span>
            <span className="num text-[16px] font-semibold text-brand-600">{money(counted)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
