import type { Batch } from "../types";
import { daysAgo } from "../format";

function batch(
  id: string,
  itemId: string,
  batchNo: string,
  expiryInDays: number,
  qtyIn: number,
  qtyRemaining: number,
  cost: number,
): Batch {
  return {
    id,
    itemId,
    batchNo,
    expiry: daysAgo(-expiryInDays),
    qtyIn,
    qtyRemaining,
    cost,
  };
}

export const batches: Batch[] = [
  batch("bt-001", "itm-011", "MP-2451", 4, 24, 12, 30000),
  batch("bt-002", "itm-011", "MP-2588", 9, 24, 12, 30200),
  batch("bt-003", "itm-012", "OP-1120", 3, 12, 6, 31000),
  batch("bt-004", "itm-013", "YG-7712", 2, 20, 10, 15000),
  batch("bt-005", "itm-014", "EG-0902", 5, 30, 14, 31000),
  batch("bt-006", "itm-019", "BR-3310", 1, 12, 4, 15000),
  batch("bt-007", "itm-035", "PR-8821", 21, 24, 12, 30000),
  batch("bt-008", "itm-036", "IC-4410", 46, 12, 6, 68000),
  batch("bt-009", "itm-022", "DM-1187", 62, 40, 25, 9000),
];
