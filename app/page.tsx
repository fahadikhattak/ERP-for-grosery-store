"use client";

import { AreaChart, HBars } from "@/components/charts/charts";
import { InvoiceSheet, paymentLabel, statusTone } from "@/components/popups/detail";
import { CashCountModal } from "@/components/popups/money";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { Tooltip } from "@/components/ui/tooltip";
import {
  aging,
  cashExpensesOn,
  committeeStats,
  expectedCash,
  expensesTotal,
  moneyModel,
  seriesWindow,
  stockStatus,
  sum,
  topItems,
  windowTotals,
} from "@/lib/calc";
import { compact, dateShort, daysBetween, daysUntil, money, pct, timeShort } from "@/lib/format";
import {
  accounts,
  batches,
  cashSessions,
  committees,
  customers,
  dailySeries,
  expenses,
  expectedCounterCash,
  items,
  membersOf,
  receipts,
  recentSales,
  sales,
  transfers,
} from "@/lib/mock";
import { OPENING_CASH } from "@/lib/mock/accounts";
import type { Sale } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarClock,
  ChevronRight,
  HandCoins,
  Package,
  PiggyBank,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function DashboardPage() {
  const [invoice, setInvoice] = useState<Sale | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [countOpen, setCountOpen] = useState(false);

  const window30 = seriesWindow(dailySeries, 30);
  const prev30 = dailySeries.slice(dailySeries.length - 60, dailySeries.length - 30);
  const totals = windowTotals(window30);
  const prevTotals = windowTotals(prev30);

  const window7 = seriesWindow(dailySeries, 7);
  const weekTotals = windowTotals(window7);

  const recentExpenses = expenses.filter((expense) => expense.date >= window30[0].date);
  const expenseTotals = expensesTotal(recentExpenses);
  const model = moneyModel({
    sales: totals.sales,
    cost: totals.cost,
    shopExpenses: expenseTotals.shop,
    otherExpenses: expenseTotals.other,
    homeExpenses: expenseTotals.home,
  });

  const today = dailySeries[dailySeries.length - 1];
  const yesterday = dailySeries[dailySeries.length - 2];
  const salesDelta = yesterday.sales ? ((today.sales - yesterday.sales) / yesterday.sales) * 100 : 0;
  const salesGrowth = prevTotals.sales ? ((totals.sales - prevTotals.sales) / prevTotals.sales) * 100 : 0;

  const cash = accounts.find((account) => account.id === "cash")!;
  const receivable = sum(customers.map((customer) => customer.balance));
  const lowStock = items.filter((item) => stockStatus(item) !== "in");
  const expiring = batches
    .filter((batch) => daysUntil(batch.expiry) <= 7 && daysUntil(batch.expiry) >= 0)
    .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry));
  const agingBuckets = aging(customers);
  const overdue = agingBuckets.d30 + agingBuckets.d60 + agingBuckets.d90;
  const overdueCustomers = customers.filter((customer) => {
    if (customer.balance <= 0) return false;
    return customer.lastPaymentAt ? daysBetween(customer.lastPaymentAt) > 30 : true;
  }).length;
  const best = topItems(sales, 5);

  const committeeRows = committees.map((entry) => ({
    entry,
    stats: committeeStats(entry, membersOf(entry.id)),
  }));
  const committeeDues = sum(committeeRows.map(({ entry, stats }) => stats.monthPending * entry.installment));
  const committeePendingMembers = sum(committeeRows.map(({ stats }) => stats.monthPending));

  const todayKey = today.date;
  const cashExpensesToday = cashExpensesOn(expenses, todayKey);
  const receiptsToday = sum(
    receipts
      .filter((receipt) => receipt.date.slice(0, 10) === todayKey && receipt.method === "cash")
      .map((receipt) => receipt.amount),
  );
  const transfersInToday = sum(
    transfers
      .filter((transfer) => transfer.date.slice(0, 10) === todayKey && transfer.to === "cash")
      .map((transfer) => transfer.amount),
  );
  const transfersOutToday = sum(
    transfers
      .filter((transfer) => transfer.date.slice(0, 10) === todayKey && transfer.from === "cash")
      .map((transfer) => transfer.amount),
  );
  const transferNetToday = transfersInToday - transfersOutToday;
  const expectedInDrawer = expectedCash({
    opening: OPENING_CASH,
    cashSales: today.cash,
    receipts: receiptsToday,
    cashExpenses: cashExpensesToday,
    transfersIn: transfersInToday,
    transfersOut: transfersOutToday,
  });

  const trend = window7.map((day) => ({
    label: dateShort(day.date),
    value: day.sales,
    meta: money(day.sales),
  }));

  const moneyStory = [
    {
      label: "Sales",
      value: totals.sales,
      hint: `${totals.bills} bills`,
      formula: "Sales = every bill's total in the last 30 days.",
    },
    {
      label: "Gross profit",
      value: model.grossProfit,
      hint: `${totals.sales ? pct((model.grossProfit / totals.sales) * 100, 1) : "0.0%"} margin`,
      formula: "Gross profit = Sales − Cost of goods sold.",
    },
    {
      label: "Shop net",
      value: model.shopNet,
      hint: "after shop costs",
      formula: "Shop net = Gross profit − Shop expenses − Other expenses.",
    },
    {
      label: "Home drawings",
      value: expenseTotals.home,
      hint: "owner's drawings",
      formula: "Home drawings = home expenses paid in the last 30 days. They reduce cash but stay apart from shop profit.",
    },
    {
      label: "Bachat",
      value: model.bachat,
      hint: "after home drawings",
      accent: true,
      formula: "Bachat = Shop net − Home drawings.",
    },
    {
      label: "Cash in hand",
      value: cash.balance,
      hint: "counter galla",
      formula: "Cash in hand = Opening galla + Cash sales + Udhaar receipts − Cash expenses ± Transfers.",
    },
  ];

  const breakdown = [
    { label: "Cost of goods", value: totals.cost, color: "#B9B3A6" },
    { label: "Shop", value: expenseTotals.shop, color: "#2563A8" },
    { label: "Home", value: expenseTotals.home, color: "#B7791F" },
    { label: "Other", value: expenseTotals.other, color: "#8A6D3B" },
    { label: "Bachat", value: Math.max(model.bachat, 0), color: "#0F6B4F" },
  ];

  const expiringNames = expiring
    .slice(0, 2)
    .map((batch) => items.find((item) => item.id === batch.itemId)?.name ?? "Item")
    .join(", ");

  const attention = [
    {
      key: "expiry",
      icon: CalendarClock,
      tone: "warn" as const,
      title: expiring.length ? `${expiring.length} batches expiring in 7 days` : "No batches expiring in 7 days",
      detail: expiring.length
        ? `${expiringNames}${expiring.length > 2 ? ` +${expiring.length - 2}` : ""} · earliest in ${daysUntil(expiring[0].expiry)} days`
        : "Expiry list is clear — check new stock on arrival.",
      href: "/items",
      label: "Expiry",
    },
    {
      key: "low-stock",
      icon: Package,
      tone: "danger" as const,
      title: `${lowStock.length} items below reorder`,
      detail: lowStock.length
        ? `${lowStock
            .slice(0, 2)
            .map((item) => item.name)
            .join(", ")}${lowStock.length > 2 ? ` +${lowStock.length - 2}` : ""}`
        : "All items are above their reorder level.",
      href: "/items",
      label: "Stock",
    },
    {
      key: "udhaar",
      icon: HandCoins,
      tone: "info" as const,
      title: `${money(overdue)} udhaar 30+ days`,
      detail: `${overdueCustomers} customers with no payment for 30+ days`,
      href: "/udhaar",
      label: "Recovery",
    },
    {
      key: "committee",
      icon: PiggyBank,
      tone: "warn" as const,
      title: `${money(committeeDues)} committee dues`,
      detail: `${committeePendingMembers} members pending this month across ${committees.length} committees`,
      href: "/committees",
      label: "Committees",
    },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="What sold, what it earned, and where the money went."
        actions={
          <>
            <Link href="/pos">
              <Button variant="secondary">
                <ShoppingBag size={15} /> New sale
              </Button>
            </Link>
            <Button variant="primary" onClick={() => setCountOpen(true)}>
              <Banknote size={15} /> Count cash
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Money story"
            subtitle="Last 30 days, from the counter to your pocket."
            action={<Badge tone="brand">{pct(salesGrowth, 1)} vs previous</Badge>}
          />
          <CardBody className="p-0">
            <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3">
              {moneyStory.map((item) => (
                <div key={item.label} className="bg-white p-4">
                  <Tooltip label={item.formula} className="w-full">
                    <span
                      className={cn(
                        "kpi-label cursor-help border-b border-dotted border-muted/40 pb-px",
                        item.accent && "text-brand-600",
                      )}
                    >
                      {item.label}
                    </span>
                  </Tooltip>
                  <p
                    className={cn(
                      "num mt-1.5 text-[20px] font-semibold tracking-[-0.02em]",
                      item.accent ? "text-brand-600" : "text-ink",
                    )}
                  >
                    {money(item.value)}
                  </p>
                  <p className="mt-1 text-[11.5px] text-muted">{item.hint}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-line px-4 py-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Where each rupee went</p>
                <span className="text-[11px] text-muted">out of {money(totals.sales)}</span>
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-[#F1EFE9]">
                {breakdown.map((segment) => (
                  <div
                    key={segment.label}
                    style={{ width: `${(segment.value / Math.max(totals.sales, 1)) * 100}%`, backgroundColor: segment.color }}
                    title={`${segment.label}: ${money(segment.value)}`}
                  />
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[11px] text-muted">
                {breakdown.map((segment) => (
                  <span key={segment.label} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: segment.color }} />
                    {segment.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line px-4 py-3 text-[11.5px] text-muted">
              <span className="font-medium text-ink">Money moved out</span>
              <span>Shop {money(expenseTotals.shop)}</span>
              <span>Home {money(expenseTotals.home)}</span>
              <span>Other {money(expenseTotals.other)}</span>
              <Link href="/expenses" className="ml-auto flex items-center gap-1 font-medium text-brand-600">
                Expenses <ArrowRight size={12} />
              </Link>
            </div>
            <p className="border-t border-line px-4 py-3 text-[12px] text-muted">
              <span className="font-medium text-ink">Money story:</span> sales of {money(totals.sales)} left{" "}
              {money(model.bachat)} bachat after cost of goods, {money(expenseTotals.shop + expenseTotals.other)} shop
              costs and {money(expenseTotals.home)} home drawings, with {money(cash.balance)} still in the counter.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Counter cash"
            subtitle={`Galla opened ${timeShort(cashSessions[0].openedAt)}`}
            action={<Badge tone="success" dot>Open</Badge>}
          />
          <CardBody className="space-y-3">
            <div>
              <p className="num text-[26px] font-semibold tracking-[-0.02em]">{money(cash.balance)}</p>
              <p className="mt-0.5 text-[11.5px] text-muted">
                Cash account balance · expected {money(expectedCounterCash)}
              </p>
            </div>
            <div className="space-y-1.5 rounded-lg bg-paper/80 p-3 text-[12px]">
              <Row
                label="Opening cash"
                value={money(OPENING_CASH)}
                formula="Opening cash = cash left in the galla when the counter opened."
              />
              <Row
                label="Cash sales today"
                value={`+ ${money(today.cash)}`}
                tone="good"
                formula="Cash sales = today's bills paid in cash."
              />
              <Row
                label="Udhaar receipts"
                value={`+ ${money(receiptsToday)}`}
                tone="good"
                formula="Udhaar receipts = cash received from customers against their khata today."
              />
              <Row
                label="Paid from counter"
                value={`− ${money(cashExpensesToday)}`}
                tone="danger"
                formula="Paid from counter = today's shop, home and other expenses paid from cash."
              />
              <Row
                label="Transfers (net)"
                value={`${transferNetToday >= 0 ? "+" : "−"} ${money(Math.abs(transferNetToday))}`}
                tone={transferNetToday >= 0 ? "good" : "danger"}
                formula="Transfers = money moved into cash from bank or wallets minus money moved out of cash."
              />
              <Row
                label="Expected in drawer"
                value={money(expectedInDrawer)}
                strong
                formula="Expected cash = Opening galla + Cash sales + Udhaar receipts − Cash expenses ± Transfers."
              />
            </div>
            <Button variant="secondary" className="w-full" onClick={() => setCountOpen(true)}>
              <Banknote size={15} /> Count cash
            </Button>
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          label="Today's sales"
          value={money(today.sales)}
          hint={
            <span className={salesDelta >= 0 ? "text-good" : "text-danger"}>
              {salesDelta >= 0 ? "+" : ""}
              {pct(salesDelta, 1)} vs yesterday
            </span>
          }
          icon={TrendingUp}
        />
        <Stat label="Bills today" value={String(today.bills)} hint={`Average bill ${money(today.sales / Math.max(today.bills, 1))}`} icon={ReceiptText} tone="info" />
        <Stat
          label="Udhaar outstanding"
          value={money(receivable)}
          hint={`${money(overdue)} older than 30 days`}
          icon={HandCoins}
          tone={overdue > 0 ? "warn" : "neutral"}
        />
        <Stat
          label="Low stock"
          value={String(lowStock.length)}
          hint={`${items.filter((item) => stockStatus(item) === "out").length} out of stock`}
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="7-day sales"
            subtitle="Daily takings, last 7 days"
            action={
              <div className="flex items-center gap-3 text-[11.5px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-brand-500" /> Sales
                </span>
                <span className="num hidden sm:inline">{compact(weekTotals.sales)} total</span>
              </div>
            }
          />
          <CardBody className="pt-4">
            <AreaChart data={trend} id="dashboard-sales" height={196} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Top 5 items"
            subtitle="By revenue, recent bills"
            action={
              <Link href="/reports" className="text-[12px] font-medium text-brand-600">
                Reports
              </Link>
            }
          />
          <CardBody>
            <HBars
              data={best.map((item, index) => ({
                label: item.name,
                value: item.revenue,
                color: ["#0F6B4F", "#2E8A6B", "#2563A8", "#B7791F", "#B9B3A6"][index],
              }))}
              format={(value) => money(value)}
            />
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Needs attention" subtitle="Fix these today" />
          <div className="divide-y divide-line">
            {attention.map((entry) => {
              const Icon = entry.icon;
              return (
                <Link
                  key={entry.key}
                  href={entry.href}
                  className="flex items-start gap-3 px-4 py-3 transition hover:bg-brand-50/40"
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                      entry.tone === "warn" && "bg-warn/10 text-warn",
                      entry.tone === "danger" && "bg-danger/10 text-danger",
                      entry.tone === "info" && "bg-info/10 text-info",
                    )}
                  >
                    <Icon size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{entry.title}</span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-muted">{entry.detail}</span>
                  </span>
                  <ChevronRight size={15} className="mt-1 shrink-0 text-muted" />
                </Link>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent invoices"
            subtitle="Latest bills at the counter"
            action={
              <Link href="/sales" className="text-[12px] font-medium text-brand-600">
                View all
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th className="hidden sm:table-cell">Time</th>
                  <th>Payment</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.slice(0, 6).map((sale) => (
                  <tr
                    key={sale.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setInvoice(sale);
                      setInvoiceOpen(true);
                    }}
                  >
                    <td className="num text-[12.5px] font-medium">{sale.invoiceNo}</td>
                    <td className="max-w-[150px] truncate text-[12.5px]">{sale.customerName}</td>
                    <td className="hidden whitespace-nowrap text-[12px] text-muted sm:table-cell">{timeShort(sale.date)}</td>
                    <td>
                      <Badge tone="outline">{paymentLabel(sale.payment)}</Badge>
                    </td>
                    <td className="num text-right text-[12.5px] font-medium">{money(sale.total)}</td>
                    <td className="text-right">
                      <Badge tone={statusTone(sale.status)}>{sale.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardBody className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <PiggyBank size={18} />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold">Committee dues</p>
              <p className="text-[11.5px] text-muted">{committees.length} active committees</p>
            </div>
          </div>

          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            {committeeRows.map(({ entry, stats }) => {
              const due = stats.monthPending * entry.installment;
              return (
                <Link
                  key={entry.id}
                  href="/committees"
                  className="rounded-lg border border-line p-3 transition hover:bg-brand-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-[12px] font-medium">
                      <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: entry.color }} />
                      <span className="truncate">{entry.name}</span>
                    </span>
                    <span className="num shrink-0 text-[11.5px] text-muted">
                      {stats.monthCollected}/{entry.members}
                    </span>
                  </div>
                  <p className="num mt-1 text-[14px] font-semibold">{money(due)}</p>
                  <p className="text-[11px] text-muted">due this month</p>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-4 lg:shrink-0">
            <div>
              <p className="kpi-label">Total due</p>
              <p className="num text-[15px] font-semibold text-warn">{money(committeeDues)}</p>
            </div>
            <Link href="/committees">
              <Button variant="secondary">
                Open <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        </CardBody>
      </Card>

      <InvoiceSheet sale={invoice} open={invoiceOpen} onClose={() => setInvoiceOpen(false)} />
      <CashCountModal open={countOpen} onClose={() => setCountOpen(false)} expected={expectedInDrawer} />
    </>
  );
}

function Row({
  label,
  value,
  tone,
  strong,
  formula,
}: {
  label: string;
  value: string;
  tone?: "good" | "danger";
  strong?: boolean;
  formula?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">
        {formula ? (
          <Tooltip label={formula}>
            <span className="cursor-help border-b border-dotted border-muted/40">{label}</span>
          </Tooltip>
        ) : (
          label
        )}
      </span>
      <span
        className={cn(
          "num",
          tone === "good" && "text-good",
          tone === "danger" && "text-danger",
          strong && "font-semibold text-ink",
        )}
      >
        {value}
      </span>
    </div>
  );
}
