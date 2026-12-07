"use client";

import { Donut, Sparkline } from "@/components/charts/charts";
import { CashCountModal, TransferModal } from "@/components/popups/money";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";
import { cashExpensesOn, netPosition, seriesWindow, sum, windowTotals } from "@/lib/calc";
import { dateFull, daysAgo, money, timeShort } from "@/lib/format";
import {
  accountById,
  accounts,
  cashSessions,
  customers,
  dailySeries,
  expenses,
  expectedCounterCash,
  purchases,
  receipts,
  sales,
  suppliers,
  today,
  transfers,
} from "@/lib/mock";
import { OPENING_CASH } from "@/lib/mock/accounts";
import type { Account, AccountId } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Landmark,
  Plus,
  SearchX,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

const accountTone: Record<AccountId, "brand" | "info" | "warn" | "neutral"> = {
  cash: "brand",
  bank: "info",
  jazzcash: "warn",
  easypaisa: "neutral",
};

const accountColor: Record<AccountId, string> = {
  cash: "#0F6B4F",
  bank: "#2563A8",
  jazzcash: "#B7791F",
  easypaisa: "#6B716C",
};

type DayBookEntry = {
  id: string;
  date: string;
  title: string;
  kind: "Sale" | "Expense" | "Transfer" | "Receipt";
  account: AccountId;
  amount: number;
  direction: "in" | "out";
};

function buildDayBook(): DayBookEntry[] {
  const entries: DayBookEntry[] = [];

  for (const sale of sales) {
    if (sale.payment === "udhaar" || sale.status === "void") continue;
    const account: AccountId =
      sale.payment === "cash" ? "cash" : sale.payment === "jazzcash" ? "jazzcash" : "bank";
    entries.push({
      id: `sale-${sale.id}`,
      date: sale.date,
      title: `${sale.invoiceNo} · ${sale.customerName}`,
      kind: "Sale",
      account,
      amount: sale.total,
      direction: "in",
    });
  }

  for (const expense of expenses) {
    if (expense.paidFrom === "owner") continue;
    entries.push({
      id: `exp-${expense.id}`,
      date: `${expense.date.slice(0, 10)}T18:00:00`,
      title: `${expense.category} · ${expense.type}`,
      kind: "Expense",
      account: expense.paidFrom,
      amount: expense.amount,
      direction: "out",
    });
  }

  for (const receipt of receipts) {
    entries.push({
      id: `rcp-${receipt.id}`,
      date: receipt.date,
      title: `Udhaar receipt · ${receipt.note ?? "Payment"}`,
      kind: "Receipt",
      account: receipt.method,
      amount: receipt.amount,
      direction: "in",
    });
  }

  for (const transfer of transfers) {
    entries.push({
      id: `tr-out-${transfer.id}`,
      date: transfer.date,
      title: `Transfer to ${accountById.get(transfer.to)?.name ?? transfer.to}`,
      kind: "Transfer",
      account: transfer.from,
      amount: transfer.amount,
      direction: "out",
    });
    entries.push({
      id: `tr-in-${transfer.id}`,
      date: transfer.date,
      title: `Transfer from ${accountById.get(transfer.from)?.name ?? transfer.from}`,
      kind: "Transfer",
      account: transfer.to,
      amount: transfer.amount,
      direction: "in",
    });
  }

  return entries;
}

export default function AccountsPage() {
  const [tab, setTab] = useState("overview");
  const [transferOpen, setTransferOpen] = useState(false);
  const [countOpen, setCountOpen] = useState(false);
  const [accountFilter, setAccountFilter] = useState<"all" | AccountId>("all");
  const [from, setFrom] = useState(daysAgo(6));
  const [to, setTo] = useState(today.date);

  const totalMoney = sum(accounts.map((account) => account.balance));
  const receivable = sum(customers.map((customer) => customer.balance));
  const payable = sum(suppliers.map((supplier) => supplier.balance));
  const net = netPosition(accounts, receivable, payable);

  const cutoff = daysAgo(29);
  const month = windowTotals(seriesWindow(dailySeries, 30));
  const monthExpenses = sum(
    expenses.filter((expense) => expense.date.slice(0, 10) >= cutoff).map((expense) => expense.amount),
  );
  const purchasesPaid = sum(
    purchases.filter((purchase) => purchase.date.slice(0, 10) >= cutoff).map((purchase) => purchase.paid),
  );
  const moneyOut = monthExpenses + purchasesPaid;
  const moneyIn = month.sales;

  // Today's counter movements, all taken from the shared mocks.
  const todayKey = today.date;
  const cashReceiptsToday = sum(
    receipts
      .filter((receipt) => receipt.date.slice(0, 10) === todayKey && receipt.method === "cash")
      .map((receipt) => receipt.amount),
  );
  const cashExpensesToday = cashExpensesOn(expenses, todayKey);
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
  const expected = expectedCounterCash;

  const lastClosed = cashSessions.find((session) => session.status === "closed" && session.countedCash !== undefined);

  const dayBook = useMemo(() => {
    const filtered = buildDayBook().filter((entry) => {
      const date = entry.date.slice(0, 10);
      if (from && date < from) return false;
      if (to && date > to) return false;
      if (accountFilter !== "all" && entry.account !== accountFilter) return false;
      return true;
    });

    filtered.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    let running = 0;
    const withRunning = filtered.map((entry) => {
      running += entry.direction === "in" ? entry.amount : -entry.amount;
      return { ...entry, balance: running };
    });

    return withRunning.reverse();
  }, [accountFilter, from, to]);

  const dayBookIn = sum(dayBook.filter((entry) => entry.direction === "in").map((entry) => entry.amount));
  const dayBookOut = sum(dayBook.filter((entry) => entry.direction === "out").map((entry) => entry.amount));

  const filtersActive = accountFilter !== "all" || from !== daysAgo(6) || to !== todayKey;

  function clearFilters() {
    setAccountFilter("all");
    setFrom(daysAgo(6));
    setTo(todayKey);
  }

  return (
    <>
      <PageHeader
        title="Accounts & cash"
        subtitle="Every rupee, and exactly where it sits."
        actions={
          <>
            <Button variant="secondary" onClick={() => setTransferOpen(true)}>
              <ArrowLeftRight size={15} /> Transfer
            </Button>
            <Button variant="primary" onClick={() => setCountOpen(true)}>
              <Banknote size={15} /> Count cash
            </Button>
          </>
        }
      />

      <Card>
        <CardBody className="grid grid-cols-2 gap-4 p-4 sm:p-5 lg:grid-cols-4">
          {[
            { label: "Total money", value: totalMoney, hint: "Cash + bank + wallets" },
            { label: "Receivable", value: receivable, hint: "Udhaar given out", tone: "warn" },
            { label: "Payable", value: payable, hint: "Owed to suppliers", tone: "danger" },
            { label: "Net position", value: net, hint: "Money + receivable − payable", tone: "brand" },
          ].map((item, index) => (
            <div
              key={item.label}
              className={cn(index > 0 && "border-line lg:border-l lg:pl-4", index === 2 && "border-t pt-3 lg:border-t-0 lg:pt-0 sm:border-0")}
            >
              <p className="kpi-label">{item.label}</p>
              <p
                className={cn(
                  "num mt-1.5 text-[20px] font-semibold tracking-[-0.02em]",
                  item.tone === "warn" && "text-warn",
                  item.tone === "danger" && "text-danger",
                  item.tone === "brand" && "text-brand-600",
                )}
              >
                {money(item.value)}
              </p>
              <p className="mt-1 text-[11.5px] text-muted">{item.hint}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {accounts.map((account) => {
          const Icon = account.kind === "cash" ? Wallet : account.kind === "bank" ? Landmark : Banknote;
          return (
            <Card key={account.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#F2F0EA] text-muted">
                    <Icon size={16} />
                  </span>
                  <div>
                    <p className="whitespace-nowrap text-[12.5px] font-medium">{account.name}</p>
                    <Badge tone={accountTone[account.id]} className="mt-0.5">
                      {account.kind}
                    </Badge>
                  </div>
                </div>
                <Sparkline values={account.last7} className="w-16" color={accountColor[account.id]} />
              </div>
              <p className="num mt-3 text-[20px] font-semibold tracking-[-0.02em]">{money(account.balance)}</p>
              <p className="mt-0.5 text-[11px] text-muted">
                {account.id === "cash" ? "Galla · counted daily" : "Last 7 days trend"}
              </p>
            </Card>
          );
        })}
      </div>

      <div className="mt-4">
        <Tabs
          options={[
            { value: "overview", label: "Overview" },
            { value: "daybook", label: "Day book" },
            { value: "transfers", label: "Transfers", count: transfers.length },
            { value: "counter", label: "Cash counter" },
          ]}
          value={tab}
          onChange={setTab}
          className="mb-3"
        />

        {tab === "overview" && (
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title="Money in and out" subtitle="Last 30 days" />
              <CardBody className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-good/20 bg-good/5 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-good">
                      <ArrowDownLeft size={13} /> Money in
                    </p>
                    <p className="num mt-1 text-[18px] font-semibold">{money(moneyIn)}</p>
                    <p className="mt-0.5 text-[11px] text-muted">Sales, all payments</p>
                  </div>
                  <div className="rounded-lg border border-danger/20 bg-danger/5 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-danger">
                      <ArrowUpRight size={13} /> Money out
                    </p>
                    <p className="num mt-1 text-[18px] font-semibold">{money(moneyOut)}</p>
                    <p className="mt-0.5 text-[11px] text-muted">Purchases + expenses</p>
                  </div>
                  <div className="rounded-lg border border-line p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Net movement</p>
                    <p className="num mt-1 text-[18px] font-semibold text-brand-600">{money(moneyIn - moneyOut)}</p>
                    <p className="mt-0.5 text-[11px] text-muted">Before udhaar recovery</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <BarRow label="Sales booked" value={moneyIn} max={Math.max(moneyIn, moneyOut)} color="#0F6B4F" />
                  <BarRow label="Purchases paid" value={purchasesPaid} max={Math.max(moneyIn, moneyOut)} color="#2563A8" />
                  <BarRow label="Expenses paid" value={monthExpenses} max={Math.max(moneyIn, moneyOut)} color="#B7791F" />
                </div>

                <div className="flex items-center gap-2 rounded-lg bg-brand-50/70 px-3 py-2 text-[12px] text-brand-600">
                  <ShieldCheck size={14} />
                  Transfers between accounts are not counted as income or expense.
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Where money sits" subtitle="Current balances" />
              <CardBody className="flex flex-col items-center gap-4">
                <Donut
                  data={accounts.map((account) => ({
                    label: account.name,
                    value: account.balance,
                    color: accountColor[account.id],
                  }))}
                  centerTop={money(totalMoney)}
                  centerBottom="Total money"
                />
                <div className="w-full space-y-2">
                  {accounts.map((account) => (
                    <div key={account.id} className="flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-2 text-muted">
                        <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: accountColor[account.id] }} />
                        {account.name}
                      </span>
                      <span className="num font-medium">{money(account.balance)}</span>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </div>
        )}

        {tab === "daybook" && (
          <Card>
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Day book</h2>
                  <p className="mt-0.5 text-[12px] text-muted">
                    Sales, expenses, transfers and udhaar receipts in one running balance.
                  </p>
                </div>
                <Badge tone="outline">
                  {dayBook.length} {dayBook.length === 1 ? "entry" : "entries"}
                </Badge>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <select
                  className="select"
                  aria-label="Filter by account"
                  value={accountFilter}
                  onChange={(event) => setAccountFilter(event.target.value as "all" | AccountId)}
                >
                  <option value="all">All accounts</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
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
                {filtersActive ? (
                  <Button variant="ghost" onClick={clearFilters}>
                    <X size={14} /> Clear filters
                  </Button>
                ) : (
                  <div className="hidden lg:block" />
                )}
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px]">
                <span className="text-muted">
                  In <span className="num font-medium text-good">{money(dayBookIn)}</span>
                </span>
                <span className="text-muted">
                  Out <span className="num font-medium text-danger">{money(dayBookOut)}</span>
                </span>
                <span className="text-muted">
                  Net <span className={cn("num font-medium", dayBookIn - dayBookOut < 0 ? "text-danger" : "text-ink")}>{money(dayBookIn - dayBookOut)}</span>
                </span>
              </div>
            </div>

            {dayBook.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No movements in this range"
                description="Try a different account or widen the dates. New sales, expenses and transfers appear here automatically."
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    <X size={14} /> Reset filters
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th className="hidden sm:table-cell">Account</th>
                      <th className="text-right">In</th>
                      <th className="text-right">Out</th>
                      <th className="text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dayBook.map((entry) => (
                      <tr key={entry.id}>
                        <td className="whitespace-nowrap text-[12px] text-muted">
                          {dateFull(entry.date)}
                          <span className="hidden md:inline"> · {timeShort(entry.date)}</span>
                        </td>
                        <td className="max-w-[260px]">
                          <p className="truncate text-[12.5px]">{entry.title}</p>
                          <p className="text-[11px] text-muted">{entry.kind}</p>
                        </td>
                        <td className="hidden text-[12px] text-muted sm:table-cell">
                          {accountById.get(entry.account)?.name}
                        </td>
                        <td className="num text-right text-[12.5px] text-good">
                          {entry.direction === "in" ? money(entry.amount) : "—"}
                        </td>
                        <td className="num text-right text-[12.5px] text-danger">
                          {entry.direction === "out" ? money(entry.amount) : "—"}
                        </td>
                        <td className={cn("num text-right text-[12.5px] font-medium", entry.balance < 0 && "text-danger")}>
                          {money(entry.balance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {tab === "transfers" && (
          <Card>
            <CardHeader
              title="Transfers"
              subtitle="Moving money between accounts"
              action={
                <Button size="sm" variant="secondary" onClick={() => setTransferOpen(true)}>
                  <Plus size={14} /> New transfer
                </Button>
              }
            />
            <div className="divide-y divide-line">
              {transfers.map((transfer) => (
                <div key={transfer.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-info/10 text-info">
                    <ArrowLeftRight size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">
                      {accountById.get(transfer.from)?.name} → {accountById.get(transfer.to)?.name}
                    </p>
                    <p className="text-[11.5px] text-muted">
                      {dateFull(transfer.date)} · {timeShort(transfer.date)} · {transfer.note}
                    </p>
                  </div>
                  <span className="num text-[13px] font-semibold">{money(transfer.amount)}</span>
                  <Badge tone="info">Transfer</Badge>
                </div>
              ))}
            </div>
            <div className="border-t border-line px-4 py-3 text-[11.5px] text-muted">
              Transfers only move money — they never change profit.
            </div>
          </Card>
        )}

        {tab === "counter" && (
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title="Counter sessions"
                subtitle="Galla open and close, with variance"
                action={
                  <Badge tone={cashSessions.some((session) => session.status === "open") ? "success" : "neutral"} dot>
                    {cashSessions.some((session) => session.status === "open") ? "Open now" : "Closed"}
                  </Badge>
                }
              />
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th className="text-right">Opening</th>
                      <th className="text-right">Expected</th>
                      <th className="text-right">Counted</th>
                      <th className="text-right">Variance</th>
                      <th className="text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cashSessions.map((session) => (
                      <tr key={session.id}>
                        <td className="whitespace-nowrap text-[12px]">
                          {dateFull(session.openedAt)}
                          <span className="ml-1 text-muted">· {timeShort(session.openedAt)}</span>
                        </td>
                        <td className="num text-right text-[12.5px] text-muted">{money(session.openingCash)}</td>
                        <td className="num text-right text-[12.5px]">{money(session.expectedCash)}</td>
                        <td className="num text-right text-[12.5px]">
                          {session.countedCash === undefined ? "—" : money(session.countedCash)}
                        </td>
                        <td
                          className={cn(
                            "num text-right text-[12.5px]",
                            session.variance === undefined || session.variance === 0
                              ? "text-muted"
                              : session.variance > 0
                                ? "text-good"
                                : "text-danger",
                          )}
                        >
                          {session.variance === undefined ? "—" : money(session.variance)}
                        </td>
                        <td className="text-right">
                          <Badge tone={session.status === "open" ? "success" : "neutral"}>
                            {session.status === "open" ? "Open" : "Closed"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-line px-4 py-3 text-[11.5px] text-muted">
                Variance = counted cash − expected cash. Positive is surplus, negative is short.
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Today's counter"
                subtitle={dateFull(todayKey)}
                action={<Badge tone="success" dot>Open</Badge>}
              />
              <CardBody className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-line p-3">
                    <p className="kpi-label">Expected</p>
                    <p className="num mt-1 text-[17px] font-semibold">{money(expected)}</p>
                  </div>
                  <div
                    className={cn(
                      "rounded-lg border p-3",
                      lastClosed?.variance === 0 ? "border-good/30 bg-good/5" : "border-warn/30 bg-warn/5",
                    )}
                  >
                    <p className="kpi-label">Last counted</p>
                    <p className="num mt-1 text-[17px] font-semibold">
                      {lastClosed?.countedCash === undefined ? "—" : money(lastClosed.countedCash)}
                    </p>
                    <p
                      className={cn(
                        "num mt-0.5 text-[11px]",
                        lastClosed?.variance === 0 ? "text-good" : "text-warn",
                      )}
                    >
                      Variance {lastClosed?.variance === undefined ? "—" : money(lastClosed.variance)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 text-[12.5px]">
                  <CounterRow label="Opening cash" value={money(OPENING_CASH)} />
                  <CounterRow label="Cash sales" value={`+ ${money(today.cash)}`} tone="good" />
                  <CounterRow label="Udhaar receipts" value={`+ ${money(cashReceiptsToday)}`} tone="good" />
                  <CounterRow label="Cash expenses" value={`− ${money(cashExpensesToday)}`} tone="danger" />
                  <CounterRow label="Transfers in" value={`+ ${money(transfersInToday)}`} tone="good" />
                  <CounterRow label="Transfers out" value={`− ${money(transfersOutToday)}`} tone="danger" />
                  <div className="flex items-center justify-between border-t border-line pt-2.5" title="Opening + cash sales + udhaar receipts − cash expenses + transfers in − transfers out">
                    <span className="font-medium">Expected in drawer</span>
                    <span className="num text-[16px] font-semibold">{money(expected)}</span>
                  </div>
                </div>

                <Button variant="primary" className="mt-2 w-full" onClick={() => setCountOpen(true)}>
                  <Banknote size={15} /> Count cash now
                </Button>
              </CardBody>
            </Card>
          </div>
        )}
      </div>

      <TransferModal open={transferOpen} onClose={() => setTransferOpen(false)} />
      <CashCountModal open={countOpen} onClose={() => setCountOpen(false)} expected={expected} />
    </>
  );
}

function BarRow({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11.5px]">
        <span className="text-muted">{label}</span>
        <span className="num">{money(value)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#F1EFE9]">
        <div className="h-full rounded-full" style={{ width: `${(value / Math.max(max, 1)) * 100}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function CounterRow({ label, value, tone }: { label: string; value: string; tone?: "good" | "danger" }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">{label}</span>
      <span className={cn("num", tone === "good" && "text-good", tone === "danger" && "text-danger")}>{value}</span>
    </div>
  );
}
