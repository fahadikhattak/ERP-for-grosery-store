// Replace with API call: fetch('/api/receipts')
import type { Receipt } from "../types";
import { daysAgoAt } from "../format";

/** Payments received against customer udhaar. */
export const receipts: Receipt[] = [
  { id: "rcp-01", customerId: "cus-01", amount: 150000, method: "cash", date: daysAgoAt(0, 12, 20), note: "Part payment" },
  { id: "rcp-02", customerId: "cus-06", amount: 50000, method: "cash", date: daysAgoAt(0, 16, 5), note: "Khata clearance" },
  { id: "rcp-03", customerId: "cus-11", amount: 300000, method: "jazzcash", date: daysAgoAt(1, 11, 30), note: "JazzCash transfer" },
];
