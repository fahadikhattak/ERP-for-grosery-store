"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/overlay";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import {
  CalendarDays,
  CircleDollarSign,
  Database,
  Download,
  HardDrive,
  Plus,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { useState } from "react";

type ShopUser = {
  name: string;
  role: string;
  detail: string;
  tone: "success" | "info";
};

const INITIAL_USERS: ShopUser[] = [
  { name: "Owner", role: "Owner", detail: "Full access · PIN 1234", tone: "success" },
  { name: "Helper", role: "Cashier", detail: "POS and cash closing only", tone: "info" },
];

export default function SettingsPage() {
  const { toast } = useToast();
  const [resetOpen, setResetOpen] = useState(false);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [autoBackup, setAutoBackup] = useState(true);
  const [users, setUsers] = useState<ShopUser[]>(INITIAL_USERS);
  const [newUserName, setNewUserName] = useState("");
  const [newUserRole, setNewUserRole] = useState<"Cashier" | "Manager">("Cashier");

  function addUser() {
    const name = newUserName.trim();
    if (!name) return;
    setUsers((current) => [
      ...current,
      {
        name,
        role: newUserRole,
        detail:
          newUserRole === "Cashier"
            ? "POS and cash closing only"
            : "Sales, items, purchases and reports",
        tone: newUserRole === "Cashier" ? "info" : "success",
      },
    ]);
    setNewUserName("");
    setNewUserRole("Cashier");
    setAddUserOpen(false);
    toast(`User "${name}" added (demo).`);
  }

  function toggleAutoBackup() {
    const next = !autoBackup;
    setAutoBackup(next);
    toast(`Nightly backup turned ${next ? "on" : "off"}.`, "info");
  }

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Shop identity, receipts, users and data safety."
        actions={<Badge tone="outline">UI prototype · mock data</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Shop profile" subtitle="Appears on every receipt" />
          <CardBody>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                toast("Shop profile saved (demo).");
              }}
            >
              <Field label="Shop name" htmlFor="shop-name">
                <input id="shop-name" className="input" defaultValue="iQra Traders" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone" htmlFor="shop-phone">
                  <input id="shop-phone" className="input num" defaultValue="0300-1234567" />
                </Field>
                <Field label="NTN (optional)" htmlFor="shop-ntn">
                  <input id="shop-ntn" className="input num" placeholder="Not provided yet" />
                </Field>
              </div>
              <Field
                label="Address"
                htmlFor="shop-address"
                hint="The shop address has not been provided yet. It prints on receipts once added."
              >
                <input id="shop-address" className="input" placeholder="Add shop address" />
              </Field>
              <Button type="submit" variant="primary">
                Save profile
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Receipt & selling" subtitle="How bills print and behave" />
          <CardBody>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                toast("Receipt settings saved (demo).");
              }}
            >
              <Field label="Receipt footer" htmlFor="receipt-footer">
                <textarea
                  id="receipt-footer"
                  className="textarea min-h-[76px]"
                  defaultValue="Shukriya! Phir tashreef laayen."
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Receipt width" htmlFor="receipt-width">
                  <select id="receipt-width" className="select" defaultValue="80">
                    <option value="80">80mm thermal</option>
                    <option value="58">58mm thermal</option>
                    <option value="a4">A4 / A5 paper</option>
                  </select>
                </Field>
                <Field label="Loose item decimals" htmlFor="loose-decimals">
                  <select id="loose-decimals" className="select" defaultValue="2">
                    <option value="0">Whole units only</option>
                    <option value="2">Two decimals (kg)</option>
                    <option value="3">Three decimals (grams)</option>
                  </select>
                </Field>
              </div>
              <label className="flex items-center justify-between rounded-lg border border-line bg-paper/60 px-3.5 py-2.5">
                <span>
                  <span className="block text-[13px] font-medium">Round bill totals</span>
                  <span className="block text-[11.5px] text-muted">Round to the nearest rupee at checkout.</span>
                </span>
                <input type="checkbox" defaultChecked className="h-4 w-4 accent-[#0F6B4F]" />
              </label>
              <Button type="submit" variant="primary">
                Save receipt settings
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Currency & formats" subtitle="How money and dates display across the ERP" />
          <CardBody>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                toast("Currency and date format saved (demo).");
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Currency" htmlFor="currency" hint="Single-shop workflow is locked to PKR.">
                  <select id="currency" className="select" defaultValue="PKR" disabled>
                    <option value="PKR">PKR — Rs</option>
                  </select>
                </Field>
                <Field label="Date format" htmlFor="date-format" hint="Example: 03 Dec 2026">
                  <select id="date-format" className="select" defaultValue="dd-mmm-yyyy">
                    <option value="dd-mmm-yyyy">dd MMM yyyy</option>
                    <option value="dd-mm-yyyy">dd/MM/yyyy</option>
                    <option value="mmm-dd-yyyy">MMM dd, yyyy</option>
                  </select>
                </Field>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-paper/60 px-3.5 py-3">
                <span className="flex items-center gap-2 text-[12px] text-muted">
                  <CircleDollarSign size={15} className="text-brand-500" />
                  Money
                  <span className="num font-semibold text-ink">Rs 1,250</span>
                </span>
                <span className="flex items-center gap-2 text-[12px] text-muted">
                  <CalendarDays size={15} className="text-brand-500" />
                  Date
                  <span className="num font-semibold text-ink">03 Dec 2026</span>
                </span>
              </div>
              <Button type="submit" variant="primary">
                Save formats
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Users"
            subtitle="Owner sees everything, helpers get the counter tools they need"
            action={
              <Button size="sm" variant="secondary" onClick={() => setAddUserOpen(true)}>
                <Plus size={14} /> Add
              </Button>
            }
          />
          <div className="divide-y divide-line">
            {users.map((user, index) => (
              <div key={`${user.name}-${index}`} className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#F2F0EA] text-muted">
                  <UserRound size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium">{user.name}</p>
                  <p className="text-[11.5px] text-muted">{user.detail}</p>
                </div>
                <Badge tone={user.tone}>{user.role}</Badge>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11.5px] text-muted">
            <ShieldCheck size={14} className="text-brand-500" />
            PIN login keeps the counter secure without slowing down service.
          </div>
        </Card>

        <Card>
          <CardHeader title="Backup & data" subtitle="Nothing leaves this machine" />
          <CardBody className="space-y-3">
            <div className="rounded-lg border border-line bg-paper/60 p-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[13px] font-medium">
                  <HardDrive size={15} /> Local database
                </span>
                <Badge tone="success" dot>Healthy</Badge>
              </div>
              <p className="mt-1 text-[11.5px] text-muted">Last backup 2 hours ago · OneDrive folder</p>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-2.5">
              <span>
                <span className="block text-[13px] font-medium">Automatic nightly backup</span>
                <span className="block text-[11.5px] text-muted">Keep 30 versions in the cloud folder.</span>
              </span>
              <button
                type="button"
                onClick={toggleAutoBackup}
                className={`relative h-5 w-9 shrink-0 rounded-full transition ${autoBackup ? "bg-brand-500" : "bg-[#D8D4CA]"}`}
                aria-label="Toggle automatic backup"
                aria-pressed={autoBackup}
              >
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${autoBackup ? "left-[18px]" : "left-0.5"}`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => toast("Backup created (demo).")}>
                <Database size={15} /> Backup now
              </Button>
              <Button variant="secondary" onClick={() => toast("Data export prepared (demo).", "info")}>
                <Download size={15} /> Export all
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Danger zone" subtitle="Careful actions for this prototype" />
          <CardBody>
            <div className="rounded-lg border border-danger/20 bg-danger/5 px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-medium text-danger">Reset demo data</p>
                  <p className="text-[11.5px] text-muted">Restores the mock dataset. No real shop data exists here.</p>
                </div>
                <Button variant="dangerGhost" onClick={() => setResetOpen(true)}>
                  <Trash2 size={15} /> Reset
                </Button>
              </div>
            </div>
            <p className="mt-3 text-[11.5px] text-muted">
              The live app will replace this with typed confirmation and a server-side backup before any deletion.
            </p>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Prototype notes" subtitle="Where the real backend will plug in" />
          <CardBody>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { title: "Mock data", body: "lib/mock/*.ts holds every record. Swap each array for an API call." },
                { title: "Business maths", body: "lib/calc.ts owns profit, cash and aging formulas — reuse it server-side." },
                { title: "Popups & forms", body: "components/popups/*.tsx contain the create/edit flows to wire up." },
              ].map((item) => (
                <div key={item.title} className="rounded-lg border border-line bg-paper/50 p-3.5">
                  <p className="text-[12.5px] font-semibold">{item.title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{item.body}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <Modal
        open={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        title="Add user"
        description="Give a helper access to the counter."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddUserOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={addUser} disabled={!newUserName.trim()}>
              Add user
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name" htmlFor="new-user-name">
            <input
              id="new-user-name"
              className="input"
              value={newUserName}
              onChange={(event) => setNewUserName(event.target.value)}
              placeholder="e.g. Bilal"
              autoFocus
            />
          </Field>
          <Field label="Role" htmlFor="new-user-role">
            <select
              id="new-user-role"
              className="select"
              value={newUserRole}
              onChange={(event) => setNewUserRole(event.target.value as "Cashier" | "Manager")}
            >
              <option value="Cashier">Cashier — POS and cash closing</option>
              <option value="Manager">Manager — sales, items and reports</option>
            </select>
          </Field>
          <p className="text-[11.5px] text-muted">
            New users get a 4-digit PIN after saving. This prototype only adds them to the demo list.
          </p>
        </div>
      </Modal>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        description="This prototype only resets the in-memory mock data."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                toast("Demo data reset.");
                setResetOpen(false);
              }}
            >
              Reset data
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">
          Every screen will return to its original demo values. No real shop data exists in this prototype.
        </p>
      </Modal>
    </>
  );
}
