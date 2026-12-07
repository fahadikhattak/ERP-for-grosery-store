"use client";

import { accounts, cashSessions, customers } from "@/lib/mock";
import { money, timeShort } from "@/lib/format";
import { navGroups } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Banknote, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Sidebar() {
  const pathname = usePathname();
  const cashAccount = accounts.find((account) => account.id === "cash");
  const openSession = cashSessions.find((session) => session.status === "open");
  const customersWithBalance = customers.filter((customer) => customer.balance > 0).length;

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[240px] flex-col border-r border-line bg-white lg:flex">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-5">
        <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-brand-500 text-white shadow-sm">
          <Store size={18} strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold leading-tight tracking-[-0.01em]">iQra Traders</p>
          <p className="text-[11px] text-muted">Grocery ERP</p>
        </div>
      </div>

      <nav className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted/70">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                const showUdhaarCount = item.href === "/udhaar" && customersWithBalance > 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition",
                      active
                        ? "bg-brand-50 text-brand-600"
                        : "text-[#4A504C] hover:bg-[#F6F4EF] hover:text-ink",
                    )}
                  >
                    <Icon size={17} strokeWidth={active ? 2.1 : 1.85} className="shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {showUdhaarCount && (
                      <span
                        className="num ml-auto rounded bg-danger/10 px-1.5 text-[10.5px] font-semibold text-danger"
                        title={`${customersWithBalance} customers with udhaar`}
                      >
                        {customersWithBalance}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <Link
          href="/accounts"
          className="block rounded-lg border border-line bg-paper/70 p-3 transition hover:border-brand-200 hover:bg-brand-50/40"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              Counter
            </span>
            <span
              className={cn(
                "flex items-center gap-1.5 text-[11px] font-medium",
                openSession ? "text-good" : "text-muted",
              )}
            >
              <span
                className={cn("h-1.5 w-1.5 rounded-full", openSession ? "bg-good" : "bg-muted/50")}
              />
              {openSession ? "Open" : "Closed"}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Banknote size={15} className="text-brand-500" />
            <span className="num text-[15px] font-semibold">{money(cashAccount?.balance ?? 0)}</span>
          </div>
          <p className="mt-1 text-[11px] text-muted">
            {openSession
              ? `Opened ${timeShort(openSession.openedAt)} · ${openSession.cashier}`
              : "No session open"}
          </p>
        </Link>
      </div>
    </aside>
  );
}
