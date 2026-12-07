import type { Account, CashSession, PaidFrom } from "../types";
import { daysAgoAt } from "../format";
import { expenses } from "./expenses";
import { receipts } from "./receipts";
import { today } from "./sales";
import { transfers } from "./transfers";

/**
 * Cash is derived from the same movements the counter reconciles:
 * opening + cash sales + udhaar receipts − cash expenses ± transfers.
 * Keep this in sync with lib/calc.ts expectedCash().
 */
const todayKey = today.date;

const cashExpensesToday = expenses
  .filter((expense) => expense.date === todayKey && expense.paidFrom === "cash")
  .reduce((total, expense) => total + expense.amount, 0);

const cashReceiptsToday = receipts
  .filter((receipt) => receipt.date.slice(0, 10) === todayKey && receipt.method === "cash")
  .reduce((total, receipt) => total + receipt.amount, 0);

const transfersInToday = transfers
  .filter((transfer) => transfer.date.slice(0, 10) === todayKey && transfer.to === "cash")
  .reduce((total, transfer) => total + transfer.amount, 0);

const transfersOutToday = transfers
  .filter((transfer) => transfer.date.slice(0, 10) === todayKey && transfer.from === "cash")
  .reduce((total, transfer) => total + transfer.amount, 0);

export const OPENING_CASH = 3200000;
export const CASH_REFUNDS_TODAY = 0;

export const expectedCounterCash =
  OPENING_CASH + today.cash + cashReceiptsToday - cashExpensesToday + transfersInToday - transfersOutToday - CASH_REFUNDS_TODAY;

export const accounts: Account[] = [
  {
    id: "cash",
    name: "Counter Cash",
    kind: "cash",
    balance: expectedCounterCash,
    last7: [3800000, 4120000, 3960000, 4480000, 4210000, 4730000, expectedCounterCash],
  },
  { id: "bank", name: "Meezan Bank", kind: "bank", balance: 24850000, last7: [23100000, 23100000, 23900000, 23900000, 24400000, 24850000, 24850000] },
  { id: "jazzcash", name: "JazzCash", kind: "wallet", balance: 1842500, last7: [1420000, 1510000, 1480000, 1620000, 1710000, 1790000, 1842500] },
  { id: "easypaisa", name: "Easypaisa", kind: "wallet", balance: 612000, last7: [540000, 560000, 555000, 580000, 602000, 598000, 612000] },
];

export const accountById = new Map(accounts.map((account) => [account.id, account]));

/** Display name for an expense's "paid from", including owner drawings. */
export function paidFromName(id: PaidFrom): string {
  if (id === "owner") return "Owner (drawings)";
  return accountById.get(id)?.name ?? "—";
}

export const cashSessions: CashSession[] = [
  {
    id: "cs-today",
    openedAt: daysAgoAt(0, 9, 10),
    openingCash: OPENING_CASH,
    expectedCash: expectedCounterCash,
    cashier: "Owner",
    status: "open",
  },
  {
    id: "cs-y1",
    openedAt: daysAgoAt(1, 9, 5),
    closedAt: daysAgoAt(1, 22, 40),
    openingCash: 2950000,
    expectedCash: 4380000,
    countedCash: 4365000,
    variance: -15000,
    cashier: "Owner",
    status: "closed",
  },
  {
    id: "cs-y2",
    openedAt: daysAgoAt(2, 9, 0),
    closedAt: daysAgoAt(2, 23, 5),
    openingCash: 2800000,
    expectedCash: 4112500,
    countedCash: 4112500,
    variance: 0,
    cashier: "Owner",
    status: "closed",
  },
  {
    id: "cs-y3",
    openedAt: daysAgoAt(3, 9, 15),
    closedAt: daysAgoAt(3, 22, 30),
    openingCash: 2680000,
    expectedCash: 3962000,
    countedCash: 3980000,
    variance: 18000,
    cashier: "Owner",
    status: "closed",
  },
];
