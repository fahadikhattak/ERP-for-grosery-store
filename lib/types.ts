export type Unit = "kg" | "g" | "pcs" | "pack" | "dozen" | "litre";

export type Item = {
  id: string;
  sku: string;
  barcode?: string;
  name: string;
  nameUrdu: string;
  category: string;
  unit: Unit;
  isLoose: boolean;
  costPrice: number; // paisa
  salePrice: number; // paisa
  stock: number;
  reorderLevel: number;
  trackExpiry: boolean;
  isActive: boolean;
};

export type Batch = {
  id: string;
  itemId: string;
  batchNo: string;
  expiry: string; // ISO date
  qtyIn: number;
  qtyRemaining: number;
  cost: number;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  balance: number; // paisa
  creditLimit: number;
  lastPaymentAt?: string;
  since: string;
};

export type Supplier = {
  id: string;
  name: string;
  phone: string;
  balance: number;
  lastPaymentAt?: string;
  category: string;
};

export type PaymentMethod = "cash" | "jazzcash" | "card" | "udhaar";

export type SaleLine = {
  itemId: string;
  name: string;
  qty: number;
  unitPrice: number;
  cost: number;
  lineTotal: number;
};

export type SaleStatus = "paid" | "partial" | "returned" | "void";

export type Sale = {
  id: string;
  invoiceNo: string;
  customerId?: string;
  customerName: string;
  date: string; // ISO datetime
  lines: SaleLine[];
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  payment: PaymentMethod;
  cashier: string;
  status: SaleStatus;
};

export type ExpenseType = "home" | "shop" | "other";

export type AccountId = "cash" | "bank" | "jazzcash" | "easypaisa";

/** Expenses can also be paid by the owner personally (owner drawings). */
export type PaidFrom = AccountId | "owner";

export type Expense = {
  id: string;
  type: ExpenseType;
  category: string;
  amount: number;
  paidFrom: PaidFrom;
  date: string;
  note?: string;
  recurring?: boolean;
};

export type Transfer = {
  id: string;
  date: string;
  from: AccountId;
  to: AccountId;
  amount: number;
  note: string;
};

/** Udhaar money received back from a customer. */
export type Receipt = {
  id: string;
  customerId: string;
  amount: number;
  method: "cash" | "jazzcash" | "bank";
  date: string;
  note?: string;
};

export type Account = {
  id: AccountId;
  name: string;
  kind: "cash" | "bank" | "wallet";
  balance: number;
  last7: number[];
};

export type CashSession = {
  id: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  expectedCash: number;
  countedCash?: number;
  variance?: number;
  cashier: string;
  status: "open" | "closed";
};

export type LedgerEntry = {
  id: string;
  date: string;
  description: string;
  debit: number; // increases what customer owes / we pay
  credit: number; // payment received
  balance: number;
  ref?: string;
};

export type Committee = {
  id: string;
  name: string;
  installment: number;
  members: number;
  months: number;
  dueDay: number;
  payoutDay: number;
  startMonth: string;
  status: "active" | "completed";
  color: string;
};

export type CommitteeMember = {
  id: string;
  committeeId: string;
  name: string;
  phone: string;
  isOrganizer?: boolean;
  payoutMonth: number;
  contributions: Record<number, "paid" | "pending">;
};

export type DaySeries = {
  date: string;
  sales: number;
  cost: number;
  cash: number;
  jazzcash: number;
  card: number;
  udhaar: number;
  bills: number;
};

export type Purchase = {
  id: string;
  supplierId: string;
  supplierName: string;
  invoiceNo: string;
  date: string;
  items: number;
  total: number;
  paid: number;
  status: "paid" | "partial" | "unpaid";
};

export type PurchaseLine = {
  itemId: string;
  name: string;
  qty: number;
  cost: number;
};
