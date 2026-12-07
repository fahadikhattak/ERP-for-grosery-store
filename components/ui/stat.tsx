import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function Stat({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: "brand" | "warn" | "danger" | "info" | "neutral";
  className?: string;
}) {
  const iconTone = {
    brand: "bg-brand-50 text-brand-600",
    warn: "bg-warn/10 text-warn",
    danger: "bg-danger/10 text-danger",
    info: "bg-info/10 text-info",
    neutral: "bg-[#F2F0EA] text-muted",
  }[tone];

  return (
    <div className={cn("card p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="kpi-label">{label}</div>
          <div className="num mt-1.5 truncate text-[20px] font-semibold leading-tight tracking-[-0.02em] sm:text-[24px]">
            {value}
          </div>
          {hint && <div className="mt-1.5 text-[12px] text-muted">{hint}</div>}
        </div>
        {Icon && (
          <span className={cn("hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:flex", iconTone)}>
            <Icon size={17} strokeWidth={1.9} />
          </span>
        )}
      </div>
    </div>
  );
}
