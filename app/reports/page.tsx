"use client";

import {
  AreaChart,
  CashFlowLine,
  CHART_COLORS,
  Donut,
  GroupedBars,
  Heatmap,
  HBars,
  Legend,
} from "@/components/charts/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/ui/stat";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import {
  aging,
  busyHours,
  categoryRevenue,
  expensesTotal,
  moneyModel,
  monthlySeries,
  profitByItem,
  seriesWindow,
  spendSplit,
  sum,
  topItems,
  windowTotals,
} from "@/lib/calc";
import { compact, dateFull, dateShort, daysAgo, daysBetween, money, pct } from "@/lib/format";
import { cashSessions, customers, dailySeries, expenses, items, sales } from "@/lib/mock";
import type { Item, Sale } from "@/lib/types";
import { Download, PiggyBank, ReceiptText, SearchX, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";

type Preset = "today" | "week" | "month" | "custom";

const PRESETS: { value: Preset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "custom", label: "Custom" },
];

const TREND_OPTIONS = [
  { value: "7", label: "7d" },
  { value: "30", label: "30d" },
  { value: "90", label: "90d" },
];

const ITEM_COLORS = [
  CHART_COLORS.brand,
  "#2E8A6B",
  CHART_COLORS.info,
  CHART_COLORS.warn,
  CHART_COLORS.good,
  "#8A6D3B",
  CHART_COLORS.muted,
  "#5B7C99",
  "#7A8B6F",
  "#9C6B4A",
];

function resolveRange(preset: Preset, customFrom: string, customTo: string, todayKey: string) {
  switch (preset) {
    case "today":
      return { from: todayKey, to: todayKey };
    case "week":
      return { from: daysAgo(6), to: todayKey };
    case "month":
      return { from: daysAgo(29), to: todayKey };
    case "custom":
      return { from: customFrom || todayKey, to: customTo || todayKey };
    default:
      return { from: todayKey, to: todayKey };
  }
}

/** Revenue, cost and margin by category for the selected sales. */
function profitByCategoryRows(periodSales: Sale[], catalogue: Item[]) {
  const categoryOf = new Map(catalogue.map((item) => [item.id, item.category]));
  const rows = new Map<string, { revenue: number; cost: number }>();

  for (const sale of periodSales) {
    for (const line of sale.lines) {
      const category = categoryOf.get(line.itemId) ?? "Other";
      const current = rows.get(category) ?? { revenue: 0, cost: 0 };
      current.revenue += line.lineTotal;
      current.cost += line.cost * line.qty;
      rows.set(category, current);
    }
  }

  return [...rows.entries()]
    .map(([label, value]) => ({
      label,
      revenue: value.revenue,
      profit: value.revenue - value.cost,
      margin: value.revenue > 0 ? ((value.revenue - value.cost) / value.revenue) * 100 : 0,
    }))
    .sort((a, b) => b.profit - a.profit);
}

export default function ReportsPage() {
  const { toast } = useToast();
  const todayKey = dailySeries[dailySeries.length - 1].date;

  const [preset, setPreset] = useState<Preset>("month");
  const [customFrom, setCustomFrom] = useState(daysAgo(29));
  const [customTo, setCustomTo] = useState(todayKey);
  const [trendDays, setTrendDays] = useState("30");
  const [profitTab, setProfitTab] = useState("item");

  const { from, to } = resolveRange(preset, customFrom, customTo, todayKey);
  const invalidRange = from > to;
  const spanDays = invalidRange ? 0 : daysBetween(from, to) + 1;

  const periodSeries = useMemo(
    () => (invalidRange ? [] : dailySeries.filter((day) => day.date >= from && day.date <= to)),
    [from, invalidRange, to],
  );

  const periodSales = useMemo(
    () =>
      invalidRange
        ? []
        : sales.filter((sale) => {
            const day = sale.date.slice(0, 10);
            return day >= from && day <= to && sale.status !== "void" && sale.status !== "returned";
          }),
    [from, invalidRange, to],
  );

  const periodExpenses = useMemo(
    () =>
      invalidRange
        ? []
        : expenses.filter((expense) => {
            const day = expense.date.slice(0, 10);
            return day >= from && day <= to;
          }),
    [from, invalidRange, to],
  );

  const totals = windowTotals(periodSeries);
  const spent = expensesTotal(periodExpenses);
  const model = moneyModel({
    sales: totals.sales,
    cost: totals.cost,
    shopExpenses: spent.shop,
    otherExpenses: spent.other,
    homeExpenses: spent.home,
  });

  const trend = seriesWindow(dailySeries, Number(trendDays)).map((day) => ({
    label: dateShort(day.date),
    value: day.sales,
    meta: money(day.sales),
  }));

  const payments = [
    { label: "Cash", value: totals.cash, color: CHART_COLORS.brand },
    { label: "JazzCash", value: totals.jazzcash, color: CHART_COLORS.info },
    { label: "Card", value: totals.card, color: CHART_COLORS.warn },
    { label: "Udhaar", value: totals.udhaar, color: CHART_COLORS.muted },
  ].filter((payment) => payment.value > 0);

  const categories = categoryRevenue(periodSales, items).slice(0, 6);
  const best = topItems(periodSales, 10);
  const buckets = aging(customers);
  const agingTotal = sum(Object.values(buckets));
  const spend = spendSplit(periodExpenses);
  const hours = busyHours(periodSales);

  const cashFlow = useMemo(
    () =>
      cashSessions
        .filter((session) => {
          const day = session.openedAt.slice(0, 10);
          return day >= from && day <= to;
        })
        .slice()
        .sort((a, b) => (a.openedAt < b.openedAt ? -1 : 1))
        .map((session) => ({
          label: dateShort(session.openedAt),
          expected: session.expectedCash,
          counted: session.countedCash,
        })),
    [from, to],
  );

  const monthRows = useMemo(
    () =>
      monthlySeries(periodSeries).map((month) => {
        const monthExpenses = periodExpenses.filter((expense) => expense.date.slice(0, 7) === month.key);
        const monthSpend = expensesTotal(monthExpenses).all;
        return {
          label: month.label,
          values: [
            { value: month.sales, color: CHART_COLORS.brand },
            { value: monthSpend, color: CHART_COLORS.warn },
            { value: Math.max(month.sales - month.cost - monthSpend, 0), color: CHART_COLORS.info },
          ],
        };
      }),
    [periodExpenses, periodSeries],
  );

  const itemProfit = useMemo(() => profitByItem(periodSales), [periodSales]);
  const categoryProfit = useMemo(() => profitByCategoryRows(periodSales, items), [periodSales]);

  const agingSegments = [
    { label: "0–30 days", value: buckets.current, color: CHART_COLORS.brand },
    { label: "30–60 days", value: buckets.d30, color: CHART_COLORS.warn },
    { label: "60–90 days", value: buckets.d60, color: CHART_COLORS.danger },
    { label: "90+ days", value: buckets.d90, color: "#7A2E24" },
  ];

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Trends, margins and the numbers that decide next month."
        actions={
          <Button variant="secondary" onClick={() => toast("Report export will connect to the backend later.", "info")}>
            <Download size={15} /> Export
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-line bg-white p-3 shadow-card sm:flex-row sm:flex-wrap sm:items-center">
        <Segmented options={PRESETS} value={preset} onChange={setPreset} className="w-full sm:w-auto" />

        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-[150px]">
              <input
                type="date"
                className="input"
                aria-label="From date"
                max={customTo || undefined}
                value={customFrom}
                onChange={(event) => setCustomFrom(event.target.value)}
              />
            </div>
            <span className="text-[12px] text-muted">to</span>
            <div className="w-[150px]">
              <input
                type="date"
                className="input"
                aria-label="To date"
                min={customFrom || undefined}
                value={customTo}
                onChange={(event) => setCustomTo(event.target.value)}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <span className="text-[12px] text-muted">
            {from === to ? dateFull(from) : `${dateFull(from)} — ${dateFull(to)}`}
          </span>
          <Badge tone="outline">
            {spanDays} {spanDays === 1 ? "day" : "days"}
          </Badge>
          <Badge tone="outline">{totals.bills} bills</Badge>
          {invalidRange && <Badge tone="danger">Check dates</Badge>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Sales" value={money(totals.sales)} hint={`${totals.bills} bills · ${spanDays} days`} icon={TrendingUp} />
        <Stat
          label="Gross profit"
          value={money(model.grossProfit)}
          hint={`${pct(totals.sales ? (model.grossProfit / Math.max(totals.sales, 1)) * 100 : 0, 1)} margin`}
          icon={TrendingUp}
          tone="info"
        />
        <Stat label="Expenses" value={money(spent.all)} hint={`Home ${money(spent.home)}`} icon={ReceiptText} tone="warn" />
        <Stat label="Bachat" value={money(model.bachat)} hint="After home drawings" icon={PiggyBank} tone="brand" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Sales trend"
            subtitle={`Daily takings · last ${trendDays} days`}
            action={<Segmented options={TREND_OPTIONS} value={trendDays} onChange={setTrendDays} />}
          />
          <CardBody>
            <AreaChart data={trend} id={`reports-trend-${trendDays}`} height={220} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Payment mix" subtitle="How customers paid in the selected range" />
          <CardBody className="flex flex-col items-center gap-4">
            <Donut
              data={payments}
              centerTop={money(totals.sales)}
              centerBottom={`${totals.bills} bills`}
              format={money}
              emptyTitle="No payments in this range"
            />
            {payments.length > 0 && (
              <div className="w-full space-y-2">
                {payments.map((payment) => (
                  <div key={payment.label} className="flex items-center justify-between text-[12px]">
                    <span className="flex items-center gap-2 text-muted">
                      <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: payment.color }} />
                      {payment.label}
                    </span>
                    <span className="num font-medium">
                      {money(payment.value)} · {pct((payment.value / Math.max(totals.sales, 1)) * 100)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Sales vs expenses vs profit"
            subtitle="Monthly comparison for the selected range"
            action={
              <Legend
                items={[
                  { label: "Sales", color: CHART_COLORS.brand },
                  { label: "Expenses", color: CHART_COLORS.warn },
                  { label: "Profit", color: CHART_COLORS.info },
                ]}
              />
            }
          />
          <CardBody>
            <GroupedBars data={monthRows} height={190} series={["Sales", "Expenses", "Profit"]} format={money} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Category share" subtitle="Revenue by category" />
          <CardBody>
            <HBars data={categories} format={compact} emptyTitle="No category sales in this range" />
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Top selling items"
            subtitle="Top 10 by revenue in the selected range"
            action={<Badge tone="outline">{best.length} items</Badge>}
          />
          <CardBody>
            <HBars
              data={best.map((item, index) => ({
                label: item.name,
                value: item.revenue,
                color: ITEM_COLORS[index % ITEM_COLORS.length],
              }))}
              format={money}
              emptyTitle="No items sold in this range"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Udhaar aging" subtitle="Current outstanding by age" />
          <CardBody className="space-y-3">
            {agingTotal === 0 ? (
              <EmptyState title="No udhaar outstanding" description="All customer balances are clear." className="py-10" />
            ) : (
              <>
                <div className="flex h-3 overflow-hidden rounded-full bg-[#F1EFE9]">
                  {agingSegments.map((segment) => (
                    <div
                      key={segment.label}
                      title={`${segment.label}: ${money(segment.value)}`}
                      style={{ width: `${(segment.value / Math.max(agingTotal, 1)) * 100}%`, backgroundColor: segment.color }}
                    />
                  ))}
                </div>
                {agingSegments.map((segment) => (
                  <div key={segment.label} className="flex items-center justify-between text-[12px]">
                    <span className="flex items-center gap-2 text-muted">
                      <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: segment.color }} />
                      {segment.label}
                    </span>
                    <span className="num font-medium">{money(segment.value)}</span>
                  </div>
                ))}
                <div className="border-t border-line pt-2.5 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-muted">Total receivable</span>
                    <span className="num font-semibold">{money(agingTotal)}</span>
                  </div>
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Busiest hours"
            subtitle="Bills by hour, from sale timestamps"
            action={<Badge tone="outline">{periodSales.length} bills</Badge>}
          />
          <CardBody>
            <Heatmap data={hours} format={money} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Home vs Shop vs Other" subtitle="Where the expenses went" />
          <CardBody className="flex flex-col items-center gap-4">
            <Donut
              data={spend}
              centerTop={money(spent.all)}
              centerBottom="Total spend"
              format={money}
              emptyTitle="No expenses in this range"
            />
            {spent.all > 0 && (
              <div className="w-full space-y-2">
                {spend.map((segment) => (
                  <div key={segment.label} className="flex items-center justify-between text-[12px]">
                    <span className="flex items-center gap-2 text-muted">
                      <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: segment.color }} />
                      {segment.label}
                    </span>
                    <span className="num font-medium">
                      {money(segment.value)} · {pct((segment.value / Math.max(spent.all, 1)) * 100)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Cash flow"
          subtitle="Expected vs counted at counter close"
          action={
            <Legend
              items={[
                { label: "Expected", color: CHART_COLORS.brand },
                { label: "Counted", color: CHART_COLORS.info },
              ]}
            />
          }
        />
        <CardBody>
          <CashFlowLine data={cashFlow} id="reports-cash-flow" height={220} format={money} />
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader
          title="Profit table"
          subtitle="Revenue, cost of goods and margin for the selected range"
          action={
            <Tabs
              options={[
                { value: "item", label: "By item" },
                { value: "category", label: "By category" },
              ]}
              value={profitTab}
              onChange={setProfitTab}
            />
          }
        />

        {profitTab === "item" ? (
          itemProfit.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No item profit in this range"
              description="Pick a period with sales to see item-level revenue and margin."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="hidden text-right sm:table-cell">Qty</th>
                    <th className="text-right">Revenue</th>
                    <th className="hidden text-right md:table-cell">Cost</th>
                    <th className="text-right">Gross profit</th>
                    <th className="text-right">Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {itemProfit.map((row) => (
                    <tr key={row.name}>
                      <td className="max-w-[240px] truncate text-[13px] font-medium">{row.name}</td>
                      <td className="num hidden text-right text-[12.5px] text-muted sm:table-cell">{row.qty}</td>
                      <td className="num text-right text-[12.5px]">{money(row.revenue)}</td>
                      <td className="num hidden text-right text-[12.5px] text-muted md:table-cell">{money(row.cost)}</td>
                      <td className={`num text-right text-[12.5px] font-medium ${row.profit >= 0 ? "text-good" : "text-danger"}`}>
                        {money(row.profit)}
                      </td>
                      <td className="num text-right text-[12.5px]">
                        {pct(row.revenue > 0 ? (row.profit / row.revenue) * 100 : 0, 1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : categoryProfit.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No category profit in this range"
            description="Pick a period with sales to see category revenue and margin."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="text-right">Revenue</th>
                  <th className="text-right">Gross profit</th>
                  <th className="text-right">Margin</th>
                  <th className="hidden sm:table-cell">Share of revenue</th>
                </tr>
              </thead>
              <tbody>
                {categoryProfit.map((row) => (
                  <tr key={row.label}>
                    <td className="text-[13px] font-medium">{row.label}</td>
                    <td className="num text-right text-[12.5px]">{money(row.revenue)}</td>
                    <td className={`num text-right text-[12.5px] font-medium ${row.profit >= 0 ? "text-good" : "text-danger"}`}>
                      {money(row.profit)}
                    </td>
                    <td className="num text-right text-[12.5px]">{pct(row.margin, 1)}</td>
                    <td className="hidden w-40 sm:table-cell">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1EFE9]">
                        <div
                          className="h-full rounded-full bg-brand-500"
                          style={{ width: `${(row.revenue / Math.max(categoryProfit[0]?.revenue ?? 1, 1)) * 100}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
