// Replace with API call: fetch('/api/transfers')
import type { Transfer } from "../types";
import { daysAgoAt } from "../format";

export const transfers: Transfer[] = [
  { id: "tr-1", date: daysAgoAt(0, 11, 40), from: "cash", to: "bank", amount: 1500000, note: "Weekly deposit" },
  { id: "tr-2", date: daysAgoAt(0, 15, 20), from: "jazzcash", to: "cash", amount: 320000, note: "Customer withdrawal" },
  { id: "tr-3", date: daysAgoAt(1, 18, 5), from: "cash", to: "easypaisa", amount: 180000, note: "Mobile load float" },
];
