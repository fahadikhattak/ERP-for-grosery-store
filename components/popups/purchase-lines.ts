import { itemById } from "@/lib/mock";
import type { PurchaseLine } from "@/lib/types";

type StoredLine = { itemId: string; qty: number; cost: number };

/**
 * Line-level detail for the mock purchase invoices.
 * Each invoice's lines sum exactly to its `total` in lib/mock/purchases.ts.
 * Replace with the purchase detail API response when the backend is wired in.
 */
const purchaseLines: Record<string, StoredLine[]> = {
  "pur-01": [
    { itemId: "itm-043", qty: 55, cost: 9000 },
    { itemId: "itm-007", qty: 2, cost: 262000 },
    { itemId: "itm-006", qty: 6, cost: 148000 },
    { itemId: "itm-031", qty: 38, cost: 17000 },
    { itemId: "itm-003", qty: 20, cost: 24500 },
    { itemId: "itm-009", qty: 11, cost: 84000 },
    { itemId: "itm-001", qty: 1, cost: 325000 },
    { itemId: "itm-028", qty: 60, cost: 14000 },
    { itemId: "itm-032", qty: 7, cost: 32000 },
    { itemId: "itm-030", qty: 9, cost: 24000 },
    { itemId: "itm-029", qty: 58, cost: 4500 },
    { itemId: "itm-008", qty: 18, cost: 55000 },
    { itemId: "itm-005", qty: 55, cost: 13200 },
    { itemId: "itm-004", qty: 34, cost: 26500 },
  ],
  "pur-02": [
    { itemId: "itm-022", qty: 48, cost: 9000 },
    { itemId: "itm-027", qty: 9, cost: 56000 },
    { itemId: "itm-044", qty: 12, cost: 45000 },
    { itemId: "itm-023", qty: 9, cost: 64000 },
    { itemId: "itm-024", qty: 21, cost: 29000 },
    { itemId: "itm-033", qty: 17, cost: 29000 },
    { itemId: "itm-020", qty: 54, cost: 5000 },
    { itemId: "itm-026", qty: 11, cost: 28000 },
    { itemId: "itm-025", qty: 60, cost: 8800 },
  ],
  "pur-03": [
    { itemId: "itm-016", qty: 28, cost: 21500 },
    { itemId: "itm-010", qty: 7, cost: 63000 },
    { itemId: "itm-011", qty: 17, cost: 30000 },
    { itemId: "itm-015", qty: 11, cost: 47000 },
    { itemId: "itm-013", qty: 39, cost: 15000 },
    { itemId: "itm-017", qty: 47, cost: 10000 },
  ],
  "pur-04": [
    { itemId: "itm-012", qty: 5, cost: 31000 },
    { itemId: "itm-014", qty: 5, cost: 31000 },
    { itemId: "itm-042", qty: 32, cost: 4500 },
    { itemId: "itm-011", qty: 4, cost: 30000 },
    { itemId: "itm-038", qty: 11, cost: 14000 },
    { itemId: "itm-037", qty: 5, cost: 24000 },
    { itemId: "itm-039", qty: 19, cost: 9000 },
    { itemId: "itm-040", qty: 23, cost: 7000 },
  ],
  "pur-05": [
    { itemId: "itm-038", qty: 19, cost: 14000 },
    { itemId: "itm-040", qty: 57, cost: 7000 },
    { itemId: "itm-001", qty: 2, cost: 325000 },
    { itemId: "itm-014", qty: 16, cost: 31000 },
    { itemId: "itm-010", qty: 9, cost: 63000 },
    { itemId: "itm-021", qty: 34, cost: 8500 },
    { itemId: "itm-026", qty: 24, cost: 28000 },
    { itemId: "itm-022", qty: 33, cost: 9000 },
    { itemId: "itm-028", qty: 50, cost: 14000 },
    { itemId: "itm-019", qty: 46, cost: 15000 },
    { itemId: "itm-003", qty: 12, cost: 24500 },
  ],
  "pur-06": [
    { itemId: "itm-043", qty: 38, cost: 9000 },
    { itemId: "itm-028", qty: 21, cost: 14000 },
    { itemId: "itm-032", qty: 11, cost: 32000 },
    { itemId: "itm-031", qty: 20, cost: 17000 },
    { itemId: "itm-030", qty: 13, cost: 24000 },
  ],
  "pur-07": [
    { itemId: "itm-006", qty: 4, cost: 148000 },
    { itemId: "itm-005", qty: 35, cost: 13200 },
    { itemId: "itm-043", qty: 56, cost: 9000 },
    { itemId: "itm-001", qty: 1, cost: 325000 },
    { itemId: "itm-009", qty: 6, cost: 84000 },
    { itemId: "itm-028", qty: 21, cost: 14000 },
    { itemId: "itm-002", qty: 31, cost: 27500 },
    { itemId: "itm-029", qty: 47, cost: 4500 },
    { itemId: "itm-031", qty: 47, cost: 17000 },
    { itemId: "itm-003", qty: 31, cost: 24500 },
    { itemId: "itm-030", qty: 34, cost: 24000 },
    { itemId: "itm-004", qty: 33, cost: 26500 },
    { itemId: "itm-032", qty: 28, cost: 32000 },
  ],
  "pur-08": [
    { itemId: "itm-044", qty: 13, cost: 45000 },
    { itemId: "itm-027", qty: 8, cost: 56000 },
    { itemId: "itm-023", qty: 10, cost: 64000 },
    { itemId: "itm-025", qty: 55, cost: 8800 },
    { itemId: "itm-022", qty: 52, cost: 9000 },
    { itemId: "itm-033", qty: 18, cost: 29000 },
    { itemId: "itm-024", qty: 17, cost: 29000 },
  ],
  "pur-09": [
    { itemId: "itm-045", qty: 11, cost: 55000 },
    { itemId: "itm-043", qty: 34, cost: 9000 },
    { itemId: "itm-010", qty: 9, cost: 63000 },
    { itemId: "itm-022", qty: 36, cost: 9000 },
    { itemId: "itm-024", qty: 16, cost: 29000 },
    { itemId: "itm-017", qty: 55, cost: 10000 },
    { itemId: "itm-016", qty: 22, cost: 21500 },
    { itemId: "itm-032", qty: 22, cost: 32000 },
    { itemId: "itm-019", qty: 31, cost: 15000 },
    { itemId: "itm-030", qty: 18, cost: 24000 },
  ],
  "pur-10": [
    { itemId: "itm-016", qty: 22, cost: 21500 },
    { itemId: "itm-017", qty: 53, cost: 10000 },
    { itemId: "itm-015", qty: 10, cost: 47000 },
    { itemId: "itm-010", qty: 7, cost: 63000 },
    { itemId: "itm-014", qty: 16, cost: 31000 },
    { itemId: "itm-011", qty: 19, cost: 30000 },
  ],
};

export function linesForPurchase(purchaseId: string): PurchaseLine[] {
  return (purchaseLines[purchaseId] ?? []).map((line) => ({
    itemId: line.itemId,
    name: itemById.get(line.itemId)?.name ?? line.itemId,
    qty: line.qty,
    cost: line.cost,
  }));
}
