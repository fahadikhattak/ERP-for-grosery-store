"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/overlay";
import { Segmented } from "@/components/ui/segmented";
import { useToast } from "@/components/ui/toast";
import { money } from "@/lib/format";
import type { Committee, CommitteeMember } from "@/lib/types";
import { MessageCircle, Send } from "lucide-react";
import { useState } from "react";

const COLORS = ["#0F6B4F", "#2563A8", "#B7791F", "#1E8E5A", "#C0392B"];

const MEMBER_NAMES = [
  "Bilal Ahmed",
  "Ayesha Bibi",
  "Muhammad Yousuf",
  "Sana Khan",
  "Imran Ali",
  "Fatima Noor",
  "Usman Hotel",
  "Zubair Khan",
  "Nadeem Bhai",
  "Rehmat Ali",
  "Kashif Bhai",
  "Sajid Store",
  "Waqas Ahmed",
  "Asif Bhai",
  "Naveed Khan",
];

function thisMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function makeMembers(committee: Committee): CommitteeMember[] {
  return Array.from({ length: committee.members }, (_, index) => {
    const contributions: Record<number, "paid" | "pending"> = {};
    for (let month = 1; month <= committee.months; month += 1) {
      contributions[month] = "pending";
    }
    const organizer = index === 0;
    return {
      id: `${committee.id}-m${index + 1}`,
      committeeId: committee.id,
      name: organizer ? "Organizer (Aap)" : MEMBER_NAMES[(index - 1) % MEMBER_NAMES.length],
      phone: organizer
        ? "0300-0000000"
        : `03${String(11 + (index % 80)).padStart(2, "0")}-${String(1000000 + index * 13579).slice(-7)}`,
      isOrganizer: organizer,
      payoutMonth: index + 1,
      contributions,
    };
  });
}

export function CommitteeModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (committee: Committee, members: CommitteeMember[]) => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [installment, setInstallment] = useState("25000");
  const [members, setMembers] = useState("10");
  const [months, setMonths] = useState("10");
  const [dueDay, setDueDay] = useState("5");
  const [payoutDay, setPayoutDay] = useState("10");
  const [startMonth, setStartMonth] = useState(thisMonth);

  const installmentValue = Math.round((Number(installment) || 0) * 100);
  const memberCount = parseInt(members, 10) || 0;
  const monthCount = parseInt(months, 10) || 0;
  const dueDayValue = parseInt(dueDay, 10) || 0;
  const payoutDayValue = parseInt(payoutDay, 10) || 0;
  const pool = installmentValue * memberCount;

  function save() {
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      toast("Enter a committee name.", "error");
      return;
    }
    if (installmentValue <= 0) {
      toast("Enter a monthly installment greater than zero.", "error");
      return;
    }
    if (memberCount < 2 || memberCount > 60) {
      toast("Member count must be between 2 and 60.", "error");
      return;
    }
    if (monthCount < 2 || monthCount > 60) {
      toast("Duration must be between 2 and 60 months.", "error");
      return;
    }
    if (monthCount < memberCount) {
      toast("Duration must be at least the member count so every member gets a turn.", "error");
      return;
    }
    if (dueDayValue < 1 || dueDayValue > 31) {
      toast("Due day must be between 1 and 31.", "error");
      return;
    }
    if (payoutDayValue < 1 || payoutDayValue > 31) {
      toast("Payout day must be between 1 and 31.", "error");
      return;
    }
    if (!/^\d{4}-\d{2}$/.test(startMonth)) {
      toast("Choose a valid start month.", "error");
      return;
    }

    const committee: Committee = {
      id: `cm-${Date.now()}`,
      name: cleanName,
      installment: installmentValue,
      members: memberCount,
      months: monthCount,
      dueDay: dueDayValue,
      payoutDay: payoutDayValue,
      startMonth,
      status: "active",
      color: COLORS[(memberCount + monthCount) % COLORS.length],
    };

    onCreate(committee, makeMembers(committee));
    setName("");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create committee"
      description="Any amount, any member count, any duration."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Create committee
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Committee name">
          <input
            className="input"
            placeholder="e.g. Gold Committee 25k"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoFocus
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Monthly installment (PKR)">
            <input
              className="input num"
              inputMode="decimal"
              value={installment}
              onChange={(event) => setInstallment(event.target.value.replace(/[^0-9.]/g, ""))}
            />
          </Field>
          <Field label="Number of members">
            <input
              className="input num"
              inputMode="numeric"
              value={members}
              onChange={(event) => setMembers(event.target.value.replace(/[^0-9]/g, ""))}
            />
          </Field>
          <Field label="Duration (months)" hint="At least the member count, usually the same.">
            <input
              className="input num"
              inputMode="numeric"
              value={months}
              onChange={(event) => setMonths(event.target.value.replace(/[^0-9]/g, ""))}
            />
          </Field>
          <Field label="Start month">
            <input
              className="input"
              type="month"
              value={startMonth}
              onChange={(event) => setStartMonth(event.target.value)}
            />
          </Field>
          <Field label="Contribution due day">
            <input
              className="input num"
              inputMode="numeric"
              value={dueDay}
              onChange={(event) => setDueDay(event.target.value.replace(/[^0-9]/g, ""))}
            />
          </Field>
          <Field label="Payout day">
            <input
              className="input num"
              inputMode="numeric"
              value={payoutDay}
              onChange={(event) => setPayoutDay(event.target.value.replace(/[^0-9]/g, ""))}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-brand-100 bg-brand-50/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-600">
              Monthly pool
            </p>
            <p className="num mt-1 text-[20px] font-semibold text-brand-600">{money(pool)}</p>
            <p className="mt-1 text-[11.5px] text-muted">Paid out to one member each month</p>
          </div>
          <div className="rounded-lg border border-line p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              Total over duration
            </p>
            <p className="num mt-1 text-[20px] font-semibold">{money(pool * monthCount)}</p>
            <p className="mt-1 text-[11.5px] text-muted">
              {memberCount} members × {monthCount} months
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function MarkPaidModal({
  open,
  onClose,
  committee,
  memberName,
  month,
  monthText,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  committee: Committee;
  memberName: string;
  month: number;
  monthText: string;
  onConfirm: (method: string) => void;
}) {
  const [method, setMethod] = useState("cash");
  const label = monthText || `month ${month}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mark contribution paid"
      description={`${committee.name} · ${label}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!memberName} onClick={() => onConfirm(method)}>
            Confirm paid
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-line bg-paper/60 px-3.5 py-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Member</p>
            <p className="mt-0.5 text-[14px] font-medium">{memberName}</p>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {label} · due day {committee.dueDay}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Installment</p>
            <p className="num mt-0.5 text-[16px] font-semibold">{money(committee.installment)}</p>
          </div>
        </div>
        <Field label="Received in">
          <Segmented
            options={[
              { value: "cash", label: "Counter cash" },
              { value: "jazzcash", label: "JazzCash" },
              { value: "bank", label: "Bank" },
            ]}
            value={method}
            onChange={setMethod}
          />
        </Field>
        <Field label="Date">
          <input
            className="input"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
          />
        </Field>
        <p className="rounded-lg bg-brand-50/60 px-3 py-2 text-[11.5px] leading-relaxed text-muted">
          This records {money(committee.installment)} against {memberName} and updates the grid,
          collected and pending totals immediately.
        </p>
      </div>
    </Modal>
  );
}

export function WhatsAppReminderModal({
  open,
  onClose,
  committee,
  member,
  monthText,
}: {
  open: boolean;
  onClose: () => void;
  committee: Committee;
  member: CommitteeMember | null;
  monthText: string;
}) {
  const { toast } = useToast();

  if (!open || !member) return null;

  const memberName = member.name;
  const message =
    `Assalam-o-Alaikum ${member.name}!\n\n` +
    `${committee.name} ki beesi ka ${monthText} wala installment ${money(committee.installment)} hai. ` +
    `Bara-e-karam ${committee.dueDay} tareekh tak ada kar dein.\n\n` +
    `Shukriya — iQra Traders`;

  const digits = member.phone.replace(/\D/g, "");
  const waNumber = digits.startsWith("0") ? `92${digits.slice(1)}` : digits;
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      toast("Reminder message copied.");
    } catch {
      toast("Copy failed — select the message and copy it manually.", "error");
    }
  }

  function sendMessage() {
    window.open(waHref, "_blank", "noopener,noreferrer");
    toast(`WhatsApp reminder ready for ${memberName}.`);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="WhatsApp reminder"
      description={`${committee.name} · ${monthText}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={copyMessage}>
            Copy message
          </Button>
          <Button variant="primary" onClick={sendMessage}>
            <Send size={15} /> Open WhatsApp
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-line bg-paper/60 px-3.5 py-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">To</p>
            <p className="mt-0.5 text-[14px] font-medium">{member.name}</p>
            <p className="num mt-0.5 text-[11.5px] text-muted">{member.phone}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.08em] text-muted">Amount</p>
            <p className="num mt-0.5 text-[16px] font-semibold">{money(committee.installment)}</p>
            <p className="mt-0.5 text-[11.5px] text-muted">Due day {committee.dueDay}</p>
          </div>
        </div>

        <div className="rounded-xl bg-[#E5DDD5] p-3">
          <div className="ml-auto max-w-[92%] rounded-lg rounded-tr-sm bg-[#DCF8C6] px-3 py-2 shadow-sm">
            <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-ink">{message}</p>
            <p className="mt-1 text-right text-[10px] text-muted">now · ✓✓</p>
          </div>
        </div>

        <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
          <MessageCircle size={13} className="mt-0.5 shrink-0" />
          Opens WhatsApp with this Roman Urdu message pre-filled. You can edit it before sending.
        </p>
      </div>
    </Modal>
  );
}
