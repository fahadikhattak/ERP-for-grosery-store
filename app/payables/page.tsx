"use client";

import { WhatsAppModal } from "@/components/popups/detail";
import { PaymentModal } from "@/components/popups/money";
import { SupplierLedgerSheet } from "@/components/popups/supplier-ledger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { SearchInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Stat } from "@/components/ui/stat";
import { sum } from "@/lib/calc";
import { ago, dateFull, daysBetween, money, pct, toISODate } from "@/lib/format";
import { purchases, suppliers } from "@/lib/mock";
import type { Supplier } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Building2,
  Clock,
  HandCoins,
  MessageCircle,
  SearchX,
  Truck,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

type AgingFilter = "all" | "current" | "d30" | "d60" | "clear";

const categoryTone: Record<string, "brand" | "info" | "warn" | "neutral"> = {
  "Grains & Pulses": "warn",
  "Dairy & Beverages": "info",
  Household: "brand",
  "Fruit & Veg": "neutral",
};

function unpaidFor(supplierId: string) {
  return purchases.filter(
    (purchase) => purchase.supplierId === supplierId && purchase.total > purchase.paid,
  );
}

/** Aging is measured from the supplier's oldest purchase that is still unpaid. */
function oldestUnpaidDate(supplierId: string): string | undefined {
  return unpaidFor(supplierId)
    .map((purchase) => purchase.date)
    .sort()[0];
}

function agingDays(supplier: Supplier): number {
  if (supplier.balance <= 0) return 0;
  const oldest = oldestUnpaidDate(supplier.id);
  return oldest ? daysBetween(oldest) : 90;
}

function agingBucket(supplier: Supplier): Exclude<AgingFilter, "all"> {
  if (supplier.balance <= 0) return "clear";
  const days = agingDays(supplier);
  if (days <= 30) return "current";
  if (days <= 60) return "d30";
  return "d60";
}

function agingLabel(supplier: Supplier): string {
  return {
    current: "0–30 days",
    d30: "30–60 days",
    d60: "60+ days",
    clear: "Clear",
  }[agingBucket(supplier)];
}

function agingTone(supplier: Supplier): "success" | "warn" | "danger" | "neutral" {
  const bucket = agingBucket(supplier);
  if (bucket === "current") return "success";
  if (bucket === "d30") return "warn";
  if (bucket === "d60") return "danger";
  return "neutral";
}

/** 30-day supplier credit, counted from the oldest open invoice. */
function dueDateFor(supplier: Supplier): string {
  const oldest = oldestUnpaidDate(supplier.id) ?? supplier.lastPaymentAt ?? toISODate(new Date());
  const date = new Date(`${oldest.slice(0, 10)}T12:00:00`);
  date.setDate(date.getDate() + 30);
  return toISODate(date);
}

export default function PayablesPage() {
  const [ledgerFor, setLedgerFor] = useState<Supplier | null>(null);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [payFor, setPayFor] = useState<Supplier | null>(null);
  const [remindFor, setRemindFor] = useState<Supplier | null>(null);
  const [search, setSearch] = useState("");
  const [agingFilter, setAgingFilter] = useState<AgingFilter>("all");

  const payable = sum(suppliers.map((supplier) => supplier.balance));
  const unpaidPurchaseTotal = sum(
    purchases.map((purchase) => Math.max(purchase.total - purchase.paid, 0)),
  );
  const openInvoices = purchases.filter((purchase) => purchase.total > purchase.paid).length;
  const withBalance = suppliers.filter((supplier) => supplier.balance > 0);
  const clearCount = suppliers.length - withBalance.length;

  const recentPurchases = purchases.filter((purchase) => daysBetween(purchase.date) <= 30);
  const paidRecently = sum(recentPurchases.map((purchase) => purchase.paid));

  const largest = withBalance.slice().sort((a, b) => b.balance - a.balance)[0];
  const oldest = withBalance.slice().sort((a, b) => agingDays(b) - agingDays(a))[0];

  const buckets: Record<Exclude<AgingFilter, "all" | "clear">, number> = {
    current: 0,
    d30: 0,
    d60: 0,
  };
  for (const supplier of suppliers) {
    const bucket = agingBucket(supplier);
    if (bucket !== "clear") buckets[bucket] += supplier.balance;
  }

  const filtersActive = Boolean(search.trim() || agingFilter !== "all");

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    return suppliers
      .filter((supplier) => (agingFilter === "all" ? true : agingBucket(supplier) === agingFilter))
      .filter((supplier) =>
        term
          ? supplier.name.toLowerCase().includes(term) ||
            supplier.category.toLowerCase().includes(term) ||
            supplier.phone.toLowerCase().includes(term) ||
            (digits.length > 0 && supplier.phone.replace(/\D/g, "").includes(digits))
          : true,
      )
      .sort((a, b) => b.balance - a.balance);
  }, [search, agingFilter]);

  const rowsTotal = sum(rows.map((supplier) => supplier.balance));

  const segments = [
    { key: "current", label: "0–30 days", value: buckets.current, color: "#0F6B4F" },
    { key: "d30", label: "30–60 days", value: buckets.d30, color: "#B7791F" },
    { key: "d60", label: "60+ days", value: buckets.d60, color: "#C0392B" },
  ];

  function openLedger(supplier: Supplier) {
    setLedgerFor(supplier);
    setLedgerOpen(true);
  }

  function clearFilters() {
    setSearch("");
    setAgingFilter("all");
  }

  function reminderMessage(supplier: Supplier) {
    const dueDate = dueDateFor(supplier);
    const dueLine =
      agingDays(supplier) > 30
        ? `30 din ki payment muddat ke mutabiq yeh raqam ${dateFull(dueDate)} tak ada karni thi, jo ke guzar chuki hai. Baraye meharbani foran payment karein.`
        : `30 din ki payment muddat ke mutabiq yeh raqam ${dateFull(dueDate)} tak ada karni hai. Baraye meharbani waqt par payment kar dein.`;

    return `Assalam-o-Alaikum ${supplier.name},\n\niQra Traders ki taraf se yaad dila rahe hain ke aap ke account par ${money(supplier.balance)} ka payment baqi hai.\n\n${dueLine}\n\nAgar aap ne recently payment ki hai to is message ko ignore karein.\n\nShukriya!\n— iQra Traders`;
  }

  return (
    <>
      <PageHeader
        title="Payables"
        subtitle="What the shop owes its suppliers, with aging and payment reminders."
        actions={
          <Button variant="primary" disabled={!largest} onClick={() => largest && setPayFor(largest)}>
            <HandCoins size={15} /> Pay supplier
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          label="Total payable"
          value={money(payable)}
          hint={`${withBalance.length} suppliers · ${openInvoices} open invoices`}
          icon={Wallet}
          tone="warn"
        />
        <Stat
          label="Suppliers with balance"
          value={String(withBalance.length)}
          hint={`${clearCount} accounts clear`}
          icon={Truck}
          tone="info"
        />
        <Stat
          label="Largest balance"
          value={money(largest?.balance ?? 0)}
          hint={
            largest ? (
              <>
                <span className="block">{largest.name}</span>
                {oldest && (
                  <span className="block">
                    Oldest: {oldest.name} · {money(oldest.balance)} · {agingDays(oldest)} days
                  </span>
                )}
              </>
            ) : (
              "No outstanding balance"
            )
          }
          icon={Building2}
          tone="danger"
        />
        <Stat
          label="Paid recently"
          value={money(paidRecently)}
          hint={`Across ${recentPurchases.length} invoices · last 30 days`}
          icon={HandCoins}
          tone="neutral"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0">
          <CardHeader
            title="Supplier ledger"
            subtitle="Balances after the latest purchases"
            action={
              <Badge tone="outline">
                {rows.length} of {suppliers.length}
              </Badge>
            }
          />

          <div className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center">
            <SearchInput
              placeholder="Search supplier, category or phone…"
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
              title="No suppliers found"
              description="Try a different name, category, phone number or aging bucket."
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
                    <th>Supplier</th>
                    <th className="hidden md:table-cell">Category</th>
                    <th className="hidden sm:table-cell">Phone</th>
                    <th className="text-right">Balance</th>
                    <th className="hidden lg:table-cell">Share</th>
                    <th className="hidden sm:table-cell">Last payment</th>
                    <th>Aging</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((supplier) => {
                    const share = (supplier.balance / Math.max(payable, 1)) * 100;
                    const openCount = unpaidFor(supplier.id).length;
                    return (
                      <tr key={supplier.id} className="cursor-pointer" onClick={() => openLedger(supplier)}>
                        <td>
                          <p className="text-[13px] font-medium">{supplier.name}</p>
                          <p className="text-[11px] text-muted">
                            {openCount > 0
                              ? `${openCount} open invoice${openCount === 1 ? "" : "s"}`
                              : "No open invoices"}
                          </p>
                        </td>
                        <td className="hidden md:table-cell">
                          <Badge tone={categoryTone[supplier.category] ?? "neutral"}>{supplier.category}</Badge>
                        </td>
                        <td className="num hidden text-[12.5px] text-muted sm:table-cell">{supplier.phone}</td>
                        <td
                          className={cn(
                            "num text-right text-[13px] font-medium",
                            supplier.balance > 0 ? "text-ink" : "text-muted",
                          )}
                        >
                          {supplier.balance > 0 ? money(supplier.balance) : "—"}
                        </td>
                        <td className="hidden w-32 lg:table-cell">
                          <div className="flex items-center gap-2">
                            <Progress
                              value={share}
                              tone={share > 40 ? "danger" : share > 25 ? "warn" : "brand"}
                              className="w-16"
                            />
                            <span className="num text-[11px] text-muted">{pct(share)}</span>
                          </div>
                        </td>
                        <td className="hidden whitespace-nowrap text-[12px] text-muted sm:table-cell">
                          {supplier.lastPaymentAt ? (
                            <>
                              <span className="block">{dateFull(supplier.lastPaymentAt)}</span>
                              <span className="block text-[11px]">{ago(supplier.lastPaymentAt)}</span>
                            </>
                          ) : (
                            "Never"
                          )}
                        </td>
                        <td>
                          <Badge tone={agingTone(supplier)}>{agingLabel(supplier)}</Badge>
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {supplier.balance > 0 && (
                              <>
                                <button
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    setPayFor(supplier);
                                  }}
                                  className="rounded-md p-1.5 text-muted transition hover:bg-brand-50 hover:text-brand-600"
                                  aria-label={`Pay ${supplier.name}`}
                                  title={`Pay ${supplier.name}`}
                                >
                                  <HandCoins size={15} />
                                </button>
                                <button
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    setRemindFor(supplier);
                                  }}
                                  className="rounded-md p-1.5 text-muted transition hover:bg-brand-50 hover:text-brand-600"
                                  aria-label={`WhatsApp reminder for ${supplier.name}`}
                                  title={`WhatsApp reminder for ${supplier.name}`}
                                >
                                  <MessageCircle size={15} />
                                </button>
                              </>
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
            <CardHeader title="Aging" subtitle="Oldest unpaid purchase per supplier" />
            <CardBody className="space-y-3">
              {payable > 0 ? (
                <>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-[#F1EFE9]">
                    {segments.map((segment) => (
                      <div
                        key={segment.key}
                        style={{
                          width: `${(segment.value / Math.max(payable, 1)) * 100}%`,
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
                  No supplier balances outstanding.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Payment priorities"
              action={
                <Badge tone={withBalance.length > 0 ? "warn" : "success"}>
                  {withBalance.length > 0 ? `${withBalance.length} open` : "All clear"}
                </Badge>
              }
            />
            <CardBody className="space-y-3">
              {oldest ? (
                <div className="rounded-lg bg-brand-50/70 px-3 py-2.5 text-[12px] text-brand-600">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em]">
                    <Clock size={13} /> Oldest balance
                  </div>
                  <p className="mt-1 text-[13px] font-semibold">{oldest.name}</p>
                  <p className="num mt-0.5 text-[11.5px] text-brand-600/90">
                    {money(oldest.balance)} · {agingDays(oldest)} days old
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[11.5px]">Due {dateFull(dueDateFor(oldest))}</span>
                    <Button variant="subtle" size="sm" onClick={() => setRemindFor(oldest)}>
                      <MessageCircle size={14} /> Remind
                    </Button>
                  </div>
                </div>
              ) : null}

              {largest ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-muted">Largest balance</p>
                    <p className="truncate text-[13px] font-medium">{largest.name}</p>
                    <p className="num text-[11.5px] text-muted">{money(largest.balance)}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setPayFor(largest)}>
                    <HandCoins size={14} /> Pay
                  </Button>
                </div>
              ) : null}

              {withBalance.length === 0 && (
                <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-[12.5px] text-muted">
                  Every supplier account is settled.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Reconciliation"
              subtitle="Supplier balances vs unpaid invoices"
              action={
                <Badge tone={payable === unpaidPurchaseTotal ? "success" : "danger"}>
                  {payable === unpaidPurchaseTotal ? "Reconciled" : "Check"}
                </Badge>
              }
            />
            <CardBody className="space-y-2 text-[12.5px]">
              <div className="flex justify-between">
                <span className="text-muted">Total payable</span>
                <span className="num font-medium">{money(payable)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Unpaid purchases</span>
                <span className="num font-medium">{money(unpaidPurchaseTotal)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-2">
                <span className="text-muted">Open invoices</span>
                <span className="num font-medium">{openInvoices}</span>
              </div>
              <p className="text-[11.5px] leading-relaxed text-muted">
                Total payable is the unpaid part of the {openInvoices} open purchase invoices.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>

      <SupplierLedgerSheet
        key={ledgerFor?.id}
        supplier={ledgerFor}
        purchases={
          ledgerFor ? purchases.filter((purchase) => purchase.supplierId === ledgerFor.id) : []
        }
        open={ledgerOpen}
        onClose={() => setLedgerOpen(false)}
        onPayment={() => {
          setLedgerOpen(false);
          setPayFor(ledgerFor);
        }}
        onRemind={() => {
          setLedgerOpen(false);
          setRemindFor(ledgerFor);
        }}
      />

      <PaymentModal
        key={payFor?.id}
        open={Boolean(payFor)}
        onClose={() => setPayFor(null)}
        partyName={payFor?.name ?? ""}
        balance={payFor?.balance ?? 0}
        kind="supplier"
      />

      <WhatsAppModal
        open={Boolean(remindFor)}
        onClose={() => setRemindFor(null)}
        phone={remindFor?.phone ?? ""}
        message={remindFor ? reminderMessage(remindFor) : ""}
      />
    </>
  );
}
