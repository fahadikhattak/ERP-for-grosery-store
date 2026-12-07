"use client";

import { LedgerSheet, WhatsAppModal } from "@/components/popups/detail";
import { PaymentModal } from "@/components/popups/money";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { SearchInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Stat } from "@/components/ui/stat";
import { aging, agingChip, sum } from "@/lib/calc";
import { ago, dateFull, initials, money, monthYear, pct, toISODate } from "@/lib/format";
import { customers, receipts } from "@/lib/mock";
import type { Customer } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CalendarClock,
  HandCoins,
  MessageCircle,
  SearchX,
  Users,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

type AgingFilter = "all" | "current" | "d30" | "d60" | "clear";

/** Three display buckets: 0–30, 30–60 and 60+ days. */
function agingBucket(customer: Customer): Exclude<AgingFilter, "all"> {
  if (customer.balance <= 0) return "clear";
  const { days } = agingChip(customer);
  if (days <= 30) return "current";
  if (days <= 60) return "d30";
  return "d60";
}

function agingLabel(customer: Customer): string {
  const bucket = agingBucket(customer);
  return {
    current: "0–30 days",
    d30: "30–60 days",
    d60: "60+ days",
    clear: "Clear",
  }[bucket];
}

function agingTone(customer: Customer): "success" | "warn" | "danger" | "neutral" {
  const bucket = agingBucket(customer);
  if (bucket === "current") return "success";
  if (bucket === "d30") return "warn";
  if (bucket === "d60") return "danger";
  return "neutral";
}

/** 30-day credit terms counted from the last payment (or account opening). */
function dueDateFor(customer: Customer): string {
  const base = customer.lastPaymentAt ?? customer.since;
  const date = new Date(`${base.slice(0, 10)}T12:00:00`);
  date.setDate(date.getDate() + 30);
  return toISODate(date);
}

const receiptMethodLabel: Record<string, string> = {
  cash: "Cash",
  jazzcash: "JazzCash",
  bank: "Bank",
};

export default function UdhaarPage() {
  const [selected, setSelected] = useState<Customer | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [paymentFor, setPaymentFor] = useState<Customer | null>(null);
  const [reminderFor, setReminderFor] = useState<Customer | null>(null);
  const [search, setSearch] = useState("");
  const [agingFilter, setAgingFilter] = useState<AgingFilter>("all");
  const [receiptCustomer, setReceiptCustomer] = useState("all");

  const total = sum(customers.map((customer) => customer.balance));
  const buckets = aging(customers);
  const overdue = buckets.d30 + buckets.d60 + buckets.d90;
  const withBalance = customers.filter((customer) => customer.balance > 0);
  const overdueCustomers = withBalance.filter((customer) => agingChip(customer).days > 30);
  const limit = sum(customers.map((customer) => customer.creditLimit));
  const usedPct = limit > 0 ? (total / limit) * 100 : 0;

  const largest = withBalance.slice().sort((a, b) => b.balance - a.balance)[0];
  const worstOverdue = overdueCustomers.slice().sort((a, b) => b.balance - a.balance)[0];

  const filtersActive = Boolean(search.trim() || agingFilter !== "all");

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    return customers
      .filter((customer) => (agingFilter === "all" ? true : agingBucket(customer) === agingFilter))
      .filter((customer) =>
        term
          ? customer.name.toLowerCase().includes(term) ||
            customer.phone.toLowerCase().includes(term) ||
            (digits.length > 0 && customer.phone.replace(/\D/g, "").includes(digits))
          : true,
      )
      .sort((a, b) => b.balance - a.balance);
  }, [search, agingFilter]);

  const rowsTotal = sum(rows.map((customer) => customer.balance));

  const segments = [
    { key: "current", label: "0–30 days", value: buckets.current, color: "#0F6B4F" },
    { key: "d30", label: "30–60 days", value: buckets.d30, color: "#B7791F" },
    { key: "d60", label: "60+ days", value: buckets.d60 + buckets.d90, color: "#C0392B" },
  ];

  const receiptCustomers = useMemo(
    () => customers.filter((customer) => receipts.some((receipt) => receipt.customerId === customer.id)),
    [],
  );

  const receiptRows = useMemo(
    () =>
      receipts
        .filter((receipt) => receiptCustomer === "all" || receipt.customerId === receiptCustomer)
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [receiptCustomer],
  );

  function openLedger(customer: Customer) {
    setSelected(customer);
    setSheetOpen(true);
  }

  function clearFilters() {
    setSearch("");
    setAgingFilter("all");
  }

  function reminderMessage(customer: Customer) {
    const dueDate = dueDateFor(customer);
    const dueLine =
      agingChip(customer).days > 30
        ? `30 din ki udhaar muddat ke mutabiq yeh raqam ${dateFull(dueDate)} tak ada karni thi, jo ke guzar chuki hai. Baraye meharbani foran payment karein.`
        : `30 din ki udhaar muddat ke mutabiq yeh raqam ${dateFull(dueDate)} tak ada karni hai. Baraye meharbani waqt par payment kar dein.`;

    return `Assalam-o-Alaikum ${customer.name},\n\niQra Traders par aap ka udhaar ${money(customer.balance)} baqi hai.\n\n${dueLine}\n\nAgar aap ne recently payment ki hai to is message ko ignore karein.\n\nShukriya!\n— iQra Traders`;
  }

  return (
    <>
      <PageHeader
        title="Udhaar (receivables)"
        subtitle="Customer khata, running balances and recovery reminders."
        actions={
          <Button variant="primary" disabled={!largest} onClick={() => largest && setPaymentFor(largest)}>
            <HandCoins size={15} /> Receive payment
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          label="Total receivable"
          value={money(total)}
          hint={`${withBalance.length} customers owe money`}
          icon={HandCoins}
        />
        <Stat
          label="Overdue 30+ days"
          value={money(overdue)}
          hint={`${overdueCustomers.length} customers · ${pct((overdue / Math.max(total, 1)) * 100)} of receivables`}
          icon={AlertCircle}
          tone="danger"
        />
        <Stat
          label="Customers with balance"
          value={String(withBalance.length)}
          hint={`${customers.length - withBalance.length} accounts clear`}
          icon={Users}
          tone="info"
        />
        <Stat
          label="Credit given"
          value={money(limit)}
          hint={`${pct(usedPct)} of approved limits used`}
          icon={Wallet}
          tone="neutral"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0">
          <CardHeader
            title="Customer khata"
            subtitle="Search and filter by how old the balance is."
            action={
              <Badge tone="outline">
                {rows.length} of {customers.length}
              </Badge>
            }
          />

          <div className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center">
            <SearchInput
              placeholder="Search customer or phone…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="sm:max-w-xs"
            />
            <select
              className="select sm:w-44"
              value={agingFilter}
              onChange={(event) => setAgingFilter(event.target.value as AgingFilter)}
              aria-label="Filter by aging"
            >
              <option value="all">All aging</option>
              <option value="current">0–30 days</option>
              <option value="d30">30–60 days</option>
              <option value="d60">60+ days</option>
              <option value="clear">Clear balance</option>
            </select>
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear
              </Button>
            )}
            <span className="num self-center text-[12px] text-muted sm:ml-auto">{money(rowsTotal)} shown</span>
          </div>

          {rows.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No customers found"
              description="Try a different name, phone number or aging bucket."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th className="hidden md:table-cell">Phone</th>
                    <th className="text-right">Balance</th>
                    <th className="hidden lg:table-cell">Limit used</th>
                    <th className="hidden sm:table-cell">Last payment</th>
                    <th>Aging</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((customer) => {
                    const usage = (customer.balance / Math.max(customer.creditLimit, 1)) * 100;
                    return (
                      <tr key={customer.id} className="cursor-pointer" onClick={() => openLedger(customer)}>
                        <td>
                          <p className="text-[13px] font-medium">{customer.name}</p>
                          <p className="text-[11px] text-muted">Since {monthYear(customer.since)}</p>
                        </td>
                        <td className="num hidden text-[12.5px] text-muted md:table-cell">{customer.phone}</td>
                        <td
                          className={cn(
                            "num text-right text-[13px] font-medium",
                            customer.balance > 0 ? "text-ink" : "text-muted",
                          )}
                        >
                          {customer.balance > 0 ? money(customer.balance) : "—"}
                        </td>
                        <td className="hidden w-32 lg:table-cell">
                          <div className="flex items-center gap-2">
                            <Progress
                              value={usage}
                              tone={usage > 80 ? "danger" : usage > 50 ? "warn" : "brand"}
                              className="w-16"
                            />
                            <span className="num text-[11px] text-muted">{pct(usage)}</span>
                          </div>
                        </td>
                        <td className="hidden whitespace-nowrap text-[12px] text-muted sm:table-cell">
                          {customer.lastPaymentAt ? ago(customer.lastPaymentAt) : "Never"}
                        </td>
                        <td>
                          <Badge tone={agingTone(customer)}>{agingLabel(customer)}</Badge>
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {customer.balance > 0 && (
                              <button
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setPaymentFor(customer);
                                }}
                                className="rounded-md p-1.5 text-muted transition hover:bg-brand-50 hover:text-brand-600"
                                aria-label={`Receive payment from ${customer.name}`}
                                title={`Receive payment from ${customer.name}`}
                              >
                                <HandCoins size={15} />
                              </button>
                            )}
                            {customer.balance > 0 && (
                              <button
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setReminderFor(customer);
                                }}
                                className="rounded-md p-1.5 text-muted transition hover:bg-brand-50 hover:text-brand-600"
                                aria-label={`WhatsApp reminder for ${customer.name}`}
                                title={`WhatsApp reminder for ${customer.name}`}
                              >
                                <MessageCircle size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Aging" subtitle="How old the money is" />
            <CardBody className="space-y-3">
              {total > 0 ? (
                <>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-[#F1EFE9]">
                    {segments.map((segment) => (
                      <div
                        key={segment.key}
                        style={{
                          width: `${(segment.value / Math.max(total, 1)) * 100}%`,
                          backgroundColor: segment.color,
                        }}
                        title={`${segment.label}: ${money(segment.value)}`}
                      />
                    ))}
                  </div>
                  <div className="space-y-2">
                    {segments.map((segment) => (
                      <div key={segment.key} className="flex items-center justify-between text-[12px]">
                        <span className="flex items-center gap-2 text-muted">
                          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: segment.color }} />
                          {segment.label}
                        </span>
                        <span className="num font-medium">{money(segment.value)}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-[12.5px] text-muted">
                  No outstanding udhaar right now.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Recent receipts"
              subtitle="Payment history against customer khata"
              action={<Badge tone="outline">{receiptRows.length}</Badge>}
            />
            <CardBody className="space-y-3">
              <select
                className="select"
                value={receiptCustomer}
                onChange={(event) => setReceiptCustomer(event.target.value)}
                aria-label="Filter receipts by customer"
              >
                <option value="all">All customers</option>
                {receiptCustomers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>

              {receiptRows.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-[12.5px] text-muted">
                  No receipts recorded for this customer yet.
                </p>
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-lg border border-line">
                  {receiptRows.map((receipt) => {
                    const customer = customers.find((entry) => entry.id === receipt.customerId);
                    return (
                      <button
                        key={receipt.id}
                        type="button"
                        onClick={() => customer && openLedger(customer)}
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-brand-50/40"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F2F0EA] text-[11px] font-semibold text-muted">
                          {initials(customer?.name ?? "Customer")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-medium">
                            {customer?.name ?? "Customer"}
                          </span>
                          <span className="block text-[11px] text-muted">
                            {dateFull(receipt.date)} · {receipt.note ?? receiptMethodLabel[receipt.method]}
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="num block text-[12.5px] font-semibold text-good">
                            + {money(receipt.amount)}
                          </span>
                          <Badge tone={receipt.method === "cash" ? "success" : "info"} className="mt-0.5">
                            {receiptMethodLabel[receipt.method]}
                          </Badge>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Recovery tip"
              action={
                overdueCustomers.length > 0 ? (
                  <Badge tone="warn">{overdueCustomers.length} overdue</Badge>
                ) : (
                  <Badge tone="success">On track</Badge>
                )
              }
            />
            <CardBody className="text-[12.5px] leading-relaxed text-muted">
              {overdue > 0
                ? "Send a WhatsApp reminder before the balance crosses 60 days. The message is written in Roman Urdu and includes the exact amount and due date."
                : "No balance is older than 30 days. Keep the 30-day reminder habit so small dues do not become old dues."}
              {worstOverdue ? (
                <div className="mt-3 rounded-lg bg-brand-50/70 px-3 py-2.5 text-[12px] text-brand-600">
                  <p>
                    <span className="num font-semibold">{money(overdue)}</span> is older than 30 days — start with{" "}
                    <span className="font-semibold">{worstOverdue.name}</span>.
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="num text-[11.5px] text-brand-600/90">
                      {money(worstOverdue.balance)} · {agingChip(worstOverdue).days} days since last payment
                    </span>
                    <Button variant="subtle" size="sm" onClick={() => setReminderFor(worstOverdue)}>
                      <MessageCircle size={14} /> Remind
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-good/10 px-3 py-2 text-[12px] text-good">
                  <CalendarClock size={14} /> All accounts are within the 30-day window.
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <LedgerSheet
        key={selected?.id}
        customer={selected}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onPayment={() => {
          setSheetOpen(false);
          setPaymentFor(selected);
        }}
      />

      <PaymentModal
        key={paymentFor?.id}
        open={Boolean(paymentFor)}
        onClose={() => setPaymentFor(null)}
        partyName={paymentFor?.name ?? ""}
        balance={paymentFor?.balance ?? 0}
      />

      <WhatsAppModal
        open={Boolean(reminderFor)}
        onClose={() => setReminderFor(null)}
        phone={reminderFor?.phone ?? ""}
        message={reminderFor ? reminderMessage(reminderFor) : ""}
      />
    </>
  );
}
