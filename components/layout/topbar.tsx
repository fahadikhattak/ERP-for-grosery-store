"use client";

import { ExpenseModal } from "@/components/popups/expense";
import { Button } from "@/components/ui/button";
import { dateFull, initials, money, toISODate } from "@/lib/format";
import { accounts } from "@/lib/mock/accounts";
import { findNav } from "@/lib/nav";
import { Banknote, Calendar, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export function Topbar() {
  const pathname = usePathname();
  const nav = findNav(pathname);
  const cash = accounts.find((account) => account.id === "cash")!;
  const [expenseOpen, setExpenseOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-paper/85 px-4 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/" className="flex min-w-0 items-center gap-2 lg:hidden">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-500 text-white">
              <Banknote size={14} />
            </span>
            <span className="truncate text-[13px] font-semibold">
              {nav.href === "/" ? "iQra Traders" : nav.label}
            </span>
          </Link>
          <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-[12.5px] text-muted lg:flex">
            <span>{nav.group}</span>
            <span className="text-line">/</span>
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-ink">{nav.label}</span>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="hidden items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12px] text-muted md:flex"
            suppressHydrationWarning
          >
            <Calendar size={14} />
            {dateFull(toISODate(new Date()))}
          </span>
          <Link
            href="/accounts"
            title="Cash in hand"
            className="flex items-center gap-1.5 rounded-lg border border-brand-100 bg-brand-50 px-2.5 py-1.5 text-[12.5px] font-semibold text-brand-600 transition hover:bg-brand-100"
          >
            <Banknote size={15} />
            <span className="num">{money(cash.balance)}</span>
          </Link>
          <Button variant="primary" size="sm" className="hidden sm:inline-flex" onClick={() => setExpenseOpen(true)}>
            <Plus size={15} /> Add Expense
          </Button>
          <button
            onClick={() => setExpenseOpen(true)}
            className="grid h-8 w-8 place-items-center rounded-full bg-brand-500 text-[11px] font-semibold text-white sm:hidden"
            aria-label="Add expense"
          >
            <Plus size={16} />
          </button>
          <div
            title="Owner"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-[11px] font-semibold text-brand-600"
          >
            {initials("Owner")}
          </div>
        </div>
      </header>

      <ExpenseModal open={expenseOpen} onClose={() => setExpenseOpen(false)} />
    </>
  );
}
