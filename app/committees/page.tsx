"use client";

import {
  CommitteeModal,
  MarkPaidModal,
  WhatsAppReminderModal,
} from "@/components/popups/committee";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toast";
import { committeeStats, currentTurn } from "@/lib/calc";
import { money, monthLabel, pct } from "@/lib/format";
import { committeeMembers as seedMembers, committees as seedCommittees } from "@/lib/mock";
import type { Committee, CommitteeMember } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, Crown, MessageCircle, PiggyBank, Plus, Users } from "lucide-react";
import { useState } from "react";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** ISO date (first of month) for a committee turn, 1-based. */
function monthKey(committee: Committee, turn: number): string {
  const [year, month] = committee.startMonth.split("-").map(Number);
  const date = new Date(year, month - 1 + (turn - 1), 1);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-01`;
}

function monthText(committee: Committee, turn: number): string {
  return monthLabel(monthKey(committee, turn));
}

</src>export default function CommitteesPage() {
  const { toast } = useToast();
  const [committeeList, setCommitteeList] = useState<Committee[]>(seedCommittees);
  const [memberList, setMemberList] = useState<CommitteeMember[]>(seedMembers);
  const [activeId, setActiveId] = useState(seedCommittees[0]?.id ?? "");
  const [createOpen, setCreateOpen] = useState(false);
  const [paidTarget, setPaidTarget] = useState<{ memberId: string; month: number } | null>(null);
  const [reminderTarget, setReminderTarget] = useState<{ memberId: string; month: number } | null>(null);

  const activeCommittee = committeeList.find((entry) => entry.id === activeId) ?? committeeList[0];
  const activeMembers = activeCommittee
    ? memberList.filter((member) => member.committeeId === activeCommittee.id)
    : [];
  const paidMember = paidTarget
    ? memberList.find((member) => member.id === paidTarget.memberId)
    : undefined;
  const reminderMember = reminderTarget
    ? memberList.find((member) => member.id === reminderTarget.memberId)
    : undefined;

  function handleCreate(committee: Committee, members: CommitteeMember[]) {
    setCommitteeList((current) => [committee, ...current]);
    setMemberList((current) => [...members, ...current]);
    setActiveId(committee.id);
    toast(
      `"${committee.name}" created — ${committee.members} members, ${committee.months} months.`,
    );
  }

  function handleMarkPaid(method: string) {
    if (!activeCommittee || !paidTarget) return;
    const member = memberList.find((entry) => entry.id === paidTarget.memberId);
    if (!member) return;
    const label = monthText(activeCommittee, paidTarget.month);
    setMemberList((current) =>
      current.map((entry) =>
        entry.id === member.id
          ? {
              ...entry,
              contributions: { ...entry.contributions, [paidTarget.month]: "paid" },
            }
          : entry,
      ),
    );
    toast(
      `${money(activeCommittee.installment)} received from ${member.name} for ${label} via ${method}.`,
    );
    setPaidTarget(null);
  }

  const header = (
    <PageHeader
      title="Committees (beesi)"
      subtitle="Custom committees, monthly collection and payout turns."
      actions={
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus size={15} /> Create committee
        </Button>
      }
    />
  );

  if (!activeCommittee) {
    return (
      <>
        {header}
        <div className="card grid place-items-center px-6 py-16 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
            <PiggyBank size={22} />
          </div>
          <h2 className="mt-3 text-[16px] font-semibold">No committees yet</h2>
          <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted">
            Create a committee with any installment, member count and duration. The member × month
            grid and payout schedule will appear here.
          </p>
          <Button variant="primary" className="mt-4" onClick={() => setCreateOpen(true)}>
            <Plus size={15} /> Create committee
          </Button>
        </div>
        <CommitteeModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreate}
        />
      </>
    );
  }

  const members = activeMembers;
  const stats = committeeStats(activeCommittee, memberList);
  const schedule = members.slice().sort((a, b) => a.payoutMonth - b.payoutMonth);
  const turns = Array.from({ length: activeCommittee.months }, (_, index) => index + 1);

  return (
    <>
      {header}

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        {committeeList.map((entry) => {
          const entryMembers = memberList.filter((member) => member.committeeId === entry.id);
          const entryStats = committeeStats(entry, entryMembers);
          const turn = currentTurn(entry);
          const dueThisMonth = entryMembers.filter(
            (member) => member.contributions[turn] !== "paid",
          ).length;
          const progress = (entryStats.collected / Math.max(entryStats.expectedTotal, 1)) * 100;
          const active = entry.id === activeCommittee.id;
          return (
            <button
              key={entry.id}
              onClick={() => setActiveId(entry.id)}
              className={cn(
                "card p-4 text-left transition",
                active ? "border-brand-400 ring-2 ring-brand-500/15" : "hover:border-brand-200",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold">{entry.name}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    {money(entry.installment)} × {entry.members} members · {entry.months} months
                  </p>
                </div>
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <p className="kpi-label">Collected</p>
                  <p className="num mt-0.5 text-[14px] font-semibold text-good">
                    {money(entryStats.collected)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="kpi-label">Pending</p>
                  <p className="num mt-0.5 text-[14px] font-semibold text-warn">
                    {money(entryStats.pending)}
                  </p>
                </div>
              </div>

              <div className="mt-2.5">
                <Progress value={progress} tone={dueThisMonth === 0 ? "brand" : "warn"} />
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted">
                  <span>{pct(progress, 1)} collected</span>
                  <span>
                    {dueThisMonth === 0 ? "This month cleared" : `${dueThisMonth} due this month`}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="card p-4">
          <p className="kpi-label">Monthly pool</p>
          <p className="num mt-1.5 text-[21px] font-semibold">{money(stats.pool)}</p>
          <p className="mt-1 text-[11.5px] text-muted">Paid to one member</p>
        </div>
        <div className="card p-4">
          <p className="kpi-label">Collected so far</p>
          <p className="num mt-1.5 text-[21px] font-semibold text-good">{money(stats.collected)}</p>
          <p className="mt-1 text-[11.5px] text-muted">All months</p>
        </div>
        <div className="card p-4">
          <p className="kpi-label">Still pending</p>
          <p className="num mt-1.5 text-[21px] font-semibold text-warn">{money(stats.pending)}</p>
          <p className="mt-1 text-[11.5px] text-muted">Remaining schedule</p>
        </div>
        <div className="card p-4">
          <p className="kpi-label">Collection rate</p>
          <p className="num mt-1.5 text-[21px] font-semibold">
            {pct((stats.collected / Math.max(stats.expectedTotal, 1)) * 100, 1)}
          </p>
          <p className="mt-1 text-[11.5px] text-muted">Of {money(stats.expectedTotal)} total</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <CardHeader
            title={`${activeCommittee.name} — collection grid`}
            subtitle={`Start ${monthLabel(activeCommittee.startMonth)} · due day ${activeCommittee.dueDay} · payout day ${activeCommittee.payoutDay}`}
            action={
              <Badge tone="brand">
                <Users size={12} /> {members.length} members
              </Badge>
            }
          />
          <div className="scroll-thin overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th className="sticky left-0 z-[2] bg-white">Member</th>
                  <th>Payout turn</th>
                  {turns.map((month) => (
                    <th key={month} className="min-w-[54px] text-center">
                      <span className="block">M{month}</span>
                      <span className="block text-[9.5px] font-normal normal-case tracking-normal text-muted">
                        {monthText(activeCommittee, month)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {members.length === 0 && (
                  <tr>
                    <td colSpan={turns.length + 2} className="py-10 text-center text-muted">
                      No members in this committee yet.
                    </td>
                  </tr>
                )}
                {members.map((member) => (
                  <tr key={member.id}>
                    <td className="sticky left-0 bg-white">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12.5px] font-medium">{member.name}</span>
                        {member.isOrganizer && (
                          <Crown size={11} className="text-warn" aria-label="Organizer" />
                        )}
                      </div>
                      <p className="num text-[11px] text-muted">{member.phone}</p>
                    </td>
                    <td>
                      <Badge tone="outline">
                        Turn {member.payoutMonth} · {monthText(activeCommittee, member.payoutMonth)}
                      </Badge>
                    </td>
                    {turns.map((month) => {
                      const paid = member.contributions[month] === "paid";
                      return (
                        <td key={month} className="px-1.5 py-1.5 text-center">
                          <button
                            type="button"
                            disabled={paid}
                            onClick={() => setPaidTarget({ memberId: member.id, month })}
                            title={
                              paid
                                ? `${member.name} · ${monthText(activeCommittee, month)} · paid`
                                : `Mark ${money(activeCommittee.installment)} paid for ${monthText(activeCommittee, month)}`
                            }
                            aria-label={
                              paid
                                ? `${member.name}, ${monthText(activeCommittee, month)}, paid`
                                : `Mark ${member.name} paid for ${monthText(activeCommittee, month)}`
                            }
                            className={cn(
                              "mx-auto grid h-10 w-10 place-items-center rounded-lg border transition sm:h-8 sm:w-8",
                              paid
                                ? "cursor-default border-good/20 bg-good/10 text-good"
                                : "border-dashed border-line text-transparent hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 focus-visible:text-brand-600",
                            )}
                          >
                            <Check size={14} strokeWidth={2.4} />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              {members.length > 0 && (
                <tfoot>
                  <tr>
                    <td className="sticky left-0 border-t border-line bg-white px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                      Paid
                    </td>
                    <td className="border-t border-line" />
                    {turns.map((month) => {
                      const count = members.filter(
                        (member) => member.contributions[month] === "paid",
                      ).length;
                      return (
                        <td key={month} className="border-t border-line px-3 py-2 text-center">
                          <span
                            className={cn(
                              "num text-[11.5px] font-medium",
                              count === members.length ? "text-good" : "text-muted",
                            )}
                          >
                            {count}/{members.length}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-[11.5px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="grid h-4 w-4 place-items-center rounded bg-good/10 text-good">
                <Check size={10} />
              </span>
              Paid
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-4 w-4 rounded border border-dashed border-line" /> Pending — tap a
              cell to mark paid
            </span>
            <span className="ml-auto">
              {members.length} members × {activeCommittee.months} months
            </span>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Payout schedule"
              subtitle={`Who receives ${money(stats.pool)} when`}
            />
            <div className="scroll-thin max-h-[430px] divide-y divide-line overflow-y-auto">
              {schedule.map((member) => (
                <div key={member.id} className="flex items-center gap-2 px-4 py-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-[10.5px] font-semibold text-brand-600">
                    {member.payoutMonth}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium">{member.name}</p>
                    <p className="text-[11px] text-muted">
                      {monthText(activeCommittee, member.payoutMonth)} · day{" "}
                      {activeCommittee.payoutDay}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setReminderTarget({
                        memberId: member.id,
                        month: currentTurn(activeCommittee),
                      })
                    }
                    title={`WhatsApp reminder to ${member.name}`}
                    aria-label={`WhatsApp reminder to ${member.name}`}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-brand-50 hover:text-brand-600"
                  >
                    <MessageCircle size={15} />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="How it works" />
            <CardBody className="space-y-2 text-[12px] leading-relaxed text-muted">
              <p>
                Every member pays {money(activeCommittee.installment)} by day{" "}
                {activeCommittee.dueDay}. Tap a pending cell in the grid to record it.
              </p>
              <p>
                The full pool of {money(stats.pool)} is paid to one member on day{" "}
                {activeCommittee.payoutDay}, starting {monthLabel(activeCommittee.startMonth)}.
              </p>
              <p>
                Use the WhatsApp icon in the payout schedule to send a Roman Urdu reminder with the
                amount and due day.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>

      <CommitteeModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
      />
      <MarkPaidModal
        open={Boolean(paidTarget && paidMember)}
        onClose={() => setPaidTarget(null)}
        committee={activeCommittee}
        memberName={paidMember?.name ?? ""}
        month={paidTarget?.month ?? 1}
        monthText={paidTarget ? monthText(activeCommittee, paidTarget.month) : ""}
        onConfirm={handleMarkPaid}
      />
      <WhatsAppReminderModal
        open={Boolean(reminderTarget && reminderMember)}
        onClose={() => setReminderTarget(null)}
        committee={activeCommittee}
        member={reminderMember ?? null}
        monthText={
          reminderTarget ? monthText(activeCommittee, reminderTarget.month) : ""
        }
      />
    </>
  );
}
