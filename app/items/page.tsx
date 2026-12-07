"use client";

import { ItemSheet } from "@/components/popups/detail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty";
import { Field, SearchInput } from "@/components/ui/field";
import { Modal } from "@/components/ui/overlay";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { margin, stockStatus } from "@/lib/calc";
import { dateFull, dateShort, daysUntil, money, pct, qty as formatQty } from "@/lib/format";
import { batches, CATEGORIES, items } from "@/lib/mock";
import type { Batch, Item } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AlertTriangle, Download, Package, Plus, ScanBarcode, SearchX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

function expiryTone(days: number): "danger" | "warn" | "neutral" {
  if (days <= 3) return "danger";
  if (days <= 7) return "warn";
  return "neutral";
}

function expiryDot(days: number) {
  if (days <= 3) return "bg-danger";
  if (days <= 7) return "bg-warn";
  return "bg-muted/50";
}

function expiryText(days: number) {
  if (days <= 3) return "text-danger";
  if (days <= 7) return "text-warn";
  return "text-muted";
}

function daysLabel(days: number) {
  if (days < 0) return "Expired";
  if (days === 0) return "Today";
  return `${days}d left`;
}

function ExpiryCell({ expiry }: { expiry: string }) {
  const days = daysUntil(expiry);
  return (
    <div className="flex flex-col items-start gap-0.5">
      <Badge tone={expiryTone(days)}>{daysLabel(days)}</Badge>
      <span className="num text-[11px] text-muted">{dateFull(expiry)}</span>
    </div>
  );
}

export default function ItemsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState("items");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("all");
  const [expiry, setExpiry] = useState("all");
  const [selected, setSelected] = useState<Item | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  /** Each item's nearest batch with stock left. */
  const nearestByItem = useMemo(() => {
    const map = new Map<string, Batch>();
    for (const batch of batches) {
      if (batch.qtyRemaining <= 0) continue;
      const current = map.get(batch.itemId);
      if (!current || batch.expiry < current.expiry) map.set(batch.itemId, batch);
    }
    return map;
  }, []);

  const filtersActive = Boolean(search.trim() || category !== "All" || status !== "all" || expiry !== "all");

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (status !== "all" && stockStatus(item) !== status) return false;

      const nearest = nearestByItem.get(item.id);
      if (expiry !== "all") {
        if (!nearest) return false;
        const days = daysUntil(nearest.expiry);
        if (expiry === "expired" && days >= 0) return false;
        if (expiry === "7" && (days < 0 || days > 7)) return false;
        if (expiry === "3" && (days < 0 || days > 3)) return false;
      }

      if (!term) return true;
      return (
        item.name.toLowerCase().includes(term) ||
        item.nameUrdu.includes(term) ||
        item.sku.toLowerCase().includes(term) ||
        (item.barcode?.toLowerCase().includes(term) ?? false)
      );
    });
  }, [search, category, status, expiry, nearestByItem]);

  function clearFilters() {
    setSearch("");
    setCategory("All");
    setStatus("all");
    setExpiry("all");
  }

  const lowCount = items.filter((item) => stockStatus(item) === "low").length;
  const outCount = items.filter((item) => stockStatus(item) === "out").length;
  const stockValue = items.reduce((total, item) => total + item.costPrice * item.stock, 0);
  const expiringCount = batches.filter(
    (batch) => batch.qtyRemaining > 0 && daysUntil(batch.expiry) >= 0 && daysUntil(batch.expiry) <= 7,
  ).length;

  return (
    <>
      <PageHeader
        title="Items & stock"
        subtitle={`${items.length} items · ${batches.length} tracked batches`}
        actions={
          <>
            <Button variant="secondary" onClick={() => toast("Opening catalogue export (demo).", "info")}>
              <Download size={15} /> Export
            </Button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus size={15} /> Add item
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="card p-4">
          <p className="kpi-label">Stock value</p>
          <p className="num mt-1.5 text-[22px] font-semibold">{money(stockValue)}</p>
          <p className="mt-1 text-[11.5px] text-muted">At cost price</p>
        </div>
        <div className="card p-4">
          <p className="kpi-label">Sellable items</p>
          <p className="num mt-1.5 text-[22px] font-semibold">{items.length - outCount}</p>
          <p className="mt-1 text-[11.5px] text-muted">Across {CATEGORIES.length} categories</p>
        </div>
        <div className="card p-4">
          <p className="kpi-label">Low stock</p>
          <p className="num mt-1.5 text-[22px] font-semibold text-warn">{lowCount}</p>
          <p className="mt-1 text-[11.5px] text-muted">At or below reorder level</p>
        </div>
        <div className="card p-4">
          <p className="kpi-label">Out of stock</p>
          <p className="num mt-1.5 text-[22px] font-semibold text-danger">{outCount}</p>
          <p className="mt-1 text-[11.5px] text-muted">Needs a purchase today</p>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              options={[
                { value: "items", label: "Items", count: items.length },
                { value: "batches", label: "Batches & expiry", count: batches.length },
              ]}
              value={tab}
              onChange={setTab}
            />
            {expiringCount > 0 && (
              <Badge tone="warn">{expiringCount} expiring within 7 days</Badge>
            )}
          </div>

          {tab === "items" ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <SearchInput
                placeholder="Search English, Urdu, SKU or barcode…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="sm:max-w-xs"
              />
              <select className="select sm:w-48" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="All">All categories</option>
                {CATEGORIES.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </select>
              <select className="select sm:w-40" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="all">All stock</option>
                <option value="in">In stock</option>
                <option value="low">Low stock</option>
                <option value="out">Out of stock</option>
              </select>
              <select className="select sm:w-48" value={expiry} onChange={(event) => setExpiry(event.target.value)}>
                <option value="all">All expiry</option>
                <option value="7">Expiring within 7 days</option>
                <option value="3">Expiring within 3 days</option>
                <option value="expired">Expired</option>
              </select>
              <span className="text-[12px] text-muted sm:ml-auto">{rows.length} results</span>
            </div>
          ) : null}
        </div>

        {tab === "items" ? (
          rows.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={filtersActive ? "No items match these filters" : "No items yet"}
              description={
                filtersActive
                  ? "Try a different search, category, stock level or expiry window."
                  : "Add your first item to start selling at the counter."
              }
              action={
                filtersActive ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button variant="primary" onClick={() => setAddOpen(true)}>
                    <Plus size={15} /> Add item
                  </Button>
                )
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="hidden md:table-cell">Category</th>
                    <th>Unit</th>
                    <th className="text-right">Cost</th>
                    <th className="text-right">Sale</th>
                    <th className="hidden text-right sm:table-cell">Margin</th>
                    <th className="text-right">Stock</th>
                    <th className="hidden md:table-cell">Nearest expiry</th>
                    <th className="text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item) => {
                    const state = stockStatus(item);
                    const nearest = nearestByItem.get(item.id);
                    const days = nearest ? daysUntil(nearest.expiry) : null;
                    return (
                      <tr
                        key={item.id}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelected(item);
                          setSheetOpen(true);
                        }}
                      >
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#F2F0EA] text-muted">
                              <Package size={14} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium">{item.name}</p>
                              <p className="truncate font-urdu text-[11.5px] text-muted" dir="rtl">
                                {item.nameUrdu}
                              </p>
                              {nearest && days !== null && (
                                <p className="mt-0.5 flex items-center gap-1 md:hidden">
                                  <span className={cn("h-1.5 w-1.5 rounded-full", expiryDot(days))} />
                                  <span className={cn("text-[10.5px]", expiryText(days))}>
                                    {days < 0 ? "Expired" : daysLabel(days)} · {dateShort(nearest.expiry)}
                                  </span>
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="hidden text-[12.5px] text-muted md:table-cell">{item.category}</td>
                        <td className="text-[12px] text-muted">{item.unit}</td>
                        <td className="num text-right text-[12.5px] text-muted">{money(item.costPrice)}</td>
                        <td className="num text-right text-[12.5px] font-medium">{money(item.salePrice)}</td>
                        <td className="num hidden text-right text-[12.5px] text-good sm:table-cell">{pct(margin(item), 1)}</td>
                        <td className={cn("num text-right text-[12.5px]", state !== "in" && "font-medium")}>
                          {formatQty(item.stock)}
                        </td>
                        <td className="hidden md:table-cell">
                          {nearest ? (
                            <ExpiryCell expiry={nearest.expiry} />
                          ) : (
                            <span className="text-[12px] text-muted">—</span>
                          )}
                        </td>
                        <td className="text-right">
                          {state === "out" ? (
                            <Badge tone="danger">Out</Badge>
                          ) : state === "low" ? (
                            <Badge tone="warn">Low</Badge>
                          ) : (
                            <Badge tone="success">In stock</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : batches.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No batches tracked"
            description="Batches appear here after you receive expiry-tracked items in a purchase."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Batch</th>
                  <th>Expiry</th>
                  <th className="text-right">Days left</th>
                  <th className="text-right">Remaining</th>
                  <th className="text-right">Value at cost</th>
                </tr>
              </thead>
              <tbody>
                {batches
                  .slice()
                  .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
                  .map((batch) => {
                    const item = items.find((entry) => entry.id === batch.itemId);
                    const days = daysUntil(batch.expiry);
                    return (
                      <tr
                        key={batch.id}
                        className={cn(item && "cursor-pointer")}
                        onClick={() => {
                          if (!item) return;
                          setSelected(item);
                          setSheetOpen(true);
                        }}
                      >
                        <td>
                          <p className="text-[13px] font-medium">{item?.name}</p>
                          <p className="font-urdu text-[11.5px] text-muted" dir="rtl">
                            {item?.nameUrdu}
                          </p>
                        </td>
                        <td className="num text-[12.5px] text-muted">{batch.batchNo}</td>
                        <td className="text-[12.5px]">{dateFull(batch.expiry)}</td>
                        <td className="text-right">
                          {days < 0 ? (
                            <Badge tone="danger">Expired</Badge>
                          ) : days <= 3 ? (
                            <Badge tone="danger">{days} days</Badge>
                          ) : days <= 7 ? (
                            <Badge tone="warn">{days} days</Badge>
                          ) : (
                            <span className="num text-[12.5px] text-muted">{days} days</span>
                          )}
                        </td>
                        <td className="num text-right text-[12.5px]">{formatQty(batch.qtyRemaining)}</td>
                        <td className="num text-right text-[12.5px] text-muted">
                          {money(batch.cost * batch.qtyRemaining)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-[11.5px] text-muted">
          <span className="flex items-center gap-1.5">
            <ScanBarcode size={13} /> Barcodes work with any USB scanner
          </span>
          <span className="flex items-center gap-1.5">
            <AlertTriangle size={13} className="text-warn" /> Expiry alerts appear 7 days before
          </span>
        </div>
      </Card>

      <ItemSheet key={selected?.id} item={selected} open={sheetOpen} onClose={() => setSheetOpen(false)} />
      <AddItemModal open={addOpen} onClose={() => setAddOpen(false)} />
    </>
  );
}

type AddItemForm = {
  name: string;
  nameUrdu: string;
  category: string;
  unit: string;
  cost: string;
  sale: string;
  opening: string;
  reorder: string;
};

const EMPTY_FORM: AddItemForm = {
  name: "",
  nameUrdu: "",
  category: "",
  unit: "",
  cost: "",
  sale: "",
  opening: "",
  reorder: "",
};

const UNITS: { value: string; label: string }[] = [
  { value: "kg", label: "Kilogram" },
  { value: "g", label: "Gram" },
  { value: "pcs", label: "Pieces" },
  { value: "pack", label: "Pack" },
  { value: "dozen", label: "Dozen" },
  { value: "litre", label: "Litre" },
];

function AddItemModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState<AddItemForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof AddItemForm, string>>>({});

  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM);
      setErrors({});
    }
  }, [open]);

  function update<K extends keyof AddItemForm>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function errorRing(key: keyof AddItemForm) {
    return errors[key] ? "border-danger focus:border-danger focus:ring-danger/15" : "";
  }

  function submit() {
    const next: Partial<Record<keyof AddItemForm, string>> = {};
    const cost = Number(form.cost);
    const sale = Number(form.sale);
    const opening = Number(form.opening);
    const reorder = Number(form.reorder);

    if (!form.name.trim()) next.name = "Enter the item name.";
    if (!form.nameUrdu.trim()) next.nameUrdu = "Enter the Urdu name.";
    if (!form.category) next.category = "Choose a category.";
    if (!form.unit) next.unit = "Choose a unit.";
    if (!form.cost.trim() || !Number.isFinite(cost) || cost <= 0) next.cost = "Enter a cost above 0.";
    if (!form.sale.trim() || !Number.isFinite(sale) || sale <= 0) next.sale = "Enter a sale price above 0.";
    if (!form.opening.trim() || !Number.isFinite(opening) || opening < 0) {
      next.opening = "Enter opening stock of 0 or more.";
    }
    if (!form.reorder.trim() || !Number.isFinite(reorder) || reorder < 0) {
      next.reorder = "Enter a reorder level of 0 or more.";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast("Please complete the highlighted fields.", "error");
      return;
    }

    toast(`"${form.name.trim()}" added to the catalogue (demo).`);
    setForm(EMPTY_FORM);
    onClose();
  }

  const cost = Number(form.cost);
  const sale = Number(form.sale);
  const previewMargin = cost > 0 && sale > 0 ? ((sale - cost) / sale) * 100 : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add item"
      description="New products appear in POS immediately."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            Save item
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Item name"
          className="sm:col-span-2"
          hint={errors.name ? <span className="text-danger">{errors.name}</span> : undefined}
        >
          <input
            className={cn("input", errorRing("name"))}
            placeholder="e.g. Daal Chana 1kg"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
          />
        </Field>
        <Field
          label="Urdu name"
          className="sm:col-span-2"
          hint={errors.nameUrdu ? <span className="text-danger">{errors.nameUrdu}</span> : undefined}
        >
          <input
            className={cn("input font-urdu", errorRing("nameUrdu"))}
            dir="rtl"
            placeholder="دال چنا"
            value={form.nameUrdu}
            onChange={(event) => update("nameUrdu", event.target.value)}
          />
        </Field>
        <Field
          label="Category"
          hint={errors.category ? <span className="text-danger">{errors.category}</span> : undefined}
        >
          <select
            className={cn("select", errorRing("category"))}
            value={form.category}
            onChange={(event) => update("category", event.target.value)}
          >
            <option value="" disabled>
              Select category
            </option>
            {CATEGORIES.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Unit"
          hint={errors.unit ? <span className="text-danger">{errors.unit}</span> : undefined}
        >
          <select
            className={cn("select", errorRing("unit"))}
            value={form.unit}
            onChange={(event) => update("unit", event.target.value)}
          >
            <option value="" disabled>
              Select unit
            </option>
            {UNITS.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Cost price (Rs)"
          hint={errors.cost ? <span className="text-danger">{errors.cost}</span> : undefined}
        >
          <input
            className={cn("input num", errorRing("cost"))}
            inputMode="decimal"
            placeholder="0"
            value={form.cost}
            onChange={(event) => update("cost", event.target.value)}
          />
        </Field>
        <Field
          label="Sale price (Rs)"
          hint={errors.sale ? <span className="text-danger">{errors.sale}</span> : undefined}
        >
          <input
            className={cn("input num", errorRing("sale"))}
            inputMode="decimal"
            placeholder="0"
            value={form.sale}
            onChange={(event) => update("sale", event.target.value)}
          />
        </Field>
        <Field
          label="Opening stock"
          hint={errors.opening ? <span className="text-danger">{errors.opening}</span> : undefined}
        >
          <input
            className={cn("input num", errorRing("opening"))}
            inputMode="decimal"
            placeholder="0"
            value={form.opening}
            onChange={(event) => update("opening", event.target.value)}
          />
        </Field>
        <Field
          label="Reorder level"
          hint={errors.reorder ? <span className="text-danger">{errors.reorder}</span> : undefined}
        >
          <input
            className={cn("input num", errorRing("reorder"))}
            inputMode="decimal"
            placeholder="0"
            value={form.reorder}
            onChange={(event) => update("reorder", event.target.value)}
          />
        </Field>
        {previewMargin !== null && (
          <p
            className={cn(
              "rounded-lg px-3 py-2 text-[12px] sm:col-span-2",
              previewMargin < 0 ? "bg-danger/5 text-danger" : "bg-brand-50/70 text-brand-600",
            )}
          >
            Margin at these prices: <span className="num font-semibold">{previewMargin.toFixed(1)}%</span>
            {previewMargin < 0 && " — sale price is below cost."}
          </p>
        )}
      </div>
    </Modal>
  );
}
