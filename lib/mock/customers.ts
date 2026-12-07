import type { Customer } from "../types";
import { daysAgo } from "../format";

export const customers: Customer[] = [
  { id: "cus-01", name: "Bilal Ahmed", phone: "0300-1234567", balance: 485000, creditLimit: 1000000, lastPaymentAt: daysAgo(12), since: "2024-03-11" },
  { id: "cus-02", name: "Ayesha Bibi", phone: "0321-8845221", balance: 124000, creditLimit: 500000, lastPaymentAt: daysAgo(8), since: "2024-08-02" },
  { id: "cus-03", name: "Muhammad Yousuf", phone: "0333-9912045", balance: 1260000, creditLimit: 1500000, lastPaymentAt: daysAgo(47), since: "2023-11-19" },
  { id: "cus-04", name: "Sana Khan", phone: "0301-5566778", balance: 0, creditLimit: 500000, lastPaymentAt: daysAgo(4), since: "2025-01-06" },
  { id: "cus-05", name: "Imran Ali (Chai Wala)", phone: "0345-7711223", balance: 630000, creditLimit: 800000, lastPaymentAt: daysAgo(35), since: "2024-06-21" },
  { id: "cus-06", name: "Fatima Noor", phone: "0302-9988776", balance: 89000, creditLimit: 300000, lastPaymentAt: daysAgo(3), since: "2025-04-14" },
  { id: "cus-07", name: "Usman Hotel", phone: "0333-2211445", balance: 1840000, creditLimit: 2000000, lastPaymentAt: daysAgo(72), since: "2023-07-30" },
  { id: "cus-08", name: "Zubair Khan", phone: "0311-4455667", balance: 215000, creditLimit: 400000, lastPaymentAt: daysAgo(22), since: "2025-02-08" },
  { id: "cus-09", name: "Hina Aslam", phone: "0300-7788991", balance: 0, creditLimit: 300000, lastPaymentAt: daysAgo(9), since: "2025-05-17" },
  { id: "cus-10", name: "Rashid Mehmood", phone: "0346-1122334", balance: 370000, creditLimit: 500000, lastPaymentAt: daysAgo(64), since: "2024-10-03" },
  { id: "cus-11", name: "Nadeem Bhai (Karyana)", phone: "0308-5544332", balance: 925000, creditLimit: 1200000, lastPaymentAt: daysAgo(18), since: "2024-01-25" },
  { id: "cus-12", name: "Shazia Parveen", phone: "0322-6677889", balance: 56000, creditLimit: 250000, lastPaymentAt: daysAgo(5), since: "2025-06-30" },
];

export const customerById = new Map(customers.map((customer) => [customer.id, customer]));
