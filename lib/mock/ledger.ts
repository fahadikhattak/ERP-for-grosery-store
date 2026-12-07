import type { LedgerEntry } from "../types";
import { daysAgo } from "../format";
import { customerSales } from "./sales";

/**
 * Builds an in-memory khata ledger for a customer.
 * Credit sales add to the balance, payments reduce it.
 *
 * When `targetBalance` is supplied, an opening balance is derived so the
 * final running balance always equals the customer's outstanding balance.
 */
export function ledgerFor(customerId: string, targetBalance?: number): LedgerEntry[] {
  const entries: { date: string; description: string; debit: number; credit: number; ref?: string }[] = [];

  for (const sale of customerSales(customerId)) {
    entries.push({
      date: sale.date,
      description: `Bill ${sale.invoiceNo} · ${sale.lines.length} items`,
      debit: sale.total,
      credit: sale.paid,
      ref: sale.invoiceNo,
    });
  }

  entries.push({
    date: daysAgo(3),
    description: "Cash payment received",
    debit: 0,
    credit: 150000,
  });
  entries.push({
    date: daysAgo(17),
    description: "Cash payment received",
    debit: 0,
    credit: 250000,
  });

  entries.sort((a, b) => (a.date < b.date ? -1 : 1));

  if (targetBalance !== undefined) {
    const movement = entries.reduce((total, entry) => total + entry.debit - entry.credit, 0);
    const opening = targetBalance - movement;
    if (opening !== 0) {
      entries.unshift({
        date: daysAgo(60),
        description: opening > 0 ? "Opening balance" : "Balance brought forward",
        debit: Math.max(opening, 0),
        credit: Math.max(-opening, 0),
      });
    }
  }

  let balance = 0;
  return entries.map((entry, index) => {
    balance += entry.debit - entry.credit;
    return {
      id: `led-${customerId}-${index}`,
      date: entry.date,
      description: entry.description,
      debit: entry.debit,
      credit: entry.credit,
      balance,
      ref: entry.ref,
    };
  });
}
