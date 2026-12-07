"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type TabOption = {
  value: string;
  label: ReactNode;
  count?: number;
};

export function Tabs({
  options,
  value,
  onChange,
  variant = "pill",
  className,
}: {
  options: TabOption[];
  value: string;
  onChange: (value: string) => void;
  variant?: "pill" | "underline";
  className?: string;
}) {
  if (variant === "underline") {
    return (
      <div className={cn("flex gap-5 overflow-x-auto border-b border-line", className)}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              onClick={() => onChange(option.value)}
              className={cn(
                "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 pb-2.5 pt-1 text-[13px] font-medium transition",
                active
                  ? "border-brand-500 text-brand-600"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {option.label}
              {typeof option.count === "number" && (
                <span
                  className={cn(
                    "num rounded px-1.5 text-[11px]",
                    active ? "bg-brand-50 text-brand-600" : "bg-[#F2F0EA] text-muted",
                  )}
                >
                  {option.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn("inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-[#F1EFE9] p-1", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-[12.5px] font-medium transition",
              active ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            {option.label}
            {typeof option.count === "number" && (
              <span className="num text-[11px] text-muted">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
