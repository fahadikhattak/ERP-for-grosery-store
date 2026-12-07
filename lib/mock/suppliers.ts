import type { Supplier } from "../types";
import { daysAgo } from "../format";

/**
 * Balances reconcile with the unpaid part of `lib/mock/purchases.ts`:
 * sup-01 = AK-8841 balance, sup-02 = HF-5521 balance, sup-04 = UL-2210 balance.
 */
export const suppliers: Supplier[] = [
  { id: "sup-01", name: "Al-Karam Traders", phone: "0300-4455661", balance: 4450000, lastPaymentAt: daysAgo(9), category: "Grains & Pulses" },
  { id: "sup-02", name: "Haji Food Suppliers", phone: "0333-8899002", balance: 2820000, lastPaymentAt: daysAgo(21), category: "General" },
  { id: "sup-03", name: "Nestlé Distributor", phone: "0321-3344553", balance: 0, lastPaymentAt: daysAgo(2), category: "Dairy & Beverages" },
  { id: "sup-04", name: "Unilever Distributor", phone: "0345-6677884", balance: 4260000, lastPaymentAt: daysAgo(31), category: "Household" },
  { id: "sup-05", name: "Fresh Farm Produce", phone: "0301-2233445", balance: 0, lastPaymentAt: daysAgo(1), category: "Fruit & Veg" },
  { id: "sup-06", name: "Shan Foods Depot", phone: "0308-9988116", balance: 0, lastPaymentAt: daysAgo(14), category: "Spices" },
];
