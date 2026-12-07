import type { Purchase } from "../types";
import { daysAgo } from "../format";
import { suppliers } from "./suppliers";

export const purchases: Purchase[] = [
  { id: "pur-01", supplierId: suppliers[0].id, supplierName: suppliers[0].name, invoiceNo: "AK-8841", date: daysAgo(1), items: 14, total: 8450000, paid: 4000000, status: "partial" },
  { id: "pur-02", supplierId: suppliers[3].id, supplierName: suppliers[3].name, invoiceNo: "UL-2210", date: daysAgo(2), items: 9, total: 4260000, paid: 0, status: "unpaid" },
  { id: "pur-03", supplierId: suppliers[2].id, supplierName: suppliers[2].name, invoiceNo: "NS-3390", date: daysAgo(3), items: 6, total: 3125000, paid: 3125000, status: "paid" },
  { id: "pur-04", supplierId: suppliers[4].id, supplierName: suppliers[4].name, invoiceNo: "FF-1176", date: daysAgo(3), items: 8, total: 1180000, paid: 1180000, status: "paid" },
  { id: "pur-05", supplierId: suppliers[1].id, supplierName: suppliers[1].name, invoiceNo: "HF-5521", date: daysAgo(5), items: 11, total: 5320000, paid: 2500000, status: "partial" },
  { id: "pur-06", supplierId: suppliers[5].id, supplierName: suppliers[5].name, invoiceNo: "SH-7712", date: daysAgo(6), items: 5, total: 1640000, paid: 1640000, status: "paid" },
  { id: "pur-07", supplierId: suppliers[0].id, supplierName: suppliers[0].name, invoiceNo: "AK-8790", date: daysAgo(9), items: 13, total: 7890000, paid: 7890000, status: "paid" },
  { id: "pur-08", supplierId: suppliers[3].id, supplierName: suppliers[3].name, invoiceNo: "UL-2178", date: daysAgo(12), items: 7, total: 3640000, paid: 3640000, status: "paid" },
  { id: "pur-09", supplierId: suppliers[1].id, supplierName: suppliers[1].name, invoiceNo: "HF-5470", date: daysAgo(16), items: 10, total: 4890000, paid: 4890000, status: "paid" },
  { id: "pur-10", supplierId: suppliers[2].id, supplierName: suppliers[2].name, invoiceNo: "NS-3341", date: daysAgo(21), items: 6, total: 2980000, paid: 2980000, status: "paid" },
];
