import type {
  Account,
  Committee,
  CommitteeMember,
  Customer,
  DaySeries,
  Expense,
  ExpenseType,
  Item,
  Sale,
} from "./types";
import { daysBetween, monthLabel, toISODate } from "./format";

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function byType(expenses: Expense[], type: ExpenseType): Expense[] {
  return expenses.filter((expense) => expense.type === type);
}

export function stockStatus(item: Item): "out" | "low" | "in" {
  if (item.stock <= 0) return "out";
  if (item.stock <= item.reorderLevel) return "low";
  return "in";
}

export function margin(item: Item): number {
  if (item.salePrice <= 0) return 0;
  return ((item.salePrice - item.costPrice) / item.salePrice) * 100;
}

/** Profit maths used across dashboard, reports and accounts. */
export function moneyModel(input: {
  sales: number;
  cost: number;
  shopExpenses: number;
  otherExpenses: number;
  homeExpenses: number;
}) {
  const grossProfit = input.sales - input.cost;
  const shopNet = grossProfit - input.shopExpenses - input.otherExpenses;
  const bachat = shopNet - input.homeExpenses;
  return { grossProfit, shopNet, bachat };
}

export function expensesTotal(expenses: Expense[]) {
  return {
    home: sum(byType(expenses, "home").map((e) => e.amount)),
    shop: sum(byType(expenses, "shop").map((e) => e.amount)),
    other: sum(byType(expenses, "other").map((e) => e.amount)),
    all: sum(expenses.map((e) => e.amount)),
  };
}

export function todaySeries(series: DaySeries[]): DaySeries {
  return series[series.length - 1];
}

export function seriesWindow(series: DaySeries[], days: number): DaySeries[] {
  return series.slice(Math.max(0, series.length - days));
}

export function windowTotals(series: DaySeries[]) {
  return {
    sales: sum(series.map((d) => d.sales)),
    cost: sum(series.map((d) => d.cost)),
    cash: sum(series.map((d) => d.cash)),
    jazzcash: sum(series.map((d) => d.jazzcash)),
    card: sum(series.map((d) => d.card)),
    udhaar: sum(series.map((d) => d.udhaar)),
    bills: sum(series.map((d) => d.bills)),
  };
}

/** Group the daily series into calendar months for the profit bars. */
export function monthlySeries(series: DaySeries[]) {
  const groups = new Map<string, DaySeries[]>();
  for (const day of series) {
    const key = day.date.slice(0, 7);
    const bucket = groups.get(key) ?? [];
    bucket.push(day);
    groups.set(key, bucket);
  }
  return [...groups.entries()].map(([key, days]) => {
    const totals = windowTotals(days);
    return {
      key,
      label: monthLabel(`${key}-01`),
      sales: totals.sales,
      cost: totals.cost,
      bills: totals.bills,
    };
  });
}

/** Aggregate sale lines into top selling items. */
export function topItems(sales: Sale[], limit = 5) {
  const map = new Map<string, { name: string; revenue: number; qty: number }>();
  for (const sale of sales) {
    for (const line of sale.lines) {
      const current = map.get(line.itemId) ?? { name: line.name, revenue: 0, qty: 0 };
      current.revenue += line.lineTotal;
      current.qty += line.qty;
      map.set(line.itemId, current);
    }
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export function categoryRevenue(sales: Sale[], items: Item[]) {
  const catOf = new Map(items.map((item) => [item.id, item.category]));
  const map = new Map<string, number>();
  for (const sale of sales) {
    for (const line of sale.lines) {
      const category = catOf.get(line.itemId) ?? "Other";
      map.set(category, (map.get(category) ?? 0) + line.lineTotal);
    }
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

export function aging(customers: Customer[]) {
  const buckets = { current: 0, d30: 0, d60: 0, d90: 0 };
  for (const customer of customers) {
    if (customer.balance <= 0) continue;
    const days = customer.lastPaymentAt ? daysBetween(customer.lastPaymentAt) : 90;
    if (days <= 30) buckets.current += customer.balance;
    else if (days <= 60) buckets.d30 += customer.balance;
    else if (days <= 90) buckets.d60 += customer.balance;
    else buckets.d90 += customer.balance;
  }
  return buckets;
}

export function agingChip(customer: Customer): { label: string; days: number } {
  const days = customer.lastPaymentAt ? daysBetween(customer.lastPaymentAt) : 90;
  if (days <= 30) return { label: "0–30 days", days };
  if (days <= 60) return { label: "30–60 days", days };
  if (days <= 90) return { label: "60–90 days", days };
  return { label: "90+ days", days };
}

export function expectedCash(input: {
  opening: number;
  cashSales: number;
  receipts: number;
  cashExpenses: number;
  transfersIn: number;
  transfersOut: number;
  refunds?: number;
}): number {
  return (
    input.opening +
    input.cashSales +
    input.receipts -
    input.cashExpenses +
    input.transfersIn -
    input.transfersOut -
    (input.refunds ?? 0)
  );
}

/** Sum expenses paid from the counter on one calendar day. */
export function cashExpensesOn(expenses: Expense[], date: string): number {
  return sum(
    expenses
      .filter((expense) => expense.date.slice(0, 10) === date && expense.paidFrom === "cash")
      .map((expense) => expense.amount),
  );
}

/** Revenue, cost and gross profit for every item sold. */
export function profitByItem(sales: Sale[]) {
  const map = new Map<string, { name: string; qty: number; revenue: number; cost: number }>();
  for (const sale of sales) {
    for (const line of sale.lines) {
      const current = map.get(line.itemId) ?? { name: line.name, qty: 0, revenue: 0, cost: 0 };
      current.qty += line.qty;
      current.revenue += line.lineTotal;
      current.cost += line.cost * line.qty;
      map.set(line.itemId, current);
    }
  }
  return [...map.values()]
    .map((row) => ({ ...row, profit: row.revenue - row.cost }))
    .sort((a, b) => b.profit - a.profit);
}

/** Bills by hour of day (9am–10pm), from the actual sale timestamps. */
export function busyHours(sales: Sale[]) {
  const buckets = Array.from({ length: 14 }, (_, index) => ({
    hour: 9 + index,
    label: `${((9 + index) % 12) || 12}${9 + index >= 12 ? "p" : "a"}`,
    bills: 0,
    sales: 0,
  }));
  for (const sale of sales) {
    const hour = Number(sale.date.slice(11, 13));
    const bucket = buckets[hour - 9];
    if (bucket) {
      bucket.bills += 1;
      bucket.sales += sale.total;
    }
  }
  return buckets;
}

/** Home vs shop vs other spending for a period. */
export function spendSplit(expenses: Expense[]) {
  const totals = expensesTotal(expenses);
  return [
    { label: "Shop", value: totals.shop, color: "#0F6B4F" },
    { label: "Home", value: totals.home, color: "#B7791F" },
    { label: "Other", value: totals.other, color: "#2563A8" },
  ];
}

/** Cash collected per day for a window, with expected closing balance. */
export function cashFlowSeries(series: DaySeries[], opening: number) {
  let running = opening;
  return series.map((day) => {
    running += day.cash;
    return {
      date: day.date,
      label: day.date.slice(8, 10),
      cashSales: day.cash,
      expected: running,
    };
  });
}

export function netPosition(accounts: Account[], receivable: number, payable: number) {
  return sum(accounts.map((a) => a.balance)) + receivable - payable;
}

export function currentTurn(committee: Committee, now: Date = new Date()): number {
  const [year, month] = committee.startMonth.split("-").map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return 1;
  const turn = (now.getFullYear() - year) * 12 + now.getMonth() - (month - 1) + 1;
  return Math.min(Math.max(turn, 1), committee.months);
}

export function committeeStats(
  committee: Committee,
  members: CommitteeMember[],
  month: number = currentTurn(committee),
) {
  const rows = members.filter((m) => m.committeeId === committee.id);
  let collected = 0;
  let pending = 0;
  for (const member of rows) {
    for (let installmentMonth = 1; installmentMonth <= committee.months; installmentMonth += 1) {
      if (member.contributions[installmentMonth] === "paid") collected += committee.installment;
      else pending += committee.installment;
    }
  }
  const currentMonth = Math.min(Math.max(month, 1), committee.months);
  const monthCollected = rows.filter((m) => m.contributions[currentMonth] === "paid").length;
  return {
    collected,
    pending,
    pool: committee.installment * committee.members,
    monthCollected,
    monthPending: rows.length - monthCollected,
    expectedTotal: committee.installment * committee.members * committee.months,
  };
}

export function last7(series: DaySeries[]): number[] {
  return series.slice(-7).map((day) => day.sales);
}

export function nextDateForDay(day: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), day);
  if (target.getTime() < now.getTime()) target.setMonth(target.getMonth() + 1);
  return toISODate(target);
}
