"use client";

import { Sheet } from "@/components/ui/overlay";
import { allNavItems, navGroups } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { LayoutDashboard, MoreHorizontal, Receipt, ReceiptText, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const quick = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pos", label: "POS", icon: ShoppingCart },
  { href: "/sales", label: "Sales", icon: ReceiptText },
  { href: "/expenses", label: "Expenses", icon: Receipt },
];

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const moreActive = !quick.some((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
  );

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {quick.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 text-[10.5px] font-medium",
                  active ? "text-brand-600" : "text-muted",
                )}
              >
                <Icon size={19} strokeWidth={active ? 2.1 : 1.8} />
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            className={cn(
              "flex flex-col items-center gap-1 py-2 text-[10.5px] font-medium",
              moreActive ? "text-brand-600" : "text-muted",
            )}
          >
            <MoreHorizontal size={19} strokeWidth={moreActive ? 2.1 : 1.8} />
            More
          </button>
        </div>
      </nav>

      <Sheet open={open} onClose={() => setOpen(false)} title="All sections" description="Everything in the ERP">
        <div className="px-4 pb-8">
          {navGroups.map((group) => (
            <div key={group.label} className="pt-4">
              <p className="px-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted/70">
                {group.label}
              </p>
              <div className="divide-y divide-line overflow-hidden rounded-lg border border-line">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-[44px] items-center gap-3 px-3.5 py-3 text-[13.5px]",
                        active ? "bg-brand-50 font-medium text-brand-600" : "bg-white",
                      )}
                    >
                      <Icon size={17} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="pt-6 text-center text-[11px] text-muted">
            {allNavItems.length} sections · UI prototype with mock data
          </p>
        </div>
      </Sheet>
    </>
  );
}
