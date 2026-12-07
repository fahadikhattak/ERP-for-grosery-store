import type { Committee, CommitteeMember } from "../types";

export const committees: Committee[] = [
  {
    id: "cm-25k",
    name: "Gold Committee 25k",
    installment: 2500000,
    members: 10,
    months: 10,
    dueDay: 5,
    payoutDay: 10,
    startMonth: "2026-12",
    status: "active",
    color: "#0F6B4F",
  },
  {
    id: "cm-50k",
    name: "Family Committee 50k",
    installment: 5000000,
    members: 12,
    months: 12,
    dueDay: 3,
    payoutDay: 8,
    startMonth: "2026-11",
    status: "active",
    color: "#2563A8",
  },
  {
    id: "cm-10k",
    name: "Shop Fund 10k",
    installment: 1000000,
    members: 15,
    months: 15,
    dueDay: 10,
    payoutDay: 15,
    startMonth: "2026-12",
    status: "active",
    color: "#B7791F",
  },
];

const goldNames = [
  ["Organizer", "0300-0000000", true],
  ["Bilal Ahmed", "0300-1234567"],
  ["Ayesha Bibi", "0321-8845221"],
  ["Muhammad Yousuf", "0333-9912045"],
  ["Sana Khan", "0301-5566778"],
  ["Imran Ali", "0345-7711223"],
  ["Fatima Noor", "0302-9988776"],
  ["Usman Hotel", "0333-2211445"],
  ["Zubair Khan", "0311-4455667"],
  ["Nadeem Bhai", "0308-5544332"],
] as [string, string, boolean?][];

const familyNames = [
  ["Organizer (Aap)", "0300-0000000", true],
  ["Chacha Rafiq", "0300-1112223"],
  ["Khala Nasreen", "0321-4445556"],
  ["Mama Shakil", "0333-7778889"],
  ["Phuppo Saima", "0301-2223334"],
  ["Bhai Aamir", "0345-5556667"],
  ["Cousin Hamza", "0302-8889990"],
  ["Taya Javed", "0333-1231231"],
  ["Nani Amma", "0311-4564564"],
  ["Bhabhi Rabia", "0300-7897897"],
  ["Uncle Aslam", "0308-3213213"],
  ["Cousin Maha", "0322-6546546"],
] as [string, string, boolean?][];

const shopNames = [
  ["Organizer", "0300-0000000", true],
  ["Rehmat Ali", "0300-2221110"],
  ["Kashif Bhai", "0321-3332220"],
  ["Sajid Store", "0333-4443330"],
  ["Waqas Ahmed", "0301-5554440"],
  ["Asif Bhai", "0345-6665550"],
  ["Naveed Khan", "0302-7776660"],
  ["Shahid Iqbal", "0333-8887770"],
  ["Rizwan Ali", "0311-9998880"],
  ["Adnan Bhai", "0300-1122330"],
  ["Faisal Khan", "0308-2233440"],
  ["Tanveer Bhai", "0322-3344550"],
  ["Junaid Store", "0346-4455660"],
  ["Sohail Ahmed", "0303-5566770"],
  ["Arif Bhai", "0313-6677880"],
] as [string, string, boolean?][];

function buildMembers(
  committee: Committee,
  names: [string, string, boolean?][],
  paidThisMonth: number,
): CommitteeMember[] {
  return names.map(([name, phone, isOrganizer], index) => {
    const contributions: Record<number, "paid" | "pending"> = {};
    for (let month = 1; month <= committee.months; month += 1) {
      contributions[month] = month === 1 && index < paidThisMonth ? "paid" : "pending";
    }
    return {
      id: `${committee.id}-m${index + 1}`,
      committeeId: committee.id,
      name,
      phone,
      isOrganizer,
      payoutMonth: index + 1,
      contributions,
    };
  });
}

export const committeeMembers: CommitteeMember[] = [
  ...buildMembers(committees[0], goldNames, 7),
  ...buildMembers(committees[1], familyNames, 9),
  ...buildMembers(committees[2], shopNames, 4),
];

export function membersOf(committeeId: string): CommitteeMember[] {
  return committeeMembers.filter((member) => member.committeeId === committeeId);
}
