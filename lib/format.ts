const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function group(intPart: string): string {
  const negative = intPart.startsWith("-");
  const digits = negative ? intPart.slice(1) : intPart;
  const out = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return negative ? `-${out}` : out;
}

/** Format an amount stored in paisa as PKR. Whole rupees by default. */
export function money(paisa: number, decimals = false): string {
  const rounded = Math.round(paisa);
  const d = decimals ? 2 : 0;
  const [int, frac] = (rounded / 100).toFixed(d).split(".");
  return `Rs ${group(int)}${frac ? "." + frac : ""}`;
}

/** Short rupee amount for charts and pills: Rs 42k */
export function compact(paisa: number): string {
  const rupees = paisa / 100;
  if (Math.abs(rupees) >= 1000000) return `${(rupees / 1000000).toFixed(1)}m`;
  if (Math.abs(rupees) >= 1000) return `${Math.round(rupees / 1000)}k`;
  return `${Math.round(rupees)}`;
}

export function num(value: number, decimals = 0): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function qty(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, "");
}

export function pct(value: number, decimals = 0): string {
  return `${value.toFixed(decimals)}%`;
}

function parseLocal(iso: string) {
  const datePart = iso.slice(0, 10);
  const timePart = iso.includes("T") ? iso.slice(11, 16) : "00:00";
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  return { y, m, d, hh, mm, date: new Date(y, m - 1, d, hh, mm) };
}

export function dateShort(iso: string): string {
  const { d, m } = parseLocal(iso);
  return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]}`;
}

export function dateFull(iso: string): string {
  const { d, m, y } = parseLocal(iso);
  return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${y}`;
}

export function dateLong(iso: string): string {
  const { d, m, y, date } = parseLocal(iso);
  return `${DAYS[date.getDay()]}, ${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${y}`;
}

export function timeShort(iso: string): string {
  const { hh, mm } = parseLocal(iso);
  const suffix = hh >= 12 ? "PM" : "AM";
  const hour = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour}:${String(mm).padStart(2, "0")} ${suffix}`;
}

export function monthLabel(iso: string): string {
  const { m, y } = parseLocal(iso);
  return `${MONTHS[m - 1]} ${String(y).slice(2)}`;
}

export function monthYear(iso: string): string {
  const { m, y } = parseLocal(iso);
  return `${MONTHS[m - 1]} ${y}`;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** ISO date string, n days before today (local time). */
export function daysAgo(n: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return toISODate(d);
}

/** ISO datetime string, n days before today at a given hour. */
export function daysAgoAt(n: number, hour: number, minute = 0): string {
  return `${daysAgo(n)}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
}

export function daysBetween(isoA: string, isoB = toISODate(new Date())): number {
  const a = parseLocal(isoA).date.getTime();
  const b = parseLocal(isoB).date.getTime();
  return Math.round((b - a) / 86400000);
}

/** Days remaining until a future date (negative if already past). */
export function daysUntil(iso: string, from = toISODate(new Date())): number {
  return -daysBetween(iso, from);
}

export function ago(iso: string): string {
  const days = daysBetween(iso);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
