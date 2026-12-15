import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  "default" | "accent" | "success" | "warning" | "danger" | "muted";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  default:
    "border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]",
  accent:
    "border-[var(--border-accent)] bg-[var(--accent-primary-soft)] text-[var(--accent-cyan)]",
  success:
    "border-[var(--status-success)]/30 bg-[var(--status-success-soft)] text-[var(--status-success)]",
  warning:
    "border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] text-[var(--status-warning)]",
  danger:
    "border-[var(--status-danger)]/35 bg-[var(--status-danger-soft)] text-[var(--status-danger)]",
  muted: "border-[var(--border-subtle)] bg-transparent text-[var(--text-muted)]",
};

export function Badge({ variant = "default", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide",
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
