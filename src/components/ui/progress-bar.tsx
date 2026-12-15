import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  label: string;
  tone?: "accent" | "success";
  className?: string;
}

export function ProgressBar({
  value,
  label,
  tone = "accent",
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-elevated)]",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300",
          tone === "success"
            ? "bg-[var(--status-success)]"
            : "bg-[var(--accent-primary)]",
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
