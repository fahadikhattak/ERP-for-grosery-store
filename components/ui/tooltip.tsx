"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/**
 * Lightweight formula tooltip used beside money figures.
 * Keeps the full calculation visible without opening a popup.
 */
export function Tooltip({
  label,
  children,
  side = "top",
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom";
  className?: string;
}) {
  return (
    <span className={cn("group relative inline-flex items-center", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute left-1/2 z-30 hidden w-max max-w-[220px] -translate-x-1/2 whitespace-normal rounded-lg bg-ink px-2.5 py-1.5 text-left text-[11px] font-normal leading-snug text-white shadow-pop group-hover:block group-focus-within:block",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
        )}
      >
        {label}
      </span>
    </span>
  );
}
