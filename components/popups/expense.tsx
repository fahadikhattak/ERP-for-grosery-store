"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/overlay";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { money, toISODate } from "@/lib/format";
import { accounts, EXPENSE_CATEGORIES, EXPENSE_TYPE_LABEL, expenses } from "@/lib/mock";
import type { Expense, ExpenseType, PaidFrom } from "@/lib/types";
import { Home, MoreHorizontal, Plus, Store } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

const typeOptions = [
  { value: "home" as ExpenseType, label: "Home", icon: Home },
  { value: "shop" as ExpenseType, label: "Shop", icon: Store },
  { value: "other" as ExpenseType, label: "Other", icon: MoreHorizontal },
];

export function ExpenseModal({
  open,
  onClose,
  defaultType = "shop",
  categories = EXPENSE_CATEGORIES,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  defaultType?: ExpenseType;
  categories?: Record<ExpenseType, string[]>;
  onSaved?: (expense: Expense) => void;
}) {
  const { toast } = useToast();
  const [type, setType] = useState<ExpenseType>(defaultType);
  const [category, setCategory] = useState(categories[defaultType][0] ?? "");
  const [amount, setAmount] = useState("");
  const [paidFrom, setPaidFrom] = useState<PaidFrom>("cash");
  const [date, setDate] = useState(toISODate(new Date()));
  const [note, setNote] = useState("");
  const [recurring, setRecurring] = useState(false);

  const resetForm = useCallback(() => {
    setType(defaultType);
    setCategory(categories[defaultType][0] ?? "");
    setAmount("");
    setPaidFrom("cash");
    setDate(toISODate(new Date()));
    setNote("");
    setRecurring(false);
  }, [defaultType, categories]);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [resetForm, onClose]);

  useEffect(() => {
    if (open) resetForm();
  }, [open, resetForm]);

  function changeType(next: ExpenseType) {
    setType(next);
    setCategory(categories[next][0] ?? "");
  }

  function changeAmount(next: string) {
    const cleaned = next.replace(/[^0-9.]/g, "");
    const [whole, ...rest] = cleaned.split(".");
    setAmount(rest.length > 0 ? `${whole}.${rest.join("").slice(0, 2)}` : whole);
  }

  function save() {
    const value = Number(amount);
    const today = toISODate(new Date());

    if (!category) {
      toast("Choose a subcategory before saving.", "error");
      return;
    }
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      toast("Enter an amount greater than zero.", "error");
      return;
    }
    if (!date) {
      toast("Choose a date for this expense.", "error");
      return;
    }
    if (date > today) {
      toast("Expense date cannot be in the future.", "error");
      return;
    }

    const expense: Expense = {
      id: `exp-local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      category,
      amount: Math.round(value * 100),
      paidFrom,
      date,
      note: note.trim() || undefined,
      recurring,
    };

    onSaved?.(expense);
    toast(`${EXPENSE_TYPE_LABEL[type]} expense recorded — ${money(expense.amount)} · ${category}`);
    handleClose();
  }

  const paidFromHint =
    paidFrom === "cash"
      ? "Reduces the counter galla balance."
      : paidFrom === "owner"
        ? "Recorded as owner drawings, not paid from shop cash."
        : "Paid from this transfer account.";

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add expense"
      description="Home, shop and other spending are kept separate."
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Save expense
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Segmented options={typeOptions} value={type} onChange={changeType} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Subcategory" htmlFor="expense-category">
            <select
              id="expense-category"
              className="select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories[type].length === 0 && <option value="">No categories yet</option>}
              {categories[type].map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Amount (PKR)" htmlFor="expense-amount">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-muted">
                Rs
              </span>
              <input
                id="expense-amount"
                className="input num pl-9 text-right"
                inputMode="decimal"
                placeholder="0"
                value={amount}
                onChange={(event) => changeAmount(event.target.value)}
                autoFocus
              />
            </div>
          </Field>

          <Field label="Paid from" hint={paidFromHint} htmlFor="expense-paid-from">
            <select
              id="expense-paid-from"
              className="select"
              value={paidFrom}
              onChange={(event) => setPaidFrom(event.target.value as PaidFrom)}
            >
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
              <option value="owner">Owner (drawings)</option>
            </select>
          </Field>

          <Field label="Date" htmlFor="expense-date">
            <input
              id="expense-date"
              type="date"
              className="input"
              value={date}
              max={toISODate(new Date())}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>
        </div>

        <Field label="Note (optional)" htmlFor="expense-note">
          <input
            id="expense-note"
            className="input"
            placeholder="e.g. WAPDA bill for November"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>

        <button
          type="button"
          aria-pressed={recurring}
          onClick={() => setRecurring((current) => !current)}
          className="flex w-full items-center justify-between rounded-lg border border-line bg-paper/60 px-3.5 py-2.5 text-left"
        >
          <span>
            <span className="block text-[13px] font-medium">Recurring expense</span>
            <span className="block text-[11.5px] text-muted">Rent, salaries and bills repeat every month.</span>
          </span>
          <span
            className={`relative h-5 w-9 shrink-0 rounded-full transition ${
              recurring ? "bg-brand-500" : "bg-[#D8D4CA]"
            }`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                recurring ? "left-[18px]" : "left-0.5"
              }`}
            />
          </span>
        </button>

        <div className="flex items-start gap-2 rounded-lg bg-brand-50/70 px-3 py-2 text-[12px] text-brand-600">
          <Badge tone="brand">Tip</Badge>
          <span>
            {paidFrom === "owner"
              ? "Owner-paid expenses are drawings: they are reported apart from shop profit."
              : paidFrom === "cash"
                ? "Counter cash expenses appear in the Cash Counter reconciliation automatically."
                : "Transfer-account expenses reduce that account's balance."}
          </span>
        </div>
      </div>
    </Modal>
  );
}

export function CategoryManager({
  open,
  onClose,
  categories = EXPENSE_CATEGORIES,
  expenses: expenseList = expenses,
  onAddCategory,
}: {
  open: boolean;
  onClose: () => void;
  categories?: Record<ExpenseType, string[]>;
  expenses?: Expense[];
  onAddCategory?: (type: ExpenseType, name: string) => void;
}) {
  const { toast } = useToast();
  const [type, setType] = useState<ExpenseType>("shop");
  const [draft, setDraft] = useState("");
  const [custom, setCustom] = useState<Record<ExpenseType, string[]>>({
    home: [],
    shop: [],
    other: [],
  });

  const list = useMemo(
    () => Array.from(new Set([...categories[type], ...custom[type]])),
    [categories, custom, type],
  );

  const usage = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const expense of expenseList) {
      if (expense.type !== type) continue;
      const current = map.get(expense.category) ?? { total: 0, count: 0 };
      current.total += expense.amount;
      current.count += 1;
      map.set(expense.category, current);
    }
    return map;
  }, [expenseList, type]);

  const totalUsed = useMemo(
    () => [...usage.values()].reduce((total, entry) => total + entry.total, 0),
    [usage],
  );

  const handleClose = useCallback(() => {
    setDraft("");
    onClose();
  }, [onClose]);

  function add() {
    const name = draft.trim();
    if (!name) {
      toast("Enter a category name.", "error");
      return;
    }
    if (list.some((category) => category.toLowerCase() === name.toLowerCase())) {
      toast(`"${name}" already exists in ${EXPENSE_TYPE_LABEL[type]}.`, "error");
      return;
    }

    setCustom((current) => ({ ...current, [type]: [...current[type], name] }));
    onAddCategory?.(type, name);
    toast(`Category "${name}" added to ${EXPENSE_TYPE_LABEL[type]}.`);
    setDraft("");
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Expense categories"
      description="Structure the three books — Home, Shop and Other."
      size="lg"
      footer={
        <Button variant="primary" onClick={handleClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-4">
        <Segmented options={typeOptions} value={type} onChange={setType} />

        <div className="divide-y divide-line rounded-lg border border-line">
          {list.map((category) => {
            const used = usage.get(category);
            return (
              <div key={category} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px]">{category}</p>
                  <p className="text-[11px] text-muted">
                    {used?.count ?? 0} {used?.count === 1 ? "entry" : "entries"}
                  </p>
                </div>
                <span className="num shrink-0 text-[12px] text-muted">
                  {used ? money(used.total) : "—"}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between rounded-lg bg-paper/60 px-3.5 py-2.5 text-[12px]">
          <span className="text-muted">Recorded spending</span>
          <span className="num font-medium">{money(totalUsed)}</span>
        </div>

        <div className="flex gap-2">
          <input
            className="input"
            placeholder="New category name"
            aria-label={`New ${EXPENSE_TYPE_LABEL[type]} category`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              // Keep Enter inside the add field so the modal does not close.
              event.preventDefault();
              event.stopPropagation();
              add();
            }}
          />
          <Button variant="subtle" onClick={add}>
            <Plus size={15} /> Add
          </Button>
        </div>

        <p className="text-[11.5px] text-muted">
          New categories appear in the Add Expense form for this book.
        </p>
      </div>
    </Modal>
  );
}
