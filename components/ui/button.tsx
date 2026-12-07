import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "subtle" | "danger" | "dangerGhost";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-brand-500 text-white shadow-sm hover:bg-brand-600",
  secondary: "border border-line bg-white text-ink shadow-sm hover:bg-paper",
  ghost: "text-muted hover:bg-brand-50 hover:text-brand-600",
  subtle: "bg-brand-50 text-brand-600 hover:bg-brand-100",
  danger: "bg-danger text-white shadow-sm hover:brightness-95",
  dangerGhost: "text-danger hover:bg-danger/5",
};

const sizes: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-[12.5px]",
  md: "h-10 gap-2 px-4 text-[13.5px]",
  lg: "h-12 gap-2 px-5 text-[14.5px]",
  icon: "h-9 w-9",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  children?: ReactNode;
}) {
  return (
    <button
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap rounded-lg font-medium transition active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
