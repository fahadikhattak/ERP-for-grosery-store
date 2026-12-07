"use client";

import { PurchaseDetailSheet } from "@/components/popups/purchase-detail";
import { PurchaseEntryModal } from "@/components/popups/purchase-entry";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { SearchInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { useToast } from "@/components/ui/toast";
import { daysBetween, dateFull, money } from "@/lib/format";
import { purchases, suppliers } from "@/lib/mock";
import type { Purchase } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Building2, Download, Plus, ReceiptText, SearchX, Truck, Wallet, X } from "lucide-react";
import { useMemo, useState } from "react";

export default function PurchasesPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [supplier, setSupplier] = useState("all");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Purchase | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [entryOpen, setEntryOpen] = useState(false);

  const payable = suppliers.reduce((total, entry) => total + entry.balance, 0);
  const recent = purchases.filter((purchase) => daysBetween(purchase.date) <= 30);
  const recentValue = recent.reduce((total, purchase) => total + purchase.total, 0);
  const unpaid = purchases.filter((purchase) => purchase.total > purchase.paid).length;
  const filtersActive = Boolean(search.trim() || supplier !== "all" || status !== "all");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return purchases
      .filter((purchase) => {
        if (
          term &&
          !purchase.supplierName.toLowerCase().includes(term) &&
          !purchase.invoiceNo.toLowerCase().includes(term)
        ) {
          return false;
        }
        if (supplier !== "all" && purchase.supplierId !== supplier) return false;
        if (status !== "all" && purchase.status !== status) return false;
        return true;
      })
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [search, supplier, status]);

  function clearFilters() {
    setSearch("");
    setSupplier("all");
    setStatus("all");
  }

  return (
    <>
      <PageHeader
        title="Purchases"
        subtitle="Stock coming in, and what you still owe suppliers."
        actions={
          <>
            <Button variant="secondary" onClick={() => toast("Purchase export will connect to the backend later.", "info")}>
              <Download size={15} /> Export
            </Button>
            <Button variant="primary" onClick={() => setEntryOpen(true)}>
              <Plus size={15} /> New purchase
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          label="Supplier payables"
          value={money(payable)}
          hint={`${unpaid} invoices not fully paid · matches supplier ledger`}
          icon={Wallet}
          tone="warn"
        />
        <Stat
          label="Purchases (30 days)"
          value={money(recentValue)}
          hint={`${recent.length} invoices received`}
          icon={Truck}
        />
        <Stat
          label="Average invoice"
          value={money(recentValue / Math.max(recent.length, 1))}
          hint="Across the last 30 days"
          icon={ReceiptText}
          tone="info"
        />
        <Stat label="Suppliers" value={String(suppliers.length)} hint="Active accounts" icon={Building2} tone="neutral" />
      </div>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <div>
            <h2 className="text-[14px] font-semibold">Purchase invoices</h2>
            <p className="mt-0.5 text-[12px] text-muted">Click a row to see the full invoice and its line items.</p>
          </div>
          <Badge tone="outline">
            {filtered.length} of {purchases.length} invoices
          </Badge>
        </div>

        <div className="grid gap-2 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_160px_auto]">
          <SearchInput
            placeholder="Search supplier or invoice no…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search purchases"
          />
          <select
            className="select"
            aria-label="Filter by supplier"
            value={supplier}
            onChange={(event) => setSupplier(event.target.value)}
          >
            <option value="all">All suppliers</option>
            {suppliers.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
          <select
            className="select"
            aria-label="Filter by status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
          </select>
          <div className="flex items-center justify-end">
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X size={14} /> Clear filters
              </Button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={filtersActive ? SearchX : ReceiptText}
            title={filtersActive ? "No purchases match these filters" : "No purchases yet"}
            description={
              filtersActive
                ? "Try a different supplier or status, or clear the filters."
                : "Supplier invoices recorded from purchase entry will appear here."
            }
            action={
              filtersActive ? (
                <Button variant="secondary" onClick={clearFilters}>
                  <X size={14} /> Clear filters
                </Button>
              ) : (
                <Button variant="primary" onClick={() => setEntryOpen(true)}>
                  <Plus size={15} /> New purchase
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Invoice no</th>
                  <th>Date</th>
                  <th className="text-right">Items</th>
                  <th className="text-right">Total</th>
                  <th className="hidden text-right sm:table-cell">Paid</th>
                  <th className="text-right">Payable</th>
                  <th className="text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((purchase) => {
                  const balance = Math.max(purchase.total - purchase.paid, 0);
                  return (
                    <tr
                      key={purchase.id}
                      className="cursor-pointer"
                      onClick={() => {
                        setSelected(purchase);
                        setSheetOpen(true);
                      }}
                    >
                      <td className="max-w-[190px] truncate text-[12.5px] font-medium">{purchase.supplierName}</td>
                      <td className="num whitespace-nowrap text-[12.5px]">{purchase.invoiceNo}</td>
                      <td className="whitespace-nowrap text-[12px] text-muted">{dateFull(purchase.date)}</td>
                      <td className="num text-right text-[12.5px] text-muted">{purchase.items}</td>
                      <td className="num whitespace-nowrap text-right text-[12.5px] font-medium">{money(purchase.total)}</td>
                      <td className="num hidden whitespace-nowrap text-right text-[12.5px] text-muted sm:table-cell">
                        {money(purchase.paid)}
                      </td>
                      <td className={cn("num whitespace-nowrap text-right text-[12.5px]", balance > 0 ? "text-warn" : "text-muted")}>
                        {balance > 0 ? money(balance) : "—"}
                      </td>
                      <td className="text-right">
                        <Badge tone={purchase.status === "paid" ? "success" : purchase.status === "partial" ? "warn" : "danger"}>
                          {purchase.status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[11.5px] text-muted">
          <span>
            Showing {filtered.length} of {purchases.length} invoices
          </span>
          <span className="num">
            Payable on screen {money(filtered.reduce((total, purchase) => total + Math.max(purchase.total - purchase.paid, 0), 0))}
          </span>
        </div>
      </Card>

      <PurchaseDetailSheet purchase={selected} open={sheetOpen} onClose={() => setSheetOpen(false)} />
      <PurchaseEntryModal open={entryOpen} onClose={() => setEntryOpen(false)} />
    </>
  );
}
