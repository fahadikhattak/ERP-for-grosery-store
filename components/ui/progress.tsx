import { cn } from "@/lib/utils";

export function Progress({
  value,
  tone = "brand",
  className,
}: {
  value: number;
  tone?: "brand" | "warn" | "danger" | "info";
  className?: string;
}) {
  const colors = {
    brand: "bg-brand-500",
    warn: "bg-warn",
    danger: "bg-danger",
    info: "bg-info",
  };

  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-[#EDEAE2]", className)}>
      <div
        className={cn("h-full rounded-full transition-all", colors[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
