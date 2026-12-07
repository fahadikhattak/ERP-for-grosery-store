"use client";

import { CategoryManager, ExpenseModal } from "@/components/popups/expense";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { SearchInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { byType, expensesTotal, sum } from "@/lib/calc";
import { dateFull, daysAgo, money, pct } from "@/lib/format";
import { EXPENSE_CATEGORIES, EXPENSE_TYPE_LABEL, expenses, paidFromName } from "@/lib/mock";
import type { Expense, ExpenseType, PaidFrom } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Home,
  MoreHorizontal,
  Plus,
  Receipt,
  RefreshCw,
  SearchX,
  Store,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

const TYPE_ORDER: ExpenseType[] = ["home", "shop", "other"];

/**
 * Mock dates are relative to today, so the prototype's "month" is a rolling
 * 30-day window. Swap this for a real calendar month when the API is wired in.
 */
const PERIOD_DAYS = 30;

/** Monthly budget plan for the prototype; replace with Settings when persisted. */
const BUDGETS: Record<ExpenseType, number> = {
  home: 6000000,
  shop: 7000000,
  other: 1000000,
};

const typeInfo = {
  home: { icon: Home, color: "text-info", bg: "bg-info/10" },
  shop: { icon: Store, color: "text-brand-600", bg: "bg-brand-50" },
  other: { icon: MoreHorizontal, color: "text-warn", bg: "bg-warn/10" },
};

type TabValue = "all" | ExpenseType;

export default function ExpensesPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [localExpenses, setLocalExpenses] = useState<Expense[]>([]);
  const [customCategories, setCustomCategories] = useState<Record<ExpenseType, string[]>>({
    home: [],
    shop: [],
    other: [],
  });

  const { periodStart, periodEnd, previousStart } = useMemo(
    () => ({
      periodStart: daysAgo(PERIOD_DAYS - 1),
      periodEnd: daysAgo(0),
      previousStart: daysAgo(PERIOD_DAYS * 2 - 1),
    }),
    [],
  );

  // Keep the date inputs aligned with the summary cards on first render.
  const [dateFrom, setDateFrom] = useState(periodStart);
  const [dateTo, setDateTo] = useState(periodEnd);

  const allExpenses = useMemo(() => [...localExpenses, ...expenses], [localExpenses]);
  const categories = useMemo<Record<ExpenseType, string[]>>(
    () => ({
      home: Array.from(new Set([...EXPENSE_CATEGORIES.home, ...customCategories.home])),
      shop: Array.from(new Set([...EXPENSE_CATEGORIES.shop, ...customCategories.shop])),
      other: Array.from(new Set([...EXPENSE_CATEGORIES.other, ...customCategories.other])),
    }),
    [customCategories],
  );

  const monthExpenses = useMemo(
    () =>
      allExpenses.filter((expense) => {
        const day = expense.date.slice(0, 10);
        return day >= periodStart && day <= periodEnd;
      }),
    [allExpenses, periodStart, periodEnd],
  );

  const previousExpenses = useMemo(
    () =>
      allExpenses.filter((expense) => {
        const day = expense.date.slice(0, 10);
        return day >= previousStart && day < periodStart;
      }),
    [allExpenses, previousStart, periodStart],
  );

  const totals = useMemo(() => expensesTotal(monthExpenses), [monthExpenses]);
  const prevTotals = useMemo(() => expensesTotal(previousExpenses), [previousExpenses]);
  const allTotal = totals.all;
  const homeShare = (totals.home / Math.max(allTotal, 1)) * 100;

  const homeSources = useMemo(() => {
    const map = new Map<PaidFrom, number>();
    for (const expense of monthExpenses) {
      if (expense.type !== "home") continue;
      map.set(expense.paidFrom, (map.get(expense.paidFrom) ?? 0) + expense.amount);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [monthExpenses]);

  const homeCount = monthExpenses.filter((expense) => expense.type === "home").length;

  const recurring = useMemo(
    () =>
      monthExpenses
        .filter((expense) => expense.recurring)
        .slice()
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [monthExpenses],
  );
  const recurringTotal = sum(recurring.map((expense) => expense.amount));

  const baseRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allExpenses.filter((expense) => {
      const day = expense.date.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      if (
        term &&
        !expense.category.toLowerCase().includes(term) &&
        !(expense.note ?? "").toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [allExpenses, search, dateFrom, dateTo]);

  const counts = useMemo(
    () => ({
      all: baseRows.length,
      home: byType(baseRows, "home").length,
      shop: byType(baseRows, "shop").length,
      other: byType(baseRows, "other").length,
    }),
    [baseRows],
  );

  const rows = useMemo(() => {
    const list = tab === "all" ? baseRows : byType(baseRows, tab);
    return list
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1));
  }, [baseRows, tab]);

  const rowsTotal = sum(rows.map((expense) => expense.amount));
  const filtersActive = Boolean(
    search.trim() || dateFrom !== periodStart || dateTo !== periodEnd,
  );

  function resetFilters() {
    setSearch("");
    setDateFrom(periodStart);
    setDateTo(periodEnd);
  }

  function changeTab(value: string) {
    setTab(value as TabValue);
  }

  const activeLabel = tab === "all" ? "expenses" : `${EXPENSE_TYPE_LABEL[tab].toLowerCase()} expenses`;
  const emptyTitle = filtersActive
    ? "No expenses match these filters"
    : `No ${activeLabel} in this period`;

  return (
    <>
      <PageHeader
        title="Expenses"
        subtitle="Home drawings, shop costs and other spending — three separate books."
        actions={
          <>
            <Button variant="secondary" onClick={() => setCategoriesOpen(true)}>
              <Receipt size={15} /> Categories
            </Button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus size={15} /> Add expense
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        {TYPE_ORDER.map((type) => {
          const info = typeInfo[type];
          const Icon = info.icon;
          const amount = totals[type];
          const prev = prevTotals[type];
          const change = prev > 0 ? ((amount - prev) / prev) * 100 : null;
          const share = (amount / Math.max(allTotal, 1)) * 100;
          const usage = (amount / BUDGETS[type]) * 100;
          const remaining = BUDGETS[type] - amount;
          const active = tab === type;

          return (
            <button
              key={type}
              type="button"
              aria-pressed={active}
              onClick={() => setTab(active ? "all" : type)}
              className={cn(
                "card w-full text-left transition hover:border-brand-200",
                active && "border-brand-500/40 ring-2 ring-brand-500/15",
              )}
            >
              <CardBody className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg", info.bg, info.color)}>
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold">{EXPENSE_TYPE_LABEL[type]} expenses</p>
                      <p className="text-[11.5px] text-muted">
                        {active ? "Viewing · " : ""}Month to date · 30-day view
                      </p>
                    </div>
                  </div>
                  {change === null ? (
                    <Badge tone={amount > 0 ? "warn" : "neutral"}>{amount > 0 ? "New" : "No change"}</Badge>
                  ) : (
                    <Badge tone={change > 0 ? "warn" : change < 0 ? "success" : "neutral"}>
                      {change > 0 ? <TrendingUp size={12} /> : change < 0 ? <TrendingDown size={12} /> : null}
                      {change > 0 ? "+" : ""}
                      {pct(change, Math.abs(change) < 10 ? 1 : 0)}
                    </Badge>
                  )}
                </div>

                <div>
                  <p className="num text-[24px] font-semibold tracking-[-0.02em]">{money(amount)}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    {pct(share, share < 10 ? 1 : 0)} of all spending · prev. 30d {money(prev)}
                  </p>
                </div>

                <div>
                  <div className="mb-1 flex justify-between gap-2 text-[11px] text-muted">
                    <span>Budget {money(BUDGETS[type])}</span>
                    <span className={cn("num", usage > 100 && "font-medium text-danger")}>{pct(usage)} used</span>
                  </div>
                  <Progress value={usage} tone={usage > 100 ? "danger" : usage > 80 ? "warn" : "brand"} />
                  <p className={cn("mt-1 text-[11px]", remaining < 0 ? "text-danger" : "text-muted")}>
                    {remaining >= 0 ? `${money(remaining)} left this month` : `${money(-remaining)} over budget`}
                  </p>
                </div>
              </CardBody>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-col gap-3 border-b border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs
                options={[
                  { value: "all", label: "All", count: counts.all },
                  { value: "home", label: "Home", count: counts.home },
                  { value: "shop", label: "Shop", count: counts.shop },
                  { value: "other", label: "Other", count: counts.other },
                ]}
                value={tab}
                onChange={changeTab}
              />
              <div className="flex items-center gap-2">
                <span className="num text-[12.5px] text-muted">Total {money(rowsTotal)}</span>
                {filtersActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-10"
                    onClick={resetFilters}
                    aria-label="Reset search and date filters"
                  >
                    <X size={14} /> Reset
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <SearchInput
                className="sm:col-span-2"
                placeholder="Search category or note…"
                aria-label="Search expenses by category or note"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted">
                  From
                </span>
                <input
                  type="date"
                  className="input pl-14"
                  aria-label="From date"
                  max={dateTo || undefined}
                  value={dateFrom}
                  onChange={(event) => setDateFrom(event.target.value)}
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
                  min={dateFrom || undefined}
                  value={dateTo}
                  onChange={(event) => setDateTo(event.target.value)}
                />
              </div>
            </div>
          </div>

          {rows.length === 0 ? (
            <EmptyState
              icon={filtersActive ? SearchX : Receipt}
              title={emptyTitle}
              description={
                filtersActive
                  ? "Try a different category, note or date range."
                  : "Add an expense to start this book."
              }
              action={
                filtersActive ? (
                  <Button
                    variant="secondary"
                    onClick={resetFilters}
                    aria-label="Reset search and date filters"
                  >
                    <X size={14} /> Reset filters
                  </Button>
                ) : (
                  <Button variant="primary" onClick={() => setAddOpen(true)}>
                    <Plus size={15} /> Add expense
                  </Button>
                )
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Subcategory</th>
                      <th className="hidden sm:table-cell">Paid from</th>
                      <th className="text-right">Amount</th>
                      <th className="hidden md:table-cell">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((expense) => (
                      <tr key={expense.id}>
                        <td className="whitespace-nowrap text-[12px] text-muted">{dateFull(expense.date)}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="text-[12.5px]">{expense.category}</span>
                            {expense.recurring && (
                              <RefreshCw size={11} className="shrink-0 text-muted" aria-label="Recurring" />
                            )}
                          </div>
                          {tab === "all" && (
                            <p className="mt-0.5 text-[11px] text-muted">{EXPENSE_TYPE_LABEL[expense.type]}</p>
                          )}
                        </td>
                        <td className="hidden text-[12px] text-muted sm:table-cell">
                          {expense.paidFrom === "owner" ? (
                            <Badge tone="info">{paidFromName(expense.paidFrom)}</Badge>
                          ) : (
                            paidFromName(expense.paidFrom)
                          )}
                        </td>
                        <td className="num text-right text-[12.5px] font-medium">{money(expense.amount)}</td>
                        <td
                          className="hidden max-w-[220px] truncate text-[12px] text-muted md:table-cell"
                          title={expense.note}
                        >
                          {expense.note ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[11.5px] text-muted">
                <span>
                  {rows.length} {rows.length === 1 ? "entry" : "entries"} shown
                  {tab !== "all" ? ` · ${EXPENSE_TYPE_LABEL[tab]}` : ""}
                </span>
                <span className="num">Total {money(rowsTotal)}</span>
              </div>
            </>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Owner drawings"
              subtitle="Money taken home this month"
              action={<Badge tone="info">Not shop profit</Badge>}
            />
            <CardBody className="space-y-3">
              <div>
                <p className="num text-[24px] font-semibold tracking-[-0.02em] text-info">{money(totals.home)}</p>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  {pct(homeShare, homeShare < 10 ? 1 : 0)} of all spending · {homeCount}{" "}
                  {homeCount === 1 ? "entry" : "entries"}
                </p>
              </div>

              <div className="space-y-1.5 rounded-lg bg-paper/70 px-3 py-2.5">
                {homeSources.length === 0 ? (
                  <p className="text-[12px] text-muted">No home expenses in this period.</p>
                ) : (
                  homeSources.map(([source, value]) => (
                    <div key={source} className="flex items-center justify-between gap-3 text-[12px]">
                      <span className="truncate text-muted">{paidFromName(source)}</span>
                      <span className="num font-medium">{money(value)}</span>
                    </div>
                  ))
                )}
              </div>

              <p className="text-[11.5px] leading-relaxed text-muted">
                Home money is not a shop expense. Shop profit is calculated before drawings; bachat subtracts them.
              </p>

              <Button variant="ghost" size="sm" className="h-10 w-full" onClick={() => setTab("home")}>
                <Home size={14} /> View home expenses
              </Button>
            </CardBody>
          </Card>

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => toast("Monthly expense report will connect to the backend later.", "info")}
          >
            <Receipt size={15} /> Expense report
          </Button>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Recurring this month"
          subtitle="Fixed costs that repeat every month"
          action={<Badge tone="outline">{recurring.length}</Badge>}
        />
        {recurring.length === 0 ? (
          <p className="px-4 py-5 text-[12.5px] text-muted">No recurring expenses recorded in this period.</p>
        ) : (
          <div
            className="flex gap-3 overflow-x-auto p-4"
            tabIndex={0}
            aria-label="Recurring expenses"
          >
            {recurring.map((expense) => (
              <div
                key={expense.id}
                className="min-w-[180px] rounded-lg border border-line bg-paper/50 px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[12.5px] font-medium">{expense.category}</p>
                  <RefreshCw size={12} className="shrink-0 text-muted" />
                </div>
                <p className="mt-0.5 truncate text-[11px] text-muted">
                  {EXPENSE_TYPE_LABEL[expense.type]} · {paidFromName(expense.paidFrom)}
                </p>
                <p className="num mt-1.5 text-[13px] font-semibold">{money(expense.amount)}</p>
              </div>
            ))}
            <div className="min-w-[160px] rounded-lg bg-brand-50 px-3 py-2.5 text-brand-600">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em]">Fixed total</p>
              <p className="num mt-1.5 text-[16px] font-semibold">{money(recurringTotal)}</p>
              <p className="text-[11px]">per month</p>
            </div>
          </div>
        )}
      </Card>

      <ExpenseModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        defaultType={tab === "all" ? "shop" : tab}
        categories={categories}
        onSaved={(expense) => {
          setLocalExpenses((current) => [expense, ...current]);
          if (tab !== "all") setTab(expense.type);
        }}
      />
      <CategoryManager
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        categories={categories}
        expenses={allExpenses}
        onAddCategory={(type, name) =>
          setCustomCategories((current) => ({ ...current, [type]: [...current[type], name] }))
        }
      />
    </>
  );
}
