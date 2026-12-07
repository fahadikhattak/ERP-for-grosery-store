"use client";

import { InvoiceSheet, paymentLabel, statusTone } from "@/components/popups/detail";
import { SalesReturnModal } from "@/components/popups/sales-return";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { SearchInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { seriesWindow, windowTotals } from "@/lib/calc";
import { dateFull, dateShort, money, pct, qty, timeShort } from "@/lib/format";
import { customers, dailySeries, sales } from "@/lib/mock";
import type { Sale } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Banknote,
  CreditCard,
  Download,
  ReceiptText,
  RotateCcw,
  SearchX,
  Smartphone,
  TrendingUp,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

const allReturns = sales.filter((sale) => sale.status === "returned");
const cashiers = Array.from(new Set(sales.map((sale) => sale.cashier))).sort();
const customerOptions = [...customers].sort((a, b) => a.name.localeCompare(b.name));

export default function SalesPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState("invoices");
  const [search, setSearch] = useState("");
  const [payment, setPayment] = useState("all");
  const [cashier, setCashier] = useState("all");
  const [customer, setCustomer] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<Sale | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [returnSale, setReturnSale] = useState<Sale | null>(null);
  const [returnOpen, setReturnOpen] = useState(false);

  const today = dailySeries[dailySeries.length - 1];
  const week = windowTotals(seriesWindow(dailySeries, 7));
  const month = windowTotals(seriesWindow(dailySeries, 30));

  const filtersActive = Boolean(
    search.trim() || payment !== "all" || cashier !== "all" || customer !== "all" || from || to,
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sales
      .filter((sale) => {
        if (term && !sale.invoiceNo.toLowerCase().includes(term) && !sale.customerName.toLowerCase().includes(term)) {
          return false;
        }
        if (payment !== "all" && sale.payment !== payment) return false;
        if (cashier !== "all" && sale.cashier !== cashier) return false;
        if (customer === "walk-in" && sale.customerId) return false;
        if (customer !== "all" && customer !== "walk-in" && sale.customerId !== customer) return false;

        const day = sale.date.slice(0, 10);
        if (from && day < from) return false;
        if (to && day > to) return false;
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [search, payment, cashier, customer, from, to]);

  const filteredReturns = filtered.filter((sale) => sale.status === "returned");
  const resultCount = tab === "returns" ? filteredReturns.length : filtered.length;
  const last7 = seriesWindow(dailySeries, 7).slice().reverse();

  function clearFilters() {
    setSearch("");
    setPayment("all");
    setCashier("all");
    setCustomer("all");
    setFrom("");
    setTo("");
  }

  function openReturn(sale: Sale) {
    setReturnSale(sale);
    setReturnOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Sales"
        subtitle="Every bill, every return, and the day-by-day summary."
        actions={
          <>
            <Button variant="secondary" onClick={() => toast("Sales export will connect to the backend later.", "info")}>
              <Download size={15} /> Export
            </Button>
            <Badge tone="success" dot>Counter open</Badge>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Today" value={money(today.sales)} hint={`${today.bills} bills`} icon={ReceiptText} />
        <Stat
          label="Last 7 days"
          value={money(week.sales)}
          hint={`${week.bills} bills · ${money(week.sales / Math.max(week.bills, 1))} avg`}
          icon={TrendingUp}
          tone="info"
        />
        <Stat label="Last 30 days" value={money(month.sales)} hint={`${month.bills} bills`} icon={Banknote} />
        <Stat
          label="Average bill"
          value={money(month.sales / Math.max(month.bills, 1))}
          hint="Across 30 days"
          icon={CreditCard}
          tone="neutral"
        />
      </div>

      <Card className="mt-4">
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              options={[
                { value: "invoices", label: "Invoices", count: sales.length },
                { value: "returns", label: "Returns", count: allReturns.length },
                { value: "daily", label: "Daily summary" },
              ]}
              value={tab}
              onChange={setTab}
            />
            <div className="flex items-center gap-2">
              {(tab === "invoices" || tab === "returns") && (
                <span className="hidden text-[12px] text-muted sm:inline">
                  {resultCount} result{resultCount === 1 ? "" : "s"}
                </span>
              )}
              {filtersActive && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X size={14} /> Clear filters
                </Button>
              )}
            </div>
          </div>

          {(tab === "invoices" || tab === "returns") && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
              <SearchInput
                placeholder="Invoice or customer…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="xl:col-span-2"
              />
              <select
                className="select"
                aria-label="Filter by payment"
                value={payment}
                onChange={(event) => setPayment(event.target.value)}
              >
                <option value="all">All payments</option>
                <option value="cash">Cash</option>
                <option value="jazzcash">JazzCash</option>
                <option value="card">Card</option>
                <option value="udhaar">Udhaar</option>
              </select>
              <select
                className="select"
                aria-label="Filter by cashier"
                value={cashier}
                onChange={(event) => setCashier(event.target.value)}
              >
                <option value="all">All cashiers</option>
                {cashiers.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </select>
              <select
                className="select"
                aria-label="Filter by customer"
                value={customer}
                onChange={(event) => setCustomer(event.target.value)}
              >
                <option value="all">All customers</option>
                <option value="walk-in">Walk-in</option>
                {customerOptions.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted">
                  From
                </span>
                <input
                  type="date"
                  className="input pl-14"
                  aria-label="From date"
                  max={to || undefined}
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted">
                  To
                </span>
                <input
                  type="date"
                  className="input pl-9"
                  aria-label="To date"
                  min={from || undefined}
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {tab === "invoices" &&
          (filtered.length === 0 ? (
            <EmptyState
              icon={filtersActive ? SearchX : ReceiptText}
              title={filtersActive ? "No invoices match these filters" : "No invoices yet"}
              description={
                filtersActive
                  ? "Try clearing one or more filters, or widen the date range."
                  : "Charged bills will appear here as the counter sells."
              }
              action={
                filtersActive ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    <X size={14} /> Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th className="hidden md:table-cell">Qty</th>
                    <th>Payment</th>
                    <th className="text-right">Total</th>
                    <th className="hidden text-right sm:table-cell">Balance</th>
                    <th className="text-right">Status</th>
                    <th className="text-right">Return</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((sale) => {
                    const canReturn = sale.status !== "returned" && sale.status !== "void";
                    return (
                      <tr
                        key={sale.id}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelected(sale);
                          setSheetOpen(true);
                        }}
                      >
                        <td className="num text-[12.5px] font-medium">{sale.invoiceNo}</td>
                        <td className="whitespace-nowrap text-[12px] text-muted">
                          {dateShort(sale.date)} · {timeShort(sale.date)}
                        </td>
                        <td className="max-w-[150px] truncate text-[12.5px]">{sale.customerName}</td>
                        <td className="num hidden text-[12.5px] text-muted md:table-cell">
                          {qty(sale.lines.reduce((count, line) => count + line.qty, 0))}
                        </td>
                        <td>
                          <Badge tone="outline">{paymentLabel(sale.payment)}</Badge>
                        </td>
                        <td className="num text-right text-[12.5px] font-medium">{money(sale.total)}</td>
                        <td
                          className={cn(
                            "num hidden text-right text-[12.5px] sm:table-cell",
                            sale.total > sale.paid ? "text-danger" : "text-muted",
                          )}
                        >
                          {sale.total > sale.paid ? money(sale.total - sale.paid) : "—"}
                        </td>
                        <td className="text-right">
                          <Badge tone={statusTone(sale.status)}>{sale.status}</Badge>
                        </td>
                        <td className="text-right">
                          {canReturn ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-10"
                              aria-label={`Return items from ${sale.invoiceNo}`}
                              title="Return / refund"
                              onClick={(event) => {
                                event.stopPropagation();
                                openReturn(sale);
                              }}
                            >
                              <RotateCcw size={14} />
                              <span className="hidden sm:inline">Return</span>
                            </Button>
                          ) : (
                            <span className="text-[12px] text-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}

        {tab === "returns" &&
          (filteredReturns.length === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title={allReturns.length === 0 ? "No returns recorded" : "No returns match these filters"}
              description={
                allReturns.length === 0
                  ? "When a customer brings an item back, process it from an invoice and it will appear here."
                  : "Try clearing one or more filters, or widen the date range."
              }
              action={
                filtersActive ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    <X size={14} /> Clear filters
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => setTab("invoices")}>
                    Browse invoices
                  </Button>
                )
              }
            />
          ) : (
            <div className="divide-y divide-line">
              {filteredReturns.map((sale) => (
                <div key={sale.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-info/10 text-info">
                    <RotateCcw size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">
                      {sale.invoiceNo} · {sale.customerName}
                    </p>
                    <p className="text-[11.5px] text-muted">
                      {dateFull(sale.date)} · {sale.lines.length} items returned · {sale.cashier}
                    </p>
                  </div>
                  <span className="num text-[13px] font-medium">{money(sale.total)}</span>
                  <Badge tone="info">Refunded to {paymentLabel(sale.payment)}</Badge>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-10"
                    onClick={() => {
                      setSelected(sale);
                      setSheetOpen(true);
                    }}
                  >
                    View
                  </Button>
                </div>
              ))}
            </div>
          ))}

        {tab === "daily" && (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="text-right">Bills</th>
                  <th className="text-right">Sales</th>
                  <th className="text-right">Cash</th>
                  <th className="text-right">JazzCash</th>
                  <th className="text-right">Card</th>
                  <th className="text-right">Udhaar</th>
                </tr>
              </thead>
              <tbody>
                {last7.map((day, index) => (
                  <tr key={day.date}>
                    <td className="text-[12.5px]">
                      {dateFull(day.date)}
                      {index === 0 && <Badge tone="brand" className="ml-2">Today</Badge>}
                    </td>
                    <td className="num text-right text-[12.5px]">{day.bills}</td>
                    <td className="num text-right text-[12.5px] font-medium">{money(day.sales)}</td>
                    <td className="num text-right text-[12.5px] text-muted">{money(day.cash)}</td>
                    <td className="num text-right text-[12.5px] text-muted">{money(day.jazzcash)}</td>
                    <td className="num text-right text-[12.5px] text-muted">{money(day.card)}</td>
                    <td className="num text-right text-[12.5px] text-warn">{money(day.udhaar)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-4 py-3 text-[11.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <Banknote size={13} /> Cash {pct((month.cash / month.sales) * 100)}
          </span>
          <span className="flex items-center gap-1.5">
            <Smartphone size={13} /> JazzCash {pct((month.jazzcash / month.sales) * 100)}
          </span>
          <span className="flex items-center gap-1.5">
            <CreditCard size={13} /> Card {pct((month.card / month.sales) * 100)}
          </span>
          <span className="num ml-auto">30-day revenue {money(month.sales)}</span>
        </div>
      </Card>

      <InvoiceSheet sale={selected} open={sheetOpen} onClose={() => setSheetOpen(false)} />
      <SalesReturnModal sale={returnSale} open={returnOpen} onClose={() => setReturnOpen(false)} />
    </>
  );
}
