"use client";

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  columns,
}: {
  options: { value: T; label: string; icon?: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  columns?: number;
}) {
  return (
    <div
      className={cn("grid gap-1 rounded-lg bg-[#F1EFE9] p-1", className)}
      style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[12.5px] font-medium transition",
              active ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            {Icon && <Icon size={14} strokeWidth={2} />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
