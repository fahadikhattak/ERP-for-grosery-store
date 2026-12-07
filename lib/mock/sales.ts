import type { DaySeries, PaymentMethod, Sale, SaleLine, SaleStatus } from "../types";
import { daysAgo, daysAgoAt, toISODate } from "../format";
import { items } from "./items";
import { customers } from "./customers";

function buildSales(): Sale[] {
  const sales: Sale[] = [];
  const methods: PaymentMethod[] = ["cash", "cash", "jazzcash", "cash", "udhaar", "card"];

  for (let i = 0; i < 44; i += 1) {
    const dayOffset = Math.floor(i / 5);
    const hour = 9 + ((i * 3) % 13);
    const minute = (i * 17) % 60;
    const lineCount = 2 + (i % 4);
    const lines: SaleLine[] = [];

    for (let k = 0; k < lineCount; k += 1) {
      const item = items[(i * 7 + k * 11 + 3) % items.length];
      const qtyRaw = item.isLoose ? 0.5 + ((i + k) % 4) * 0.5 : 1 + ((i + k) % 3);
      const qty = Math.round(qtyRaw * 100) / 100;
      const lineTotal = Math.round(item.salePrice * qty);
      lines.push({
        itemId: item.id,
        name: item.name,
        qty,
        unitPrice: item.salePrice,
        cost: item.costPrice,
        lineTotal,
      });
    }

    const subtotal = lines.reduce((total, line) => total + line.lineTotal, 0);
    const discount = i % 7 === 0 ? Math.round(subtotal * 0.03) : 0;
    const total = subtotal - discount;
    const payment = methods[i % methods.length];
    const customer = payment === "udhaar" ? customers[i % customers.length] : i % 4 === 0 ? customers[(i + 3) % customers.length] : undefined;
    const paid = payment === "udhaar" ? (i % 3 === 0 ? Math.round(total * 0.4) : 0) : total;
    let status: SaleStatus = payment === "udhaar" ? (paid > 0 ? "partial" : "partial") : "paid";
    if (i === 11 || i === 27) status = "returned";
    if (i === 33) status = "void";

    sales.push({
      id: `sale-${i + 1}`,
      invoiceNo: `INV-${1024 + i}`,
      customerId: customer?.id,
      customerName: customer?.name ?? "Walk-in",
      date: daysAgoAt(dayOffset, hour, minute),
      lines,
      subtotal,
      discount,
      total,
      paid,
      payment,
      cashier: i % 5 === 0 ? "Helper" : "Owner",
      status,
    });
  }

  // Invoice numbers should climb with the calendar, not with the loop order.
  return sales
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((sale, index) => ({ ...sale, invoiceNo: `INV-${1024 + index}` }));
}

export const sales: Sale[] = buildSales();

export const recentSales = [...sales].sort((a, b) => (a.date < b.date ? 1 : -1));

function buildSeries(days: number): DaySeries[] {
  const out: DaySeries[] = [];
  for (let i = 0; i < days; i += 1) {
    const daysBack = days - 1 - i;
    const date = daysAgo(daysBack);
    const dow = new Date(date + "T12:00:00").getDay();
    const weekend = dow === 5 ? 1.18 : dow === 6 ? 1.12 : dow === 0 ? 0.86 : dow === 1 ? 0.95 : 1;
    const base = 38000 + i * 42;
    const noise = (((i * 37) % 13) - 6) * 620;
    const salesAmount = Math.round((base + noise) * weekend) * 100;
    const cash = Math.round(salesAmount * 0.66);
    const jazzcash = Math.round(salesAmount * 0.16);
    const card = Math.round(salesAmount * 0.06);
    out.push({
      date,
      sales: salesAmount,
      cost: Math.round(salesAmount * 0.775),
      cash,
      jazzcash,
      card,
      udhaar: salesAmount - cash - jazzcash - card,
      bills: 18 + ((i * 7) % 16),
    });
  }
  return out;
}

export const dailySeries: DaySeries[] = buildSeries(90);

export const today = dailySeries[dailySeries.length - 1];
export const yesterday = dailySeries[dailySeries.length - 2];

export const salesToday = sales.filter((sale) => sale.date.slice(0, 10) === toISODate(new Date()));

export function customerSales(customerId: string): Sale[] {
  return sales.filter((sale) => sale.customerId === customerId);
}
