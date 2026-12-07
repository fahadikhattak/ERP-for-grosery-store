"use client";

import { ReceiptModal, type ReceiptData } from "@/components/pos/receipt";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SearchInput } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { money, qty as formatQty, toISODate } from "@/lib/format";
import { CATEGORIES, customers, items, recentSales } from "@/lib/mock";
import type { Item, PaymentMethod, SaleLine } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Banknote,
  Minus,
  Plus,
  ScanBarcode,
  ShoppingCart,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";

const CATEGORY_CHIPS = ["All", ...CATEGORIES];

const favourites = ["itm-011", "itm-019", "itm-020", "itm-021", "itm-005", "itm-014", "itm-016", "itm-002"];

/** A plain number (1–3 digits, optional 2 decimals) means "this quantity", not a search. */
const QTY_ENTRY = /^\d{1,3}(?:\.\d{1,2})?$/;

type CartLine = { item: Item; qty: number };

function roundQty(value: number) {
  return Math.round(value * 100) / 100;
}

function bumpInvoice(invoiceNo: string) {
  const current = Number(invoiceNo.replace(/\D/g, "")) || 0;
  return `INV-${current + 1}`;
}

function nextInvoiceNo() {
  const latest = recentSales.reduce((highest, sale) => {
    const value = Number(sale.invoiceNo.replace(/\D/g, "")) || 0;
    return Math.max(highest, value);
  }, 0);
  return `INV-${latest + 1}`;
}

export default function PosPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [discount, setDiscount] = useState("");
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [invoiceNo, setInvoiceNo] = useState<string>(nextInvoiceNo);
  const searchRef = useRef<HTMLInputElement>(null);
  const billRef = useRef<HTMLDivElement>(null);
  const [billInView, setBillInView] = useState(false);

  useEffect(() => {
    const node = billRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setBillInView(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const term = search.trim().toLowerCase();
  const typedQty = QTY_ENTRY.test(term) && Number(term) > 0 ? Number(term) : null;
  const filterTerm = typedQty !== null ? "" : term;

  const filtered = useMemo(() => {
    return items
      .filter((item) => (category === "All" ? true : item.category === category))
      .filter((item) =>
        filterTerm
          ? item.name.toLowerCase().includes(filterTerm) ||
            item.nameUrdu.includes(filterTerm) ||
            item.sku.toLowerCase().includes(filterTerm) ||
            (item.barcode ?? "").includes(filterTerm)
          : true,
      )
      .sort((a, b) => {
        const aFav = favourites.indexOf(a.id);
        const bFav = favourites.indexOf(b.id);
        if (aFav !== -1 || bFav !== -1) return (aFav === -1 ? 99 : aFav) - (bFav === -1 ? 99 : bFav);
        return a.name.localeCompare(b.name);
      });
  }, [filterTerm, category]);

  // Keep the keyboard highlight inside the visible results.
  useEffect(() => {
    setHighlight(0);
  }, [search, category]);

  const activeIndex = filtered.length === 0 ? -1 : Math.min(highlight, filtered.length - 1);
  const activeItem = activeIndex >= 0 ? filtered[activeIndex] : undefined;

  const subtotal = cart.reduce((total, line) => total + Math.round(line.item.salePrice * line.qty), 0);
  const discountValue = Math.min(Math.max(Math.round((Number(discount) || 0) * 100), 0), subtotal);
  const total = subtotal - discountValue;
  const itemCount = cart.reduce((count, line) => count + line.qty, 0);
  const customer = customers.find((entry) => entry.id === customerId);

  // If items are removed, a too-large discount must shrink with the bill.
  useEffect(() => {
    if ((Number(discount) || 0) * 100 > subtotal) {
      setDiscount(subtotal > 0 ? String(roundQty(subtotal / 100)) : "");
    }
  }, [discount, subtotal]);

  function setQtyFor(item: Item, requested: number) {
    if (item.stock <= 0) {
      toast(`${item.name} is out of stock.`, "error");
      return;
    }
    const desired = roundQty(requested);
    if (!(desired > 0)) return;
    if (desired > item.stock) {
      toast(`Only ${formatQty(item.stock)} ${item.unit} of ${item.name} in stock.`, "error");
    }
    const allowed = Math.min(desired, item.stock);
    setCart((current) =>
      current.some((line) => line.item.id === item.id)
        ? current.map((line) => (line.item.id === item.id ? { ...line, qty: allowed } : line))
        : [...current, { item, qty: allowed }],
    );
  }

  function add(item: Item) {
    const existing = cart.find((line) => line.item.id === item.id);
    setQtyFor(item, (existing?.qty ?? 0) + 1);
  }

  function step(itemId: string, delta: number) {
    const line = cart.find((entry) => entry.item.id === itemId);
    if (!line) return;
    const next = roundQty(line.qty + delta);
    if (next <= 0) {
      setCart((current) => current.filter((entry) => entry.item.id !== itemId));
      return;
    }
    if (next > line.item.stock) {
      toast(`Only ${formatQty(line.item.stock)} ${line.item.unit} of ${line.item.name} in stock.`, "error");
      return;
    }
    setCart((current) =>
      current.map((entry) => (entry.item.id === itemId ? { ...entry, qty: next } : entry)),
    );
  }

  function clearCart() {
    setCart([]);
    setDiscount("");
  }

  function clearSearch() {
    setSearch("");
    setHighlight(0);
    searchRef.current?.focus();
  }

  function changeDiscount(value: string) {
    const cleaned = value
      .replace(/[^\d.]/g, "")
      .replace(/(\..*)\./g, "$1");
    if (cleaned === "") {
      setDiscount("");
      return;
    }
    const [whole, fraction] = cleaned.split(".");
    const normalized = fraction !== undefined ? `${whole}.${fraction.slice(0, 2)}` : whole;
    const maxRupees = subtotal / 100;
    setDiscount(Number(normalized) > maxRupees ? String(roundQty(maxRupees)) : normalized);
  }

  function charge() {
    if (cart.length === 0) {
      toast("Cart is empty — add an item first.", "error");
      return;
    }
    if (payment === "udhaar" && !customerId) {
      toast("Choose a customer for an udhaar sale.", "error");
      return;
    }
    const overStock = cart.find((line) => line.item.stock <= 0 || line.qty > line.item.stock);
    if (overStock) {
      toast(`${overStock.item.name} has only ${formatQty(overStock.item.stock)} in stock.`, "error");
      return;
    }

    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");
    const lines: SaleLine[] = cart.map((line) => ({
      itemId: line.item.id,
      name: line.item.name,
      qty: line.qty,
      unitPrice: line.item.salePrice,
      cost: line.item.costPrice,
      lineTotal: Math.round(line.item.salePrice * line.qty),
    }));

    setReceipt({
      invoiceNo,
      date: `${toISODate(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}:00`,
      customerName: customer?.name ?? "Walk-in",
      lines,
      subtotal,
      discount: discountValue,
      total,
      payment,
    });
    setInvoiceNo((current) => bumpInvoice(current));
    setReceiptOpen(true);
  }

  function finish() {
    setReceiptOpen(false);
    clearCart();
    setPayment("cash");
    setCustomerId("");
    setSearch("");
    setHighlight(0);
    toast("Sale saved. Ready for the next customer.");
    window.setTimeout(() => searchRef.current?.focus(), 60);
  }

  // Keep global shortcuts fresh without re-binding the listener on every keystroke.
  const chargeRef = useRef(charge);
  chargeRef.current = charge;
  const escRef = useRef({ hasSearch: search.length > 0, hasCart: cart.length > 0 });
  escRef.current = { hasSearch: search.length > 0, hasCart: cart.length > 0 };

  useEffect(() => {
    function isTyping(target: EventTarget | null) {
      const node = target as HTMLElement | null;
      if (!node) return false;
      return (
        node.tagName === "INPUT" ||
        node.tagName === "TEXTAREA" ||
        node.tagName === "SELECT" ||
        node.isContentEditable
      );
    }

    function onKey(event: KeyboardEvent) {
      // The receipt modal owns the keyboard while it is open.
      if (document.querySelector('[role="dialog"]')) return;

      if (event.key === "F2") {
        event.preventDefault();
        chargeRef.current();
        return;
      }

      if (event.key === "/" && !isTyping(event.target)) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (event.key !== "Escape") return;
      event.preventDefault();

      const active = document.activeElement as HTMLElement | null;
      // First Esc clears the search, a second Esc clears the bill.
      if (escRef.current.hasSearch) {
        setSearch("");
        setHighlight(0);
        searchRef.current?.focus();
        return;
      }
      if (isTyping(active) && active !== searchRef.current) {
        active?.blur();
        searchRef.current?.focus();
        return;
      }
      if (escRef.current.hasCart) {
        setCart([]);
        setDiscount("");
        setHighlight(0);
        searchRef.current?.focus();
        toast("Bill cleared. Ready for the next customer.", "info");
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toast]);

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((current) => Math.min(current + 1, Math.max(filtered.length - 1, 0)));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((current) => Math.max(current - 1, 0));
      return;
    }
    if (event.key !== "Enter") return;

    event.preventDefault();
    if (!activeItem) {
      toast(typedQty !== null ? "No item to set a quantity on." : "No item matches that search.", "error");
      return;
    }
    if (typedQty !== null) {
      setQtyFor(activeItem, typedQty);
    } else {
      add(activeItem);
    }
    setSearch("");
    setHighlight(0);
  }

  return (
    <>
      <PageHeader
        title="Point of sale"
        subtitle="Search, add, charge. Works with a USB scanner whenever you get one."
        actions={
          <>
            <Badge tone="success" dot>Counter open</Badge>
            <Badge tone="outline">Tax exempt</Badge>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_388px]">
        <Card className="overflow-hidden">
          <div className="space-y-3 border-b border-line p-4">
            <SearchInput
              ref={searchRef}
              autoFocus
              aria-label="Search items by name, Urdu name or barcode"
              placeholder="Search item, Urdu name or scan barcode…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="[&_input]:h-11 [&_input]:text-[14px]"
            />
            {typedQty !== null && activeItem && (
              <div
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11.5px]",
                  activeItem.stock > 0
                    ? "border-brand-200 bg-brand-50 text-brand-700"
                    : "border-danger/20 bg-danger/5 text-danger",
                )}
              >
                <span className="rounded border border-current/20 bg-white px-1.5 py-0.5 text-[10px] font-semibold">
                  Enter
                </span>
                {activeItem.stock > 0 ? (
                  <span>
                    Set qty <b className="num">{formatQty(Math.min(typedQty, activeItem.stock))}</b> for{" "}
                    <b>{activeItem.name}</b>
                  </span>
                ) : (
                  <span>{activeItem.name} is out of stock</span>
                )}
              </div>
            )}
            <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
              {CATEGORY_CHIPS.map((chip) => (
                <button
                  key={chip}
                  onClick={() => setCategory(chip)}
                  className={cn(
                    "whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium transition",
                    category === chip
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-line bg-white text-muted hover:border-brand-200 hover:text-ink",
                  )}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div className="scroll-thin max-h-[calc(100vh-300px)] min-h-[320px] overflow-y-auto p-4">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F2F0EA] text-muted">
                  <ScanBarcode size={19} />
                </span>
                <p className="text-[14px] font-medium">No items found</p>
                <p className="mt-1 text-[12.5px] text-muted">
                  {search ? `Nothing matches “${search.trim()}”.` : "Try another name or scan a barcode."}
                </p>
                {(search || category !== "All") && (
                  <button
                    onClick={() => {
                      clearSearch();
                      setCategory("All");
                    }}
                    className="mt-3 text-[12px] font-medium text-brand-600 underline-offset-2 hover:underline"
                  >
                    Clear search and filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                {filtered.map((item, index) => {
                  const out = item.stock <= 0;
                  const low = item.stock > 0 && item.stock <= item.reorderLevel;
                  const inCart = cart.find((line) => line.item.id === item.id);
                  const isActive = index === activeIndex && !out;
                  return (
                    <button
                      key={item.id}
                      onClick={() => add(item)}
                      disabled={out}
                      aria-label={out ? `${item.name} is out of stock` : `Add ${item.name}`}
                      className={cn(
                        "group relative flex flex-col rounded-lg border bg-white p-3 text-left transition",
                        out
                          ? "cursor-not-allowed border-line opacity-55"
                          : "border-line hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-card",
                        inCart && !out && "border-brand-400 ring-2 ring-brand-500/15",
                        isActive && "border-brand-500 ring-2 ring-brand-500/25",
                      )}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-1">
                        <span className="truncate text-[10px] font-medium uppercase tracking-[0.04em] text-muted">
                          {item.category}
                        </span>
                        {out ? (
                          <Badge tone="danger">Out</Badge>
                        ) : low ? (
                          <Badge tone="warn">{formatQty(item.stock)} left</Badge>
                        ) : (
                          <Badge tone="neutral">{formatQty(item.stock)} left</Badge>
                        )}
                      </div>
                      <p className="line-clamp-2 text-[12.5px] font-semibold leading-snug">{item.name}</p>
                      <p className="mt-0.5 truncate font-urdu text-[12px] leading-relaxed text-muted" dir="rtl">
                        {item.nameUrdu}
                      </p>
                      <div className="mt-auto flex items-end justify-between pt-2.5">
                        <span className="num text-[13px] font-semibold">{money(item.salePrice)}</span>
                        <span className="text-[10.5px] text-muted">/{item.unit}</span>
                      </div>
                      {inCart && (
                        <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand-500 text-[10px] font-semibold text-white">
                          {formatQty(inCart.qty)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        <div id="current-bill" ref={billRef} className="scroll-mt-20 lg:sticky lg:top-[76px] lg:self-start">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <ShoppingCart size={16} className="text-brand-600" />
                <h2 className="text-[14px] font-semibold">Current bill</h2>
                <Badge tone="brand">{formatQty(itemCount)} items</Badge>
              </div>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="flex items-center gap-1 text-[11.5px] font-medium text-muted transition hover:text-danger"
                >
                  <Trash2 size={13} /> Clear
                </button>
              )}
            </div>

            <div className="border-b border-line p-3">
              <div className="relative">
                <UserRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <select
                  className="select h-9 pl-9 text-[12.5px]"
                  value={customerId}
                  onChange={(event) => setCustomerId(event.target.value)}
                  aria-label="Customer"
                >
                  <option value="">Walk-in customer</option>
                  {customers.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                      {entry.balance > 0 ? ` — owes ${money(entry.balance)}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="scroll-thin max-h-[300px] min-h-[150px] overflow-y-auto">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                  <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F0EA] text-muted">
                    <ShoppingCart size={18} />
                  </span>
                  <p className="text-[13px] font-medium">No items yet</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">Tap an item to start the bill.</p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {cart.map((line) => (
                    <li key={line.item.id} className="px-3 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium">{line.item.name}</p>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {money(line.item.salePrice)} / {line.item.unit}
                          </p>
                        </div>
                        <button
                          onClick={() => setCart((current) => current.filter((entry) => entry.item.id !== line.item.id))}
                          className="rounded p-1 text-muted transition hover:bg-danger/5 hover:text-danger"
                          aria-label={`Remove ${line.item.name}`}
                        >
                          <X size={13} />
                        </button>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between">
                        <div className="flex items-center gap-1 rounded-md border border-line p-0.5">
                          <button
                            onClick={() => step(line.item.id, -1)}
                            className="grid h-6 w-6 place-items-center rounded text-muted transition hover:bg-[#F2F0EA] hover:text-ink"
                            aria-label={`Decrease ${line.item.name}`}
                          >
                            <Minus size={12} />
                          </button>
                          <span className="num w-8 text-center text-[12px] font-medium">{formatQty(line.qty)}</span>
                          <button
                            onClick={() => step(line.item.id, 1)}
                            className="grid h-6 w-6 place-items-center rounded text-muted transition hover:bg-[#F2F0EA] hover:text-ink"
                            aria-label={`Increase ${line.item.name}`}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <span className="num text-[13px] font-semibold">
                          {money(Math.round(line.item.salePrice * line.qty))}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2.5 border-t border-line p-4">
              <div className="flex items-center justify-between text-[12.5px] text-muted">
                <span>Subtotal</span>
                <span className="num">{money(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-[12.5px] text-muted">
                <span>Discount</span>
                <div className="relative w-24">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px]">Rs</span>
                  <input
                    aria-label="Discount in rupees"
                    className="input num h-8 pl-7 text-right text-[12px]"
                    inputMode="decimal"
                    placeholder="0"
                    value={discount}
                    disabled={cart.length === 0}
                    onChange={(event) => changeDiscount(event.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2.5">
                <span className="text-[13px] font-semibold">Total</span>
                <span className="num text-[22px] font-semibold tracking-[-0.02em]">{money(total)}</span>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-muted">Payment</p>
                <Segmented
                  options={[
                    { value: "cash", label: "Cash" },
                    { value: "jazzcash", label: "JazzCash" },
                    { value: "card", label: "Card" },
                    { value: "udhaar", label: "Udhaar" },
                  ]}
                  value={payment}
                  onChange={(value) => setPayment(value as PaymentMethod)}
                />
                {payment === "udhaar" && (
                  <p className={cn("mt-1.5 text-[11px]", customerId ? "text-muted" : "text-warn")}>
                    {customerId
                      ? `Adding ${money(total)} to ${customer?.name ?? "customer"}'s khata.`
                      : "Udhaar needs a customer — choose one above."}
                  </p>
                )}
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full justify-between"
                onClick={charge}
                disabled={cart.length === 0}
              >
                <span className="flex items-center gap-2">
                  <Banknote size={17} /> Charge
                </span>
                <span className="num">{money(total)}</span>
              </Button>
              <p className="text-center text-[10.5px] text-muted">
                <span className="rounded border border-line bg-white px-1 py-0.5">F2</span> charge ·{" "}
                <span className="rounded border border-line bg-white px-1 py-0.5">/</span> search ·{" "}
                <span className="rounded border border-line bg-white px-1 py-0.5">Esc</span> clear
              </p>
            </div>
          </Card>
        </div>
      </div>

      {cart.length > 0 && !billInView && (
        <div className="fixed inset-x-0 bottom-[58px] z-30 px-3 pb-2 lg:hidden">
          <button
            onClick={() => billRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="flex w-full items-center justify-between rounded-xl bg-brand-500 px-4 py-3 text-white shadow-pop"
          >
            <span className="flex items-center gap-2 text-[13px] font-medium">
              <ShoppingCart size={16} /> View bill · {formatQty(itemCount)} items
            </span>
            <span className="num text-[15px] font-semibold">{money(total)}</span>
          </button>
        </div>
      )}

      <ReceiptModal open={receiptOpen} onClose={finish} receipt={receipt} />
    </>
  );
}
